/* 상단 메뉴: 모바일 햄버거 패널을 링크 이동·바깥 클릭·Esc에서 닫습니다. */
(function () {
  var panel = document.querySelector(".nav-mobile");
  if (!panel) return;

  function close() {
    if (panel.hasAttribute("open")) panel.removeAttribute("open");
  }

  panel.addEventListener("click", function (e) {
    if (e.target.closest("a")) close();
  });
  document.addEventListener("click", function (e) {
    if (panel.hasAttribute("open") && !panel.contains(e.target)) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !panel.open) return;
    if (panel.contains(document.activeElement)) panel.querySelector("summary")?.focus();
    close();
  });
  window.addEventListener("hashchange", close);
})();

// The label is a navigation hint only. Access is checked by the server.
(function () {
  const row = document.querySelector('.site-header .header-inner');
  if (!row) return;
  const action = row.querySelector('.header-cta, .nav-mobile');
  let link = row.querySelector('.ddle-account');
  if (!link) {
    link = document.createElement('a');
    link.className = 'ddle-account';
    row.insertBefore(link, action);
  }
  function update() {
    let admin = false;
    try { admin = (localStorage.getItem('ddle-admin-nav') || sessionStorage.getItem('ddle-admin-nav')) === 'active'; } catch {}
    link.textContent = admin ? '관리자' : '로그인';
    link.href = admin ? '/member-admin.html' : '/login.html';
    if (link.pathname === location.pathname) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  update();
  window.addEventListener('pageshow',update);
  window.addEventListener('ddle-account-change',update);
})();

// Older pages share this header script.
document.querySelectorAll('header a[href="/magazine.html"], header a[href="magazine.html"], footer a[href="/magazine.html"], footer a[href="magazine.html"]').forEach(link=>{
  if(link.textContent.trim()==="인사이트")link.textContent="뜰랩 매거진";
});

(function () {
  const path=location.pathname;
  const page=/^\/(magazine|guides|reports)\/[a-z0-9-]+\.html$/.test(path);
  const menu=["/about.html","/magazine.html","/issues.html","/free-reports.html","/data-library.html","/online-courses.html","/solutions.html","/education.html","/consulting.html","/contact.html","/store.html"];
  if(!page&&!menu.includes(path))return;
  const css=document.createElement("link");
  css.rel="stylesheet";css.href="/content-edit.css?v=20261219a";document.head.append(css);
  const script=document.createElement("script");
  script.src="/content-edit.js?v=20261222a";document.head.append(script);
})();

document.querySelectorAll(".site-header .header-inner").forEach(row=>{
  const action=row.querySelector('.header-cta[href="/contact.html"]');
  if(!action)return;
  row.querySelectorAll('.site-nav a[href="/contact.html"]').forEach(link=>link.remove());
});

(function () {
  const menu=[["/about.html","소개"],["/magazine.html","뜰랩 매거진"],["/solutions.html","무료 도구"],["/store.html","뜰랩스토어"],["/reports-data.html","보고서·데이터"],["/online-courses.html","온라인 강의"]];
  const path=location.pathname;
  const section=path.startsWith("/magazine/")||path==="/issues.html"?"/magazine.html"
    :path.startsWith("/reports/")||path==="/free-reports.html"||path==="/data-library.html"?"/reports-data.html"
    :path.startsWith("/guides/")||path==="/quiz.html"?"/solutions.html"
    :path.startsWith("/store/")||path==="/store-1000.html"||path==="/store-10000.html"?"/store.html":"";
  for(const row of document.querySelectorAll(".site-header .header-inner")){
    const desktop=row.querySelector(".site-nav");
    const mobile=row.querySelector(".nav-mobile-panel");
    for(const [panel,items] of [[desktop,menu],[mobile,[...menu,["/contact.html","문의하기"]]]]){
      if(!panel)continue;
      panel.textContent="";
      for(const [href,label] of items){
        const link=document.createElement("a");
        link.href=href;
        link.textContent=label;
        if(path===href)link.setAttribute("aria-current","page");
        else if(section===href)link.setAttribute("aria-current","location");
        panel.append(link);
      }
    }
  }

  // Report and dataset pages share one entry in the site's footer navigation.
  for (const links of document.querySelectorAll('.footer-nav[aria-label="푸터 사이트 메뉴"] .footer-links')) {
    const categoryLinks = Array.from(links.querySelectorAll('a')).filter(link =>
      link.pathname === "/free-reports.html" || link.pathname === "/data-library.html"
    );
    const existing = links.querySelector('a[href="/reports-data.html"]');
    if (!existing && categoryLinks.length) {
      const first = categoryLinks.shift();
      first.href = "/reports-data.html";
      first.textContent = "보고서·데이터";
      first.removeAttribute("aria-current");
      if (section === "/reports-data.html") first.setAttribute("aria-current", "location");
    }
    categoryLinks.forEach(link => link.remove());
  }
})();

// 상세 페이지 공유 버튼(링크 복사 · 공유하기): 이 파일 하나로 share.css·share.js를 불러옵니다.
// magazine·reports·guides·store 상세와 admin 글 템플릿(생성 글은 /magazine/{slug}.html)에만 적용합니다.
(function () {
  const path = location.pathname;
  const detail = /^\/(magazine|reports|guides|store)\/[a-z0-9-]+\.html$/.test(path) || path === "/admin/article-template.html";
  if (!detail) return;
  const v = "20261227a";
  if (!document.querySelector('link[data-ddle-share]')) {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/share.css?v=" + v;
    css.setAttribute("data-ddle-share", "css");
    document.head.append(css);
  }
  if (!document.querySelector('script[data-ddle-share]')) {
    const script = document.createElement("script");
    script.src = "/share.js?v=" + v;
    script.async = true;
    script.setAttribute("data-ddle-share", "js");
    document.head.append(script);
  }
})();

// 푸터 메뉴에 뜰랩스토어 링크를 고르게 넣습니다. (정적 링크가 이미 있으면 건너뜁니다)
(function () {
  const boxes=document.querySelectorAll(".site-footer .footer-links");
  for(const box of boxes){
    if(box.closest(".public-footer"))continue;
    if(box.querySelector('a[href="/store.html"]'))continue;
    const link=document.createElement("a");
    link.href="/store.html";
    link.textContent="뜰랩스토어";
    const magazine=Array.from(box.querySelectorAll("a")).find(a=>/(^|\/)magazine\.html$/.test(a.getAttribute("href")||""));
    if(magazine&&magazine.nextSibling)box.insertBefore(link,magazine.nextSibling);
    else if(magazine)box.append(link);
    else box.prepend(link);
  }
})();
