#!/usr/bin/env node
// Đánh dấu finding nào comment inline được trên GitHub (dòng nằm trong cùng một hunk phía phải của diff).
//
//   node check-lines.mjs <diff.patch> <findings.json>
//
// findings.json: mảng finding (schema trong SKILL.md) hoặc { findings: [...] }.
// In ra JSON: [{ id, file, line, end_line, inline: true|false, reason? }]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const here = new URL('.', import.meta.url);
const { parseDiffRightLines } = await import(new URL('post-review.mjs', here).href);

const [diffPath, findingsPath] = process.argv.slice(2);
if (!diffPath || !findingsPath) {
  console.error('Cách dùng: check-lines.mjs <diff.patch> <findings.json>');
  process.exit(1);
}
const diff = parseDiffRightLines(readFileSync(resolve(diffPath), 'utf8'));
const raw = JSON.parse(readFileSync(resolve(findingsPath), 'utf8'));
const findings = Array.isArray(raw) ? raw : raw.findings ?? [];

const result = findings.map((f) => {
  const start = Number(f.line);
  const end = Number(f.end_line ?? f.line);
  const lines = diff.get(f.file);
  if (!lines) return { id: f.id, file: f.file, line: start, end_line: end, inline: false, reason: 'file không có trong diff' };
  const a = lines.get(start);
  const b = lines.get(end);
  if (a === undefined || b === undefined) return { id: f.id, file: f.file, line: start, end_line: end, inline: false, reason: 'dòng nằm ngoài hunk' };
  if (a !== b) return { id: f.id, file: f.file, line: start, end_line: end, inline: false, reason: 'dải dòng trải qua 2 hunk, thu hẹp lại' };
  return { id: f.id, file: f.file, line: start, end_line: end, inline: true };
});
console.log(JSON.stringify(result, null, 2));
