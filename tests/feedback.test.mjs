import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { importScript, tempDir, write, SCRIPTS } from './helpers.mjs';

const { makeEntry, stats, findFinding } = await importScript('feedback.mjs');

const F = { id: 'c1', code: '🔴-1', rule_id: 'NEST-28', severity: 'critical', agent: 'rv-correctness', file: 'a.ts' };

test('bác finding mà không có lý do thì bị từ chối', () => {
  assert.throws(() => makeEntry({ reportPath: 'r.md', finding: F, decision: 'rejected' }), /reason/);
  assert.throws(() => makeEntry({ reportPath: 'r.md', finding: F, decision: 'maybe' }), /decision/);
  assert.equal(makeEntry({ reportPath: 'r.md', finding: F, decision: 'accepted' }).rule_id, 'NEST-28');
});

test('stats: tỉ lệ bị bác theo rule, tách rule ghép, lọc theo --min', () => {
  const e = (rule_id, decision) => ({ rule_id, decision, agent: 'rv-design', severity: 'minor', reason: decision === 'accepted' ? '' : 'sai' });
  const s = stats([e('CC-1', 'rejected'), e('CC-1', 'rejected'), e('CC-1', 'accepted'), e('NEST-7, L-1.4', 'accepted')], { min: 1 });
  const cc1 = s.by_rule.find((g) => g.key === 'CC-1');
  assert.equal(cc1.total, 3);
  assert.equal(cc1.reject_rate, 0.67);
  assert.ok(s.by_rule.find((g) => g.key === 'L-1.4'), 'rule ghép được tách');
  assert.equal(stats([e('CC-1', 'rejected')], { min: 2 }).by_rule.length, 0);
});

test('findFinding theo code hoặc id', () => {
  assert.equal(findFinding([F], '🔴-1'), F);
  assert.equal(findFinding([F], 'c1'), F);
  assert.equal(findFinding([F], 'x'), null);
});

test('CLI add ghi .review/feedback.jsonl của repo chứa report', () => {
  const repo = tempDir('rv-fb-');
  write(repo, '.review/pr/feat/.run/final-findings.json', JSON.stringify([F]));
  const report = write(repo, '.review/pr/feat/review.md', '| Run | `.review/pr/feat/.run` |\n');
  execFileSync('node', [join(SCRIPTS, 'feedback.mjs'), 'add', report, '--code', '🔴-1', '--decision', 'rejected', '--reason', 'đã có constraint ở DB'], { stdio: 'pipe' });
  const line = JSON.parse(readFileSync(join(repo, '.review', 'feedback.jsonl'), 'utf8').trim());
  assert.equal(line.decision, 'rejected');
  assert.equal(line.rule_id, 'NEST-28');
  assert.equal(line.kit_version, JSON.parse(readFileSync(join(SCRIPTS, '..', '..', '..', '.claude-plugin', 'plugin.json'), 'utf8')).version);
});
