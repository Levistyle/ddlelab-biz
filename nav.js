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
    if (e.key === "Escape") close();
  });
  window.addEventListener("hashchange", close);
})();
