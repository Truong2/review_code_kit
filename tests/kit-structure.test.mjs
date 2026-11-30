// Kiểm cấu trúc kit: rules index, frontmatter agent/command, hooks.json, tham chiếu chéo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { KIT, PLUGIN, SKILL, importScript } from './helpers.mjs';

const { buildIndex, referencedIds, loadIndex } = await importScript('build-rules-index.mjs');
const { checkCorpus } = await importScript('sources.mjs');

test('kho nguồn: mọi rule có thẻ nguồn gốc, thẻ đúng luật (ID, Mục, Rule có thật, bản quyền/NC/ND không trích)', () => {
  const r = checkCorpus({ strict: true });
  assert.deepEqual(r.errors, [], r.errors.join('\n'));
  assert.deepEqual(r.uncovered, []);
});

function frontmatter(file) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(file, 'utf8'));
  assert.ok(m, `${file} thiếu frontmatter`);
  const data = {};
  let key = null;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([a-zA-Z-]+):\s*(.*)$/.exec(line);
    if (kv) {
      key = kv[1];
      data[key] = kv[2].replace(/^"|"$/g, '');
    } else if (key && /^\s+-\s+/.test(line)) {
      data[key] = [].concat(data[key] || [], line.replace(/^\s+-\s+/, '').trim()).filter(Boolean);
    }
  }
  return data;
}

test('rules index: không trùng ID và khớp file đã commit', () => {
  const { rules, duplicates } = buildIndex();
  assert.deepEqual(duplicates, []);
  assert.deepEqual(Object.keys(loadIndex().rules), Object.keys(rules), 'chạy build-rules-index.mjs rồi commit');
  for (const [id, r] of Object.entries(rules)) assert.ok(r.severity, `${id} thiếu mức mặc định`);
});

test('mọi ID rule được nhắc trong SKILL, agent, scoring đều tồn tại', () => {
  const index = loadIndex();
  const files = [join(SKILL, 'SKILL.md'), join(SKILL, 'references', '40-severity-scoring.md'), ...readdirSync(join(PLUGIN, 'agents')).map((f) => join(PLUGIN, 'agents', f))];
  for (const f of files) {
    const missing = referencedIds(readFileSync(f, 'utf8')).filter((id) => !index.rules[id]);
    assert.deepEqual(missing, [], `${f} nhắc ID không tồn tại`);
  }
});

test('agent: đủ name/description/model/tools, dùng allowlist, skill tồn tại, tên duy nhất', () => {
  const names = new Set();
  for (const f of readdirSync(join(PLUGIN, 'agents'))) {
    const fm = frontmatter(join(PLUGIN, 'agents', f));
    assert.equal(`${fm.name}.md`, f, 'tên file khớp name');
    assert.ok(fm.description?.length > 40, `${f} description quá ngắn`);
    assert.match(fm.model, /^(opus|sonnet)$/);
    assert.ok(fm.tools, `${f} phải dùng allowlist tools:`);
    assert.ok(!fm.disallowedTools, `${f} không dùng disallowedTools`);
    assert.ok(!/\bAgent\b/.test(fm.tools), `${f}: subagent không được gọi Agent`);
    for (const s of [].concat(fm.skills || [])) assert.ok(existsSync(join(PLUGIN, 'skills', s, 'SKILL.md')), `${f}: skill ${s} không tồn tại`);
    assert.ok(!names.has(fm.name));
    names.add(fm.name);
  }
});

test('agent được command nhắc tới đều tồn tại', () => {
  // Tên job CI / label công tắc cũng có dạng rv-*, không phải agent.
  const agents = new Set([...readdirSync(join(PLUGIN, 'agents')).map((f) => f.replace(/\.md$/, '')), 'rv-review', 'rv-auto-review', 'rv-intern']);
  for (const f of readdirSync(join(PLUGIN, 'commands'))) {
    const text = readFileSync(join(PLUGIN, 'commands', f), 'utf8');
    assert.ok(frontmatter(join(PLUGIN, 'commands', f)).description, `${f} thiếu description`);
    for (const m of text.matchAll(/`(rv-[a-z-]+)`/g)) assert.ok(agents.has(m[1]), `${f} nhắc agent không tồn tại: ${m[1]}`);
  }
});

test('script/template mà command và agent trỏ tới đều tồn tại', () => {
  const files = [...readdirSync(join(PLUGIN, 'commands')).map((f) => join(PLUGIN, 'commands', f)), ...readdirSync(join(PLUGIN, 'agents')).map((f) => join(PLUGIN, 'agents', f))];
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(/(scripts|templates|references)\/([a-zA-Z0-9_./-]+\.(mjs|md|yml|json))/g)) {
      assert.ok(existsSync(join(SKILL, m[1], m[2])), `${f} trỏ tới file không tồn tại: ${m[1]}/${m[2]}`);
    }
  }
});

test('hooks.json hợp lệ và trỏ tới script có thật', () => {
  const hooks = JSON.parse(readFileSync(join(PLUGIN, 'hooks', 'hooks.json'), 'utf8'));
  for (const ev of ['UserPromptSubmit', 'UserPromptExpansion', 'PreToolUse', 'Stop']) assert.ok(hooks.hooks[ev], `thiếu hook ${ev}`);
  const args = JSON.stringify(hooks);
  assert.ok(args.includes('${CLAUDE_PLUGIN_ROOT}/hooks/rv-hook.mjs'));
});

test('version khớp giữa plugin.json, marketplace.json và CHANGELOG', () => {
  const plugin = JSON.parse(readFileSync(join(PLUGIN, '.claude-plugin', 'plugin.json'), 'utf8'));
  const market = JSON.parse(readFileSync(join(KIT, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.equal(market.plugins.find((p) => p.name === 'rv').version, plugin.version);
  assert.match(readFileSync(join(KIT, 'CHANGELOG.md'), 'utf8'), new RegExp(`## ${plugin.version.replace(/\./g, '\\.')}`));
});
