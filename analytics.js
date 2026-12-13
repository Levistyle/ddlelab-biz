/* 뜰랩 비즈 — GA4 행동 이벤트 공통 스크립트
   gtag.js(측정 ID G-YQF623C0H5)는 각 페이지 <head>에 있고, 이 파일은 모든 페이지에서 defer로 불러옵니다.
   잡는 이벤트: cta_click · file_download · copy_prompt · diagnosis_complete */
(function () {
  "use strict";

  function track(name, params) {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", name, params || {});
  }
  window.ddlelabTrack = track;

  function closest(el, sel) {
    while (el && el !== document) {
      if (el.nodeType === 1 && el.matches && el.matches(sel)) return el;
      el = el.parentNode;
    }
    return null;
  }

  function label(el) {
    return (el && el.textContent ? el.textContent : "").replace(/\s+/g, " ").trim().slice(0, 60);
  }

  function pathOf(href) {
    try { return new URL(href, location.href).pathname; } catch (e) { return ""; }
  }

  /* GA4 향상된 측정의 자동 '파일 다운로드'는 꺼 두었다(중복 집계 방지). 그래서 이 목록이 다운로드 추적의 기준이다. */
  var FILE_EXT = /\.(pdf|csv|txt|xlsx|xls|docx|doc|pptx|ppt|hwpx|hwp|zip|7z)$/i;
  /* 복사 컨트롤: 매거진·진단(.copy-btn), 사례 보고서(.prompt-copy), 계산기([data-copy]·#loy-copy) */
  var COPY_SEL = ".copy-btn, .prompt-copy, [data-copy], #loy-copy";
  /* 계산기 결과 요약 복사 키 — AI 프롬프트가 아니라 계산 결과 복사로 구분 */
  var CALC_KEYS = { margin: 1, promo: 1, ad: 1, dprice: 1 };

  document.addEventListener("click", function (e) {
    var el = closest(e.target, "a, button");
    if (!el) return;

    var href = (el.getAttribute && el.getAttribute("href")) || "";

    /* 1) AI 프롬프트·진단 결과 복사 버튼 */
    var copyEl = closest(e.target, COPY_SEL);
    if (copyEl && copyEl.tagName === "BUTTON") {
      var target = copyEl.getAttribute("data-copy-target") || copyEl.getAttribute("data-copy") || "";
      var copyValue = copyEl.getAttribute("data-copy-text") || "";
      if (!target && copyValue.indexOf("@") !== -1) {
        /* 이메일 주소 복사는 문의 채널 접점으로 집계 */
        track("cta_click", { cta_type: "email_copy", page_path: location.pathname, link_text: label(copyEl) });
      } else {
        var isResult = !!CALC_KEYS[target] || copyEl.id === "loy-copy";
        track("copy_prompt", {
          page_path: location.pathname,
          copy_type: isResult ? "result" : "prompt",
          prompt_id: target || copyEl.id || copyEl.getAttribute("data-copy-label") || "unknown",
          button_text: label(copyEl)
        });
      }
      return;
    }

    if (el.tagName !== "A" || !href) return;

    /* 2) 상담 CTA — 카카오 오픈채팅, 이메일 문의 */
    if (href.indexOf("open.kakao.com") !== -1) {
      track("cta_click", { cta_type: "kakao", page_path: location.pathname, link_url: href, link_text: label(el) });
      return;
    }
    if (href.indexOf("mailto:") === 0) {
      track("cta_click", { cta_type: "email", page_path: location.pathname, link_text: label(el) });
      return;
    }

    /* 3) 파일 다운로드 — 사례 보고서 PDF, 연습 CSV, 프롬프트 TXT */
    var p = pathOf(href);
    if (FILE_EXT.test(p) || el.hasAttribute("download") || p.indexOf("/files/") !== -1) {
      var name = p.split("/").pop() || "";
      track("file_download", {
        page_path: location.pathname,
        file_name: name,
        file_extension: (name.split(".").pop() || "").toLowerCase(),
        link_url: href
      });
    }
  }, true);

  /* 4) 자가진단 완료 — app.js(소상공인 5문항), portfolio.js(포트폴리오 10기준)가 결과 화면을 그릴 때 보냅니다. */
  document.addEventListener("ddlelab:diagnosis_complete", function (e) {
    var d = (e && e.detail) || {};
    var params = {
      page_path: location.pathname,
      diagnosis_type: d.diagnosis_type || "",
      result_type: d.result_type || ""
    };
    if (typeof d.score === "number") params.score = d.score;
    track("diagnosis_complete", params);
  });
})();
