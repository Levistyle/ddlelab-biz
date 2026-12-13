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

  var FILE_EXT = /\.(pdf|csv|txt|xlsx|zip)$/i;

  document.addEventListener("click", function (e) {
    var el = closest(e.target, "a, button");
    if (!el) return;

    var href = (el.getAttribute && el.getAttribute("href")) || "";

    /* 1) AI 프롬프트·진단 결과 복사 버튼 */
    if (el.tagName === "BUTTON" && el.classList.contains("copy-btn")) {
      var target = el.getAttribute("data-copy-target");
      var copyValue = el.getAttribute("data-copy-text") || "";
      if (target || copyValue.indexOf("@") === -1) {
        track("copy_prompt", {
          page_path: location.pathname,
          prompt_id: target || el.getAttribute("data-copy-label") || "unknown",
          button_text: label(el)
        });
      } else {
        /* 이메일 주소 복사는 문의 채널 접점으로 집계 */
        track("cta_click", { cta_type: "email_copy", page_path: location.pathname, link_text: label(el) });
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
