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
  const menu=[["/about.html","소개"],["/magazine.html","뜰랩 매거진"],["/solutions.html","무료 도구"],["/store.html","뜰랩스토어"],["/free-reports.html","무료보고서"],["/data-library.html","데이터 저장소"],["/online-courses.html","온라인 강의"]];
  const path=location.pathname;
  const section=path.startsWith("/magazine/")||path==="/issues.html"?"/magazine.html"
    :path.startsWith("/reports/case-")?"/data-library.html"
    :path.startsWith("/reports/")?"/free-reports.html"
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
