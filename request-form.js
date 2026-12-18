/* 뜰랩 — 데이터 분석 의뢰 창(#request) 폼 전송
   Web3Forms(api.web3forms.com/submit)로 datapd@ddlelab.com에 접수하고, 페이지를 떠나지 않은 채 상태 메시지로 결과를 보여 줍니다.
   붙는 곳: consulting.html#request, contact.html#request (form[data-analysis-request]) */
(function () {
  "use strict";

  var ENDPOINT = "https://api.web3forms.com/submit";
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^[0-9+\-().\s]{7,20}$/;

  function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  }

  function isEmail(v) { return EMAIL_RE.test(v); }

  function isContact(v) {
    if (isEmail(v)) return true;
    var digits = v.replace(/[^0-9]/g, "");
    return PHONE_RE.test(v) && digits.length >= 8 && digits.length <= 15;
  }

  var forms = document.querySelectorAll("form[data-analysis-request]");
  Array.prototype.forEach.call(forms, function (form) {
    var status = form.querySelector("[data-req-status]");
    var button = form.querySelector('button[type="submit"]');
    var subjectInput = form.querySelector('input[name="subject"]');
    var defaultSubject = subjectInput ? subjectInput.value : "";
    var fields = {
      name: form.querySelector('[name="성함"]'),
      contact: form.querySelector('[name="연락처"]'),
      category: form.querySelector('[name="의뢰 분야"]'),
      data: form.querySelector('[name="보유 데이터"]'),
      detail: form.querySelector('[name="요청 내용"]'),
      consent: form.querySelector('[name="개인정보 동의"]')
    };

    function setStatus(kind, message) {
      if (!status) return;
      status.classList.remove("is-ok", "is-err", "is-send");
      status.classList.add("is-show", kind === "ok" ? "is-ok" : kind === "err" ? "is-err" : "is-send");
      status.textContent = message;
    }

    Object.keys(fields).forEach(function (key) {
      var el = fields[key];
      if (!el) return;
      el.addEventListener("input", function () { el.removeAttribute("aria-invalid"); });
      el.addEventListener("change", function () { el.removeAttribute("aria-invalid"); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!fields.name || !fields.contact || !fields.category || !fields.detail || !fields.consent) return;
      if (button && button.disabled) return;

      var name = (fields.name.value || "").trim();
      var contact = (fields.contact.value || "").trim();
      var category = fields.category.value || "";
      var detail = (fields.detail.value || "").trim();
      var consent = !!fields.consent.checked;

      var invalid = [];
      function mark(el, bad) {
        if (bad) { el.setAttribute("aria-invalid", "true"); invalid.push(el); }
      }
      mark(fields.name, name.length < 1);
      mark(fields.contact, !isContact(contact));
      mark(fields.category, !category);
      mark(fields.detail, detail.length < 1);
      mark(fields.consent, !consent);

      if (invalid.length) {
        setStatus("err", "입력하지 않았거나 형식이 맞지 않는 항목이 있습니다. 표시된 칸을 확인해 주세요.");
        try { invalid[0].focus(); } catch (err) {}
        return;
      }

      /* Web3Forms는 application/json 본문을 받습니다(멀티파트 FormData는 CORS 응답이 오지 않음). 폼 값을 JSON 객체로 모읍니다. */
      var payload = {};
      new FormData(form).forEach(function (value, key) { payload[key] = value; });
      delete payload["성함"];
      delete payload["연락처"];
      delete payload["의뢰 분야"];
      delete payload["보유 데이터"];
      delete payload["요청 내용"];
      delete payload["개인정보 동의"];
      payload["성함 / 담당자명"] = name;
      payload["회신받을 연락처"] = contact;
      payload["의뢰 분야"] = category;
      payload["보유 데이터 형태 및 규모"] = (fields.data ? fields.data.value || "" : "").trim() || "(미입력)";
      payload["요청 내용 및 참고 링크"] = detail;
      payload["개인정보 수집·이용 동의"] = "동의함";
      payload["subject"] = "[뜰랩 데이터 분석 의뢰] " + category + " - " + name;
      if (isEmail(contact)) payload["replyto"] = contact;
      else delete payload["replyto"];

      track("analysis_request_submit", {
        page_path: location.pathname,
        request_category: category,
        contact_type: isEmail(contact) ? "email" : "phone"
      });

      var oldText = button ? button.textContent : "";
      if (button) { button.disabled = true; button.textContent = "접수 중…"; }
      setStatus("send", "의뢰를 보내고 있습니다…");

      var timer = null;
      var slowTimer = setTimeout(function () {
        if (status && status.classList.contains("is-send")) {
          status.textContent = "접수 처리에 평소보다 시간이 걸리고 있습니다. 창을 닫지 말고 잠시만 기다려 주세요.";
        }
      }, 8000);
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      if (ctrl) timer = setTimeout(function () { try { ctrl.abort(); } catch (err) {} }, 60000);

      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            return { ok: res.ok, status: res.status, body: body };
          });
        })
        .then(function (r) {
          var s = r.body && r.body.success;
          var ok = r.ok && (s === true || String(s).toLowerCase() === "true");
          if (ok) {
            form.reset();
            if (subjectInput) subjectInput.value = defaultSubject;
            Object.keys(fields).forEach(function (key) {
              if (fields[key]) fields[key].removeAttribute("aria-invalid");
            });
            setStatus("ok", "의뢰가 접수되었습니다. 남겨주신 연락처로 확인 후 회신드립니다.");
          } else {
            setStatus("err", "접수에 실패했습니다. 잠시 후 다시 시도하시거나 datapd@ddlelab.com으로 직접 보내주세요.");
          }
        })
        .catch(function () {
          setStatus("err", "접수에 실패했습니다. 잠시 후 다시 시도하시거나 datapd@ddlelab.com으로 직접 보내주세요.");
        })
        .then(function () {
          if (timer) clearTimeout(timer);
          clearTimeout(slowTimer);
          if (button) { button.disabled = false; button.textContent = oldText; }
        });
    });
  });
})();
