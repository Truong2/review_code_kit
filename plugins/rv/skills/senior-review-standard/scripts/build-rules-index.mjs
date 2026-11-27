#!/usr/bin/env node
// Sinh references/rules-index.json từ các bảng rule trong references/*.md.
//
//   node build-rules-index.mjs          ghi file
//   node build-rules-index.mjs --check  không ghi; exit 1 nếu file đang có khác bản sinh ra (dùng trong CI)
//
// Một rule là: hàng bảng có ô đầu dạng `PREFIX-n`, hoặc tiêu đề có `(PREFIX-n)`.
// Mức mặc định lấy icon đầu tiên trong hàng (🔴 🟠 🟡 💡); không có thì null (xem file gốc).
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REFERENCES_DIR = resolve(HERE, '..', 'references');
export const INDEX_FILE = join(REFERENCES_DIR, 'rules-index.json');
export const RULE_PREFIXES = ['SPEC', 'CC', 'LG', 'SEC', 'TST', 'NEST', 'EXP', 'RE', 'NX'];

const ROW_RE = new RegExp(`^\\|\\s*(${RULE_PREFIXES.join('|')})-(\\d+)\\s*\\|(.*)$`);
const HEADING_RE = new RegExp(`^#{2,4} .*\\((${RULE_PREFIXES.join('|')})-(\\d+)\\)`);
const SEVERITY = { '🔴': 'critical', '🟠': 'major', '🟡': 'minor', '💡': 'suggestion' };

function firstSeverity(text) {
  let best = null;
  let pos = Infinity;
  for (const [icon, name] of Object.entries(SEVERITY)) {
    const i = text.indexOf(icon);
    if (i >= 0 && i < pos) {
      pos = i;
      best = name;
    }
  }
  return best;
}

function summaryOf(cells) {
  const text = cells.split('|').map((c) => c.trim()).filter(Boolean)[0] ?? '';
  return text.replace(/\*\*/g, '').slice(0, 160);
}

export function buildIndex(dir = REFERENCES_DIR) {
  const rules = {};
  const duplicates = [];
  const files = readdirSync(dir).filter((f) => /^\d\d-.*\.md$/.test(f)).sort();
  for (const file of files) {
    const text = readFileSync(join(dir, file), 'utf8');
    // Mức mặc định của cả file khi hàng không ghi icon: <!-- rv:default-severity minor -->
    const fileDefault = /<!--\s*rv:default-severity\s+(critical|major|minor|suggestion)\s*-->/.exec(text)?.[1] ?? null;
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      let m = ROW_RE.exec(line);
      let entry = null;
      if (m) entry = { id: `${m[1]}-${m[2]}`, severity: firstSeverity(m[3]) ?? fileDefault, summary: summaryOf(m[3]) };
      else if ((m = HEADING_RE.exec(line))) entry = { id: `${m[1]}-${m[2]}`, severity: firstSeverity(lines.slice(i, i + 12).join('\n')) ?? fileDefault, summary: line.replace(/^#+\s*/, '') };
      if (!entry) return;
      if (rules[entry.id]) {
        duplicates.push(`${entry.id}: ${rules[entry.id].file}:${rules[entry.id].line} và ${file}:${i + 1}`);
        return;
      }
      rules[entry.id] = { file, line: i + 1, severity: entry.severity, summary: entry.summary };
    });
  }
  const sorted = Object.fromEntries(
    Object.entries(rules).sort(([a], [b]) => {
      const [pa, na] = a.split('-');
      const [pb, nb] = b.split('-');
      return RULE_PREFIXES.indexOf(pa) - RULE_PREFIXES.indexOf(pb) || Number(na) - Number(nb);
    }),
  );
  return { rules: sorted, duplicates };
}

/** Các ID được nhắc tới (kể cả dạng khoảng `NEST-1..5`) trong một văn bản. */
export function referencedIds(text) {
  const ids = new Set();
  const re = new RegExp(`\\b(${RULE_PREFIXES.join('|')})-(\\d+)(?:\\.\\.(\\d+))?`, 'g');
  let m;
  while ((m = re.exec(text))) {
    ids.add(`${m[1]}-${m[2]}`);
    if (m[3]) ids.add(`${m[1]}-${m[3]}`);
  }
  return [...ids];
}

export function loadIndex() {
  return existsSync(INDEX_FILE) ? JSON.parse(readFileSync(INDEX_FILE, 'utf8')) : null;
}

function main() {
  const check = process.argv.includes('--check');
  const { rules, duplicates } = buildIndex();
  if (duplicates.length) {
    console.error(`ID rule bị trùng:\n- ${duplicates.join('\n- ')}`);
    process.exit(1);
  }
  const content = JSON.stringify({ generatedBy: 'scripts/build-rules-index.mjs', count: Object.keys(rules).length, rules }, null, 2) + '\n';
  if (check) {
    const current = existsSync(INDEX_FILE) ? readFileSync(INDEX_FILE, 'utf8').replace(/\r\n/g, '\n') : '';
    if (current !== content) {
      console.error('rules-index.json đã cũ: chạy `node scripts/build-rules-index.mjs` rồi commit.');
      process.exit(1);
    }
    console.log(`rules-index.json khớp (${Object.keys(rules).length} rule).`);
    return;
  }
  writeFileSync(INDEX_FILE, content, 'utf8');
  console.log(`Đã ghi ${INDEX_FILE} (${Object.keys(rules).length} rule).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
