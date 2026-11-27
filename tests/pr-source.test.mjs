import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { importScript, tempDir, write, git, SAMPLE_DIFF } from './helpers.mjs';

const src = await importScript('pr-source.mjs');
const post = await importScript('post-review.mjs');

test('parseTarget: link GitHub, link GitLab tự host (group lồng), !iid, #n, gh:/gl:', () => {
  assert.deepEqual(src.parseTarget('https://github.com/acme/api/pull/42/files'), { provider: 'github', host: 'github.com', project: 'acme/api', number: 42, via: 'url' });
  assert.deepEqual(src.parseTarget('https://git.ekotek.vn/truong.nguyen/sub/backend/-/merge_requests/7/diffs'), { provider: 'gitlab', host: 'git.ekotek.vn', project: 'truong.nguyen/sub/backend', number: 7, via: 'url' });
  assert.deepEqual(src.parseTarget('!3'), { provider: 'gitlab', number: 3, via: 'remote' });
  assert.deepEqual(src.parseTarget('#12'), { number: 12, via: 'remote' });
  assert.deepEqual(src.parseTarget('12'), { number: 12, via: 'remote' });
  assert.equal(src.parseTarget('gh:5').provider, 'github');
  assert.equal(src.parseTarget('intern/khai_w2'), null, 'tên nhánh không phải PR/MR');
  assert.equal(src.parseTarget('main..feature'), null);
});

test('parseRemote: https, ssh, scp-like, port; đường dẫn local trả null', () => {
  assert.deepEqual(src.parseRemote('https://git.ekotek.vn/truong.nguyen/backend_tranning.git'), { host: 'git.ekotek.vn', project: 'truong.nguyen/backend_tranning' });
  assert.deepEqual(src.parseRemote('git@github.com:acme/api.git'), { host: 'github.com', project: 'acme/api' });
  assert.deepEqual(src.parseRemote('ssh://git@gitlab.example.com:2222/group/sub/proj.git'), { host: 'gitlab.example.com', project: 'group/sub/proj' });
  assert.equal(src.parseRemote('D:/repos/local'), null);
  assert.equal(src.parseRemote('/srv/git/repo.git'), null);
});

test('provider theo host: github.com là GitHub, host khác là GitLab; profile ép được', () => {
  assert.equal(src.providerOfHost('github.com'), 'github');
  assert.equal(src.providerOfHost('git.ekotek.vn'), 'gitlab');
  assert.equal(src.providerOfHost('ghe.corp.local', 'github'), 'github');
  assert.equal(src.apiBase('github', 'ghe.corp.local'), 'https://ghe.corp.local/api/v3');
  assert.equal(src.apiBase('gitlab', 'git.ekotek.vn'), 'https://git.ekotek.vn/api/v4');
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
  write(local, '.review/profile.md', '---\nbase_branch: intern/khai\n---\n');
  const r = await src.fetchTarget(local, '!3');
  assert.equal(r.api_ok, false);
  assert.equal(r.head_sha, head);
  assert.equal(r.base_branch, 'intern/khai');
  assert.ok(r.warnings.some((w) => w.includes('GITLAB_TOKEN')));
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
  assert.equal(gh.payload.event, 'COMMENT');
  assert.deepEqual(gh.payload.comments[0], { path: 'src/a.ts', line: 4, side: 'RIGHT', body: gh.payload.comments[0].body, start_line: 2, start_side: 'RIGHT' });
  assert.match(gh.payload.comments[0].body, /```suggestion\n/, 'GitHub giữ cú pháp suggestion gốc');
});
