import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { PLUGIN, importFrom } from './helpers.mjs';

const HOOK = join(PLUGIN, 'hooks', 'rv-hook.mjs');
const { handle, evaluatePreToolUse, isAllowedWrite, dangerousShell, readMarker, MARKER_TTL_MS } = await importFrom(HOOK);

const sid = () => `test-${process.pid}-${Math.random().toString(36).slice(2)}`;
const pre = (session_id, tool_name, tool_input, extra = {}) =>
  handle({ hook_event_name: 'PreToolUse', session_id, cwd: '/repo', tool_name, tool_input, ...extra });

test('không có lệnh /rv:* đang chạy thì không can thiệp', () => {
  assert.equal(pre(sid(), 'Write', { file_path: 'src/a.ts' }), null);
  assert.equal(pre(sid(), 'Bash', { command: 'git checkout main' }), null);
});

test('trong /rv:pr: chặn sửa source và file ngoài .review/, cho ghi trong .review/', () => {
  const s = sid();
  handle({ hook_event_name: 'UserPromptExpansion', session_id: s, prompt: '/rv:pr 12 --mode intern' });
  const denied = pre(s, 'Write', { file_path: 'src/a.ts' });
  assert.equal(denied.hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(pre(s, 'Edit', { file_path: '/repo/.review/pr/feat-x/.run/findings-rv-spec.json' }), null);
  assert.equal(pre(s, 'Write', { file_path: '/repo/review-intern-a.md' }).hookSpecificOutput.permissionDecision, 'deny', 'từ 0.4.0 output không còn ở root');
  handle({ hook_event_name: 'Stop', session_id: s });
  assert.equal(pre(s, 'Write', { file_path: 'src/a.ts' }), null, 'Stop xoá marker');
});

test('agent rv-* bị chặn kể cả khi không có marker (gọi qua plugin có tiền tố)', () => {
  const r = pre(sid(), 'Edit', { file_path: 'src/a.ts' }, { agent_type: 'rv:rv-design' });
  assert.equal(r.hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(pre(sid(), 'Edit', { file_path: 'src/a.ts' }, { agent_type: 'fe:frontend-developer' }), null);
});

test('lệnh shell nguy hiểm bị chặn, lệnh đọc được phép', () => {
  const blocked = [
    'git checkout intern/khai',
    'git -C /repo reset --hard',
    'git push origin x',
    'pnpm lint --fix',
    'npx prettier --write src',
    'pnpm migration:run',
    'npx prisma migrate dev',
    'rm -rf src',
    'pnpm install',
    'gh pr merge 12',
    'gh pr review 12 --approve',
    'git worktree add ../elsewhere HEAD',
    'printf "protocol=https\\nhost=x\\n\\n" | git credential fill',
    'git credential-manager get',
    'gh auth token',
    'glab config get token --host x',
    'node scripts/connect.mjs login --repo .',
  ];
  for (const c of blocked) assert.ok(dangerousShell(c), `phải chặn: ${c}`);
  const allowed = [
    'git show abc:src/a.ts | nl -ba',
    'git diff --find-renames a b',
    'git log --oneline -5',
    'git fetch origin pull/12/head:refs/rv/pr-12',
    'git worktree add --detach .review/.base abc',
    'git worktree remove --force /repo/.review/.base',
    'grep -w foo src',
    'pnpm exec jest --runInBand',
    'gh pr view 12 --json number',
    'node scripts/validate-output.mjs x',
    'node scripts/connect.mjs status --repo .',
  ];
  for (const c of allowed) assert.equal(dangerousShell(c), null, `không được chặn: ${c}`);
});

test('isAllowedWrite: workflow CI chỉ được ghi trong /rv:init; tên gần giống .review không lọt', () => {
  assert.equal(isAllowedWrite('/repo/.github/workflows/rv-review.yml', { cwd: '/repo', command: 'pr' }), false);
  assert.equal(isAllowedWrite('/repo/.github/workflows/rv-review.yml', { cwd: '/repo', command: 'init' }), true);
  assert.equal(isAllowedWrite('src/review-helper.ts', { cwd: '/repo' }), false);
  assert.equal(isAllowedWrite('/repo/.reviewer/x.ts', { cwd: '/repo' }), false);
});

test('repo nằm trong thư mục tạm (eval/CI) vẫn bị chặn sửa source; tmp ngoài repo được ghi', async () => {
  const os = await import('node:os');
  const repo = join(os.tmpdir(), 'rv-probe-repo');
  assert.equal(isAllowedWrite(join(repo, 'src', 'a.ts'), { cwd: repo }), false, 'lỗi thật đã gặp: repo trong %TEMP% lọt qua');
  assert.equal(isAllowedWrite(join(repo, '.review', 'pr', 'x', '.run', 'f.json'), { cwd: repo }), true);
  assert.equal(isAllowedWrite(join(os.tmpdir(), 'rv-review-12.json'), { cwd: '/elsewhere/repo' }), true);
  assert.equal(isAllowedWrite('/etc/passwd', { cwd: '/repo' }), false);
});

test('marker hết hạn sau TTL', () => {
  const s = sid();
  const t0 = Date.now();
  handle({ hook_event_name: 'UserPromptSubmit', session_id: s, prompt: '/rv:recheck review-a.md' }, { now: t0 });
  assert.ok(readMarker(s, t0 + 1000));
  assert.equal(readMarker(s, t0 + MARKER_TTL_MS + 1), null);
  handle({ hook_event_name: 'Stop', session_id: s });
});

test('agent con không được tự đăng review hay gọi API ghi; main thread trong /rv:post thì được', () => {
  const cmd = 'node scripts/post-review.mjs review-a-inline-comments.md --target !3 --post';
  assert.equal(evaluatePreToolUse({ tool_name: 'Bash', tool_input: { command: cmd }, agent_type: 'rv:rv-verifier' }, null).decision, 'deny');
  assert.equal(evaluatePreToolUse({ tool_name: 'Bash', tool_input: { command: 'curl -X POST https://git.x/api/v4/projects/1/notes' }, agent_type: 'rv-context' }, null).decision, 'deny');
  assert.equal(evaluatePreToolUse({ tool_name: 'Bash', tool_input: { command: cmd } }, { command: 'post' }).decision, null);
  assert.equal(evaluatePreToolUse({ tool_name: 'Bash', tool_input: { command: 'node scripts/post-review.mjs x.md --target !3' }, agent_type: 'rv-verifier' }, null).decision, null, 'dry-run được phép');
});

test('evaluatePreToolUse: Write không có file_path vẫn bị chặn khi đang review', () => {
  assert.equal(evaluatePreToolUse({ tool_name: 'Write', tool_input: {}, agent_type: 'rv-verifier' }, null).decision, 'deny');
});

test('chạy như process: đọc stdin, in JSON deny, exit 0; RV_HOOKS=off thì im lặng', () => {
  const payload = JSON.stringify({ hook_event_name: 'PreToolUse', session_id: sid(), agent_type: 'rv-spec', cwd: '/repo', tool_name: 'Bash', tool_input: { command: 'git commit -m x' } });
  const out = execFileSync('node', [HOOK, 'PreToolUse'], { input: payload, encoding: 'utf8' });
  assert.equal(JSON.parse(out).hookSpecificOutput.permissionDecision, 'deny');
  const off = execFileSync('node', [HOOK, 'PreToolUse'], { input: payload, encoding: 'utf8', env: { ...process.env, RV_HOOKS: 'off' } });
  assert.equal(off, '');
  const warn = execFileSync('node', [HOOK, 'PreToolUse'], { input: payload, encoding: 'utf8', env: { ...process.env, RV_HOOKS: 'warn' } });
  assert.match(JSON.parse(warn).systemMessage, /RV_HOOKS=warn/);
});
