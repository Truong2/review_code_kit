// Tìm đăng nhập GitHub/GitLab: thứ tự nguồn, header đúng loại token, đăng nhập git chỉ gửi tới đúng host,
// thử nguồn kế tiếp khi 401, kiểm kết nối, và không bao giờ lộ token ra output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importScript } from './helpers.mjs';

const auth = await importScript('auth.mjs');
const { apiRequest } = await importScript('pr-source.mjs');
const { status, tokenPageUrl } = await importScript('connect.mjs');

const GL = { provider: 'gitlab', host: 'gitlab.example.com', api: 'https://gitlab.example.com/api/v4' };
const GH = { provider: 'github', host: 'github.com', api: 'https://api.github.com' };

/** Giả lập `git credential fill`, gh, glab theo bảng host → mật khẩu. */
function fakeRun({ git = {}, gh = null, glab = null, calls = [] } = {}) {
  return (cmd, args, { input } = {}) => {
    calls.push([cmd, ...args].join(' '));
    if (cmd === 'git' && args[1] === 'fill') {
      const host = /host=(.+)/.exec(input)[1];
      const user = /username=(.+)/.exec(input)?.[1];
      const pw = git[user ? `${user}@${host}` : host];
      return pw ? `protocol=https\nhost=${host}\nusername=${user ?? 'me'}\npassword=${pw}\n` : null;
    }
    if (cmd === 'gh') return gh;
    if (cmd === 'glab') return glab;
    return null;
  };
}

const list = (ctx, o) => [...auth.credentialCandidates(ctx, o)];

test('thứ tự: env → token kit đã lưu → gh/glab → đăng nhập git', () => {
  const run = fakeRun({ git: { 'rv-review@gitlab.example.com.rv-review.invalid': 'kit-tok', 'gitlab.example.com': 'git-tok' }, glab: 'glab-tok\n' });
  const c = list(GL, { env: { GITLAB_TOKEN: 'env-tok' }, run });
  assert.deepEqual(c.map((x) => x.source), ['env', 'kit', 'cli', 'git']);
  assert.deepEqual(c[0].headers, { 'PRIVATE-TOKEN': 'env-tok' }, 'PAT GitLab gửi qua PRIVATE-TOKEN');
  assert.deepEqual(c[3].headers, { Authorization: 'Bearer git-tok' }, 'đăng nhập git có thể là OAuth: gửi Bearer');
  const g = list(GH, { env: {}, run: fakeRun({ git: { 'github.com': 'gho_x' } }) });
  assert.deepEqual(g.map((x) => [x.source, x.headers.Authorization]), [['git', 'Bearer gho_x']], 'github.com ↔ api.github.com cùng chủ');
});

test('đăng nhập git không được gửi sang host khác (api_url trỏ nơi khác) và tắt được bằng RV_GIT_CREDENTIAL=off', () => {
  const run = fakeRun({ git: { 'gitlab.example.com': 'git-tok' } });
  assert.deepEqual(list({ ...GL, api: 'https://evil.example.net/api/v4' }, { env: {}, run }), []);
  assert.deepEqual(list(GL, { env: { RV_GIT_CREDENTIAL: 'off' }, run }), []);
  assert.equal(auth.sameOwnerHost('gitlab.example.com', 'https://gitlab.example.com:8443/api/v4'), true);
});

test('apiRequest: nguồn bị 401 thì thử nguồn kế tiếp; hết nguồn thì báo chưa kết nối, không lộ token', async () => {
  auth.forgetCredentials();
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push(init.headers['PRIVATE-TOKEN'] ?? init.headers.Authorization);
    return init.headers.Authorization === 'Bearer git-tok' ? new Response('{"username":"me"}', { status: 200 }) : new Response('', { status: 401 });
  };
  const run = fakeRun({ git: { 'gitlab.example.com': 'git-tok' } });
  const r = await apiRequest(GL, 'GET', '/user', undefined, { env: { GITLAB_TOKEN: 'sai' }, run, fetchImpl, withHeaders: true });
  assert.deepEqual(seen, ['sai', 'Bearer git-tok']);
  assert.deepEqual(r.auth, { source: 'git', label: 'đăng nhập git' });

  auth.forgetCredentials();
  const err = await apiRequest(GL, 'GET', '/user', undefined, { env: { GITLAB_TOKEN: 'sai' }, run: fakeRun(), fetchImpl }).catch((e) => e);
  assert.equal(err.code, 'NO_TOKEN');
  assert.match(err.message, /rv:connect/);
  assert.ok(!err.message.includes('sai'), 'thông báo lỗi không chứa token');
  auth.forgetCredentials();
});

test('lưu token kit: dùng host giả để không đụng đăng nhập git thật, đọc lại để chắc đã lưu', () => {
  const store = {};
  const run = (cmd, args, { input }) => {
    const host = /host=(.+)/.exec(input)[1];
    if (args[1] === 'approve') store[host] = /password=(.+)/.exec(input)[1];
    if (args[1] === 'fill') return store[host] ? `password=${store[host]}\n` : null;
    return null;
  };
  assert.equal(auth.gitCredentialStore('gitlab.example.com', 'pat-1', { run }), true);
  assert.deepEqual(Object.keys(store), ['gitlab.example.com.rv-review.invalid']);
  assert.equal(auth.gitCredentialStore('h.example', 'x', { run: () => null }), false, 'máy không có credential helper');
});

test('connect status: GitLab qua đăng nhập git, đọc scope, báo quyền đăng comment', async () => {
  auth.forgetCredentials();
  const fetchImpl = async (url) => {
    const json = (o) => new Response(JSON.stringify(o), { status: 200 });
    if (url.endsWith('/user')) return json({ username: 'dev' });
    if (url.endsWith('/personal_access_tokens/self')) return json({ scopes: ['read_api'] });
    if (url.includes('/projects/')) return json({ permissions: { project_access: { access_level: 30 } } });
    return new Response('', { status: 404 });
  };
  const repo = await makeRepo('https://gitlab.example.com/team/backend.git');
  const r = await status(repo, { env: {}, run: fakeRun({ git: { 'gitlab.example.com': 'pat' } }), fetchImpl });
  assert.deepEqual([r.provider, r.host, r.connected, r.user, r.can_read, r.can_post, r.access_level], ['gitlab', 'gitlab.example.com', true, 'dev', true, false, 30]);
  assert.ok(r.next.some((n) => n.includes('connect.mjs') && n.includes('login')), 'thiếu quyền đăng thì chỉ cách login');
  assert.ok(!JSON.stringify(r).includes('"pat"'), 'không lộ token');
  auth.forgetCredentials();
});

test('connect status: không có đăng nhập nào thì hướng dẫn login; trang tạo token điền sẵn tên + quyền', async () => {
  auth.forgetCredentials();
  const repo = await makeRepo('https://github.com/acme/api.git');
  const r = await status(repo, { env: {}, run: fakeRun(), fetchImpl: async () => new Response('', { status: 401 }) });
  assert.equal(r.connected, false);
  assert.ok(r.next[0].includes('login'));
  assert.equal(tokenPageUrl('gitlab', 'gitlab.example.com'), 'https://gitlab.example.com/-/user_settings/personal_access_tokens?name=rv-review&scopes=api');
  assert.match(tokenPageUrl('github', 'github.com'), /scopes=repo/);
  auth.forgetCredentials();
});

async function makeRepo(url) {
  const { tempDir, git } = await import('./helpers.mjs');
  const repo = tempDir('rv-connect-');
  git(repo, 'init', '-q');
  git(repo, 'remote', 'add', 'origin', url);
  return repo;
}
