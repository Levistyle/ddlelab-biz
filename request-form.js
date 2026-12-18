/* Unified contact intake: only the selected inquiry is validated or sent. */
(function () {
  "use strict";

  const form = document.querySelector("form[data-contact-request]");
  if (!form) return;

  const type = form.querySelector("#req-type");
  const fields = form.querySelector("#req-fields");
  const name = form.querySelector("#req-name");
  const contact = form.querySelector("#req-contact");
  const guide = form.querySelector("#req-guide");
  const status = form.querySelector("[data-req-status]");
  const submit = form.querySelector('button[type="submit"]');
  const groups = Array.from(form.querySelectorAll("[data-kind]"));
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const phonePattern = /^[0-9+\-().\s]{7,20}$/;
  let sending = false;

  function setStatus(kind, message) {
    status.classList.remove("is-ok", "is-err", "is-send", "is-show");
    if (kind) status.classList.add("is-show", "is-" + kind);
    status.textContent = message;
  }

  function updateFields() {
    const selected = groups.find(group => group.dataset.kind === type.value);
    fields.disabled = fields.hidden = !selected;
    for (const group of groups) {
      group.disabled = group.hidden = group !== selected;
      group.querySelectorAll("[aria-invalid]").forEach(field => field.removeAttribute("aria-invalid"));
    }
    guide.textContent = selected ? selected.querySelector("legend").textContent + " 양식이 열렸습니다." : "유형을 고르면 작성할 항목이 표시됩니다.";
  }

  const initial = new URLSearchParams(location.search).get("type");
  if (groups.some(group => group.dataset.kind === initial)) type.value = initial;
  updateFields();

  type.addEventListener("change", () => {
    type.removeAttribute("aria-invalid");
    updateFields();
    setStatus("", "");
  });

  form.addEventListener("input", event => event.target.removeAttribute("aria-invalid"));

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending) return;
    const selected = groups.find(group => group.dataset.kind === type.value);
    const invalid = [];
    const check = (control, condition) => {
      if (!condition) {
        control.setAttribute("aria-invalid", "true");
        invalid.push(control);
      }
    };
    check(type, !!selected);
    if (selected) {
      const detail = selected.querySelector("textarea");
      const value = contact.value.trim();
      const digits = value.replace(/\D/g, "").length;
      check(name, Boolean(name.value.trim()));
      check(contact, emailPattern.test(value) || (phonePattern.test(value) && digits >= 8 && digits <= 15));
      check(detail, Boolean(detail.value.trim()));
      check(form.querySelector("#req-consent"), form.querySelector("#req-consent").checked);
    }
    if (invalid.length) {
      setStatus("err", "표시된 필수 항목과 연락처 형식을 확인해 주세요.");
      invalid[0].focus();
      return;
    }
    const category = selected.querySelector("legend").textContent;
    const value = contact.value.trim();
    const isEmail = emailPattern.test(value);
    const data = Object.fromEntries(new FormData(form));
    data["문의 유형"] = category;
    data["성함"] = name.value.trim();
    data["연락처"] = value;
    data.subject = "[뜰랩 문의] " + category;
    if (isEmail) data.replyto = value;

    sending = true;
    type.disabled = fields.disabled = true;
    submit.textContent = "접수 중…";
    setStatus("send", "문의를 보내고 있습니다…");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: {"Content-Type": "application/json", "Accept": "application/json"},
        body: JSON.stringify(data),
        signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || (result.success !== true && result.success !== "true")) throw Error("Submission failed");
      if (typeof window.gtag === "function") {
        window.gtag("event", "analysis_request_submit", {
          page_path: location.pathname,
          request_category: category,
          contact_type: isEmail ? "email" : "phone"
        });
      }
      const previous = type.value;
      form.reset();
      type.value = previous;
      setStatus("ok", "문의가 접수됐습니다. 남겨주신 연락처로 답변드리겠습니다.");
    } catch {
      setStatus("err", "접수하지 못했습니다. 입력하신 내용은 남아 있으니 잠시 후 다시 시도해 주세요.");
    } finally {
      clearTimeout(timer);
      sending = false;
      type.disabled = false;
      submit.textContent = "문의 보내기";
      updateFields();
    }
  });
})();
