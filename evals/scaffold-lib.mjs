/**
 * Dựng workspace cho các case eval: repo git có nhánh `main` (base sạch, có tài liệu) và nhánh
 * `feature-*` (PR). Mỗi case có `scaffold.sh` (runner chỉ chạy bash) gọi `node scaffold.mjs`.
 * Viết bằng Node, chỉ dùng module có sẵn, để chạy được trên Windows/macOS/Linux và để
 * `tests/evals.test.mjs` dựng lại đúng workspace mà không tốn API.
 *
 * Mọi path tương đối tính từ cwd = workspace mà `claude plugin eval --scaffold` cấp.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FIXTURES = path.join(HERE, 'fixtures');

/** Script của plugin: trong bản sao tạm (evals nằm trong plugin) hoặc trong repo kit. */
export function pluginScript(name) {
  const candidates = [
    path.join(HERE, '..', 'skills', 'senior-review-standard', 'scripts', name),
    path.join(HERE, '..', 'plugins', 'rv', 'skills', 'senior-review-standard', 'scripts', name),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error(`Không thấy script ${name}`);
  return found;
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

export function git(...args) {
  const r = spawnSync('git', ['-c', 'user.email=eval@example.com', '-c', 'user.name=eval', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} thất bại: ${r.stderr}`);
  return r.stdout.trim();
}

const PROFILE = (specSources) => `---
base_branch: main
stacks: []
mode_default: team
scoring: default
baseline_doc: ""
spec_sources:
${specSources.map((s) => `  - ${s}`).join('\n')}
ticket_source: ""
trusted_authors: []
exclude_paths:
  - "**/*.lock"
commands:
  build: ""
  lint: ""
  typecheck: ""
  test: ""
  extra: []
---

# Ghi chú review của dự án

Fixture eval: không có dependency, không chạy lệnh kiểm tra.
`;

const FIXTURE_DOCS = {
  'be-mini': { arch: ['docs/architecture.md', 'src/orders/orders.service.ts', 'src/common/business.exception.ts'], spec: ['docs/api-contract.md'] },
  'fe-mini': { arch: ['docs/architecture.md', 'src/modules/Orders/hooks/useOrders.ts'], spec: ['docs/srs/users.md'] },
};

/**
 * @param {object} o
 * @param {'be-mini'|'fe-mini'} o.fixture
 * @param {string} o.overlay  thư mục PR trong fixture (pr-bugs, pr-clean, pr-small, pr-injection)
 * @param {string} [o.branch] tên nhánh PR (không có '/', để thư mục .review/pr/<branch>/ ổn định)
 * @param {boolean} [o.withContext] ghi sẵn .review/ (profile + project-context + fingerprint theo main)
 */
export function scaffoldRepo({ fixture, overlay, branch = 'feature-users', withContext = true }) {
  const root = path.join(FIXTURES, fixture);
  copyDir(path.join(root, 'base'), '.');
  git('init', '-q', '-b', 'main');
  git('add', '.');
  git('commit', '-qm', 'base');
  git('checkout', '-qb', branch);
  copyDir(path.join(root, overlay), '.');
  git('add', '.');
  git('commit', '-qm', `feat: ${overlay}`);

  const docs = FIXTURE_DOCS[fixture];
  fs.mkdirSync('.review', { recursive: true });
  fs.writeFileSync('.review/.gitignore', 'pr/\n.base/\n');
  fs.writeFileSync('.review/profile.md', PROFILE(docs.spec));
  if (withContext) {
    fs.copyFileSync(path.join(root, 'review', 'project-context.md'), '.review/project-context.md');
    const r = spawnSync('node', [pluginScript('context-fingerprint.mjs'), 'write', '.', '--base', 'main', '--arch', ...docs.arch, '--spec', ...docs.spec], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`fingerprint write thất bại: ${r.stderr}`);
  }
}
