/**
 * 뜰랩 비즈 — 데이터 분석 감각 퀴즈 (테스트 5문제) 응답 저장 API (Cloudflare Worker, 무료 플랜)
 *
 * POST   /quiz/responses                  → 문제 1개 제출 저장 (익명: 세션 UUID·선택지·한 줄 이유·점수·시각)
 * GET    /quiz/responses?limit=200        → 관리자: 저장된 응답 목록 (최신순) [X-Admin-Key]
 * DELETE /quiz/responses?id=<key>         → 관리자: 응답 1건 삭제 [X-Admin-Key]
 * DELETE /quiz/responses?test=1           → 관리자: [자동검증] 기록 모두 삭제 [X-Admin-Key]
 * GET    /health                          → 상태 확인
 * OPTIONS *                               → CORS preflight
 *
 * 바인딩: QUIZ (KV namespace, ddlelab-quiz) · 비밀값: ADMIN_KEY
 * 저장 키: r:<역순 타임스탬프>:<uuid> — KV list의 사전순이 곧 최신순.
 * 수집 항목은 선택지·한 줄 이유·점수·시각·문제 ID·세션 UUID와 선택지 내부 유형 태그뿐이며
 * 이름·이메일·전화번호는 받지 않는다. IP는 레이트리밋 해시로만 잠시 쓰고 저장하지 않는다.
 */

const ALLOWED_ORIGINS = [
  'https://ddlelab.com',
  'https://www.ddlelab.com',
  'https://levistyle.github.io',
];
const LOCAL_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

const PROBLEM_ORDER = [
  'seoul-hospital-noshow',
  'wells-fargo-cross-sell',
  'elevenst-profit-mix',
  'spotify-discover-weekly',
  'kakao-pangyo-dc-fire',
];
// 질문별 선택지 수 (A부터 이 개수만큼 허용)
const PROBLEM_SHAPES = {
  'seoul-hospital-noshow': { data: 5, analysis: 5, decision: 6 },
  'wells-fargo-cross-sell': { data: 5, analysis: 5, decision: 6 },
  'elevenst-profit-mix': { data: 5, analysis: 5, decision: 6 },
  'spotify-discover-weekly': { data: 5, analysis: 5, decision: 6 },
  'kakao-pangyo-dc-fire': { data: 5, analysis: 5, decision: 6 },
};
const QUESTION_ORDER = ['data', 'analysis', 'decision'];
const SESSION_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY = 8192;
const MAX_REASON = 200;
const MAX_TYPE = 40;
const MAX_SCORE_PER_Q = 6;
const MAX_SCORE_PER_PROBLEM = 18;
const RATE_LIMIT_PER_MINUTE = 30;
const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowed =
    ALLOWED_ORIGINS.includes(origin) || LOCAL_ORIGIN_RE.test(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function originAllowed(origin) {
  if (!origin) return true; // Origin 없는 요청(curl 등)은 허용. 관리자 API는 키로 막는다.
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

function normalizeText(value, { max = 500, keepNewlines = false } = {}) {
  let text = String(value == null ? '' : value).normalize('NFC');
  text = text.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, '');
  if (keepNewlines) {
    text = text.replace(/\r\n?/g, '\n');
    text = text.replace(/[^\P{C}\n]/gu, '');
    text = text.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n');
  } else {
    text = text.replace(/\s+/g, ' ');
    text = text.replace(/[^\P{C}]/gu, '');
  }
  text = text.trim();
  return [...text].slice(0, max).join('');
}

async function sha256Hex(value) {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function invertedStamp(ms) {
  return String(9999999999999 - ms).padStart(13, '0');
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let diff = 0;
  for (let i = 0; i < ea.length; i += 1) diff |= ea[i] ^ eb[i];
  return diff === 0;
}

function isAdmin(request, env) {
  const key = request.headers.get('X-Admin-Key') || '';
  return Boolean(env.ADMIN_KEY) && safeEqual(key, env.ADMIN_KEY);
}

function recordFromKey(value) {
  if (!value || typeof value !== 'object' || typeof value.session_id !== 'string') return null;
  return value;
}

async function listResponses(env, { limit, cursor, problemId }) {
  const listed = await env.QUIZ.list({ prefix: 'r:', limit, cursor: cursor || undefined });
  const rows = await Promise.all(
    listed.keys.map(async (key) => {
      const value = await env.QUIZ.get(key.name, 'json');
      const record = recordFromKey(value);
      if (!record) return null;
      return { key: key.name, ...record };
    }),
  );
  let responses = rows.filter(Boolean);
  if (problemId) responses = responses.filter((r) => r.problem_id === problemId);
  return {
    responses,
    cursor: listed.list_complete ? null : listed.cursor || null,
    list_complete: Boolean(listed.list_complete),
  };
}

async function handlePost(request, env) {
  const origin = request.headers.get('Origin');
  if (origin && !originAllowed(origin)) {
    return fail('origin', '허용되지 않은 요청입니다.', 403, request);
  }

  let payload;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return fail('too_large', '요청이 너무 큽니다.', 413, request);
    payload = JSON.parse(text);
  } catch {
    return fail('bad_json', '요청 형식을 읽을 수 없습니다.', 400, request);
  }
  if (!payload || typeof payload !== 'object') {
    return fail('bad_json', '요청 형식을 읽을 수 없습니다.', 400, request);
  }

  // 허니팟: 봇이 채우는 숨김 필드. 값이 있으면 저장하지 않고 성공한 것처럼 응답한다.
  if (payload.website != null && String(payload.website).trim() !== '') {
    return json({ ok: true, skipped: true }, 201, request);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = (await sha256Hex(ip + '|ddlelab-quiz')).slice(0, 24);
  const minute = Math.floor(Date.now() / 60000);
  const rateKey = `rl:${ipHash}:${minute}`;
  const count = Number((await env.QUIZ.get(rateKey)) || 0);
  if (count >= RATE_LIMIT_PER_MINUTE) {
    return fail('too_many', '요청이 너무 잦습니다. 잠시 뒤 다시 시도해 주세요.', 429, request);
  }
  await env.QUIZ.put(rateKey, String(count + 1), { expirationTtl: 120 });

  const sessionId = String(payload.session_id || '').trim();
  if (!SESSION_RE.test(sessionId)) {
    return fail('session', '세션 값이 올바르지 않습니다.', 400, request);
  }

  const problemId = String(payload.problem_id || '').trim();
  const shape = PROBLEM_SHAPES[problemId];
  if (!shape) return fail('problem', '문제 값이 올바르지 않습니다.', 400, request);

  const rawAnswers = Array.isArray(payload.answers) ? payload.answers : null;
  if (!rawAnswers || rawAnswers.length !== 3) {
    return fail('answers', '답안 3개가 필요합니다.', 400, request);
  }

  const answers = [];
  for (let i = 0; i < QUESTION_ORDER.length; i += 1) {
    const qid = QUESTION_ORDER[i];
    const item = rawAnswers[i];
    if (!item || typeof item !== 'object' || item.q !== qid) {
      return fail('answers', '답안 형식이 올바르지 않습니다.', 400, request);
    }
    const choice = String(item.choice || '').trim().toUpperCase();
    const allowedLetters = shape[qid];
    if (!/^[A-F]$/.test(choice) || choice.charCodeAt(0) - 65 >= allowedLetters) {
      return fail('choice', '선택지 값이 올바르지 않습니다.', 400, request);
    }
    const score = Number(item.score);
    if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE_PER_Q) {
      return fail('score', '점수 값이 올바르지 않습니다.', 400, request);
    }
    const type = normalizeText(item.type, { max: MAX_TYPE });
    const reason = normalizeText(item.reason, { max: MAX_REASON });
    if (!reason) return fail('reason', '한 줄 이유를 입력해 주세요.', 400, request);
    answers.push({ q: qid, choice, type, score, reason });
  }

  const score = answers.reduce((sum, a) => sum + a.score, 0);
  if (score > MAX_SCORE_PER_PROBLEM) {
    return fail('score', '점수 합이 올바르지 않습니다.', 400, request);
  }

  const clientAt = typeof payload.client_at === 'string' ? payload.client_at.slice(0, 40) : null;
  const createdAt = new Date();
  const now = createdAt.getTime();
  const id = crypto.randomUUID();
  const isTest = payload.is_test === true || answers.some((a) => a.reason.includes('[자동검증]'));
  const record = {
    id,
    session_id: sessionId,
    problem_id: problemId,
    problem_index: PROBLEM_ORDER.indexOf(problemId) + 1,
    answers,
    score,
    max_score: MAX_SCORE_PER_PROBLEM,
    created_at: createdAt.toISOString(),
    client_at: clientAt,
    is_test: isTest,
  };
  const key = `r:${invertedStamp(now)}:${id}`;
  await env.QUIZ.put(key, JSON.stringify(record));

  return json({ ok: true, id, key, score, created_at: record.created_at }, 201, request);
}

async function handleList(request, env, url) {
  if (!isAdmin(request, env)) return fail('unauthorized', '관리자 키가 필요합니다.', 401, request);
  const rawLimit = Number(url.searchParams.get('limit'));
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.max(1, Math.floor(rawLimit)), MAX_LIMIT) : DEFAULT_LIMIT;
  const problemId = url.searchParams.get('problem_id') || '';
  if (problemId && !PROBLEM_SHAPES[problemId]) {
    return fail('problem', '문제 값이 올바르지 않습니다.', 400, request);
  }
  const cursor = url.searchParams.get('cursor') || '';
  const listed = await listResponses(env, { limit, cursor: cursor || null, problemId: problemId || null });
  return json({ ok: true, count: listed.responses.length, responses: listed.responses, cursor: listed.cursor, list_complete: listed.list_complete }, 200, request);
}

async function handleDelete(request, env, url) {
  if (!isAdmin(request, env)) return fail('unauthorized', '관리자 키가 필요합니다.', 401, request);
  const testMode = url.searchParams.get('test');
  if (testMode === '1') {
    let deleted = 0;
    let cursor = null;
    for (let page = 0; page < 10; page += 1) {
      const listed = await env.QUIZ.list({ prefix: 'r:', limit: 500, cursor: cursor || undefined });
      const values = await Promise.all(
        listed.keys.map(async (key) => ({ key: key.name, value: await env.QUIZ.get(key.name, 'json') })),
      );
      const targets = values.filter(({ value }) => value && value.is_test === true);
      await Promise.all(targets.map(({ key }) => env.QUIZ.delete(key)));
      deleted += targets.length;
      if (listed.list_complete || !listed.cursor) break;
      cursor = listed.cursor;
    }
    return json({ ok: true, deleted }, 200, request);
  }
  const id = (url.searchParams.get('id') || '').trim();
  if (!/^r:\d{13}:[0-9a-f-]{36}$/i.test(id)) {
    return fail('id', '삭제할 기록 값이 올바르지 않습니다.', 400, request);
  }
  await env.QUIZ.delete(id);
  return json({ ok: true, deleted: id }, 200, request);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    if (url.pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, service: 'ddlelab-quiz', time: new Date().toISOString() }, 200, request);
    }
    if (url.pathname === '/quiz/responses') {
      if (request.method === 'POST') return handlePost(request, env);
      if (request.method === 'GET') return handleList(request, env, url);
      if (request.method === 'DELETE') return handleDelete(request, env, url);
      return fail('method', '허용되지 않은 메서드입니다.', 405, request);
    }
    return fail('not_found', '없는 경로입니다.', 404, request);
  },
};
