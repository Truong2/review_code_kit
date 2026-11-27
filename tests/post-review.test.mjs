import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importScript, SAMPLE_DIFF } from './helpers.mjs';

const { parseInlineComments, parseDiffRightLines } = await importScript('post-review.mjs');

const FENCE = '```';
const MD = [
  '# Comment inline',
  '',
  '- **Số dòng** tính tại commit `abc1234` (phía file mới).',
  '',
  '<!-- ĐỊNH DẠNG BẮT BUỘC:',
  '  ## <số>. `<file>`',
  '  ### C01 · dòng 1 · 🔴 (🔴-1) · X -->',
  '',
  '---',
  '',
  '## 1. `src/a.ts`',
  '',
  '### C01 · dòng 2–4 · 🔴 (🔴-1) · NEST-28',
  '',
  'Thân comment.',
  '',
  `${FENCE}suggestion`,
  'fixed',
  FENCE,
  '',
  '### C02 · dòng 6 · 👍',
  '',
  'Tốt.',
  '',
  '---',
  '',
  '## 2. `src/dto/*` và `x.ts`',
  '',
  '### C03 · `dto/a.ts` dòng 4 · 🟠 (🟠-1)',
  '',
  'Lệch mẫu.',
  '',
  '### C04 · dòng 15 và 18 · 🟡',
  '',
  'Lệch mẫu kiểu khác.',
  '',
  '## 3. Comment chung',
  '',
  '### G1 · Kết luận review',
  '',
  'Request changes.',
  '',
].join('\n');

test('parse comment đúng mẫu, giữ dải dòng và thân có suggestion', () => {
  const p = parseInlineComments(MD);
  assert.equal(p.sha, 'abc1234');
  assert.deepEqual(
    p.comments.map(({ id, path, start, end }) => ({ id, path, start, end })),
    [
      { id: 'C01', path: 'src/a.ts', start: 2, end: 4 },
      { id: 'C02', path: 'src/a.ts', start: 6, end: 6 },
    ],
  );
  assert.ok(p.comments[0].body.includes(`${FENCE}suggestion\nfixed\n${FENCE}`));
  assert.ok(!p.comments[1].body.includes('---'), 'dấu --- cuối section bị cắt');
});

test('comment lệch mẫu không bị mất mà vào unparsed', () => {
  const p = parseInlineComments(MD);
  assert.deepEqual(p.unparsed.map((u) => u.id), ['C03', 'C04']);
  assert.match(p.unparsed[0].body, /Lệch mẫu/);
});

test('comment chung parse theo ### Gx', () => {
  const p = parseInlineComments(MD);
  assert.deepEqual(p.general.map((g) => g.id), ['G1']);
});

test('khối HTML comment của template không bị coi là comment', () => {
  const p = parseInlineComments(MD);
  assert.ok(!p.comments.some((c) => c.label === 'X'));
});

test('CRLF parse giống LF', () => {
  const p = parseInlineComments(MD.replace(/\n/g, '\r\n'));
  assert.equal(p.comments.length, 2);
  assert.equal(p.unparsed.length, 2);
});

test('diff: chỉ dòng phía phải (+ và context) được tính, kèm số hunk', () => {
  const d = parseDiffRightLines(SAMPLE_DIFF);
  assert.deepEqual([...d.get('src/a.ts').keys()], [1, 2, 3, 4, 5, 6]);
  const b = d.get('src/b.ts');
  assert.deepEqual([...b.keys()], [10, 11, 12, 41, 42]);
  assert.equal(b.get(10), b.get(12));
  assert.notEqual(b.get(12), b.get(41), 'hai hunk khác nhau');
});

test('diff CRLF vẫn parse được', () => {
  const d = parseDiffRightLines(SAMPLE_DIFF.replace(/\n/g, '\r\n'));
  assert.equal(d.get('src/a.ts').size, 6);
});
