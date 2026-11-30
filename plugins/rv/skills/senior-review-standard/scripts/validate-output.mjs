#!/usr/bin/env node
// Kiểm output của một lần review trước khi giao cho người dùng.
//
//   node validate-output.mjs <RUN_DIR> --report <file> [--inline <file>] [--kind pr|recheck] [--mode team|intern] [--score]
//
// In JSON { status: "PASSED" | "FAILED", errors: [...], warnings: [...] }; exit 1 khi FAILED.
// Kiểm:
//   1. findings-*.json + final-findings.json đúng schema (SKILL.md §3), rule_id hợp lệ
//   2. report có đủ các mục bắt buộc theo kind/mode
//   3. inline-comments parse được hết (unparsed = 0), dòng comment nằm trong 1 hunk của diff
//   4. mã 🔴/🟠 nhất quán giữa final-findings, report và inline-comments
//   5. source_refs của final-findings trỏ tới thẻ có thật trong sources/
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseInlineComments, parseDiffRightLines } from './post-review.mjs';
import { loadIndex } from './build-rules-index.mjs';
import { loadSources } from './sources.mjs';

export const SEVERITIES = ['critical', 'major', 'minor', 'suggestion', 'praise'];
const CODE_PREFIX = { critical: '🔴', major: '🟠' };

// Placeholder có trong templates/*.md; còn sót trong output nghĩa là verifier chưa điền.
const TEMPLATE_PLACEHOLDER_RE = /<(head|base|sha[^>]{0,10}|n|m|a|d|tên[^>]{0,30}|file[^>]{0,20}|đường dẫn[^>]{0,30}|tiêu đề|RULE-ID|mã [^>]{0,20}|số[^>]{0,20}|dd\/mm\/yyyy|icon[^>]{0,10}|Điều tốt|Nhóm việc)>/;

const REPORT_SECTIONS = {
  pr: ['Khớp tài liệu mô tả', 'Điểm làm tốt', 'Phát hiện chi tiết', 'Test', 'Câu hỏi / tài liệu lệch', 'Việc phải làm trước khi merge'],
  recheck: ['Trạng thái phát hiện vòng trước'],
};

function readJson(file, errors) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    errors.push(`${file}: không parse được JSON (${err.message})`);
    return null;
  }
}

function readProfile(repoRoot) {
  const file = join(repoRoot, '.review', 'profile.md');
  if (!existsSync(file)) return {};
  const text = readFileSync(file, 'utf8');
  return { baselineDoc: /^baseline_doc:\s*["']?([^"'\n#]*)/m.exec(text)?.[1]?.trim() || '' };
}

function projectRuleIds(repoRoot) {
  const file = join(repoRoot, '.review', 'project-context.md');
  if (!existsSync(file)) return null;
  return new Set([...readFileSync(file, 'utf8').matchAll(/\bPRJ-\d+\b/g)].map((m) => m[0]));
}

export function validateRuleId(ruleId, ctx) {
  const problems = [];
  for (const part of String(ruleId || '').split(/[,;/\s]+/).filter(Boolean)) {
    if (ctx.index?.rules?.[part]) continue;
    if (/^PRJ-\d+$/.test(part)) {
      if (ctx.prjIds && !ctx.prjIds.has(part)) problems.push(`${part} không có trong .review/project-context.md`);
      continue;
    }
    if (/^[A-Z]{1,2}-\d+(\.\d+)?$/.test(part) && ctx.baselineDoc) continue; // ID của baseline riêng (L-1.4, A-2)
    problems.push(`rule_id không hợp lệ: ${part}`);
  }
  if (!ruleId) problems.push('thiếu rule_id');
  return problems;
}

export function validateFinding(f, where, ctx, { final = false } = {}) {
  const errors = [];
  const req = (cond, msg) => cond || errors.push(`${where}: ${msg}`);
  req(f && typeof f === 'object', 'finding không phải object');
  if (!f || typeof f !== 'object') return errors;
  req(typeof f.file === 'string' && f.file.length > 0, 'thiếu file');
  req(Number.isInteger(f.line) && f.line > 0, 'line phải là số nguyên dương');
  if (f.end_line !== undefined && f.end_line !== null) req(Number.isInteger(f.end_line) && f.end_line >= f.line, 'end_line phải ≥ line');
  req(SEVERITIES.includes(f.severity), `severity phải thuộc ${SEVERITIES.join('|')}`);
  req(typeof f.title === 'string' && f.title.trim().length > 0, 'thiếu title');
  if (!['praise', 'suggestion'].includes(f.severity)) {
    req(typeof f.scenario === 'string' && f.scenario.trim().length > 0, 'lỗi phải có scenario (kịch bản cụ thể)');
    req(typeof f.fix === 'string' && f.fix.trim().length > 0, 'lỗi phải có fix');
  }
  if (/\b(SPEC|PRJ)-\d+/.test(String(f.rule_id || ''))) req(typeof f.evidence_doc === 'string' && f.evidence_doc.trim().length > 0, 'finding SPEC/PRJ phải có evidence_doc');
  if (f.severity !== 'praise') for (const p of validateRuleId(f.rule_id, ctx)) errors.push(`${where}: ${p}`);
  if (final && CODE_PREFIX[f.severity]) {
    req(typeof f.code === 'string' && f.code.startsWith(CODE_PREFIX[f.severity]), `finding ${f.severity} phải có code bắt đầu bằng ${CODE_PREFIX[f.severity]}`);
  }
  return errors;
}

function findingsOf(json) {
  if (Array.isArray(json)) return json;
  if (json && Array.isArray(json.findings)) return json.findings;
  return null;
}

function headingTexts(md) {
  return md
    .split(/\r?\n/)
    .filter((l) => /^#{1,3} /.test(l))
    .map((l) => l.replace(/^#+\s*/, '').replace(/^\d+\.\s*/, '').trim());
}

export function validateReport(md, { kind = 'pr', mode = 'team', score = false } = {}) {
  const errors = [];
  const headings = headingTexts(md);
  const need = [...REPORT_SECTIONS[kind]];
  if (kind === 'pr' && (score || mode === 'intern')) need.push('Bảng điểm');
  if (kind === 'pr' && mode === 'intern') need.push('Câu hỏi cho buổi review');
  for (const s of need) {
    if (!headings.some((h) => h.toLowerCase().startsWith(s.toLowerCase()))) errors.push(`report thiếu mục "${s}"`);
  }
  if (!/\*\*Kết luận/.test(md)) errors.push('report thiếu dòng **Kết luận**');
  const prose = md.replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  const placeholder = TEMPLATE_PLACEHOLDER_RE.exec(prose);
  if (placeholder) errors.push(`report còn placeholder của template: ${placeholder[0]}`);
  return errors;
}

export function codesInReport(md) {
  return new Set([...md.matchAll(/^#{2,4}\s+([🔴🟠]-\d+[a-z]?)\./gmu)].map((m) => m[1]));
}

/**
 * source_refs của final-findings: mỗi SRC-… phải có thật trong sources/ (lỗi).
 * Finding có rule được kho nguồn phủ mà không ghi source_refs: cảnh báo (verifier chưa đối chiếu nguồn).
 */
export function checkSourceRefs(finals, corpus = loadSources()) {
  const errors = [];
  const warnings = [];
  const cards = corpus.flatMap((s) => s.cards);
  if (!cards.length) return { errors, warnings };
  const ids = new Set(cards.map((c) => c.id));
  const covered = new Set(cards.flatMap((c) => c.rules));
  const missing = [];
  finals.forEach((f, i) => {
    if (!f || f.severity === 'praise') return;
    if (f.source_refs === undefined) {
      const rules = String(f.rule_id || '').match(/\b[A-Z]+-\d+\b/g) || [];
      if (rules.some((r) => covered.has(r))) missing.push(f.code || f.id || `#${i}`);
      return;
    }
    if (!Array.isArray(f.source_refs)) return void errors.push(`final-findings[${i}]: source_refs phải là mảng SRC-…`);
    for (const r of f.source_refs) if (!ids.has(r)) errors.push(`final-findings[${i}]: source_refs ${r} không có trong sources/`);
  });
  if (missing.length) warnings.push(`${missing.length} finding chưa ghi source_refs dù rule có nguồn (verifier chưa đối chiếu?): ${missing.join(', ')}`);
  return { errors, warnings };
}

/** Repo root = thư mục cha của `.review` gần nhất chứa run (.review/pr/<branch>/.run, hoặc .review/runs/<id> trước 0.4.0). */
export function repoRootOfRun(runDir) {
  let dir = resolve(runDir);
  for (;;) {
    if (basename(dir) === '.review') return dirname(dir);
    const up = dirname(dir);
    if (up === dir) return resolve(runDir, '..', '..', '..');
    dir = up;
  }
}

export function validateRun({ runDir, report, inline, kind = 'pr', mode, score = false }) {
  const errors = [];
  const warnings = [];
  const repoRoot = repoRootOfRun(runDir);
  const pr = existsSync(join(runDir, 'pr.json')) ? readJson(join(runDir, 'pr.json'), errors) : null;
  const effMode = mode || pr?.mode || 'team';
  const effScore = score || Boolean(pr?.score);
  const index = loadIndex();
  if (!index) warnings.push('Chưa có references/rules-index.json: bỏ qua kiểm rule_id theo index');
  const ctx = { index, prjIds: projectRuleIds(repoRoot), baselineDoc: readProfile(repoRoot).baselineDoc };

  // 1. findings của từng agent
  const files = existsSync(runDir) ? readdirSync(runDir).filter((f) => /^findings-.*\.json$/.test(f)) : [];
  if (files.length === 0) errors.push(`${runDir}: không có file findings-*.json nào`);
  for (const f of files) {
    const json = readJson(join(runDir, f), errors);
    const list = findingsOf(json);
    if (json && !list) errors.push(`${f}: phải là mảng hoặc { findings: [] }`);
    (list || []).forEach((x, i) => errors.push(...validateFinding(x, `${f}[${i}]`, ctx)));
  }

  // final-findings
  const finalFile = join(runDir, 'final-findings.json');
  let finals = [];
  if (!existsSync(finalFile)) errors.push('thiếu final-findings.json (rv-verifier chưa chốt)');
  else {
    finals = findingsOf(readJson(finalFile, errors)) || [];
    finals.forEach((x, i) => errors.push(...validateFinding(x, `final-findings[${i}]`, ctx, { final: true })));
    const codes = finals.map((f) => f.code).filter(Boolean);
    const dup = codes.filter((c, i) => codes.indexOf(c) !== i);
    if (dup.length) errors.push(`final-findings có code trùng: ${[...new Set(dup)].join(', ')}`);
    const src = checkSourceRefs(finals);
    errors.push(...src.errors);
    warnings.push(...src.warnings);
  }

  // 2. report
  if (!report || !existsSync(report)) errors.push(`không thấy report: ${report}`);
  let reportMd = '';
  if (report && existsSync(report)) {
    reportMd = readFileSync(report, 'utf8');
    errors.push(...validateReport(reportMd, { kind, mode: effMode, score: effScore }));
  }

  // 3. inline + 4. nhất quán mã
  if (kind === 'pr') {
    if (!inline || !existsSync(inline)) errors.push(`không thấy inline-comments: ${inline}`);
    else {
      const md = readFileSync(inline, 'utf8');
      const parsed = parseInlineComments(md);
      if (parsed.unparsed.length) {
        errors.push(`inline-comments có ${parsed.unparsed.length} comment lệch mẫu tiêu đề: ${parsed.unparsed.map((u) => `${u.id} "${u.header}"`).join('; ')}`);
      }
      if (!parsed.sha) errors.push('inline-comments thiếu dòng "Số dòng tính tại commit `<sha>`"');
      else if (pr?.head_sha && !pr.head_sha.startsWith(parsed.sha)) errors.push(`inline-comments tính dòng tại ${parsed.sha} nhưng head là ${pr.head_sha.slice(0, 7)}`);
      const diffFile = join(runDir, 'diff.patch');
      if (existsSync(diffFile)) {
        const diff = parseDiffRightLines(readFileSync(diffFile, 'utf8'));
        for (const c of parsed.comments) {
          const lines = diff.get(c.path);
          const a = lines?.get(c.start);
          const b = lines?.get(c.end);
          if (!lines) errors.push(`${c.id}: file ${c.path} không có trong diff, chuyển vào Comment chung`);
          else if (a === undefined || b === undefined || a !== b) errors.push(`${c.id}: dòng ${c.start}–${c.end} của ${c.path} không nằm trong một hunk của diff`);
        }
      } else warnings.push('không có diff.patch: bỏ qua kiểm dòng inline');

      const inlineText = md;
      for (const f of finals.filter((x) => CODE_PREFIX[x.severity] && x.code)) {
        if (!inlineText.includes(f.code)) errors.push(`${f.code} có trong final-findings nhưng không có comment inline/chung nào trỏ tới`);
      }
      const reportCodes = codesInReport(reportMd);
      for (const f of finals.filter((x) => CODE_PREFIX[x.severity] && x.code)) {
        if (reportMd && !reportCodes.has(f.code)) errors.push(`${f.code} có trong final-findings nhưng report không có mục "### ${f.code}."`);
      }
      const finalCodes = new Set(finals.map((f) => f.code));
      for (const c of reportCodes) if (!finalCodes.has(c)) errors.push(`report có mục ${c} nhưng final-findings không có`);
    }
  }

  return { status: errors.length ? 'FAILED' : 'PASSED', errors, warnings };
}

function parseArgs(argv) {
  const o = { runDir: null, report: null, inline: null, kind: 'pr', mode: null, score: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--report') o.report = argv[++i];
    else if (a === '--inline') o.inline = argv[++i];
    else if (a === '--kind') o.kind = argv[++i];
    else if (a === '--mode') o.mode = argv[++i];
    else if (a === '--score') o.score = true;
    else if (!o.runDir) o.runDir = a;
    else throw new Error(`Tham số không hợp lệ: ${a}`);
  }
  if (!o.runDir) throw new Error('Cách dùng: validate-output.mjs <RUN_DIR> --report <file> [--inline <file>] [--kind pr|recheck] [--mode team|intern] [--score]');
  if (!['pr', 'recheck'].includes(o.kind)) throw new Error('--kind phải là pr hoặc recheck');
  o.runDir = resolve(o.runDir);
  return o;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result = validateRun(parseArgs(process.argv.slice(2)));
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.status === 'PASSED' ? 0 : 1);
  } catch (err) {
    console.error(`validate-output: ${err.message}`);
    process.exit(2);
  }
}
