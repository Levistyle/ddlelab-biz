/* =========================================================
   뜰랩 비즈 — 브랜드 충성도·5A 퍼널 계산기
   마켓 4.0 5A 고객 경로(인지·호감·질문·행동·옹호) 기반
   순수 JavaScript, 외부 라이브러리 없음
   입력값은 브라우저 안에서만 계산되며 서버로 전송되지 않습니다.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 5A 단계 정의 ---------- */
  var STAGES = [
    {
      key: "aware",
      label: "인지 (Aware)",
      short: "인지",
      desc: "광고·검색·입소문으로 브랜드를 처음 알게 된 사람",
      color: "#5b6f7a",
      tips: [
        "스마트스토어: 데이터분석 &gt; 통계 &gt; 마케팅 분석의 채널별 유입 수",
        "자사몰: GA4 사용자 획득의 세션·사용자 수",
        "쿠팡: 광고센터 광고 보고서의 노출수"
      ]
    },
    {
      key: "appeal",
      label: "호감 (Appeal)",
      short: "호감",
      desc: "상품·콘텐츠를 보고 ‘괜찮다’고 느낀 사람",
      color: "#3f7f72",
      tips: [
        "스마트스토어: 통계 &gt; 쇼핑 행동 분석 &gt; 상품별 상세 조회수, 누적 상품찜수",
        "자사몰: GA4 view_item 이벤트, 관리자 상품 &gt; 관심상품",
        "쿠팡: 광고 보고서의 클릭률(클릭÷노출)"
      ]
    },
    {
      key: "ask",
      label: "질문 (Ask)",
      short: "질문",
      desc: "리뷰·Q&amp;A·문의로 더 알아본 사람 · 저관여 상품은 0명이어도 됩니다",
      color: "#71548c",
      tips: [
        "스마트스토어: 문의·리뷰 관리의 1:1 문의·상품 Q&amp;A 건수",
        "자사몰: 게시판 문의·채팅 상담, GA4 add_to_cart",
        "쿠팡: 판매자센터 문의·상품평 관리"
      ]
    },
    {
      key: "act",
      label: "행동 (Act)",
      short: "행동",
      desc: "같은 기간에 실제로 결제한 사람",
      color: "#14684a",
      tips: [
        "스마트스토어: 통계 &gt; 판매 분석의 결제 건수·구매자 수",
        "자사몰: GA4 purchase 이벤트, 관리자 주문 조회",
        "쿠팡: 비즈니스 인사이트 &gt; 판매 분석의 상품별 판매리포트"
      ]
    },
    {
      key: "advocate",
      label: "옹호 (Advocate)",
      short: "옹호",
      desc: "리뷰 작성·재구매·지인 추천까지 한 사람",
      color: "#8a6a12",
      tips: [
        "리뷰 작성 수(포토리뷰 비중) · 재구매 고객 수로 잡는 방법",
        "알림톡·문자로 ‘추천 의향 0~10점’ 1문항을 보내 9~10점 응답자 수로 잡는 방법",
        "스마트스토어 관심고객(알림받기), 쿠팡 스토어 찜도 보조 지표"
      ]
    }
  ];

  /* ---------- 5A 아키타입 프리셋 (인지 1,000명 기준) ---------- */
  var PRESETS = [
    {
      id: "bowtie",
      name: "나비넥타이형",
      en: "Bowtie",
      badge: "이상적 패턴",
      industry: "팬덤이 있는 브랜드",
      values: { aware: 1000, appeal: 620, ask: 700, act: 580, advocate: 550 },
      description: "호감에서 질문으로 넘어갈 때 오히려 사람이 늘고(검색·추천으로 재유입), 구매한 사람 대부분이 리뷰와 재구매로 남는 구조입니다. 인지가 늘면 매출이 거의 그대로 따라오는 형태라, 다음 투자는 인지 확대가 됩니다."
    },
    {
      id: "doorknob",
      name: "문손잡이형",
      en: "Doorknob",
      badge: "저관여 소비재",
      industry: "생필품·일용 소비재",
      values: { aware: 1000, appeal: 640, ask: 180, act: 600, advocate: 150 },
      description: "고민 없이 사고, 사고 나서도 애착이 남지 않는 구조입니다. 구매는 잘 일어나는데 재구매·추천으로 이어지지 않아, 광고를 끄면 매출이 바로 꺼집니다."
    },
    {
      id: "goldfish",
      name: "금붕어형",
      en: "Goldfish",
      badge: "고관여 비교",
      industry: "B2B·여행·고가 비교 상품",
      values: { aware: 1000, appeal: 520, ask: 900, act: 330, advocate: 260 },
      description: "호감을 느낀 사람들이 비교 검색과 문의를 크게 하다가 경쟁사로 빠지거나 결정을 미루는 구조입니다. 질문 단계가 커진 만큼, 그 자리에서 이기는 콘텐츠가 없으면 매출이 새어 나갑니다."
    },
    {
      id: "trumpet",
      name: "나팔형",
      en: "Trumpet",
      badge: "선망 브랜드",
      industry: "명품·프리미엄·체험형",
      values: { aware: 1000, appeal: 760, ask: 640, act: 150, advocate: 520 },
      description: "사는 사람은 적지만 좋아하고 추천하는 사람이 훨씬 많은 구조입니다. 구매 장벽(가격·접근성)이 높아 호감이 구매로 닫히지 않고, 옹호가 구매보다 큰 것이 특징입니다."
    },
    {
      id: "funnel",
      name: "깔때기형",
      en: "Funnel",
      badge: "전통 퍼널",
      industry: "내구재·일반 서비스",
      values: { aware: 1000, appeal: 700, ask: 480, act: 320, advocate: 180 },
      description: "단계를 지날 때마다 사람이 순서대로 줄어드는 가장 흔한 구조입니다. 어느 한 구간이 유독 나쁘기보다 전 구간이 조금씩 새고, 구매 후 경험이 옹호로 이어지지 않습니다."
    }
  ];

  var SCALES = [1000, 10000, 100000, 1000000];
  var CAP = 1000000;
  var DEFAULT_AOV = 30000;

  var state = {
    scale: 1000,
    values: null,
    preset: "bowtie",
    aov: DEFAULT_AOV
  };

  var els = {};
  var toastTimer = null;

  /* ---------- 유틸 ---------- */
  function $(id) { return document.getElementById(id); }

  function won(n) { return Math.round(n).toLocaleString("ko-KR"); }

  function fmt(n) { return Number(n).toLocaleString("ko-KR"); }

  function digits(str) { return String(str).replace(/[^0-9]/g, ""); }

  function pct1(rate) { return (rate * 100).toFixed(1); }

  function stageOf(key) {
    for (var i = 0; i < STAGES.length; i++) {
      if (STAGES[i].key === key) return STAGES[i];
    }
    return null;
  }

  function stepFor(scale) { return Math.max(1, Math.floor(scale / 200)); }

  function defaultValues() {
    var v = {};
    for (var i = 0; i < STAGES.length; i++) v[STAGES[i].key] = PRESETS[0].values[STAGES[i].key];
    return v;
  }

  /* ---------------------------------------------------------
     1. 입력 필드
     --------------------------------------------------------- */
  function renderStages() {
    els.stages.innerHTML = STAGES.map(function (stage, idx) {
      var v = state.values[stage.key];
      return '' +
        '<div class="loy-stage" data-stage="' + stage.key + '">' +
          '<div class="loy-stage-head">' +
            '<span class="loy-stage-no">' + (idx + 1) + '</span>' +
            '<div class="loy-stage-title">' +
              '<label for="loy-num-' + stage.key + '">' + stage.label + '</label>' +
              '<p>' + stage.desc + '</p>' +
            '</div>' +
            '<div class="loy-count-input">' +
              '<input id="loy-num-' + stage.key + '" type="text" inputmode="numeric" autocomplete="off"' +
                ' value="' + fmt(v) + '" data-stage="' + stage.key + '"' +
                ' aria-label="' + stage.short + ' 단계 고객 수">' +
              '<span>명</span>' +
            '</div>' +
          '</div>' +
          '<input id="loy-range-' + stage.key + '" class="loy-range" type="range" min="0"' +
            ' max="' + state.scale + '" step="' + stepFor(state.scale) + '"' +
            ' value="' + Math.min(v, state.scale) + '" data-stage="' + stage.key + '"' +
            ' aria-label="' + stage.short + ' 단계 고객 수 슬라이더">' +
          '<details class="loy-where">' +
            '<summary>이 숫자, 어디서 보나요?</summary>' +
            '<ul>' + stage.tips.map(function (t) { return "<li>" + t + "</li>"; }).join("") + '</ul>' +
          '</details>' +
        '</div>';
    }).join("");

    STAGES.forEach(function (stage) {
      var num = $("loy-num-" + stage.key);
      var range = $("loy-range-" + stage.key);
      if (!num || !range) return;

      num.addEventListener("input", function () { onCountInput(stage.key, num); });
      num.addEventListener("blur", function () {
        if (digits(num.value) === "") num.value = "0";
        else num.value = fmt(parseInt(digits(num.value), 10));
      });
      range.addEventListener("input", function () {
        var n = parseInt(range.value, 10) || 0;
        state.values[stage.key] = n;
        markCustom();
        num.value = fmt(n);
        renderOutput();
      });
    });
  }

  function onCountInput(key, el) {
    var atEnd = el.selectionStart === null || el.selectionStart === el.value.length;
    var raw = digits(el.value);
    var n = raw === "" ? 0 : Math.min(CAP, parseInt(raw, 10));
    state.values[key] = n;
    markCustom();

    if (n > state.scale) bumpScaleFor(n);

    if (raw !== "" && atEnd) {
      el.value = fmt(n);
      try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* noop */ }
    }
    updateRangeAttr(key);
    renderOutput();
  }

  /* 숫자 입력이 슬라이더 최대치를 넘으면 select와 모든 슬라이더 max를 함께 올린다 */
  function bumpScaleFor(value) {
    var next = SCALES[SCALES.length - 1];
    for (var i = 0; i < SCALES.length; i++) {
      if (SCALES[i] >= value) { next = SCALES[i]; break; }
    }
    state.scale = next;
    els.scale.value = String(next);
    STAGES.forEach(function (stage) { updateRangeAttr(stage.key); });
  }

  function updateRangeAttr(key) {
    var range = $("loy-range-" + key);
    if (!range) return;
    range.max = String(state.scale);
    range.step = String(stepFor(state.scale));
    range.value = String(Math.min(state.values[key], state.scale));
  }

  function syncInputs() {
    STAGES.forEach(function (stage) {
      var num = $("loy-num-" + stage.key);
      var range = $("loy-range-" + stage.key);
      if (num) num.value = fmt(state.values[stage.key]);
      if (range) {
        range.max = String(state.scale);
        range.step = String(stepFor(state.scale));
        range.value = String(Math.min(state.values[stage.key], state.scale));
      }
    });
    els.scale.value = String(state.scale);
    Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-preset") === state.preset ? "true" : "false");
    });
  }

  function markCustom() {
    state.preset = "custom";
    Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (b) {
      b.setAttribute("aria-pressed", "false");
    });
  }

  function applyPreset(id) {
    var preset = null;
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].id === id) preset = PRESETS[i];
    }
    if (!preset) return;
    state.preset = preset.id;
    state.scale = 1000;
    STAGES.forEach(function (stage) {
      state.values[stage.key] = preset.values[stage.key];
    });
    syncInputs();
    renderOutput();
  }

  /* ---------------------------------------------------------
     2. 계산
     --------------------------------------------------------- */
  function readAov() {
    var n = parseInt(digits(els.aov.value), 10);
    return isFinite(n) ? Math.max(0, n) : 0;
  }

  function compute() {
    var v = state.values;
    var aware = v.aware, appeal = v.appeal, ask = v.ask, act = v.act, advocate = v.advocate;

    var par = aware > 0 ? act / aware : 0;
    var bar = aware > 0 ? advocate / aware : 0;
    var fan = act > 0 ? advocate / act : 0;

    var askSkip = ask === 0 && appeal > 0 && act > 0;
    var askEmpty = ask === 0 && !askSkip;

    var conns = [
      {
        id: "aware-appeal", from: "aware", to: "appeal",
        rate: aware > 0 ? appeal / aware : null,
        skipped: false
      },
      {
        id: "appeal-ask", from: "appeal", to: "ask",
        rate: (appeal > 0 && ask > 0) ? ask / appeal : null,
        skipped: ask === 0
      },
      {
        id: "ask-act", from: "ask", to: "act",
        rate: ask > 0 ? act / ask : null,
        skipped: ask === 0
      },
      {
        id: "act-advocate", from: "act", to: "advocate",
        rate: act > 0 ? advocate / act : null,
        skipped: false
      }
    ];

    var candidates = conns.filter(function (c) { return c.rate !== null && !c.skipped; });
    var synthetic = null;
    if (askSkip && appeal > 0) {
      synthetic = {
        id: "appeal-act", from: "appeal", to: "act",
        rate: act / appeal, skipped: false, synthetic: true
      };
      candidates.push(synthetic);
    }

    var bottleneck = null;
    candidates.forEach(function (c) {
      if (!bottleneck || c.rate < bottleneck.rate) bottleneck = c;
    });

    var flags = [];
    if (aware === 0) {
      flags.push({ level: "alert", text: "<b>인지(Aware)가 0명입니다.</b> PAR·BAR은 인지 대비 비율이라 인지 고객 수가 있어야 계산됩니다." });
    }
    if (bar > 1) {
      flags.push({ level: "alert", text: "<b>옹호가 인지보다 많습니다(BAR " + pct1(bar) + "%).</b> 같은 기간·같은 모수라면 나올 수 없는 값입니다. 인지는 광고 노출, 옹호는 기존 고객 설문처럼 기간과 모수가 어긋났는지 확인하세요." });
    }
    if (par > 1) {
      flags.push({ level: "alert", text: "<b>구매가 인지보다 많습니다(PAR " + pct1(par) + "%).</b> 재구매를 고객 수로 환산했거나, 인지 모수를 노출이 아닌 ‘도달’ 기준으로 다시 잡아야 합니다." });
    }
    if (askSkip) {
      flags.push({ level: "info", text: "<b>질문(Ask)이 0명입니다.</b> 문의·리뷰 검색 없이 바로 사는 저관여 패턴이거나, 이 단계를 아직 재지 않은 경우입니다. 두 구간은 병목 비교에서 빼고 <b>호감 → 행동 직행 전환</b>으로 대신 봤습니다." });
    } else if (askEmpty && aware > 0) {
      flags.push({ level: "info", text: "<b>질문(Ask)이 0명이라 두 구간은 계산하지 않았습니다.</b> 아직 판매 전이거나 질문 단계를 비워 둔 경우입니다. 나머지 구간으로 병목을 판단했습니다." });
    }
    if (advocate > act && act > 0 && bar <= 1) {
      flags.push({ level: "info", text: "<b>옹호가 구매보다 많습니다.</b> 나팔형(선망 브랜드) 패턴이면 정상입니다. 구매하지 않은 사람의 추천 의향까지 옹호로 잡았다면 그 정의를 유지하세요." });
    }
    if (state.aov <= 0) {
      flags.push({ level: "info", text: "<b>평균 객단가가 0원입니다.</b> 객단가를 넣으면 구매 건수를 매출로 환산해 시뮬레이션합니다." });
    }

    return {
      values: v,
      par: par, bar: bar, fan: fan,
      conns: conns,
      synthetic: synthetic,
      bottleneck: bottleneck,
      askSkip: askSkip,
      askEmpty: askEmpty,
      flags: flags,
      archetype: detectArchetype(v, askSkip),
      aov: state.aov
    };
  }

  function detectArchetype(v, askSkip) {
    var aware = v.aware, appeal = v.appeal, ask = v.ask, act = v.act, advocate = v.advocate;
    if (aware === 0) return null;
    var appealRate = aware > 0 ? appeal / aware : 0;
    var askAmp = appeal > 0 ? ask / appeal : 0;
    var actRate = ask > 0 ? act / ask : 0;
    var fan = act > 0 ? advocate / act : 0;
    var advToAppeal = appeal > 0 ? advocate / appeal : 0;

    if (advocate > act * 1.25 && appealRate >= 0.45) return PRESETS[3]; /* 나팔형 */
    if (ask > 0 && askAmp < 0.55 && actRate > 1.35 && fan < 0.6) return PRESETS[1]; /* 문손잡이형 */
    if (askSkip && fan < 0.6) return PRESETS[1]; /* 질문 없이 직행하는 저관여 */
    if (ask > 0 && askAmp > 1.15 && actRate < 0.7) return PRESETS[2]; /* 금붕어형 */
    if (fan >= 0.75 && advToAppeal >= 0.65) return PRESETS[0]; /* 나비넥타이형 */
    if (ask === 0 && act === 0) return null;
    return PRESETS[4]; /* 깔때기형 */
  }

  var BOTTLENECK_GUIDE = {
    "aware-appeal": {
      title: "브랜드를 알아도 끌리지 않는 구간입니다",
      reason: "인지한 사람 중 호감으로 넘어가는 비율이 가장 낮습니다. 상품·상세페이지·첫 화면이 ‘누구를 위한 것인지’를 바로 말하지 못하거나, 가격·이미지가 타깃 기대와 어긋났을 가능성이 큽니다.",
      actions: [
        {
          h: "첫 화면을 타깃의 문제로 다시 쓰기",
          p: "대표 상품의 썸네일·첫 문장·첫 이미지를 타깃 고객의 문제로 바꿔 보세요. 인지 채널별로 호감 전환을 나눠 보고, 전환이 낮은 채널의 소재부터 교체합니다."
        },
        {
          h: "노출보다 클릭 이후 3초를 먼저",
          p: "같은 예산이면 노출을 늘리기보다 상세 첫 화면을 고치는 편이 빠릅니다. 기간을 나눠 첫 화면 두 가지를 비교해 보세요."
        }
      ]
    },
    "appeal-ask": {
      title: "호감은 있는데 알아보는 단계가 비어 있습니다",
      reason: "좋다고 느낀 사람이 리뷰·Q&amp;A·비교 콘텐츠로 넘어가지 않습니다. 더 알아볼 이유(비교 기준, 사용 장면, 후기)를 제공하지 않았거나, 질문이 플랫폼 안에서 끝나 내 데이터에 남지 않는 구조일 수 있습니다.",
      actions: [
        {
          h: "비교를 내 상세 안에서 끝내기",
          p: "상세페이지에 ‘고르는 기준’과 ‘이런 경우엔 다른 상품’ 섹션을 넣으세요. Q&amp;A에 자주 나온 질문 5개를 상세 상단으로 올리는 것만으로도 질문 단계가 살아납니다."
        },
        {
          h: "질문 0명을 문제로 보지 않기",
          p: "플랫폼 안 비교가 많은 채널이라면 질문 0명은 정상입니다. 그때는 호감 → 행동 직행 전환율로 판단하세요."
        }
      ]
    },
    "ask-act": {
      title: "알아본 뒤 결제로 닫히지 않습니다",
      reason: "리뷰·문의까지 왔는데 구매로 이어지지 않습니다. 배송비·교환 조건·품절·결제 단계 마찰, 또는 경쟁사 대비 가격·후기 열세가 원인인 경우가 많습니다.",
      actions: [
        {
          h: "3~4점 리뷰와 Q&amp;A에서 불만 3개 뽑기",
          p: "최근 3개월 3~4점 리뷰와 Q&amp;A에서 반복되는 불만 3개를 골라 상세·CS 답변·포장 중 어디서 풀지 정하세요. 장바구니 이탈이 크면 배송비와 교환 조건을 첫 화면에 먼저 밝힙니다."
        },
        {
          h: "결제 단계를 휴대폰으로 직접 통과해 보기",
          p: "옵션 선택·회원가입·쿠폰 적용을 끝까지 해보면 마찰이 보입니다. 한 단계라도 줄이면 전환율이 바로 움직입니다."
        }
      ]
    },
    "act-advocate": {
      title: "사고 나서 남지 않습니다",
      reason: "구매는 일어나지만 리뷰·재구매·추천으로 이어지지 않습니다. 기대 대비 경험이 평범하거나, 추천할 계기(리워드·후기 요청·재구매 안내)가 없습니다.",
      actions: [
        {
          h: "배송 완료 뒤 요청 두 번",
          p: "배송 완료 후 3~7일 사이에 후기 요청을 한 번, 사용법·보관 팁을 한 번 보내세요. 포토리뷰 리워드는 금액보다 ‘다음 구매에 바로 쓰는’ 형태가 반응이 좋습니다."
        },
        {
          h: "재구매 주기를 옹호로 집계하기",
          p: "재구매 주기가 있는 상품이면 그 주기에 맞춰 알림을 보내고, 같은 고객의 2회차 결제를 옹호로 따로 세어 보세요."
        }
      ]
    },
    "appeal-act": {
      title: "호감에서 구매로 직행하는 구간입니다",
      reason: "질문(Ask) 단계를 거치지 않고 바로 사는 저관여 구조입니다. 이 경우 병목은 ‘더 알아보게 만들기’가 아니라, 호감이 구매로 닫히는 비율과 구매 후 재구매·추천입니다.",
      actions: [
        {
          h: "객단가와 재구매로 승부하기",
          p: "질문 단계를 억지로 만들지 말고 호감 → 행동, 행동 → 옹호 두 전환율을 함께 보세요. 첫 구매 묶음(2개 세트·정기배송)으로 객단가를 올리는 편이 빠릅니다."
        },
        {
          h: "후기·재구매 요청 자동화",
          p: "광고를 끄면 사라지는 매출 구조에서 벗어나도록, 구매 후 후기 요청과 재구매 안내를 자동으로 걸어 두세요."
        }
      ]
    }
  };

  /* ---------------------------------------------------------
     3. 매출 시뮬레이션
     --------------------------------------------------------- */
  function buildSim(m) {
    var b = m.bottleneck;
    var v = m.values;
    var aov = m.aov;

    if (!b) return { kind: "none", reason: "병목으로 비교할 전환 구간이 없습니다. 단계 숫자를 두 개 이상 넣어 주세요." };
    if (b.rate === 0) return { kind: "none", reason: "최대 병목 구간의 전환율이 0%입니다. 이 구간에 사람이 있는지부터 확인해 주세요." };
    if (b.to === "advocate" && v.act === 0) return { kind: "none", reason: "구매(행동)가 0명이라 뒤 구간을 시뮬레이션할 수 없습니다." };

    var rate = b.rate;
    var newRate = rate >= 1 ? rate + 0.05 : Math.min(1, rate + 0.05);
    var fromVal = v[b.from];
    var nextVal = fromVal * newRate;
    var actAfter = v.act;
    var advAfter = v.advocate;

    if (b.to === "act") {
      actAfter = nextVal;
      var fanRate = v.act > 0 ? v.advocate / v.act : 0;
      advAfter = nextVal * fanRate;
    } else if (b.to === "advocate") {
      advAfter = nextVal;
    } else {
      var factor = v[b.to] > 0 ? nextVal / v[b.to] : 0;
      actAfter = v.act * factor;
      advAfter = v.advocate * factor;
    }

    actAfter = Math.round(actAfter);
    advAfter = Math.round(advAfter);

    var actBefore = v.act;
    var revBefore = actBefore * aov;
    var revAfter = actAfter * aov;
    var extra = revAfter - revBefore;
    var extraPct = revBefore > 0 ? (extra / revBefore) * 100 : 0;

    var barAfterAdv = m.values.aware > 0 ? Math.round(m.values.aware * Math.min(1, m.bar + 0.05)) : 0;

    return {
      kind: b.to === "advocate" ? "advocate" : "purchase",
      conn: b,
      rate: rate,
      newRate: newRate,
      actBefore: actBefore,
      actAfter: actAfter,
      advBefore: v.advocate,
      advAfter: advAfter,
      revBefore: revBefore,
      revAfter: revAfter,
      extra: extra,
      extraPct: extraPct,
      barAfterAdv: barAfterAdv,
      aov: aov
    };
  }

  /* ---------------------------------------------------------
     4. 결과 렌더링
     --------------------------------------------------------- */
  function renderOutput() {
    state.aov = readAov();
    var m = compute();

    var total = 0;
    STAGES.forEach(function (s) { total += state.values[s.key]; });
    if (total === 0) {
      els.output.innerHTML =
        '<div class="calc-result-card">' +
          '<div class="calc-empty">' +
            '<h2>숫자를 넣으면 바로 진단합니다</h2>' +
            '<p>인지(Aware) 고객 수부터 넣어 보세요. 오른쪽 위 프리셋을 눌러 다섯 패턴의 차이를 먼저 비교해도 됩니다.</p>' +
            '<p>입력값은 브라우저 안에서만 계산되고 어디에도 저장되지 않습니다.</p>' +
          '</div>' +
        '</div>';
      return;
    }

    var sim = buildSim(m);
    var html = '<div class="calc-result-card">' + renderHead(m) + renderKpis(m);

    if (m.flags.length) html += '<div class="loy-flags">' + m.flags.map(function (f) {
      return '<p class="loy-flag is-' + f.level + '">' + f.text + '</p>';
    }).join("") + '</div>';

    html += renderSim(m, sim) + renderFunnel(m) + renderDiagnosis(m, sim);
    html += renderActions() + renderCta();
    html += '</div>';

    els.output.innerHTML = html;
    bindResultEvents(sim, m);
  }

  function renderHead(m) {
    var a = m.archetype;
    var title = a ? a.name + " (" + a.en + ")" : "패턴 판별 보류";
    var desc = a ? a.description : "인지·행동 등 앞 단계 숫자가 0이라 패턴을 단정하지 않았습니다. 단계별 전환율과 병목만 참고하세요.";
    var badge = a ? a.badge : "데이터 확인 필요";
    var bandClass = a && a.id === "bowtie" ? "is-stable" : (a && a.id === "funnel" ? "is-caution" : "is-good");
    return '' +
      '<div class="calc-result-head">' +
        '<span class="calc-band ' + bandClass + '">진단된 5A 패턴 · ' + badge + '</span>' +
        '<p class="calc-result-kicker">인지 ' + fmt(m.values.aware) + '명 기준 · 입력한 기간 그대로</p>' +
        '<h2 class="loy-archetype">' + title + '</h2>' +
        '<p class="calc-result-sub">' + desc + '</p>' +
      '</div>';
  }

  function renderKpis(m) {
    var v = m.values;
    return '' +
      '<div class="loy-kpis">' +
        '<div class="loy-kpi">' +
          '<span>PAR 구매행동률</span>' +
          '<strong>' + pct1(m.par) + '%</strong>' +
          '<small>행동 ' + fmt(v.act) + ' ÷ 인지 ' + fmt(v.aware) + '</small>' +
        '</div>' +
        '<div class="loy-kpi">' +
          '<span>BAR 브랜드옹호율</span>' +
          '<strong>' + pct1(m.bar) + '%</strong>' +
          '<small>옹호 ' + fmt(v.advocate) + ' ÷ 인지 ' + fmt(v.aware) + '</small>' +
        '</div>' +
        '<div class="loy-kpi">' +
          '<span>팬덤 전환율</span>' +
          '<strong>' + pct1(m.fan) + '%</strong>' +
          '<small>구매한 사람 중 옹호 비중</small>' +
        '</div>' +
      '</div>';
  }

  function renderSim(m, sim) {
    var h = '<section class="loy-sim">';

    if (sim.kind === "none") {
      h += '<h3>매출 개선 시뮬레이션</h3>' +
           '<p>' + sim.reason + '</p>' +
           '<div class="loy-sim-note">현재 구매 ' + fmt(m.values.act) + '건' +
             (m.aov > 0 ? ' · 현재 매출 <b>' + won(m.values.act * m.aov) + '원</b>' : '') +
           '</div></section>';
      return h;
    }

    var connLabel = stageOf(sim.conn.from).short + " → " + stageOf(sim.conn.to).short;

    if (sim.kind === "advocate") {
      var extraAdv = Math.max(0, Math.round(sim.advAfter) - sim.advBefore);
      h += '<h3>매출 개선 시뮬레이션</h3>' +
        '<p>최대 병목인 <b>' + connLabel + '</b> 구간을 ' + pct1(sim.rate) + '% → ' + pct1(sim.newRate) + '%(+5%p)로 올렸을 때입니다.</p>' +
        '<div class="loy-sim-grid">' +
          '<div class="loy-sim-item"><span>현재 구매</span><strong>' + fmt(sim.actBefore) + '건</strong><em>' +
            (m.aov > 0 ? '매출 ' + won(sim.revBefore) + '원' : '객단가를 넣으면 매출 환산') + '</em></div>' +
          '<div class="loy-sim-item"><span>옹호 고객</span><strong>' + fmt(Math.round(sim.advAfter)) + '명</strong><em>현재 ' + fmt(sim.advBefore) + '명</em></div>' +
          '<div class="loy-sim-item is-up"><span>옹호 증가</span><strong>+' + fmt(extraAdv) + '명</strong><em>구매 건수는 그대로</em></div>' +
        '</div>' +
        '<p class="loy-sim-note">최대 병목이 <b>' + connLabel + '</b>이라 같은 기간 구매 건수는 늘지 않습니다. 늘어난 옹호가 다음 주기의 재구매·추천 매출로 이어지는 효과는 이 계산에 넣지 않았습니다.</p>';
      h += '</section>';
      return h;
    }

    var extraUnits = Math.round(sim.actAfter) - sim.actBefore;
    h += '<h3>매출 개선 시뮬레이션</h3>' +
      '<p>최대 병목인 <b>' + connLabel + '</b> 구간을 ' + pct1(sim.rate) + '% → ' + pct1(sim.newRate) + '%(+5%p)로 올렸을 때입니다. 같은 기간·같은 객단가 기준입니다.</p>' +
      '<div class="loy-sim-grid">' +
        '<div class="loy-sim-item"><span>현재 구매</span><strong>' + fmt(sim.actBefore) + '건</strong><em>' +
          (m.aov > 0 ? '매출 ' + won(sim.revBefore) + '원' : '객단가를 넣으면 매출 환산') + '</em></div>' +
        '<div class="loy-sim-item"><span>+5%p 후 구매</span><strong>' + fmt(Math.round(sim.actAfter)) + '건</strong><em>' +
          (extraUnits >= 0 ? '+' + fmt(extraUnits) + '건' : fmt(extraUnits) + '건') +
          (m.aov > 0 ? ' · ' + won(sim.revAfter) + '원' : '') + '</em></div>' +
        '<div class="loy-sim-item is-up"><span>추가 매출</span><strong>' +
          (m.aov > 0 ? '+' + won(sim.extra) + '원' : '—') + '</strong><em>' +
          (m.aov > 0 ? (sim.extraPct >= 0 ? '+' : '') + sim.extraPct.toFixed(1) + '% · 월 기준이면 이 금액이 매달' : '객단가 0원') + '</em></div>' +
      '</div>' +
      '<p class="loy-sim-note">' +
        '평균 객단가 <b>' + won(m.aov) + '원</b> · 구매 1건이 매출 1건이라고 단순화한 값입니다. ' +
        '옹호 정의는 그대로 두고 <b>BAR만 +5%p</b> 올리면 옹호 고객이 <b>' + fmt(Math.max(0, sim.barAfterAdv - m.values.advocate)) + '명</b> 늘어납니다(재구매·추천 매출은 다음 주기).' +
      '</p>';
    h += '</section>';
    return h;
  }

  function renderFunnel(m) {
    var maxVal = 1;
    STAGES.forEach(function (s) { maxVal = Math.max(maxVal, m.values[s.key]); });

    var html = '<div>' +
      '<h3 class="loy-block-title">5A 퍼널과 단계별 전환율</h3>' +
      '<div class="loy-funnel">';

    STAGES.forEach(function (stage, idx) {
      var val = m.values[stage.key];
      var width = Math.max(2, (val / maxVal) * 100);
      var share = m.values.aware > 0 ? (val / m.values.aware) * 100 : 0;
      html +=
        '<div class="loy-step">' +
          '<div class="loy-step-head">' +
            '<span class="loy-step-name">' + stage.label + '<em>인지 대비 ' + share.toFixed(1) + '%</em></span>' +
            '<span class="loy-step-count">' + fmt(val) + '<em>명</em></span>' +
          '</div>' +
          '<div class="loy-step-bar"><i style="width:' + width.toFixed(1) + '%;background:' + stage.color + '"></i></div>' +
        '</div>';

      if (idx < STAGES.length - 1) html += renderConnector(m, m.conns[idx]);
    });

    if (m.synthetic) {
      html += '<div class="loy-link is-amp" style="margin-top:6px">' +
        '<span>참고 · 호감 → 행동 직행</span><b>' + pct1(m.synthetic.rate) + '%</b>' +
        '<span class="loy-tag">증폭/직행</span>' +
        '<span class="loy-link-note">질문 0명이라 두 구간 대신 이 전환으로 병목을 판단했습니다.</span>' +
      '</div>';
    }

    html += '</div>' +
      '<p class="calc-breakdown-note">막대 길이는 가장 큰 단계 대비 비율입니다. 옆의 %는 직전 단계에서 넘어온 전환율이고, 100%를 넘으면 질문 단계처럼 검색·추천으로 사람이 더 붙은 구간입니다.</p>' +
      '</div>';
    return html;
  }

  function renderConnector(m, c) {
    var from = stageOf(c.from).short;
    var to = stageOf(c.to).short;
    var label = '<span>' + from + ' → ' + to + '</span>';

    if (c.rate === null) {
      var reason = c.skipped ? '질문 0명 · 건너뜀 또는 미측정' : '앞 단계가 0명 · 계산 불가';
      return '<div class="loy-link is-skip">' + label +
        '<span class="loy-tag">' + (c.skipped ? "건너뜀" : "계산 불가") + '</span>' +
        '<b>—</b><span class="loy-link-note">' + reason + '</span></div>';
    }

    var isBottleneck = m.bottleneck && m.bottleneck.id === c.id;
    var isAmp = c.rate > 1;
    var cls = isBottleneck ? "is-bottleneck" : (isAmp ? "is-amp" : "");
    var note;
    if (isAmp) {
      var up = Math.round(m.values[c.to] - m.values[c.from]);
      note = "직전 단계보다 " + fmt(Math.max(0, up)) + "명 많음";
    } else {
      var lost = Math.round(m.values[c.from] - m.values[c.to]);
      note = "이탈 " + fmt(Math.max(0, lost)) + "명";
    }

    return '<div class="loy-link ' + cls + '">' + label +
      '<b>' + pct1(c.rate) + '%</b>' +
      (isBottleneck ? '<span class="loy-tag">병목</span>' : (isAmp ? '<span class="loy-tag">증폭</span>' : '')) +
      '<span class="loy-link-note">' + note + '</span></div>';
  }

  function renderDiagnosis(m, sim) {
    var b = m.bottleneck;
    var html = '<div><h3 class="loy-block-title">최대 병목과 이번 달 처방</h3>';

    if (!b) {
      html += '<div class="loy-diag">' +
        '<h3>병목을 계산할 구간이 없습니다</h3>' +
        '<p>단계 숫자를 두 개 이상 넣으면 어느 구간이 가장 많이 새는지 계산합니다.</p>' +
        '</div></div>';
      return html;
    }

    var g = BOTTLENECK_GUIDE[b.id];
    var from = stageOf(b.from).short;
    var to = stageOf(b.to).short;
    var lostPct = (1 - b.rate) * 100;
    var lostPeople = Math.max(0, Math.round(m.values[b.from] - m.values[b.to]));
    var isBad = b.rate < 0.5;

    html += '<div class="loy-diag' + (isBad ? " is-warn" : "") + '">' +
      '<h3>' + from + ' → ' + to + ' · ' + g.title + '</h3>' +
      '<div class="loy-diag-facts">' +
        '<span>전환율 ' + pct1(b.rate) + '%</span>' +
        (b.rate < 1 ? '<span>이탈 ' + lostPct.toFixed(1) + '% · ' + fmt(lostPeople) + '명</span>' : '<span>직전 단계보다 ' + fmt(Math.max(0, Math.round(m.values[b.to] - m.values[b.from]))) + '명 많음</span>') +
        '<span>인지 ' + fmt(m.values.aware) + '명 기준</span>' +
      '</div>' +
      '<p>' + g.reason + '</p>' +
    '</div>';

    var rx = [];
    if (m.archetype) {
      rx.push({
        h: m.archetype.name + " 패턴의 기본 전략",
        p: archetypeAction(m.archetype.id)
      });
    }
    rx.push({ h: g.actions[0].h, p: g.actions[0].p });
    rx.push({ h: "이번 달 숫자 목표", p: targetAction(m, sim) });
    if (g.actions[1] && rx.length < 4) {
      rx.push({ h: g.actions[1].h, p: g.actions[1].p });
    }

    html += '<ul class="loy-rx">' + rx.map(function (item, i) {
      return '<li><span class="loy-rx-num">' + (i + 1) + '</span><div><b>' + item.h + '</b><p>' + item.p + '</p></div></li>';
    }).join("") + '</ul></div>';

    return html;
  }

  function archetypeAction(id) {
    var map = {
      bowtie: "이미 구매가 옹호로 도는 구조입니다. 병목을 5%p만 올려도 매출이 따라오니, 검증된 소재로 인지 자체를 늘리는 투자가 가장 효율적입니다.",
      doorknob: "구매는 잘 되는데 남지 않는 구조입니다. 구매 후 3~7일 안에 후기 요청과 재구매 안내를 자동화해, 광고를 끄면 사라지는 매출 구조에서 벗어나세요.",
      goldfish: "질문 단계가 비대한 구조입니다. 비교가 일어나는 자리(검색·리뷰·문의 답변)에서 이기는 근거를 먼저 만들고, 결정을 미루는 이유를 Q&A에서 직접 없애세요.",
      trumpet: "사는 사람보다 좋아하는 사람이 많은 구조입니다. 브랜드 이미지를 해치지 않는 선에서 체험·엔트리 상품으로 호감을 첫 구매로 연결하세요.",
      funnel: "전 구간이 조금씩 새는 구조입니다. 한 구간에 몰아 투자하기보다, 구매 후 경험(배송·포장·안내)을 고쳐 옹호를 먼저 만드는 편이 오래 갑니다."
    };
    return map[id] || map.funnel;
  }

  function targetAction(m, sim) {
    var b = m.bottleneck;
    var from = stageOf(b.from).short;
    var to = stageOf(b.to).short;

    if (sim.kind === "none") {
      return from + " → " + to + " 전환율 " + pct1(b.rate) + "%가 가장 낮습니다. 이 구간의 숫자를 먼저 확인하고, 다음 기간에 같은 기준으로 다시 재 보세요.";
    }
    if (sim.kind === "advocate") {
      return from + " → " + to + " 전환율을 " + pct1(sim.rate) + "%에서 " + pct1(sim.newRate) + "%로 올리면 옹호 고객이 " +
        fmt(Math.max(0, Math.round(sim.advAfter) - sim.advBefore)) + "명 늘어납니다. 구매 건수는 그대로이니, 이번 달 목표는 후기·재구매 요청 문구 교체 하나로 잡으세요.";
    }
    return from + " → " + to + " 전환율을 " + pct1(sim.rate) + "%에서 " + pct1(sim.newRate) + "%로 올리면 같은 기간 구매가 " +
      fmt(sim.actBefore) + "건에서 " + fmt(Math.round(sim.actAfter)) + "건으로 " + fmt(Math.max(0, Math.round(sim.actAfter) - sim.actBefore)) + "건 늘어납니다" +
      (m.aov > 0 ? " (객단가 " + won(m.aov) + "원 기준 " + (sim.extra >= 0 ? "+" : "") + won(sim.extra) + "원)." : ".") +
      " 이번 달은 이 한 구간만 손대고 다음 달에 같은 방식으로 다시 재세요.";
  }

  function renderActions() {
    return '<div class="calc-actions">' +
      '<button type="button" class="btn btn-primary" id="loy-copy">진단 결과 복사</button>' +
      '<button type="button" class="btn btn-ghost" id="loy-reset">초기화</button>' +
    '</div>';
  }

  function renderCta() {
    return '<div class="calc-cta">' +
      '<h3>이 숫자를 매달 자동으로 모으고 싶다면</h3>' +
      '<p><b>15만 원 · 3회 세팅</b> — 스마트스토어·자사몰·쿠팡 지표를 한 장으로 모으는 자동화 시트와 대시보드.<br>' +
      '<b>50만~100만 원대 · 분석 대행</b> — 5A 퍼널과 리뷰를 분석해 다음 달 액션까지 정리합니다.</p>' +
      '<div class="calc-cta-row">' +
        '<a class="btn btn-primary btn-sm" href="https://open.kakao.com/o/shuRn7Zi" target="_blank" rel="noopener">오픈채팅으로 문의</a>' +
        '<a class="btn-text" href="index.html#diagnosis">1분 자가진단 →</a>' +
        '<a class="btn-text" href="margin-calculator.html">마진 계산기 →</a>' +
      '</div>' +
    '</div>';
  }

  function bindResultEvents(sim, m) {
    var copyBtn = $("loy-copy");
    var resetBtn = $("loy-reset");
    if (copyBtn) copyBtn.addEventListener("click", function () { copyReport(sim, m); });
    if (resetBtn) resetBtn.addEventListener("click", function () {
      state.aov = DEFAULT_AOV;
      els.aov.value = fmt(DEFAULT_AOV);
      applyPreset("bowtie");
      toast("나비넥타이형 예시로 되돌렸습니다.");
    });
  }

  /* ---------------------------------------------------------
     5. 복사
     --------------------------------------------------------- */
  function reportText(sim, m) {
    var v = m.values;
    var lines = [
      "[뜰랩 비즈 · 5A 충성도 진단]",
      "인지 " + fmt(v.aware) + " → 호감 " + fmt(v.appeal) + " → 질문 " + fmt(v.ask) + " → 행동 " + fmt(v.act) + " → 옹호 " + fmt(v.advocate) + " (같은 기간 기준)",
      "PAR " + pct1(m.par) + "% · BAR " + pct1(m.bar) + "% · 팬덤 전환율 " + pct1(m.fan) + "%",
      "패턴: " + (m.archetype ? m.archetype.name + " (" + m.archetype.en + ")" : "판별 보류")
    ];

    if (m.bottleneck) {
      var b = m.bottleneck;
      lines.push("최대 병목: " + stageOf(b.from).short + " → " + stageOf(b.to).short + " " + pct1(b.rate) + "% (이탈 " + fmt(Math.max(0, Math.round(v[b.from] - v[b.to]))) + "명)");
    }

    if (sim.kind === "purchase") {
      lines.push("시뮬레이션(+5%p): 구매 " + fmt(sim.actBefore) + "건 → " + fmt(Math.round(sim.actAfter)) + "건" +
        (m.aov > 0 ? " / 매출 " + won(sim.revBefore) + "원 → " + won(sim.revAfter) + "원 (+" + won(sim.extra) + "원)" : ""));
    } else if (sim.kind === "advocate") {
      lines.push("시뮬레이션(+5%p): 옹호 " + fmt(sim.advBefore) + "명 → " + fmt(Math.round(sim.advAfter)) + "명 (구매 건수 변화 없음)");
    }

    if (m.flags.length) {
      lines.push("확인할 점: " + m.flags.map(function (f) {
        return f.text.replace(/<[^>]+>/g, "");
      }).join(" / "));
    }

    lines.push("출처: https://levistyle.github.io/ddlelab-biz/loyalty-calculator.html");
    lines.push("* 입력값에 따른 참고용 추정치이며 매출·성과를 보장하지 않습니다.");
    return lines.join("\n");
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
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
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

  function copyReport(sim, m) {
    copyText(reportText(sim, m)).then(function () {
      toast("진단 결과를 복사했습니다. 카톡·메모장에 붙여넣으세요.");
    }).catch(function () {
      toast("복사가 막혔습니다. 화면의 숫자를 직접 옮겨 주세요.");
    });
  }

  function toast(message) {
    var el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  /* ---------------------------------------------------------
     6. 초기화
     --------------------------------------------------------- */
  function initReveal() {
    var targets = document.querySelectorAll(".reveal");
    if (!targets.length) return;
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

    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (t) { t.classList.add("in"); });
      io.disconnect();
    }, 1500);
  }

  function init() {
    els.stages = $("loy-stages");
    els.output = $("loy-output");
    els.scale = $("loy-scale");
    els.aov = $("loy-aov");
    els.form = $("loy-form");
    if (!els.stages || !els.output || !els.scale || !els.aov) return;

    state.values = defaultValues();
    state.aov = readAov();

    initReveal();
    renderStages();

    els.scale.addEventListener("change", function () {
      var n = parseInt(els.scale.value, 10) || 1000;
      state.scale = n;
      var maxV = 0;
      STAGES.forEach(function (s) { maxV = Math.max(maxV, state.values[s.key]); });
      if (maxV > n) {
        for (var i = 0; i < SCALES.length; i++) {
          if (SCALES[i] >= maxV) { state.scale = SCALES[i]; break; }
        }
        if (maxV > SCALES[SCALES.length - 1]) state.scale = SCALES[SCALES.length - 1];
        els.scale.value = String(state.scale);
      }
      STAGES.forEach(function (s) { updateRangeAttr(s.key); });
      renderOutput();
    });

    els.aov.addEventListener("input", function () {
      var atEnd = els.aov.selectionStart === null || els.aov.selectionStart === els.aov.value.length;
      var raw = digits(els.aov.value);
      if (raw !== "" && atEnd) {
        els.aov.value = fmt(parseInt(raw, 10));
        try { els.aov.setSelectionRange(els.aov.value.length, els.aov.value.length); } catch (e) { /* noop */ }
      }
      renderOutput();
    });
    els.aov.addEventListener("blur", function () {
      els.aov.value = fmt(readAov());
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (b) {
      b.addEventListener("click", function () { applyPreset(b.getAttribute("data-preset")); });
    });

    if (els.form) els.form.addEventListener("submit", function (e) { e.preventDefault(); });

    renderOutput();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
