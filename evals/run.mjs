#!/usr/bin/env node
/**
 * Chạy eval hành vi của plugin rv bằng `claude plugin eval`, rồi in điểm từng case.
 *
 *   node evals/run.mjs <smoke|gate|full> [--case <tên>] [--model <id>] [--max-cost-usd <n>] [--keep-temp] [--dry-run]
 *
 * Mỗi lượt chạy là một phiên Claude Code đầy đủ (main thread + subagent của rv), tốn tiền thật:
 * - smoke: mọi case × 1 lần, main thread Sonnet. Kiểm dây chuyền còn chạy.
 * - gate:  case tag `gate` × 3 lần, main thread Opus. Dùng trước khi bump minor/major.
 * - full:  mọi case × 3 lần, Opus. Trước release; kết quả ghi vào evals/baselines/<version>/.
 * Model của subagent rv-* lấy theo frontmatter (opus/sonnet), `--model` chỉ đổi main thread.
 *
 * `claude plugin eval` chỉ nhận eval dir nằm trong thư mục plugin, nên script dựng bản sao tạm:
 * plugins/rv + evals/ (trừ results, baselines, golden).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
export const SONNET = 'claude-sonnet-5-5';
export const OPUS = 'claude-opus-5-5';
const JUDGE = SONNET;

export const PROFILES = {
  smoke: { model: SONNET, runs: 1, tags: [], maxCostUsd: 25, baseline: false },
  gate: { model: OPUS, runs: 3, tags: ['gate'], maxCostUsd: 80, baseline: true },
  full: { model: OPUS, runs: 3, tags: [], maxCostUsd: 120, baseline: true },
};

/** Tool cần cấp thêm (bị gate mặc định) để lệnh /rv:* chạy được trong eval. */
export const ALLOW_TOOLS = [
  'Write',
  'Edit',
  'Bash(git:*)',
  'Bash(node:*)',
  'Bash(nl:*)',
  'Bash(ls:*)',
  'Bash(cat:*)',
  'Bash(grep:*)',
  'Bash(find:*)',
  'Bash(mkdir:*)',
  'Bash(wc:*)',
  'Bash(head:*)',
  'Bash(tail:*)',
  'Bash(sed:*)',
  'Bash(mv:*)',
];

const STAGE_SKIP = new Set(['results', 'baselines', 'golden', 'run.mjs']);

export function stagePlugin(stageRoot) {
  const plugin = path.join(stageRoot, 'rv');
  fs.cpSync(path.join(ROOT, 'plugins', 'rv'), plugin, { recursive: true });
  for (const ent of fs.readdirSync(HERE, { withFileTypes: true })) {
    if (STAGE_SKIP.has(ent.name)) continue;
    fs.cpSync(path.join(HERE, ent.name), path.join(plugin, 'evals', ent.name), { recursive: true });
  }
  return plugin;
}

export function evalArgs(plugin, profile, { model, onlyCase, maxCostUsd, json, keepTemp }) {
  const args = ['plugin', 'eval', plugin, '--eval-dir', 'evals', '--ablation', 'none', '--scaffold', '--trust-plugin'];
  args.push('--allow-tools', ...ALLOW_TOOLS);
  if (onlyCase) args.push('--case', onlyCase);
  else if (profile.tags.length) args.push('--tag', ...profile.tags);
  args.push('--runs', String(profile.runs), '--model', model || profile.model, '--judge-model', JUDGE);
  args.push('--threshold', '0', '--max-cost-usd', String(maxCostUsd ?? profile.maxCostUsd), '--no-publish');
  if (json) args.push('--json', json);
  if (keepTemp) args.push('--keep-temp');
  return args;
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

/** Tóm tắt aggregate-result của `claude plugin eval` (schemaVersion 1). Lượt chạy lỗi tính là FAIL, không lấy điểm. */
export function summarize(result) {
  const rows = (result.cases ?? []).map((c) => {
    const runs = c.arms?.with ?? [];
    const errors = runs.map((r) => r.error).filter(Boolean);
    const failed = [...new Set(runs.flatMap((r) => (r.graders ?? []).filter((g) => g.passed === false).map((g) => g.name)))];
    return {
      case: c.name,
      score: errors.length ? 0 : (c.aggregates?.score ?? null),
      pass_rate: errors.length ? 0 : (c.aggregates?.passRate ?? null),
      runs: runs.length,
      errors: errors.map((e) => e.slice(0, 300)),
      failed_graders: failed,
      cost_usd: runs.reduce((s, r) => s + (r.costUsd ?? 0) + (r.judgeCostUsd ?? 0), 0),
    };
  });
  return { cost_usd: result.costUsd ?? null, ok: rows.every((r) => r.errors.length === 0), rows };
}

function main(argv) {
  const name = argv[0];
  const profile = PROFILES[name];
  if (!profile) {
    console.error(`Cách dùng: node evals/run.mjs <${Object.keys(PROFILES).join('|')}> [--case x] [--model m] [--max-cost-usd n] [--keep-temp] [--dry-run]`);
    process.exit(2);
  }
  if (process.platform === 'win32' && !argv.includes('--dry-run')) {
    console.error(
      'claude plugin eval cần sandbox để cấp Bash (rv cần git/node), Windows chưa có. Chạy trên Linux/macOS, WSL (cài node, claude, bubblewrap), ' +
        'hoặc workflow .github/workflows/evals.yml. Golden (evals/golden/run-golden.mjs) không cần sandbox, chạy được trên Windows.',
    );
    process.exit(2);
  }
  const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-evals-'));
  const plugin = stagePlugin(stageRoot);
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugins', 'rv', '.claude-plugin', 'plugin.json'), 'utf8')).version;
  const outDir = path.join(HERE, 'results', `${new Date().toISOString().replace(/[:.]/g, '-')}-${name}`);
  fs.mkdirSync(outDir, { recursive: true });
  const json = path.join(outDir, 'result.json');
  const args = evalArgs(plugin, profile, {
    model: arg(argv, '--model'),
    onlyCase: arg(argv, '--case'),
    maxCostUsd: arg(argv, '--max-cost-usd') ? Number(arg(argv, '--max-cost-usd')) : undefined,
    json,
    keepTemp: argv.includes('--keep-temp'),
  });
  if (argv.includes('--dry-run')) {
    console.log(['claude', ...args].join(' '));
    fs.rmSync(stageRoot, { recursive: true, force: true });
    fs.rmSync(outDir, { recursive: true, force: true });
    return;
  }
  const bin = process.env.CLAUDE_BIN || 'claude';
  // Không dùng shell: tham số như `Bash(git:*)` sẽ bị cmd.exe/sh diễn giải sai.
  const r = spawnSync(bin, args, { stdio: 'inherit' });
  if (fs.existsSync(json)) {
    const summary = summarize(JSON.parse(fs.readFileSync(json, 'utf8')));
    console.log(JSON.stringify(summary, null, 2));
    if (profile.baseline && !arg(argv, '--case')) {
      const dir = path.join(HERE, 'baselines', version);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify({ version, profile: name, at: new Date().toISOString(), ...summary }, null, 2) + '\n');
    }
  }
  fs.rmSync(stageRoot, { recursive: true, force: true });
  if (fs.existsSync(json) && !summarize(JSON.parse(fs.readFileSync(json, 'utf8'))).ok) {
    console.error('Có lượt chạy bị lỗi (xem "errors"): điểm của case đó không hợp lệ.');
    process.exit(1);
  }
  process.exit(r.status ?? 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
