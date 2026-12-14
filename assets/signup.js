/* После публикации Apps Script вставьте URL веб-приложения в кавычки ниже.
   Пока строка пустая, заявки сохраняются в Netlify Forms. */
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxW9I6qNcRtQDUbyiJxOPrQoE6buA3CEwMox2-2pYJSgQ5oRXDBfJJRUGMazbmIaDCc/exec";

const form = document.getElementById("signup-form");
const errorEl = document.getElementById("form-error");
const successEl = document.getElementById("form-success");
const fieldsEl = form && form.querySelector(".form-fields");
const submitBtn = document.getElementById("form-submit");
const phoneInput = document.getElementById("field-phone");
const nameInput = document.getElementById("field-name");
const consentInput = document.getElementById("field-consent");

function digitsOf(value) {
  return String(value || "").replace(/\D/g, "");
}

function normalizePhoneDigits(value) {
  let d = digitsOf(value);
  if (d.startsWith("8")) d = "7" + d.slice(1);
  if (d && !d.startsWith("7")) d = "7" + d;
  return d.slice(0, 11);
}

function formatPhone(value) {
  const d = normalizePhoneDigits(value);
  if (!d) return "";
  let out = "+7";
  if (d.length > 1) out += " (" + d.slice(1, 4);
  if (d.length >= 4) out += ") " + d.slice(4, 7);
  if (d.length >= 7) out += "-" + d.slice(7, 9);
  if (d.length >= 9) out += "-" + d.slice(9, 11);
  return out;
}

function isValidPhone(value) {
  return /^7\d{10}$/.test(normalizePhoneDigits(value));
}

function showError(message) {
  if (!errorEl) return;
  errorEl.hidden = false;
  errorEl.textContent = message;
}

function clearError() {
  if (!errorEl) return;
  errorEl.hidden = true;
  errorEl.textContent = "";
}

if (phoneInput) {
  phoneInput.addEventListener("input", () => {
    const start = phoneInput.selectionStart;
    const before = phoneInput.value;
    phoneInput.value = formatPhone(phoneInput.value);
    if (document.activeElement === phoneInput && before.length <= phoneInput.value.length) {
      phoneInput.setSelectionRange(phoneInput.value.length, phoneInput.value.length);
    } else if (document.activeElement === phoneInput) {
      phoneInput.setSelectionRange(start, start);
    }
    phoneInput.classList.toggle("is-invalid", phoneInput.value && !isValidPhone(phoneInput.value));
  });
  phoneInput.addEventListener("focus", () => {
    if (!phoneInput.value) phoneInput.value = "+7";
  });
  phoneInput.addEventListener("blur", () => {
    if (normalizePhoneDigits(phoneInput.value).length <= 1) phoneInput.value = "";
  });
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();
    if (nameInput) nameInput.classList.remove("is-invalid");
    if (phoneInput) phoneInput.classList.remove("is-invalid");

    const name = (nameInput && nameInput.value || "").trim();
    const phone = formatPhone(phoneInput && phoneInput.value || "");
    const subject = ((document.getElementById("field-subject") || {}).value || "").trim();
    const consent = !!(consentInput && consentInput.checked);

    if (name.length < 2) {
      if (nameInput) nameInput.classList.add("is-invalid");
      showError("Пожалуйста, укажите имя.");
      if (nameInput) nameInput.focus();
      return;
    }
    if (!isValidPhone(phone)) {
      if (phoneInput) phoneInput.classList.add("is-invalid");
      showError("Укажите номер в формате +7 (___) ___-__-__.");
      if (phoneInput) phoneInput.focus();
      return;
    }
    if (!consent) {
      showError("Чтобы отправить заявку, нужно согласие на обработку данных.");
      if (consentInput) consentInput.focus();
      return;
    }

    if (phoneInput) phoneInput.value = phone;
    if (nameInput) nameInput.value = name;

    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = "Отправляем…";

    const formData = new FormData(form);
    formData.set("name", name);
    formData.set("phone", phone);
    formData.set("subject", subject);
    formData.set("consent", "да");

    try {
      const onNetlify = /netlify\.app$/.test(location.hostname);
      if (onNetlify) {
        const netlifyRes = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(formData).toString()
        });
        if (!netlifyRes.ok) throw new Error("netlify " + netlifyRes.status);
      } else if (!SCRIPT_URL) {
        throw new Error("no endpoint");
      }

      if (SCRIPT_URL) {
        try {
          await fetch(SCRIPT_URL, {
            method: "POST",
            mode: "no-cors",
            body: new URLSearchParams({ name, phone, subject })
          });
        } catch (scriptErr) {
          console.warn("Apps Script:", scriptErr);
        }
      }

      if (fieldsEl) fieldsEl.hidden = true;
      if (successEl) {
        successEl.hidden = false;
        successEl.focus?.();
        successEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } catch (err) {
      console.error(err);
      showError("Не получилось отправить заявку. Попробуйте ещё раз через минуту.");
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}
