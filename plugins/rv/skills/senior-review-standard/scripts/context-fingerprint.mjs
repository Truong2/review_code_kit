#!/usr/bin/env node
// Theo dõi khi nào .review/project-context.md đã cũ, tính theo NHÁNH BASE (không theo working tree).
//
//   node context-fingerprint.mjs write    <repoRoot> --base <ref> --arch <file...> [--spec <file...>]
//   node context-fingerprint.mjs check    <repoRoot> [--base <ref>] [--head <ref>] [--max-behind <n>]
//   node context-fingerprint.mjs discover <repoRoot> [--base <ref>]
//
// Vì sao theo base: context là "chuẩn" để so PR. Nếu sinh từ working tree đang checkout nhánh PR,
// bug của PR bị ghi thành quy ước/nợ cũ của dự án. File trong repo được băm qua `git show <sha>:<path>`;
// file ngoài repo (ví dụ baseline ở thư mục khác) băm từ đĩa.
//
// check in JSON: { status: missing|fresh|stale, reasons, specChanged, newDocs, behind, contextIncludesHead }
//   - stale: nguồn kiến trúc đổi/bị xoá, spec bị xoá, có tài liệu mới chưa index, base đi trước quá --max-behind commit
//   - spec đổi nội dung KHÔNG làm stale (reviewer luôn đọc spec trực tiếp), chỉ báo trong specChanged
//   - contextIncludesHead: head đang review đã nằm trong lịch sử của commit sinh context → context có thể chứa chính code của PR
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, relative, resolve, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const ARCH_RE = /(^|\/)(claude|agents|architecture)\.md$|(^|\/)\.claude\/rules\/.+\.md$|(^|\/)docs\/.*(architecture|blueprint|convention|guideline|standard)[^/]*\.md$|baseline[^/]*\.md$/i;
export const SPEC_RE = /(^|\/)docs\/.*(contract|srs|openapi|swagger|requirement|prd|spec)[^/]*\.(md|json|ya?ml)$|(^|\/)docs\/srs\/.+\.(md|json|ya?ml)$|(^|\/)(openapi|swagger)\.(json|ya?ml)$/i;
export const EXCLUDE_RE = /(^|\/)(node_modules|dist|build|\.next|coverage|\.review)\/|(^|\/)docs\/(reviews?|plan|plans|uat|demo-data)\/|(^|\/)review-[^/]*\.md$/i;
const DEFAULT_MAX_BEHIND = 30;
export const FINGERPRINT = '.fingerprint.json';
const LEGACY_FINGERPRINT = 'context-sources.json'; // tên trước 0.4.0, vẫn đọc được

function git(repoRoot, args, { buffer = false } = {}) {
  return execFileSync('git', ['-C', repoRoot, ...args], {
    encoding: buffer ? 'buffer' : 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
}

function tryGit(repoRoot, args, opts) {
  try {
    return git(repoRoot, args, opts);
  } catch {
    return null;
  }
}

export function resolveSha(repoRoot, ref) {
  const out = tryGit(repoRoot, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
  return out ? out.trim() : null;
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

/** Khoá lưu trong JSON: đường dẫn tương đối repo (dấu /) hoặc đường dẫn tuyệt đối nếu nằm ngoài repo. */
export function toKey(repoRoot, p) {
  const abs = isAbsolute(p) ? p : resolve(repoRoot, p);
  const rel = relative(repoRoot, abs);
  const inside = rel && !rel.startsWith('..') && !isAbsolute(rel);
  return (inside ? rel : abs).split(sep).join('/');
}

/** Băm nội dung tại commit (file trong repo) hoặc trên đĩa (file ngoài repo). null nếu không tồn tại. */
export function hashAt(repoRoot, sha, key) {
  if (isAbsolute(key)) return existsSync(key) ? sha256(readFileSync(key)) : null;
  const buf = tryGit(repoRoot, ['show', `${sha}:${key}`], { buffer: true });
  return buf ? sha256(buf) : null;
}

export function discover(repoRoot, sha) {
  const out = tryGit(repoRoot, ['ls-tree', '-r', '--name-only', sha]) ?? '';
  const files = out.split('\n').filter(Boolean).filter((f) => !EXCLUDE_RE.test(f));
  return {
    arch: files.filter((f) => ARCH_RE.test(f)),
    spec: files.filter((f) => SPEC_RE.test(f) && !ARCH_RE.test(f)),
  };
}

function parseArgs(args) {
  const opts = { arch: [], spec: [], base: null, head: null, maxBehind: DEFAULT_MAX_BEHIND };
  let list = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--arch' || a === '--spec') list = a.slice(2);
    else if (a === '--base') { opts.base = args[++i]; list = null; }
    else if (a === '--head') { opts.head = args[++i]; list = null; }
    else if (a === '--max-behind') { opts.maxBehind = Number(args[++i]); list = null; }
    else if (list) opts[list].push(a);
    else throw new Error(`Tham số không hợp lệ: ${a}`);
  }
  return opts;
}

function readBaseBranchFromProfile(repoRoot) {
  const file = join(repoRoot, '.review', 'profile.md');
  if (!existsSync(file)) return null;
  const m = /^base_branch:\s*["']?([^\s"'#]+)/m.exec(readFileSync(file, 'utf8'));
  return m ? m[1] : null;
}

export function writeSources(repoRoot, { base, arch, spec }) {
  if (!base) throw new Error('Cần --base <ref>: context phải sinh từ nhánh base, không từ working tree');
  if (arch.length === 0) throw new Error('Cần ít nhất một file --arch');
  const baseSha = resolveSha(repoRoot, base);
  if (!baseSha) throw new Error(`Không resolve được ref base: ${base}`);
  const pick = (paths) => {
    const result = {};
    const missing = [];
    for (const p of paths) {
      const key = toKey(repoRoot, p);
      const h = hashAt(repoRoot, baseSha, key);
      if (h) result[key] = h;
      else missing.push(key);
    }
    return { result, missing };
  };
  const a = pick(arch);
  const s = pick(spec);
  const data = { generatedAt: new Date().toISOString(), base_ref: base, base_sha: baseSha, arch: a.result, spec: s.result };
  mkdirSync(join(repoRoot, '.review'), { recursive: true });
  writeFileSync(join(repoRoot, '.review', FINGERPRINT), JSON.stringify(data, null, 2) + '\n', 'utf8');
  rmSync(join(repoRoot, '.review', LEGACY_FINGERPRINT), { force: true });
  return { written: `.review/${FINGERPRINT}`, base_ref: base, base_sha: baseSha, arch: Object.keys(a.result).length, spec: Object.keys(s.result).length, missing: [...a.missing, ...s.missing] };
}

export function checkSources(repoRoot, { base, head, maxBehind = DEFAULT_MAX_BEHIND } = {}) {
  const file = [FINGERPRINT, LEGACY_FINGERPRINT].map((n) => join(repoRoot, '.review', n)).find((p) => existsSync(p));
  if (!file || !existsSync(join(repoRoot, '.review', 'project-context.md'))) {
    return { status: 'missing', reasons: [`Chưa có .review/project-context.md hoặc .review/${FINGERPRINT}`] };
  }
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  const reasons = [];
  if (!saved.base_sha) {
    return { status: 'stale', reasons: ['Context sinh bằng phiên bản cũ (không ghi base_sha), có thể đã đọc nhầm code của nhánh PR'] };
  }
  const baseRef = base || saved.base_ref || readBaseBranchFromProfile(repoRoot);
  const baseSha = resolveSha(repoRoot, baseRef) ?? saved.base_sha;
  if (base && saved.base_ref && base !== saved.base_ref) {
    reasons.push(`Context sinh từ base ${saved.base_ref}, lần review này dùng base ${base}`);
  }

  let behind = 0;
  if (baseSha !== saved.base_sha) {
    const n = tryGit(repoRoot, ['rev-list', '--count', `${saved.base_sha}..${baseSha}`]);
    behind = n ? Number(n.trim()) : 0;
    if (behind > maxBehind) reasons.push(`Base ${baseRef} đã đi trước ${behind} commit so với lúc sinh context (ngưỡng ${maxBehind})`);
  }

  const specChanged = [];
  for (const [key, hash] of Object.entries(saved.arch ?? {})) {
    const h = hashAt(repoRoot, baseSha, key);
    if (!h) reasons.push(`Nguồn kiến trúc không còn trên base: ${key}`);
    else if (h !== hash) reasons.push(`Nguồn kiến trúc đã đổi trên base: ${key}`);
  }
  for (const [key, hash] of Object.entries(saved.spec ?? {})) {
    const h = hashAt(repoRoot, baseSha, key);
    if (!h) reasons.push(`Tài liệu mô tả không còn trên base: ${key}`);
    else if (h !== hash) specChanged.push(key);
  }
  const known = new Set([...Object.keys(saved.arch ?? {}), ...Object.keys(saved.spec ?? {})]);
  const found = discover(repoRoot, baseSha);
  const newDocs = [...found.arch, ...found.spec].filter((f) => !known.has(f));
  for (const f of newDocs) reasons.push(`Tài liệu mới chưa có trong context: ${f}`);

  let contextIncludesHead = false;
  if (head) {
    const headSha = resolveSha(repoRoot, head);
    if (headSha && tryGit(repoRoot, ['merge-base', '--is-ancestor', headSha, saved.base_sha]) !== null) {
      contextIncludesHead = true;
    }
  }

  return {
    status: reasons.length ? 'stale' : 'fresh',
    generatedAt: saved.generatedAt,
    base_ref: baseRef,
    context_base_sha: saved.base_sha,
    behind,
    reasons,
    specChanged,
    newDocs,
    contextIncludesHead,
  };
}

function main() {
  const [cmd, repoArg, ...rest] = process.argv.slice(2);
  if (!cmd || !repoArg) throw new Error('Cách dùng: context-fingerprint.mjs <write|check|discover> <repoRoot> [--base ref] [--head ref] [--arch ...] [--spec ...]');
  const repoRoot = resolve(repoArg);
  const opts = parseArgs(rest);
  let result;
  if (cmd === 'write') result = writeSources(repoRoot, opts);
  else if (cmd === 'check') result = checkSources(repoRoot, opts);
  else if (cmd === 'discover') {
    const ref = opts.base || readBaseBranchFromProfile(repoRoot) || 'HEAD';
    const sha = resolveSha(repoRoot, ref);
    if (!sha) throw new Error(`Không resolve được ref: ${ref}`);
    result = { ref, sha, ...discover(repoRoot, sha) };
  } else throw new Error(`Lệnh không hỗ trợ: ${cmd}`);
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.error(`context-fingerprint: ${err.message}`);
    process.exit(1);
  }
}
