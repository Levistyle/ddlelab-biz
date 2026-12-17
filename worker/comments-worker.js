/**
 * 뜰랩 비즈 — 콘텐츠 댓글 API (Cloudflare Worker, 무료 플랜)
 *
 * GET  /comments?page=<slug>[&limit=50]
 *   → { ok: true, page, count, comments: [{ id, nickname, content, createdAt }] }  (최신순)
 * POST /comments
 *   body { page, nickname, content, client, website }
 *     · client: 브라우저가 만든 임의 식별자(내 댓글인지 구분용, 화면에는 나가지 않음)
 *   → 201 { ok: true, comment } | 4xx { ok: false, error: "<code>", message }
 *     · 409 nickname_taken: 같은 글에 이미 쓰인 닉네임(다른 브라우저에서 등록)
 * OPTIONS /comments → CORS preflight
 *
 * 바인딩: COMMENTS (KV namespace)
 * 저장 키: c:<page>:<역순 타임스탬프>:<랜덤> — KV list의 사전순이 곧 최신순이 된다.
 * 보관: 댓글 1건당 KV write 3회(댓글 1 + IP 레이트리밋 2). 무료 티어(1,000 writes/일)에서 하루 300건 이상 여유.
 * 출력 원칙: 저장하는 값은 정규화한 순수 텍스트이고, 화면에서는 textContent로만 그린다(HTML 해석 없음 = 스크립트 삽입 불가).
 */

const ALLOWED_ORIGINS = [
  'https://ddlelab.com',
  'https://www.ddlelab.com',
  // 이전 운영 주소(2026-12 이전 공개 주소). 저장소 Pages 미리보기에서도 위젯이 동작하도록 함께 허용한다.
  'https://levistyle.github.io',
];
const LOCAL_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

const PAGE_RE = /^[a-z0-9][a-z0-9/_-]{0,79}$/;
const MAX_NICKNAME = 20;
const MAX_CONTENT = 500;
const DUPLICATE_MESSAGE = '이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해 주세요.';
const CLIENT_RE = /^[a-z0-9]{8,64}$/i; // 화면이 만든 브라우저 식별자
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MIN_GAP_SECONDS = 15; // 같은 IP 연속 등록 간격
const BURST_PER_MINUTE = 3; // 같은 IP 1분 허용 건수
const MAX_LINKS = 2; // 광고성 도배 완화

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowed =
    ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN_RE.test(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function originAllowed(origin) {
  if (!origin) return false; // Origin 헤더가 없는 요청(curl 등)은 아래에서 따로 판단한다.
  return ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN_RE.test(origin);
}

function json(body, status, request, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(request),
      ...extra,
    },
  });
}

function fail(code, message, status, request) {
  return json({ ok: false, error: code, message }, status, request);
}

/** 제어문자·제로폭 문자 정리, 공백/줄바꿈 압축. 저장·표시 모두 이 정규화 값만 쓴다. */
function normalizeText(value, { keepNewlines }) {
  let text = String(value == null ? '' : value).normalize('NFC');
  // 제로폭·방향 제어 문자 제거
  text = text.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, '');
  if (keepNewlines) {
    text = text.replace(/\r\n?/g, '\n');
    // 줄바꿈 외 제어문자 제거
    text = text.replace(/[^\P{C}\n]/gu, '');
    text = text.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n');
  } else {
    text = text.replace(/\s+/g, ' ');
    text = text.replace(/[^\P{C}]/gu, '');
  }
  return text.trim();
}

function countLinks(text) {
  const matches = text.match(/https?:\/\/|www\./gi);
  return matches ? matches.length : 0;
}

async function hashIp(ip) {
  const data = new TextEncoder().encode(ip + '|ddlelab-comments');
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function invertedStamp(ms) {
  return String(9999999999999 - ms).padStart(13, '0');
}

async function listRecords(env, page, limit) {
  const listed = await env.COMMENTS.list({ prefix: `c:${page}:`, limit });
  const rows = await Promise.all(
    listed.keys.map(async (key) => {
      const value = await env.COMMENTS.get(key.name, 'json');
      if (!value || typeof value.content !== 'string') return null;
      return { key: key.name, value };
    }),
  );
  return rows.filter(Boolean);
}

async function listComments(env, page, limit) {
  const rows = await listRecords(env, page, limit);
  return rows.map(({ key, value }) => ({
    id: key.slice(key.lastIndexOf(':') + 1),
    nickname: value.nickname,
    content: value.content,
    createdAt: new Date(value.ts).toISOString(),
  }));
}

async function handleGet(request, env, url) {
  const page = (url.searchParams.get('page') || '').trim();
  if (!PAGE_RE.test(page)) return fail('page', 'page 값이 올바르지 않습니다.', 400, request);

  const rawLimit = Number(url.searchParams.get('limit'));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.max(1, Math.floor(rawLimit)), MAX_LIMIT) : DEFAULT_LIMIT;

  const comments = await listComments(env, page, limit);
  return json({ ok: true, page, count: comments.length, comments }, 200, request);
}

async function handlePost(request, env) {
  // 브라우저가 보내는 Origin은 허용 목록만 받는다(다른 사이트에서의 대량 등록 차단).
  const origin = request.headers.get('Origin');
  if (origin && !originAllowed(origin)) {
    return fail('origin', '허용되지 않은 요청입니다.', 403, request);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = await hashIp(ip);

  // 1) 연속 등록 간격 (키 TTL은 KV 최소값 60초, 판정은 15초)
  const gapKey = `g:${ipHash}`;
  const last = Number((await env.COMMENTS.get(gapKey)) || 0);
  if (last && Date.now() - last < MIN_GAP_SECONDS * 1000) {
    return fail('too_fast', '연속으로 등록할 수 없습니다. 잠시 뒤 다시 시도해 주세요.', 429, request);
  }

  // 2) 분당 건수
  const minute = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString().slice(0, 16);
  const burstKey = `n:${ipHash}:${minute}`;
  const burst = Number((await env.COMMENTS.get(burstKey)) || 0);
  if (burst >= BURST_PER_MINUTE) {
    return fail('too_many', '댓글이 너무 빨리 올라가고 있습니다. 1분 뒤에 다시 시도해 주세요.', 429, request);
  }

  let payload;
  try {
    const text = await request.text();
    if (text.length > 4096) return fail('too_large', '요청이 너무 큽니다.', 413, request);
    payload = JSON.parse(text);
  } catch {
    return fail('bad_json', '요청 형식을 읽을 수 없습니다.', 400, request);
  }
  if (!payload || typeof payload !== 'object') return fail('bad_json', '요청 형식을 읽을 수 없습니다.', 400, request);

  // 허니팟: 봇이 채우는 숨김 필드. 값이 있으면 저장하지 않고 성공한 것처럼 응답한다.
  if (payload.website != null && String(payload.website).trim() !== '') {
    return json({ ok: true, skipped: true }, 201, request);
  }

  const page = String(payload.page || '').trim();
  if (!PAGE_RE.test(page) || page.includes('//') || page.includes('..')) {
    return fail('page', 'page 값이 올바르지 않습니다.', 400, request);
  }

  const nickname = normalizeText(payload.nickname, { keepNewlines: false });
  if (!nickname) return fail('nickname_required', '닉네임을 입력해 주세요.', 400, request);
  if ([...nickname].length > MAX_NICKNAME) {
    return fail('nickname_long', `닉네임은 ${MAX_NICKNAME}자까지 가능합니다.`, 400, request);
  }

  // 같은 글에서 이미 쓰인 닉네임인지 (대소문자·공백 무시). 같은 브라우저가 쓴 댓글이면 통과한다.
  const client = CLIENT_RE.test(String(payload.client || '').trim())
    ? String(payload.client).trim().toLowerCase()
    : '';
  const nickKey = nickname.toLowerCase();
  const recent = await listRecords(env, page, MAX_LIMIT);
  const clash = recent.some((row) => {
    const other = normalizeText(row.value.nickname, { keepNewlines: false }).toLowerCase();
    if (other !== nickKey) return false;
    const otherClient = typeof row.value.client === 'string' ? row.value.client : '';
    // client가 없는 예전 댓글은 서버가 주인을 알 수 없으니 화면 판정에 맡긴다.
    return otherClient !== '' && otherClient !== client;
  });
  if (clash) return fail('nickname_taken', DUPLICATE_MESSAGE, 409, request);

  const content = normalizeText(payload.content, { keepNewlines: true });
  if (!content) return fail('content_required', '댓글 내용을 입력해 주세요.', 400, request);
  if ([...content].length > MAX_CONTENT) {
    return fail('content_long', `댓글은 ${MAX_CONTENT}자까지 가능합니다.`, 400, request);
  }
  if (countLinks(content) > MAX_LINKS) {
    return fail('too_many_links', '링크가 너무 많은 글은 등록할 수 없습니다.', 400, request);
  }

  const ts = Date.now();
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const key = `c:${page}:${invertedStamp(ts)}:${id}`;
  const record = { nickname, content, ts, page };
  if (client) record.client = client;

  await env.COMMENTS.put(key, JSON.stringify(record));

  // 레이트리밋 기록(짧게 유지 — TTL 최소 60초)
  await Promise.all([
    env.COMMENTS.put(gapKey, String(ts), { expirationTtl: 60 }),
    env.COMMENTS.put(burstKey, String(burst + 1), { expirationTtl: 120 }),
  ]);

  return json(
    {
      ok: true,
      comment: { id, nickname, content, createdAt: new Date(ts).toISOString() },
    },
    201,
    request,
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (url.pathname === '/' || url.pathname === '') {
      return json(
        {
          ok: true,
          service: 'ddlelab-comments',
          endpoints: ['GET /comments?page=<slug>', 'POST /comments'],
        },
        200,
        request,
      );
    }

    if (url.pathname !== '/comments') {
      return fail('not_found', '없는 경로입니다.', 404, request);
    }

    if (request.method === 'GET') {
      try {
        return await handleGet(request, env, url);
      } catch (err) {
        return fail('server', '댓글을 불러오지 못했습니다.', 500, request);
      }
    }

    if (request.method === 'POST') {
      try {
        return await handlePost(request, env);
      } catch (err) {
        return fail('server', '댓글을 저장하지 못했습니다.', 500, request);
      }
    }

    return fail('method', '지원하지 않는 메서드입니다.', 405, request);
  },
};
