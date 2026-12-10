/* =========================================================
   뜰랩 비즈 — 배달앱 손익 계산기 4종
   탭1 건당 실수령 마진 / 탭2 프로모션 참여 판별 /
   탭3 광고비·ROAS 손익 / 탭4 배달 적정가 역산
   순수 JavaScript, 외부 라이브러리 없음.
   입력값은 브라우저 안에서만 계산되며 서버로 전송되지 않습니다.
   ========================================================= */
(function () {
  "use strict";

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

  /* 행사 유형 예시값 — 부담 비율 구조를 보여주기 위한 예시입니다. */
  var PROMO_PRESETS = {
    custom: null,
    baemin: { total: 3000, owner: 2000, extra: 0, growth: 10, feeBase: "pre" },
    coupang: { total: 4000, owner: 3000, extra: 0, growth: 15, feeBase: "pre" },
    hq: { total: 3000, owner: 1000, extra: 0, growth: 8, feeBase: "pre" }
  };

  var state = {
    costMode: "rate",
    preset: "custom",
    promoPreset: "custom",
    adMode: "net",
    dpriceVat: "included",
    linked: { promo: true, ad: true, dprice: true },
    summary: { margin: "", promo: "", ad: "", dprice: "" }
  };

  /* ---------------------------------------------------------
     공통 유틸
     --------------------------------------------------------- */
  function $(id) { return document.getElementById(id); }
  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function won(n) { return Math.round(n || 0).toLocaleString("ko-KR"); }
  function wonShort(n) {
    if (n >= 10000 && n % 10000 === 0) return won(n / 10000) + "만 원";
    return won(n) + "원";
  }
  function pct(n) { return (Math.round((n || 0) * 10) / 10).toFixed(1); }
  function wonSign(n) {
    var v = Math.round(n || 0);
    if (v > 0) return "+" + won(v);
    if (v < 0) return "−" + won(Math.abs(v));
    return "0";
  }
  function ceilTo(n, unit) { return Math.ceil(n / unit) * unit; }
  function manwon(n) {
    if (n >= 10000) {
      var m = Math.round(n / 10000 * 10) / 10;
      return (m % 1 === 0 ? won(m) : m.toLocaleString("ko-KR")) + "만 원";
    }
    return won(n) + "원";
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function val(id, fallback) {
    var el = $(id);
    if (!el) return fallback || 0;
    var n = parseFloat(String(el.value).replace(/[^0-9.\-]/g, ""));
    return isFinite(n) ? n : (fallback || 0);
  }
  function txt(id, fallback) {
    var el = $(id);
    return el ? Number(String(el.value).replace(/[^0-9]/g, "")) || 0 : (fallback || 0);
  }

  function formatMoneyField(el) {
    if (!el || !el.hasAttribute("data-money")) return;
    var raw = String(el.value).replace(/[^0-9]/g, "");
    el.value = raw === "" ? "" : Number(raw).toLocaleString("ko-KR");
  }

  function setMoney(id, n) {
    var el = $(id);
    if (el) el.value = (n === "" || n === null || !isFinite(n)) ? "" : won(n);
  }
  function setNum(id, n) {
    var el = $(id);
    if (el) el.value = (n === "" || n === null || !isFinite(n)) ? "" : n;
  }

  /* ---------------------------------------------------------
     탭 1 — 건당 실수령 마진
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
      costRate: clamp(val("calc-cost-rate", 0), 0, 100),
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

  function bandOf(margin, net) {
    if (net <= 0) {
      return { key: "loss", label: "손실 구조", line: "지금 조건으로는 팔수록 손해입니다. 가격이나 고정비를 먼저 바꿔야 합니다." };
    }
    if (margin < 10) return { key: "danger", label: "위험 구간", line: "한 건 남는 돈이 판매가의 10% 미만입니다. 주문이 늘어도 통장은 잘 늘지 않습니다." };
    if (margin < 20) return { key: "caution", label: "주의 구간", line: "버티는 구조지만 여유가 적습니다. 원가나 배달비가 조금만 올라도 적자로 넘어갑니다." };
    if (margin < 30) return { key: "good", label: "양호 구간", line: "할인과 광고를 감당할 수 있는 구조입니다. 다만 여유분을 넘는 할인은 바로 손실입니다." };
    return { key: "stable", label: "안정 구간", line: "건당 이익이 충분합니다. 재투자 한도를 정해 두면 주문을 늘리면서도 마진을 지킬 수 있습니다." };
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
      return "<tr>" +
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
      '<caption class="sr-only">판매가 ' + won(r.price) + "원 기준 비용 구조</caption>" +
      '<thead><tr><th scope="col">항목</th><th scope="col">금액</th><th scope="col">판매가 대비</th></tr></thead>' +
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

  function rxHtml(items) {
    return items.map(function (p, i) {
      return '<li class="calc-rx">' +
        '<span class="calc-rx-num">' + (i + 1) + "</span>" +
        "<div><h4>" + p.title + "</h4><p>" + p.body + "</p></div>" +
        "</li>";
    }).join("");
  }

  function renderMargin() {
    var o = readInputs();
    var out = $("calc-output");
    if (!out) return;

    if (!(o.price > 0)) {
      out.innerHTML = '<div class="calc-card calc-empty">' +
        "<h2>판매가를 입력해 주세요</h2>" +
        "<p>메뉴 판매가를 넣으면 건당 순이익과 실마진율이 바로 계산됩니다.</p>" +
        "</div>";
      state.summary.margin = "";
      return;
    }

    var r = compute(o);
    var band = bandOf(r.margin, r.net);
    var store = storeScenario(o);
    var upsize = compute(Object.assign({}, o, { price: Math.round(o.price * 1.5) }));
    var monthly = r.net > 0 && o.target > 0 ? Math.ceil(o.target / r.net) : null;
    var daily = monthly ? Math.ceil(monthly / 30) : null;
    var monthlyRevenue = monthly ? monthly * r.price : null;

    var prescriptions = buildPrescriptions(r, o, { store: store, upsize: upsize, monthly: monthly, daily: daily });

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
            "<strong>" + won(r.net) + "</strong><span>원</span>" +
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
          '<ol class="calc-rx-list">' + rxHtml(prescriptions) + "</ol>" +
        "</div>" +

        '<div class="calc-actions">' +
          '<button type="button" class="btn btn-primary" data-copy="margin">결과 요약 복사하기</button>' +
          '<a class="btn btn-ghost" href="index.html#diagnosis">1분 가게 운영 자가진단</a>' +
        "</div>" +

        '<p class="calc-tab-link">이 행사에 들어가도 남을까? <button type="button" data-goto="2">2번 탭 프로모션 참여 판별 보기 <span aria-hidden="true">→</span></button></p>' +

        '<div class="calc-cta">' +
          "<h3>채널이 여러 개면, 이 계산을 다섯 번 해야 합니다</h3>" +
          "<p><b>15만 원 매장 정산·마진 자동화 시트 세팅</b>은 채널별 정산표를 매달 같은 형식으로 집계되게 만들고, " +
          "메뉴별 마진이 낮은 항목을 자동으로 표시합니다. <b>50만~100만 원대 정산·리뷰 분석 대행</b>은 채널별 마진과 리뷰 원인을 함께 정리해 드립니다.</p>" +
          '<div class="calc-cta-row">' +
            '<a class="btn btn-primary" href="https://open.kakao.com/o/shuRn7Zi" target="_blank" rel="noopener">카카오톡으로 상담·견적 문의</a>' +
            '<a class="btn btn-text" href="mailto:datapd@ddlelab.com?subject=%5B%EB%A7%88%EC%A7%84%20%EA%B3%84%EC%82%B0%EA%B8%B0%5D%20%EC%A0%95%EC%82%B0%C2%B7%EB%A7%88%EC%A7%84%20%EB%AC%B8%EC%9D%98">이메일로 보내기</a>' +
          "</div>" +
        "</div>" +
      "</div>";

    state.summary.margin = [
      "[뜰랩 비즈 손익 계산기 · 1번 탭] 1건 정산 요약",
      "- 판매가: " + won(r.price) + "원 (" + (o.vat === "taxable" ? "부가세 포함가" : "부가세 면세") + ")",
      "- 재료·원가: " + won(r.cost) + "원" + (o.costMode === "rate" ? " (원가율 " + pct(o.costRate) + "%)" : ""),
      "- 포장·부자재: " + won(r.packaging) + "원",
      "- 중개수수료: " + won(r.commission) + "원 (" + pct(o.commission) + "%" + (o.feeVat === "included" ? " + 부가세" : "") + ")",
      "- 결제수수료: " + won(r.payment) + "원 (" + pct(o.payment) + "%" + (o.feeVat === "included" ? " + 부가세" : "") + ")",
      "- 점주 부담 배달비: " + won(r.delivery) + "원",
      "- 할인·리뷰이벤트: " + won(r.discount) + "원",
      "= 건당 순이익: " + won(r.net) + "원 (실마진율 " + pct(r.margin) + "%, " + band.label + ")",
      monthly ? "- 목표 월 순이익 " + won(o.target) + "원 → 월 " + won(monthly) + "건 / 하루 " + won(daily) + "건 (월 30일 기준), 필요 월 매출 " + won(monthlyRevenue) + "원" : "",
      "- 계산: https://ddlelab.com/margin-calculator.html",
      "(입력값에 따른 추정치이며 실제 정산 금액과 다를 수 있습니다.)"
    ].filter(function (l) { return l !== ""; }).join("\n");
  }

  /* ---------------------------------------------------------
     탭 2 — 프로모션 참여 판별
     --------------------------------------------------------- */
  function readPromo() {
    var total = Math.max(0, val("promo-total", 0));
    var owner = clamp(Math.max(0, val("promo-owner", 0)), 0, total);
    return {
      price: Math.max(0, val("promo-price", 0)),
      cost: Math.max(0, val("promo-cost", 0)),
      packaging: Math.max(0, val("promo-packaging", 0)),
      commission: Math.max(0, val("promo-commission", 0)),
      payment: Math.max(0, val("promo-payment", 0)),
      delivery: Math.max(0, val("promo-delivery", 0)),
      baseDiscount: Math.max(0, val("promo-base-discount", 0)),
      total: total,
      owner: owner,
      extra: Math.max(0, val("promo-extra", 0)),
      orders: Math.max(0, val("promo-orders", 0)),
      growth: Math.max(0, val("promo-growth", 0)),
      feeVat: $("promo-fee-vat").value,
      feeBase: $("promo-fee-base").value,
      vat: $("promo-vat").value
    };
  }

  function promoScenario(o, owner, totalDiscount) {
    var vatRate = o.vat === "taxable" ? 0.1 : 0;
    var ownerPart = clamp(owner, 0, totalDiscount);
    var customerPay = Math.max(0, o.price - o.baseDiscount - totalDiscount);
    var supply = o.price / (1 + vatRate);            /* 1번 탭과 같은 기준: 할인 전 판매가 */
    var support = (totalDiscount - ownerPart) + o.extra;
    var feeMul = o.feeVat === "included" ? 1.1 : 1;
    var feeBaseAmount = o.feeBase === "pre" ? o.price : customerPay;
    var commission = Math.round(feeBaseAmount * o.commission / 100 * feeMul);
    var payment = Math.round(feeBaseAmount * o.payment / 100 * feeMul);
    var feeTotal = commission + payment;
    /* 손님에게 나간 할인은 매출에서 빠지고, 그중 점주 몫이 아닌 부분은 지원금으로 돌아옵니다 */
    var net = supply + support - o.cost - o.packaging - o.delivery - feeTotal - o.baseDiscount - totalDiscount;
    var margin = supply > 0 ? (net / supply) * 100 : 0;
    return {
      net: net, margin: margin, supply: supply, support: support,
      ownerPart: ownerPart, customerPay: customerPay,
      commission: commission, payment: payment, feeTotal: feeTotal,
      feeBaseAmount: feeBaseAmount
    };
  }

  function renderPromo() {
    var out = $("promo-output");
    if (!out) return;
    var o = readPromo();

    /* 지원금 표시 */
    var supportNote = $("promo-support-note");
    if (supportNote) {
      var sup = Math.max(0, o.total - o.owner);
      supportNote.textContent = o.total <= 0
        ? "총 할인액을 넣으면 점주 부담과 지원금이 나뉩니다."
        : "본사·플랫폼 지원금 " + won(sup) + "원 (총 할인 " + won(o.total) + "원 − 점주 부담 " + won(o.owner) + "원)으로 계산합니다." +
          (sup === 0 && o.total > 0 ? " 점주가 할인 전액을 부담하는 조건입니다." : "");
    }

    if (!(o.price > 0)) {
      out.innerHTML = '<div class="calc-card calc-empty"><h2>판매가를 입력해 주세요</h2><p>행사 전 판매가를 넣으면 참여 전후 손익이 바로 비교됩니다.</p></div>';
      state.summary.promo = "";
      return;
    }

    var before = promoScenario(o, 0, 0);
    var after = promoScenario(o, o.owner, o.total);
    var zeroOwner = promoScenario(o, 0, o.total);
    var delta = after.net - before.net;

    /* 손익분기 주문 증가율 */
    var growthBreak = null;
    if (after.net > 0 && before.net > 0) growthBreak = (before.net / after.net - 1) * 100;

    /* 최대 허용 점주 부담: 지원금이 전부일 때의 건당 이익 */
    var maxOwner = zeroOwner.net;

    /* 예상 총이익 */
    var dailyBefore = o.orders > 0 ? o.orders * before.net : null;
    var dailyAfter = o.orders > 0 ? o.orders * (1 + o.growth / 100) * after.net : null;

    var verdict;
    if (after.net <= 0) {
      verdict = { key: "loss", label: "이 조건이면 손해", line: "1건 팔 때마다 " + won(Math.abs(after.net)) + "원이 나갑니다. 주문이 늘수록 손실도 같이 늘어납니다." };
    } else if (delta >= 0) {
      verdict = { key: "stable", label: "참여가 이득", line: "지원금이 점주 부담보다 커서 1건 이익이 오히려 늘어납니다. 주문이 그대로여도 총이익이 큽니다." };
    } else if (growthBreak !== null && o.growth >= growthBreak) {
      verdict = { key: "good", label: "참여 가능", line: "예상 주문 증가율이 손익분기를 넘습니다. 다만 실제 증가율이 예상보다 낮으면 바로 손실로 바뀝니다." };
    } else if (growthBreak !== null) {
      verdict = { key: "caution", label: "주문이 더 늘어야 본전", line: "주문이 최소 " + pct(growthBreak) + "% 늘지 않으면 행사 전보다 총이익이 줄어듭니다." };
    } else {
      verdict = { key: "caution", label: "조건 확인 필요", line: "주문 증가율을 저울질하기 전에 건당 이익 구조부터 확인하세요." };
    }

    var compareHtml =
      '<div class="calc-compare">' +
        '<div class="calc-compare-item"><span>참여 전 1건</span><strong>' + won(before.net) + "원</strong><small>실마진 " + pct(before.margin) + "%</small></div>" +
        '<div class="calc-compare-item"><span>참여 후 1건</span><strong>' + won(after.net) + "원</strong><small>실마진 " + pct(after.margin) + "%</small></div>" +
        '<div class="calc-compare-item"><span>건당 차이</span><strong class="' + (delta < 0 ? "is-down" : "is-up") + '">' + wonSign(delta) + "원</strong><small>점주 부담 " + won(o.owner) + "원 기준</small></div>" +
      "</div>";

    var growthText = growthBreak === null
      ? (after.net <= 0 ? "계산 불가" : "0")
      : (growthBreak <= 0 ? "0" : pct(growthBreak));
    var growthUnit = growthBreak === null ? "" : "%";

    var growthNote;
    if (after.net <= 0) {
      growthNote = "참여 후 1건 이익이 0원 이하입니다. 이때는 주문이 아무리 늘어도 총이익이 커지지 않고, 오히려 손실이 비례해 커집니다.";
    } else if (before.net <= 0) {
      growthNote = "지금도 1건 이익이 0원 이하입니다. 행사 참여가 오히려 적자를 줄이는 경우이므로, 손익분기 증가율보다 가격·원가 구조를 먼저 보세요.";
    } else if (growthBreak <= 0) {
      growthNote = "지원금이 점주 부담보다 커서 참여 후 이익이 더 큽니다. 주문이 늘지 않아도 총이익이 늘어납니다.";
    } else {
      growthNote = "참여 전 1건 이익 " + won(before.net) + "원 ÷ 참여 후 " + won(after.net) + "원 = " + (after.net > 0 ? (before.net / after.net).toFixed(2) : "-") +
        "배. 최소 +" + pct(growthBreak) + "% 늘어야 행사 전과 총이익이 같아집니다.";
    }

    var ownerNote;
    if (maxOwner <= 0) {
      ownerNote = "점주 부담이 0원이어도(지원금이 할인 전액) 1건 이익이 0원 이하입니다. 할인 구조가 아니라 가격·원가·수수료를 먼저 봐야 합니다.";
    } else if (maxOwner >= o.total) {
      ownerNote = "총 할인이 " + won(o.total) + "원이라 점주 부담만으로는 적자가 되지 않습니다. 남는 " + won(o.owner) + "원 부담은 감수할 수 있는지로 판단하세요.";
    } else {
      ownerNote = "점주 부담이 " + won(Math.round(maxOwner)) + "원을 넘으면 1건마다 손해입니다. 지금 부담은 " + won(o.owner) + "원입니다.";
    }

    var dailyNote;
    if (dailyBefore === null || dailyAfter === null) {
      dailyNote = "하루 평균 주문을 넣으면 행사 전후 하루 총이익을 함께 비교합니다.";
    } else {
      var diffDaily = dailyAfter - dailyBefore;
      dailyNote = "하루 " + won(o.orders) + "건 × " + won(before.net) + "원 = " + won(dailyBefore) + "원 → 하루 " + won(o.orders * (1 + o.growth / 100)) +
        "건 × " + won(after.net) + "원 = " + won(dailyAfter) + "원. 하루 " + wonSign(diffDaily) + "원입니다.";
    }

    /* 표 */
    var tableRows =
      '<tr><th scope="row">행사 전 할인(평소)</th><td>' + won(o.baseDiscount) + "원</td><td>" + (o.baseDiscount > 0 ? "매 건 나가는 할인" : "—") + "</td></tr>" +
      '<tr><th scope="row">행사 총 할인</th><td>' + won(o.total) + "원</td><td>손님이 받는 금액</td></tr>" +
      '<tr><th scope="row">그중 점주 부담</th><td>' + won(o.owner) + "원</td><td>" + (o.total > 0 ? pct(o.owner / o.total * 100) + "%" : "—") + "</td></tr>" +
      '<tr><th scope="row">본사·플랫폼 지원</th><td>' + won(Math.max(0, o.total - o.owner)) + "원</td><td>" + (o.total > 0 ? pct(Math.max(0, o.total - o.owner) / o.total * 100) + "%" : "—") + "</td></tr>" +
      '<tr><th scope="row">추가 지원금</th><td>' + won(o.extra) + "원</td><td>배달비·쿠폰 지원</td></tr>" +
      '<tr><th scope="row">손님이 내는 금액</th><td>' + won(after.customerPay) + "원</td><td>할인 적용 후</td></tr>" +
      '<tr><th scope="row">수수료 기준금액</th><td>' + won(after.feeBaseAmount) + "원</td><td>" + (o.feeBase === "pre" ? "할인 전 기준" : "할인 차감 후 기준") + "</td></tr>" +
      '<tr class="is-total"><th scope="row">참여 후 1건 이익</th><td>' + won(after.net) + "원</td><td>" + pct(after.margin) + "%</td></tr>";

    var tableHtml = '<table class="calc-table">' +
      '<caption class="sr-only">행사 할인과 지원금 구성</caption>' +
      '<thead><tr><th scope="col">항목</th><th scope="col">금액</th><th scope="col">비고</th></tr></thead>' +
      "<tbody>" + tableRows + "</tbody></table>";

    /* 처방 */
    var rx = [];
    if (after.net <= 0) {
      rx.push({
        title: "점주 부담을 " + won(Math.max(0, Math.round(maxOwner))) + "원 이하로 협상하기",
        body: maxOwner <= 0
          ? "이 할인 구조에서는 어느 정도 부담하든 적자입니다. 총 할인을 줄이거나, 판매가를 올리거나, 행사 자체를 건너뛰는 판단이 맞습니다."
          : "본사·플랫폼 지원금을 " + won(Math.round(o.owner - maxOwner)) + "원 더 받으면 본전이 됩니다. 공동 프로모션은 지원 비율을 먼저 물어보세요."
      });
      rx.push({
        title: "주문 증가율과 무관하게 손실",
        body: "1건 이익이 " + won(after.net) + "원이면 100건을 팔 때 " + won(Math.abs(after.net) * 100) + "원 손실입니다. ‘주문이 늘면 괜찮아진다’가 성립하지 않는 구조입니다."
      });
      rx.push({
        title: "같은 예산을 다른 곳에 쓰기",
        body: "점주 부담 " + won(o.owner) + "원 × 예상 주문 " + won(o.orders * (1 + o.growth / 100)) + "건 = 하루 " +
          won(o.owner * o.orders * (1 + o.growth / 100)) + "원을 행사에 쓰는 셈입니다. 이 돈으로 리뷰 쿠폰이나 포장 할인을 돌리는 편이 남습니다."
      });
    } else if (delta >= 0) {
      rx.push({
        title: "주문만 늘면 그대로 이익",
        body: "참여 후 1건 이익이 " + won(after.net) + "원으로 참여 전보다 " + won(delta) + "원 많습니다. 지원 조건이 유지되는 기간 동안은 주문 증가가 곧 이익입니다."
      });
      rx.push({
        title: "지원이 끝난 뒤를 미리 계산",
        body: "지원금이 사라져 점주가 할인 " + won(o.total) + "원을 전부 부담하면 1건 이익은 " +
          won(promoScenario(o, o.total, o.total).net) + "원입니다. 행사 종료일과 이후 가격을 함께 정해 두세요."
      });
      rx.push({
        title: "주문이 몰리는 시간대 확인",
        body: "예상 증가율 " + pct(o.growth) + "%는 조리·포장 여력이 받쳐줘야 실제 매출이 됩니다. 하루 " +
          won(Math.round(o.orders * (1 + o.growth / 100))) + "건을 감당할 수 있는지 피크 시간 기준으로 보세요."
      });
    } else {
      rx.push({
        title: "손익분기 주문 증가율 +" + growthText + "%가 기준",
        body: "예상 증가율이 " + pct(o.growth) + "%라면 손익분기보다 " + pct(Math.abs(o.growth - (growthBreak || 0))) + "%p " +
          (growthBreak !== null && o.growth >= growthBreak ? "높습니다. 조건을 지킬 수 있는지가 관건입니다." : "낮습니다. 이 상태로는 행사 기간에 총이익이 줄어듭니다.") +
          " 행사 3일차에 실제 주문 수를 확인해 중단 여부를 정하세요."
      });
      rx.push({
        title: "점주 부담 500원 낮추면",
        body: (function () {
          var alt = promoScenario(o, Math.max(0, o.owner - 500), o.total);
          var altGrowth = alt.net > 0 ? (before.net / alt.net - 1) * 100 : null;
          return "1건 이익 " + won(alt.net) + "원, 손익분기 " + (altGrowth === null ? "계산 불가" : "+" + pct(Math.max(0, altGrowth)) + "%") +
            "로 내려갑니다. 할인 금액을 줄이는 대신 지원 비율을 올리는 협상이 더 쉽습니다.";
        })()
      });
      rx.push({
        title: "세트·사이드로 객단가를 올려 붙이기",
        body: "할인은 판매가에서 빠지지만 포장비·배달비는 그대로입니다. 행사에 사이드나 음료를 붙여 객단가를 " + won(Math.round(o.price * 0.2)) +
          "원만 올려도 1건 이익이 그만큼 늘어 손익분기 증가율이 크게 낮아집니다."
      });
    }
    if (o.baseDiscount > 0) {
      rx.push({
        title: "평소 할인과 행사 할인이 겹치는지 확인",
        body: "평소 할인 " + won(o.baseDiscount) + "원에 행사 할인 " + won(o.total) + "원이 더해져 손님은 " + won(o.baseDiscount + o.total) +
          "원을 받습니다. 행사 기간에는 평소 할인을 끄는 것만으로 점주 부담을 " + won(o.baseDiscount) + "원 줄일 수 있습니다."
      });
    }

    out.innerHTML =
      '<div class="calc-result-card">' +
        '<div class="calc-result-head">' +
          '<span class="calc-band is-' + verdict.key + '">' + verdict.label + "</span>" +
          '<p class="calc-band-legend">1건 이익 · 손익분기 주문 증가율 · 하루 총이익으로 판단합니다</p>' +
          '<p class="calc-result-kicker">행사 참여 후 1건에 남는 돈</p>' +
          '<p class="calc-result-main' + (after.net <= 0 ? " is-loss" : "") + '">' +
            "<strong>" + won(after.net) + "</strong><span>원</span>" +
          "</p>" +
          '<p class="calc-result-sub">참여 전 <b>' + won(before.net) + "원</b>보다 <b class=\"" + (delta < 0 ? "is-down" : "is-up") + "\">" +
            won(Math.abs(delta)) + "원 " + (delta < 0 ? "적습니다" : (delta > 0 ? "많습니다" : "같습니다")) + "</b></p>" +
          '<p class="calc-result-line">' + verdict.line + "</p>" +
        "</div>" +

        compareHtml +

        '<div class="calc-target">' +
          "<h3>버틸 수 있는 선</h3>" +
          '<div class="calc-target-grid">' +
            '<div class="calc-target-item"><span>최대 허용 점주 부담</span><strong>' + won(Math.max(0, maxOwner)) + "</strong><em>원</em></div>" +
            '<div class="calc-target-item"><span>손익분기 주문 증가율</span><strong>+' + growthText + "</strong><em>" + growthUnit + "</em></div>" +
            '<div class="calc-target-item"><span>예상 하루 총이익</span><strong>' + (dailyAfter === null ? "—" : won(dailyAfter)) + "</strong><em>원</em></div>" +
          "</div>" +
          '<p class="calc-target-note">' + ownerNote + "</p>" +
          '<p class="calc-target-note">' + growthNote + "</p>" +
          '<p class="calc-target-note">' + dailyNote + "</p>" +
        "</div>" +

        '<div class="calc-breakdown">' +
          "<h3>할인과 지원금 구성</h3>" +
          tableHtml +
          '<p class="calc-breakdown-note">참여 전 1건 이익 ' + won(before.net) + "원은 1번 탭과 같은 방식(판매가 − 원가 − 포장비 − 수수료 − 배달비 − 평소 할인)으로 계산했습니다.</p>" +
        "</div>" +

        '<div class="calc-rx-block"><h3>이 조건에서 할 일</h3><ol class="calc-rx-list">' + rxHtml(rx) + "</ol></div>" +

        '<div class="calc-actions">' +
          '<button type="button" class="btn btn-primary" data-copy="promo">결과 요약 복사하기</button>' +
          '<a class="btn btn-ghost" href="margin-calculator.html#calculator" data-goto-link="1">1번 탭으로 돌아가기</a>' +
        "</div>" +

        '<p class="calc-tab-link">광고비는 얼마까지 써도 본전일까? <button type="button" data-goto="3">3번 탭 광고비·ROAS 손익 보기 <span aria-hidden="true">→</span></button></p>' +
      "</div>";

    state.summary.promo = [
      "[뜰랩 비즈 손익 계산기 · 2번 탭] 프로모션 참여 판별",
      "- 행사 전 판매가: " + won(o.price) + "원 (평소 할인 " + won(o.baseDiscount) + "원)",
      "- 행사 총 할인: " + won(o.total) + "원 (점주 부담 " + won(o.owner) + "원 / 본사·플랫폼 " + won(Math.max(0, o.total - o.owner)) + "원 / 추가 지원 " + won(o.extra) + "원)",
      "- 참여 전 1건 이익: " + won(before.net) + "원 (실마진 " + pct(before.margin) + "%)",
      "- 참여 후 1건 이익: " + won(after.net) + "원 (실마진 " + pct(after.margin) + "%), 차이 " + wonSign(delta) + "원",
      "- 최대 허용 점주 부담: " + won(Math.max(0, maxOwner)) + "원",
      "- 손익분기 최소 주문 증가율: " + (growthBreak === null ? (after.net <= 0 ? "계산 불가 (주문이 늘수록 적자 확대)" : "0%") : "+" + pct(Math.max(0, growthBreak)) + "%"),
      dailyAfter === null ? "" : "- 하루 " + won(o.orders) + "건 기준 총이익: " + won(dailyBefore) + "원 → " + won(dailyAfter) + "원 (" + wonSign(dailyAfter - dailyBefore) + "원)",
      "- 판단: " + verdict.label,
      "- 계산: https://ddlelab.com/margin-calculator.html",
      "(입력값에 따른 추정치이며 실제 정산 금액과 다를 수 있습니다.)"
    ].filter(function (l) { return l !== ""; }).join("\n");
  }

  /* ---------------------------------------------------------
     탭 3 — 광고비·ROAS 손익
     --------------------------------------------------------- */
  function readAd() {
    var aov = Math.max(0, val("ad-aov", 0));
    var net = state.adMode === "rate"
      ? Math.round(aov * clamp(val("ad-margin", 0), 0, 100) / 100)
      : Math.max(0, val("ad-net", 0));
    var marginRate = aov > 0 ? (net / aov) * 100 : 0;
    return {
      aov: aov,
      net: net,
      marginRate: marginRate,
      budget: Math.max(0, val("ad-budget", 0)),
      cvr: clamp(val("ad-cvr", 0), 0, 100),
      roas: val("ad-roas", 0),
      cpc: Math.max(0, val("ad-cpc", 0))
    };
  }

  function renderAd() {
    var out = $("ad-output");
    if (!out) return;
    var o = readAd();

    if (!(o.aov > 0)) {
      out.innerHTML = '<div class="calc-card calc-empty"><h2>객단가를 입력해 주세요</h2><p>주문 1건 결제금액을 넣으면 손익분기 ROAS가 바로 나옵니다.</p></div>';
      state.summary.ad = "";
      return;
    }

    var breakRoas = o.marginRate > 0 ? 10000 / o.marginRate : null;
    var minOrders = o.net > 0 && o.budget > 0 ? Math.ceil(o.budget / o.net) : null;
    var clickCap = o.net > 0 && o.cvr > 0 ? o.net * o.cvr / 100 : null;
    var clicksAtCap = clickCap ? o.budget / clickCap : null;
    var ordersFromBudget = minOrders;

    var verdict;
    if (o.net <= 0) {
      verdict = { key: "loss", label: "광고를 켜면 무조건 손실", line: "1건에서 남는 돈이 0원 이하이면 광고로 주문이 늘어도 이익이 늘지 않습니다. 광고보다 가격·원가가 먼저입니다." };
    } else if (o.roas > 0 && breakRoas && o.roas < breakRoas) {
      verdict = { key: "caution", label: "지금 ROAS는 본전 아래", line: "광고 매출이 커도 마진으로 돌아오는 돈이 광고비보다 적습니다. 입찰가를 낮추거나 마진을 올려야 합니다." };
    } else if (o.roas > 0) {
      verdict = { key: "good", label: "본전은 넘었습니다", line: "지금 ROAS가 손익분기를 넘습니다. 다만 광고를 보고 들어온 주문만 계산한 값인지 확인하세요." };
    } else {
      verdict = { key: "good", label: "기준선을 먼저 잡았습니다", line: "지금 ROAS를 넣으면 본전 대비 어디에 있는지 바로 비교해 드립니다." };
    }

    var roasRows = [10, 15, 20, 25, 30, 40, 50].map(function (m) {
      var cur = Math.abs(m - o.marginRate) < 0.15;
      return "<tr" + (cur ? ' class="is-current"' : "") + "><th scope=\"row\">마진율 " + m + "%</th><td>" + won(10000 / m) + "%</td><td>광고비 30만 원이면 매출 " + manwon(300000 * (100 / m)) + "</td></tr>";
    }).join("");

    var roasTable = '<table class="calc-table is-compact">' +
      '<caption class="sr-only">마진율별 손익분기 ROAS</caption>' +
      '<thead><tr><th scope="col">1건 마진율</th><th scope="col">손익분기 ROAS</th><th scope="col">예시</th></tr></thead>' +
      "<tbody>" + roasRows + "</tbody></table>";

    var compareHtml =
      '<div class="calc-compare">' +
        '<div class="calc-compare-item"><span>본전 최소 추가 주문</span><strong>' + (minOrders === null ? "—" : won(minOrders) + "건") + "</strong><small>월 광고비 ÷ 건당 이익</small></div>" +
        '<div class="calc-compare-item"><span>클릭당 최대 광고비</span><strong>' + (clickCap === null ? "—" : won(clickCap) + "원") + "</strong><small>이 단가 위로 입찰하면 손실</small></div>" +
        '<div class="calc-compare-item"><span>예산 다 쓰면</span><strong>' + (ordersFromBudget === null ? "—" : "약 " + won(clicksAtCap) + "클릭") + "</strong><small>" + (minOrders === null ? "—" : "주문 " + won(minOrders) + "건") + "</small></div>" +
      "</div>";

    var currentBlock = "";
    if (o.roas > 0 && breakRoas) {
      var gap = o.roas - breakRoas;
      var adRevenue = o.budget * o.roas / 100;
      var adProfit = adRevenue * (o.marginRate / 100) - o.budget;
      currentBlock =
        '<div class="calc-target">' +
          "<h3>지금 ROAS " + pct(o.roas) + "%와 비교하면</h3>" +
          '<div class="calc-target-grid">' +
            '<div class="calc-target-item"><span>본전 대비</span><strong>' + (gap >= 0 ? "+" : "−") + won(Math.abs(gap)) + "</strong><em>%p</em></div>" +
            '<div class="calc-target-item"><span>광고 기여 매출</span><strong>' + won(adRevenue / 10000) + "</strong><em>만 원</em></div>" +
            '<div class="calc-target-item"><span>광고로 남는 돈</span><strong class="' + (adProfit < 0 ? "is-down" : "is-up") + '">' + wonSign(adProfit) + "</strong><em>원</em></div>" +
          "</div>" +
          '<p class="calc-target-note">광고비 ' + won(o.budget) + "원으로 매출 " + won(adRevenue) + "원이 났고, 그 매출의 마진율이 " + pct(o.marginRate) +
          "%이므로 마진 " + won(adRevenue * o.marginRate / 100) + "원에서 광고비를 뺀 금액입니다. " +
          (adProfit < 0 ? "지금은 광고가 이익을 깎고 있습니다." : "광고비를 회수하고 남았습니다.") + "</p>" +
        "</div>";
    }

    var cpcBlock = "";
    if (o.cpc > 0 && clickCap) {
      var ordersByCpc = o.cpc > 0 ? (o.budget / o.cpc) * (o.cvr / 100) : 0;
      var profitByCpc = ordersByCpc * o.net - o.budget;
      cpcBlock =
        '<div class="calc-target">' +
          "<h3>클릭당 " + won(o.cpc) + "원으로 입찰하면</h3>" +
          '<div class="calc-target-grid">' +
            '<div class="calc-target-item"><span>예상 주문</span><strong>' + won(ordersByCpc) + "</strong><em>건</em></div>" +
            '<div class="calc-target-item"><span>예산 소진 클릭</span><strong>' + won(o.budget / o.cpc) + "</strong><em>회</em></div>" +
            '<div class="calc-target-item"><span>광고로 남는 돈</span><strong class="' + (profitByCpc < 0 ? "is-down" : "is-up") + '">' + wonSign(profitByCpc) + "</strong><em>원</em></div>" +
          "</div>" +
          '<p class="calc-target-note">클릭당 상한 ' + won(clickCap) + "원 대비 " + (o.cpc > clickCap ? won(o.cpc - clickCap) + "원 비쌉니다. 이 단가를 유지하면 주문이 나와도 광고비에서 손해가 납니다." : won(clickCap - o.cpc) + "원 여유가 있습니다. 이 단가까지는 버틸 수 있습니다.") + "</p>" +
        "</div>";
    }

    var rx = [];
    if (o.net <= 0) {
      rx.push({ title: "광고를 잠시 끄고 마진부터", body: "건당 이익이 " + won(o.net) + "원이면 광고로 주문 1건을 얻을 때마다 손실이 늘어납니다. 손익분기 ROAS 자체가 계산되지 않는 구조이므로, 판매가·원가를 먼저 고치세요." });
    } else {
      rx.push({
        title: "손익분기 ROAS " + won(breakRoas) + "%를 기준선으로",
        body: "광고비 10만 원이면 광고 매출이 약 " + manwon(100000 * breakRoas / 100) + "은 되어야 본전입니다. 관리자 화면 ROAS가 이보다 낮은 날은 입찰가를 낮추거나 광고를 끄는 편이 낫습니다."
      });
      rx.push({
        title: "클릭당 " + won(clickCap) + "원 아래로 입찰",
        body: "건당 이익 " + won(o.net) + "원 × 전환율 " + pct(o.cvr) + "% = " + won(clickCap) + "원. 클릭 100번에 주문 5건이면 클릭 한 번에 " + won(clickCap) + "원까지 쓸 수 있다는 뜻입니다. 이보다 비싸면 주문이 나와도 남지 않습니다."
      });
      rx.push({
        title: "월 " + won(o.budget) + "원이면 추가 주문 " + won(minOrders) + "건",
        body: "하루 " + won(Math.ceil(minOrders / 30)) + "건을 광고로 더 만들어야 본전입니다. 단골의 재주문까지 광고 성과로 잡히면 실제보다 좋아 보이므로, 광고를 끈 주간과 비교해 순수 증가분으로 확인하세요."
      });
      if (o.roas > 0 && breakRoas && o.roas < breakRoas) {
        rx.push({
          title: "지금 구조에서 광고비를 줄이면 " + won((breakRoas - o.roas) / 100 * o.budget) + "원 회복",
          body: "ROAS " + pct(o.roas) + "%는 본전보다 " + won(breakRoas - o.roas) + "%p 낮습니다. 같은 예산에서 광고를 절반으로 줄이면 손실도 절반이 됩니다. 객단가가 높은 메뉴·시간대에만 광고를 거는 편이 효율적입니다."
        });
      }
    }
    rx.push({
      title: "체험단·쿠폰 비용도 같은 예산에 넣기",
      body: "체험단 1건에 3만 원을 쓰고 그 손님이 재방문하지 않으면, 그 비용은 건당 이익 " + won(Math.max(0, o.net)) + "원 기준 " +
        (o.net > 0 ? Math.ceil(30000 / o.net) + "건을 팔아야" : "계산 불가") + " 메워집니다. 광고비와 같은 칸에서 비교해야 판단이 됩니다."
    });

    out.innerHTML =
      '<div class="calc-result-card">' +
        '<div class="calc-result-head">' +
          '<span class="calc-band is-' + verdict.key + '">' + verdict.label + "</span>" +
          '<p class="calc-band-legend">손익분기 ROAS · 본전 주문 수 · 클릭당 상한 세 가지로 봅니다</p>' +
          '<p class="calc-result-kicker">광고비를 뽑고 본전이 되는 ROAS</p>' +
          '<p class="calc-result-main' + (breakRoas === null ? " is-loss" : "") + '">' +
            "<strong>" + (breakRoas === null ? "—" : won(breakRoas)) + "</strong><span>%</span>" +
          "</p>" +
          '<p class="calc-result-sub">건당 마진율 <b>' + pct(o.marginRate) + "%</b> 기준 · 광고 매출이 광고비의 " +
            (breakRoas === null ? "—" : (breakRoas / 100).toFixed(2) + "배") + "는 되어야 본전</p>" +
          '<p class="calc-result-line">' + verdict.line + "</p>" +
        "</div>" +

        compareHtml +

        '<div class="calc-target">' +
          "<h3>손익분기 계산 근거</h3>" +
          '<div class="calc-target-grid">' +
            '<div class="calc-target-item"><span>평균 객단가</span><strong>' + won(o.aov) + "</strong><em>원</em></div>" +
            '<div class="calc-target-item"><span>건당 남는 돈</span><strong>' + won(o.net) + "</strong><em>원</em></div>" +
            '<div class="calc-target-item"><span>월 광고 예산</span><strong>' + won(o.budget) + "</strong><em>원</em></div>" +
          "</div>" +
          '<p class="calc-target-note">' +
            '손익분기 ROAS = 1 ÷ 마진율(' + pct(o.marginRate) + '%) → ' + (breakRoas === null ? "계산 불가" : won(breakRoas) + "%") +
            ". 본전 추가 주문 = 월 광고비 ÷ 건당 이익(" + won(o.net) + "원) → " + (minOrders === null ? "계산 불가" : won(minOrders) + "건") +
            ". 클릭당 상한 = 건당 이익 × 전환율(" + pct(o.cvr) + "%) → " + (clickCap === null ? "계산 불가" : won(clickCap) + "원") + "입니다.</p>" +
        "</div>" +

        currentBlock +
        cpcBlock +

        '<div class="calc-breakdown">' +
          "<h3>마진율별 손익분기 ROAS</h3>" +
          roasTable +
          '<p class="calc-breakdown-note">마진율이 낮을수록 광고로 본전을 뽑기 어려워집니다. 같은 ROAS 400%라도 마진율 25%는 본전, 20%는 손실입니다.</p>' +
        "</div>" +

        '<div class="calc-rx-block"><h3>이 조건에서 할 일</h3><ol class="calc-rx-list">' + rxHtml(rx) + "</ol></div>" +

        '<div class="calc-actions">' +
          '<button type="button" class="btn btn-primary" data-copy="ad">결과 요약 복사하기</button>' +
          '<a class="btn btn-ghost" href="margin-calculator.html#calculator" data-goto-link="1">1번 탭으로 돌아가기</a>' +
        "</div>" +

        '<p class="calc-tab-link">배달값은 얼마로 받아야 홀만큼 남을까? <button type="button" data-goto="4">4번 탭 배달 적정가 역산 보기 <span aria-hidden="true">→</span></button></p>' +
      "</div>";

    state.summary.ad = [
      "[뜰랩 비즈 손익 계산기 · 3번 탭] 광고비·ROAS 손익",
      "- 평균 객단가: " + won(o.aov) + "원 / 건당 이익: " + won(o.net) + "원 (마진율 " + pct(o.marginRate) + "%)",
      "- 월 광고 예산: " + won(o.budget) + "원, 클릭→주문 전환율 " + pct(o.cvr) + "%",
      "= 손익분기 ROAS: " + (breakRoas === null ? "계산 불가" : won(breakRoas) + "%"),
      "= 본전 최소 추가 주문: " + (minOrders === null ? "계산 불가" : won(minOrders) + "건 (하루 " + Math.ceil(minOrders / 30) + "건)"),
      "= 클릭당 최대 광고비: " + (clickCap === null ? "계산 불가" : won(clickCap) + "원"),
      o.roas > 0 ? "- 지금 ROAS " + pct(o.roas) + "% → 본전 대비 " + (o.roas >= breakRoas ? "+" : "−") + won(Math.abs(o.roas - breakRoas)) + "%p" : "",
      o.cpc > 0 ? "- 지금 클릭당 " + won(o.cpc) + "원 → 상한 대비 " + (o.cpc > clickCap ? won(o.cpc - clickCap) + "원 초과" : won(clickCap - o.cpc) + "원 여유") : "",
      "- 판단: " + verdict.label,
      "- 계산: https://ddlelab.com/margin-calculator.html",
      "(입력값에 따른 추정치이며 실제 정산 금액과 다를 수 있습니다.)"
    ].filter(function (l) { return l !== ""; }).join("\n");
  }

  /* ---------------------------------------------------------
     탭 4 — 홀·포장 대비 배달 적정가 역산
     --------------------------------------------------------- */
  function readDprice() {
    return {
      store: Math.max(0, val("dprice-store", 0)),
      cost: Math.max(0, val("dprice-cost", 0)),
      card: clamp(val("dprice-card", 0), 0, 10),
      pack: Math.max(0, val("dprice-pack", 0)),
      commission: Math.max(0, val("dprice-commission", 0)),
      payment: Math.max(0, val("dprice-payment", 0)),
      delivery: Math.max(0, val("dprice-delivery", 0)),
      current: Math.max(0, val("dprice-current", 0)),
      feeVat: state.dpriceVat
    };
  }

  function renderDprice() {
    var out = $("dprice-output");
    if (!out) return;
    var o = readDprice();

    if (!(o.store > 0)) {
      out.innerHTML = '<div class="calc-card calc-empty"><h2>매장 판매가를 입력해 주세요</h2><p>홀에서 받는 가격을 넣으면 배달 적정가가 바로 나옵니다.</p></div>';
      state.summary.dprice = "";
      return;
    }

    var hallNet = o.store - o.cost - o.store * o.card / 100;
    var hallMargin = hallNet / o.store * 100;
    var feeMul = o.feeVat === "included" ? 1.1 : 1;
    var feeRate = (o.commission + o.payment) / 100 * feeMul;

    function deliveryNet(p) {
      return p * (1 - feeRate) - o.cost - o.pack - o.delivery;
    }

    var fixedCost = o.cost + o.pack + o.delivery;
    var sameNetRaw = (1 - feeRate) > 0 ? (hallNet + fixedCost) / (1 - feeRate) : null;
    var sameNet = sameNetRaw ? Math.round(sameNetRaw) : null;   /* 정확 계산값(원 단위 반올림) */
    var sameNetRound = sameNetRaw ? ceilTo(sameNetRaw, 100) : null;
    var sameMarginRaw = (1 - feeRate - hallMargin / 100) > 0 ? fixedCost / (1 - feeRate - hallMargin / 100) : null;
    var sameMargin = sameMarginRaw ? ceilTo(sameMarginRaw, 100) : null;

    var atHallPrice = deliveryNet(o.store);
    var diffAtHall = atHallPrice - hallNet;

    var currentNet = o.current > 0 ? deliveryNet(o.current) : null;
    var currentGap = currentNet === null ? null : currentNet - hallNet;

    var verdict;
    if (hallNet <= 0) {
      verdict = { key: "loss", label: "홀부터 적자", line: "매장 판매가에서 원가와 카드수수료를 빼면 남는 돈이 없습니다." };
    } else if (currentNet === null) {
      verdict = { key: "good", label: "기준 가격을 잡았습니다", line: "지금 배달 판매가를 넣으면 홀과 얼마나 차이 나는지 함께 보여드립니다." };
    } else if (currentGap >= 0) {
      verdict = { key: "stable", label: "홀보다 더 남습니다", line: "지금 배달 판매가면 홀보다 1건 이익이 큽니다." };
    } else if (currentGap > -1000) {
      verdict = { key: "caution", label: "거의 같습니다", line: "홀과 1,000원 안쪽 차이입니다. 배달 불편을 감안하면 무리하게 올릴 필요는 없습니다." };
    } else {
      verdict = { key: "loss", label: "배달이 덜 남습니다", line: "지금 가격이면 배달 1건이 홀보다 " + won(Math.abs(currentGap)) + "원 적게 남습니다." };
    }

    var compareHtml =
      '<div class="calc-compare">' +
        '<div class="calc-compare-item"><span>홀 1건 순이익</span><strong>' + won(hallNet) + "원</strong><small>실마진 " + pct(hallMargin) + "%</small></div>" +
        '<div class="calc-compare-item"><span>배달 1건 순이익</span><strong>' + (currentNet === null ? "—" : won(currentNet) + "원") + "</strong><small>" + (currentNet === null ? "지금 배달 판매가 입력" : "판매가 " + won(o.current) + "원 기준") + "</small></div>" +
        '<div class="calc-compare-item"><span>차이</span><strong class="' + (currentGap === null ? "" : (currentGap < 0 ? "is-down" : "is-up")) + '">' + (currentGap === null ? "—" : wonSign(currentGap) + "원") + "</strong><small>" + (currentGap === null ? "비교 전" : "배달 − 홀") + "</small></div>" +
      "</div>";

    var moq = sameNetRound || sameNet;
    var tableRows = [10000, 13000, 15000, 20000, 25000, 30000].map(function (amount) {
      var fixedShare = (o.pack + o.delivery) / amount * 100;
      var feeShare = amount * feeRate / amount * 100;
      return "<tr><th scope=\"row\">" + won(amount) + "원</th><td>" + pct(fixedShare) + "%</td><td>" + pct(feeShare) + "%</td><td>" + pct(fixedShare + feeShare) + "%</td></tr>";
    }).join("");

    var tableHtml = '<table class="calc-table is-compact">' +
      '<caption class="sr-only">주문금액별 고정비·수수료 비중</caption>' +
      '<thead><tr><th scope="col">주문금액</th><th scope="col">포장+배달비</th><th scope="col">수수료</th><th scope="col">합계</th></tr></thead>' +
      "<tbody>" + tableRows + "</tbody></table>";

    var rx = [];
    if (sameNet === null) {
      rx.push({ title: "수수료율이 100%에 가깝습니다", body: "입력한 수수료율이 100%를 넘으면 어떤 가격으로도 이익을 낼 수 없습니다. 수수료율과 부가세 옵션을 다시 확인하세요." });
    } else {
      rx.push({
        title: "배달 판매가를 " + won(sameNetRound) + "원으로",
        body: "홀 " + won(o.store) + "원에서 남는 " + won(hallNet) + "원과 같은 금액을 배달에서 남기려면 정확히 " + won(sameNet) + "원이 필요합니다. 100원 단위로 올린 " + won(sameNetRound) + "원을 기준으로 잡으세요. 100원 단위 가격이 부담되면 " + won(sameNet) + "원 그대로 두어도 홀과 같은 이익이 납니다."
      });
      if (currentNet !== null && currentGap !== null) {
        rx.push({
          title: currentGap < 0 ? "지금 가격은 홀보다 " + won(Math.abs(currentGap)) + "원 덜 남습니다" : "지금 가격은 홀보다 " + won(Math.abs(currentGap)) + "원 더 남습니다",
          body: currentGap < 0
            ? "현재 " + won(o.current) + "원이면 홀보다 " + won(Math.abs(currentGap)) + "원 적게 남습니다. 권장가 " + won(sameNetRound) + "원까지 " + won(Math.max(0, sameNetRound - o.current)) + "원 남았습니다. 한 번에 올리기 어렵다면 배달 전용 메뉴 구성(사이드·음료 포함)으로 객단가를 올리는 편이 저항이 적습니다."
            : "현재 " + won(o.current) + "원이면 홀보다 " + won(Math.abs(currentGap)) + "원 더 남습니다. 이 가격을 유지하고, 배달에서는 리뷰이벤트 같은 추가 할인을 최소화하세요."
        });
      }
      rx.push({
        title: "최소주문금액 " + won(ceilTo(moq, 1000)) + "원 이상",
        body: "포장 " + won(o.pack) + "원과 배달비 " + won(o.delivery) + "원은 주문 1건에 정액으로 붙습니다. " + won(ceilTo(moq, 1000)) +
          "원보다 작은 주문은 수수료 비중이 커져 홀보다 덜 남습니다. 앱의 최소주문금액을 이 값 근처로 두세요."
      });
      if (sameMargin === null) {
        rx.push({
          title: "같은 마진율은 구조적으로 불가능",
          body: "홀 마진율이 " + pct(hallMargin) + "%인데 배달 수수료율이 " + pct(feeRate * 100) + "%이므로, 어떤 가격으로도 같은 마진율을 맞출 수 없습니다. 같은 순이익을 기준으로 삼으세요."
        });
      } else {
        rx.push({
          title: "같은 마진율(" + pct(hallMargin) + "%)을 맞추려면 " + won(sameMargin) + "원",
          body: "수수료율 " + pct(feeRate * 100) + "%를 빼고도 같은 비율을 남기려면 이 가격이 필요합니다. 다만 손님이 받아들이기 어려운 수준이 될 수 있으니, 대개는 같은 순이익 기준(권장가)으로 맞추고 차이는 세트 구성으로 메우는 편이 현실적입니다."
        });
      }
      rx.push({
        title: "홀 판매가 그대로 올리면 " + won(Math.abs(diffAtHall)) + "원 " + (diffAtHall < 0 ? "덜 남습니다" : "더 남습니다"),
        body: "같은 " + won(o.store) + "원으로 배달에 올렸을 때 1건 이익은 " + won(atHallPrice) + "원입니다. 홀(" + won(hallNet) +
          "원)과 비교해 이 차이가 배달을 쓰는 비용입니다. 이 금액을 배달 편의 대가로 볼지, 가격에 반영할지가 판단 지점입니다."
      });
    }

    out.innerHTML =
      '<div class="calc-result-card">' +
        '<div class="calc-result-head">' +
          '<span class="calc-band is-' + verdict.key + '">' + verdict.label + "</span>" +
          '<p class="calc-band-legend">같은 순이익 기준 · 같은 마진율 기준을 나란히 봅니다</p>' +
          '<p class="calc-result-kicker">홀과 같은 돈이 남는 배달 판매가</p>' +
          '<p class="calc-result-main' + (sameNetRound === null ? " is-loss" : "") + '">' +
            "<strong>" + (sameNetRound === null ? "—" : won(sameNetRound)) + "</strong><span>원</span>" +
          "</p>" +
          '<p class="calc-result-sub">정확 계산값 <b>' + (sameNet === null ? "—" : won(sameNet) + "원") + "</b> · 홀 순이익 " + won(hallNet) + "원과 같아지는 가격</p>" +
          '<p class="calc-result-line">' + verdict.line + "</p>" +
        "</div>" +

        compareHtml +

        '<div class="calc-target">' +
          "<h3>같은 조건을 유지하는 가격</h3>" +
          '<div class="calc-target-grid">' +
            '<div class="calc-target-item"><span>같은 마진율 유지</span><strong>' + (sameMargin === null ? "불가" : won(sameMargin)) + "</strong><em>" + (sameMargin === null ? "" : "원") + "</em></div>" +
            '<div class="calc-target-item"><span>권장 최소주문금액</span><strong>' + won(ceilTo(moq, 1000)) + "</strong><em>원</em></div>" +
            '<div class="calc-target-item"><span>홀 판매가로 배달 시</span><strong class="' + (diffAtHall < 0 ? "is-down" : "is-up") + '">' + wonSign(diffAtHall) + "</strong><em>원</em></div>" +
          "</div>" +
          '<p class="calc-target-note">배달 수수료율은 ' + pct(o.commission) + "% + " + pct(o.payment) + "%에 " + (o.feeVat === "included" ? "부가세 10%를 더해 " : "부가세 없이 ") +
          pct(feeRate * 100) + "%로 계산했습니다. 홀 순이익은 매장 판매가에서 원가와 카드수수료(" + pct(o.card) + "%)만 뺀 값이고, 임대료·인건비는 포함하지 않았습니다.</p>" +
        "</div>" +

        '<div class="calc-breakdown">' +
          "<h3>주문금액별로 고정비가 차지하는 비중</h3>" +
          tableHtml +
          '<p class="calc-breakdown-note">포장·배달비는 주문금액과 상관없이 붙으므로, 금액이 작을수록 비중이 커집니다. 1만 원 주문과 3만 원 주문의 차이가 여기서 벌어집니다.</p>' +
        "</div>" +

        '<div class="calc-rx-block"><h3>이 조건에서 할 일</h3><ol class="calc-rx-list">' + rxHtml(rx) + "</ol></div>" +

        '<div class="calc-actions">' +
          '<button type="button" class="btn btn-primary" data-copy="dprice">결과 요약 복사하기</button>' +
          '<a class="btn btn-ghost" href="margin-calculator.html#calculator" data-goto-link="1">1번 탭으로 돌아가기</a>' +
        "</div>" +

        '<p class="calc-tab-link">행사까지 겹친다면? <button type="button" data-goto="2">2번 탭 프로모션 참여 판별 보기 <span aria-hidden="true">→</span></button></p>' +
      "</div>";

    state.summary.dprice = [
      "[뜰랩 비즈 손익 계산기 · 4번 탭] 배달 적정가 역산",
      "- 홀 판매가: " + won(o.store) + "원, 원가 " + won(o.cost) + "원, 카드수수료 " + pct(o.card) + "%",
      "= 홀 1건 순이익: " + won(hallNet) + "원 (실마진 " + pct(hallMargin) + "%)",
      "- 배달 추가 비용: 포장 " + won(o.pack) + "원, 배달비 " + won(o.delivery) + "원, 수수료 " + pct(feeRate * 100) + "%",
      "= 같은 순이익이 나오는 배달 판매가: " + (sameNet === null ? "계산 불가" : won(sameNet) + "원 (100원 올림 " + won(sameNetRound) + "원)"),
      "= 같은 마진율을 유지하는 배달 판매가: " + (sameMargin === null ? "구조적으로 불가" : won(sameMargin) + "원"),
      "- 홀 판매가 그대로 배달에 올리면: " + won(atHallPrice) + "원 (" + wonSign(diffAtHall) + "원)",
      currentNet === null ? "" : "- 지금 배달 판매가 " + won(o.current) + "원 → 1건 " + won(currentNet) + "원 (" + wonSign(currentGap) + "원)",
      "- 권장 최소주문금액: " + won(ceilTo(moq, 1000)) + "원 이상",
      "- 계산: https://ddlelab.com/margin-calculator.html",
      "(입력값에 따른 추정치이며 실제 정산 금액과 다를 수 있습니다.)"
    ].filter(function (l) { return l !== ""; }).join("\n");
  }

  /* ---------------------------------------------------------
     탭 전환
     --------------------------------------------------------- */
  function selectTab(n, focus) {
    var tabs = all("[data-tab]");
    var panels = all("[role='tabpanel']");
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === String(n);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      if (on && focus) t.focus();
    });
    panels.forEach(function (p) {
      p.hidden = p.id !== "calc-panel-" + n;
    });
    var bar = $("calc-tabs");
    if (bar && bar.getBoundingClientRect().top < 0) {
      bar.scrollIntoView({ block: "start" });
    }
  }

  /* ---------------------------------------------------------
     탭 간 값 연동
     --------------------------------------------------------- */
  function updateLinkState(tab) {
    var el = $(tab + "-link-state");
    if (!el) return;
    var linked = state.linked[tab];
    el.textContent = linked
      ? "1번 탭 값과 연동 중입니다. 1번 탭을 고치면 여기도 함께 바뀝니다."
      : "직접 입력한 값을 쓰고 있습니다. 1번 탭 값으로 맞추려면 옆 버튼을 누르세요.";
    el.classList.toggle("is-manual", !linked);
  }

  function syncPromo() {
    var o = readInputs();
    var r = compute(o);
    setMoney("promo-price", o.price);
    setMoney("promo-cost", r.cost);
    setMoney("promo-packaging", o.packaging);
    setNum("promo-commission", o.commission);
    setNum("promo-payment", o.payment);
    setMoney("promo-delivery", o.delivery);
    setMoney("promo-base-discount", o.discount);
    $("promo-fee-vat").value = o.feeVat;
    $("promo-fee-base").value = o.feeBase;
    $("promo-vat").value = o.vat;
  }

  function syncAd() {
    var o = readInputs();
    var r = compute(o);
    setMoney("ad-aov", o.price);
    setMoney("ad-net", r.net);
    setNum("ad-margin", Math.round(r.margin * 10) / 10);
  }

  function syncDprice() {
    var o = readInputs();
    var r = compute(o);
    setMoney("dprice-cost", r.cost);
    setMoney("dprice-pack", o.packaging);
    setNum("dprice-commission", o.commission);
    setNum("dprice-payment", o.payment);
    setMoney("dprice-delivery", o.delivery);
    state.dpriceVat = o.feeVat;
    all("[data-dpricevat]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-dpricevat") === o.feeVat ? "true" : "false");
    });
  }

  function syncTab(tab) {
    state.linked[tab] = true;
    if (tab === "promo") syncPromo();
    if (tab === "ad") syncAd();
    if (tab === "dprice") syncDprice();
    updateLinkState(tab);
  }

  function renderTab(tab) {
    if (tab === "promo") renderPromo();
    if (tab === "ad") renderAd();
    if (tab === "dprice") renderDprice();
  }

  /* ---------------------------------------------------------
     복사
     --------------------------------------------------------- */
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

  /* ---------------------------------------------------------
     이벤트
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

    all("[data-costmode]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-costmode") === mode ? "true" : "false");
    });
    all("[data-costmode-field]").forEach(function (f) {
      var isActive = f.getAttribute("data-costmode-field") === mode;
      f.hidden = !isActive;
      if (isActive) {
        var input = f.querySelector("input");
        if (input) input.setAttribute("aria-label", mode === "rate" ? "원가율 퍼센트" : "원가 금액");
      }
    });
    renderMargin();
    if (state.linked.promo) { syncPromo(); renderPromo(); }
    if (state.linked.ad) { syncAd(); renderAd(); }
    if (state.linked.dprice) { syncDprice(); renderDprice(); }
  }

  function setAdMode(mode, syncValue) {
    /* 모드를 바꿀 때 현재 값을 다른 단위로 옮겨 둔다 */
    if (syncValue) {
      if (mode === "rate") {
        var aov = val("ad-aov", 0);
        var net = val("ad-net", 0);
        setNum("ad-margin", aov > 0 ? Math.round((net / aov) * 1000) / 10 : 0);
      } else {
        var aov2 = val("ad-aov", 0);
        var rate = clamp(val("ad-margin", 0), 0, 100);
        setMoney("ad-net", Math.round(aov2 * rate / 100));
      }
    }
    state.adMode = mode;
    all("[data-admode]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-admode") === mode ? "true" : "false");
    });
    all("[data-admode-field]").forEach(function (f) {
      f.hidden = f.getAttribute("data-admode-field") !== mode;
    });
    renderAd();
  }

  function applyPreset(key) {
    state.preset = key;
    var preset = PRESETS[key];
    all("[data-preset]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-preset") === key ? "true" : "false");
    });
    if (!preset) { renderMargin(); return; }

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

  function applyPromoPreset(key) {
    state.promoPreset = key;
    all("[data-promo-preset]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-promo-preset") === key ? "true" : "false");
    });
    var p = PROMO_PRESETS[key];
    if (!p) { renderPromo(); return; }
    setMoney("promo-total", p.total);
    setMoney("promo-owner", p.owner);
    setMoney("promo-extra", p.extra);
    setNum("promo-growth", p.growth);
    $("promo-fee-base").value = p.feeBase;
    renderPromo();
  }

  function initReveal() {
    var targets = all(".reveal");
    if (!targets.length) return;
    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (t) { t.classList.add("in"); });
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
    targets.forEach(function (t) { io.observe(t); });

    setTimeout(function () {
      targets.forEach(function (t) { t.classList.add("in"); });
      io.disconnect();
    }, 1500);
  }

  function init() {
    initReveal();

    /* 탭 버튼 */
    all("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () { selectTab(b.getAttribute("data-tab")); });
      b.addEventListener("keydown", function (e) {
        var keys = { ArrowRight: 1, ArrowLeft: -1, Home: 0, End: 0 };
        if (!(e.key in keys)) return;
        e.preventDefault();
        var list = all("[data-tab]");
        var i = list.indexOf(b);
        var next = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : (i + keys[e.key] + list.length) % list.length;
        selectTab(list[next].getAttribute("data-tab"), true);
      });
    });

    /* 이동 버튼·링크 */
    document.addEventListener("click", function (e) {
      var goto = e.target.closest ? e.target.closest("[data-goto]") : null;
      if (goto) {
        e.preventDefault();
        selectTab(goto.getAttribute("data-goto"), true);
        return;
      }
      var link = e.target.closest ? e.target.closest("[data-goto-link]") : null;
      if (link) {
        e.preventDefault();
        selectTab(link.getAttribute("data-goto-link"));
        var bar = $("calc-tabs");
        if (bar) bar.scrollIntoView({ block: "start" });
        return;
      }
      var copyBtn = e.target.closest ? e.target.closest("[data-copy]") : null;
      if (copyBtn) {
        var key = copyBtn.getAttribute("data-copy");
        var text = state.summary[key];
        if (!text) { toast("먼저 값을 입력해 주세요."); return; }
        copyText(text).then(function () {
          toast("결과 요약을 복사했습니다. 카톡·메모장에 붙여넣으세요.");
        }).catch(function () {
          toast("복사가 막혔습니다. 결과 표의 숫자를 직접 옮겨 주세요.");
        });
      }
    });

    /* 1번 탭 */
    var form = $("calc-form");
    if (form) {
      form.addEventListener("input", function () {
        if (state.preset !== "custom") {
          state.preset = "custom";
          all("[data-preset]").forEach(function (b) {
            b.setAttribute("aria-pressed", b.getAttribute("data-preset") === "custom" ? "true" : "false");
          });
        }
        renderMargin();
        ["promo", "ad", "dprice"].forEach(function (tab) {
          if (state.linked[tab]) { syncTab(tab); renderTab(tab); }
        });
      });
      form.addEventListener("change", renderMargin);
      form.addEventListener("submit", function (e) { e.preventDefault(); });
    }

    all("[data-costmode]").forEach(function (b) {
      b.addEventListener("click", function () { setCostMode(b.getAttribute("data-costmode"), true); });
    });
    all("[data-preset]").forEach(function (b) {
      b.addEventListener("click", function () { applyPreset(b.getAttribute("data-preset")); });
    });

    /* 2번 탭 */
    var promoForm = $("promo-form");
    if (promoForm) {
      promoForm.addEventListener("input", function (e) {
        if (e.target.hasAttribute && e.target.hasAttribute("data-link-base")) {
          state.linked.promo = false;
          updateLinkState("promo");
        }
        if (state.promoPreset !== "custom") {
          state.promoPreset = "custom";
          all("[data-promo-preset]").forEach(function (b) {
            b.setAttribute("aria-pressed", b.getAttribute("data-promo-preset") === "custom" ? "true" : "false");
          });
        }
        renderPromo();
      });
      promoForm.addEventListener("change", renderPromo);
      promoForm.addEventListener("submit", function (e) { e.preventDefault(); });
    }
    all("[data-promo-preset]").forEach(function (b) {
      b.addEventListener("click", function () { applyPromoPreset(b.getAttribute("data-promo-preset")); });
    });

    /* 3번 탭 */
    var adForm = $("ad-form");
    if (adForm) {
      adForm.addEventListener("input", function (e) {
        if (e.target.hasAttribute && e.target.hasAttribute("data-link-base")) {
          state.linked.ad = false;
          updateLinkState("ad");
        }
        renderAd();
      });
      adForm.addEventListener("change", renderAd);
      adForm.addEventListener("submit", function (e) { e.preventDefault(); });
    }
    all("[data-admode]").forEach(function (b) {
      b.addEventListener("click", function () { setAdMode(b.getAttribute("data-admode"), true); });
    });

    /* 4번 탭 */
    var dpriceForm = $("dprice-form");
    if (dpriceForm) {
      dpriceForm.addEventListener("input", function (e) {
        if (e.target.hasAttribute && e.target.hasAttribute("data-link-base")) {
          state.linked.dprice = false;
          updateLinkState("dprice");
        }
        renderDprice();
      });
      dpriceForm.addEventListener("change", renderDprice);
      dpriceForm.addEventListener("submit", function (e) { e.preventDefault(); });
    }
    all("[data-dpricevat]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.dpriceVat = b.getAttribute("data-dpricevat");
        all("[data-dpricevat]").forEach(function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        renderDprice();
      });
    });

    /* 연동 버튼 */
    all("[data-sync]").forEach(function (b) {
      b.addEventListener("click", function () {
        var tab = b.getAttribute("data-sync");
        syncTab(tab);
        renderTab(tab);
        toast("1번 탭 값으로 맞췄습니다.");
      });
    });

    /* 금액 칸 콤마 */
    all("[data-money]").forEach(function (el) {
      el.addEventListener("blur", function () { formatMoneyField(el); });
    });

    /* 초기값 */
    syncPromo();
    syncAd();
    syncDprice();
    updateLinkState("promo");
    updateLinkState("ad");
    updateLinkState("dprice");
    renderMargin();
    renderPromo();
    renderAd();
    renderDprice();
    selectTab("1");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
