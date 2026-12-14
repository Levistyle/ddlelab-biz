/* =========================================================
   뜰랩 비즈 — 무료 진단 & 사례 렌더링
   순수 JavaScript, 외부 라이브러리 없음
   ========================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     1. 진단 문항 정의 (점수: 데이터 35 + 리뷰 25 + 매출 20 + 고민 20 = 100)
     --------------------------------------------------------- */
  var QUESTIONS = [
    {
      key: "industry",
      topic: "업종",
      question: "어떤 업종을 운영하고 계신가요?",
      hint: "업종에 따라 먼저 볼 지표가 다릅니다.",
      options: [
        { id: "food", label: "음식점 · 카페", sub: "매장 · 배달 · 포장", points: 0 },
        { id: "online", label: "스마트스토어 · 온라인몰", sub: "상품 판매 · 온라인", points: 0 },
        { id: "beauty", label: "미용 · 뷰티 · 서비스", sub: "예약 · 방문형", points: 0 },
        { id: "edu", label: "학원 · 교육", sub: "수강생 · 회차", points: 0 },
        { id: "retail", label: "기타 매장", sub: "판촉 · 재고", points: 0 }
      ]
    },
    {
      key: "sales",
      topic: "매출 흐름",
      dim: "sales",
      max: 20,
      question: "최근 매출 흐름은 어떤 편인가요?",
      hint: "정확한 수치가 아니어도 괜찮습니다. 체감으로 골라주세요.",
      options: [
        { id: "grow", label: "성장하고 있다", sub: "전보다 꾸준히 늘고 있다", points: 20 },
        { id: "flat", label: "정체되어 있다", sub: "비슷한 수준을 유지하고 있다", points: 15 },
        { id: "uneven", label: "들쭉날쭉하다", sub: "좋은 달과 나쁜 달이 크게 갈린다", points: 11 },
        { id: "down", label: "하락하고 있다", sub: "몇 달째 줄고 있다", points: 8 }
      ]
    },
    {
      key: "data",
      topic: "데이터 기록",
      dim: "data",
      max: 35,
      question: "매출과 고객 데이터를 얼마나 기록하고 있나요?",
      hint: "없어도 괜찮습니다. 지금 상태 그대로 골라주세요.",
      options: [
        { id: "excel", label: "엑셀로 월별 정리", sub: "월별 표로 매출을 정리해 둔다", points: 35 },
        { id: "pos", label: "포스기·배달앱 정산표만", sub: "시스템에 쌓인 내역을 그대로 둔다", points: 25 },
        { id: "reviewOnly", label: "플레이스·리뷰만 가끔 확인", sub: "매출 자체를 따로 보진 않는다", points: 14 },
        { id: "none", label: "거의 없다", sub: "정리는 생각만 하고 있다", points: 5 }
      ]
    },
    {
      key: "review",
      topic: "리뷰 확인",
      dim: "review",
      max: 25,
      question: "리뷰와 고객 반응은 얼마나 확인하나요?",
      hint: "답글을 다는 정도가 아니라 '읽는 주기'를 기준으로 골라주세요.",
      options: [
        { id: "daily", label: "매일 확인한다", sub: "새 리뷰가 붙으면 바로 본다", points: 25 },
        { id: "sometimes", label: "가끔 확인한다", sub: "생각날 때나 주문이 있을 때 본다", points: 15 },
        { id: "drop", label: "별점이 떨어질 때만", sub: "평소에는 잘 보지 않는다", points: 6 }
      ]
    },
    {
      key: "pain",
      topic: "가장 큰 고민",
      dim: "pain",
      max: 20,
      question: "지금 가장 답답한 고민은 무엇인가요?",
      hint: "진단 결과의 액션과 프롬프트가 이 답에 맞춰 만들어집니다.",
      options: [
        { id: "regulars", label: "단골이 줄어드는 느낌", sub: "예전 얼굴이 보이지 않는다", points: 20 },
        { id: "discount", label: "할인·이벤트 효과를 모르겠다", sub: "해도 매출이 안 늘거나 줄어든다", points: 17 },
        { id: "reviewFix", label: "리뷰에서 뭘 고쳐야 할지 모르겠다", sub: "별점은 괜찮은데 뜨는 문장이 있다", points: 18 },
        { id: "timeCost", label: "숫자 정리에 시간이 너무 오래 걸린다", sub: "정리하다 지쳐서 원칙이 없다", points: 15 }
      ]
    }
  ];

  /* 진단 유형 */
  var TYPES = {
    growth: {
      name: "데이터 기반 성장형",
      desc: "지금 가진 자료를 비교 기준으로 쓰고 있습니다. 다음 단계는 채널별 손익과 재방문처럼 한 단계 더 깊은 숫자를 보는 것입니다."
    },
    foundation: {
      name: "기초 세팅 필요형",
      desc: "기록과 리뷰 확인이 거의 없는 상태입니다. 거창한 시스템보다 이번 달 숫자 한 장과 리뷰 10분 루틴부터 시작하는 편이 빠릅니다."
    },
    dataLatent: {
      name: "데이터 잠재형",
      desc: "고객 반응은 어느 정도 보고 있지만, 매출 숫자는 정리되어 있지 않습니다. 리뷰에서 느낀 문제를 숫자로 확인하는 순간 개선 속도가 달라집니다."
    },
    reviewNeglect: {
      name: "리뷰 방치 주의형",
      desc: "매출 기록은 갖춰져 있는데 고객의 말이 분석에 들어오지 않고 있습니다. 최근 90일 리뷰만 모아도 원인이 보이기 시작합니다."
    },
    volatile: {
      name: "매출 기복 점검형",
      desc: "기록과 리뷰는 일부 있는데 매출 변동의 이유를 아직 설명하지 못하고 있습니다. 요일·채널·객단가로 나눠 어디서 흔들리는지 확인할 차례입니다."
    },
    tuneup: {
      name: "정비 단계형",
      desc: "기본은 되어 있지만 기록과 리뷰가 습관으로 굳지 않았습니다. 매주 같은 요일 30분, 매출·주문 수·리뷰 수 세 항목만 같은 표에 적는 루틴이 다음 과제입니다. 한 달 뒤 이 세 숫자의 방향이 같으면 지금 방식이 맞습니다."
    }
  };

  /* ---------------------------------------------------------
     2. 개선 액션 라이브러리
     --------------------------------------------------------- */
  var DATA_ACTIONS = {
    none: {
      badge: "오늘",
      title: "지난달 매출을 종이 한 장에 옮겨 적기",
      why: "기록이 없으면 어떤 변화도 비교할 수 없습니다. 첫 장이 기준점이 됩니다.",
      how: "포스기와 배달앱 정산 화면에서 지난달 일별 매출과 주문 수만 캡처해 한 파일에 모으십시오. 형식은 엑셀이든 메모장이든 상관없습니다."
    },
    reviewOnly: {
      badge: "오늘",
      title: "정산표에서 '일자·채널·금액' 세 열만 뽑기",
      why: "리뷰는 고객의 말이고, 매출은 숫자입니다. 지금은 숫자 쪽이 비어 있습니다.",
      how: "포스기와 배달앱 정산 내역을 각각 내려받아 일자·채널·주문 수·매출·할인액 열만 남긴 '분석용 시트'를 만드십시오. 원본은 그대로 둡니다."
    },
    pos: {
      badge: "오늘",
      title: "포스기 정산표를 '요일 × 시간대'로 한 번 펼쳐보기",
      why: "총매출만 보면 언제 손님이 오는지 보이지 않습니다.",
      how: "지난 4주 일별 매출을 요일별로 묶어 평균을 내고, 매장과 배달을 나눠 비교하십시오. 엑셀 피벗테이블이면 5분이면 됩니다.",
      link: { href: "magazine/store-sales-drop-diagnosis.html#axis2", label: "객수·객단가로 나눠 보는 법 →" }
    },
    excel: {
      badge: "이번 주",
      title: "월별 정리표에 '주문 수·객단가·할인액' 열 추가하기",
      why: "매출 총액만으로는 손님이 줄었는지 단가가 올랐는지 구분되지 않습니다.",
      how: "이미 만든 월별 표에 주문 수와 할인액 열을 넣고, 매출을 주문 수로 나눠 객단가를 계산하십시오. 다음 달부터 같은 형식으로 쌓으면 비교가 시작됩니다.",
      link: { href: "margin-calculator.html#calculator", label: "건당 얼마 남는지 계산기로 확인 →" }
    }
  };

  var REVIEW_ACTIONS = {
    drop: {
      badge: "이번 주",
      title: "최근 90일 리뷰만 모아 불만 키워드 5개 뽑기",
      why: "별점 평균은 최근 변화를 가립니다. 최근 리뷰만 따로 봐야 원인이 보입니다.",
      how: "네이버 플레이스와 배달앱 리뷰를 최근 90일치만 복사해 한 파일로 모으고, '대기·응대·양·가격·포장' 중 반복되는 단어를 세어보십시오.",
      link: { href: "guides/restaurant-cafe-review-profit.html", label: "리뷰를 개선 행동으로 바꾸는 4주 점검표 →" }
    },
    sometimes: {
      badge: "이번 주",
      title: "리뷰 확인 요일과 시간을 정해 10분 루틴 만들기",
      why: "가끔 보는 리뷰는 문제가 커진 뒤에야 눈에 들어옵니다.",
      how: "매주 같은 요일, 같은 시간에 10분을 정하고 새 리뷰와 별점 변화만 확인하십시오. 답글은 그 자리에서 한두 개만 달아도 충분합니다."
    },
    daily: {
      badge: "이번 주",
      title: "리뷰 답변을 '개선 기록'으로 남기기",
      why: "매일 보고 있다면 다음 단계는 답변을 바꾸는 행동과 연결하는 것입니다.",
      how: "답글을 쓰면서 '다음에 바꿀 것'을 한 줄로 적어 두십시오. 한 달 뒤 같은 문장이 반복되면 그게 우선순위입니다."
    }
  };

  var SALES_ACTIONS = {
    down: {
      badge: "이번 달",
      title: "최근 3개월 매출을 채널별로 나눠 어디서 빠졌는지 보기",
      why: "전체 매출 하락은 한 채널의 급감이나 객단가 변화에서 시작되는 경우가 많습니다.",
      how: "매장·배달앱·온라인몰(있다면) 매출과 주문 수를 월별로 나눠 비교하고, 줄어든 쪽이 주문 수인지 객단가인지 확인하십시오.",
      link: { href: "magazine/store-sales-drop-diagnosis.html", label: "상권·매장·채널 3축으로 원인 가르기 →" }
    },
    uneven: {
      badge: "이번 달",
      title: "요일·시간대별 매출 편차를 표로 확인하기",
      why: "들쭉날쭉함은 대개 특정 요일과 시간대에 몰려 있습니다.",
      how: "지난 4~8주 일별 매출을 요일 평균으로 바꿔 가장 낮은 두 요일을 찾고, 그 요일에 무엇이 있었는지 메모하십시오.",
      link: { href: "magazine/store-sales-drop-diagnosis.html#axis2", label: "기복을 객수·객단가로 나눠 보기 →" }
    },
    flat: {
      badge: "이번 달",
      title: "정체 구간의 '신규 vs 재방문' 비율 확인하기",
      why: "매출이 그대로여도 손님 구성이 바뀌면 곧 하락으로 이어질 수 있습니다.",
      how: "쿠폰·적립·예약 이력에서 같은 고객을 알아볼 수 있는 범위를 확인하고, 이번 달 주문 중 재방문 비율을 계산해 보십시오. 자료가 없으면 '확인 불가'로 두고 필요한 데이터 목록에 넣습니다.",
      link: { href: "loyalty-calculator.html", label: "단골 수와 새는 구간 계산하기 →" }
    },
    grow: {
      badge: "이번 달",
      title: "성장 중인 채널과 아닌 채널의 비용 대비 매출 비교",
      why: "성장 중일 때가 어디에 집중할지 정하기 가장 좋은 시점입니다.",
      how: "채널별 매출에서 수수료·광고비·할인액을 빼 순매출을 계산하십시오. 배달앱 중개수수료는 요금제의 요율에 부가세 10%가 별도로 붙으니 요율×1.1로 잡고(6.8% → 7.48%), 정산서의 '수수료 기준금액'이 할인 전 판매가인지 할인 후 결제금액인지 확인하십시오. 같은 비용을 썼을 때 더 많이 남는 채널이 다음 분기의 집중 대상입니다.",
      link: { href: "margin-calculator.html#calculator", label: "탭 1 건당 실수령 마진으로 채널 비교 →" }
    }
  };

  var PAIN_ACTIONS = {
    regulars: {
      badge: "이번 주",
      title: "단골을 셀 수 있는 기준 하나 정하기",
      why: "단골이 줄었다는 느낌은 기준이 있어야 숫자로 확인됩니다.",
      how: "'한 달에 2회 이상 방문한 고객'처럼 기준을 정하고, 쿠폰·적립·예약 데이터에서 셀 수 있는지 확인하십시오. 셀 수 없다면 다음 달부터 기록할 항목으로 정하면 됩니다.",
      link: { href: "loyalty-calculator.html", label: "재방문·충성도 계산기 열기 →" }
    },
    discount: {
      badge: "이번 주",
      title: "할인 행사 전후 3주를 같은 기준으로 비교하기",
      why: "행사 매출은 할인액을 빼야 실제 성과가 보입니다.",
      how: "행사 3주 전·행사 기간·행사 3주 후의 주문 수, 객단가, 할인액을 나란히 놓으십시오. 할인액이 매출에 포함되어 있는지 먼저 확인해야 합니다.",
      link: { href: "margin-calculator.html#calculator", label: "탭 2 프로모션 참여 판별로 확인 →" }
    },
    reviewFix: {
      badge: "이번 주",
      title: "리뷰를 '다시 온 이유'와 '안 온 이유'로 나눠 읽기",
      why: "무엇을 고쳐야 할지는 리뷰 안에 이미 적혀 있습니다.",
      how: "최근 리뷰 30건을 두 칸으로 나눠 분류하고, '안 온 이유' 칸에서 반복되는 표현 두 개만 골라 이번 달에 하나를 바꾸십시오.",
      link: { href: "guides/restaurant-cafe-review-profit.html", label: "리뷰 3~4점만 모아 읽는 법 →" }
    },
    timeCost: {
      badge: "오늘",
      title: "매주 월요일 30분 '숫자 정리' 시간 고정하기",
      why: "정리 시간이 길어지는 이유는 대개 범위를 정하지 않았기 때문입니다.",
      how: "정리할 항목을 세 개(매출, 주문 수, 리뷰 수)로 제한하고 같은 시간에 같은 표에 적으십시오. 나머지는 그 표에서 파생됩니다."
    }
  };

  var INDUSTRY_ACTIONS = {
    food: {
      badge: "이번 주",
      title: "메뉴별 판매량과 원가를 한 표에 놓기",
      why: "매출이 좋아도 남는 메뉴가 다른 경우가 많습니다.",
      how: "지난달 주문 내역에서 메뉴별 판매 수량과 판매 단가를 뽑고, 원가를 아는 메뉴부터 마진을 계산하십시오. 배달 주문은 수수료를 비용 열로 넣습니다.",
      link: { href: "margin-calculator.html#calculator", label: "수수료·배달비 빼고 남는 돈 계산 →" }
    },
    online: {
      badge: "이번 주",
      title: "상품별 '조회 → 장바구니 → 구매' 전환 확인하기",
      why: "매출이 정체일 때 어디서 이탈하는지에 따라 처방이 달라집니다.",
      how: "스마트스토어 판매·유입 분석에서 상품별 조회 수, 장바구니 수, 구매 수를 나란히 놓고 전환이 낮은 단계를 찾으십시오. 광고를 늘리기 전에 할 일입니다.",
      link: { href: "reports/case-01-ecommerce.html", label: "광고로 매출 늘렸는데 남는 돈이 준 사례 →" }
    },
    beauty: {
      badge: "이번 주",
      title: "고객별 재방문 주기 계산하기",
      why: "뷰티·서비스 업종은 재방문 간격이 매출을 가장 크게 좌우합니다.",
      how: "예약·시술 기록에서 고객별 마지막 방문일과 평균 방문 간격을 계산하고, 간격이 평소보다 길어진 고객 수를 세어보십시오. 이름과 연락처는 빼고 고객 번호만 쓰면 됩니다.",
      link: { href: "loyalty-calculator.html", label: "재방문·층성도로 바꿔 보기 →" }
    },
    edu: {
      badge: "이번 주",
      title: "등록·재등록·종료를 월별로 나눠 보기",
      why: "학원·교육은 신규 등록보다 재등록률이 수익을 크게 좌우합니다.",
      how: "수강생 명단에서 이번 달 신규 등록, 재등록, 종료 인원을 세고 최근 6개월 추이를 표로 만드십시오. 이름은 빼고 번호만 남깁니다."
    },
    retail: {
      badge: "이번 주",
      title: "상품별 판매량과 재고를 함께 보기",
      why: "매출만 보면 팔리지 않는 재고가 숨어 있습니다.",
      how: "상품별 판매 수량과 현재 재고를 한 표에 놓고, 재고가 오래 남는 상품부터 확인하십시오. 매출 상위 상품과 재고 상위 상품은 대개 다릅니다."
    }
  };

  /* ---------------------------------------------------------
     3. 상태
     --------------------------------------------------------- */
  var state = {
    step: 0,
    answers: {},
    filter: "전체",
    lastFocus: null
  };

  var el = {
    quiz: document.getElementById("quiz"),
    quizBody: document.getElementById("quiz-body"),
    quizCount: document.getElementById("quiz-count"),
    quizTopic: document.getElementById("quiz-topic"),
    progress: document.getElementById("quiz-progress"),
    progressBar: document.getElementById("quiz-progress-bar"),
    back: document.getElementById("quiz-back"),
    result: document.getElementById("result"),
    filters: document.getElementById("case-filters"),
    caseGrid: document.getElementById("case-grid"),
    modal: document.getElementById("case-modal"),
    modalCategory: document.getElementById("modal-category"),
    modalMeta: document.getElementById("modal-meta"),
    modalTitle: document.getElementById("modal-title"),
    modalBody: document.getElementById("modal-body"),
    toast: document.getElementById("toast")
  };

  /* ---------------------------------------------------------
     4. 유틸
     --------------------------------------------------------- */
  function svgIcon(path, size) {
    return '<svg width="' + (size || 14) + '" height="' + (size || 14) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
  }

  var CHECK_ICON = svgIcon('<path d="M20 6 9 17l-5-5"/>', 13);

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  var toastTimer = null;
  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove("show");
    }, 2200);
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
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
    var original = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", original);

    copyText(text).then(function () {
      btn.textContent = "복사됨 ✓";
      btn.classList.add("is-copied");
      showToast("클립보드에 복사했습니다.");
      setTimeout(function () {
        btn.textContent = original;
        btn.classList.remove("is-copied");
      }, 2000);
    }).catch(function () {
      showToast("복사하지 못했습니다. 내용을 길게 눌러 직접 복사해 주세요.");
    });
  }

  /* ---------------------------------------------------------
     5. 진단 렌더링
     --------------------------------------------------------- */
  function renderQuestion() {
    var q = QUESTIONS[state.step];
    var selected = state.answers[q.key];
    var html = "";

    html += '<div class="quiz-enter">';
    html += '<h3 class="quiz-question">' + escapeHtml(q.question) + "</h3>";
    html += '<p class="quiz-hint">' + escapeHtml(q.hint) + "</p>";
    html += '<div class="quiz-options" role="group" aria-label="' + escapeHtml(q.question) + '">';

    q.options.forEach(function (opt, i) {
      var pressed = selected && selected.id === opt.id;
      html += '<button type="button" class="option" role="button" aria-pressed="' + (pressed ? "true" : "false") +
        '" data-option-id="' + escapeHtml(opt.id) + '">' +
        '<span class="option-letter" aria-hidden="true">' + String.fromCharCode(65 + i) + "</span>" +
        '<span class="option-text">' + escapeHtml(opt.label) +
        (opt.sub ? '<span class="option-sub">' + escapeHtml(opt.sub) + "</span>" : "") +
        "</span>" +
        '<span class="option-check" aria-hidden="true">' + CHECK_ICON + "</span>" +
        "</button>";
    });

    html += "</div></div>";
    el.quizBody.innerHTML = html;

    el.quizCount.textContent = (state.step + 1) + " / " + QUESTIONS.length;
    el.quizTopic.textContent = q.topic;
    var pct = Math.round((state.step / QUESTIONS.length) * 100);
    el.progressBar.style.width = pct + "%";
    el.progress.setAttribute("aria-valuenow", String(pct));
    el.back.disabled = state.step === 0;

    Array.prototype.forEach.call(el.quizBody.querySelectorAll(".option"), function (btn) {
      btn.addEventListener("click", function () {
        var opt = q.options.filter(function (o) { return o.id === btn.getAttribute("data-option-id"); })[0];
        if (!opt) return;
        state.answers[q.key] = opt;
        Array.prototype.forEach.call(el.quizBody.querySelectorAll(".option"), function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        el.progressBar.style.width = Math.round(((state.step + 1) / QUESTIONS.length) * 100) + "%";

        setTimeout(function () {
          if (state.step < QUESTIONS.length - 1) {
            state.step += 1;
            renderQuestion();
          } else {
            renderAnalyzing();
          }
        }, 240);
      });
    });
  }

  function renderAnalyzing() {
    el.quizBody.innerHTML =
      '<div class="quiz-enter analyzing">' +
      '<p class="quiz-question">진단 결과를 정리하고 있습니다</p>' +
      '<p class="quiz-hint">입력하신 내용에 맞춰 액션과 프롬프트를 만드는 중입니다.</p>' +
      '<div class="analyzing-dots" aria-hidden="true"><span></span><span></span><span></span></div>' +
      "</div>";
    el.quizCount.textContent = QUESTIONS.length + " / " + QUESTIONS.length;
    el.quizTopic.textContent = "결과 정리";
    el.progressBar.style.width = "100%";
    el.progress.setAttribute("aria-valuenow", "100");
    el.back.disabled = true;

    setTimeout(function () {
      showResult();
    }, 900);
  }

  /* ---------------------------------------------------------
     6. 점수 계산 · 결과
     --------------------------------------------------------- */
  function calculate() {
    var scores = { data: 0, review: 0, sales: 0, pain: 0 };
    var max = { data: 35, review: 25, sales: 20, pain: 20 };

    QUESTIONS.forEach(function (q) {
      if (!q.dim) return;
      var a = state.answers[q.key];
      if (a) scores[q.dim] = a.points;
    });

    var total = scores.data + scores.review + scores.sales + scores.pain;

    var typeKey;
    if (total >= 80) typeKey = "growth";
    else if (scores.data <= 14 && scores.review <= 15) typeKey = "foundation";
    else if (scores.data <= 14) typeKey = "dataLatent";
    else if (scores.review <= 10) typeKey = "reviewNeglect";
    else if (scores.sales <= 11) typeKey = "volatile";
    else typeKey = "tuneup";

    var gaps = [
      { dim: "data", ratio: (max.data - scores.data) / max.data },
      { dim: "review", ratio: (max.review - scores.review) / max.review },
      { dim: "sales", ratio: (max.sales - scores.sales) / max.sales }
    ].sort(function (a, b) { return b.ratio - a.ratio; });

    return {
      scores: scores,
      max: max,
      total: total,
      type: TYPES[typeKey],
      weakest: gaps[0].dim
    };
  }

  function buildActions() {
    var a = state.answers;
    var r = calculate();
    var first;

    if (r.weakest === "data") first = DATA_ACTIONS[a.data.id];
    else if (r.weakest === "review") first = REVIEW_ACTIONS[a.review.id];
    else first = SALES_ACTIONS[a.sales.id];

    return [first, PAIN_ACTIONS[a.pain.id], INDUSTRY_ACTIONS[a.industry.id]];
  }

  function buildPrompt(type, total) {
    var a = state.answers;
    var lines = [];

    lines.push("너는 소상공인 매장의 매출·리뷰 데이터를 함께 보는 데이터 분석 파트너야.");
    lines.push("");
    lines.push("아래는 우리 가게의 현재 상황이야.");
    lines.push("- 업종: " + a.industry.label);
    lines.push("- 최근 매출 흐름: " + a.sales.label);
    lines.push("- 현재 기록·관리 중인 자료: " + a.data.label);
    lines.push("- 리뷰·고객 반응 확인: " + a.review.label);
    lines.push("- 가장 답답한 점: " + a.pain.label);
    lines.push("");
    lines.push("이 정보를 바탕으로 다음 순서로 도와줘.");
    lines.push("1. 지금 내 상황에서 가장 먼저 확인해야 할 숫자 3개와, 그 이유를 한 줄씩 설명해 줘.");
    lines.push("2. 그 숫자를 만들려면 지금 있는 자료(정산표, 리뷰 등)에서 어떤 열과 항목을 뽑아야 하는지 표로 정리해 줘.");
    lines.push("3. 이번 주에 혼자 할 수 있는 30분짜리 작업 3개를 순서대로 알려 줘.");
    lines.push("4. 다음 달에 결과를 비교할 수 있도록, 지금부터 기록해 둘 측정 지표를 정해 줘.");
    lines.push("");
    lines.push("조건:");
    lines.push("- 일반론 대신 우리 업종(" + a.industry.label + ")을 기준으로 구체적으로 답해 줘.");
    lines.push("- 숫자를 지어내지 말고, 내가 준 자료에 없는 값은 '자료 필요'라고 표시해 줘.");
    lines.push("- 표는 복사해서 엑셀에 붙여넣을 수 있는 형태로 만들어 줘.");
    lines.push("");
    lines.push("(자료가 있으면 이 아래에 붙여넣어 줘. 고객 이름·연락처·주소·카드 정보는 지운 뒤 넣을게.)");

    return lines.join("\n");
  }

  function showResult() {
    var r = calculate();
    var actions = buildActions();
    var prompt = buildPrompt(r.type, r.total);
    var salesId = state.answers.sales ? state.answers.sales.id : "";
    var nextHtml = (salesId === "down" || salesId === "uneven")
      ? '<p class="result-next"><b>매출이 빠졌다면 광고부터 켜기 전에.</b> 동네 상권(소상공인365) 증감률과 우리 매장 객수·객단가, 채널별 실마진을 같은 기간으로 나란히 놓으면 원인이 밖에 있는지 안에 있는지 갈립니다. <a href="magazine/store-sales-drop-diagnosis.html">3축 진단 순서 보기 →</a></p>'
      : "";
    var C = 2 * Math.PI * 68;
    var offset = C * (1 - r.total / 100);
    var ringClass = r.total >= 80 ? "is-high" : r.total >= 55 ? "is-mid" : "is-low";

    var mailSubject = encodeURIComponent("[무료진단 결과] " + r.type.name + " " + r.total + "점");
    var mailBody = encodeURIComponent(
      "안녕하세요. 무료 진단 결과를 가지고 상담을 문의드립니다.\n\n" +
      "- 진단 유형: " + r.type.name + "\n" +
      "- 종합 점수: " + r.total + "점 / 100\n" +
      "- 업종: " + state.answers.industry.label + "\n" +
      "- 가장 답답한 점: " + state.answers.pain.label + "\n\n" +
      "가능한 상담 시간대를 알려주시면 맞춰 보겠습니다."
    );

    var bars = [
      { label: "데이터 기록", score: r.scores.data, max: r.max.data },
      { label: "리뷰 관리", score: r.scores.review, max: r.max.review },
      { label: "매출 흐름", score: r.scores.sales, max: r.max.sales }
    ].map(function (b) {
      return '<li><div class="result-bar-head"><span>' + b.label + "</span><em>" + b.score + " / " + b.max +
        '</em></div><div class="bar"><i style="width:' + Math.round((b.score / b.max) * 100) + '%"></i></div></li>';
    }).join("");

    var actionsHtml = actions.map(function (act) {
      return '<li class="action-item">' +
        '<span class="action-badge">' + escapeHtml(act.badge) + "</span>" +
        '<div class="action-body">' +
        "<h4>" + escapeHtml(act.title) + "</h4>" +
        '<p class="action-why">' + escapeHtml(act.why) + "</p>" +
        '<p class="action-how">' + escapeHtml(act.how) + "</p>" +
        (act.link ? '<a class="action-link" href="' + act.link.href + '">' + escapeHtml(act.link.label) + "</a>" : "") +
        "</div></li>";
    }).join("");

    el.result.innerHTML =
      '<div class="result-card">' +
        '<div class="result-head">' +
          '<div class="result-score">' +
            '<div class="score-ring ' + ringClass + '">' +
              '<svg viewBox="0 0 160 160" role="img" aria-label="종합 점수 ' + r.total + '점">' +
                '<circle cx="80" cy="80" r="68" fill="none" stroke="#eaf0ec" stroke-width="12"/>' +
                '<circle class="ring-fg" cx="80" cy="80" r="68" fill="none" stroke-width="12" ' +
                  'stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" ' +
                  'transform="rotate(-90 80 80)"/>' +
              "</svg>" +
              '<div class="score-value"><strong>' + r.total + "</strong><span>/ 100</span></div>" +
            "</div>" +
            '<span class="result-badge">' + escapeHtml(r.type.name) + "</span>" +
          "</div>" +
          '<div class="result-summary">' +
            '<p class="eyebrow">진단 결과</p>' +
            "<h2>지금은 <em>" + escapeHtml(r.type.name) + "</em>입니다</h2>" +
            '<p class="result-desc">' + escapeHtml(r.type.desc) + "</p>" +
            '<ul class="result-bars">' + bars + "</ul>" +
          "</div>" +
        "</div>" +

        '<div class="result-actions">' +
          "<h3>지금 가장 시급한 개선 액션 3가지</h3>" +
          "<p>선택하신 답변에서 가장 약한 부분과 고민에 맞춰 골랐습니다.</p>" +
          '<ol class="action-list">' + actionsHtml + "</ol>" +
          nextHtml +
        "</div>" +

        '<div class="prompt-block">' +
          '<div class="prompt-head">' +
            "<div><h3>바로 붙여넣는 맞춤 AI 프롬프트</h3>" +
            "<p>챗GPT·제미나이 등 어떤 AI에 넣어도 됩니다. 아래 내용을 복사해 새 대화에 붙여넣으세요.</p></div>" +
          "</div>" +
          '<div class="prompt-panel">' +
            '<pre class="prompt-text" id="result-prompt">' + escapeHtml(prompt) + "</pre>" +
            '<div class="prompt-byline">' +
              "<span>진단 결과에 맞춰 자동으로 작성되었습니다.</span>" +
              '<button type="button" class="copy-btn copy-btn-light" data-copy-target="result-prompt">프롬프트 복사</button>' +
            "</div>" +
          "</div>" +
          '<p class="prompt-privacy">고객 이름·연락처·상세 주소·카드 정보는 지우고 붙여넣으세요. 매출표는 필요한 열만 남긴 복사본을 쓰는 편이 안전합니다.</p>' +
        "</div>" +

        '<div class="result-cta">' +
          "<h3>이 결과를 가지고 1시간 상담을 받아보세요</h3>" +
          "<p>20,000원 · 온라인 비대면 1시간. 지금 상태와 보유 자료를 함께 보고 다음 순서를 정리합니다.</p>" +
          '<div class="cta-row">' +
            '<a class="btn btn-primary" href="https://open.kakao.com/o/shuRn7Zi" target="_blank" rel="noopener">카카오톡으로 상담 신청</a>' +
            '<a class="btn btn-ghost" href="mailto:datapd@ddlelab.com?subject=' + mailSubject + "&body=" + mailBody + '">이메일로 문의</a>' +
            '<button type="button" class="btn btn-text" id="restart-quiz">다시 진단하기</button>' +
          "</div>" +
          '<p class="result-secondary">3회 세팅 패키지(150,000원)와 분석 대행(50만~100만 원대)은 <a href="/consulting.html#packages">가격·산출물 비교</a>에서 확인하실 수 있습니다. 배달앱 수수료·할인을 빼고 한 건에 얼마 남는지 계산하려면 <a href="margin-calculator.html#calculator">마진 계산기(4종)</a>를 먼저 써 보세요. 매출이 왜 빠졌는지 원인부터 가르고 싶다면 <a href="magazine/store-sales-drop-diagnosis.html">매출 하락 3축 진단</a>이 순서를 잡아 줍니다.</p>' +
        "</div>" +
      "</div>";

    el.quiz.hidden = true;
    el.result.hidden = false;

    // GA4: 자가진단 완료 이벤트 (analytics.js가 cta_click·file_download 등과 함께 수집)
    try {
      document.dispatchEvent(new CustomEvent("ddlelab:diagnosis_complete", {
        detail: { diagnosis_type: "소상공인 5문항 무료 진단", result_type: r.type.name, score: r.total }
      }));
    } catch (err) {}

    // 점수 링 애니메이션
    requestAnimationFrame(function () {
      var ring = el.result.querySelector(".ring-fg");
      if (ring) {
        requestAnimationFrame(function () {
          ring.style.strokeDashoffset = offset.toFixed(1);
        });
      }
    });

    // 복사 버튼
    Array.prototype.forEach.call(el.result.querySelectorAll(".copy-btn"), function (btn) {
      btn.addEventListener("click", function () { handleCopyButton(btn); });
    });

    var restart = document.getElementById("restart-quiz");
    if (restart) {
      restart.addEventListener("click", function () {
        el.result.hidden = true;
        el.result.innerHTML = "";
        el.quiz.hidden = false;
        state.step = 0;
        state.answers = {};
        renderQuestion();
        el.quiz.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }

    el.result.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------------------------------------------------------
     7. 사례 & 인사이트
     --------------------------------------------------------- */
  function getInsights() {
    return Array.isArray(window.INSIGHTS) ? window.INSIGHTS.slice() : [];
  }

  function formatDate(iso) {
    if (!iso) return "";
    var p = String(iso).split("-");
    return p.length === 3 ? p[0] + "." + p[1] + "." + p[2] : iso;
  }

  function renderFilters() {
    var items = getInsights();
    var cats = ["전체"];
    items.forEach(function (item) {
      if (item.category && cats.indexOf(item.category) === -1) cats.push(item.category);
    });

    el.filters.innerHTML = cats.map(function (cat) {
      return '<button type="button" class="chip" aria-pressed="' + (state.filter === cat ? "true" : "false") +
        '" data-filter="' + escapeHtml(cat) + '">' + escapeHtml(cat) + "</button>";
    }).join("");

    Array.prototype.forEach.call(el.filters.querySelectorAll(".chip"), function (btn) {
      btn.addEventListener("click", function () {
        state.filter = btn.getAttribute("data-filter");
        renderFilters();
        renderCases();
      });
    });
  }

  function renderCases() {
    var items = getInsights().sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });

    if (state.filter !== "전체") {
      items = items.filter(function (i) { return i.category === state.filter; });
    }

    if (!items.length) {
      el.caseGrid.innerHTML = '<p class="case-empty">아직 이 분류의 글이 없습니다.</p>';
      return;
    }

    el.caseGrid.innerHTML = items.map(function (item) {
      return '<button type="button" class="case-card" data-case-id="' + escapeHtml(item.id) + '">' +
        '<div class="case-top">' +
          '<span class="chip chip-static">' + escapeHtml(item.category || "인사이트") + "</span>" +
          '<span class="case-time">' + formatDate(item.date) + " · " + (item.readMinutes || 3) + "분</span>" +
        "</div>" +
        "<h3>" + escapeHtml(item.title) + "</h3>" +
        '<p class="case-summary">' + escapeHtml(item.summary) + "</p>" +
        '<div class="case-foot"><span>전체 읽기</span><span class="arrow" aria-hidden="true">→</span></div>' +
        "</button>";
    }).join("");

    Array.prototype.forEach.call(el.caseGrid.querySelectorAll(".case-card"), function (card) {
      card.addEventListener("click", function () {
        openCase(card.getAttribute("data-case-id"));
      });
    });
  }

  function openCase(id) {
    var item = getInsights().filter(function (i) { return i.id === id; })[0];
    if (!item) return;

    state.lastFocus = document.activeElement;
    el.modalCategory.textContent = item.category || "인사이트";
    el.modalMeta.textContent = formatDate(item.date) + " · " + (item.readMinutes || 3) + "분 읽기";
    el.modalTitle.textContent = item.title;

    var html = "";
    if (item.summary) html += '<p class="modal-summary">' + escapeHtml(item.summary) + "</p>";
    if (item.points && item.points.length) {
      html += '<div class="modal-points"><h3>핵심 포인트</h3><ul>' +
        item.points.map(function (p) { return "<li>" + escapeHtml(p) + "</li>"; }).join("") +
        "</ul></div>";
    }
    if (item.body && item.body.length) {
      html += item.body.map(function (p) { return "<p>" + escapeHtml(p) + "</p>"; }).join("");
    }
    if (item.tip) {
      html += '<div class="modal-tip"><h3>실무 팁</h3><p>' + escapeHtml(item.tip) + "</p></div>";
    }
    html += '<div class="modal-cta"><p>우리 가게 자료로 직접 해보고 싶다면 무료 진단부터 시작해 보세요.</p>' +
      '<a class="btn btn-primary btn-sm" href="#diagnosis" data-close-modal>무료 진단 시작하기</a>' +
      '<a class="btn btn-ghost btn-sm" href="https://open.kakao.com/o/shuRn7Zi" target="_blank" rel="noopener">카카오톡 상담</a></div>';

    el.modalBody.innerHTML = html;
    el.modal.hidden = false;
    document.body.classList.add("modal-open");

    Array.prototype.forEach.call(el.modalBody.querySelectorAll("[data-close-modal]"), function (n) {
      n.addEventListener("click", closeModal);
    });

    var closeBtn = el.modal.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    el.modal.hidden = true;
    document.body.classList.remove("modal-open");
    el.modalBody.innerHTML = "";
    if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
  }

  /* ---------------------------------------------------------
     8. 초기화
     --------------------------------------------------------- */
  function initReveal() {
    var targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(targets, function (t) { t.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    Array.prototype.forEach.call(targets, function (t) { io.observe(t); });

    // 스크롤 없이 렌더링되는 환경(검색 로봇, 전체 화면 캡처, 인쇄)에서도
    // 내용이 숨은 채 남지 않도록 잠시 뒤 전체를 표시합니다.
    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (t) { t.classList.add("in"); });
      io.disconnect();
    }, 1500);
  }

  function init() {
    renderQuestion();
    renderFilters();
    renderCases();
    initReveal();

    el.back.addEventListener("click", function () {
      if (state.step > 0) {
        state.step -= 1;
        renderQuestion();
      }
    });

    // 정적 복사 버튼 (이메일 등) — portfolio.js가 같이 도는 페이지에서 두 번 묶이지 않게 표시
    Array.prototype.forEach.call(document.querySelectorAll(".copy-btn[data-copy-text]"), function (btn) {
      if (btn.getAttribute("data-copy-bound")) return;
      btn.setAttribute("data-copy-bound", "1");
      btn.addEventListener("click", function () { handleCopyButton(btn); });
    });

    // 모달 닫기 (배경, Esc)
    Array.prototype.forEach.call(el.modal.querySelectorAll("[data-close-modal]"), function (n) {
      n.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !el.modal.hidden) closeModal();
      if (e.key === "Tab" && !el.modal.hidden) {
        var focusables = el.modal.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
