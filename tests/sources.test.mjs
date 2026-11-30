// Kho nguồn đối chiếu: parse thẻ, tra cứu theo rule/từ khoá, kiểm luật kho, kiểm source_refs của finding.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importScript } from './helpers.mjs';

const { parseSourceFile, lookup, search, getCards, checkCorpus } = await importScript('sources.mjs');
const { checkSourceRefs } = await importScript('validate-output.mjs');

const HEAD = (license) => `# Nguồn thử

- **Loại:** docs chính thức
- **Tác giả/đơn vị:** Ai đó
- **License:** ${license}
- **Phiên bản đối chiếu:** 1.0
- **Đọc ngày:** 2026-11-27
- **Gốc:** https://example.com
`;

const OPEN = parseSourceFile(`${HEAD('MIT')}
## SRC-DEMO-1 · Hook chỉ gọi ở cấp cao nhất

- **Mục:** https://example.com/rules#top-level
- **Rule:** RE-1, RE-2
- **Diễn giải:**
  - Không gọi Hook trong điều kiện hoặc vòng lặp.
- **Trích:** "Only call Hooks at the top level."

## SRC-DEMO-2 · Effect không dùng để tính state dẫn xuất

- **Mục:** https://example.com/effects#derived
- **Rule:** RE-9
- **Diễn giải:**
  - Giá trị tính được từ props/state thì tính khi render.
`, 'demo.md');

const INDEX = { rules: { 'RE-1': { summary: 'a' }, 'RE-2': { summary: 'b' }, 'RE-9': { summary: 'c' }, 'RE-10': { summary: 'd' } } };

test('parse thẻ: id, mục, rule, có trích, meta file', () => {
  assert.equal(OPEN.title, 'Nguồn thử');
  assert.equal(OPEN.meta.license, 'MIT');
  assert.deepEqual(OPEN.cards.map((c) => [c.id, c.rules, c.hasQuote]), [
    ['SRC-DEMO-1', ['RE-1', 'RE-2'], true],
    ['SRC-DEMO-2', ['RE-9'], false],
  ]);
  assert.equal(OPEN.cards[0].ref, 'https://example.com/rules#top-level');
});

test('lookup theo rule, get theo id, search ưu tiên tiêu đề', () => {
  assert.deepEqual(lookup(['RE-2'], [OPEN]).map((c) => c.id), ['SRC-DEMO-1']);
  assert.deepEqual(lookup(['RE-10'], [OPEN]), []);
  assert.deepEqual(getCards(['SRC-DEMO-2'], [OPEN]).map((c) => c.id), ['SRC-DEMO-2']);
  assert.equal(search('effect dẫn xuất', [OPEN])[0].id, 'SRC-DEMO-2');
});

test('check: báo rule chưa có nguồn; --strict coi là lỗi', () => {
  const r = checkCorpus({ sources: [OPEN], index: INDEX });
  assert.equal(r.status, 'PASSED');
  assert.deepEqual(r.uncovered, ['RE-10']);
  assert.equal(checkCorpus({ sources: [OPEN], index: INDEX, strict: true }).status, 'FAILED');
});

test('check: sách có bản quyền không được trích; rule lạ, ID trùng, thiếu Mục đều là lỗi', () => {
  const book = parseSourceFile(`${HEAD('bản quyền (NXB) — chỉ diễn giải')}
## SRC-BOOK-1 · Tham số cờ

- **Mục:** Sách X (2008), ch.17, F3
- **Rule:** RE-1, XX-9
- **Diễn giải:**
  - Tham số boolean chọn hành vi làm hàm làm hai việc.
- **Trích:** "nguyên văn sách"

## SRC-BOOK-1 · Trùng ID

- **Rule:** RE-2
- **Diễn giải:**
  - x
`, 'book.md');
  const r = checkCorpus({ sources: [OPEN, book], index: INDEX });
  assert.equal(r.status, 'FAILED');
  const text = r.errors.join('\n');
  assert.match(text, /SRC-BOOK-1: nguồn có bản quyền .* không được có dòng Trích/);
  assert.match(text, /rule XX-9 không có trong rules-index/);
  assert.match(text, /SRC-BOOK-1 trùng/);
  assert.match(text, /thiếu "- \*\*Mục:\*\*"/);
});

test('source_refs của final-findings: SRC không tồn tại là lỗi, rule có nguồn mà không ghi là cảnh báo', () => {
  const finals = [
    { code: '🟠-1', severity: 'major', rule_id: 'RE-9', source_refs: ['SRC-DEMO-2'] },
    { code: '🟠-2', severity: 'major', rule_id: 'RE-1', source_refs: ['SRC-NOPE-1'] },
    { code: '🔴-1', severity: 'critical', rule_id: 'RE-2' },
    { severity: 'minor', rule_id: 'PRJ-3' },
    { severity: 'praise', rule_id: 'RE-1' },
  ];
  const r = checkSourceRefs(finals, [OPEN]);
  assert.deepEqual(r.errors, ['final-findings[1]: source_refs SRC-NOPE-1 không có trong sources/']);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /🔴-1/);
  assert.deepEqual(checkSourceRefs(finals, []), { errors: [], warnings: [] }, 'chưa có kho nguồn thì bỏ qua');
});
