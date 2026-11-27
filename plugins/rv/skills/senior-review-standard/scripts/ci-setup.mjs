#!/usr/bin/env node
// Chuẩn bị "công tắc" review trên GitHub/GitLab cho repo hiện tại.
//
//   node ci-setup.mjs labels [--repo <dir>] [--remote <tên>] [--dry-run]
//
// Tạo (nếu chưa có) các label dùng để bật review trên từng PR/MR:
//   rv-auto-review   gắn vào PR/MR → review tự động mỗi lần push (chống đăng trùng)
//   rv-intern        review theo mode intern (giải thích, chấm điểm)
// Idempotent: label đã có thì bỏ qua. Cần token có quyền ghi (GitLab scope `api`, GitHub Issues/Pull requests: write).
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { repoContext, apiRequest } from './pr-source.mjs';

export const LABELS = [
  { name: 'rv-auto-review', color: '1f75cb', description: 'rv: tự động review PR/MR này mỗi lần push' },
  { name: 'rv-intern', color: '8fbc8f', description: 'rv: review theo mode intern (giải thích, chấm điểm)' },
];

/** Tạo label nếu chưa có. `request(method, path, body)` là API thật hoặc giả. */
export async function ensureLabels(provider, request, project, { dryRun = false } = {}) {
  const result = [];
  for (const l of LABELS) {
    if (dryRun) {
      result.push({ name: l.name, status: 'dry-run' });
      continue;
    }
    try {
      if (provider === 'gitlab') {
        await request('POST', `/projects/${encodeURIComponent(project)}/labels`, { name: l.name, color: `#${l.color}`, description: l.description });
      } else {
        await request('POST', `/repos/${project}/labels`, { name: l.name, color: l.color, description: l.description });
      }
      result.push({ name: l.name, status: 'created' });
    } catch (err) {
      // GitLab trả 409, GitHub trả 422 khi label đã tồn tại.
      if (err.status === 409 || err.status === 422) result.push({ name: l.name, status: 'exists' });
      else throw err;
    }
  }
  return result;
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd !== 'labels') throw new Error('Cách dùng: ci-setup.mjs labels [--repo dir] [--remote tên] [--dry-run]');
  const ctx = repoContext(resolve(arg(rest, '--repo') ?? process.cwd()), { remote: arg(rest, '--remote') });
  const labels = await ensureLabels(ctx.provider, (m, p, b) => apiRequest(ctx, m, p, b), ctx.project, { dryRun: rest.includes('--dry-run') });
  console.log(JSON.stringify({ provider: ctx.provider, project: ctx.project, labels }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`ci-setup: ${err.message}`);
    process.exit(1);
  });
}
