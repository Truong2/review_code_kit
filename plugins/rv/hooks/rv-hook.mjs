#!/usr/bin/env node
// Hook runtime của plugin rv: trong lúc một lệnh /rv:* đang chạy (hoặc khi agent rv-* gọi tool),
// chỉ cho ghi file review và chặn lệnh shell có thể sửa repo/DB.
//
// Mức thực thi: biến môi trường RV_HOOKS = off | warn | enforce (mặc định enforce).
// Debug: RV_HOOKS_DEBUG=<file> ghi payload nhận được.
// Hook luôn thoát 0; quyết định trả qua JSON trên stdout.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const MARKER_TTL_MS = 2 * 60 * 60 * 1000;
const RV_COMMAND_RE = /^\s*\/rv:(init|pr|recheck|post|feedback|retro)\b/;
const RV_AGENT_RE = /(^|:)rv-[a-z-]+$/;
const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const SHELL_TOOLS = new Set(['Bash', 'PowerShell']);

/** Lệnh shell bị chặn khi đang review. Mỗi mục: [regex, lý do]. */
export const DANGEROUS_SHELL = [
  [/\bgit\s+(-C\s+\S+\s+)?(checkout|switch|reset|commit|push|rebase|merge|stash|clean|restore|cherry-pick|revert|am|apply|tag)\b/, 'git làm đổi nhánh/lịch sử/working tree'],
  [/\bgit\s+(-C\s+\S+\s+)?branch\s+-[dDmM]\b/, 'git xoá/đổi tên nhánh'],
  [/\bgit\s+(-C\s+\S+\s+)?worktree\s+(add|remove)\b(?![^\n]*\.review[\\/]\.base)/, 'git worktree chỉ được tạo/xoá tại .review/.base'],
  [/(^|\s)--fix\b/, 'lệnh tự sửa code (--fix)'],
  [/(^|\s)--write\b/, 'lệnh ghi đè file (--write)'],
  [/migration:(run|revert)|\bmigrate\s+(deploy|dev|reset)\b|\bdb\s+push\b|\bschema:(sync|drop)\b/, 'lệnh thay đổi database'],
  [/\brm\s+-[a-zA-Z]*r/, 'xoá thư mục (rm -r)'],
  [/\bRemove-Item\b[^\n]*-Recurse/i, 'xoá thư mục (Remove-Item -Recurse)'],
  [/\b(npm|pnpm|yarn|bun)\s+(install|i|add|remove|rm|update|up|upgrade|uninstall)\b/, 'cài/gỡ dependency'],
  [/\bgh\s+pr\s+(merge|close|reopen|ready|edit|checkout)\b/, 'thao tác làm đổi trạng thái PR'],
  [/\bgh\s+pr\s+review\b[^\n]*(--approve|--request-changes|\s-a\b|\s-r\b)/, 'approve/request changes thay người review'],
  // Token chỉ được script của kit đọc trong bộ nhớ; agent không được tự in credential (chống prompt injection lấy token).
  [/\bgit\s+(-C\s+\S+\s+)?credential(-manager)?\b|\bgh\s+auth\s+token\b|\bglab\s+(auth\s+status\b[^\n]*--show-token|config\s+get\s+token)\b/, 'đọc credential/token'],
  [/\bconnect\.mjs\s+(login|logout)\b/, 'đăng nhập/đăng xuất phải do người dùng tự chạy trong terminal'],
];

function level() {
  const v = String(process.env.RV_HOOKS || 'enforce').toLowerCase();
  return ['off', 'warn', 'enforce'].includes(v) ? v : 'enforce';
}

function markerDir() {
  return path.join(os.tmpdir(), 'rv-kit');
}

function markerFile(sessionId) {
  return path.join(markerDir(), `${String(sessionId || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_')}.json`);
}

export function readMarker(sessionId, now = Date.now()) {
  try {
    const m = JSON.parse(fs.readFileSync(markerFile(sessionId), 'utf8'));
    return now - Number(m.at || 0) < MARKER_TTL_MS ? m : null;
  } catch {
    return null;
  }
}

function writeMarker(sessionId, data) {
  fs.mkdirSync(markerDir(), { recursive: true });
  fs.writeFileSync(markerFile(sessionId), JSON.stringify(data));
}

function clearMarker(sessionId) {
  try {
    fs.unlinkSync(markerFile(sessionId));
  } catch {
    /* không có marker */
  }
}

function norm(p) {
  return path.resolve(p).split(path.sep).join('/');
}

/** File được phép ghi khi đang review. */
export function isAllowedWrite(filePath, { cwd = process.cwd(), command = null } = {}) {
  if (!filePath) return false;
  const abs = norm(path.isAbsolute(filePath) ? filePath : path.join(cwd, filePath));
  const root = norm(cwd);
  const lower = (s) => (process.platform === 'win32' ? s.toLowerCase() : s);
  const insideRepo = lower(abs).startsWith(lower(root) + '/');
  if (insideRepo) {
    // Trong repo đang review: chỉ file review. Không miễn trừ theo tmpdir, vì repo có thể nằm trong temp (eval, CI).
    const rel = abs.slice(root.length + 1);
    if (rel === '.review' || rel.startsWith('.review/')) return true;
    if (command === 'init' && /^(\.github\/workflows\/rv-review\.ya?ml|\.gitlab\/rv-review\.gitlab-ci\.yml)$/.test(rel)) return true;
    return false;
  }
  // Ngoài repo: chỉ thư mục tạm của OS (payload của post-review, file nháp).
  return lower(abs).startsWith(lower(norm(os.tmpdir())) + '/');
}

export function dangerousShell(command) {
  const cmd = String(command || '');
  for (const [re, reason] of DANGEROUS_SHELL) if (re.test(cmd)) return reason;
  return null;
}

/** Trả về { decision: 'deny' | null, reason } cho một PreToolUse. */
export function evaluatePreToolUse(payload, marker) {
  const agent = String(payload.agent_type || '');
  const active = Boolean(marker) || RV_AGENT_RE.test(agent);
  if (!active) return { decision: null };
  const tool = payload.tool_name || '';
  const input = payload.tool_input || {};
  const who = RV_AGENT_RE.test(agent) ? `agent ${agent}` : `lệnh /rv:${marker?.command}`;
  if (EDIT_TOOLS.has(tool)) {
    const file = input.file_path || input.notebook_path || input.path;
    if (!isAllowedWrite(file, { cwd: payload.cwd, command: marker?.command })) {
      return { decision: 'deny', reason: `[rv] Đang review (${who}): chỉ được ghi trong .review/, không sửa ${file}. Phát hiện cần sửa code thì ghi thành finding.` };
    }
  }
  if (SHELL_TOOLS.has(tool)) {
    if (RV_AGENT_RE.test(agent) && /post-review\.mjs[^\n]*--post\b/.test(String(input.command || ''))) {
      return { decision: 'deny', reason: `[rv] ${who} không được tự đăng review; chỉ main thread đăng sau khi người dùng xác nhận (/rv:post).` };
    }
    if (RV_AGENT_RE.test(agent) && /\bcurl\b[^\n]*(-X\s*(POST|PUT|PATCH|DELETE)|--data|-d\s)/i.test(String(input.command || ''))) {
      return { decision: 'deny', reason: `[rv] ${who} không được gọi API ghi (curl POST/PUT/DELETE) trong lúc review.` };
    }
    const why = dangerousShell(input.command);
    if (why) return { decision: 'deny', reason: `[rv] Đang review (${who}): lệnh bị chặn vì ${why}. Ghi đề xuất vào checks.md/report thay vì chạy.` };
  }
  return { decision: null };
}

export function handle(payload, { now = Date.now() } = {}) {
  const event = payload.hook_event_name || process.argv[2];
  if (event === 'UserPromptSubmit' || event === 'UserPromptExpansion') {
    const m = RV_COMMAND_RE.exec(String(payload.prompt || ''));
    if (m) writeMarker(payload.session_id, { command: m[1], at: now, cwd: payload.cwd });
    return null;
  }
  if (event === 'Stop') {
    clearMarker(payload.session_id);
    return null;
  }
  if (event === 'PreToolUse') {
    const { decision, reason } = evaluatePreToolUse(payload, readMarker(payload.session_id, now));
    if (!decision) return null;
    if (level() === 'warn') return { systemMessage: `${reason} (RV_HOOKS=warn: chỉ cảnh báo)` };
    return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } };
  }
  return null;
}

function main() {
  const debug = process.env.RV_HOOKS_DEBUG;
  try {
    if (level() === 'off') return;
    const raw = fs.readFileSync(0, 'utf8');
    if (debug) fs.appendFileSync(debug, raw.trim() + '\n');
    const out = handle(JSON.parse(raw || '{}'));
    if (out) process.stdout.write(JSON.stringify(out));
  } catch (err) {
    if (debug) fs.appendFileSync(debug, `ERROR ${err.stack || err}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
  process.exit(0);
}
