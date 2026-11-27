import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const KIT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PLUGIN = join(KIT, 'plugins', 'rv');
export const SKILL = join(PLUGIN, 'skills', 'senior-review-standard');
export const SCRIPTS = join(SKILL, 'scripts');

export const importScript = (name) => import(pathToFileURL(join(SCRIPTS, name)).href);
export const importFrom = (abs) => import(pathToFileURL(abs).href);

export function tempDir(prefix = 'rv-test-') {
  return mkdtempSync(join(tmpdir(), prefix));
}

export function write(root, rel, content) {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  return p;
}

export function git(cwd, ...args) {
  return execFileSync(
    'git',
    ['-c', 'user.email=t@example.com', '-c', 'user.name=t', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...args],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
}

/** Diff: một file mới 6 dòng (hunk +1,6) và một file sửa có 2 hunk (+10,3 và +41,2). */
export const SAMPLE_DIFF = [
  'diff --git a/src/a.ts b/src/a.ts',
  'new file mode 100644',
  '--- /dev/null',
  '+++ b/src/a.ts',
  '@@ -0,0 +1,6 @@',
  '+line1',
  '+line2',
  '+line3',
  '+line4',
  '+line5',
  '+line6',
  'diff --git a/src/b.ts b/src/b.ts',
  '--- a/src/b.ts',
  '+++ b/src/b.ts',
  '@@ -9,3 +10,3 @@ fn',
  ' keep10',
  '-old',
  '+new11',
  ' keep12',
  '@@ -40,2 +41,2 @@',
  '-x',
  '+y41',
  ' z42',
  '',
].join('\n');
