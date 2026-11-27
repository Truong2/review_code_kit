// Bố cục output trong repo dự án: .review/pr/<branch-slug>/{review.md, inline-comments.md, recheck.md, .run/}.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { importScript, tempDir, write } from './helpers.mjs';

const { branchSlug, prepare, ensureGitignore } = await importScript('run-dir.mjs');
const { runDirOf } = await importScript('feedback.mjs');

test('branchSlug: tên nhánh thành tên thư mục an toàn', () => {
  assert.equal(branchSlug('intern/khai_w2'), 'intern-khai_w2');
  assert.equal(branchSlug('refs/rv/mr-3'), 'mr-3');
  assert.equal(branchSlug('refs/heads/feature/a b'), 'feature-a-b');
  assert.equal(branchSlug('../../etc'), 'etc', 'không thoát ra ngoài .review/pr');
  assert.throws(() => branchSlug(''), /Thiếu tên nhánh/);
});

test('prepare: tạo run mới, xoá dữ liệu run cũ, giữ report vòng trước để đọc', () => {
  const repo = tempDir('rv-run-');
  const first = prepare(repo, 'feature/login');
  assert.equal(first.run_dir, join(repo, '.review', 'pr', 'feature-login', '.run'));
  assert.equal(first.report, join(repo, '.review', 'pr', 'feature-login', 'review.md'));
  assert.equal(first.previous, null);
  write(first.run_dir, 'findings-rv-design-2.json', '[]');
  write(repo, '.review/pr/feature-login/review.md', '# vòng 1\n');

  const second = prepare(repo, 'feature/login');
  assert.deepEqual(readdirSync(second.run_dir), ['previous-review.md'], 'findings cũ không được lọt sang lần chạy mới');
  assert.equal(readFileSync(second.previous, 'utf8'), '# vòng 1\n');
  assert.ok(existsSync(second.report), 'report cũ vẫn còn tới khi verifier ghi đè');
});

test('prepare --kind recheck dùng thư mục run riêng, không đụng dữ liệu của /rv:pr', () => {
  const repo = tempDir('rv-run-');
  const pr = prepare(repo, 'feat');
  write(pr.run_dir, 'final-findings.json', '[]');
  const rc = prepare(repo, 'feat', 'recheck');
  assert.equal(rc.run_dir, join(repo, '.review', 'pr', 'feat', '.run-recheck'));
  assert.ok(existsSync(join(pr.run_dir, 'final-findings.json')));
  assert.equal(runDirOf(pr.report), pr.run_dir, '/rv:feedback tìm dữ liệu chạy cạnh report');
});

test('.gitignore của .review bỏ qua pr/ và .base/, giữ dòng sẵn có, không lặp', () => {
  const repo = tempDir('rv-run-');
  write(repo, '.review/.gitignore', 'runs/\n');
  ensureGitignore(repo);
  ensureGitignore(repo);
  assert.equal(readFileSync(join(repo, '.review', '.gitignore'), 'utf8'), 'runs/\npr/\n.base/\n');
});
