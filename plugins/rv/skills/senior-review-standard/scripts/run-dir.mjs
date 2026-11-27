#!/usr/bin/env node
// Bố cục output của kit trong repo dự án. Mọi đường dẫn output đều lấy từ đây, không tự ghép tay.
//
//   .review/pr/<branch-slug>/review.md            report
//   .review/pr/<branch-slug>/inline-comments.md   comment để đăng
//   .review/pr/<branch-slug>/recheck.md           vòng sau
//   .review/pr/<branch-slug>/.run/                dữ liệu trung gian của /rv:pr (ghi đè mỗi lần chạy)
//   .review/pr/<branch-slug>/.run-recheck/        dữ liệu trung gian của /rv:recheck
//
//   node run-dir.mjs prepare <repo_root> --branch <tên nhánh> [--kind pr|recheck]
//
// prepare: xoá thư mục run cũ của nhánh, tạo mới, chép output vòng trước vào run (previous-*.md)
// để agent đọc, bảo đảm .review/.gitignore bỏ qua pr/ và .base/. In JSON các đường dẫn.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const IGNORED = ['pr/', '.base/'];

export function branchSlug(branch) {
  const slug = String(branch || '')
    .trim()
    .replace(/^refs\/(heads|remotes\/[^/]+|rv)\//, '')
    .replace(/[\\/]+/g, '-')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^[.-]+|-+$/g, '');
  if (!slug) throw new Error('Thiếu tên nhánh để đặt thư mục review');
  return slug;
}

export function paths(repoRoot, branch) {
  const slug = branchSlug(branch);
  const prDir = join(repoRoot, '.review', 'pr', slug);
  return {
    slug,
    pr_dir: prDir,
    report: join(prDir, 'review.md'),
    inline: join(prDir, 'inline-comments.md'),
    recheck: join(prDir, 'recheck.md'),
    run_dir: join(prDir, '.run'),
    recheck_run_dir: join(prDir, '.run-recheck'),
  };
}

export function ensureGitignore(repoRoot) {
  const file = join(repoRoot, '.review', '.gitignore');
  const lines = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean) : [];
  const missing = IGNORED.filter((l) => !lines.includes(l));
  if (missing.length) {
    mkdirSync(join(repoRoot, '.review'), { recursive: true });
    writeFileSync(file, [...lines, ...missing].join('\n') + '\n', 'utf8');
  }
  return missing;
}

export function prepare(repoRoot, branch, kind = 'pr') {
  if (!['pr', 'recheck'].includes(kind)) throw new Error(`kind phải là pr hoặc recheck, nhận ${kind}`);
  const root = resolve(repoRoot);
  const p = paths(root, branch);
  const runDir = kind === 'pr' ? p.run_dir : p.recheck_run_dir;
  // Chỉ xoá đúng thư mục run nằm trong .review/pr/<slug>/.
  const rel = relative(join(root, '.review', 'pr'), runDir);
  if (rel.startsWith('..') || rel.split(sep).length !== 2) throw new Error(`Đường dẫn run bất thường: ${runDir}`);
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  ensureGitignore(root);
  const [output, prevName] = kind === 'pr' ? [p.report, 'previous-review.md'] : [p.recheck, 'previous-recheck.md'];
  let previous = null;
  if (existsSync(output)) {
    previous = join(runDir, prevName);
    copyFileSync(output, previous);
  }
  return { ...p, kind, run_dir: runDir, previous };
}

function main(argv) {
  const [cmd, repoRoot, ...rest] = argv;
  const opt = (name) => {
    const i = rest.indexOf(`--${name}`);
    return i >= 0 ? rest[i + 1] : undefined;
  };
  if (cmd !== 'prepare' || !repoRoot) {
    console.error('Dùng: node run-dir.mjs prepare <repo_root> --branch <tên nhánh> [--kind pr|recheck]');
    process.exit(2);
  }
  console.log(JSON.stringify(prepare(repoRoot, opt('branch'), opt('kind') || 'pr'), null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
