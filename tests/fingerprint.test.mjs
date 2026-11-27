import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { importScript, tempDir, write, git } from './helpers.mjs';

const { writeSources, checkSources, discover, resolveSha } = await importScript('context-fingerprint.mjs');

/** Repo có main (base) và feature (PR đã sửa docs + code), đang checkout feature. */
function setup() {
  const repo = tempDir('rv-fp-');
  git(repo, 'init', '-q');
  write(repo, 'docs/architecture.md', '# Kiến trúc v1\n');
  write(repo, 'docs/api-contract.md', '# Contract v1\n');
  write(repo, 'src/main.ts', 'bootstrap();\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-qm', 'base');
  git(repo, 'checkout', '-qb', 'feature');
  write(repo, 'docs/architecture.md', '# Kiến trúc do PR sửa\n');
  write(repo, 'src/main.ts', 'bootstrap(); // PR\n');
  git(repo, 'commit', '-qam', 'pr change');
  write(repo, '.review/project-context.md', '# ctx\n');
  return repo;
}

test('write băm theo base, không theo working tree của nhánh PR', () => {
  const repo = setup();
  const r = writeSources(repo, { base: 'main', arch: ['docs/architecture.md', 'src/main.ts'], spec: ['docs/api-contract.md'] });
  assert.equal(r.base_sha, resolveSha(repo, 'main'));
  const saved = JSON.parse(readFileSync(join(repo, '.review/.fingerprint.json'), 'utf8'));
  assert.equal(saved.base_ref, 'main');
  const c = checkSources(repo, { base: 'main' });
  assert.equal(c.status, 'fresh', 'đứng ở nhánh PR đã sửa docs nhưng base không đổi thì vẫn fresh');
});

test('nguồn kiến trúc đổi trên base thì stale; spec đổi chỉ báo specChanged', () => {
  const repo = setup();
  writeSources(repo, { base: 'main', arch: ['docs/architecture.md'], spec: ['docs/api-contract.md'] });
  git(repo, 'checkout', '-q', 'main');
  write(repo, 'docs/api-contract.md', '# Contract v2\n');
  git(repo, 'commit', '-qam', 'spec v2');
  let c = checkSources(repo, { base: 'main' });
  assert.equal(c.status, 'fresh');
  assert.deepEqual(c.specChanged, ['docs/api-contract.md']);
  write(repo, 'docs/architecture.md', '# Kiến trúc v2\n');
  git(repo, 'commit', '-qam', 'arch v2');
  c = checkSources(repo, { base: 'main' });
  assert.equal(c.status, 'stale');
  assert.ok(c.reasons.some((r) => r.includes('docs/architecture.md')));
});

test('base đi trước quá ngưỡng commit thì stale', () => {
  const repo = setup();
  writeSources(repo, { base: 'main', arch: ['docs/architecture.md'], spec: [] });
  git(repo, 'checkout', '-q', 'main');
  for (let i = 0; i < 3; i++) {
    write(repo, `src/f${i}.ts`, `${i}\n`);
    git(repo, 'add', '.');
    git(repo, 'commit', '-qm', `c${i}`);
  }
  const c = checkSources(repo, { base: 'main', maxBehind: 2 });
  assert.equal(c.behind, 3);
  assert.equal(c.status, 'stale');
});

test('context sinh từ chính commit PR thì contextIncludesHead; đổi base cũng bị báo', () => {
  const repo = setup();
  writeSources(repo, { base: 'feature', arch: ['docs/architecture.md'], spec: [] });
  assert.equal(checkSources(repo, { base: 'feature', head: 'feature' }).contextIncludesHead, true);
  const d = checkSources(repo, { base: 'main', head: 'feature' });
  assert.ok(d.reasons.some((r) => r.includes('base feature')));
});

test('context của phiên bản cũ (tên file cũ, không có base_sha) vẫn đọc được và bị coi là stale', () => {
  const repo = setup();
  write(repo, '.review/context-sources.json', JSON.stringify({ arch: {}, spec: {} }));
  assert.equal(checkSources(repo, {}).status, 'stale');
});

test('thiếu --base thì write từ chối', () => {
  const repo = setup();
  assert.throws(() => writeSources(repo, { arch: ['docs/architecture.md'], spec: [] }), /--base/);
});

test('discover đọc cây của commit, bỏ qua thư mục review/plan', () => {
  const repo = setup();
  git(repo, 'checkout', '-q', 'main');
  write(repo, 'docs/reviews/old-architecture.md', 'x');
  write(repo, 'docs/srs/login.md', 'x');
  git(repo, 'add', '.');
  git(repo, 'commit', '-qm', 'docs');
  const d = discover(repo, resolveSha(repo, 'main'));
  assert.deepEqual(d.arch, ['docs/architecture.md']);
  assert.deepEqual(d.spec.sort(), ['docs/api-contract.md', 'docs/srs/login.md']);
});
