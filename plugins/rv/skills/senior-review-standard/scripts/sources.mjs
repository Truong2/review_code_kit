#!/usr/bin/env node
// Tra cứu kho nguồn đối chiếu (sources/*.md): rule ↔ mục sách/docs/chuẩn mà rule dựa vào.
//
//   node sources.mjs lookup <RULE-ID...>   in các thẻ nguồn của rule (dùng khi chốt finding)
//   node sources.mjs get    <SRC-ID...>    in thẻ theo ID
//   node sources.mjs search <từ khoá...>   tìm thẻ theo từ khoá (tiêu đề nặng gấp 3), top 5
//   node sources.mjs check [--strict]      kiểm kho: ID trùng, thiếu Mục/Rule, rule không tồn tại,
//                                          rule chưa có nguồn (--strict: coi là lỗi). In JSON; exit 1 khi có lỗi.
//
// Định dạng thẻ: sources/README.md.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const SOURCES_DIR = resolve(HERE, '..', 'sources');
const INDEX_FILE = resolve(HERE, '..', 'references', 'rules-index.json');

const CARD_RE = /^## (SRC-([A-Z0-9]+)-(\d+)) · (.+)$/;
const RULE_ID_RE = /\b[A-Z]+-\d+\b/g;

function field(body, name) {
  const m = new RegExp(`^- \\*\\*${name}:\\*\\*\\s*(.+)$`, 'm').exec(body);
  return m ? m[1].trim() : null;
}

/** Đọc một file nguồn → { file, title, meta, key, cards[] }. */
export function parseSourceFile(text, file = '') {
  const lines = text.split(/\r?\n/);
  const title = (lines.find((l) => /^# /.test(l)) || '').replace(/^# /, '').trim();
  const firstCard = lines.findIndex((l) => CARD_RE.test(l));
  const head = (firstCard < 0 ? lines : lines.slice(0, firstCard)).join('\n');
  const meta = {
    type: field(head, 'Loại'),
    author: field(head, 'Tác giả/đơn vị'),
    license: field(head, 'License'),
    version: field(head, 'Phiên bản đối chiếu'),
    readAt: field(head, 'Đọc ngày'),
    origin: field(head, 'Gốc'),
  };
  const cards = [];
  let cur = null;
  const flush = () => {
    if (!cur) return;
    const body = cur.lines.join('\n').trim();
    const ruleField = field(body, 'Rule');
    cards.push({
      id: cur.id,
      key: cur.key,
      n: cur.n,
      title: cur.title,
      deprecated: /\(deprecated\)/i.test(cur.title),
      ref: field(body, 'Mục'),
      rules: ruleField ? [...ruleField.matchAll(RULE_ID_RE)].map((m) => m[0]) : [],
      hasQuote: /^- \*\*Trích:\*\*/m.test(body),
      body,
      file,
      source: title,
    });
  };
  for (const line of lines.slice(Math.max(firstCard, 0))) {
    const m = CARD_RE.exec(line);
    if (m) {
      flush();
      cur = { id: m[1], key: m[2], n: Number(m[3]), title: m[4].trim(), lines: [] };
    } else if (cur) cur.lines.push(line);
  }
  flush();
  return { file, title, meta, key: cards[0]?.key ?? null, cards };
}

export function loadSources(dir = SOURCES_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
    .map((f) => parseSourceFile(readFileSync(join(dir, f), 'utf8'), f));
}

const allCards = (sources) => sources.flatMap((s) => s.cards.map((c) => ({ ...c, license: s.meta.license, version: s.meta.version })));

export function lookup(ruleIds, sources = loadSources()) {
  const want = new Set(ruleIds);
  return allCards(sources).filter((c) => !c.deprecated && c.rules.some((r) => want.has(r)));
}

export function getCards(ids, sources = loadSources()) {
  const want = new Set(ids);
  return allCards(sources).filter((c) => want.has(c.id));
}

const tokens = (s) => String(s).toLowerCase().normalize('NFC').match(/[\p{L}\p{N}_]+/gu) ?? [];

export function search(query, sources = loadSources(), limit = 5) {
  const q = [...new Set(tokens(query))].filter((t) => t.length > 1);
  if (!q.length) return [];
  return allCards(sources)
    .filter((c) => !c.deprecated)
    .map((c) => {
      const t = tokens(c.title);
      const b = tokens(c.body);
      const score = q.reduce((s, w) => s + 3 * t.filter((x) => x === w).length + b.filter((x) => x === w).length, 0);
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.c);
}

export function checkCorpus({ sources = loadSources(), index = existsSync(INDEX_FILE) ? JSON.parse(readFileSync(INDEX_FILE, 'utf8')) : { rules: {} }, strict = false } = {}) {
  const errors = [];
  const warnings = [];
  const seen = new Map();
  const keyFile = new Map();
  for (const s of sources) {
    if (!s.title) errors.push(`${s.file}: thiếu tiêu đề "# <tên nguồn>"`);
    for (const k of ['type', 'license', 'readAt', 'origin']) if (!s.meta[k]) errors.push(`${s.file}: thiếu dòng meta ${k}`);
    if (!s.cards.length) errors.push(`${s.file}: không có thẻ SRC nào`);
    for (const c of s.cards) {
      if (seen.has(c.id)) errors.push(`${c.id} trùng ở ${seen.get(c.id)} và ${s.file}`);
      seen.set(c.id, s.file);
      if (keyFile.has(c.key) && keyFile.get(c.key) !== s.file) errors.push(`KEY ${c.key} dùng ở cả ${keyFile.get(c.key)} và ${s.file}`);
      keyFile.set(c.key, s.file);
      if (!c.ref) errors.push(`${c.id}: thiếu "- **Mục:**"`);
      if (!c.rules.length && !c.deprecated) errors.push(`${c.id}: thiếu "- **Rule:**"`);
      for (const r of c.rules) if (!index.rules[r]) errors.push(`${c.id}: rule ${r} không có trong rules-index.json`);
      if (!/^- \*\*Diễn giải:\*\*/m.test(c.body)) errors.push(`${c.id}: thiếu "- **Diễn giải:**"`);
      // Bản quyền đóng, hoặc license có điều khoản NonCommercial/NoDerivatives: chỉ diễn giải.
      const noQuote = /bản quyền|all rights reserved|copyright|\bBY-NC|\bNC-|-ND\b/i.test(s.meta.license || '');
      if (noQuote && c.hasQuote) errors.push(`${c.id}: nguồn có bản quyền hoặc license NC/ND (${s.meta.license}) không được có dòng Trích`);
      const quote = /^- \*\*Trích:\*\*\s*(.+)$/m.exec(c.body)?.[1] ?? '';
      if (tokens(quote).length > 30) errors.push(`${c.id}: Trích quá dài (${tokens(quote).length} từ, tối đa 25)`);
    }
  }
  const covered = new Set(allCards(sources).filter((c) => !c.deprecated).flatMap((c) => c.rules));
  const uncovered = Object.keys(index.rules).filter((r) => !covered.has(r) && !/deprecated/i.test(index.rules[r].summary || ''));
  if (uncovered.length) (strict ? errors : warnings).push(`${uncovered.length} rule chưa có nguồn: ${uncovered.join(', ')}`);
  return { status: errors.length ? 'FAILED' : 'PASSED', sources: sources.length, cards: seen.size, coverage: `${covered.size}/${Object.keys(index.rules).length}`, uncovered, errors, warnings };
}

/** In thẻ, gom theo nguồn: thông tin nguồn (license, phiên bản) in một lần mỗi nhóm để đỡ tốn context. */
export function formatCards(cards) {
  if (!cards.length) return '(không có thẻ nguồn)';
  const groups = new Map();
  for (const c of cards) {
    if (!groups.has(c.file)) groups.set(c.file, []);
    groups.get(c.file).push(c);
  }
  const out = [];
  for (const list of groups.values()) {
    const s = list[0];
    out.push(`# ${s.source}\n_License: ${s.license ?? '?'}${s.version ? ` · Phiên bản: ${s.version}` : ''}_\n`);
    for (const c of list) out.push(`## ${c.id} · ${c.title}\n\n${c.body}\n`);
  }
  return out.join('\n');
}

const printCards = (cards) => console.log(formatCards(cards));

function main([cmd, ...args]) {
  if (cmd === 'lookup') return printCards(lookup(args));
  if (cmd === 'get') return printCards(getCards(args));
  if (cmd === 'search') return printCards(search(args.join(' ')));
  if (cmd === 'check') {
    const r = checkCorpus({ strict: args.includes('--strict') });
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.status === 'PASSED' ? 0 : 1);
  }
  console.error('Dùng: node sources.mjs lookup <RULE-ID...> | get <SRC-ID...> | search <từ khoá...> | check [--strict]');
  process.exit(2);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) main(process.argv.slice(2));
