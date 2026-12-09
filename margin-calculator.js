/* =========================================================
   뜰랩 비즈 — 배달앱·할인 실수령 마진 계산기
   순수 JavaScript, 외부 라이브러리 없음
   입력값은 브라우저 안에서만 계산되며 서버로 전송되지 않습니다.
   ========================================================= */
(function () {
  "use strict";

  var COMMON = {
    price: 13000,
    costMode: "rate",
    costRate: 32,
    costAmount: 4160,
    packaging: 600,
    commission: 6.8,
    payment: 1.4,
    delivery: 2900,
    discount: 1000,
    target: 3000000,
    vat: "exempt",
    feeVat: "included",
    feeBase: "pre"
  };

  /* 채널별 예시값 — 공개된 요금제 안내를 참고한 참고용 예시입니다. */
  var PRESETS = {
    custom: null,
    baemin: {
      price: 13000, costMode: "rate", costRate: 32, costAmount: 4160,
      packaging: 600, commission: 6.8, payment: 1.4, delivery: 2900, discount: 1000,
      vat: "exempt", feeVat: "included", feeBase: "post"
    },
    coupang: {
      price: 13000, costMode: "rate", costRate: 32, costAmount: 4160,
      packaging: 600, commission: 6.8, payment: 3.0, delivery: 2900, discount: 1000,
      vat: "exempt", feeVat: "included", feeBase: "pre"
    },
    store: {
      price: 12000, costMode: "rate", costRate: 32, costAmount: 3840,
      packaging: 0, commission: 0, payment: 1.4, delivery: 0, discount: 0,
      vat: "exempt", feeVat: "included", feeBase: "pre"
    }
  };

  var state = { costMode: "rate", preset: "custom" };

  function $(id) { return document.getElementById(id); }

  function won(n) {
    return Math.round(n).toLocaleString("ko-KR");
  }

  function wonShort(n) {
    if (n >= 10000 && n % 10000 === 0) return won(n / 10000) + "만 원";
    return won(n) + "원";
  }

  var MONEY_FIELDS = ["calc-price", "calc-cost-amount", "calc-packaging", "calc-delivery", "calc-discount", "calc-target"];

  function formatMoneyField(el) {
    if (!el) return;
    var raw = String(el.value).replace(/[^0-9]/g, "");
    if (raw === "") { el.value = ""; return; }
    el.value = Number(raw).toLocaleString("ko-KR");
  }

  function pct(n, digits) {
    return (Math.round(n * (digits === 0 ? 1 : 10)) / (digits === 0 ? 1 : 10)).toFixed(digits === 0 ? 0 : 1);
  }

  function val(id, fallback) {
    var el = $(id);
    if (!el) return fallback || 0;
    var n = parseFloat(String(el.value).replace(/[^0-9.]/g, ""));
    return isFinite(n) ? n : (fallback || 0);
  }

  /* ---------------------------------------------------------
     1. 계산
     --------------------------------------------------------- */
  function compute(o) {
    var vatRate = o.vat === "taxable" ? 0.1 : 0;
    var supply = Math.round(o.price / (1 + vatRate));      /* 부가세를 뺀 실매출 */
    var vatAmount = o.price - supply;
    var cost = o.costMode === "rate"
      ? Math.round(o.price * o.costRate / 100)
      : Math.round(o.costAmount);
    var feeMul = o.feeVat === "included" ? 1.1 : 1;        /* 수수료 부가세 별도 */
    var feeBaseAmount = o.feeBase === "pre" ? o.price : Math.max(0, o.price - o.discount);
    var commission = Math.round(feeBaseAmount * o.commission / 100 * feeMul);
    var payment = Math.round(feeBaseAmount * o.payment / 100 * feeMul);
    var feeTotal = commission + payment;
    var fixed = o.packaging + o.delivery + o.discount;
    var net = supply - cost - feeTotal - fixed;
    var margin = supply > 0 ? (net / supply) * 100 : 0;

    return {
      price: o.price,
      supply: supply,
      vatAmount: vatAmount,
      cost: cost,
      packaging: o.packaging,
      commission: commission,
      payment: payment,
      feeTotal: feeTotal,
      delivery: o.delivery,
      discount: o.discount,
      fixed: fixed,
      net: net,
      margin: margin
    };
  }

  function readInputs() {
    return {
      price: Math.max(0, val("calc-price", 0)),
      costMode: state.costMode,
      costRate: Math.min(100, Math.max(0, val("calc-cost-rate", 0))),
      costAmount: Math.max(0, val("calc-cost-amount", 0)),
      packaging: Math.max(0, val("calc-packaging", 0)),
      commission: Math.max(0, val("calc-commission", 0)),
      payment: Math.max(0, val("calc-payment", 0)),
      delivery: Math.max(0, val("calc-delivery", 0)),
      discount: Math.max(0, val("calc-discount", 0)),
      target: Math.max(0, val("calc-target", 0)),
      vat: $("calc-vat").value,
      feeVat: $("calc-fee-vat").value,
      feeBase: $("calc-fee-base").value
    };
  }

  /* 목표 마진을 넘는 가장 낮은 판매가 (100원 단위) */
  function minPriceForMargin(o, targetMargin) {
    for (var p = 100; p <= 400000; p += 100) {
      var r = compute(Object.assign({}, o, { price: p }));
      if (r.margin >= targetMargin) return p;
    }
    return null;
  }

  /* 현재 판매가 위에서 목표 마진에 닿는 첫 판매가 */
  function priceToReachMargin(o, targetMargin) {
    var start = Math.max(100, Math.ceil((o.price + 1) / 100) * 100);
    for (var p = start; p <= 400000; p += 100) {
      var r = compute(Object.assign({}, o, { price: p }));
      if (r.margin >= targetMargin) return p;
    }
    return null;
  }

  function storeScenario(o) {
    return compute(Object.assign({}, o, {
      commission: 0, delivery: 0, packaging: 0, discount: 0, feeBase: "pre"
    }));
  }

  /* ---------------------------------------------------------
     2. 렌더링
     --------------------------------------------------------- */
  function bandOf(margin, net) {
    if (net <= 0) {
      return {
        key: "loss", label: "손실 구조",
        line: "지금 조건으로는 팔수록 손해입니다. 가격이나 고정비를 먼저 바꿔야 합니다."
      };
    }
    if (margin < 10) {
      return {
        key: "danger", label: "위험 구간",
        line: "한 건 남는 돈이 판매가의 10% 미만입니다. 주문이 늘어도 통장은 잘 늘지 않습니다."
      };
    }
    if (margin < 20) {
      return {
        key: "caution", label: "주의 구간",
        line: "버티는 구조지만 여유가 적습니다. 원가나 배달비가 조금만 올라도 적자로 넘어갑니다."
      };
    }
    if (margin < 30) {
      return {
        key: "good", label: "양호 구간",
        line: "할인과 광고를 감당할 수 있는 구조입니다. 다만 여유분을 넘는 할인은 바로 손실입니다."
      };
    }
    return {
      key: "stable", label: "안정 구간",
      line: "건당 이익이 충분합니다. 재투자 한도를 정해 두면 주문을 늘리면서도 마진을 지킬 수 있습니다."
    };
  }

  function rows(r) {
    return [
      { key: "cost", label: "재료·원가", amount: r.cost },
      { key: "fee", label: "앱·결제 수수료", amount: r.feeTotal },
      { key: "delivery", label: "점주 부담 배달비", amount: r.delivery },
      { key: "discount", label: "할인·리뷰이벤트", amount: r.discount },
      { key: "packaging", label: "포장·부자재", amount: r.packaging }
    ];
  }

  function breakdownBar(r) {
    var segments = [];
    rows(r).forEach(function (row) {
      if (row.amount > 0) {
        segments.push('<span class="calc-seg is-' + row.key + '" style="width:' +
          Math.min(100, (row.amount / Math.max(1, r.supply)) * 100).toFixed(2) + '%"></span>');
      }
    });
    if (r.net > 0) {
      segments.push('<span class="calc-seg is-net" style="width:' +
        Math.min(100, (r.net / Math.max(1, r.supply)) * 100).toFixed(2) + '%"></span>');
    }
    return '<div class="calc-bar" role="img" aria-label="판매가 대비 비용 구조">' + segments.join("") + "</div>";
  }

  function breakdownTable(r) {
    var body = rows(r).map(function (row) {
      var share = r.supply > 0 ? (row.amount / r.supply) * 100 : 0;
      return '<tr>' +
        '<th scope="row"><span class="calc-dot is-' + row.key + '" aria-hidden="true"></span>' + row.label + "</th>" +
        "<td>" + won(row.amount) + "원</td>" +
        "<td>" + (row.amount > 0 ? pct(share) + "%" : "—") + "</td>" +
        "</tr>";
    }).join("");

    body += '<tr class="is-total">' +
      '<th scope="row"><span class="calc-dot is-net" aria-hidden="true"></span>남는 돈(순이익)</th>' +
      "<td>" + won(r.net) + "원</td>" +
      "<td>" + pct(r.margin) + "%</td>" +
      "</tr>";

    return '<table class="calc-table">' +
      "<caption class=\"sr-only\">판매가 " + won(r.price) + "원 기준 비용 구조</caption>" +
      "<thead><tr><th scope=\"col\">항목</th><th scope=\"col\">금액</th><th scope=\"col\">판매가 대비</th></tr></thead>" +
      "<tbody>" + body + "</tbody></table>";
  }

  function buildPrescriptions(r, o, extra) {
    var items = [];
    var supply = r.supply;
    var deficit = Math.max(0, supply * 0.2 - r.net);
    var price20 = r.margin < 20 ? priceToReachMargin(o, 20) : minPriceForMargin(o, 20);
    var minOrder = price20 ? Math.ceil(price20 / 1000) * 1000 : null;
    var store = extra.store;
    var storeDiff = store.net - r.net;
    var doubled = extra.upsize;
    var headroom = r.net - supply * 0.2;

    if (r.net <= 0) {
      items.push({
        title: price20 ? "판매가를 " + won(price20) + "원으로 올리기" : "판매가만으로는 해결되지 않는 구조",
        body: price20
          ? "지금 판매가 " + won(r.price) + "원에서 " + won(price20) + "원으로 올리면 같은 원가율·수수료율 기준으로 실마진 20%에 닿습니다. " +
            "배달 메뉴만 가격을 따로 두는 방식(배달 전용 세트·사이드 구성)이 손님 저항이 가장 적습니다."
          : "수수료와 배달비를 합친 비율이 남길 수 있는 몫보다 큽니다. 가격 조정 전에 요금제 구간이나 배달 방식을 먼저 확인해야 합니다."
      });
      items.push({
        title: "건당 고정비 " + won(r.delivery + r.discount + r.packaging) + "원부터 줄이기",
        body: "배달비 " + won(r.delivery) + "원, 할인 " + won(r.discount) + "원, 포장 " + won(r.packaging) +
          "원은 판매가와 상관없이 매 건 붙습니다. 프로모션을 끄고 최소주문금액을 " +
          (minOrder ? won(minOrder) + "원" : "현재 객단가의 1.5배") + " 이상으로 올리면 고정비 비중이 눈에 띄게 내려갑니다."
      });
      items.push({
        title: "원가 " + won(Math.min(r.cost, Math.ceil(deficit))) + "원 절감 여지 확인",
        body: "20% 마진까지 " + won(deficit) + "원이 부족합니다. 매출 상위 메뉴 3개의 재료 단가를 다시 견적 내고, " +
          "양을 줄이지 않으면서 부자재 단가를 낮추는 쪽부터 보세요. 원가율이 " + pct(r.cost / Math.max(1, supply) * 100) + "%이므로 2~3%p만 내려도 차이가 큽니다."
      });
      return items;
    }

    if (r.margin < 20) {
      items.push({
        title: price20 ? "판매가 " + won(r.price) + "원 → " + won(price20) + "원" : "가격 조정만으로는 부족",
        body: price20
          ? "같은 원가율·수수료율을 가정하면 건당 " + won(r.net) + "원에서 " + won(supply * 0.2) + "원 이상으로 올라갑니다(실마진 20%). " +
            "한 번에 올리기 어렵다면 1,000원 인상과 사이드 추가를 함께 두는 편이 덜 튑니다."
          : "수수료·원가 비율이 너무 높아 가격만으로 20%에 닿지 않습니다. 아래 두 가지를 함께 적용해야 합니다."
      });
      items.push({
        title: minOrder ? "최소주문금액 " + won(minOrder) + "원" : "객단가 올리기",
        body: "지금 구조에서 20% 마진이 유지되는 최소 판매가는 " + (minOrder ? won(minOrder) + "원" : "계산 불가") + "입니다. " +
          "배달비 " + won(r.delivery) + "원은 정액이라, 1만 원 주문과 2만 원 주문에 똑같이 붙습니다. " +
          "세트·사이드 묶음으로 객단가를 올리는 쪽이 수수료 협상보다 빠를 때가 많습니다."
      });
      items.push({
        title: "매장·포장과 배달 가격을 분리",
        body: "같은 메뉴를 매장에서 팔면 건당 " + won(store.net) + "원(실마진 " + pct(store.margin) + "%)이 남습니다. 배달은 " +
          won(r.net) + "원이니 차이가 " + won(storeDiff) + "원입니다. 이 차이의 절반만 배달 메뉴 가격에 반영해도 마진이 " +
          pct(r.margin) + "%에서 " + pct(r.margin + (storeDiff / 2) / Math.max(1, supply) * 100) + "%대로 올라갑니다."
      });
      items.push({
        title: "할인은 ‘재방문 조건’으로 바꾸기",
        body: "할인 " + won(r.discount) + "원은 월 100건이면 " + won(r.discount * 100) + "원입니다. 즉시 할인 대신 다음 방문 쿠폰으로 돌리면 " +
          "같은 비용으로 주문 수가 아니라 재방문을 삽니다. 쿠폰 사용률을 2주 기록해 실제 비용으로 다시 계산하세요."
      });
      if (doubled && doubled.margin > r.margin) {
        items.push({
          title: "객단가 1.5배 시나리오: 실마진 " + pct(doubled.margin) + "%",
          body: "판매가를 " + won(Math.round(r.price * 1.5)) + "원으로 올리고 원가율·수수료율이 그대로라면 건당 " + won(doubled.net) +
            "원이 남습니다. 다만 주문 수가 줄 수 있으니 2주 동안 주문 수와 함께 비교해야 합니다."
        });
      }
      return items;
    }

    /* 20% 이상 */
    items.push({
      title: "여유분 " + won(headroom) + "원 안에서만 할인하기",
      body: "실마진 20%를 지키는 한도는 건당 " + won(headroom) + "원입니다. 지금 할인은 " + won(r.discount) + "원이므로 " +
        (headroom > r.discount ? "아직 " + won(headroom - r.discount) + "원 여유가 있습니다." : "이미 한도에 가깝습니다. 추가 할인은 마진을 직접 깎습니다.") +
        " 리뷰이벤트를 새로 열 때는 이 한도부터 확인하세요."
    });
    items.push({
      title: "매장 판매와 비교: 차이 " + won(storeDiff) + "원",
      body: "같은 판매가로 매장에서 팔면 건당 " + won(store.net) + "원(실마진 " + pct(store.margin) + "%)이 남습니다. " +
        "배달은 " + won(r.net) + "원입니다. 배달 비중이 " + (r.discount > 0 ? "높고 할인까지 붙어 있다면" : "높다면") +
        " 포장 주문을 매장 픽업으로 돌리는 안내 문구 하나가 가장 싼 개선입니다."
    });
    items.push({
      title: "목표 월 순이익까지 " + (extra.monthly ? won(extra.monthly) + "건" : "계산 불가"),
      body: extra.monthly
        ? "월 " + won(extra.monthly) + "건, 하루 " + won(extra.daily) + "건(월 30일 기준)입니다. 지금 주문량보다 크게 높다면 " +
          "주문을 늘리는 일보다 건당 이익을 키우는 쪽이 먼저입니다. 세트 구성이나 사이드 추가가 가격 인상보다 저항이 적습니다."
        : "건당 순이익이 0 이하이면 필요 건수를 계산할 수 없습니다. 가격·원가를 먼저 조정하세요."
    });
    if (doubled && doubled.margin > r.margin) {
      items.push({
        title: "객단가 1.5배 시나리오: 실마진 " + pct(doubled.margin) + "%",
        body: "판매가 " + won(Math.round(r.price * 1.5)) + "원 기준이면 건당 " + won(doubled.net) + "원, 실마진 " + pct(doubled.margin) +
          "%입니다. 배달비·포장비가 고정비라 객단가가 오를수록 마진율이 올라갑니다."
      });
    }
    return items;
  }

  function render() {
    var o = readInputs();
    var out = $("calc-output");
    if (!out) return;

    if (!(o.price > 0)) {
      out.innerHTML = '<div class="calc-card calc-empty">' +
        "<h2>판매가를 입력해 주세요</h2>" +
        "<p>메뉴 판매가를 넣으면 건당 순이익과 실마진율이 바로 계산됩니다.</p>" +
        "</div>";
      return;
    }

    var r = compute(o);
    var band = bandOf(r.margin, r.net);
    var store = storeScenario(o);
    var upsize = compute(Object.assign({}, o, { price: Math.round(o.price * 1.5) }));
    var monthly = r.net > 0 && o.target > 0 ? Math.ceil(o.target / r.net) : null;
    var daily = monthly ? Math.ceil(monthly / 30) : null;
    var monthlyRevenue = monthly ? monthly * r.price : null;

    var prescriptions = buildPrescriptions(r, o, {
      store: store, upsize: upsize, monthly: monthly, daily: daily
    });

    var prescHtml = prescriptions.map(function (p, i) {
      return '<li class="calc-rx">' +
        '<span class="calc-rx-num">' + (i + 1) + "</span>" +
        '<div><h4>' + p.title + "</h4><p>" + p.body + "</p></div>" +
        "</li>";
    }).join("");

    var targetHtml;
    if (monthly) {
      targetHtml =
        '<div class="calc-target-grid">' +
          '<div class="calc-target-item"><span>필요 월 주문</span><strong>' + won(monthly) + "</strong><em>건</em></div>" +
          '<div class="calc-target-item"><span>필요 하루 주문</span><strong>' + won(daily) + "</strong><em>건</em></div>" +
          '<div class="calc-target-item"><span>필요 월 매출</span><strong>' + won(monthlyRevenue / 10000) + "</strong><em>만 원</em></div>" +
        "</div>" +
        '<p class="calc-target-note">목표 월 순이익 ' + won(o.target) + "원 ÷ 건당 순이익 " + won(r.net) +
        "원 = 월 " + won(monthly) + "건(월 30일 기준). 광고비·임대료·인건비 같은 매장 고정비는 포함하지 않은 숫자입니다.</p>";
    } else {
      targetHtml = '<p class="calc-target-note is-warn">건당 순이익이 0원 이하이면 필요한 주문 건수를 계산할 수 없습니다. 판매가·원가·고정비를 먼저 조정하세요.</p>';
    }

    var vatLine = o.vat === "taxable"
      ? "부가세 포함가로 보고 공급가액 " + won(r.supply) + "원(부가세 " + won(r.vatAmount) + "원)을 매출로 잡았습니다."
      : "부가세 면세로 보고 판매가 전액을 매출로 잡았습니다.";
    var feeLine = o.feeVat === "included"
      ? "수수료는 부가세 별도 기준으로 10%를 더해 계산했습니다."
      : "수수료 요율을 그대로 적용했습니다.";

    out.innerHTML =
      '<div class="calc-result-card">' +
        '<div class="calc-result-head">' +
          '<span class="calc-band is-' + band.key + '">' + band.label + "</span>" +
          '<p class="calc-band-legend">10% 미만 위험 · 10~20% 주의 · 20~30% 양호 · 30% 이상 안정</p>' +
          '<p class="calc-result-kicker">건당 남는 돈</p>' +
          '<p class="calc-result-main' + (r.net <= 0 ? " is-loss" : "") + '">' +
            '<strong>' + won(r.net) + "</strong><span>원</span>" +
          "</p>" +
          '<p class="calc-result-sub">실마진율 <b>' + pct(r.margin) + "%</b> · 판매가 " + won(r.price) + "원 기준</p>" +
          '<p class="calc-result-line">' + band.line + "</p>" +
        "</div>" +

        '<div class="calc-compare">' +
          '<div class="calc-compare-item"><span>할인 전 순이익</span><strong>' + won(r.net + r.discount) + "원</strong>" +
            "<small>할인 " + won(r.discount) + "원 반영 전</small></div>" +
          '<div class="calc-compare-item"><span>할인 후 순이익</span><strong>' + won(r.net) + "원</strong>" +
            "<small>지금 조건</small></div>" +
          '<div class="calc-compare-item"><span>매장 판매 시</span><strong>' + won(store.net) + "원</strong>" +
            "<small>실마진 " + pct(store.margin) + "%</small></div>" +
        "</div>" +

        '<div class="calc-breakdown">' +
          "<h3>비용 구조</h3>" +
          breakdownBar(r) +
          breakdownTable(r) +
          '<p class="calc-breakdown-note"> ' + vatLine + " " + feeLine + " 수수료율을 곱하는 기준금액은 ‘" +
            (o.feeBase === "pre" ? "할인 전 판매가" : "할인 후 결제금액") + "’로 계산했습니다.</p>" +
        "</div>" +

        '<div class="calc-target">' +
          "<h3>목표 월 순이익 " + wonShort(o.target) + "이면</h3>" +
          targetHtml +
        "</div>" +

        '<div class="calc-rx-block">' +
          "<h3>실마진 " + pct(r.margin) + "% 구간에서 지금 할 일</h3>" +
          '<ol class="calc-rx-list">' + prescHtml + "</ol>" +
        "</div>" +

        '<div class="calc-actions">' +
          '<button type="button" class="btn btn-primary" id="calc-copy">결과 요약 복사하기</button>' +
          '<a class="btn btn-ghost" href="index.html#diagnosis">1분 가게 운영 자가진단</a>' +
        "</div>" +

        '<div class="calc-cta">' +
          "<h3>채널이 여러 개면, 이 계산을 다섯 번 해야 합니다</h3>" +
          "<p><b>15만 원 매장 정산·마진 자동화 시트 세팅</b>은 채널별 정산표를 매달 같은 형식으로 집계되게 만들고, " +
          "메뉴별 마진이 낮은 항목을 자동으로 표시합니다. <b>50만~100만 원대 정산·리뷰 분석 대행</b>은 채널별 마진과 리뷰 원인을 함께 정리해 드립니다.</p>" +
          '<div class="calc-cta-row">' +
            '<a class="btn btn-primary" href="https://open.kakao.com/o/shuRn7Zi" target="_blank" rel="noopener">카카오톡으로 상담·견적 문의</a>' +
            '<a class="btn btn-text" href="mailto:pokoh@naver.com?subject=%5B%EB%A7%88%EC%A7%84%20%EA%B3%84%EC%82%B0%EA%B8%B0%5D%20%EC%A0%95%EC%82%B0%C2%B7%EB%A7%88%EC%A7%84%20%EB%AC%B8%EC%9D%98">이메일로 보내기</a>' +
          "</div>" +
        "</div>" +
      "</div>";

    bindCopy(r, o, monthly, daily, monthlyRevenue, band, store);
  }

  function summaryText(r, o, monthly, daily, monthlyRevenue, band) {
    var lines = [];
    lines.push("[뜰랩 비즈 마진 계산기] 1건 정산 요약");
    lines.push("- 판매가: " + won(r.price) + "원 (" + (o.vat === "taxable" ? "부가세 포함가" : "부가세 면세") + ")");
    lines.push("- 재료·원가: " + won(r.cost) + "원" + (o.costMode === "rate" ? " (원가율 " + pct(o.costRate) + "%)" : ""));
    lines.push("- 포장·부자재: " + won(r.packaging) + "원");
    lines.push("- 중개수수료: " + won(r.commission) + "원 (" + pct(o.commission) + "%" + (o.feeVat === "included" ? " + 부가세" : "") + ")");
    lines.push("- 결제수수료: " + won(r.payment) + "원 (" + pct(o.payment) + "%" + (o.feeVat === "included" ? " + 부가세" : "") + ")");
    lines.push("- 점주 부담 배달비: " + won(r.delivery) + "원");
    lines.push("- 할인·리뷰이벤트: " + won(r.discount) + "원");
    lines.push("= 건당 순이익: " + won(r.net) + "원 (실마진율 " + pct(r.margin) + "%, " + band.label + ")");
    if (monthly) {
      lines.push("- 목표 월 순이익 " + won(o.target) + "원 → 월 " + won(monthly) + "건 / 하루 " + won(daily) + "건 (월 30일 기준), 필요 월 매출 " + won(monthlyRevenue) + "원");
    }
    lines.push("- 계산: https://levistyle.github.io/ddlelab-biz/margin-calculator.html");
    lines.push("(입력값에 따른 추정치이며 실제 정산 금액과 다를 수 있습니다.)");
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

  var toastTimer = null;
  function toast(message) {
    var el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  function bindCopy(r, o, monthly, daily, monthlyRevenue, band) {
    var btn = $("calc-copy");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var text = summaryText(r, o, monthly, daily, monthlyRevenue, band);
      copyText(text).then(function () {
        toast("결과 요약을 복사했습니다. 카톡·메모장에 붙여넣으세요.");
      }).catch(function () {
        toast("복사가 막혔습니다. 결과 표의 숫자를 직접 옮겨 주세요.");
      });
    });
  }

  /* ---------------------------------------------------------
     3. 이벤트
     --------------------------------------------------------- */
  function setCostMode(mode, syncValue) {
    state.costMode = mode;
    var rateInput = $("calc-cost-rate");
    var amountInput = $("calc-cost-amount");
    var price = val("calc-price", 0);

    if (syncValue && price > 0) {
      if (mode === "amount") {
        amountInput.value = won(price * val("calc-cost-rate", 0) / 100);
      } else {
        rateInput.value = price > 0 ? String(Math.round((val("calc-cost-amount", 0) / price) * 1000) / 10) : "0";
      }
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-costmode]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-costmode") === mode ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-costmode-field]"), function (f) {
      var isActive = f.getAttribute("data-costmode-field") === mode;
      f.hidden = !isActive;
      if (isActive) {
        var input = f.querySelector("input");
        if (input) input.setAttribute("aria-label", mode === "rate" ? "원가율 퍼센트" : "원가 금액");
      }
    });
    render();
  }

  function applyPreset(key) {
    state.preset = key;
    var preset = PRESETS[key];
    Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-preset") === key ? "true" : "false");
    });
    if (!preset) { render(); return; }

    $("calc-price").value = won(preset.price);
    $("calc-cost-rate").value = preset.costRate;
    $("calc-cost-amount").value = won(preset.costAmount);
    $("calc-packaging").value = won(preset.packaging);
    $("calc-commission").value = preset.commission;
    $("calc-payment").value = preset.payment;
    $("calc-delivery").value = won(preset.delivery);
    $("calc-discount").value = won(preset.discount);
    $("calc-vat").value = preset.vat;
    $("calc-fee-vat").value = preset.feeVat;
    $("calc-fee-base").value = preset.feeBase;
    setCostMode(preset.costMode, false);
  }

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

    // 스크롤 없이 렌더링되는 환경(검색 로봇, 전체 화면 캡처, 인쇄)에서도 내용이 숨은 채 남지 않도록
    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (t) { t.classList.add("in"); });
      io.disconnect();
    }, 1500);
  }

  function init() {
    initReveal();
    var form = $("calc-form");
    if (!form) return;

    form.addEventListener("input", function () {
      if (state.preset !== "custom") {
        state.preset = "custom";
        Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (b) {
          b.setAttribute("aria-pressed", b.getAttribute("data-preset") === "custom" ? "true" : "false");
        });
      }
      render();
    });
    form.addEventListener("change", render);
    MONEY_FIELDS.forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener("blur", function () { formatMoneyField(el); });
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    Array.prototype.forEach.call(document.querySelectorAll("[data-costmode]"), function (b) {
      b.addEventListener("click", function () {
        setCostMode(b.getAttribute("data-costmode"), true);
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-preset]"), function (b) {
      b.addEventListener("click", function () {
        applyPreset(b.getAttribute("data-preset"));
      });
    });

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
