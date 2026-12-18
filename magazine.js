/* =========================================================
   뜰랩 비즈 매거진 — 카테고리 필터 · 프롬프트 복사
   순수 JavaScript, 외부 라이브러리 없음
   ========================================================= */
(function () {
  "use strict";

  var LABELS = {
    all: "전체",
    mentoring: "데이터 분석 멘토링",
    perspective: "데이터 분석가의 시선",
    "ai-guide": "AI 실전 가이드"
  };

  // 2026-12 이전 카테고리 해시로 들어오는 링크 호환용 매핑
  var LEGACY_HASH = {
    smallbiz: "mentoring",
    guide: "mentoring",
    portfolio: "mentoring",
    dart: "mentoring",
    marketing: "all",
    report: "perspective",
    ai: "ai-guide"
  };

  function normalizeText(value) {
    var text = String(value || "");
    if (text.normalize) text = text.normalize("NFC");
    return text.replace(/\s+/g, "").toLowerCase();
  }

  function resolveFilter(key) {
    if (!key) return "all";
    if (LABELS[key] && key !== "all") return key;
    if (Object.prototype.hasOwnProperty.call(LEGACY_HASH, key)) return LEGACY_HASH[key];
    return "all";
  }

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

  /* ---------- 시리즈 필터 · 키워드 검색 ---------- */
  function initFilter() {
    var filterWrap = document.getElementById("mag-filter");
    var grid = document.getElementById("mag-grid");
    if (!filterWrap || !grid) return;

    var buttons = Array.prototype.slice.call(filterWrap.querySelectorAll("[data-filter]"));
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".mag-card[data-cat]"));
    var featured = document.getElementById("mag-featured");
    var countEl = document.getElementById("mag-count");
    var emptyEl = document.getElementById("mag-empty");
    var searchInput = document.getElementById("mag-search");
    var clearBtn = document.getElementById("mag-search-clear");

    // 카드마다 제목(h3)·요약(.mag-card-sum)·태그(.mag-tag)를 합친 검색 색인을 만듭니다.
    cards.forEach(function (card) {
      var titleEl = card.querySelector("h3");
      var sumEl = card.querySelector(".mag-card-sum");
      var tagEl = card.querySelector(".mag-tag");
      card._magIndex = normalizeText(
        (titleEl ? titleEl.textContent : "") + " " +
        (sumEl ? sumEl.textContent : "") + " " +
        (tagEl ? tagEl.textContent : "")
      );
    });

    var state = { filter: "all", query: "" };

    function render(updateHash) {
      var filter = state.filter;
      var query = state.query;
      var rawQuery = searchInput ? searchInput.value.trim() : "";
      var shown = 0;

      cards.forEach(function (card) {
        var catOk = filter === "all" || card.getAttribute("data-cat") === filter;
        var queryOk = !query || card._magIndex.indexOf(query) !== -1;
        var match = catOk && queryOk;
        card.classList.toggle("is-hidden", !match);
        if (match) shown += 1;
      });

      // 대표 글은 '전체'에서 검색어가 비어 있을 때만 보여 목록과 겹치지 않게 합니다.
      var showFeatured = filter === "all" && !query;
      if (featured) featured.classList.toggle("is-hidden", !showFeatured);

      var label = LABELS[filter] || LABELS.all;
      var hasQuery = query !== "";

      if (countEl) {
        if (!hasQuery) {
          countEl.textContent = label + " " + shown + "편";
        } else if (filter === "all") {
          countEl.textContent = "'" + rawQuery + "' 검색 결과 " + shown + "편";
        } else {
          countEl.textContent = label + " · '" + rawQuery + "' " + shown + "편";
        }
      }

      if (emptyEl) {
        emptyEl.hidden = shown !== 0;
        if (shown === 0) {
          if (hasQuery && filter !== "all") {
            emptyEl.textContent = "'" + rawQuery + "'에 해당하는 " + label + " 아티클이 없습니다. 검색어를 바꾸거나 다른 시리즈를 눌러 보세요.";
          } else if (hasQuery) {
            emptyEl.textContent = "'" + rawQuery + "'와 일치하는 아티클이 없습니다. 다른 키워드로 검색해 보세요. (예: 포트폴리오, DART, 리뷰)";
          } else {
            emptyEl.textContent = label + " 아티클은 준비 중입니다. 다른 시리즈를 눌러 보세요.";
          }
        }
      }

      buttons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === filter ? "true" : "false");
      });

      if (clearBtn) clearBtn.hidden = !(searchInput && searchInput.value !== "");

      // 필터를 바꾼 뒤 주소에 상태를 남겨 공유·뒤로가기가 되게 합니다.
      if (updateHash && window.history && window.history.replaceState) {
        var hash = filter === "all" ? "" : "#" + filter;
        window.history.replaceState(null, "", window.location.pathname + hash);
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.filter = btn.getAttribute("data-filter") || "all";
        render(true);
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.query = normalizeText(searchInput.value);
        render(false);
      });
      // type="search"의 네이티브 지우기 버튼·ESC 등에서도 상태를 맞춥니다.
      searchInput.addEventListener("search", function () {
        state.query = normalizeText(searchInput.value);
        render(false);
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener("click", function () {
        searchInput.value = "";
        state.query = "";
        render(false);
        searchInput.focus();
      });
    }

    // 주소에 남은 필터로 시작 (예: magazine.html#mentoring). 이전 해시는 새 시리즈로 매핑합니다.
    var initialRaw = (window.location.hash || "").replace("#", "");
    var initial = resolveFilter(initialRaw);
    state.filter = initial;
    render(Boolean(initialRaw && initialRaw !== initial));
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
