// Kiểm template CI: logic "công tắc" của GitHub workflow (chạy thật đoạn github-script), rule label của GitLab,
// và script tạo label idempotent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SKILL, importScript } from './helpers.mjs';

const GH = readFileSync(join(SKILL, 'templates', 'github-action', 'rv-review.yml'), 'utf8');
const GL = readFileSync(join(SKILL, 'templates', 'gitlab-ci', 'rv-review.gitlab-ci.yml'), 'utf8');

/** Lấy đoạn `script: |` của step github-script và dựng thành hàm async(context, github, core). */
function gateFn() {
  const m = /script: \|\n([\s\S]*?)\n\n {2}review:/.exec(GH.replace(/\r\n/g, '\n'));
  assert.ok(m, 'không tìm thấy github-script trong workflow');
  const code = m[1].split('\n').map((l) => l.replace(/^ {12}/, '')).join('\n');
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
  return new AsyncFunction('context', 'github', 'core', code);
}

async function decide(event) {
  const out = {};
  const reactions = [];
  const github = {
    rest: {
      pulls: { get: async () => ({ data: event.pullForComment }) },
      reactions: { createForIssueComment: async (r) => reactions.push(r.content) },
    },
  };
  const context = { repo: { owner: 'acme', repo: 'api' }, eventName: event.name, payload: event.payload };
  await gateFn()(context, github, { setOutput: (k, v) => (out[k] = v) });
  return { ...out, reactions };
}

const pr = (over = {}) => ({ number: 7, draft: false, labels: [], head: { repo: { full_name: 'acme/api' } }, ...over });

test('GitHub: PR không có label thì không chạy; có rv-auto-review thì chạy mỗi lần push', async () => {
  assert.equal((await decide({ name: 'pull_request', payload: { action: 'synchronize', pull_request: pr() } })).run, 'false');
  const r = await decide({ name: 'pull_request', payload: { action: 'synchronize', pull_request: pr({ labels: [{ name: 'rv-auto-review' }] }) } });
  assert.deepEqual([r.run, r.pr, r.mode], ['true', '7', 'team']);
});

test('GitHub: gắn label khác không kích hoạt; gắn rv-auto-review thì chạy; rv-intern đổi mode', async () => {
  const labels = [{ name: 'rv-auto-review' }, { name: 'rv-intern' }];
  const other = await decide({ name: 'pull_request', payload: { action: 'labeled', label: { name: 'bug' }, pull_request: pr({ labels }) } });
  assert.equal(other.run, 'false', 'không review lại chỉ vì thêm label không liên quan');
  const on = await decide({ name: 'pull_request', payload: { action: 'labeled', label: { name: 'rv-auto-review' }, pull_request: pr({ labels }) } });
  assert.deepEqual([on.run, on.mode], ['true', 'intern']);
});

test('GitHub: PR draft hoặc từ fork không tự chạy', async () => {
  const labels = [{ name: 'rv-auto-review' }];
  assert.equal((await decide({ name: 'pull_request', payload: { action: 'synchronize', pull_request: pr({ labels, draft: true }) } })).run, 'false');
  assert.equal((await decide({ name: 'pull_request', payload: { action: 'synchronize', pull_request: pr({ labels, head: { repo: { full_name: 'evil/api' } } }) } })).run, 'false');
});

test('GitHub: comment /rv review chỉ chạy với thành viên, PR cùng repo; có reaction phản hồi', async () => {
  const comment = (body, assoc) => ({ name: 'issue_comment', payload: { issue: { number: 9, pull_request: {} }, comment: { id: 1, body, author_association: assoc } }, pullForComment: pr({ number: 9 }) });
  const ok = await decide(comment('/rv review intern', 'MEMBER'));
  assert.deepEqual([ok.run, ok.pr, ok.mode, ok.reactions[0]], ['true', '9', 'intern', 'eyes']);
  assert.equal((await decide(comment('/rv review', 'NONE'))).run, 'false', 'người ngoài không kích hoạt được');
  assert.equal((await decide(comment('đã xem /rv review', 'OWNER'))).run, 'false', 'lệnh phải ở đầu comment');
  const fork = { ...comment('/rv review', 'OWNER'), pullForComment: pr({ head: { repo: { full_name: 'evil/api' } } }) };
  const f = await decide(fork);
  assert.deepEqual([f.run, f.reactions[0]], ['false', 'confused']);
});

test('GitHub: Run workflow tay luôn chạy với số PR nhập vào', async () => {
  const r = await decide({ name: 'workflow_dispatch', payload: { inputs: { pr: '12', mode: 'intern' } } });
  assert.deepEqual([r.run, r.pr, r.mode], ['true', '12', 'intern']);
});

test('GitLab: label auto khớp đúng tên; mặc định là job manual; loại MR fork; mode intern theo label', () => {
  const autoRule = /\$CI_MERGE_REQUEST_LABELS =~ \/(.+?)\/ /.exec(GL);
  assert.ok(autoRule, 'thiếu rule label');
  const re = new RegExp(autoRule[1]);
  assert.ok(re.test('rv-auto-review'));
  assert.ok(re.test('bug,rv-auto-review,rv-intern'));
  assert.ok(!re.test('rv-auto-review-old'), 'không khớp nhầm tên gần giống');
  assert.ok(!re.test('bug'));
  assert.match(GL, /- when: manual\n\s+allow_failure: true/, 'phải có nút manual khi chưa gắn label');
  assert.match(GL, /\$CI_MERGE_REQUEST_SOURCE_PROJECT_ID != \$CI_PROJECT_ID'\n\s+when: never/, 'phải loại MR từ fork');
  assert.match(GL, /stage: \.post/, 'dùng stage .post để không phụ thuộc stages của dự án');
  assert.match(GL, /\*,rv-intern,\*\) RV_MODE=intern/);
  assert.match(GL, /--post --yes-ci/);
});

test('ensureLabels: tạo mới, bỏ qua label đã có (409 GitLab / 422 GitHub), lỗi khác thì ném', async () => {
  const { ensureLabels, LABELS } = await importScript('ci-setup.mjs');
  const calls = [];
  const gitlab = async (m, p, b) => {
    calls.push(`${m} ${p} ${b.name}`);
    if (b.name === 'rv-intern') throw Object.assign(new Error('exists'), { status: 409 });
    return {};
  };
  const r = await ensureLabels('gitlab', gitlab, 'team/backend');
  assert.deepEqual(r.map((x) => x.status), ['created', 'exists']);
  assert.ok(calls[0].startsWith('POST /projects/team%2Fbackend/labels'));
  const gh = await ensureLabels('github', async () => { throw Object.assign(new Error('exists'), { status: 422 }); }, 'acme/api');
  assert.deepEqual(gh.map((x) => x.status), LABELS.map(() => 'exists'));
  await assert.rejects(ensureLabels('github', async () => { throw Object.assign(new Error('forbidden'), { status: 403 }); }, 'acme/api'), /forbidden/);
});
