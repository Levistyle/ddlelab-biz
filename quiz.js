/* 뜰랩 데이터 분석 감각 퀴즈 (테스트 5문제) 프런트 스크립트
   - 데이터: data/quiz-data.js (window.DD_QUIZ_DATA)
   - 응답 저장: https://ddlelab-quiz.pokoh.workers.dev/quiz/responses (Cloudflare Worker + KV, 익명)
   - 채점: 선택지 규칙 기반 부분 점수만 반영 (질문 6점 · 문제 18점 · 전체 90점).
           한 줄 이유는 저장만 하고 테스트 단계에서는 점수에 넣지 않으며, 결과에서 모범 이유·기준과 비교하도록 보여 준다.
   - 모든 사용자 문구는 존댓말 해요체. 선택지의 type 값은 내부 태그이므로 화면에 그리지 않는다. */
(function () {
  "use strict";

  var DATA = window.DD_QUIZ_DATA;
  var introEl = document.getElementById("screen-intro");
  var quizEl = document.getElementById("screen-quiz");
  var resultEl = document.getElementById("screen-result");
  var finalEl = document.getElementById("screen-final");

  if (!DATA || !Array.isArray(DATA.problems) || !DATA.problems.length) {
    if (introEl) introEl.textContent = "퀴즈 데이터를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.";
    return;
  }

  var API = String(DATA.apiBase || "").replace(/\/$/, "");
  var PROBLEMS = DATA.problems;
  var SCORING = DATA.scoring || {};
  var Q_LABEL = { data: "질문 1 · 데이터", analysis: "질문 2 · 분석", decision: "질문 3 · 의사결정" };
  var Q_SHORT = { data: "데이터", analysis: "분석", decision: "의사결정" };
  var MAX_PER_Q = SCORING.choicePerQuestion || 6;
  var MAX_PER_PROBLEM = SCORING.choicePerProblem || 18;
  var MAX_TOTAL = SCORING.choiceTotal || 90;
  var CHECK_SVG =
    '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6.3l2.4 2.4 5.2-5.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var state = {
    sessionId: newSessionId(),
    index: 0,
    draft: { selections: {}, reasons: {} },
    results: [null, null, null, null, null]
  };

  /* ---------- 작은 도우미 ---------- */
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

  function showScreen(name) {
    [["intro", introEl], ["quiz", quizEl], ["result", resultEl], ["final", finalEl]].forEach(function (pair) {
      if (!pair[1]) return;
      pair[1].hidden = pair[0] !== name;
    });
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (err) { window.scrollTo(0, 0); }
  }

  function optionOf(question, letter) {
    for (var i = 0; i < question.options.length; i += 1) {
      if (question.options[i].letter === letter) return question.options[i];
    }
    return null;
  }

  /* ---------- 시작 화면 ---------- */
  function renderIntro() {
    introEl.textContent = "";
    var hero = h("section", { class: "qz-hero" },
      h("p", { class: "qz-eyebrow", text: "DDLELAB · DATA SENSE QUIZ · TEST 5" }),
      h("h1", { text: "실무 사례 데이터·비즈니스 감각 퀴즈" }),
      h("p", { class: "qz-hero-lead", text: "실제 기업이 데이터를 보고 판단한 다섯 가지 사례를 놓고, 어떤 데이터를 보고 어떤 분석을 해 어떤 결정을 내릴지 골라 보는 테스트예요. 데이터 분석을 처음 접해도 풀 수 있게 만들었어요." }),
      h("div", { class: "qz-hero-stats" },
        h("span", { text: "5문제 · 질문 15개" }),
        h("span", { text: "선택지 90점 만점" }),
        h("span", { text: "로그인 없이 참여" }),
        h("span", { text: "약 10분" })
      )
    );

    var flow = h("section", { class: "qz-panel" },
      h("h2", { text: "이렇게 진행돼요" }),
      h("ol", { class: "qz-flow" },
        h("li", null,
          h("b", { text: "1" }),
          h("strong", { text: "상황 읽기" }),
          h("span", { text: "실제 기업 사례의 배경을 먼저 읽어요." })
        ),
        h("li", null,
          h("b", { text: "2" }),
          h("strong", { text: "고르고 한 줄 적기" }),
          h("span", { text: "질문마다 선택지 하나를 고르고, 그렇게 고른 이유를 한 줄로 적어요." })
        ),
        h("li", null,
          h("b", { text: "3" }),
          h("strong", { text: "바로 결과 확인" }),
          h("span", { text: "제출하면 항목별 점수, 선택지별 점수와 이유, 실제 사례와 해설을 바로 보여 드려요." })
        )
      )
    );

    var scoring = h("section", { class: "qz-panel" },
      h("h2", { text: "채점 방식" }),
      h("div", { class: "qz-note" },
        h("b", { text: "선택지 점수 — 질문 1개 6점, 문제 1개 18점(질문 3개), 5문제 90점 만점이에요." }),
        h("ul", null,
          h("li", { text: "가장 타당한 관점은 6점이에요." }),
          h("li", { text: "조건이 맞으면 충분히 설 수 있는 강한 대안은 4~5점이에요." }),
          h("li", { text: "일부만 맞는 관점은 2~3점, 문제를 키우는 관점은 0~1점이에요." })
        )
      ),
      h("div", { class: "qz-note" },
        h("b", { text: "실제 기업이 그렇게 했다고 정답이 되지는 않아요." }),
        h("p", { text: "점수는 실제 행동과의 일치도가 아니라 관점의 타당성으로 매겨요. 실제와 달라도 조건을 짚은 좋은 대안은 높은 점수를 받을 수 있어요." })
      ),
      h("div", { class: "qz-note" },
        h("b", { text: "한 줄 이유는 테스트 단계에서 점수에 넣지 않아요." }),
        h("p", { text: "대신 적어 주신 이유는 익명으로 저장하고, 결과 화면에서 모범 이유와 세 가지 기준에 비춰 직접 비교해 보실 수 있어요." }),
        h("ul", null,
          (SCORING.reasonRubric || []).map(function (r) {
            return h("li", { text: r.label + " — " + r.points + "점" });
          })
        ),
        h("p", { text: "이유까지 점수에 넣는 기준은 테스트 결과를 본 뒤 정할 예정이에요." })
      )
    );

    var notice = h("section", { class: "qz-panel" },
      h("h2", { text: "참여 안내" }),
      h("div", { class: "qz-note" },
        h("b", { text: "검색에 노출되지 않는 시험용 페이지예요." }),
        h("p", { text: "로그인 없이 5문제를 끝까지 풀 수 있고, 하루 문제 수 제한도 두지 않아요." })
      ),
      h("div", { class: "qz-note" },
        h("b", { text: "이름·이메일·전화번호는 받지 않아요." }),
        h("p", { text: "고른 선택지, 한 줄 이유, 점수, 시각, 문제 ID와 임의의 세션 번호만 익명으로 저장해요." })
      ),
      h("div", { class: "qz-cta-row" },
        h("span", { class: "qz-cta-note", text: "문제는 순서대로 이어지고, 한 문제를 제출하면 결과를 본 뒤 다음 문제로 넘어가요." }),
        h("button", { type: "button", class: "btn btn-primary", id: "qz-start", text: "5문제 시작하기", onclick: startQuiz })
      )
    );

    add(introEl, hero, flow, scoring, notice);
    showScreen("intro");
  }

  function startQuiz() {
    state.sessionId = newSessionId();
    state.index = 0;
    state.draft = { selections: {}, reasons: {} };
    state.results = [null, null, null, null, null];
    renderQuiz();
  }

  /* ---------- 문제 화면 ---------- */
  function renderQuiz() {
    var p = PROBLEMS[state.index];
    state.draft = { selections: {}, reasons: {} };
    quizEl.textContent = "";

    var idx = state.index;
    var barPercent = Math.round(((idx + 0.5) / PROBLEMS.length) * 100);

    var progress = h("div", { class: "qz-progress-wrap" },
      h("div", { class: "qz-progress-head" },
        h("span", { class: "qz-progress-count", text: "문제 " + (idx + 1) + " / " + PROBLEMS.length }),
        h("span", { class: "qz-topnote", text: "질문 3개 · 선택지 18점 만점" })
      ),
      h("div", { class: "qz-progress-track", role: "progressbar", "aria-valuemin": "1", "aria-valuemax": String(PROBLEMS.length), "aria-valuenow": String(idx + 1), "aria-label": "퀴즈 진행 상황" },
        h("div", { class: "qz-progress-bar", style: "width:" + barPercent + "%" })
      )
    );

    var meta = h("div", { class: "qz-meta-row" },
      h("span", { class: "qz-chip qz-chip-accent", text: p.country }),
      h("span", { class: "qz-chip", text: p.industry }),
      h("span", { class: "qz-chip", text: p.outcome })
    );

    var situation = h("div", { class: "qz-situation" },
      h("span", { class: "qz-label", text: "배경" }),
      h("p", { text: (p.background || []).join(" ") })
    );

    var qCards = p.questions.map(function (q, qi) {
      var titleId = "qz-qtitle-" + qi;
      var optionsWrap = h("div", { class: "qz-options", role: "radiogroup", "aria-labelledby": titleId });
      q.options.forEach(function (o) {
        var inputId = "qz-opt-" + qi + "-" + o.letter;
        var input = h("input", { type: "radio", name: "qz-" + idx + "-" + q.id, value: o.letter, id: inputId });
        var label = h("label", { class: "qz-option", for: inputId, "data-letter": o.letter },
          input,
          h("span", { class: "qz-letter", "aria-hidden": "true", text: o.letter }),
          h("span", { class: "qz-otext", text: o.text }),
          h("span", { class: "qz-ocheck", "aria-hidden": "true", html: CHECK_SVG })
        );
        input.addEventListener("change", function () {
          state.draft.selections[q.id] = o.letter;
          Array.prototype.forEach.call(optionsWrap.querySelectorAll(".qz-option"), function (lab) {
            lab.classList.toggle("is-selected", lab.dataset.letter === o.letter);
            lab.classList.remove("is-invalid");
          });
        });
        optionsWrap.appendChild(label);
      });

      var reasonId = "qz-reason-" + qi;
      var countEl = h("span", { class: "qz-reason-count", text: "0 / 140" });
      var reasonInput = h("input", {
        type: "text",
        class: "qz-reason",
        id: reasonId,
        maxlength: "140",
        autocomplete: "off",
        placeholder: "예: 고른 선택지가 왜 이 사례에 맞는지 한 줄로 적어 주세요",
        "aria-describedby": reasonId + "-meta"
      });
      reasonInput.addEventListener("input", function () {
        state.draft.reasons[q.id] = reasonInput.value;
        countEl.textContent = Array.from(reasonInput.value).length + " / 140";
        reasonInput.classList.remove("is-invalid");
      });

      var card = h("div", { class: "qz-qcard", role: "group", "aria-labelledby": titleId },
        h("div", { class: "qz-qhead" },
          h("div", null,
            h("span", { class: "qz-qnum", text: Q_LABEL[q.id] || "질문" }),
            h("h3", { class: "qz-qtitle", id: titleId, text: q.prompt })
          ),
          h("span", { class: "qz-qpoints", text: MAX_PER_Q + "점" })
        ),
        optionsWrap,
        h("div", { class: "qz-reason-wrap" },
          h("label", { class: "qz-reason-label", for: reasonId }, "한 줄 이유", h("small", { text: "· 테스트 단계에서는 점수에 넣지 않아요" })),
          reasonInput,
          h("div", { class: "qz-reason-meta", id: reasonId + "-meta" },
            h("span", { text: "결과에서 모범 이유와 기준(선택-이유 연결 2 · 부작용·한계 1 · 사례 조건 1)을 함께 보여 드려요." }),
            countEl
          )
        )
      );
      return card;
    });

    var alertBox = h("div", { class: "qz-alert", id: "qz-alert", role: "alert", hidden: true });
    var submitBtn = h("button", { type: "button", class: "btn btn-primary", id: "qz-submit", text: "답 제출하고 결과 보기" });
    submitBtn.addEventListener("click", function () { submitCurrent(submitBtn); });

    var actions = h("div", { class: "qz-actions" },
      h("span", { class: "qz-actions-note", text: "제출하면 이 문제의 채점 결과와 해설을 바로 보여 드려요." }),
      submitBtn
    );

    add(quizEl, progress, meta, h("h2", { class: "qz-prob-title", text: p.title }), situation, qCards, alertBox, actions);
    showScreen("quiz");
  }

  function submitCurrent(button) {
    var p = PROBLEMS[state.index];
    var alertBox = document.getElementById("qz-alert");
    var firstInvalid = null;
    var hasError = false;

    p.questions.forEach(function (q, qi) {
      var sel = state.draft.selections[q.id];
      var groupCard = document.getElementById("qz-qtitle-" + qi).closest(".qz-qcard");
      var optionLabels = groupCard.querySelectorAll(".qz-option");
      if (!sel) {
        hasError = true;
        Array.prototype.forEach.call(optionLabels, function (lab) { lab.classList.add("is-invalid"); });
        if (!firstInvalid) firstInvalid = optionLabels[0];
      }
      var input = document.getElementById("qz-reason-" + qi);
      var reasonText = String(state.draft.reasons[q.id] || "").trim();
      if (reasonText.length < 2) {
        hasError = true;
        input.classList.add("is-invalid");
        if (!firstInvalid) firstInvalid = input;
      }
    });

    if (hasError) {
      alertBox.hidden = false;
      alertBox.className = "qz-alert";
      alertBox.textContent = "선택하지 않은 질문이 있거나 한 줄 이유가 비어 있어요. 표시된 곳을 확인한 뒤 다시 제출해 주세요.";
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ block: "center", behavior: "smooth" });
        if (typeof firstInvalid.focus === "function") firstInvalid.focus({ preventScroll: true });
      }
      return;
    }
    alertBox.hidden = true;

    var answers = p.questions.map(function (q) {
      var letter = state.draft.selections[q.id];
      var opt = optionOf(q, letter);
      return {
        q: q.id,
        choice: letter,
        type: opt ? opt.type : "",
        score: opt ? Number(opt.score) : 0,
        reason: String(state.draft.reasons[q.id] || "").trim().slice(0, 140)
      };
    });
    var score = answers.reduce(function (sum, a) { return sum + a.score; }, 0);
    var payload = {
      session_id: state.sessionId,
      problem_id: p.id,
      problem_index: state.index + 1,
      answers: answers,
      score: score,
      client_at: new Date().toISOString()
    };

    button.disabled = true;
    button.textContent = "제출하고 있어요...";

    postResponse(payload).then(function (saveResult) {
      state.results[state.index] = {
        payload: payload,
        answers: answers,
        score: score,
        saved: saveResult.ok ? "saved" : "failed",
        error: saveResult.ok ? null : saveResult.error || null
      };
      renderResult();
    });
  }

  function postResponse(payload) {
    if (!API) return Promise.resolve({ ok: false, error: "no_api" });
    var controller = null;
    try { controller = new AbortController(); } catch (err) { controller = null; }
    var timer = controller ? setTimeout(function () { controller.abort(); }, 7000) : null;
    return fetch(API + "/quiz/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (res.ok && data && data.ok) return { ok: true, key: data.key || null };
          return { ok: false, error: (data && data.message) || ("HTTP " + res.status) };
        });
      })
      .catch(function () { return { ok: false, error: "network" }; })
      .then(function (out) { if (timer) clearTimeout(timer); return out; });
  }

  function retrySave(res, button) {
    button.disabled = true;
    button.textContent = "다시 저장하고 있어요...";
    postResponse(res.payload).then(function (saveResult) {
      res.saved = saveResult.ok ? "saved" : "failed";
      res.error = saveResult.ok ? null : saveResult.error || null;
      renderResult();
    });
  }

  function toggleAllDepth(button) {
    var list = resultEl ? resultEl.querySelectorAll(".qz-depth") : [];
    if (!list.length) return;
    var allOpen = Array.prototype.every.call(list, function (d) { return d.open; });
    Array.prototype.forEach.call(list, function (d) { d.open = !allOpen; });
    button.textContent = allOpen ? "모두 펼치기" : "모두 접기";
  }

  function renderDepthSection(p) {
    var blocks = (p.result && p.result.depth) || [];
    if (!blocks.length) return null;
    var tools = h("div", { class: "qz-depth-tools" },
      h("button", { type: "button", class: "qz-depth-toggle", id: "qz-depth-toggle", text: "모두 펼치기", onclick: function (e) { toggleAllDepth(e.currentTarget); } })
    );
    var list = blocks.map(function (b, bi) {
      var points = (b.points || []).map(function (pt) {
        return h("div", { class: "qz-depth-point" },
          h("span", { class: "qz-depth-pl", text: pt.label }),
          h("span", { class: "qz-depth-pt", text: pt.text })
        );
      });
      return h("details", { class: "qz-depth", "data-depth": b.kicker || String(bi + 1), open: bi === 0 ? true : null },
        h("summary", { class: "qz-depth-sum" },
          h("span", { class: "qz-depth-kicker", text: b.kicker || ("심화 " + (bi + 1)) }),
          h("span", { class: "qz-depth-title", text: b.title }),
          h("span", { class: "qz-depth-brief", text: b.summary })
        ),
        h("div", { class: "qz-depth-body" },
          (b.paragraphs || []).map(function (t) { return h("p", { text: t }); }),
          points.length ? h("div", { class: "qz-depth-points" }, points) : null,
          b.closing ? h("p", { class: "qz-depth-closing", text: b.closing }) : null
        )
      );
    });
    var refs = (p.result.refs || []).map(function (r) {
      return h("p", { class: "qz-depth-ref" },
        h("b", { text: r.label + " · " }),
        h("a", { href: r.url, target: "_blank", rel: "noopener noreferrer", text: r.url })
      );
    });
    return h("section", { class: "qz-sec qz-depth-sec", id: "qz-depth-sec" },
      h("div", { class: "qz-sec-head" },
        h("h3", { class: "qz-sec-title", text: "데이터 분석 관점 심화 해설" }),
        h("span", { class: "qz-sec-sub", text: "6가지 기준을 4개 블록으로 나눠 담았어요 · 제목을 누르면 펼쳐져요" })
      ),
      tools,
      h("div", { class: "qz-depth-list" }, list),
      refs.length ? h("div", { class: "qz-depth-refs" }, refs) : null
    );
  }

  /* ---------- 결과 화면 ---------- */
  function renderResult() {
    var p = PROBLEMS[state.index];
    var res = state.results[state.index];
    resultEl.textContent = "";

    var head = h("div", { class: "qz-result-top" },
      h("div", { class: "qz-result-heading" },
        h("span", { class: "qz-label", text: "문제 " + (state.index + 1) + " 결과" }),
        h("h2", { text: p.title }),
        h("p", { text: "선택지 점수 " + res.score + "점 / " + MAX_PER_PROBLEM + "점 만점 (질문 3개 각 " + MAX_PER_Q + "점). 한 줄 이유는 테스트 단계에서 점수에 넣지 않았어요." })
      ),
      h("div", { class: "qz-score-box", "aria-label": "선택지 점수 " + res.score + "점" },
        h("strong", { text: String(res.score) }),
        h("span", { text: "/ " + MAX_PER_PROBLEM + "점" })
      )
    );

    /* 문항별 점수 · 이유 */
    var rubric = SCORING.reasonRubric || [];
    var answerCards = p.questions.map(function (q, qi) {
      var a = res.answers[qi];
      var opt = optionOf(q, a.choice);
      return h("div", { class: "qz-acre" },
        h("div", { class: "qz-acre-head" },
          h("div", { class: "qz-acre-title" }, h("span", { text: Q_LABEL[q.id] || "" }), q.prompt),
          h("span", { class: "qz-acre-score", text: "선택지 " + a.score + " / " + MAX_PER_Q + "점" })
        ),
        h("p", { class: "qz-my-pick" }, h("b", { text: "내 선택" }), a.choice + ". " + (opt ? opt.text : "")),
        h("div", { class: "qz-quote" },
          h("span", { class: "qz-quote-label is-mine", text: "내 한 줄 이유" }),
          a.reason
        ),
        h("div", { class: "qz-quote qz-quote-model" },
          h("span", { class: "qz-quote-label", text: "모범 이유 (작성 예시)" }),
          q.modelReason
        ),
        h("div", { class: "qz-rubric" },
          h("div", { class: "qz-rubric-title", text: "이유 체크 기준 (4점 만점 · 테스트 단계에서는 점수에 넣지 않아요)" }),
          h("ul", null, rubric.map(function (r) {
            return h("li", null, h("span", { text: r.label }), h("span", { text: r.points + "점" }));
          })),
          h("p", { class: "qz-rubric-note", text: "적어 주신 이유는 그대로 저장됐어요. 모범 이유와 위 기준에 비춰 스스로 비교해 보세요." })
        )
      );
    });

    /* 선택지별 점수와 이유 */
    var scoreBlocks = p.questions.map(function (q) {
      var mine = res.answers.filter(function (a) { return a.q === q.id; })[0];
      var rows = q.options.slice().sort(function (x, y) { return y.score - x.score; }).map(function (o) {
        var chosen = mine && mine.choice === o.letter;
        return h("div", { class: "qz-score-row" + (chosen ? " is-chosen" : "") },
          h("span", { class: "qz-sr-letter", text: o.letter }),
          h("span", { class: "qz-sr-score", text: o.score + "점" }),
          h("div", { class: "qz-sr-body" },
            h("div", { class: "qz-sr-text", text: o.text }),
            h("div", { class: "qz-sr-note", text: o.note })
          ),
          chosen ? h("span", { class: "qz-sr-mine", text: "내 선택" }) : null
        );
      });
      return h("div", { class: "qz-qscore-block" },
        h("h4", null, h("span", { text: Q_LABEL[q.id] || "" }), q.prompt),
        rows
      );
    });

    var saveState = h("span", { class: "qz-save-state" + (res.saved === "failed" ? " is-error" : ""),
      text: res.saved === "saved" ? "응답이 익명으로 저장됐어요." : "응답을 저장하지 못했어요. 결과는 그대로 보실 수 있어요." });

    var navRight = h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end" });
    if (res.saved === "failed") {
      var retryBtn = h("button", { type: "button", class: "btn btn-outline", text: "다시 저장하기" });
      retryBtn.addEventListener("click", function () { retrySave(res, retryBtn); });
      navRight.appendChild(retryBtn);
    }
    var isLast = state.index === PROBLEMS.length - 1;
    var nextBtn = h("button", { type: "button", class: "btn btn-primary", id: "qz-next", text: isLast ? "전체 결과 보기" : "다음 문제" });
    nextBtn.addEventListener("click", function () {
      if (isLast) {
        renderFinal();
      } else {
        state.index += 1;
        renderQuiz();
      }
    });
    navRight.appendChild(nextBtn);

    var storyActual = h("div", { class: "qz-story" },
      h("h3", { text: p.result.actualHeading || "실제로는 이렇게 했어요." }),
      (p.result.actual || []).map(function (t) { return h("p", { text: t }); })
    );
    var altParagraphs = (p.result.alternative || []).map(function (t, i) {
      return h("p", { class: i === 0 ? "qz-alt-lead" : null, text: t });
    });
    var storyAlt = h("div", { class: "qz-story" },
      h("h3", { text: "다른 선택이 가능했던 조건" }),
      altParagraphs,
      h("div", { class: "qz-lesson" },
        h("div", null, h("b", { text: "취준생이라면" }), p.result.jobSeeker),
        h("div", null, h("b", { text: "실무자라면" }), p.result.practitioner)
      ),
      h("div", { class: "qz-linkbox" },
        h("b", { text: "실제 사례 링크" }),
        h("a", { href: p.result.link, target: "_blank", rel: "noopener noreferrer", text: p.result.link }),
        h("code", { text: p.result.link })
      )
    );

    add(resultEl,
      head,
      h("section", { class: "qz-sec" },
        h("div", { class: "qz-sec-head" },
          h("h3", { class: "qz-sec-title", text: "문항별 점수와 내 한 줄 이유" }),
          h("span", { class: "qz-sec-sub", text: "선택지 6점 · 이유는 비교용으로만 보여 드려요" })
        ),
        answerCards
      ),
      h("section", { class: "qz-sec" },
        h("div", { class: "qz-sec-head" },
          h("h3", { class: "qz-sec-title", text: "선택지별 점수와 이유" }),
          h("span", { class: "qz-sec-sub", text: "실제 기업의 선택이 아니라 관점의 타당성으로 매긴 점수예요" })
        ),
        scoreBlocks
      ),
      h("section", { class: "qz-sec" }, storyActual, storyAlt),
      renderDepthSection(p),
      h("div", { class: "qz-navrow" }, saveState, navRight)
    );
    showScreen("result");
  }

  /* ---------- 최종 화면 ---------- */
  function renderFinal() {
    finalEl.textContent = "";
    var total = 0;
    var rows = PROBLEMS.map(function (p, i) {
      var res = state.results[i];
      var sc = res ? res.score : 0;
      total += sc;
      return h("div", { class: "qz-final-row" },
        h("div", { class: "qz-final-row-main" },
          h("b", { text: (i + 1) + ". " + p.title }),
          h("span", { text: p.country + " · " + p.industry + " · " + p.outcome })
        ),
        h("span", { class: "qz-final-row-score", text: sc + " / " + MAX_PER_PROBLEM + "점" })
      );
    });
    var allSaved = state.results.every(function (r) { return r && r.saved === "saved"; });
    var again = h("button", { type: "button", class: "btn btn-outline", text: "처음부터 다시 풀기", onclick: startQuiz });

    add(finalEl,
      h("section", { class: "qz-hero qz-final" },
        h("p", { class: "qz-eyebrow", text: "5 / 5 완료" }),
        h("h2", { text: "5문제를 모두 풀었어요." }),
        h("p", { class: "qz-final-sub", text: "실제 사례 다섯 개를 놓고 데이터·분석·의사결정을 골라 봤어요." }),
        h("div", { class: "qz-final-total" }, h("strong", { text: String(total) }), h("span", { text: "/ " + MAX_TOTAL + "점" })),
        h("p", { class: "qz-final-sub", text: "선택지 점수 합계예요. 한 줄 이유는 점수에 넣지 않고 익명으로 저장했어요." })
      ),
      h("section", { class: "qz-panel" },
        h("h2", { text: "문제별 점수" }),
        h("div", { class: "qz-final-list" }, rows),
        h("p", { class: "qz-final-note", text: allSaved ? "모든 응답이 익명으로 저장됐어요. 참여해 주셔서 감사해요." : "일부 응답은 저장되지 못했어요. 네트워크 상태를 확인한 뒤 처음부터 다시 풀어 주세요." }),
        h("div", { class: "qz-cta-row" },
          h("span", { class: "qz-cta-note", text: "다시 풀면 새 세션으로 처음부터 기록해요." }),
          again
        )
      )
    );
    showScreen("final");
  }

  /* ---------- 시작 ---------- */
  if (!introEl || !quizEl || !resultEl || !finalEl) return;
  renderIntro();
})();
