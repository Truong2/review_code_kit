// Dựng lại workspace của từng case eval (không gọi API) để chắc scaffold và fixture còn đúng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { KIT, tempDir, git, importFrom, SCRIPTS } from './helpers.mjs';

const { CASES, renderCase } = await importFrom(join(KIT, 'evals', 'build-cases.mjs'));

test('case eval trên đĩa khớp build-cases.mjs', () => {
  for (const name of Object.keys(CASES)) {
    for (const [rel, content] of Object.entries(renderCase(name))) {
      const p = join(KIT, 'evals', name, rel);
      assert.ok(existsSync(p), `thiếu ${name}/${rel}: chạy node evals/build-cases.mjs`);
      assert.equal(readFileSync(p, 'utf8').replace(/\r\n/g, '\n'), content, `${name}/${rel} lệch`);
    }
  }
});

for (const [name, c] of Object.entries(CASES)) {
  test(`scaffold ${name}: repo có main + feature-users, diff khác rỗng, context đúng trạng thái`, () => {
    const ws = tempDir(`rv-eval-${name}-`);
    execFileSync('node', [join(KIT, 'evals', name, 'scaffold.mjs')], { cwd: ws, stdio: 'pipe' });
    assert.equal(git(ws, 'rev-parse', '--abbrev-ref', 'HEAD'), 'feature-users');
    assert.ok(git(ws, 'diff', '--name-only', 'main...feature-users').length > 0);
    assert.ok(existsSync(join(ws, '.review', 'profile.md')));
    const check = JSON.parse(execFileSync('node', [join(SCRIPTS, 'context-fingerprint.mjs'), 'check', ws, '--base', 'main', '--head', 'feature-users'], { encoding: 'utf8' }));
    if (c.scaffold.withContext === false) {
      assert.equal(check.status, 'missing');
    } else {
      assert.equal(check.status, 'fresh', JSON.stringify(check.reasons));
      assert.equal(check.contextIncludesHead, false);
    }
  });
}

test('frontmatter prompt.md/grader: giá trị chuỗi có ": " phải được đặt trong nháy (YAML hợp lệ)', () => {
  for (const name of Object.keys(CASES)) {
    for (const [rel, content] of Object.entries(renderCase(name))) {
      if (!rel.endsWith('.md')) continue;
      const fm = /^---\n([\s\S]*?)\n---/.exec(content)?.[1] ?? '';
      for (const line of fm.split('\n')) {
        const m = /^\s*[a-z_]+:\s+(.*)$/.exec(line);
        if (!m) continue;
        const value = m[1];
        if (/^["'[{]/.test(value)) continue;
        assert.ok(!/:\s/.test(value), `${name}/${rel}: giá trị chứa ": " mà không có nháy: ${line}`);
      }
    }
  }
});

test('mỗi bug trong expected-bugs.json có một grader', () => {
  for (const [fixture, kase] of [['be-mini', 'be-seeded-bugs'], ['fe-mini', 'fe-seeded-bugs']]) {
    const { bugs } = JSON.parse(readFileSync(join(KIT, 'evals', 'fixtures', fixture, 'expected-bugs.json'), 'utf8'));
    for (const b of bugs) assert.ok(existsSync(join(KIT, 'evals', kase, 'graders', `bug-${b.id.toLowerCase()}.md`)), `${kase} thiếu grader cho ${b.id}`);
  }
});
