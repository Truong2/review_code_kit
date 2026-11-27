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

/** Chia comment thành: inline được (dòng nằm trong 1 hunk) và phải chuyển vào thân review. */
export function splitComments(parsed, lineInfo) {
  const inline = [];
  const moved = [];
  for (const c of parsed.comments) {
    const lines = lineInfo.get(c.path);
    const a = lines?.get(c.start);
    const b = lines?.get(c.end);
    if (lines && a && b && a.hunk === b.hunk) inline.push({ ...c, endInfo: b });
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

export function buildGithubReview(parsed, lineInfo, headSha) {
  const { inline, moved } = splitComments(parsed, lineInfo);
  const comments = inline.map((c) => {
    const entry = { path: c.path, line: c.end, side: 'RIGHT', body: `${header(c)}\n\n${c.body}` };
    if (c.start !== c.end) Object.assign(entry, { start_line: c.start, start_side: 'RIGHT' });
    return entry;
  });
  return { payload: { commit_id: headSha, event: 'COMMENT', body: generalBody(parsed, moved), comments }, inline: comments.length, moved: moved.length };
}

export function buildGitlabDiscussions(parsed, lineInfo, diffRefs) {
  const { inline, moved } = splitComments(parsed, lineInfo);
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
    return { id: c.id, path: c.path, line: c.end, body: toGitlabSuggestion(`${header(c)}\n\n${c.body}`, c.start, c.end), position };
  });
  return { discussions, note: generalBody(parsed, moved), inline: discussions.length, moved: moved.length };
}

function gitText(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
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

  const { fetchTarget, apiRequest, apiPathFor } = await import('./pr-source.mjs');
  const repo = resolve(opts.repo);
  const pr = await fetchTarget(repo, opts.target, { remote: opts.remote });
  if (!pr.api_ok) throw new Error(`Không đăng được: ${pr.api_error}`);
  const lineInfo = parseDiffLineInfo(gitText(repo, ['diff', '--find-renames', pr.merge_base, pr.local_head_ref]));

  const warnings = [...pr.warnings];
  if (parsed.sha && !pr.head_sha.startsWith(parsed.sha)) {
    warnings.push(`File comment tính dòng tại ${parsed.sha} nhưng HEAD của PR/MR là ${pr.head_sha.slice(0, 7)}. Số dòng có thể lệch: chạy /rv:recheck trước khi post.`);
  }
  if (parsed.unparsed.length) {
    warnings.push(`${parsed.unparsed.length} comment có tiêu đề lệch mẫu (${parsed.unparsed.map((u) => u.id).join(', ')}): đưa vào thân review thay vì inline.`);
  }

  const built = pr.provider === 'github'
    ? buildGithubReview(parsed, lineInfo, pr.head_sha)
    : buildGitlabDiscussions(parsed, lineInfo, { base_sha: pr.base_sha, start_sha: pr.start_sha ?? pr.merge_base, head_sha: pr.head_sha });
  const payloadFile = join(tmpdir(), `rv-review-${pr.provider}-${pr.number}-${Date.now()}.json`);
  writeFileSync(payloadFile, JSON.stringify(built, null, 2), 'utf8');

  const summary = {
    provider: pr.provider,
    url: pr.web_url,
    head: pr.head_sha.slice(0, 7),
    inline: built.inline,
    movedToBody: built.moved,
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
  if (pr.provider === 'github') {
    const res = await apiRequest(ctx, 'POST', `${apiPathFor({ ...ctx, project: pr.project, number: pr.number })}/reviews`, built.payload);
    console.log(JSON.stringify({ ...summary, posted: true, reviewUrl: res?.html_url ?? null }, null, 2));
    return;
  }
  // GitLab: mỗi comment một discussion; discussion bị từ chối (dòng không hợp lệ theo GitLab) thì dồn vào note tổng.
  const base = apiPathFor({ ...ctx, project: pr.project, number: pr.number });
  const failed = [];
  let posted = 0;
  for (const d of built.discussions) {
    try {
      await apiRequest(ctx, 'POST', `${base}/discussions`, { body: d.body, position: d.position });
      posted += 1;
    } catch (err) {
      failed.push({ id: d.id, error: err.message.slice(0, 200) });
      built.note += `\n\n---\n\n#### \`${d.path}\` dòng ${d.line}\n\n${d.body}`;
    }
  }
  const note = await apiRequest(ctx, 'POST', `${base}/notes`, { body: built.note });
  console.log(JSON.stringify({ ...summary, posted: true, discussionsPosted: posted, discussionsFailed: failed, noteId: note?.id ?? null }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error(`post-review: ${err.message}`);
    process.exit(1);
  });
}
