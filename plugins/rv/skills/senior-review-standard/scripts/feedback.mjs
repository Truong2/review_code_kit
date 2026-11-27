#!/usr/bin/env node
// Ghi và tổng hợp phản hồi về finding của review (vòng học của kit).
//
//   node feedback.mjs list  <report.md>
//       In các finding của lần review (đọc dòng "Run" trong report → final-findings.json).
//   node feedback.mjs add   <report.md> --code <🔴-1|🟠-2|id> --decision accepted|rejected|modified [--reason "..."] [--source user|recheck]
//       Thêm 1 dòng vào <repo>/.review/feedback.jsonl (repo = thư mục chứa .review gần nhất của report).
//   node feedback.mjs stats <feedback.jsonl...> [--min <n>]
//       Tổng hợp theo rule_id, agent, severity: số lần, tỉ lệ bị bác. In JSON.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const DECISIONS = ['accepted', 'rejected', 'modified'];

function kitVersion() {
  try {
    return JSON.parse(readFileSync(resolve(HERE, '..', '..', '..', '.claude-plugin', 'plugin.json'), 'utf8')).version;
  } catch {
    return 'unknown';
  }
}

/** Thư mục gốc repo chứa report: đi ngược lên tới khi gặp .review/ hoặc .git. */
export function repoRootOf(file) {
  let dir = dirname(resolve(file));
  for (;;) {
    if (existsSync(join(dir, '.review')) || existsSync(join(dir, '.git'))) return dir;
    const up = dirname(dir);
    if (up === dir) return dirname(resolve(file));
    dir = up;
  }
}

export function runDirOf(reportPath) {
  // Từ 0.4.0: report ở .review/pr/<slug>/review.md, dữ liệu chạy ở .run/ cùng thư mục.
  const sibling = join(dirname(resolve(reportPath)), '.run');
  if (existsSync(join(sibling, 'final-findings.json'))) return sibling;
  const md = readFileSync(reportPath, 'utf8');
  const m = /(\.review\/(?:pr|runs)\/[^\s`|)]+)/.exec(md);
  if (!m) throw new Error('Report không có dòng "Run" trỏ tới thư mục dữ liệu chạy (report sinh từ kit < 0.2.0?)');
  return join(repoRootOf(reportPath), m[1].replace(/\/$/, ''));
}

export function loadFinals(reportPath) {
  const file = join(runDirOf(reportPath), 'final-findings.json');
  if (!existsSync(file)) throw new Error(`Không thấy ${file}`);
  const json = JSON.parse(readFileSync(file, 'utf8'));
  return Array.isArray(json) ? json : json.findings ?? [];
}

export function findFinding(finals, code) {
  return finals.find((f) => f.code === code) ?? finals.find((f) => f.id === code) ?? null;
}

export function makeEntry({ reportPath, finding, decision, reason = '', source = 'user', now = new Date() }) {
  if (!DECISIONS.includes(decision)) throw new Error(`decision phải thuộc ${DECISIONS.join('|')}`);
  if (decision !== 'accepted' && !reason.trim()) throw new Error('Bác hoặc sửa finding thì cần --reason, để retro biết vì sao');
  return {
    at: now.toISOString(),
    kit_version: kitVersion(),
    report: reportPath.split('\\').join('/'),
    code: finding.code ?? null,
    finding_id: finding.id ?? null,
    rule_id: finding.rule_id ?? null,
    severity: finding.severity ?? null,
    agent: finding.agent ?? null,
    file: finding.file ?? null,
    decision,
    reason,
    source,
  };
}

export function stats(entries, { min = 1 } = {}) {
  const group = (keyOf) => {
    const map = new Map();
    for (const e of entries) {
      for (const key of [].concat(keyOf(e) ?? 'unknown')) {
        const g = map.get(key) ?? { key, total: 0, accepted: 0, rejected: 0, modified: 0, reasons: [] };
        g.total += 1;
        g[e.decision] = (g[e.decision] ?? 0) + 1;
        if (e.decision !== 'accepted' && e.reason) g.reasons.push(e.reason);
        map.set(key, g);
      }
    }
    return [...map.values()]
      .filter((g) => g.total >= min)
      .map((g) => ({ ...g, reject_rate: Number(((g.rejected + g.modified) / g.total).toFixed(2)), reasons: g.reasons.slice(0, 10) }))
      .sort((a, b) => b.reject_rate - a.reject_rate || b.total - a.total);
  };
  return {
    total: entries.length,
    by_rule: group((e) => String(e.rule_id || 'unknown').split(/[,;\s]+/).filter(Boolean)),
    by_agent: group((e) => e.agent),
    by_severity: group((e) => e.severity),
    by_kit_version: group((e) => e.kit_version),
  };
}

export function readJsonl(file) {
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l, i) => {
      try {
        return JSON.parse(l);
      } catch {
        throw new Error(`${file}:${i + 1} không phải JSON`);
      }
    });
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'list') {
    const finals = loadFinals(args[0]);
    console.log(JSON.stringify(finals.map(({ code, id, severity, rule_id, agent, file, line, title }) => ({ code, id, severity, rule_id, agent, file, line, title })), null, 2));
  } else if (cmd === 'add') {
    const reportPath = resolve(args[0]);
    const code = arg(args, '--code');
    const finding = findFinding(loadFinals(reportPath), code);
    if (!finding) throw new Error(`Không thấy finding ${code} trong final-findings.json`);
    const entry = makeEntry({ reportPath, finding, decision: arg(args, '--decision'), reason: arg(args, '--reason') ?? '', source: arg(args, '--source') ?? 'user' });
    const out = join(repoRootOf(reportPath), '.review', 'feedback.jsonl');
    mkdirSync(dirname(out), { recursive: true });
    appendFileSync(out, JSON.stringify(entry) + '\n', 'utf8');
    console.log(JSON.stringify({ written: out, entry }, null, 2));
  } else if (cmd === 'stats') {
    const files = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--min');
    const entries = files.flatMap((f) => readJsonl(f));
    console.log(JSON.stringify(stats(entries, { min: Number(arg(args, '--min') ?? 1) }), null, 2));
  } else {
    throw new Error('Cách dùng: feedback.mjs <list|add|stats> ...');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.error(`feedback: ${err.message}`);
    process.exit(1);
  }
}
