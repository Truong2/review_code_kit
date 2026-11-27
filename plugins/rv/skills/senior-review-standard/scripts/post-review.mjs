#!/usr/bin/env node
// Đăng inline-comments.md lên PR GitHub (một review, event COMMENT) hoặc MR GitLab (mỗi comment một discussion + một note tổng).
//
//   node post-review.mjs <inline-comments.md> --target <link PR/MR | !iid | #số> [--repo <dir>] [--remote <tên>] [--post]
//   node post-review.mjs <inline-comments.md> --parse-only
//
// Mặc định là dry-run: fetch PR/MR (scripts/pr-source.mjs), đối chiếu dòng với diff local merge-base..head, in tóm tắt
// và ghi payload ra file tạm. Chỉ khi có --post mới gọi API (cần GITHUB_TOKEN/GH_TOKEN hoặc GITLAB_TOKEN).
// Comment có dòng nằm ngoài diff hoặc tiêu đề lệch mẫu được chuyển vào thân review. Không bao giờ approve/request changes.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const FILE_RE = /^## \d+\. `([^`]+)`\s*$/;
const GENERAL_RE = /^## \d+\. Comment chung/i;
const COMMENT_RE = /^### (C\d+) · dòng (\d+)(?:\s*[–-]\s*(\d+))? · (.+?)\s*$/;
const GENERAL_ITEM_RE = /^### (G\d+) · (.+?)\s*$/;
const SHA_RE = /Số dòng\*{0,2} tính tại commit `([0-9a-f]{7,40})`/i;

export function parseInlineComments(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const comments = [];
  const general = [];
  const unparsed = [];
  let file = null;
  let sectionTitle = '';
  let inGeneral = false;
  let current = null;
  let inComment = false; // bỏ qua khối <!-- ... -->

  const flush = () => {
    if (!current) return;
    current.body = current.body.join('\n').replace(/\n+-{3,}\s*$/, '').trim();
    // Bỏ phần mở đầu G0 nếu chỉ là một câu dẫn ngắn.
    const trivialPreamble = current.id === 'G0' && (!current.body || !current.body.includes('\n'));
    if (!trivialPreamble) ({ general, unparsed, inline: comments })[current.kind].push(current);
    current = null;
  };

  for (const line of lines) {
    if (inComment) {
      if (line.includes('-->')) inComment = false;
      continue;
    }
    if (line.trimStart().startsWith('<!--') && !line.includes('-->')) {
      inComment = true;
      continue;
    }
    let m;
    if (GENERAL_RE.test(line)) {
      flush();
      inGeneral = true;
      file = null;
      // Phần trước ### G đầu tiên (hoặc cả section nếu viết dạng **G1.**) vẫn được giữ.
      current = { kind: 'general', id: 'G0', title: 'Comment chung', body: [] };
      continue;
    }
    if ((m = FILE_RE.exec(line))) {
      flush();
      inGeneral = false;
      file = m[1];
      sectionTitle = line.slice(3).trim();
      continue;
    }
    if (/^## \d+\. /.test(line)) {
      // Section không theo mẫu một file (ví dụ "`dto/*` và `x.ts`"): comment bên trong thành unparsed.
      flush();
      inGeneral = false;
      file = null;
      sectionTitle = line.slice(3).trim();
      continue;
    }
    if (!inGeneral && file && (m = COMMENT_RE.exec(line))) {
      flush();
      const start = Number(m[2]);
      const end = m[3] ? Number(m[3]) : start;
      current = { kind: 'inline', id: m[1], path: file, start: Math.min(start, end), end: Math.max(start, end), label: m[4], body: [] };
      continue;
    }
    if (!inGeneral && /^### C\d+/.test(line)) {
      // Tiêu đề lệch mẫu (hoặc section nhiều file): không đoán vị trí, giữ nguyên để đưa vào thân review.
      flush();
      current = { kind: 'unparsed', id: /^### (C\d+)/.exec(line)[1], header: line.slice(4).trim(), section: sectionTitle, body: [] };
      continue;
    }
    if (inGeneral && (m = GENERAL_ITEM_RE.exec(line))) {
      flush();
      current = { kind: 'general', id: m[1], title: m[2], body: [] };
      continue;
    }
    if (/^#{1,2} /.test(line)) {
      flush();
      continue;
    }
    if (current) current.body.push(line);
  }
  flush();
  const sha = SHA_RE.exec(md)?.[1] ?? null;
  return { sha, comments, general, unparsed };
}
/**
 * Thông tin dòng phía mới của diff: Map<path, Map<newLine, { hunk, old }>>.
 * `old` là số dòng cũ với dòng context (không đổi), null với dòng thêm mới. GitLab cần `old_line` cho dòng context.
 */
export function parseDiffLineInfo(diff) {
  const files = new Map();
  let path = null;
  let right = 0;
  let left = 0;
  let hunk = -1;
  for (const line of diff.replace(/\r\n/g, '\n').split('\n')) {
    if (line.startsWith('diff --git ')) {
      path = null;
      continue;
    }
    if (line.startsWith('+++ ')) {
      const p = line.slice(4).trim();
      path = p === '/dev/null' ? null : p.replace(/^b\//, '');
      if (path && !files.has(path)) files.set(path, new Map());
      continue;
    }
    if (line.startsWith('--- ')) continue;
    const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (h) {
      left = Number(h[1]);
      right = Number(h[2]);
      hunk += 1;
      continue;
    }
    if (!path) continue;
    if (line.startsWith('+')) {
      files.get(path).set(right, { hunk, old: null });
      right += 1;
    } else if (line.startsWith(' ')) {
      files.get(path).set(right, { hunk, old: left });
      right += 1;
      left += 1;
    } else if (line.startsWith('-')) {
      left += 1;
    }
  }
  return files;
}

/** Map<path, Map<newLine, hunkIndex>>: dạng gọn dùng cho kiểm dòng comment được. */
export function parseDiffRightLines(diff) {
  const out = new Map();
  for (const [path, lines] of parseDiffLineInfo(diff)) out.set(path, new Map([...lines].map(([n, v]) => [n, v.hunk])));
  return out;
}

/** GitHub suggestion thay đúng dải dòng comment; GitLab cần `suggestion:-<số dòng phía trên>+0`. */
export function toGitlabSuggestion(body, start, end) {
  return body.replace(/```suggestion[^\n]*\n/g, `\`\`\`suggestion:-${Math.max(0, end - start)}+0\n`);
}

function header(c) {
  return `**${c.id} · ${c.label}**`;
}

export const SUMMARY_MARKER = '<!-- rv:summary -->';
const FP_RE = /<!-- rv:fp=([0-9a-f]{8,40}) -->/g;

/** Rule ID trong nhãn comment ("🔴 (🔴-1) · NEST-28" → "NEST-28"); không có thì lấy icon mức. */
export function ruleOf(label) {
  const ids = String(label || '').match(/\b[A-Z]{1,6}-\d+(?:\.\d+)?\b/g);
  return ids ? ids[ids.length - 1] : String(label || '').trim().split(/\s/)[0] || 'na';
}

/**
 * Vân tay của một comment: file + rule + nội dung dòng code được comment.
 * Không đổi khi dòng bị xê dịch do commit khác; đổi khi code tại đó đã được sửa (lúc đó comment mới là hợp lý).
 */
export function fingerprint(path, rule, lineText) {
  const norm = String(lineText ?? '').trim().replace(/\s+/g, ' ');
  return createHash('sha1').update(`${path}|${rule}|${norm}`).digest('hex').slice(0, 12);
}

export function fingerprintsIn(text) {
  return [...String(text || '').matchAll(FP_RE)].map((m) => m[1]);
}

const withFp = (body, fp) => `${body}\n\n<!-- rv:fp=${fp} -->`;

/**
 * Chia comment thành: inline được (dòng nằm trong 1 hunk) và phải chuyển vào phần tổng.
 * `lineText(path, line)` trả nội dung dòng ở head (để tính vân tay); không truyền thì dùng chuỗi rỗng.
 */
export function splitComments(parsed, lineInfo, lineText = () => '') {
  const inline = [];
  const moved = [];
  for (const c of parsed.comments) {
    const lines = lineInfo.get(c.path);
    const a = lines?.get(c.start);
    const b = lines?.get(c.end);
    const fp = fingerprint(c.path, ruleOf(c.label), lineText(c.path, c.end));
    if (lines && a && b && a.hunk === b.hunk) inline.push({ ...c, endInfo: b, fp });
    else moved.push(`#### \`${c.path}\` dòng ${c.start === c.end ? c.start : `${c.start}–${c.end}`} · ${header(c)}\n\n${c.body}`);
  }
  for (const u of parsed.unparsed) moved.push(`#### ${u.section} · **${u.header}**\n\n${u.body}`);
  return { inline, moved };
}

export function generalBody(parsed, moved) {
  const parts = parsed.general.map((g) => `### ${g.id} · ${g.title}\n\n${g.body}`);
  if (moved.length) parts.push(`### Comment cho dòng nằm ngoài diff\n\n${moved.join('\n\n')}`);
  parts.push('_Review tạo bởi plugin rv (pr-review-kit)._');
  return parts.join('\n\n---\n\n');
}

export function buildGithubReview(parsed, lineInfo, headSha, lineText) {
  const { inline, moved } = splitComments(parsed, lineInfo, lineText);
  const comments = inline.map((c) => {
    const entry = { path: c.path, line: c.end, side: 'RIGHT', body: withFp(`${header(c)}\n\n${c.body}`, c.fp), fp: c.fp };
    if (c.start !== c.end) Object.assign(entry, { start_line: c.start, start_side: 'RIGHT' });
    return entry;
  });
  return { headSha, comments, note: generalBody(parsed, moved), inline: comments.length, moved: moved.length };
}

export function buildGitlabDiscussions(parsed, lineInfo, diffRefs, lineText) {
  const { inline, moved } = splitComments(parsed, lineInfo, lineText);
  const discussions = inline.map((c) => {
    const position = {
      position_type: 'text',
      base_sha: diffRefs.base_sha,
      start_sha: diffRefs.start_sha,
      head_sha: diffRefs.head_sha,
      new_path: c.path,
      old_path: c.path,
      new_line: c.end,
    };
    if (c.endInfo.old !== null) position.old_line = c.endInfo.old;
    return { id: c.id, fp: c.fp, path: c.path, line: c.end, body: withFp(toGitlabSuggestion(`${header(c)}\n\n${c.body}`, c.start, c.end), c.fp), position };
  });
  return { headSha: diffRefs.head_sha, discussions, note: generalBody(parsed, moved), inline: discussions.length, moved: moved.length };
}

export function summaryBody(note, { headSha, fresh, skipped, failed = [], now = new Date() }) {
  const lines = [
    SUMMARY_MARKER,
    `## Review tự động (rv) · head \`${String(headSha).slice(0, 7)}\``,
    '',
    `Cập nhật: ${now.toISOString().replace('T', ' ').slice(0, 16)} UTC · comment mới: **${fresh}** · đã có từ lần trước: ${skipped}${failed.length ? ` · không gắn được vào dòng: ${failed.length}` : ''}`,
    '',
    '---',
    '',
    note,
  ];
  return lines.join('\n');
}

/** Đọc tất cả trang của một API danh sách (tối đa 20 trang × 100). */
async function listAll(request, path) {
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const sep = path.includes('?') ? '&' : '?';
    const items = (await request('GET', `${path}${sep}per_page=100&page=${page}`)) ?? [];
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

/** Trạng thái review rv đã có trên PR/MR: vân tay các comment, id comment tổng. */
export async function existingState(provider, request, { project, number }) {
  const fps = new Set();
  let summaryId = null;
  if (provider === 'gitlab') {
    const base = `/projects/${encodeURIComponent(project)}/merge_requests/${number}`;
    for (const d of await listAll(request, `${base}/discussions`)) {
      for (const n of d.notes ?? []) {
        fingerprintsIn(n.body).forEach((f) => fps.add(f));
        if (!summaryId && String(n.body || '').includes(SUMMARY_MARKER)) summaryId = n.id;
      }
    }
  } else {
    for (const c of await listAll(request, `/repos/${project}/pulls/${number}/comments`)) fingerprintsIn(c.body).forEach((f) => fps.add(f));
    for (const c of await listAll(request, `/repos/${project}/issues/${number}/comments`)) {
      if (!summaryId && String(c.body || '').includes(SUMMARY_MARKER)) summaryId = c.id;
    }
  }
  return { fps, summaryId };
}

/**
 * Đăng lên PR/MR, bỏ comment đã có (theo vân tay), cập nhật comment tổng tại chỗ.
 * `request(method, path, body)` gọi API của provider (thật hoặc giả trong test).
 */
export async function publish(provider, request, pr, built, { now } = {}) {
  const { fps, summaryId } = await existingState(provider, request, pr);
  const failed = [];
  let posted = 0;
  let skipped = 0;
  let note = built.note;

  if (provider === 'gitlab') {
    const base = `/projects/${encodeURIComponent(pr.project)}/merge_requests/${pr.number}`;
    for (const d of built.discussions) {
      if (fps.has(d.fp)) {
        skipped += 1;
        continue;
      }
      try {
        await request('POST', `${base}/discussions`, { body: d.body, position: d.position });
        posted += 1;
      } catch (err) {
        failed.push({ id: d.id, error: err.message.slice(0, 200) });
        note += `\n\n---\n\n#### \`${d.path}\` dòng ${d.line}\n\n${d.body}`;
      }
    }
    const body = summaryBody(note, { headSha: built.headSha, fresh: posted, skipped, failed, now });
    if (summaryId) await request('PUT', `${base}/notes/${summaryId}`, { body });
    else await request('POST', `${base}/notes`, { body });
  } else {
    const fresh = built.comments.filter((c) => !fps.has(c.fp));
    skipped = built.comments.length - fresh.length;
    if (fresh.length) {
      const comments = fresh.map(({ fp, ...c }) => c);
      await request('POST', `/repos/${pr.project}/pulls/${pr.number}/reviews`, {
        commit_id: built.headSha,
        event: 'COMMENT',
        body: `rv: ${fresh.length} comment mới tại \`${String(built.headSha).slice(0, 7)}\`. Tổng kết ở comment "Review tự động (rv)".`,
        comments,
      });
      posted = fresh.length;
    }
    const body = summaryBody(note, { headSha: built.headSha, fresh: posted, skipped, now });
    if (summaryId) await request('PATCH', `/repos/${pr.project}/issues/comments/${summaryId}`, { body });
    else await request('POST', `/repos/${pr.project}/issues/${pr.number}/comments`, { body });
  }
  return { posted, skipped, failed, summary: summaryId ? 'updated' : 'created' };
}

function gitText(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

/** Đọc nội dung dòng ở head để tính vân tay (cache theo file). */
function headLineReader(repo, ref) {
  const cache = new Map();
  return (path, line) => {
    if (!cache.has(path)) {
      let lines = [];
      try {
        lines = gitText(repo, ['show', `${ref}:${path}`]).split(/\r?\n/);
      } catch {
        /* file bị xoá/đổi tên */
      }
      cache.set(path, lines);
    }
    return cache.get(path)[line - 1] ?? '';
  };
}

function parseArgs(argv) {
  const opts = { file: null, target: null, repo: process.cwd(), remote: undefined, post: false, parseOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target' || a === '--pr') opts.target = argv[++i];
    else if (a === '--repo') opts.repo = argv[++i];
    else if (a === '--remote') opts.remote = argv[++i];
    else if (a === '--post') opts.post = true;
    else if (a === '--parse-only') opts.parseOnly = true;
    else if (!opts.file) opts.file = a;
    else throw new Error(`Tham số không hợp lệ: ${a}`);
  }
  if (!opts.file) throw new Error('Thiếu đường dẫn inline-comments.md');
  if (!opts.parseOnly && !opts.target) throw new Error('Thiếu --target <link PR/MR | !iid | #số>');
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const parsed = parseInlineComments(readFileSync(opts.file, 'utf8'));
  if (opts.parseOnly) {
    console.log(JSON.stringify({
      sha: parsed.sha,
      inline: parsed.comments.length,
      general: parsed.general.length,
      unparsed: parsed.unparsed.length,
      comments: parsed.comments.map(({ id, path, start, end, label }) => ({ id, path, start, end, label })),
      generalItems: parsed.general.map(({ id, title }) => ({ id, title })),
      unparsedItems: parsed.unparsed.map(({ id, section, header: h }) => ({ id, section, header: h })),
    }, null, 2));
    return;
  }

  const { fetchTarget, apiRequest } = await import('./pr-source.mjs');
  const repo = resolve(opts.repo);
  const pr = await fetchTarget(repo, opts.target, { remote: opts.remote });
  if (!pr.api_ok) throw new Error(`Không đăng được: ${pr.api_error}`);
  const lineInfo = parseDiffLineInfo(gitText(repo, ['diff', '--find-renames', pr.merge_base, pr.local_head_ref]));
  const lineText = headLineReader(repo, pr.local_head_ref);

  const warnings = [...pr.warnings];
  if (parsed.sha && !pr.head_sha.startsWith(parsed.sha)) {
    warnings.push(`File comment tính dòng tại ${parsed.sha} nhưng HEAD của PR/MR là ${pr.head_sha.slice(0, 7)}. Số dòng có thể lệch: chạy /rv:recheck trước khi post.`);
  }
  if (parsed.unparsed.length) {
    warnings.push(`${parsed.unparsed.length} comment có tiêu đề lệch mẫu (${parsed.unparsed.map((u) => u.id).join(', ')}): đưa vào phần tổng thay vì inline.`);
  }

  const built = pr.provider === 'github'
    ? buildGithubReview(parsed, lineInfo, pr.head_sha, lineText)
    : buildGitlabDiscussions(parsed, lineInfo, { base_sha: pr.base_sha, start_sha: pr.start_sha ?? pr.merge_base, head_sha: pr.head_sha }, lineText);
  const payloadFile = join(tmpdir(), `rv-review-${pr.provider}-${pr.number}-${Date.now()}.json`);
  writeFileSync(payloadFile, JSON.stringify(built, null, 2), 'utf8');

  const summary = {
    provider: pr.provider,
    url: pr.web_url,
    head: pr.head_sha.slice(0, 7),
    inline: built.inline,
    movedToSummary: built.moved,
    general: parsed.general.length,
    payloadFile,
    warnings,
    mode: opts.post ? 'post' : 'dry-run',
  };
  if (!opts.post) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }
  const ctx = { provider: pr.provider, api: pr.api };
  const result = await publish(pr.provider, (method, path, body) => apiRequest(ctx, method, path, body), pr, built);
  console.log(JSON.stringify({ ...summary, posted: true, ...result }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`post-review: ${err.message}`);
    process.exit(1);
  });
}
