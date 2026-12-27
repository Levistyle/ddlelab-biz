/* =========================================================
   뜰랩(ddlelab) 상세 페이지 공유 버튼 공통 모듈
   - 링크 복사: canonical URL 복사 (버튼 "복사됨 ✓" 2초 + 토스트, 실패 시 textarea 대체)
   - 공유하기: navigator.share 지원 시 OS 공유 시트,
               미지원(주로 데스크톱) 시 스레드 · X · 링크 복사 팝오버
   - 배치: 히어로 메타 바로 아래(상단) + 댓글 위 또는 본문 끝(하단)
   - GA4: gtag('event', 'share', { method, content_type, item_id })
   nav.js가 magazine · reports · guides · store 상세 페이지와
   admin 글 템플릿(article-template.html)에서만 불러옵니다.
   ========================================================= */
(function () {
  "use strict";
  if (window.__ddleShareInit) return;

  var path = location.pathname;
  var isDetail = /^\/(magazine|reports|guides|store)\/[a-z0-9-]+\.html$/.test(path);
  var isCmsTemplate = path === "/admin/article-template.html";
  if (!isDetail && !isCmsTemplate) return;
  if (document.querySelector("[data-share-group]")) return;
  window.__ddleShareInit = true;

  var TYPE = { magazine: "magazine", reports: "report", guides: "guide", store: "store" };
  var contentType = TYPE[path.split("/")[1]] || "article";

  /* ---------- 공유할 주소·제목·설명 ---------- */
  function canonicalUrl() {
    var link = document.querySelector('link[rel="canonical"]');
    var href = link && link.getAttribute("href");
    if (href && /^https?:\/\//i.test(href) && href.indexOf("{{") === -1) return href;
    return location.origin + path;
  }
  function metaContent(selector) {
    var m = document.querySelector(selector);
    var v = (m && m.getAttribute("content")) || "";
    if (v.indexOf("{{") !== -1) return "";
    return v.replace(/\s+/g, " ").trim();
  }

  var shareUrl = canonicalUrl();
  var shareTitle = document.title || "";
  var shareText = metaContent('meta[name="description"]');

  /* ---------- 아이콘 (얇은 선, 현재 글자색) ---------- */
  var ICON_LINK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M10 13a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 4.9"/>' +
    '<path d="M14 11a5 5 0 0 0-7.1 0L4.5 13.4a5 5 0 0 0 7.1 7.1L13 19.1"/>' +
    "</svg>";
  var ICON_SHARE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/>' +
    '<path d="M8.3 10.7l7.4-4.3M8.3 13.3l7.4 4.3"/>' +
    "</svg>";

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------- GA4 ---------- */
  function track(method) {
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", "share", {
          method: method,
          content_type: contentType,
          item_id: location.pathname
        });
      }
    } catch (e) {}
  }

  /* ---------- 토스트 (기존 .toast와 같은 모양, 페이지마다 따로 만들어 #toast 유무와 무관) ---------- */
  var toastEl = null;
  var toastTimer = null;
  function showToast(message) {
    if (!toastEl) {
      toastEl = el("div", "ddle-share-toast");
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("show");
    }, 2200);
  }

  /* ---------- 복사 ---------- */
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.left = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    ta.parentNode.removeChild(ta);
    return ok;
  }

  function flashCopied(group) {
    var textEl = group.copyBtn.querySelector(".ddle-share-btn-text");
    if (!textEl) return;
    group.copyBtn.classList.add("is-copied");
    textEl.textContent = "복사됨 ✓";
    clearTimeout(group.copyTimer);
    group.copyTimer = setTimeout(function () {
      group.copyBtn.classList.remove("is-copied");
      textEl.textContent = "링크 복사";
    }, 2000);
  }

  function copyLink(group) {
    function done() {
      track("copy_link");
      flashCopied(group);
      showToast("클립보드에 복사했습니다.");
    }
    function fail() {
      showToast("복사가 차단되었습니다. 주소창의 주소를 복사해 주세요.");
    }
    function fallback() {
      if (legacyCopy(shareUrl)) done();
      else fail();
    }
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function" &&
      window.isSecureContext
    ) {
      navigator.clipboard.writeText(shareUrl).then(done, fallback);
    } else {
      fallback();
    }
  }

  /* ---------- 팝오버 (뷰포트 기준 fixed) ---------- */
  var openGroup = null;
  var groupUid = 0;

  function closePop(group) {
    if (!group || group.pop.hidden) return;
    group.pop.hidden = true;
    group.shareBtn.setAttribute("aria-expanded", "false");
    if (openGroup === group) openGroup = null;
  }
  function closeAll(restoreFocus) {
    if (!openGroup) return;
    var group = openGroup;
    closePop(group);
    if (restoreFocus) group.shareBtn.focus();
  }
  function positionPop(group) {
    var r = group.shareBtn.getBoundingClientRect();
    var w = group.pop.offsetWidth;
    var h = group.pop.offsetHeight;
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    // 버튼이 화면 밖으로 스크롤되면 팝오버를 닫는다.
    if (r.bottom < 0 || r.top > vh) {
      closePop(group);
      return;
    }
    var left = Math.max(8, Math.min(r.left, vw - w - 8));
    var top = r.bottom + 6;
    if (top + h > vh - 8 && r.top - 6 - h > 8) top = r.top - 6 - h;
    group.pop.style.left = Math.round(left) + "px";
    group.pop.style.top = Math.round(Math.max(8, top)) + "px";
  }
  function togglePop(group) {
    if (!group.pop.hidden) {
      closePop(group);
      return;
    }
    if (openGroup) closePop(openGroup);
    group.pop.hidden = false;
    group.shareBtn.setAttribute("aria-expanded", "true");
    positionPop(group);
    openGroup = group;
  }

  /* ---------- 공유하기 버튼 동작 ---------- */
  function onShareClick(group) {
    if (typeof navigator.share === "function") {
      var data = { title: shareTitle, url: shareUrl };
      if (shareText) data.text = shareText;
      try {
        navigator.share(data).then(
          function () {
            track("native_share");
          },
          function (err) {
            if (err && err.name === "AbortError") return;
            togglePop(group);
          }
        );
      } catch (e) {
        togglePop(group);
      }
    } else {
      togglePop(group);
    }
  }

  /* ---------- 버튼 묶음 만들기 ---------- */
  function buildGroup(withLabel, dark) {
    groupUid += 1;
    var popId = "ddle-share-pop-" + groupUid;
    var group = el("div", "ddle-share" + (dark ? " ddle-share--dark" : ""));
    group.setAttribute("data-share-group", "");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "공유");
    if (withLabel) group.appendChild(el("span", "ddle-share-label", "공유"));

    var copyBtn = el("button", "ddle-share-btn");
    copyBtn.type = "button";
    copyBtn.setAttribute("data-share-copy", "");
    copyBtn.innerHTML = ICON_LINK + '<span class="ddle-share-btn-text">링크 복사</span>';

    var menu = el("span", "ddle-share-menu");
    var shareBtn = el("button", "ddle-share-btn");
    shareBtn.type = "button";
    shareBtn.setAttribute("data-share-open", "");
    shareBtn.setAttribute("aria-haspopup", "true");
    shareBtn.setAttribute("aria-expanded", "false");
    shareBtn.setAttribute("aria-controls", popId);
    shareBtn.innerHTML = ICON_SHARE + '<span class="ddle-share-btn-text">공유하기</span>';

    var pop = el("div", "ddle-share-pop");
    pop.id = popId;
    pop.setAttribute("role", "menu");
    pop.setAttribute("aria-label", "공유 방법");
    pop.hidden = true;

    var threads = el("a", "ddle-share-item", "스레드에 공유");
    threads.href = "https://www.threads.net/intent/post?text=" + encodeURIComponent(shareTitle + "\n" + shareUrl);
    threads.target = "_blank";
    threads.rel = "noopener noreferrer";
    threads.setAttribute("role", "menuitem");
    threads.setAttribute("data-share-method", "threads");

    var x = el("a", "ddle-share-item", "X에 공유");
    x.href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(shareTitle) + "&url=" + encodeURIComponent(shareUrl);
    x.target = "_blank";
    x.rel = "noopener noreferrer";
    x.setAttribute("role", "menuitem");
    x.setAttribute("data-share-method", "x");

    var popCopy = el("button", "ddle-share-item", "링크 복사");
    popCopy.type = "button";
    popCopy.setAttribute("role", "menuitem");
    popCopy.setAttribute("data-share-copy", "");

    pop.appendChild(threads);
    pop.appendChild(x);
    pop.appendChild(popCopy);
    menu.appendChild(shareBtn);
    // 팝오버는 overflow:hidden인 히어로 밖(body)에 두고 fixed로 위치를 잡는다.
    document.body.appendChild(pop);
    group.appendChild(copyBtn);
    group.appendChild(menu);

    var state = { el: group, copyBtn: copyBtn, shareBtn: shareBtn, pop: pop, copyTimer: null };

    copyBtn.addEventListener("click", function () {
      copyLink(state);
    });
    popCopy.addEventListener("click", function () {
      closePop(state);
      copyLink(state);
    });
    shareBtn.addEventListener("click", function () {
      onShareClick(state);
    });
    threads.addEventListener("click", function () {
      track("threads");
      closePop(state);
    });
    x.addEventListener("click", function () {
      track("x");
      closePop(state);
    });
    return state;
  }

  /* ---------- 상단: 히어로 메타 줄 바로 아래 ---------- */
  function insertTop() {
    var pageMeta = document.querySelector(".page-hero .page-meta") || document.querySelector(".page-meta");
    if (pageMeta) {
      pageMeta.insertAdjacentElement("afterend", buildGroup(true, false).el);
      return true;
    }
    var cmsMeta = document.querySelector(".cms-meta");
    if (cmsMeta) {
      cmsMeta.insertAdjacentElement("afterend", buildGroup(true, false).el);
      return true;
    }
    // 뜰랩스토어 상세: .page-meta가 없어 어두운 히어로의 안내 문구(.store-detail-note) 아래에 붙인다.
    var storeAnchor =
      document.querySelector(".store-detail-hero .store-detail-note") ||
      document.querySelector(".store-detail-note") ||
      document.querySelector(".store-detail-actions") ||
      document.querySelector(".store-detail-hero .sol-hero-lead") ||
      document.querySelector(".store-detail-hero h1") ||
      document.querySelector(".store-detail-page h1");
    if (storeAnchor) {
      var dark = !!storeAnchor.closest(".store-detail-hero, .section-intro");
      storeAnchor.insertAdjacentElement("afterend", buildGroup(true, dark).el);
      return true;
    }
    return false;
  }

  /* ---------- 하단: 댓글 위(없으면 본문 끝·푸터 위) ---------- */
  function buildBottomSection(kind) {
    var isStore = kind === "store";
    var section = el(
      "section",
      "ddle-share-section" +
        (isStore ? " ddle-share-section--store" : kind === "cms" ? " ddle-share-section--cms" : "")
    );
    section.setAttribute("aria-label", isStore ? "이 상품 공유" : "이 글 공유");

    var host = section;
    if (kind !== "cms") {
      var wrap = el("div", isStore ? "wrap" : "wrap wrap-narrow");
      section.appendChild(wrap);
      host = wrap;
    }

    var card = el("div", "ddle-share-card");
    var textBox = el("div", "ddle-share-card-text");
    textBox.appendChild(
      el(
        "p",
        "ddle-share-heading",
        isStore ? "이 상품 정보가 도움이 됐다면 주변에도 공유해 보세요." : "이 글이 도움이 됐다면 주변에도 공유해 보세요."
      )
    );
    textBox.appendChild(el("p", "ddle-share-sub", "링크를 복사하거나 스레드·X로 나눠 볼 수 있어요."));
    card.appendChild(textBox);
    card.appendChild(buildGroup(false, false).el);
    host.appendChild(card);
    return section;
  }

  function insertBottom() {
    var comments = document.querySelector("section.section-comments#comments") || document.getElementById("comments");
    if (comments && comments.parentNode) {
      comments.parentNode.insertBefore(buildBottomSection("article"), comments);
      return true;
    }
    if (path.indexOf("/store/") === 0 || document.body.classList.contains("store-page")) {
      var main = document.querySelector("main");
      if (!main) return false;
      main.appendChild(buildBottomSection("store"));
      return true;
    }
    var cmsBack = document.querySelector(".cms-back");
    if (cmsBack) {
      cmsBack.insertAdjacentElement("afterend", buildBottomSection("cms"));
      return true;
    }
    var article = document.querySelector("main article") || document.querySelector("main");
    if (!article) return false;
    article.appendChild(buildBottomSection("cms"));
    return true;
  }

  /* ---------- 바깥 클릭·Esc·스크롤 시 팝오버 닫기 ---------- */
  document.addEventListener("click", function (e) {
    if (!openGroup) return;
    if (openGroup.pop.contains(e.target) || openGroup.shareBtn.contains(e.target)) return;
    closePop(openGroup);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && openGroup) closeAll(true);
  });
  // 스크롤·창 크기 변화가 나도 팝오버가 버튼을 따라가게 위치만 다시 잡는다(부드러운 스크롤 중 닫히지 않게).
  var rafPending = false;
  function followButton() {
    if (!openGroup || rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      if (openGroup) positionPop(openGroup);
    });
  }
  window.addEventListener("scroll", followButton, true);
  window.addEventListener("resize", followButton);

  insertTop();
  insertBottom();
})();
