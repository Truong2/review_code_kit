#!/usr/bin/env node
// Kết nối kit với GitHub/GitLab của repo đang mở, dựa trên git remote (không cần cấu hình gì thêm).
//
//   node connect.mjs status [--repo <dir>] [--remote <tên>]   kiểm kết nối, in JSON (không bao giờ in token)
//   node connect.mjs login  [--repo <dir>] [--remote <tên>]   chạy trong TERMINAL của bạn: mở trang tạo token đã điền sẵn,
//                                                             nhập token (ẩn), kiểm quyền, lưu vào kho credential của git
//   node connect.mjs logout [--repo <dir>] [--remote <tên>]   xoá token kit đã lưu
//
// Nguồn đăng nhập và thứ tự thử: auth.mjs. Thường không cần `login`: nếu bạn đã clone/push repo qua HTTPS,
// đăng nhập git (Git Credential Manager…) được dùng lại luôn.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { repoContext, apiRequest } from './pr-source.mjs';
import { forgetCredentials, gitCredentialErase, gitCredentialStore } from './auth.mjs';

const SCRIPT = fileURLToPath(import.meta.url);

/** Trang tạo token đã điền sẵn tên và quyền cần thiết. */
export function tokenPageUrl(provider, host) {
  if (provider === 'github') return `https://${host}/settings/tokens/new?description=rv-review&scopes=repo`;
  return `https://${host}/-/user_settings/personal_access_tokens?name=rv-review&scopes=api`;
}

const scopesOf = (s) => (Array.isArray(s) ? s : String(s || '').split(/[\s,]+/)).map((x) => x.trim()).filter(Boolean);

/** Kiểm kết nối: ai đang đăng nhập, đọc được repo không, đăng comment được không. */
export async function status(repo, opts = {}) {
  const ctx = repoContext(repo, opts);
  const out = { provider: ctx.provider, host: ctx.host, project: ctx.project, api: ctx.api, connected: false, auth: null, user: null, can_read: false, can_post: null, scopes: null, problems: [], next: [] };
  const call = (path, o = {}) => apiRequest(o.ctx ?? ctx, 'GET', path, undefined, { ...opts, withHeaders: true });
  try {
    const me = await call('/user');
    out.connected = true;
    out.auth = me.auth;
    out.user = ctx.provider === 'github' ? me.data?.login : me.data?.username;
    if (ctx.provider === 'github') {
      const header = me.headers?.get?.('x-oauth-scopes');
      out.scopes = header == null ? null : scopesOf(header);
    }
  } catch (err) {
    if (err.code === 'NO_TOKEN') {
      out.problems.push(err.tried?.length ? `Có đăng nhập nhưng API từ chối: ${err.tried.join('; ')}` : 'Không tìm thấy đăng nhập nào cho host này');
      out.next.push(`Chạy trong terminal của bạn: node "${SCRIPT}" login --repo "${repo}"`);
      return out;
    }
    out.problems.push(err.message);
    return out;
  }

  try {
    const project = await call(ctx.provider === 'github' ? `/repos/${ctx.project}` : `/projects/${encodeURIComponent(ctx.project)}`);
    out.can_read = true;
    if (ctx.provider === 'github') {
      if (out.scopes) out.can_post = out.scopes.includes('repo') || (out.scopes.includes('public_repo') && project.data?.private === false);
    } else {
      const p = project.data?.permissions ?? {};
      out.access_level = Math.max(p.project_access?.access_level ?? 0, p.group_access?.access_level ?? 0) || null;
    }
  } catch (err) {
    out.problems.push(`@${out.user} không đọc được ${ctx.project}: ${err.message.slice(0, 160)}`);
  }

  if (ctx.provider === 'gitlab') {
    // Scope: PAT/Project token đọc ở /personal_access_tokens/self; token OAuth (đăng nhập git) đọc ở /oauth/token/info.
    try {
      out.scopes = scopesOf((await call('/personal_access_tokens/self')).data?.scopes);
    } catch {
      try {
        const origin = new URL(ctx.api).origin;
        const info = await call('/oauth/token/info', { ctx: { ...ctx, api: origin } });
        out.scopes = scopesOf(info.data?.scope ?? info.data?.scopes);
      } catch {
        out.scopes = null;
      }
    }
    if (out.scopes) {
      out.can_read = out.can_read && (out.scopes.includes('api') || out.scopes.includes('read_api'));
      out.can_post = out.scopes.includes('api');
    }
  }

  if (out.can_post === false) {
    out.problems.push(`Đăng nhập hiện tại (${out.auth?.label}) đọc được nhưng không đủ quyền đăng comment (scope: ${out.scopes?.join(', ') || '?'})`);
    out.next.push(`Muốn đăng review lên PR/MR: chạy trong terminal của bạn: node "${SCRIPT}" login --repo "${repo}"`);
  }
  if (out.can_post === null && out.connected) out.next.push('Chưa biết token có quyền đăng comment không (token fine-grained/không báo scope): sẽ biết khi chạy /rv:post.');
  return out;
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') execFileSync('cmd', ['/c', 'start', '', url], { stdio: 'ignore' });
    else if (process.platform === 'darwin') execFileSync('open', [url], { stdio: 'ignore' });
    else execFileSync('xdg-open', [url], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** Đọc một dòng từ terminal mà không hiện ký tự. */
function readHidden(prompt) {
  return new Promise((done, fail) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) return fail(new Error('Cần chạy trong terminal tương tác (không chạy được qua Claude Code). Mở terminal rồi chạy lại lệnh này.'));
    process.stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (ch) => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          process.stdout.write('\n');
          return done(value.trim());
        }
        if (c === '\u0003') {
          stdin.setRawMode(false);
          process.exit(130);
        }
        if (c === '\u007f' || c === '\b') value = value.slice(0, -1);
        else value += c;
      }
    };
    stdin.on('data', onData);
  });
}

export async function login(repo, opts = {}) {
  const ctx = repoContext(repo, opts);
  const url = tokenPageUrl(ctx.provider, ctx.host);
  const name = ctx.provider === 'github' ? 'GitHub' : 'GitLab';
  console.log(`Kết nối ${name} ${ctx.host} cho repo ${ctx.project}.`);
  console.log(`1. Tạo token tại trang sau (đã điền sẵn tên "rv-review" và quyền ${ctx.provider === 'github' ? '"repo"' : '"api"'}), đặt ngày hết hạn rồi bấm tạo:`);
  console.log(`   ${url}`);
  if (ctx.provider === 'gitlab') console.log(`   (GitLab < 16: https://${ctx.host}/-/profile/personal_access_tokens?name=rv-review&scopes=api)`);
  if (openBrowser(url)) console.log('   Đã mở trình duyệt.');
  const token = await readHidden('2. Dán token vào đây (không hiện ký tự) rồi Enter: ');
  if (!token) throw new Error('Không nhận được token.');

  forgetCredentials();
  const envName = ctx.provider === 'github' ? 'GITHUB_TOKEN' : 'GITLAB_TOKEN';
  const probe = await status(repo, { ...opts, env: { [envName]: token, RV_GIT_CREDENTIAL: 'off' }, run: () => null });
  if (!probe.connected || !probe.can_read) throw new Error(`Token không dùng được: ${probe.problems.join('; ') || 'không đọc được repo'}`);
  if (probe.can_post === false) console.log('   Lưu ý: token đọc được nhưng chưa có quyền đăng comment.');

  if (gitCredentialStore(ctx.host, token)) {
    console.log(`3. Đã kết nối với tài khoản @${probe.user}. Token lưu trong kho credential của git (mục rv-review, host ${ctx.host}), không ghi vào repo.`);
  } else {
    console.log(`3. Token dùng được (@${probe.user}) nhưng máy không có credential helper của git để lưu.`);
    console.log(`   Đặt biến môi trường ${envName} theo hướng dẫn của kit (mục 2.3), không ghi token vào repo.`);
  }
}

export function logout(repo, opts = {}) {
  const ctx = repoContext(repo, opts);
  gitCredentialErase(ctx.host);
  console.log(`Đã xoá token kit đã lưu cho ${ctx.host} (đăng nhập git của bạn không bị đụng tới).`);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const arg = (n) => {
    const i = rest.indexOf(n);
    return i >= 0 ? rest[i + 1] : undefined;
  };
  const repo = resolve(arg('--repo') ?? process.cwd());
  const opts = { remote: arg('--remote') };
  if (cmd === 'status') return console.log(JSON.stringify(await status(repo, opts), null, 2));
  if (cmd === 'login') return login(repo, opts);
  if (cmd === 'logout') return logout(repo, opts);
  throw new Error('Cách dùng: connect.mjs <status|login|logout> [--repo dir] [--remote tên]');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`connect: ${err.message}`);
    process.exit(1);
  });
}
