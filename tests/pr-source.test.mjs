import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { importScript, tempDir, write, git, SAMPLE_DIFF } from './helpers.mjs';

const src = await importScript('pr-source.mjs');
const { forgetCredentials } = await importScript('auth.mjs');
const post = await importScript('post-review.mjs');

test('parseTarget: link GitHub, link GitLab tự host (group lồng), !iid, #n, gh:/gl:', () => {
  assert.deepEqual(src.parseTarget('https://github.com/acme/api/pull/42/files'), { provider: 'github', host: 'github.com', project: 'acme/api', number: 42, via: 'url' });
  assert.deepEqual(src.parseTarget('https://gitlab.example.com/team/sub/backend/-/merge_requests/7/diffs'), { provider: 'gitlab', host: 'gitlab.example.com', project: 'team/sub/backend', number: 7, via: 'url' });
  assert.deepEqual(src.parseTarget('!3'), { provider: 'gitlab', number: 3, via: 'remote' });
  assert.deepEqual(src.parseTarget('#12'), { number: 12, via: 'remote' });
  assert.deepEqual(src.parseTarget('12'), { number: 12, via: 'remote' });
  assert.equal(src.parseTarget('gh:5').provider, 'github');
  assert.equal(src.parseTarget('intern/khai_w2'), null, 'tên nhánh không phải PR/MR');
  assert.equal(src.parseTarget('main..feature'), null);
});

test('parseRemote: https, ssh, scp-like, port; đường dẫn local trả null', () => {
  assert.deepEqual(src.parseRemote('https://gitlab.example.com/team/backend.git'), { host: 'gitlab.example.com', project: 'team/backend' });
  assert.deepEqual(src.parseRemote('git@github.com:acme/api.git'), { host: 'github.com', project: 'acme/api' });
  assert.deepEqual(src.parseRemote('ssh://git@gitlab.example.com:2222/group/sub/proj.git'), { host: 'gitlab.example.com', project: 'group/sub/proj' });
  assert.equal(src.parseRemote('D:/repos/local'), null);
  assert.equal(src.parseRemote('/srv/git/repo.git'), null);
});

test('provider theo host: github.com là GitHub, host khác là GitLab; profile ép được', () => {
  assert.equal(src.providerOfHost('github.com'), 'github');
  assert.equal(src.providerOfHost('gitlab.example.com'), 'gitlab');
  assert.equal(src.providerOfHost('ghe.corp.local', 'github'), 'github');
  assert.equal(src.apiBase('github', 'ghe.corp.local'), 'https://ghe.corp.local/api/v3');
  assert.equal(src.apiBase('gitlab', 'gitlab.example.com'), 'https://gitlab.example.com/api/v4');
});

test('normalizeMeta GitLab: target_branch, diff_refs, MR từ fork', () => {
  const m = src.normalizeMeta('gitlab', {
    title: 'T', description: 'D', author: { username: 'khai' }, target_branch: 'intern/khai', source_branch: 'intern/khai_w2',
    diff_refs: { base_sha: 'b', start_sha: 's', head_sha: 'h' }, source_project_id: 1, target_project_id: 2, draft: false, web_url: 'u',
  });
  assert.equal(m.base_branch, 'intern/khai');
  assert.equal(m.start_sha, 's');
  assert.equal(m.is_cross_repository, true);
});

/** Repo "server GitLab" (bare) có MR ref + repo clone local có remote URL dạng GitLab. */
function setupGitlab() {
  const root = tempDir('rv-gl-');
  const work = join(root, 'work');
  const server = join(root, 'server.git');
  git(root, 'init', '-q', work);
  write(work, 'a.ts', 'base\n');
  git(work, 'add', '.');
  git(work, 'commit', '-qm', 'base');
  git(work, 'branch', '-M', 'intern/khai');
  git(work, 'checkout', '-qb', 'intern/khai_w2');
  write(work, 'a.ts', 'base\nchange\n');
  git(work, 'commit', '-qam', 'mr change');
  git(root, 'clone', '-q', '--bare', work, server);
  git(server, 'update-ref', 'refs/merge-requests/3/head', git(work, 'rev-parse', 'HEAD'));
  const local = join(root, 'local');
  git(root, 'clone', '-q', '--branch', 'intern/khai', server, local);
  // URL fetch thật là thư mục bare; khai thêm pushurl/insteadOf để host/project giống GitLab tự host.
  git(local, 'remote', 'set-url', 'origin', 'https://git.example.vn/team/backend.git');
  git(local, 'config', `url.${server.split('\\').join('/')}.insteadOf`, 'https://git.example.vn/team/backend.git');
  return { local, head: git(work, 'rev-parse', 'HEAD') };
}

const fakeGitlab = (head) => async (url, init) => {
  assert.equal(init.headers['PRIVATE-TOKEN'], 'tok', 'gửi token qua header PRIVATE-TOKEN');
  assert.match(url, /^https:\/\/git\.example\.vn\/api\/v4\/projects\/team%2Fbackend\/merge_requests\/3$/);
  return new Response(JSON.stringify({ title: 'W2', description: 'mô tả', author: { username: 'khai' }, target_branch: 'intern/khai', source_branch: 'intern/khai_w2', diff_refs: { base_sha: 'b', start_sha: 's', head_sha: head }, source_project_id: 1, target_project_id: 1, web_url: 'https://git.example.vn/team/backend/-/merge_requests/3' }), { status: 200 });
};

test('fetch MR GitLab có token: lấy base từ API, ghi refs/rv/mr-3, tính merge-base', async () => {
  const { local, head } = setupGitlab();
  process.env.GITLAB_TOKEN = 'tok';
  forgetCredentials();
  try {
    const r = await src.fetchTarget(local, '!3', { fetchImpl: fakeGitlab(head) });
    assert.equal(r.provider, 'gitlab');
    assert.equal(r.api_ok, true);
    assert.equal(r.base_branch, 'intern/khai');
    assert.equal(r.local_head_ref, 'refs/rv/mr-3');
    assert.equal(r.head_sha, head);
    assert.equal(git(local, 'rev-parse', 'refs/rv/mr-3'), head);
    assert.ok(r.merge_base);
    assert.deepEqual(r.warnings, []);
  } finally {
    delete process.env.GITLAB_TOKEN;
  }
});

test('fetch MR không có token: vẫn lấy code qua git, base từ profile, có cảnh báo', async () => {
  const { local, head } = setupGitlab();
  delete process.env.GITLAB_TOKEN;
  delete process.env.RV_GITLAB_TOKEN;
  delete process.env.CI_JOB_TOKEN;
  forgetCredentials();
  write(local, '.review/profile.md', '---\nbase_branch: intern/khai\n---\n');
  const r = await src.fetchTarget(local, '!3', { env: { RV_GIT_CREDENTIAL: 'off' }, run: () => null });
  assert.equal(r.api_ok, false);
  assert.equal(r.head_sha, head);
  assert.equal(r.base_branch, 'intern/khai');
  assert.ok(r.warnings.some((w) => w.includes('rv:connect')), 'chỉ cách kết nối');
});

test('link MR của repo khác với remote local: resolve được metadata, fetch code thì báo cần clone', async () => {
  const { local } = setupGitlab();
  const ctx = src.buildContext(local, 'https://gitlab.com/other/proj/-/merge_requests/1');
  assert.equal(ctx.remote, null);
  assert.equal(ctx.api, 'https://gitlab.com/api/v4');
  await assert.rejects(src.fetchTarget(local, 'https://gitlab.com/other/proj/-/merge_requests/1', { fetchImpl: async () => new Response('{}', { status: 404 }) }), /Clone repo/);
});

test('GitLab payload: dòng thêm chỉ có new_line, dòng context có old_line; suggestion đổi cú pháp', () => {
  const lineInfo = post.parseDiffLineInfo(SAMPLE_DIFF);
  assert.deepEqual(lineInfo.get('src/b.ts').get(10), { hunk: 1, old: 9 });
  assert.deepEqual(lineInfo.get('src/b.ts').get(11), { hunk: 1, old: null });
  const parsed = {
    comments: [
      { id: 'C01', path: 'src/a.ts', start: 2, end: 4, label: '🔴 (🔴-1) · NEST-28', body: 'Sai.\n\n```suggestion\nfixed\n```' },
      { id: 'C02', path: 'src/b.ts', start: 12, end: 12, label: '🟡', body: 'Context line.' },
      { id: 'C03', path: 'src/b.ts', start: 12, end: 41, label: '🟠', body: 'Hai hunk.' },
    ],
    general: [{ id: 'G1', title: 'Kết luận', body: 'Request changes.' }],
    unparsed: [],
  };
  const gl = post.buildGitlabDiscussions(parsed, lineInfo, { base_sha: 'b', start_sha: 's', head_sha: 'h' });
  assert.equal(gl.inline, 2);
  assert.equal(gl.moved, 1, 'comment trải 2 hunk chuyển vào note');
  assert.match(gl.discussions[0].body, /```suggestion:-2\+0\n/);
  assert.equal(gl.discussions[0].position.new_line, 4);
  assert.equal(gl.discussions[0].position.old_line, undefined);
  assert.equal(gl.discussions[1].position.old_line, 11);
  assert.match(gl.note, /Hai hunk/);
  const gh = post.buildGithubReview(parsed, lineInfo, 'h');
  const { body: ghBody, fp, ...ghFirst } = gh.comments[0];
  assert.deepEqual(ghFirst, { path: 'src/a.ts', line: 4, side: 'RIGHT', start_line: 2, start_side: 'RIGHT' });
  assert.match(ghBody, /```suggestion\n/, 'GitHub giữ cú pháp suggestion gốc');
  assert.match(ghBody, new RegExp(`<!-- rv:fp=${fp} -->$`));
});

test('vân tay: không đổi khi dòng xê dịch, đổi khi code tại đó đổi hoặc khác rule', () => {
  assert.equal(post.ruleOf('🔴 (🔴-1) · NEST-28'), 'NEST-28');
  assert.equal(post.ruleOf('🟠 (🟠-2) · NEST-7, L-1.4'), 'L-1.4');
  assert.equal(post.ruleOf('👍'), '👍');
  const a = post.fingerprint('src/a.ts', 'NEST-7', '  findOne(@Param("id") id: string) {');
  assert.equal(a, post.fingerprint('src/a.ts', 'NEST-7', 'findOne(@Param("id")   id: string) {'), 'khác khoảng trắng vẫn cùng vân tay');
  assert.notEqual(a, post.fingerprint('src/a.ts', 'NEST-7', 'findOne(@Param("id", ParseUUIDPipe) id: string) {'));
  assert.notEqual(a, post.fingerprint('src/a.ts', 'SEC-2', '  findOne(@Param("id") id: string) {'));
});

/** API giả: lưu discussions/notes/comments trong bộ nhớ, ghi lại mọi lời gọi. */
function fakeApi(provider) {
  const state = { discussions: [], issueComments: [], reviewComments: [], calls: [] };
  let id = 100;
  const request = async (method, path, body) => {
    state.calls.push(`${method} ${path.replace(/\?.*$/, '')}`);
    if (method === 'GET') {
      if (/\/discussions$/.test(path.split('?')[0])) return state.discussions;
      if (/\/pulls\/\d+\/comments$/.test(path.split('?')[0])) return state.reviewComments;
      if (/\/issues\/\d+\/comments$/.test(path.split('?')[0])) return state.issueComments;
      return [];
    }
    if (method === 'POST' && path.endsWith('/discussions')) state.discussions.push({ notes: [{ id: ++id, body: body.body }] });
    else if (method === 'POST' && path.endsWith('/notes')) state.discussions.push({ notes: [{ id: ++id, body: body.body }] });
    else if (method === 'PUT' && /\/notes\/\d+$/.test(path)) {
      const nid = Number(path.split('/').pop());
      for (const d of state.discussions) for (const n of d.notes) if (n.id === nid) n.body = body.body;
    } else if (method === 'POST' && path.endsWith('/reviews')) body.comments.forEach((c) => state.reviewComments.push({ body: c.body }));
    else if (method === 'POST' && /\/issues\/\d+\/comments$/.test(path)) state.issueComments.push({ id: ++id, body: body.body });
    else if (method === 'PATCH') state.issueComments.find((c) => c.id === Number(path.split('/').pop())).body = body.body;
    return { id };
  };
  return { request, state, provider };
}

const PARSED = {
  comments: [
    { id: 'C01', path: 'src/a.ts', start: 2, end: 4, label: '🔴 (🔴-1) · NEST-28', body: 'Sai.' },
    { id: 'C02', path: 'src/b.ts', start: 11, end: 11, label: '🟠 (🟠-1) · SEC-2', body: 'IDOR.' },
  ],
  general: [{ id: 'G1', title: 'Kết luận', body: 'Request changes.' }],
  unparsed: [],
};
const lineText = (path, line) => `${path}:${line}`;

test('GitLab: lần đầu đăng đủ + tạo note tổng; push lại không đăng trùng, cập nhật note tổng tại chỗ', async () => {
  const api = fakeApi('gitlab');
  const lineInfo = post.parseDiffLineInfo(SAMPLE_DIFF);
  const pr = { project: 'team/backend', number: 3 };
  const built = post.buildGitlabDiscussions(PARSED, lineInfo, { base_sha: 'b', start_sha: 's', head_sha: 'h1' }, lineText);
  const r1 = await post.publish('gitlab', api.request, pr, built, { now: new Date('2026-11-27T10:00:00Z') });
  assert.deepEqual({ posted: r1.posted, skipped: r1.skipped, summary: r1.summary }, { posted: 2, skipped: 0, summary: 'created' });
  const notesAfter1 = api.state.discussions.length;

  const built2 = post.buildGitlabDiscussions(PARSED, lineInfo, { base_sha: 'b', start_sha: 's', head_sha: 'h2' }, lineText);
  const r2 = await post.publish('gitlab', api.request, pr, built2, { now: new Date('2026-11-27T11:00:00Z') });
  assert.deepEqual({ posted: r2.posted, skipped: r2.skipped, summary: r2.summary }, { posted: 0, skipped: 2, summary: 'updated' });
  assert.equal(api.state.discussions.length, notesAfter1, 'không thêm discussion/note mới');
  const summaryNote = api.state.discussions.flatMap((d) => d.notes).find((n) => n.body.includes(post.SUMMARY_MARKER));
  assert.match(summaryNote.body, /head `h2`/);
  assert.match(summaryNote.body, /đã có từ lần trước: 2/);
});

test('GitLab: discussion bị từ chối thì dồn vào note tổng, không mất', async () => {
  const api = fakeApi('gitlab');
  const failing = async (method, path, body) => {
    if (method === 'POST' && path.endsWith('/discussions') && body.body.includes('IDOR')) throw new Error('400 line_code invalid');
    return api.request(method, path, body);
  };
  const built = post.buildGitlabDiscussions(PARSED, post.parseDiffLineInfo(SAMPLE_DIFF), { base_sha: 'b', start_sha: 's', head_sha: 'h' }, lineText);
  const r = await post.publish('gitlab', failing, { project: 'p', number: 1 }, built);
  assert.equal(r.posted, 1);
  assert.equal(r.failed.length, 1);
  const summaryNote = api.state.discussions.flatMap((d) => d.notes).find((n) => n.body.includes(post.SUMMARY_MARKER));
  assert.match(summaryNote.body, /IDOR/);
});

test('GitHub: review chỉ chứa comment mới; comment tổng là issue comment, lần sau PATCH', async () => {
  const api = fakeApi('github');
  const lineInfo = post.parseDiffLineInfo(SAMPLE_DIFF);
  const pr = { project: 'acme/api', number: 42 };
  const r1 = await post.publish('github', api.request, pr, post.buildGithubReview(PARSED, lineInfo, 'h1', lineText));
  assert.deepEqual({ posted: r1.posted, summary: r1.summary }, { posted: 2, summary: 'created' });
  const r2 = await post.publish('github', api.request, pr, post.buildGithubReview(PARSED, lineInfo, 'h2', lineText));
  assert.deepEqual({ posted: r2.posted, skipped: r2.skipped, summary: r2.summary }, { posted: 0, skipped: 2, summary: 'updated' });
  assert.equal(api.state.calls.filter((c) => c.endsWith('/reviews')).length, 1, 'không tạo review rỗng ở lần 2');
  assert.ok(api.state.calls.some((c) => c.startsWith('PATCH /repos/acme/api/issues/comments/')));
  assert.ok(!api.state.calls.some((c) => /APPROVE|merge/i.test(c)));
});
