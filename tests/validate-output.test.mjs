import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { importScript, tempDir, write, SAMPLE_DIFF } from './helpers.mjs';

const { validateRun, validateFinding, validateRuleId, repoRootOfRun } = await importScript('validate-output.mjs');
const { loadIndex } = await importScript('build-rules-index.mjs');

const FINAL = [
  {
    id: 'c1', agent: 'rv-correctness', code: '🔴-1', file: 'src/a.ts', line: 2, end_line: 4, rule_id: 'NEST-28', severity: 'critical',
    title: 'Migration drop FK của bảng khác', scenario: 'Chạy migration → mất FK', fix: 'Bỏ lệnh DROP',
  },
  {
    id: 's1', agent: 'rv-spec', code: '🟠-1', file: 'src/b.ts', line: 11, rule_id: 'SPEC-2', severity: 'major',
    title: 'POST trả 201', scenario: 'FE kiểm 200 → báo lỗi', fix: '@HttpCode(200)', evidence_doc: 'docs/api-contract.md:12 "trả 200"',
  },
  { id: 'p1', agent: 'rv-design', file: 'src/a.ts', line: 6, rule_id: 'PRJ-1', severity: 'praise', title: 'Dùng mapper', evidence_doc: 'ctx' },
];

const REPORT = `# Review PR: \`feature\` → \`main\`

| Run | \`.review/pr/feature/.run\` |

**Kết luận: ❌ Cần sửa trước khi merge.**

## 1. Khớp tài liệu mô tả

| Đơn vị | Tài liệu | Kết quả |
|---|---|---|
| POST /x | api-contract §4 | ⚠️ Lệch |

## 3. Điểm làm tốt (giữ lại)

- Dùng mapper.

## 4. Phát hiện chi tiết

### 🔴-1. Migration drop FK của bảng khác *(mới)*

Chi tiết.

### 🟠-1. POST trả 201 *(mới)*

Chi tiết.

## 5. Test

- Thiếu test.

## 6. Câu hỏi / tài liệu lệch

1. Không có.

## 8. Việc phải làm trước khi merge (theo thứ tự)

1. Sửa 🔴-1.
`;

const INLINE = `# Comment inline

- **Số dòng** tính tại commit \`abc1234\`.

## 1. \`src/a.ts\`

### C01 · dòng 2–4 · 🔴 (🔴-1) · NEST-28

Bỏ lệnh DROP.

## 2. \`src/b.ts\`

### C02 · dòng 11 · 🟠 (🟠-1) · SPEC-2

Thêm @HttpCode.

## 3. Comment chung

### G1 · Kết luận review

Request changes.
`;

function setupRun({ final = FINAL, report = REPORT, inline = INLINE, mode = 'team' } = {}) {
  const repo = tempDir('rv-val-');
  write(repo, '.review/project-context.md', '| PRJ-1 | Dùng mapper | a.ts:1 | 🟠 |\n');
  write(repo, '.review/profile.md', '---\nbaseline_doc: ""\n---\n');
  const runDir = join(repo, '.review', 'pr', 'feature', '.run');
  write(runDir, 'pr.json', JSON.stringify({ mode, head_sha: 'abc1234def', depth: 'standard' }));
  write(runDir, 'diff.patch', SAMPLE_DIFF);
  write(runDir, 'findings-rv-correctness.json', JSON.stringify([FINAL[0]]));
  write(runDir, 'findings-rv-spec.json', JSON.stringify({ conformance: [], findings: [FINAL[1]], questions: [] }));
  write(runDir, 'final-findings.json', JSON.stringify(final));
  const reportPath = write(repo, '.review/pr/feature/review.md', report);
  const inlinePath = write(repo, '.review/pr/feature/inline-comments.md', inline);
  return { repo, runDir, reportPath, inlinePath };
}

test('output đúng chuẩn thì PASSED', () => {
  const { runDir, reportPath, inlinePath } = setupRun();
  const r = validateRun({ runDir, report: reportPath, inline: inlinePath });
  assert.deepEqual(r.errors, []);
  assert.equal(r.status, 'PASSED');
});

test('comment inline nằm ngoài hunk hoặc tiêu đề lệch mẫu thì FAILED', () => {
  const bad = INLINE.replace('dòng 11 ·', 'dòng 12–41 ·').replace('### C01 · dòng 2–4', '### C01 · `a.ts` dòng 2–4');
  const { runDir, reportPath, inlinePath } = setupRun({ inline: bad });
  const r = validateRun({ runDir, report: reportPath, inline: inlinePath });
  assert.equal(r.status, 'FAILED');
  assert.ok(r.errors.some((e) => e.includes('C02') && e.includes('hunk')));
  assert.ok(r.errors.some((e) => e.includes('lệch mẫu')));
});

test('mã 🔴/🟠 phải khớp giữa final-findings, report và inline', () => {
  const report = REPORT.replace('### 🟠-1. POST trả 201', '### 🟠-2. POST trả 201');
  const { runDir, reportPath, inlinePath } = setupRun({ report });
  const r = validateRun({ runDir, report: reportPath, inline: inlinePath });
  assert.ok(r.errors.some((e) => e.includes('🟠-2') && e.includes('final-findings không có')));
  assert.ok(r.errors.some((e) => e.includes('🟠-1') && e.includes('report không có')));
});

test('mode intern đòi bảng điểm và câu hỏi buổi review; placeholder bị bắt', () => {
  const { runDir, reportPath, inlinePath } = setupRun({ mode: 'intern', report: REPORT.replace('Chi tiết.', '<tên nếu biết>') });
  const r = validateRun({ runDir, report: reportPath, inline: inlinePath });
  assert.ok(r.errors.some((e) => e.includes('Bảng điểm')));
  assert.ok(r.errors.some((e) => e.includes('Câu hỏi cho buổi review')));
  assert.ok(r.errors.some((e) => e.includes('placeholder')));
});

test('thiếu final-findings hoặc sha lệch head thì FAILED', () => {
  const { runDir, reportPath, inlinePath } = setupRun({ inline: INLINE.replace('abc1234', 'fff9999') });
  rmSync(join(runDir, 'final-findings.json'));
  const r = validateRun({ runDir, report: reportPath, inline: inlinePath });
  assert.ok(r.errors.some((e) => e.includes('final-findings.json')));
  assert.ok(r.errors.some((e) => e.includes('fff9999')));
});

test('schema finding: lỗi thiếu scenario/fix, SPEC thiếu evidence_doc, severity lạ', () => {
  const ctx = { index: loadIndex(), prjIds: new Set(['PRJ-1']), baselineDoc: '' };
  const errs = validateFinding({ file: 'a', line: 1, rule_id: 'SPEC-2', severity: 'major', title: 't' }, 'x', ctx);
  assert.ok(errs.some((e) => e.includes('scenario')));
  assert.ok(errs.some((e) => e.includes('fix')));
  assert.ok(errs.some((e) => e.includes('evidence_doc')));
  assert.ok(validateFinding({ file: 'a', line: 1, rule_id: 'CC-1', severity: 'blocker', title: 't' }, 'x', ctx).some((e) => e.includes('severity')));
});

test('rule_id: ID có trong index, PRJ có trong context, ID baseline chỉ khi có baseline_doc', () => {
  const index = loadIndex();
  assert.deepEqual(validateRuleId('NEST-7', { index }), []);
  assert.ok(validateRuleId('NEST-999', { index }).length > 0);
  assert.ok(validateRuleId('PRJ-9', { index, prjIds: new Set(['PRJ-1']) }).length > 0);
  assert.ok(validateRuleId('L-1.4', { index, baselineDoc: '' }).length > 0);
  assert.deepEqual(validateRuleId('NEST-7, L-1.4', { index, baselineDoc: 'D:/baseline.md' }), []);
});

test('CLI trả exit 1 khi FAILED', async () => {
  const { execFileSync } = await import('node:child_process');
  const { SCRIPTS } = await import('./helpers.mjs');
  const { runDir, reportPath, inlinePath } = setupRun();
  writeFileSync(inlinePath, readFileSync(inlinePath, 'utf8').replace('dòng 11 ·', 'dòng 99 ·'));
  assert.throws(() => execFileSync('node', [join(SCRIPTS, 'validate-output.mjs'), runDir, '--report', reportPath, '--inline', inlinePath], { stdio: 'pipe' }), (err) => err.status === 1);
});

test('repoRootOfRun: tìm đúng repo root với bố cục 0.4.0 và bố cục cũ (lỗi thật: đi lên 3 cấp chỉ tới .review/)', () => {
  const repo = join('/x', 'repo');
  assert.equal(repoRootOfRun(join(repo, '.review', 'pr', 'feature', '.run')), resolve(repo));
  assert.equal(repoRootOfRun(join(repo, '.review', 'pr', 'feature', '.run-recheck')), resolve(repo));
  assert.equal(repoRootOfRun(join(repo, '.review', 'runs', 'feature-abc')), resolve(repo));
});
