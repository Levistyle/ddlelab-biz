/* 뜰랩 실무 사례 100 Quiz 프런트 스크립트
   - 데이터: data/quiz-index.js (window.DD_QUIZ_INDEX, 목록 메타) + data/quiz/batch-NN.json (10문제 단위 본문)
   - 채점: 질문당 10점 = 선택지 6점(문항별 부분 점수) + 한 줄 이유 4점(규칙 기반, 런타임 AI 없음)
           이유 4점 규칙: ① 선택-이유 연결 2점 ② 다른 설명·부작용·한계 1점 ③ 사례 조건 구체성 1점
   - 진행: 회원(로그인)은 Cloudflare Worker + KV(p:<uid>)에 계정 기준 저장, 하루 제한 없이 자유 풀이.
           비회원은 이 브라우저(localStorage)에 저장하고 2문제까지 풀 수 있다(3번째부터 가입 안내).
           로그인하면 비회원 기록을 계정으로 이전(최고점 기준 합치기)한다.
   - 응답 저장: POST https://ddlelab-quiz.pokoh.workers.dev/quiz/responses
   - 모든 사용자 노출 문구는 존댓말 해요체. 선택지의 type 값은 내부 태그이므로 화면에 그리지 않는다. */
(function () {
  "use strict";

  var INDEX = window.DD_QUIZ_INDEX;
  var BATCH_VERSION = "20261229a"; // 문제 데이터(batch JSON) 캐시 무효화용 버전
  var introEl = document.getElementById("screen-intro");
  var boardEl = document.getElementById("screen-board");
  var quizEl = document.getElementById("screen-quiz");
  var resultEl = document.getElementById("screen-result");
  var gateEl = document.getElementById("screen-gate");
  var progressCountEl = document.getElementById("qz-progress-count");
  var progressPctEl = document.getElementById("qz-progress-pct");
  var progressFillEl = document.getElementById("qz-progress-fill");
  var progressModeEl = document.getElementById("qz-progress-mode");

  if (!INDEX || !Array.isArray(INDEX.problems) || INDEX.problems.length !== 100) {
    if (introEl) introEl.textContent = "퀴즈 데이터를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.";
    return;
  }

  var API = String(INDEX.apiBase || "").replace(/\/$/, "");
  var PROBLEMS = INDEX.problems;
  var TOTAL = INDEX.total || PROBLEMS.length;
  var GUEST_LIMIT = INDEX.guestLimit || 2;
  var SCORING = INDEX.scoring || {};
  var PER_Q = SCORING.perQuestion || 10;
  var PER_PROBLEM = SCORING.perProblem || 30;
  var CHOICE_MAX = SCORING.choicePerQuestion || 6;
  var REASON_MAX = SCORING.reasonPerQuestion || 4;
  var RUBRIC = SCORING.reasonRubric || [
    { key: "link", label: "선택과 이유가 이어져요", points: 2 },
    { key: "limit", label: "다른 설명·부작용·한계를 짚었어요", points: 1 },
    { key: "case", label: "이 사례의 조건을 구체적으로 짚었어요", points: 1 }
  ];
  var REASON_HINTS = {
    link: "고른 선택지의 지표 이름이나 모범 이유에 나온 표현을 이유에 이어 적어 보세요.",
    limit: "다른 설명·부작용·한계를 짚는 말(예: 하지만, 한계, 비용, 편향, 검증 필요)을 한 마디 넣어 보세요.",
    case: "이 사례만의 조건(숫자·기간·지역·집단 등)을 구체적으로 짚어 보세요."
  };
  var INDUSTRIES = (INDEX.industries || []).slice();
  var Q_LABEL = { data: "질문 1 · 데이터", analysis: "질문 2 · 분석", decision: "질문 3 · 의사결정" };
  var Q_SHORT = { data: "데이터", analysis: "분석", decision: "의사결정" };
  var Q_IDS = ["data", "analysis", "decision"];
  var GUEST_KEY = "ddlelab-quiz100-guest-v1";
  var SUPABASE_URL = "https://oovqaagiuezixwkvjdxe.supabase.co";
  var SUPABASE_KEY = "sb_publishable_pVDklE3wpf-nvpQJ1ysYEQ_u24RxbnU";
  var NEXT_PATH = encodeURIComponent("/quiz.html");

  var state = {
    sessionId: newSessionId(),
    mode: "guest",
    user: null,
    authReady: false,
    completed: {},
    filter: "전체",
    screen: "intro",
    currentNo: null,
    currentProblem: null,
    draft: null,
    lastResult: null,
    loadError: "",
    saving: false,
    saveNote: ""
  };
  var batchCache = {};
  var sb = null;

  /* ---------- 작은 도우미 ---------- */
  /* GA4 이벤트 — 개인정보·답안 원문 없이 문제 ID·산업·회원 여부·점수만 보낸다. gtag가 없으면 조용히 넘어간다. */
  function track(name, params) {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", name, params || {});
  }

  function add(node) {
    for (var i = 1; i < arguments.length; i += 1) {
      var child = arguments[i];
      if (child == null || child === false) continue;
      if (Array.isArray(child)) {
        for (var j = 0; j < child.length; j += 1) add(node, child[j]);
      } else if (child instanceof Node) {
        node.appendChild(child);
      } else {
        node.appendChild(document.createTextNode(String(child)));
      }
    }
    return node;
  }

  function h(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value == null || value === false) return;
        if (key === "class") node.className = value;
        else if (key === "text") node.textContent = value;
        else if (key === "html") node.innerHTML = value; // 정적 아이콘 전용
        else if (key === "dataset") Object.assign(node.dataset, value);
        else if (key.indexOf("on") === 0 && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
        else node.setAttribute(key, value === true ? "" : String(value));
      });
    }
    for (var i = 2; i < arguments.length; i += 1) add(node, arguments[i]);
    return node;
  }

  function newSessionId() {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
      var bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      var hex = Array.prototype.map.call(bytes, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
    } catch (err) {
      return "00000000-0000-4000-8000-" + String(Date.now()).padStart(12, "0").slice(-12);
    }
  }

  function metaOf(no) {
    for (var i = 0; i < PROBLEMS.length; i += 1) if (PROBLEMS[i].no === Number(no)) return PROBLEMS[i];
    return null;
  }
  function pidOf(no) { var m = metaOf(no); return m ? m.id : ""; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function isCompleted(pid) { return Boolean(state.completed[pid]); }
  function completedCount() {
    var n = 0;
    PROBLEMS.forEach(function (p) { if (state.completed[p.id]) n += 1; });
    return n;
  }
  function guestCount() {
    var n = 0;
    PROBLEMS.forEach(function (p) { if (state.completed[p.id]) n += 1; });
    return n;
  }
  function canPlay(pid) {
    if (state.mode === "member") return true;
    if (state.completed[pid]) return true;
    return guestCount() < GUEST_LIMIT;
  }

  /* ---------- 진행 바 ---------- */
  function renderProgress() {
    var n = Math.min(completedCount(), TOTAL);
    var pct = Math.round((n / TOTAL) * 100);
    if (progressCountEl) progressCountEl.textContent = n + "/" + TOTAL;
    if (progressPctEl) progressPctEl.textContent = "(" + pct + "%)";
    if (progressFillEl) progressFillEl.style.width = pct + "%";
    if (progressModeEl) {
      progressModeEl.textContent = state.mode === "member"
        ? "회원 · 자유 풀이"
        : "비회원 · " + Math.min(n, GUEST_LIMIT) + "/" + GUEST_LIMIT + "문제";
    }
  }

  /* ---------- 게스트 저장(localStorage) ---------- */
  function loadGuest() {
    try {
      var raw = JSON.parse(localStorage.getItem(GUEST_KEY) || "null");
      return raw && typeof raw.completed === "object" && raw.completed ? raw.completed : {};
    } catch (err) { return {}; }
  }
  function saveGuest(completed) {
    try { localStorage.setItem(GUEST_KEY, JSON.stringify({ completed: completed || {}, updatedAt: new Date().toISOString() })); } catch (err) {}
  }
  function clearGuest() {
    try { localStorage.removeItem(GUEST_KEY); } catch (err) {}
  }

  /* ---------- 회원 인증(Supabase, 기존 뜰랩 회원 세션과 같은 저장소) ----------
     로그인 세션은 localStorage에 두어 새 탭·재방문에서도 유지한다. 예전 sessionStorage 세션이 있으면 한 번 옮겨 온다. */
  var authStorage = {
    getItem: function (k) {
      try {
        var v = localStorage.getItem(k);
        if (v != null) return v;
        var legacy = sessionStorage.getItem(k);
        if (legacy != null) { localStorage.setItem(k, legacy); sessionStorage.removeItem(k); return legacy; }
        return null;
      } catch (err) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
    },
    setItem: function (k, v) {
      try { localStorage.setItem(k, v); } catch (err) { try { sessionStorage.setItem(k, v); } catch (e) {} }
      try { sessionStorage.removeItem(k); } catch (e) {}
    },
    removeItem: function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
      try { sessionStorage.removeItem(k); } catch (e) {}
    }
  };
  function initAuth() {
    try {
      if (window.supabase && typeof window.supabase.createClient === "function") {
        sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
          auth: { flowType: "pkce", storage: authStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
        });
      }
    } catch (err) { sb = null; }
    if (!sb) { state.authReady = true; return; }
    sb.auth.getSession().then(function (res) {
      var session = res && res.data && res.data.session;
      if (session && session.user) return becomeMember(session);
    }).catch(function () {}).then(function () {
      state.authReady = true;
      renderProgress();
      if (state.screen === "intro" || state.screen === "board" || state.screen === "gate") render();
    });
    sb.auth.onAuthStateChange(function (event, session) {
      setTimeout(function () {
        if (session && session.user) becomeMember(session);
        else if (event === "SIGNED_OUT") becomeGuest();
      }, 0);
    });
  }

  function accessToken() {
    if (!sb) return Promise.resolve("");
    return sb.auth.getSession().then(function (res) {
      var session = res && res.data && res.data.session;
      return session && session.access_token ? session.access_token : "";
    }).catch(function () { return ""; });
  }

  function apiFetch(path, options) {
    return accessToken().then(function (token) {
      var opts = options || {};
      var headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
      if (token) headers.Authorization = "Bearer " + token;
      return fetch(API + path, {
        method: opts.method || "GET",
        headers: headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        cache: "no-store"
      }).then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          return { ok: res.ok, status: res.status, data: data || {} };
        });
      });
    });
  }

  function becomeMember(session) {
    var wasGuest = state.mode !== "member";
    var guestCompleted = wasGuest ? loadGuest() : {};
    state.mode = "member";
    state.user = { id: session.user.id };
    apiFetch("/quiz/progress").then(function (out) {
      if (!out.ok) {
        state.mode = "guest";
        state.user = null;
        state.completed = guestCompleted;
        renderProgress();
        return;
      }
      var serverCompleted = out.data.completed || {};
      var guestKeys = Object.keys(guestCompleted);
      if (guestKeys.length) {
        return apiFetch("/quiz/progress/merge", {
          method: "POST",
          body: { completed: guestCompleted, is_test: JSON.stringify(guestCompleted).indexOf("[자동검증]") >= 0 }
        }).then(function (merged) {
          if (merged.ok && merged.data.completed) {
            state.completed = merged.data.completed;
            clearGuest();
          } else {
            state.completed = serverCompleted;
          }
        });
      }
      state.completed = serverCompleted;
    }).catch(function () {
      state.mode = "guest";
      state.user = null;
      state.completed = guestCompleted;
    }).then(function () {
      renderProgress();
      if (state.screen === "intro" || state.screen === "board" || state.screen === "gate") render();
    });
  }

  function becomeGuest() {
    state.mode = "guest";
    state.user = null;
    state.completed = loadGuest();
    renderProgress();
    if (state.screen === "board" || state.screen === "gate") renderBoard();
  }

  /* ---------- 화면 전환 ---------- */
  function showScreen(name) {
    state.screen = name;
    [["intro", introEl], ["board", boardEl], ["quiz", quizEl], ["result", resultEl], ["gate", gateEl]].forEach(function (pair) {
      if (!pair[1]) return;
      pair[1].hidden = pair[0] !== name;
    });
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (err) { window.scrollTo(0, 0); }
  }
  function render() {
    renderProgress();
    if (state.screen === "intro") renderIntro();
    else if (state.screen === "board") renderBoard();
    else if (state.screen === "gate") renderGate();
  }

  /* ---------- 시작 화면 ---------- */
  function neutralTitle(title) {
    var t = String(title || "").trim();
    var idx = t.indexOf(",");
    if (idx > 0) return t.slice(idx + 1).trim();
    return t;
  }

  function pickPreviewNo() {
    for (var i = 0; i < PROBLEMS.length; i += 1) {
      if (!state.completed[PROBLEMS[i].id]) return PROBLEMS[i].no;
    }
    return PROBLEMS[0].no;
  }

  function fillPreview(card, problem) {
    card.textContent = "";
    var firstQ = (problem.questions || [])[0];
    var bg = (problem.background || [])[0] || "";
    add(card,
      h("div", { class: "qz-preview-head" },
        h("p", { class: "qz-preview-kicker", text: "바로 풀어볼 1문제 미리보기" }),
        h("span", { class: "qz-preview-no", text: "문제 " + pad2(problem.no) + " / " + TOTAL })
      ),
      h("div", { class: "qz-problem-tags" },
        h("span", { class: "qz-ind-chip", text: problem.industry }),
        h("span", { class: "qz-country-chip", text: problem.country })
      ),
      h("h2", { class: "qz-preview-title", text: neutralTitle(problem.title) }),
      bg ? h("p", { class: "qz-preview-bg", text: bg }) : null,
      firstQ ? h("div", { class: "qz-preview-q" },
        h("p", { class: "qz-qkicker", text: Q_LABEL[firstQ.id] || firstQ.id }),
        h("p", { class: "qz-preview-prompt", text: firstQ.prompt })
      ) : null,
      h("div", { class: "qz-preview-actions" },
        h("button", { type: "button", class: "btn btn-primary qz-btn-lg", id: "qz-preview-go", text: "이 문제 바로 풀기", onclick: function () { openProblem(problem.no); } }),
        h("span", { class: "qz-muted qz-small", text: "질문 3개 · 선택지 6점 + 한 줄 이유 4점" })
      )
    );
  }

  function renderIntro() {
    introEl.textContent = "";
    var count = completedCount();
    var heroLead = "실제 기업·기관 사례를 보고, 어떤 데이터를 골라 어떻게 판단할지 연습해 보세요.";
    introEl.appendChild(h("section", { class: "qz-hero" },
      h("p", { class: "qz-eyebrow", text: "DDLELAB · 100 QUIZ · 실무 사례" }),
      h("h1", { text: "실무 사례 100 Quiz" }),
      h("p", { class: "qz-hero-lead", text: heroLead }),
      h("p", { class: "qz-intro-meta", text: TOTAL + "개 사례 · 사례당 질문 3개" + (state.mode === "guest" ? " · 비회원 " + GUEST_LIMIT + "개 체험" : "") }),
      h("div", { class: "qz-hero-actions" },
        count < TOTAL ? h("button", { type: "button", class: "btn btn-primary qz-btn-lg", text: count === 0 ? "첫 문제 바로 풀기" : "이어서 풀기", onclick: openNext }) : null,
        h("button", { type: "button", class: "btn btn-outline qz-btn-lg", text: "문제 목록 보기", onclick: function () {
          showScreen("board");
          renderBoard();
          boardEl.querySelector("h2").focus();
        } }),
        state.mode === "member"
          ? h("span", { class: "qz-hero-login", text: "회원으로 로그인돼 있어요. 100문제를 하루 제한 없이 골라 풀 수 있어요." })
          : h("span", { class: "qz-hero-login" }, "이미 회원이신가요? ", h("a", { href: "/login.html?next=" + NEXT_PATH, text: "로그인" }), " · ", h("a", { href: "/register.html?next=" + NEXT_PATH, text: "회원가입" }))
      )
    ));

    // 바로 풀어볼 1문제 미리보기 카드 (안 푼 첫 문제, 다 풀었으면 대표 문제)
    var previewNo = pickPreviewNo();
    var previewCard = h("section", { class: "qz-panel qz-preview", id: "qz-preview" },
      h("p", { class: "qz-preview-kicker", text: "바로 풀어볼 1문제 미리보기" }),
      h("p", { class: "qz-loading qz-preview-loading", text: "미리보기 문제를 불러오는 중이에요…" })
    );
    introEl.appendChild(previewCard);
    loadProblem(previewNo).then(function (problem) {
      if (state.screen === "intro" && introEl.contains(previewCard)) fillPreview(previewCard, problem);
    }).catch(function () {
      if (state.screen !== "intro" || !introEl.contains(previewCard)) return;
      previewCard.textContent = "";
      add(previewCard,
        h("p", { class: "qz-preview-kicker", text: "바로 풀어볼 1문제 미리보기" }),
        h("p", { class: "qz-muted", text: "미리보기 문제를 불러오지 못했어요. 문제 목록에서 골라 풀어 보세요." })
      );
    });

    // 매일 2개 × 50일 페이스 제안 (짧게 한 줄 안내)
    introEl.appendChild(h("section", { class: "qz-panel qz-pace-panel", "aria-label": "매일 2개 학습 페이스 제안" },
      h("span", { class: "qz-pace-badge", text: "매일 2개 × 50일" }),
      h("p", { class: "qz-pace-text", text: "100개를 한 번에 다 풀 필요 없어요. 매일 2개씩 가볍게 풀면 50일 뒤에는 데이터로 판단하는 눈이 잡혀요. 하루 2개로 제한된 건 아니에요." })
    ));

    // 자세한 안내는 접어 둔다 (스크롤 길이 축소)
    introEl.appendChild(h("details", { class: "qz-more" },
      h("summary", null,
        h("span", { class: "qz-more-title", text: "이렇게 진행돼요" }),
        h("span", { class: "qz-more-sub", text: "문제 고르기 → 질문 3개 답하기 → 채점·해설 → 심화 해설 → 진행 이어 가기" })
      ),
      h("div", { class: "qz-more-body" },
        h("ol", { class: "qz-flow" },
          h("li", null, h("b", { text: "문제를 고르세요." }), " 문제 목록에서 산업 카테고리로 골라 보거나, 회원은 원하는 문제를 자유롭게 선택해 풀 수 있어요."),
          h("li", null, h("b", { text: "질문 3개에 답하세요." }), " 데이터 · 분석 · 의사결정 순서로 선택지 5~6개 중 하나를 고르고, 왜 그렇게 골랐는지 한 줄 이유를 적어요."),
          h("li", null, h("b", { text: "채점하고 해설을 보세요." }), " 선택지 부분 점수(최고 6점)와 한 줄 이유 점수(4점)를 합쳐 질문당 10점, 문제당 30점으로 채점해요."),
          h("li", null, h("b", { text: "심화 해설로 이어 가세요." }), " 실제로 어떻게 했는지, 다른 선택이 가능했던 조건, 심화 해설 4개 블록, 면접·회의 갈래를 함께 볼 수 있어요."),
          h("li", null, h("b", { text: "진행은 이어져요." }), " 회원은 로그인 계정에 100문제 진행이 저장돼요. 비회원은 2문제까지 풀 수 있고 3번째 문제부터 로그인·회원가입을 안내해요.")
        )
      )
    ));

    var rubricRows = RUBRIC.map(function (r) {
      return h("li", null, h("b", { text: r.label }), " ", h("span", { class: "qz-muted", text: r.points + "점" }));
    });
    introEl.appendChild(h("details", { class: "qz-more" },
      h("summary", null,
        h("span", { class: "qz-more-title", text: "한 줄 이유 4점은 이렇게 채점해요" }),
        h("span", { class: "qz-more-sub", text: "선택-이유 연결 2점 · 다른 설명·부작용·한계 1점 · 사례 조건 1점 · 런타임 AI 없이 규칙 기반" })
      ),
      h("div", { class: "qz-more-body" },
        h("p", { class: "qz-muted", text: "런타임 AI를 쓰지 않고 아래 세 가지 규칙으로 채점해요. 결과 화면에서 항목별로 맞았는지 보여 드려요." }),
        h("ul", { class: "qz-rubric-list" }, rubricRows),
        h("ul", { class: "qz-rubric-list" },
          h("li", null, h("b", { text: "선택지 6점" }), " ", h("span", { class: "qz-muted", text: "질문마다 가장 좋은 선택지 1개가 6점이고, 나머지 선택지는 0~5점 부분 점수예요." }))
        )
      )
    ));

    if (state.mode !== "member" && count >= GUEST_LIMIT) {
      introEl.appendChild(h("section", { class: "qz-panel qz-join-panel" },
        h("h2", { text: "비회원 2문제를 모두 풀었어요" }),
        h("p", { text: "회원가입하면 100문제를 하루 제한 없이 골라 풀고, 지금까지 푼 기록도 계정으로 이어서 볼 수 있어요." }),
        h("div", { class: "qz-hero-actions" },
          h("a", { class: "btn btn-primary", href: "/register.html?next=" + NEXT_PATH, text: "회원가입하고 계속 풀기" }),
          h("a", { class: "btn", href: "/login.html?next=" + NEXT_PATH, text: "로그인" })
        )
      ));
    }
  }

  /* ---------- 문제 목록(게시판) ---------- */
  function renderBoard() {
    boardEl.textContent = "";
    var count = completedCount();
    var shown = PROBLEMS.filter(function (p) { return state.filter === "전체" || p.industry === state.filter; });

    boardEl.appendChild(h("section", { class: "qz-board-head" },
      h("p", { class: "qz-eyebrow", text: "DDLELAB · 100 QUIZ" }),
      h("h2", { tabindex: "-1", text: "실무 사례 100 Quiz 문제 목록" }),
      h("p", { class: "qz-muted", text: "관심 있는 산업을 선택하거나 목록에서 바로 문제를 열어 보세요." }),
      state.mode === "member"
        ? h("p", { class: "qz-mode-note", text: "회원으로 로그인돼 있어요. 하루 제한 없이 모든 문제를 골라 풀 수 있고, 진행은 계정에 저장돼요." })
        : h("p", { class: "qz-mode-note" }, "비회원은 " + GUEST_LIMIT + "문제까지 풀 수 있어요. ", h("a", { href: "/login.html?next=" + NEXT_PATH, text: "로그인" }), " · ", h("a", { href: "/register.html?next=" + NEXT_PATH, text: "회원가입" }), "하면 100문제를 모두 풀 수 있어요.")
    ));

    var filter = h("select", { id: "qz-industry", onchange: function () {
      state.filter = filter.value;
      renderBoard();
      document.getElementById("qz-industry").focus();
    } });
    ["전체"].concat(INDUSTRIES).forEach(function (industry) {
      var total = industry === "전체" ? PROBLEMS.length : PROBLEMS.filter(function (problem) {
        return problem.industry === industry;
      }).length;
      filter.appendChild(h("option", { value: industry, text: industry + " (" + total + ")" }));
    });
    filter.value = state.filter;
    boardEl.appendChild(h("div", { class: "qz-industry-filter" },
      h("label", { for: "qz-industry", text: "산업별로 보기" }),
      filter
    ));

    boardEl.appendChild(h("p", { class: "qz-board-summary", text: "완료 " + count + "/" + TOTAL + " · 지금 보여 주는 문제 " + shown.length + "개" + (state.filter !== "전체" ? " (" + state.filter + ")" : "") }));

    var list = h("div", { class: "qz-board-list", role: "list" });
    var head = h("div", { class: "qz-board-row qz-board-header", "aria-hidden": "true" },
      h("span", { class: "qz-col-no", text: "번호" }),
      h("span", { class: "qz-col-title", text: "제목" }),
      h("span", { class: "qz-col-ind", text: "산업" }),
      h("span", { class: "qz-col-done", text: "완료 여부" }),
      h("span", { class: "qz-col-score", text: "점수" })
    );
    list.appendChild(head);

    shown.forEach(function (p) {
      var rec = state.completed[p.id];
      var locked = !canPlay(p.id);
      var row = h("button", {
        type: "button",
        class: "qz-board-row qz-board-item" + (rec ? " is-done" : "") + (locked ? " is-locked" : ""),
        role: "listitem",
        dataset: { no: String(p.no), pid: p.id },
        onclick: function () { openProblem(p.no); }
      },
        h("span", { class: "qz-col-no", text: pad2(p.no) }),
        h("span", { class: "qz-col-title" }, h("span", { class: "qz-item-title", text: p.title }), h("span", { class: "qz-item-country", text: p.country })),
        h("span", { class: "qz-col-ind" }, h("span", { class: "qz-ind-chip", text: p.industry })),
        h("span", { class: "qz-col-done" }, rec
          ? h("span", { class: "qz-done-chip is-done", text: "완료" })
          : h("span", { class: "qz-done-chip", text: locked ? "로그인 후" : "미시작" })),
        h("span", { class: "qz-col-score", text: rec ? rec.best + "/" + PER_PROBLEM : "-" })
      );
      list.appendChild(row);
    });
    boardEl.appendChild(list);
    boardEl.appendChild(h("p", { class: "qz-board-foot" }, h("button", { type: "button", class: "btn", text: "처음으로", onclick: function () { showScreen("intro"); renderIntro(); } }), " ", h("button", { type: "button", class: "btn btn-primary", text: "다음에 풀 문제 찾기", onclick: function () { openNext(); } })));
  }

  function openNext() {
    var next = null;
    for (var i = 0; i < PROBLEMS.length; i += 1) {
      if (!state.completed[PROBLEMS[i].id]) { next = PROBLEMS[i]; break; }
    }
    if (!next) { showScreen("board"); renderBoard(); return; }
    openProblem(next.no);
  }

  function loadProblem(no) {
    var meta = metaOf(no);
    if (!meta) return Promise.reject(new Error("no problem"));
    if (batchCache[meta.batch]) {
      var cached = batchCache[meta.batch].filter(function (p) { return p.no === meta.no; })[0];
      if (cached) return Promise.resolve(cached);
    }
    return fetch("data/quiz/batch-" + pad2(meta.batch) + ".json?v=" + BATCH_VERSION, { cache: "force-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("http " + res.status);
        return res.json();
      })
      .then(function (json) {
        batchCache[meta.batch] = json.problems || [];
        var found = batchCache[meta.batch].filter(function (p) { return p.no === meta.no; })[0];
        if (!found) throw new Error("missing problem");
        return found;
      });
  }

  function openProblem(no) {
    var meta = metaOf(no);
    if (!meta) return;
    if (!canPlay(meta.id)) { showScreen("gate"); renderGate(); return; }
    state.loadError = "";
    quizEl.textContent = "";
    quizEl.appendChild(h("p", { class: "qz-loading", text: "문제를 불러오는 중이에요…" }));
    showScreen("quiz");
    loadProblem(no).then(function (problem) {
      state.currentNo = no;
      state.currentProblem = problem;
      state.draft = { sel: {}, reason: {} };
      state.lastResult = null;
      track("quiz_start", { problem_id: problem.id, industry: problem.industry, is_member: state.mode === "member" });
      renderQuiz();
      quizEl.querySelector(".qz-problem-head h2")?.focus({ preventScroll: true });
    }).catch(function () {
      state.loadError = "문제를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.";
      renderQuiz();
    });
  }

  /* ---------- 문제 화면 ---------- */
  function renderQuiz() {
    quizEl.textContent = "";
    if (state.loadError) {
      quizEl.appendChild(h("section", { class: "qz-panel" },
        h("p", { text: state.loadError }),
        h("button", { type: "button", class: "btn btn-primary", text: "목록으로", onclick: function () { showScreen("board"); renderBoard(); } })
      ));
      return;
    }
    var p = state.currentProblem;
    if (!p) return;

    quizEl.appendChild(h("div", { class: "qz-quiz-top" },
      h("button", { type: "button", class: "qz-back", text: "← 문제 목록", onclick: function () { showScreen("board"); renderBoard(); } }),
      h("span", { class: "qz-quiz-meta", text: "문제 " + p.no + " / " + TOTAL })
    ));

    quizEl.appendChild(h("section", { class: "qz-problem-head" },
      h("div", { class: "qz-problem-tags" },
        h("span", { class: "qz-ind-chip", text: p.industry }),
        h("span", { class: "qz-country-chip", text: p.country })
      ),
      h("h2", { tabindex: "-1", text: p.title }),
      h("div", { class: "qz-background" }, (p.background || []).map(function (para) { return h("p", { text: para }); }))
    ));

    p.questions.forEach(function (q, qi) {
      var qid = q.id;
      var card = h("section", { class: "qz-qcard", dataset: { q: qid } },
        h("p", { class: "qz-qkicker", text: Q_LABEL[qid] || qid }),
        h("h3", { text: q.prompt })
      );
      var group = h("div", { class: "qz-options", role: "radiogroup", "aria-label": (Q_LABEL[qid] || qid) + " 선택지" });
      q.options.forEach(function (o) {
        var inputId = "q-" + qid + "-" + o.letter;
        var radio = h("input", { type: "radio", name: "qz-" + qid, id: inputId, value: o.letter });
        radio.addEventListener("change", function () {
          if (!state.draft) state.draft = { sel: {}, reason: {} };
          state.draft.sel[qid] = o.letter;
        });
        group.appendChild(h("label", { class: "qz-option", for: inputId },
          radio,
          h("span", { class: "qz-option-letter", text: o.letter }),
          h("span", { class: "qz-option-text", text: o.text })
        ));
      });
      card.appendChild(group);
      var ta = h("textarea", {
        class: "qz-reason-input",
        id: "reason-" + qid,
        name: "reason-" + qid,
        rows: 2,
        maxlength: 200,
        placeholder: "왜 그 선택지를 골랐는지 한 줄로 적어 주세요. (예: 이 지표가 ~를 바로 보여 주기 때문이에요)",
        "aria-label": (Q_SHORT[qid] || qid) + " 선택 이유"
      });
      ta.addEventListener("input", function () {
        if (!state.draft) state.draft = { sel: {}, reason: {} };
        state.draft.reason[qid] = ta.value;
      });
      card.appendChild(h("label", { class: "qz-reason-label", for: "reason-" + qid, text: "한 줄 이유 (4점 · 선택-이유 연결 2 · 다른 설명·부작용·한계 1 · 사례 조건 1)" }));
      card.appendChild(ta);
      quizEl.appendChild(card);
    });

    var msg = h("p", { class: "qz-form-msg", id: "qz-form-msg", role: "alert" });
    var submitBtn = h("button", { type: "button", class: "btn btn-primary qz-btn-lg", text: "채점하고 결과 보기", onclick: function () { submitProblem(submitBtn); } });
    quizEl.appendChild(h("div", { class: "qz-quiz-actions" }, submitBtn, msg));
    quizEl.appendChild(h("p", { class: "qz-muted qz-small", text: "질문마다 선택지 하나를 고르고 한 줄 이유를 적어 주세요. 모든 문구는 존댓말 해요체예요." }));
  }

  /* ---------- 한 줄 이유 4점 규칙 기반 채점 ---------- */
  // 다른 설명·부작용·한계 1점: 직접 쓴 표현 + 같은 뜻의 유사 표현·우회 표현까지 인정
  var LIMIT_RE = /(한계|부작용|위험|리스크|우려|비용|비싼|부담|피해|차질|하지만|그러나|그렇지만|그럼에도|그런데|반면|반대로|대신|오히려|다만|한편|어려|힘들|까다|편향|편중|치우|쏠릴|쏠린|쏠림|누락|빠져|빠진|빠진다|빠질|제외|오해|왜곡|단정|속단|과장|부풀|과소|과대|과잉|중복|틀릴|틀리|빗나|어긋|다를|다르|불확실|불명확|애매|모호|혼재|섞|제한|한정|국한|약점|맹점|사각지대|함정|착시|지연|늦|검증|재확인|대조|추가 확인|점검|주의|조심|신중|유의|경계|문제점|결함|대표성|일반화|비약|확대해석|인과|교란|우연|허수|숨은|숨겨|가리|가려|속을|속여|속임|속이|놓칠|놓쳐|미흡|불완전|편차|부족)/;
  var LIMIT_PHRASE_RE = /(알 수 없|보여 ?주지 못|보여 ?주질 못|설명하지 못|담지 못|구분하지 못|증명하지 못|말해 ?주지 않|알려 ?주지 않|드러나지 않|파악되지 않|확인할 수 없|단정하기 어|단정할 수 없|보장할 수 없|장담할 수 없|아닐 수도 있|만으로는 부족|만으론 부족|로는 부족|로는 알 수|로는 보이지 않|로는 드러나지 않|와는 다르|과는 다르|와 다를|과 다를|었다고 볼 수 없|었다고 단정)/;
  // 선택-이유 연결 2점: 같은 뜻의 다른 표현(동의어)도 연결로 인정
  var CONCEPT_GROUPS = [
    ["매출", "판매", "거래액", "결제액", "구입", "구매액"],
    ["주문", "물동량", "출고", "출하", "배송", "배달", "운송", "물류"],
    ["고객", "소비자", "이용자", "사용자", "유저", "방문자", "회원"],
    ["리뷰", "평점", "별점", "후기"],
    ["검색", "조회", "클릭", "유입", "트래픽", "노출", "방문"],
    ["재고", "입고", "보관", "창고", "물량"],
    ["시간대", "시간별", "시간", "시각", "몇 시", "하루 중"],
    ["요일", "주말", "평일", "주중"],
    ["지역", "권역", "동네", "시군구", "상권", "지역별", "권역별"],
    ["연령", "나이", "세대", "20대", "30대", "40대", "50대", "60대"],
    ["성별", "남성", "여성", "남자", "여자"],
    ["신규", "기존", "재방문", "재구매", "리텐션", "유지율", "충성"],
    ["전환", "전환율", "구매율", "객단가", "결제율"],
    ["비용", "요금", "가격", "원가", "수수료", "단가"],
    ["할인", "쿠폰", "프로모션", "이벤트", "혜택"],
    ["예측", "예상", "전망", "추정"],
    ["오차", "오류", "빗나감", "잔차", "정확도"],
    ["지연", "대기", "체류", "소요"],
    ["불량", "하자", "클레임", "품질"],
    ["만족", "불만", "감정", "설문"],
    ["광고", "마케팅", "캠페인", "홍보"],
    ["로그", "이력", "기록"],
    ["평균", "중위", "중앙값", "분포", "편차"],
    ["실험", "테스트", "a/b", "에이비"],
    ["상담", "문의", "호출", "신고"],
    ["매장", "점포", "지점", "백화점", "마트"],
    ["이탈", "해지", "취소", "반품", "환불"],
    ["재고", "유통기한", "신선", "폐기", "배출"]
  ];
  var GENERIC_WORDS = { "데이터": 1, "분석": 1, "결정": 1, "의사결정": 1, "사례": 1, "문제": 1, "정보": 1, "결과": 1, "해석": 1, "의미": 1, "중요": 1, "기준": 1, "관련": 1, "확인": 1, "활용": 1, "사용": 1, "이해": 1, "질문": 1, "선택": 1, "선택지": 1, "이유": 1 };
  var CASE_RE = /([0-9]|시간대|시간별|권역|지역|시군구|상권|서울|수도권|지방|전국|국내|해외|주말|평일|주중|명절|추석|설 |분기|월별|일별|요일|연령|20대|30대|40대|50대|60대|세대|남성|여성|신규|기존|재방문|재구매|상위|하위|중위|가격대|카테고리|품목|매장|점포|채널|모바일|계절|한 달|두 달|한 해|초기|장기|단기|연도|연간|월간|월초|연말|연초|개강|방학|성수기|비수기)/;
  var PARTICLES = /(에서는|에게는|으로는|에서|에게|으로|까지|부터|처럼|보다|은|는|이|가|을|를|에|의|도|로|와|과|만|랑|야)$/;
  var STOP = { "때문": 1, "경우": 1, "때문이에요": 1, "것이": 1, "하는": 1, "있는": 1, "있는지": 1, "같아요": 1, "있어요": 1, "없어요": 1, "합니다": 1, "해요": 1, "이에요": 1, "예요": 1 };

  function coreTokens(text) {
    var out = [];
    String(text || "").toLowerCase().replace(/[^0-9a-z가-힣\s]/g, " ").split(/\s+/).forEach(function (w) {
      if (!w) return;
      var core = w.replace(PARTICLES, "");
      if (core.length < 2) core = w;
      if (core.length < 2) return;
      if (STOP[core] || STOP[w]) return;
      out.push(core);
    });
    return out;
  }
  function tokensOverlap(aList, bList) {
    for (var i = 0; i < aList.length; i += 1) {
      for (var j = 0; j < bList.length; j += 1) {
        var a = aList[i], b = bList[j];
        if (a === b) return true;
        if (a.length >= 2 && b.length >= 2 && (a.indexOf(b) === 0 || b.indexOf(a) === 0) && Math.min(a.length, b.length) >= 2) return true;
      }
    }
    return false;
  }
  function normalizeKo(text) {
    return String(text || "").toLowerCase().replace(/률/g, "율").replace(/[^0-9a-z가-힣\s/]/g, " ");
  }
  function conceptOverlap(text, ref) {
    for (var g = 0; g < CONCEPT_GROUPS.length; g += 1) {
      var group = CONCEPT_GROUPS[g];
      var inText = false, inRef = false;
      for (var k = 0; k < group.length; k += 1) {
        if (text.indexOf(group[k]) >= 0) inText = true;
        if (ref.indexOf(group[k]) >= 0) inRef = true;
        if (inText && inRef) return true;
      }
    }
    return false;
  }
  function bigramsOf(tokens) {
    var set = {};
    for (var i = 0; i < tokens.length; i += 1) {
      var t = tokens[i];
      if (t.length < 2 || GENERIC_WORDS[t]) continue;
      for (var k = 0; k < t.length - 1; k += 1) set[t.slice(k, k + 2)] = 1;
    }
    return set;
  }
  function bigramOverlap(aTokens, bTokens) {
    var a = bigramsOf(aTokens), b = bigramsOf(bTokens), n = 0;
    for (var key in a) {
      if (b[key]) { n += 1; if (n >= 2) return true; }
    }
    return false;
  }

  function gradeReason(reason, option, modelReason, problem) {
    var text = String(reason || "").trim();
    var normText = normalizeKo(text);
    var reasonTokens = coreTokens(text);
    var refTokens = coreTokens(option.text).concat(coreTokens(option.note)).concat(coreTokens(modelReason));
    var refText = normalizeKo([option.text, option.note, modelReason].join(" "));
    var linkPass = text.length >= 2 && (tokensOverlap(reasonTokens, refTokens) || conceptOverlap(normText, refText) || bigramOverlap(reasonTokens, refTokens));
    var limitPass = LIMIT_RE.test(text) || LIMIT_PHRASE_RE.test(text);
    var titleTokens = coreTokens(String(problem.title || "").replace(/,/g, " "));
    var casePass = CASE_RE.test(text) || text.length >= 25 || tokensOverlap(reasonTokens, titleTokens);
    var rubric = {
      link: !!linkPass,
      limit: !!limitPass,
      case: !!casePass
    };
    var total = (linkPass ? 2 : 0) + (limitPass ? 1 : 0) + (casePass ? 1 : 0);
    return { rubric: rubric, total: total };
  }

  /* ---------- 제출·채점 ---------- */
  function submitProblem(button) {
    if (state.saving) return;
    var p = state.currentProblem;
    if (!p) return;
    var msg = document.getElementById("qz-form-msg");
    for (var i = 0; i < Q_IDS.length; i += 1) {
      var qid = Q_IDS[i];
      if (!state.draft.sel[qid]) { if (msg) msg.textContent = (Q_SHORT[qid] || qid) + " 질문의 선택지를 골라 주세요."; return; }
      if (!String(state.draft.reason[qid] || "").trim()) { if (msg) msg.textContent = (Q_SHORT[qid] || qid) + " 질문의 한 줄 이유를 적어 주세요."; return; }
    }
    if (msg) msg.textContent = "";
    state.saving = true;
    if (button) { button.disabled = true; button.textContent = "채점·저장 중…"; }

    var answers = [];
    p.questions.forEach(function (q, qi) {
      var qid = q.id;
      var letter = state.draft.sel[qid];
      var option = q.options.filter(function (o) { return o.letter === letter; })[0];
      var reason = String(state.draft.reason[qid] || "").trim();
      var graded = gradeReason(reason, option, q.modelReason, p);
      answers.push({
        q: qid, choice: letter, option: option, reason: reason,
        choiceScore: option.score, reasonGrade: graded, score: option.score + graded.total
      });
    });
    var score = answers.reduce(function (s, a) { return s + a.score; }, 0);
    track("quiz_submit", { problem_id: p.id, industry: p.industry, is_member: state.mode === "member", score: score });

    var payload = {
      session_id: state.sessionId,
      problem_id: p.id,
      answers: answers.map(function (a) { return { q: a.q, choice: a.choice, reason: a.reason, reason_score: a.reasonGrade.total }; }),
      client_at: new Date().toISOString(),
      is_test: false,
      website: ""
    };

    // 로컬(비회원) 기록은 바로 반영
    var memberMode = state.mode === "member";
    function finish(savedLocally, note) {
      state.saving = false;
      if (button) { button.disabled = false; button.textContent = "채점하고 결과 보기"; }
      state.lastResult = { problem: p, answers: answers, score: score, saved: savedLocally, note: note || "" };
      showScreen("result");
      renderResult();
    }

    if (memberMode) {
      apiFetch("/quiz/responses", { method: "POST", body: payload }).then(function (out) {
        if (out.ok && out.data && out.data.completed) {
          state.completed = out.data.completed;
          renderProgress();
          finish(true, "");
        } else if (out.ok) {
          finish(true, "");
        } else if (out.status === 401) {
          becomeGuest();
          recordGuestCompletion(p.id, score);
          finish(true, "로그인이 만료돼 비회원 기록으로 저장했어요. 다시 로그인하면 회원 기록으로 이어집니다.");
        } else {
          finish(false, "응답을 서버에 저장하지 못했어요. 결과는 그대로 볼 수 있어요.");
        }
      }).catch(function () {
        finish(false, "네트워크 문제로 응답을 저장하지 못했어요. 결과는 그대로 볼 수 있어요.");
      });
    } else {
      recordGuestCompletion(p.id, score);
      apiFetch("/quiz/responses", { method: "POST", body: payload }).catch(function () {});
      finish(true, "");
    }
  }

  function recordGuestCompletion(pid, score) {
    var completed = loadGuest();
    var prev = completed[pid] || { best: 0, last: 0, attempts: 0 };
    completed[pid] = {
      best: Math.max(Number(prev.best) || 0, score),
      last: score,
      attempts: (Number(prev.attempts) || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    if (state.mode !== "member") state.completed = completed;
    saveGuest(completed);
    renderProgress();
  }

  /* ---------- 결과 화면 ---------- */
  function renderResult() {
    resultEl.textContent = "";
    var res = state.lastResult;
    if (!res) { showScreen("board"); renderBoard(); return; }
    var p = res.problem;
    var choiceSum = res.answers.reduce(function (s, a) { return s + a.choiceScore; }, 0);
    var reasonSum = res.answers.reduce(function (s, a) { return s + a.reasonGrade.total; }, 0);
    var nextMeta = null;
    for (var i = 0; i < PROBLEMS.length; i += 1) if (PROBLEMS[i].no === p.no + 1) nextMeta = PROBLEMS[i];

    resultEl.appendChild(h("div", { class: "qz-quiz-top" },
      h("button", { type: "button", class: "qz-back", text: "← 문제 목록", onclick: function () { showScreen("board"); renderBoard(); } }),
      h("span", { class: "qz-quiz-meta", text: "문제 " + p.no + " / " + TOTAL + " · 결과" })
    ));

    resultEl.appendChild(h("section", { class: "qz-result-head" },
      h("div", { class: "qz-problem-tags" },
        h("span", { class: "qz-ind-chip", text: p.industry }),
        h("span", { class: "qz-country-chip", text: p.country }),
        h("span", { class: "qz-outcome-chip", text: "결과 분류 · " + p.outcome })
      ),
      h("h2", { text: p.title }),
      h("div", { class: "qz-score-card" },
        h("p", { class: "qz-score-total" }, h("b", { text: String(res.score) }), " / " + PER_PROBLEM + "점"),
        h("p", { class: "qz-score-sub", text: "선택지 " + choiceSum + "/" + (CHOICE_MAX * 3) + "점 · 한 줄 이유 " + reasonSum + "/" + (REASON_MAX * 3) + "점" }),
        h("p", { class: "qz-auto-note", text: "한 줄 이유 4점은 자동 점검 결과예요 — 표현이 달랐다면 아래 모범 이유와 직접 비교해 보세요." }),
        h("p", { class: "qz-muted qz-small", text: "질문마다 선택지 6점 + 한 줄 이유 4점 = 10점이에요." })
      ),
      res.note ? h("p", { class: "qz-save-note", text: res.note }) : null
    ));

    // 질문별 채점 상세
    res.answers.forEach(function (a) {
      var q = p.questions.filter(function (x) { return x.id === a.q; })[0];
      var best = q.options.filter(function (o) { return o.score === 6; })[0];
      var checks = RUBRIC.map(function (r) {
        var pass = a.reasonGrade.rubric[r.key];
        return h("li", { class: "qz-check" + (pass ? " is-pass" : " is-fail") },
          h("span", { class: "qz-check-mark", text: pass ? "✓" : "✗" }),
          h("span", { class: "qz-check-label", text: r.label + " (" + r.points + "점)" }),
          h("b", { text: pass ? "+" + r.points : "0" })
        );
      });
      var scoreRows = q.options.map(function (o) {
        return h("li", { class: "qz-opt-score-row" + (o.letter === a.choice ? " is-mine" : "") },
          h("span", { class: "qz-option-letter", text: o.letter }),
          h("span", { class: "qz-opt-score-text", text: o.text }),
          h("b", { text: o.score + "점" }),
          h("span", { class: "qz-opt-score-note", text: o.note })
        );
      });
      var missed = RUBRIC.filter(function (r) { return !a.reasonGrade.rubric[r.key]; });
      var missedHints = missed.length
        ? h("div", { class: "qz-missed-hints" },
            h("p", { class: "qz-missed-title", text: "놓친 항목이 있어요 — 이렇게 보완해 보세요" }),
            h("ul", null, missed.map(function (r) {
              return h("li", null, h("b", { text: r.label + " (+" + r.points + ") · " }), REASON_HINTS[r.key] || "");
            }))
          )
        : null;
      resultEl.appendChild(h("section", { class: "qz-result-q" },
        h("p", { class: "qz-qkicker", text: Q_LABEL[a.q] }),
        h("h3", { text: q.prompt }),
        h("div", { class: "qz-choice-summary" },
          h("p", { class: "qz-mine" }, h("span", { class: "qz-option-letter", text: a.choice }), " ", h("b", { text: a.option.text }), " — 선택지 " + a.choiceScore + "점 + 이유 " + a.reasonGrade.total + "점 = ", h("b", { text: a.score + "/" + PER_Q + "점" })),
          h("p", { class: "qz-reason-quote", text: "내가 쓴 이유: " + a.reason }),
          h("ul", { class: "qz-checks" }, checks),
          missedHints,
          best && best.letter !== a.choice
            ? h("p", { class: "qz-best" }, h("b", { text: "최고점 선택지 " + best.letter + " · " + best.text }), " — " + best.note)
            : h("p", { class: "qz-best", text: "최고점 선택지를 골랐어요. " + a.option.note }),
          h("p", { class: "qz-model-reason" }, h("b", { text: "모범 이유: " }), q.modelReason),
          h("details", { class: "qz-score-table" }, h("summary", { text: "이 질문의 선택지별 점수 보기" }), h("ul", { class: "qz-opt-scores" }, scoreRows))
        )
      ));
    });

    // 실제 사례
    var r = p.result;
    resultEl.appendChild(h("section", { class: "qz-actual" },
      h("h3", { class: "qz-section-title", text: r.actualHeading || "실제로는 이렇게 했어요." }),
      (r.actual || []).map(function (t) { return h("p", { text: t }); }),
      h("h3", { class: "qz-section-title", text: "다른 선택이 가능했던 조건" }),
      (r.alternative || []).map(function (t) { return h("p", { text: t }); }),
      h("p", { class: "qz-links" },
        h("a", { href: r.link, target: "_blank", rel: "noopener noreferrer", text: "실제 사례 원문 보기" }),
        (r.refs || []).map(function (x) { return [" · ", h("a", { href: x.url, target: "_blank", rel: "noopener noreferrer", text: x.label })]; })
      ),
      r.linkNote ? h("p", { class: "qz-link-note", text: r.linkNote }) : null
    ));

    // 심화 해설 4개 접기 블록
    var depthWrap = h("section", { class: "qz-depth-wrap" },
      h("div", { class: "qz-depth-head" },
        h("h3", { class: "qz-section-title", text: "심화 해설 6가지 기준" }),
        h("button", { type: "button", class: "btn qz-depth-toggle", text: "모두 펼치기", onclick: function (ev) { toggleDepth(ev.currentTarget); } })
      ),
      h("p", { class: "qz-muted qz-small", text: "지표 정의 · 쪼개기와 비교 집단 · 상관과 원인 · 표본·편향·측정 함정 · 의사결정 연결 · 한계와 다음 확인을 네 블록으로 나눠 담았어요." })
    );
    (r.depth || []).forEach(function (d) {
      var body = h("div", { class: "qz-depth-body" },
        h("p", { class: "qz-depth-summary", text: d.summary }),
        (d.paragraphs || []).map(function (t) { return h("p", { text: t }); }),
        h("ul", { class: "qz-depth-points" }, (d.points || []).map(function (pt) {
          return h("li", null, h("b", { text: pt.label + ": " }), pt.text);
        })),
        d.closing ? h("p", { class: "qz-depth-closing", text: d.closing }) : null
      );
      depthWrap.appendChild(h("details", { class: "qz-depth" },
        h("summary", null, h("span", { class: "qz-depth-kicker", text: d.kicker }), h("span", { class: "qz-depth-title", text: d.title })),
        body
      ));
    });
    resultEl.appendChild(depthWrap);

    // 취준생 · 실무자 갈래
    resultEl.appendChild(h("section", { class: "qz-branches" },
      h("div", { class: "qz-branch" }, h("h4", { text: "취준생 갈래 · 면접에서 말하기" }), h("p", { text: r.jobSeeker })),
      h("div", { class: "qz-branch" }, h("h4", { text: "실무자 갈래 · 회의에서 묻기" }), h("p", { text: r.practitioner }))
    ));

    // 다음 · 가입 안내
    var isGuest = state.mode !== "member";
    var guestDone = isGuest ? Math.min(completedCount(), GUEST_LIMIT) : 0;
    var actions = h("div", { class: "qz-result-actions" });
    if (!isGuest || guestCount() < GUEST_LIMIT) {
      actions.appendChild(h("button", { type: "button", class: "btn btn-primary", text: nextMeta ? "다음 문제 (" + nextMeta.no + "번)" : "문제 목록으로", onclick: function () { if (nextMeta) openProblem(nextMeta.no); else { showScreen("board"); renderBoard(); } } }));
    }
    actions.appendChild(h("button", { type: "button", class: "btn", text: "문제 목록", onclick: function () { showScreen("board"); renderBoard(); } }));
    resultEl.appendChild(actions);

    if (isGuest && guestDone >= GUEST_LIMIT) {
      resultEl.appendChild(h("section", { class: "qz-panel qz-join-panel" },
        h("h2", { text: "비회원 2문제를 모두 풀었어요" }),
        h("p", { text: "회원가입하면 산업 카테고리별로 100문제를 하루 제한 없이 골라 풀 수 있고, 지금까지 푼 기록도 계정으로 이어서 볼 수 있어요." }),
        h("div", { class: "qz-hero-actions" },
          h("a", { class: "btn btn-primary", href: "/register.html?next=" + NEXT_PATH, text: "회원가입하고 계속 풀기" }),
          h("a", { class: "btn", href: "/login.html?next=" + NEXT_PATH, text: "로그인" })
        ),
        h("p", { class: "qz-muted qz-small", text: "기존 뜰랩 회원 계정으로 로그인하면 같은 기록이 그대로 이어져요. 가입·로그인 뒤 이 페이지로 돌아와요." })
      ));
    }
  }

  function toggleDepth(button) {
    var details = resultEl.querySelectorAll("details.qz-depth");
    var anyClosed = false;
    for (var i = 0; i < details.length; i += 1) if (!details[i].open) anyClosed = true;
    for (var j = 0; j < details.length; j += 1) details[j].open = anyClosed;
    if (button) button.textContent = anyClosed ? "모두 접기" : "모두 펼치기";
  }

  /* ---------- 가입 안내(게이트) 화면 ---------- */
  function renderGate() {
    gateEl.textContent = "";
    gateEl.appendChild(h("section", { class: "qz-panel qz-gate" },
      h("p", { class: "qz-eyebrow", text: "DDLELAB · 100 QUIZ" }),
      h("h2", { text: "회원가입하면 100문제를 계속 풀 수 있어요" }),
      h("p", { text: "비회원은 2문제까지 풀 수 있어요. 회원으로 로그인하면 산업 카테고리별 게시판에서 원하는 문제를 하루 제한 없이 골라 풀고, 진행과 점수를 계정에 이어서 저장할 수 있어요." }),
      h("ul", { class: "qz-gate-list" },
        h("li", { text: "지금까지 비회원으로 푼 기록은 회원가입·로그인 뒤 계정으로 이어져요." }),
        h("li", { text: "산업 카테고리 필터와 게시판 목록에서 원하는 사례를 고를 수 있어요." }),
        h("li", { text: "상단 진행 바에 100문제 중 몇 개를 완료했는지 계속 보여요." })
      ),
      h("div", { class: "qz-hero-actions" },
        h("a", { class: "btn btn-primary qz-btn-lg", href: "/register.html?next=" + NEXT_PATH, text: "회원가입하고 계속 풀기" }),
        h("a", { class: "btn qz-btn-lg", href: "/login.html?next=" + NEXT_PATH, text: "로그인" })
      ),
      h("button", { type: "button", class: "qz-back", text: "← 문제 목록으로", onclick: function () { showScreen("board"); renderBoard(); } })
    ));
  }

  /* ---------- 시작 ---------- */
  state.completed = loadGuest();
  showScreen("intro");
  renderIntro();
  renderProgress();
  initAuth();
})();
