#!/usr/bin/env node
// Lấy PR (GitHub) / MR (GitLab, kể cả tự host) để review, không cần gh/glab.
//
//   node pr-source.mjs resolve <target> [--repo <dir>] [--remote <tên>]
//   node pr-source.mjs fetch   <target> [--repo <dir>] [--remote <tên>]
//
// <target>:
//   https://github.com/<owner>/<repo>/pull/<n>               PR GitHub
//   https://<host>/<group>/<proj>/-/merge_requests/<iid>     MR GitLab (gitlab.com hoặc tự host)
//   !<iid>                                                   MR GitLab của remote (mặc định origin)
//   #<n> | <n>                                               PR/MR của remote, provider tự nhận theo host
//   gh:<n> | gl:<n>                                          ép provider
//
// Metadata (tiêu đề, mô tả, tác giả, base, head sha, draft, fork, diff_refs) lấy qua REST API, đăng nhập tìm theo auth.mjs:
//   biến môi trường → token đã lưu bằng /rv:connect → gh/glab → đăng nhập git của người dùng cho host đó.
// Không có token: vẫn fetch được code của PR/MR qua git remote (nếu remote có quyền), base lấy từ profile.
// fetch ghi ref local `refs/rv/pr-<n>` (GitHub) hoặc `refs/rv/mr-<iid>` (GitLab) và in JSON cho rv-context.
// Script không bao giờ in token.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { credentialCandidates, rememberCredential, rememberedCredential } from './auth.mjs';

const GITHUB_HOSTS = new Set(['github.com', ...String(process.env.RV_GITHUB_HOSTS || '').split(',').filter(Boolean)]);

/** Parse URL remote git (https, ssh, scp-like). Trả { host, project } hoặc null (đường dẫn local). */
export function parseRemote(url) {
  const u = String(url || '').trim();
  let m = /^(?:https?|ssh|git):\/\/(?:[^@/]+@)?([^/:]+)(?::\d+)?\/(.+?)(?:\.git)?\/?$/.exec(u);
  if (m) return { host: m[1].toLowerCase(), project: m[2] };
  m = /^(?:[^@]+@)?([^:/]+):(.+?)(?:\.git)?\/?$/.exec(u);
  if (m && !/^[a-zA-Z]$/.test(m[1])) return { host: m[1].toLowerCase(), project: m[2] };
  return null;
}

export function providerOfHost(host, override) {
  if (override === 'github' || override === 'gitlab') return override;
  return GITHUB_HOSTS.has(host) ? 'github' : 'gitlab';
}

/** Parse target người dùng đưa. Trả { provider?, host?, project?, number, via: 'url'|'remote' } hoặc null nếu không phải PR/MR. */
export function parseTarget(target) {
  const t = String(target || '').trim();
  let m = /^https?:\/\/([^/]+)\/(.+?)\/pull\/(\d+)/.exec(t);
  if (m) return { provider: 'github', host: m[1].toLowerCase(), project: m[2], number: Number(m[3]), via: 'url' };
  m = /^https?:\/\/([^/]+)\/(.+?)\/-\/merge_requests\/(\d+)/.exec(t);
  if (m) return { provider: 'gitlab', host: m[1].toLowerCase(), project: m[2], number: Number(m[3]), via: 'url' };
  m = /^(gh|gl):(\d+)$/.exec(t);
  if (m) return { provider: m[1] === 'gh' ? 'github' : 'gitlab', number: Number(m[2]), via: 'remote' };
  m = /^!(\d+)$/.exec(t);
  if (m) return { provider: 'gitlab', number: Number(m[1]), via: 'remote' };
  m = /^#?(\d+)$/.exec(t);
  if (m) return { number: Number(m[1]), via: 'remote' };
  return null;
}

function git(repo, args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trim();
  } catch (err) {
    if (allowFail) return null;
    throw new Error(`git ${args.join(' ')}: ${String(err.stderr || err.message).trim().split('\n')[0]}`);
  }
}

/**
 * Đọc URL GỐC trong config (không qua `insteadOf`): `git remote -v` hiển thị URL đã viết lại,
 * có thể là đường dẫn mirror hoặc URL chứa token của CI.
 */
export function listRemotes(repo) {
  const out = git(repo, ['config', '--get-regexp', '^remote\\..*\\.url$'], { allowFail: true }) || '';
  const map = new Map();
  for (const line of out.split('\n')) {
    const m = /^remote\.(.+)\.url\s+(\S+)$/.exec(line.trim());
    if (m && !map.has(m[1])) map.set(m[1], { name: m[1], url: m[2].replace(/\/\/[^@/]+@/, '//'), ...(parseRemote(m[2]) || {}) });
  }
  return [...map.values()];
}

/** Chọn remote khớp host/project của target; không có thì remote được chỉ định hoặc origin. */
export function pickRemote(remotes, parsed, preferred) {
  if (preferred) return remotes.find((r) => r.name === preferred) ?? null;
  if (parsed.host && parsed.project) {
    const hit = remotes.find((r) => r.host === parsed.host && r.project?.toLowerCase() === parsed.project.toLowerCase());
    if (hit) return hit;
    return null;
  }
  return remotes.find((r) => r.name === 'origin') ?? remotes[0] ?? null;
}

function readProfile(repo) {
  const f = join(repo, '.review', 'profile.md');
  if (!existsSync(f)) return {};
  const t = readFileSync(f, 'utf8');
  const get = (k) => new RegExp(`^${k}:\\s*["']?([^\\s"'#]+)`, 'm').exec(t)?.[1];
  return { base_branch: get('base_branch'), provider: get('provider'), api_url: get('api_url') };
}

export function apiBase(provider, host, override) {
  if (override) return override.replace(/\/$/, '');
  if (provider === 'github') return host === 'github.com' ? 'https://api.github.com' : `https://${host}/api/v3`;
  return `https://${host}/api/v4`;
}

export const NOT_CONNECTED = 'Chưa kết nối GitHub/GitLab (chạy /rv:connect)';

/**
 * Gọi API bằng nguồn đăng nhập đầu tiên dùng được (xem auth.mjs). Nguồn bị 401 thì thử nguồn kế tiếp.
 * withHeaders: trả { data, headers } thay vì data (connect cần đọc scope từ header).
 */
export async function apiRequest(ctx, method, path, body, { fetchImpl = globalThis.fetch, env, run, withHeaders = false } = {}) {
  const remembered = rememberedCredential(ctx);
  const candidates = remembered ? [remembered] : credentialCandidates(ctx, { env, run });
  const tried = [];
  for (const cand of candidates) {
    const headers = { ...cand.headers, Accept: ctx.provider === 'github' ? 'application/vnd.github+json' : 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetchImpl(`${ctx.api}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    if (res.status === 401 && !remembered) {
      tried.push(`${cand.label}: HTTP 401`);
      continue;
    }
    if (!res.ok) throw Object.assign(new Error(`${method} ${path} → HTTP ${res.status}: ${text.slice(0, 300)}`), { status: res.status, auth: cand.label });
    rememberCredential(ctx, cand);
    const data = text ? JSON.parse(text) : null;
    return withHeaders ? { data, headers: res.headers, auth: { source: cand.source, label: cand.label } } : data;
  }
  throw Object.assign(new Error(tried.length ? `${NOT_CONNECTED}: không đăng nhập nào dùng được (${tried.join('; ')})` : NOT_CONNECTED), {
    code: 'NO_TOKEN',
    tried,
  });
}

/** Chuẩn hoá metadata PR/MR về một dạng chung. */
export function normalizeMeta(provider, raw) {
  if (provider === 'github') {
    return {
      title: raw.title,
      body: raw.body ?? '',
      author: raw.user?.login ?? null,
      base_branch: raw.base?.ref,
      head_branch: raw.head?.ref,
      head_sha: raw.head?.sha,
      base_sha: raw.base?.sha,
      draft: Boolean(raw.draft),
      is_cross_repository: raw.head?.repo?.full_name !== raw.base?.repo?.full_name,
      web_url: raw.html_url,
      state: raw.state,
    };
  }
  return {
    title: raw.title,
    body: raw.description ?? '',
    author: raw.author?.username ?? null,
    base_branch: raw.target_branch,
    head_branch: raw.source_branch,
    head_sha: raw.diff_refs?.head_sha ?? raw.sha,
    base_sha: raw.diff_refs?.base_sha ?? null,
    start_sha: raw.diff_refs?.start_sha ?? null,
    draft: Boolean(raw.draft ?? raw.work_in_progress),
    is_cross_repository: raw.source_project_id !== raw.target_project_id,
    web_url: raw.web_url,
    state: raw.state,
  };
}

export function apiPathFor(ctx) {
  return ctx.provider === 'github'
    ? `/repos/${ctx.project}/pulls/${ctx.number}`
    : `/projects/${encodeURIComponent(ctx.project)}/merge_requests/${ctx.number}`;
}

/** Ghép target + remote + profile thành ngữ cảnh đầy đủ (chưa gọi API). */
export function buildContext(repo, target, { remote: preferred } = {}) {
  const parsed = parseTarget(target);
  if (!parsed) throw new Error(`Không nhận ra PR/MR: ${target}`);
  const profile = readProfile(repo);
  const remotes = listRemotes(repo);
  const remote = pickRemote(remotes, parsed, preferred);
  const host = parsed.host ?? remote?.host;
  const project = parsed.project ?? remote?.project;
  if (!host || !project) {
    throw new Error(
      remote
        ? `Remote ${remote.name} (${remote.url}) không phải URL GitHub/GitLab; dùng link PR/MR đầy đủ.`
        : `Repo local không có remote nào khớp ${parsed.host}/${parsed.project}. Clone repo đó rồi chạy lại trong thư mục clone, hoặc dùng --remote <tên>.`,
    );
  }
  const provider = parsed.provider ?? providerOfHost(host, profile.provider);
  return {
    provider,
    host,
    project,
    number: parsed.number,
    remote: remote?.name ?? null,
    api: apiBase(provider, host, profile.api_url),
    profile_base: profile.base_branch ?? null,
  };
}

/** Ngữ cảnh API của repo (không cần PR): dùng để tạo label, kiểm token. */
export function repoContext(repo, { remote: preferred } = {}) {
  const profile = readProfile(repo);
  const remote = pickRemote(listRemotes(repo), {}, preferred);
  if (!remote?.host || !remote?.project) throw new Error('Không tìm thấy remote GitHub/GitLab (origin) trong repo này.');
  const provider = providerOfHost(remote.host, profile.provider);
  return { provider, host: remote.host, project: remote.project, remote: remote.name, api: apiBase(provider, remote.host, profile.api_url) };
}

export async function resolveTarget(repo, target, opts = {}) {
  const ctx = buildContext(repo, target, opts);
  let meta = null;
  let api_error = null;
  try {
    meta = normalizeMeta(ctx.provider, await apiRequest(ctx, 'GET', apiPathFor(ctx), undefined, opts));
  } catch (err) {
    api_error = err.code === 'NO_TOKEN' ? `${err.message}: chỉ lấy được code qua git, không có tiêu đề/mô tả/base của PR, không đăng review được` : err.message;
  }
  return { ...ctx, api_ok: Boolean(meta), api_error, ...(meta ?? {}) };
}

export async function fetchTarget(repo, target, opts = {}) {
  const info = await resolveTarget(repo, target, opts);
  if (!info.remote) throw new Error('Không có git remote để fetch code của PR/MR. Clone repo rồi chạy lại.');
  const kind = info.provider === 'github' ? 'pr' : 'mr';
  const srcRef = info.provider === 'github' ? `pull/${info.number}/head` : `merge-requests/${info.number}/head`;
  const headRef = `refs/rv/${kind}-${info.number}`;
  git(repo, ['fetch', '--quiet', '--force', info.remote, `${srcRef}:${headRef}`]);
  const baseBranch = info.base_branch ?? info.profile_base;
  if (!baseBranch) throw new Error('Không biết nhánh base: cần token để đọc PR/MR, hoặc khai base_branch trong .review/profile.md');
  git(repo, ['fetch', '--quiet', info.remote, `+refs/heads/${baseBranch}:refs/remotes/${info.remote}/${baseBranch}`]);
  const baseRef = `refs/remotes/${info.remote}/${baseBranch}`;
  const headSha = git(repo, ['rev-parse', headRef]);
  const warnings = [];
  if (info.head_sha && info.head_sha !== headSha) warnings.push(`head từ git (${headSha.slice(0, 7)}) khác head từ API (${info.head_sha.slice(0, 7)}): PR vừa có commit mới?`);
  if (!info.api_ok) warnings.push(info.api_error);
  return {
    ...info,
    base_branch: baseBranch,
    local_head_ref: headRef,
    local_base_ref: baseRef,
    head_sha: headSha,
    merge_base: git(repo, ['merge-base', baseRef, headRef]),
    warnings,
  };
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main() {
  const [cmd, target, ...rest] = process.argv.slice(2);
  if (!cmd || !target) throw new Error('Cách dùng: pr-source.mjs <resolve|fetch> <target> [--repo dir] [--remote tên]');
  const repo = resolve(arg(rest, '--repo') ?? process.cwd());
  const opts = { remote: arg(rest, '--remote') };
  const out = cmd === 'fetch' ? await fetchTarget(repo, target, opts) : cmd === 'resolve' ? await resolveTarget(repo, target, opts) : null;
  if (!out) throw new Error(`Lệnh không hỗ trợ: ${cmd}`);
  console.log(JSON.stringify(out, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`pr-source: ${err.message}`);
    process.exit(1);
  });
}
