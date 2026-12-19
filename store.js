/* 뜰랩스토어 · 상품 선택, 구매 신청 모달, Web3Forms 접수 */
(function () {
  "use strict";

  var dialog = document.getElementById("store-apply-dialog");
  var form = document.getElementById("store-apply-form");
  if (!dialog || !form) return;

  var productNameEl = document.getElementById("store-apply-product-name");
  var nameInput = document.getElementById("store-apply-name");
  var emailInput = document.getElementById("store-apply-email");
  var memoInput = document.getElementById("store-apply-memo");
  var consentInput = document.getElementById("store-apply-consent");
  var statusEl = document.getElementById("store-apply-status");
  var submitBtn = document.getElementById("store-apply-submit");
  var closeBtn = document.getElementById("store-apply-close");
  var cancelBtn = document.getElementById("store-apply-cancel");
  var successEl = document.getElementById("store-apply-success");
  var successText = document.getElementById("store-success-text");
  var successClose = document.getElementById("store-success-close");
  var subjectInput = document.getElementById("store-apply-subject");
  var productInput = document.getElementById("store-apply-product-input");
  var priceInput = document.getElementById("store-apply-price-input");
  var kindInput = document.getElementById("store-apply-kind-input");

  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var sending = false;
  var lastTrigger = null;

  function setStatus(kind, message) {
    if (!statusEl) return;
    statusEl.classList.remove("is-ok", "is-err", "is-send");
    if (kind) statusEl.classList.add("is-show", "is-" + kind);
    else statusEl.classList.remove("is-show");
    statusEl.textContent = message || "";
  }

  function clearInvalid() {
    [nameInput, emailInput, consentInput].forEach(function (el) {
      if (el) el.removeAttribute("aria-invalid");
    });
  }

  function showFormView() {
    form.hidden = false;
    if (successEl) successEl.hidden = true;
  }

  function showSuccessView(email) {
    form.hidden = true;
    if (successEl) successEl.hidden = false;
    if (successText) {
      successText.textContent =
        "입력하신 이메일(" + email + ")로 최종 금액과 입금 계좌를 안내드립니다. 메일함을 확인해 주세요. 입금이 확인되면 파일을 발송합니다.";
    }
    if (successClose) successClose.focus();
  }

  function openDialog(trigger) {
    lastTrigger = trigger || null;
    showFormView();
    form.reset();
    clearInvalid();
    setStatus("", "");

    var name = trigger.getAttribute("data-store-product") || "";
    var price = trigger.getAttribute("data-store-price") || "";
    var kind = trigger.getAttribute("data-store-kind") || "";

    if (productNameEl) productNameEl.textContent = name + (price ? " · " + price : "");
    if (productInput) productInput.value = name;
    if (priceInput) priceInput.value = price;
    if (kindInput) kindInput.value = kind;
    if (subjectInput) subjectInput.value = "[뜰랩스토어 신청] " + name;

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    document.body.classList.add("modal-open");

    if (typeof window.gtag === "function") {
      window.gtag("event", "store_apply_open", {
        page_path: location.pathname,
        product_name: name,
        product_price: price,
        product_kind: kind
      });
    }
    window.setTimeout(function () {
      if (nameInput) nameInput.focus();
    }, 40);
  }

  function closeDialog() {
    document.body.classList.remove("modal-open");
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else dialog.removeAttribute("open");
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-store-product]"), function (btn) {
    btn.addEventListener("click", function () { openDialog(btn); });
  });

  [closeBtn, cancelBtn, successClose].forEach(function (btn) {
    if (btn) btn.addEventListener("click", closeDialog);
  });

  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener("cancel", function () {
    document.body.classList.remove("modal-open");
  });
  dialog.addEventListener("close", function () {
    document.body.classList.remove("modal-open");
  });

  form.addEventListener("input", function (event) {
    if (event.target && event.target.removeAttribute) event.target.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (sending) return;

    var invalid = [];
    if (!nameInput.value.trim()) {
      nameInput.setAttribute("aria-invalid", "true");
      invalid.push(nameInput);
    }
    if (!emailPattern.test(emailInput.value.trim())) {
      emailInput.setAttribute("aria-invalid", "true");
      invalid.push(emailInput);
    }
    if (!consentInput.checked) {
      consentInput.setAttribute("aria-invalid", "true");
      invalid.push(consentInput);
    }
    if (invalid.length) {
      setStatus("err", "표시된 필수 항목과 이메일 형식을 확인해 주세요.");
      invalid[0].focus();
      return;
    }

    var email = emailInput.value.trim();
    var data = Object.fromEntries(new FormData(form));
    data["이름"] = nameInput.value.trim();
    data["이메일"] = email;
    data["문의사항"] = memoInput ? memoInput.value.trim() : "";
    data["개인정보 동의"] = consentInput.checked ? "동의함" : "";
    data.subject = "[뜰랩스토어 신청] " + productInput.value;
    data.replyto = email;
    data.botcheck = "";

    sending = true;
    var controls = Array.prototype.slice.call(form.querySelectorAll("input, textarea, button"));
    controls.forEach(function (el) { el.disabled = true; });
    submitBtn.textContent = "보내는 중…";
    setStatus("send", "신청서를 보내고 있습니다…");

    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, 30000);

    try {
      var response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data),
        signal: controller.signal
      });
      var result = await response.json();
      if (!response.ok || (result.success !== true && result.success !== "true")) {
        throw new Error("Submission failed");
      }
      if (typeof window.gtag === "function") {
        window.gtag("event", "store_apply_submit", {
          page_path: location.pathname,
          product_name: productInput.value,
          product_price: priceInput.value,
          product_kind: kindInput.value
        });
      }
      showSuccessView(email);
    } catch (error) {
      setStatus("err", "신청서를 보내지 못했습니다. 입력하신 내용은 남아 있으니 잠시 후 다시 시도해 주세요.");
    } finally {
      window.clearTimeout(timer);
      sending = false;
      controls.forEach(function (el) { el.disabled = false; });
      submitBtn.textContent = "신청서 보내기";
    }
  });
})();
