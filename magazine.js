/* =========================================================
   뜰랩 비즈 매거진 — 카테고리 필터 · 프롬프트 복사
   순수 JavaScript, 외부 라이브러리 없음
   ========================================================= */
(function () {
  "use strict";

  var LABELS = {
    all: "전체",
    smallbiz: "소상공인 실무",
    portfolio: "취준생 · 포트폴리오",
    dart: "기업 분석 · DART",
    marketing: "데이터 분석 · 마케팅",
    report: "실무 보고서 · 사례",
    ai: "AI 활용 · 가이드"
  };

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2400);
  }

  /* ---------- 복사 ---------- */
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return new Promise(function (resolve, reject) {
          fallbackCopy(text) ? resolve() : reject(new Error("copy failed"));
        });
      });
    }
    return new Promise(function (resolve, reject) {
      fallbackCopy(text) ? resolve() : reject(new Error("copy failed"));
    });
  }

  function handleCopyButton(btn) {
    var text = btn.getAttribute("data-copy-text");
    if (text === null) {
      var targetId = btn.getAttribute("data-copy-target");
      var target = targetId ? document.getElementById(targetId) : null;
      text = target ? target.textContent : "";
    }
    if (!text) return;

    var original = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", original);

    copyText(text).then(function () {
      btn.textContent = "복사됨 ✓";
      btn.classList.add("is-copied");
      showToast("클립보드에 복사했습니다.");
      setTimeout(function () {
        btn.textContent = original;
        btn.classList.remove("is-copied");
      }, 2200);
    }).catch(function () {
      btn.textContent = "직접 선택해 주세요";
      showToast("복사가 차단되었습니다. 프롬프트를 길게 눌러 선택해 주세요.");
      setTimeout(function () { btn.textContent = original; }, 2400);
    });
  }

  /* ---------- 카테고리 필터 ---------- */
  function initFilter() {
    var filterWrap = document.getElementById("mag-filter");
    var grid = document.getElementById("mag-grid");
    if (!filterWrap || !grid) return;

    var buttons = Array.prototype.slice.call(filterWrap.querySelectorAll("[data-filter]"));
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".mag-card[data-cat]"));
    var featured = document.getElementById("mag-featured");
    var countEl = document.getElementById("mag-count");
    var emptyEl = document.getElementById("mag-empty");

    function apply(filter) {
      var shown = 0;

      cards.forEach(function (card) {
        var match = filter === "all" || card.getAttribute("data-cat") === filter;
        card.classList.toggle("is-hidden", !match);
        if (match) shown += 1;
      });

      // 대표 글은 '전체'에서만 보여 목록과 겹치지 않게 합니다.
      if (featured) {
        featured.classList.toggle("is-hidden", filter !== "all");
      }

      if (emptyEl) emptyEl.hidden = shown !== 0;

      if (countEl) {
        var label = LABELS[filter] || "전체";
        countEl.textContent = shown === 0
          ? label + " 아티클은 준비 중입니다"
          : label + " " + shown + "편";
      }

      buttons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === filter ? "true" : "false");
      });

      // 필터를 바꾼 뒤 주소에 상태를 남겨 공유·뒤로가기가 되게 합니다.
      var hash = filter === "all" ? "" : "#" + filter;
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname + hash);
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(btn.getAttribute("data-filter"));
      });
    });

    // 주소에 남은 필터로 시작 (예: magazine.html#dart)
    var initial = (window.location.hash || "").replace("#", "");
    if (LABELS[initial] && initial !== "all") {
      apply(initial);
    }
  }

  /* ---------- 초기화 ---------- */
  function initCopy() {
    Array.prototype.forEach.call(document.querySelectorAll(".copy-btn"), function (btn) {
      btn.addEventListener("click", function () { handleCopyButton(btn); });
    });
  }

  function init() {
    initFilter();
    initCopy();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
