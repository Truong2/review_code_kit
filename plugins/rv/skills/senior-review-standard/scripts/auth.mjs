// Tìm đăng nhập GitHub/GitLab có sẵn trên máy để kit gọi API, không bắt người dùng đặt biến môi trường.
//
// Thứ tự thử (dừng ở nguồn đầu tiên dùng được):
//   1. env       GITHUB_TOKEN | GH_TOKEN ; GITLAB_TOKEN | RV_GITLAB_TOKEN | CI_JOB_TOKEN (CI)
//   2. kit       token kit đã lưu bằng `connect.mjs login`, trong kho credential của git (host giả <host>.rv-review.invalid)
//   3. cli       `gh auth token --hostname <host>` ; `glab config get token --host <host>`
//   4. git       đăng nhập git của chính người dùng cho host đó (Git Credential Manager, osxkeychain, libsecret…)
//
// An toàn:
//   - Token không bao giờ được in, ghi file hay trả trong JSON; chỉ trả `source` và `label`.
//   - Đăng nhập git (4) chỉ được gửi tới đúng host đã lưu nó (github.com ↔ api.github.com là một). api_url trỏ host khác thì bỏ qua.
//   - Gọi `git credential` với GIT_TERMINAL_PROMPT=0, GCM_INTERACTIVE=never: không bao giờ bật cửa sổ đăng nhập.
//   - Tắt (2) và (4) bằng RV_GIT_CREDENTIAL=off.
import { execFileSync } from 'node:child_process';

export const KIT_USERNAME = 'rv-review';
const NO_PROMPT_ENV = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS: '' };

/** Host giả để lưu token của kit tách khỏi đăng nhập git thật (không làm GCM hỏi chọn tài khoản khi git pull). */
export const kitCredentialHost = (host) => `${host}.rv-review.invalid`;

/** Chạy lệnh, trả stdout hoặc null. `input` đưa vào stdin. */
export function defaultRun(cmd, args, { input, env } = {}) {
  try {
    return execFileSync(cmd, args, {
      input,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: 15000,
      env: { ...process.env, ...NO_PROMPT_ENV, ...env },
      windowsHide: true,
    });
  } catch {
    return null;
  }
}

function parseCredential(out) {
  const kv = {};
  for (const line of String(out || '').split(/\r?\n/)) {
    const i = line.indexOf('=');
    if (i > 0) kv[line.slice(0, i)] = line.slice(i + 1);
  }
  return kv;
}

export function gitCredentialFill(host, { username, run = defaultRun } = {}) {
  const input = `protocol=https\nhost=${host}\n${username ? `username=${username}\n` : ''}\n`;
  const kv = parseCredential(run('git', ['credential', 'fill'], { input }));
  return kv.password ? { username: kv.username ?? null, password: kv.password } : null;
}

export function gitCredentialStore(host, token, { run = defaultRun } = {}) {
  const input = `protocol=https\nhost=${kitCredentialHost(host)}\nusername=${KIT_USERNAME}\npassword=${token}\n\n`;
  run('git', ['credential', 'approve'], { input });
  // Không phải máy nào cũng có credential helper: đọc lại để chắc đã lưu được.
  return gitCredentialFill(kitCredentialHost(host), { username: KIT_USERNAME, run })?.password === token;
}

export function gitCredentialErase(host, { run = defaultRun } = {}) {
  run('git', ['credential', 'reject'], { input: `protocol=https\nhost=${kitCredentialHost(host)}\nusername=${KIT_USERNAME}\n\n` });
}

/** Host của API có phải cùng chủ với host git không (để được dùng đăng nhập git). */
export function sameOwnerHost(gitHost, apiUrl) {
  let apiHost;
  try {
    apiHost = new URL(apiUrl).hostname.toLowerCase();
  } catch {
    return false;
  }
  const h = String(gitHost || '').toLowerCase();
  return apiHost === h || (h === 'github.com' && apiHost === 'api.github.com');
}

/**
 * Danh sách nguồn đăng nhập theo thứ tự ưu tiên. Mỗi phần tử: { source, label, headers } (lười: chỉ đọc khi cần).
 * ctx: { provider, host, api }.
 */
export function* credentialCandidates(ctx, { env = process.env, run = defaultRun } = {}) {
  const gh = ctx.provider === 'github';
  const bearer = (t) => ({ Authorization: `Bearer ${t}` });
  // GitLab: PAT/Project token gửi qua PRIVATE-TOKEN (mọi phiên bản); token OAuth (GCM, glab OAuth) phải gửi Bearer.
  const gitlabPat = (t) => ({ 'PRIVATE-TOKEN': t });

  if (gh) {
    const t = env.GITHUB_TOKEN || env.GH_TOKEN;
    if (t) yield { source: 'env', label: env.GITHUB_TOKEN ? 'GITHUB_TOKEN' : 'GH_TOKEN', headers: bearer(t) };
  } else {
    const t = env.GITLAB_TOKEN || env.RV_GITLAB_TOKEN;
    if (t) yield { source: 'env', label: env.GITLAB_TOKEN ? 'GITLAB_TOKEN' : 'RV_GITLAB_TOKEN', headers: gitlabPat(t) };
    if (env.CI_JOB_TOKEN) yield { source: 'env', label: 'CI_JOB_TOKEN', headers: { 'JOB-TOKEN': env.CI_JOB_TOKEN } };
  }

  const gitAllowed = String(env.RV_GIT_CREDENTIAL || '').toLowerCase() !== 'off';
  if (gitAllowed) {
    const kit = gitCredentialFill(kitCredentialHost(ctx.host), { username: KIT_USERNAME, run });
    if (kit) yield { source: 'kit', label: 'token đã lưu bằng /rv:connect', headers: gh ? bearer(kit.password) : gitlabPat(kit.password) };
  }

  const cli = gh
    ? run('gh', ['auth', 'token', '--hostname', ctx.host])
    : run('glab', ['config', 'get', 'token', '--host', ctx.host]);
  const cliToken = cli?.trim();
  if (cliToken) yield { source: 'cli', label: gh ? 'gh auth' : 'glab auth', headers: bearer(cliToken) };

  if (gitAllowed && sameOwnerHost(ctx.host, ctx.api)) {
    const own = gitCredentialFill(ctx.host, { run });
    if (own) yield { source: 'git', label: 'đăng nhập git', headers: bearer(own.password) };
  }
}

const cache = new Map();
const keyOf = (ctx) => `${ctx.provider}|${ctx.host}|${ctx.api}`;

/** Nguồn đã chạy được trong process này (để không gọi git credential mỗi request). */
export const rememberCredential = (ctx, cand) => cache.set(keyOf(ctx), cand);
export const rememberedCredential = (ctx) => cache.get(keyOf(ctx)) ?? null;
export const forgetCredentials = () => cache.clear();
