/* 뜰랩 데이터 분석 감각 퀴즈 (테스트) · 관리자 응답 확인 화면
   - 관리자 키는 입력 폼으로만 받아 sessionStorage에 두고, 요청 헤더 X-Admin-Key로 보낸다.
   - 응답 저장소: Cloudflare Worker ddlelab-quiz + KV ddlelab-quiz (quiz.js 와 같은 API)
   - 이름·이메일·전화번호는 저장하지 않는다. */
(function () {
  "use strict";

  var DATA = window.DD_QUIZ_INDEX || { problems: [], apiBase: "" };
  var PROBLEMS = DATA.problems || [];
  var API = String(DATA.apiBase || "").replace(/\/$/, "");
  var STORAGE_KEY = "ddle-quiz-admin-key";
  var Q_ORDER = { data: "데이터", analysis: "분석", decision: "의사결정" };

  var $ = function (id) { return document.getElementById(id); };
  var form = $("qa-key-form");
  var keyInput = $("qa-key");
  var lockBtn = $("qa-lock");
  var statusEl = $("qa-status");
  var dashboard = $("qa-dashboard");
  var kpisEl = $("qa-kpis");
  var psumEl = $("qa-problem-summary");
  var listEl = $("qa-list");
  var filterProblem = $("qa-filter-problem");
  var filterTest = $("qa-filter-test");
  var refreshBtn = $("qa-refresh");
  var csvBtn = $("qa-csv");
  var deleteTestBtn = $("qa-delete-test");

  if (!form || !dashboard) return;

  var state = { key: "", records: [], loading: false };

  function add(node) {
    for (var i = 1; i < arguments.length; i += 1) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) {
        for (var j = 0; j < c.length; j += 1) add(node, c[j]);
      } else if (c instanceof Node) node.appendChild(c);
      else node.appendChild(document.createTextNode(String(c)));
    }
    return node;
  }
  function h(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else node.setAttribute(k, v === true ? "" : String(v));
    });
    for (var i = 2; i < arguments.length; i += 1) add(node, arguments[i]);
    return node;
  }

  function problemById(id) {
    for (var i = 0; i < PROBLEMS.length; i += 1) if (PROBLEMS[i].id === id) return PROBLEMS[i];
    return null;
  }

  function fmtKST(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "");
    try {
      var parts = {};
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
      }).formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
      var hour = parts.hour === "24" ? "00" : parts.hour;
      return parts.year + "-" + parts.month + "-" + parts.day + " " + hour + ":" + parts.minute + ":" + parts.second;
    } catch (err) {
      return d.toISOString().replace("T", " ").slice(0, 19);
    }
  }

  function setStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.className = "qa-status" + (isError ? " is-error" : "");
  }

  function load(key) {
    if (!API) { setStatus("응답 API 주소가 비어 있어요.", true); return Promise.resolve(); }
    if (state.loading) return Promise.resolve();
    state.loading = true;
    setStatus("응답을 불러오고 있어요...", false);
    return fetch(API + "/quiz/responses?limit=500", {
      method: "GET",
      headers: { "X-Admin-Key": key },
      cache: "no-store"
    })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          if (res.status === 401 || res.status === 403) {
            throw Object.assign(new Error("unauthorized"), { code: "unauthorized" });
          }
          if (!res.ok || !data || !data.ok) {
            throw Object.assign(new Error((data && data.message) || ("HTTP " + res.status)), { code: "http" });
          }
          return data;
        });
      })
      .then(function (data) {
        state.key = key;
        state.records = Array.isArray(data.responses) ? data.responses : [];
        try { sessionStorage.setItem(STORAGE_KEY, key); } catch (err) {}
        keyInput.value = "";
        lockBtn.hidden = false;
        dashboard.hidden = false;
        render();
        setStatus("응답 " + state.records.length + "건을 불러왔어요. (" + fmtKST(new Date().toISOString()) + " KST)", false);
      })
      .catch(function (err) {
        if (err && err.code === "unauthorized") {
          setStatus("관리자 키가 올바르지 않아요. 키를 다시 확인해 주세요.", true);
          try { sessionStorage.removeItem(STORAGE_KEY); } catch (e) {}
          dashboard.hidden = true;
        } else {
          setStatus("응답을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.", true);
        }
      })
      .then(function () { state.loading = false; });
  }

  function filtered() {
    var pid = filterProblem.value;
    var onlyTest = filterTest.checked;
    return state.records.filter(function (r) {
      if (pid && r.problem_id !== pid) return false;
      if (onlyTest && !r.is_test) return false;
      return true;
    });
  }

  function render() {
    var records = state.records;
    var sessions = {};
    var testCount = 0;
    var scoreSum = 0;
    records.forEach(function (r) {
      sessions[r.session_id] = true;
      if (r.is_test) testCount += 1;
      scoreSum += Number(r.score) || 0;
    });
    var sessionCount = Object.keys(sessions).length;
    var avg = records.length ? (scoreSum / records.length).toFixed(1) : "0.0";

    kpisEl.textContent = "";
    add(kpisEl,
      h("div", { class: "qa-kpi" }, h("span", { text: "전체 응답" }), h("b", { text: String(records.length) }), h("small", { text: "건(문제 제출)" })),
      h("div", { class: "qa-kpi" }, h("span", { text: "참여 세션" }), h("b", { text: String(sessionCount) }), h("small", { text: "명(익명)" })),
      h("div", { class: "qa-kpi" }, h("span", { text: "문제당 평균" }), h("b", { text: avg }), h("small", { text: "/ 30점" })),
      h("div", { class: "qa-kpi" }, h("span", { text: "자동검증 기록" }), h("b", { text: String(testCount) }), h("small", { text: "건" }))
    );

    psumEl.textContent = "";
    PROBLEMS.forEach(function (p, i) {
      var list = records.filter(function (r) { return r.problem_id === p.id; });
      var avgP = list.length ? (list.reduce(function (s, r) { return s + (Number(r.score) || 0); }, 0) / list.length).toFixed(1) : "-";
      psumEl.appendChild(h("div", { class: "qa-psum" },
        h("b", { text: (i + 1) + ". " + p.title }),
        h("span", { text: p.country + " · " + p.industry + " · 응답 " + list.length + "건 · 평균 " + avgP + "점" })
      ));
    });

    var rows = filtered();
    listEl.textContent = "";
    if (!rows.length) {
      listEl.appendChild(h("p", { class: "qa-empty", text: records.length ? "조건에 맞는 응답이 없어요." : "아직 저장된 응답이 없어요. 퀴즈에서 문제를 제출하면 여기에 나타나요." }));
      return;
    }
    rows.forEach(function (r) {
      var p = problemById(r.problem_id);
      var title = p ? p.title : r.problem_id;
      var head = h("div", { class: "qa-rec-head" },
        h("span", { class: "qa-rec-when", text: fmtKST(r.created_at) }),
        h("span", { class: "qa-pill", text: "문제 " + (r.problem_index || "?") + " · " + title }),
        h("span", { class: "qa-pill qa-pill-score", text: r.score + " / " + (r.max_score || 30) + "점" }),
        h("span", { class: "qa-rec-id", text: "세션 " + String(r.session_id || "").slice(0, 8) }),
        r.is_test ? h("span", { class: "qa-pill qa-pill-test", text: "자동검증" }) : null,
        h("button", { type: "button", class: "qa-rec-del", text: "삭제", onclick: function () { deleteOne(r); } })
      );

      var answers = h("div", { class: "qa-answers" });
      (r.answers || []).forEach(function (a) {
        answers.appendChild(h("div", { class: "qa-ans" },
          h("span", { class: "qa-ans-q", text: Q_ORDER[a.q] || a.q }),
          h("span", { class: "qa-ans-choice", text: a.choice + " · " + a.score + "점" + (a.choice_score != null ? " (선택 " + a.choice_score + " + 이유 " + a.reason_score + ")" : "") }),
          h("span", { class: "qa-ans-body" },
            h("span", { class: "qa-ans-reason", text: a.reason }),
            h("span", { class: "qa-ans-type", text: "유형 태그: " + (a.type || "-") })
          )
        ));
      });

      listEl.appendChild(h("article", { class: "qa-rec" + (r.is_test ? " is-test" : "") }, head, answers));
    });
  }

  function deleteOne(r) {
    if (!window.confirm("이 기록을 삭제할까요?\n" + fmtKST(r.created_at) + " · 문제 " + r.problem_index + " · 세션 " + String(r.session_id).slice(0, 8))) return;
    fetch(API + "/quiz/responses?id=" + encodeURIComponent(r.key), {
      method: "DELETE",
      headers: { "X-Admin-Key": state.key },
      cache: "no-store"
    })
      .then(function (res) { return res.json().catch(function () { return null; }).then(function (d) { return { ok: res.ok && d && d.ok, status: res.status }; }); })
      .then(function (out) {
        if (!out.ok) { setStatus("삭제하지 못했어요. 관리자 키와 연결 상태를 확인해 주세요.", true); return; }
        state.records = state.records.filter(function (x) { return x.key !== r.key; });
        render();
        setStatus("기록 1건을 삭제했어요.", false);
      })
      .catch(function () { setStatus("삭제하지 못했어요. 잠시 뒤 다시 시도해 주세요.", true); });
  }

  function deleteTestAll() {
    if (!window.confirm("자동검증 표시가 있는 기록을 모두 삭제할까요?")) return;
    fetch(API + "/quiz/responses?test=1", {
      method: "DELETE",
      headers: { "X-Admin-Key": state.key },
      cache: "no-store"
    })
      .then(function (res) { return res.json().catch(function () { return null; }).then(function (d) { return { ok: res.ok && d && d.ok, deleted: d && d.deleted }; }); })
      .then(function (out) {
        if (!out.ok) { setStatus("삭제하지 못했어요. 관리자 키와 연결 상태를 확인해 주세요.", true); return; }
        setStatus("자동검증 기록 " + (out.deleted || 0) + "건을 삭제했어요.", false);
        return load(state.key);
      })
      .catch(function () { setStatus("삭제하지 못했어요. 잠시 뒤 다시 시도해 주세요.", true); });
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function downloadCsv() {
    var rows = filtered();
    if (!rows.length) { setStatus("내려받을 응답이 없어요.", true); return; }
    var header = ["created_at_kst", "session_id", "problem_id", "problem_index", "score", "max_score", "is_test", "member",
      "q1_choice", "q1_score", "q1_type", "q1_reason",
      "q2_choice", "q2_score", "q2_type", "q2_reason",
      "q3_choice", "q3_score", "q3_type", "q3_reason"];
    var lines = [header.join(",")];
    rows.forEach(function (r) {
      var byQ = {};
      (r.answers || []).forEach(function (a) { byQ[a.q] = a; });
      var cells = [fmtKST(r.created_at), r.session_id, r.problem_id, r.problem_index, r.score, r.max_score || 30, r.is_test ? "1" : "0", r.member ? "member" : "guest"];
      ["data", "analysis", "decision"].forEach(function (qid) {
        var a = byQ[qid] || {};
        cells.push(a.choice || "", a.score == null ? "" : a.score, a.type || "", a.reason || "");
      });
      lines.push(cells.map(csvCell).join(","));
    });
    var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "ddlelab-quiz-responses-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    setStatus("응답 " + rows.length + "건을 CSV로 내려받았어요.", false);
  }

  function lock() {
    state.key = "";
    state.records = [];
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (err) {}
    dashboard.hidden = true;
    lockBtn.hidden = true;
    keyInput.value = "";
    setStatus("잠갔어요. 다시 보려면 관리자 키를 입력해 주세요.", false);
  }

  /* 시작 */
  PROBLEMS.forEach(function (p, i) {
    filterProblem.appendChild(h("option", { value: p.id, text: (i + 1) + ". " + p.title }));
  });
  filterProblem.addEventListener("change", render);
  filterTest.addEventListener("change", render);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var key = keyInput.value.trim();
    if (!key) { setStatus("관리자 키를 입력해 주세요.", true); keyInput.focus(); return; }
    load(key);
  });
  lockBtn.addEventListener("click", lock);
  refreshBtn.addEventListener("click", function () { if (state.key) load(state.key); });
  csvBtn.addEventListener("click", downloadCsv);
  deleteTestBtn.addEventListener("click", deleteTestAll);

  var savedKey = null;
  try { savedKey = sessionStorage.getItem(STORAGE_KEY); } catch (err) {}
  if (savedKey) load(savedKey);
})();
