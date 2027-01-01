/* === JADE_V126_ARABIC_LOGIN_MESSAGES === */
(function setupArabicLoginMessagesV126() {
  "use strict";
  if (window.__JADE_LOGIN_MSG_V126__) return;
  window.__JADE_LOGIN_MSG_V126__ = true;

  var MSG_MAP = {
    "ip_rate_limited": {
      ar: "تم إيقاف المحاولات مؤقتاً بعد عدة كلمات مرور خاطئة — يرجى الانتظار قليلاً ثم المحاولة.",
      en: "Too many failed login attempts. Please wait briefly and try again.",
      tr: "Çok fazla başarısız giriş denemesi. Lütfen biraz bekleyip tekrar deneyin."
    },
    "invalid_credentials": {
      ar: "اسم المستخدم أو كلمة المرور غير صحيحة.",
      en: "Invalid username or password.",
      tr: "Geçersiz kullanıcı adı veya şifre."
    }
  };

  function getLang() {
    var r = document.getElementById("html-root") || document.documentElement;
    var l = ((r && r.lang) || localStorage.getItem("jade_active_lang") || "ar").toLowerCase();
    return (l === "en" || l === "tr") ? l : "ar";
  }

  function hookToast() {
    var orig = window.showToast;
    if (typeof orig === "function" && !orig.__jade_v126__) {
      var wrapped = function (msg) {
        var key = String(msg || "").trim();
        if (MSG_MAP[key]) {
          msg = MSG_MAP[key][getLang()] || MSG_MAP[key].ar;
        }
        return orig.call(this, msg);
      };
      wrapped.__jade_v126__ = true;
      window.showToast = wrapped;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookToast);
  } else {
    hookToast();
  }
  window.addEventListener("load", hookToast);
})();


/* === V156 EXACT LOGIN LABELS LOCK (NO EXTRA TEXT) === */
(function enforceExactV156LoginLabels() {
  function applyExact() {
    var uLbl = document.getElementById("lbl-username");
    var pLbl = document.getElementById("lbl-password");
    var bLog = document.getElementById("btn-login");
    var uInp = document.getElementById("inp-username");
    var pInp = document.getElementById("inp-password");
    if (uLbl && uLbl.textContent !== "اسم الحساب") uLbl.textContent = "اسم الحساب";
    if (pLbl && pLbl.textContent !== "كلمة السر") pLbl.textContent = "كلمة السر";
    if (bLog && !bLog.disabled && bLog.textContent !== "تسجيل الدخول") bLog.textContent = "تسجيل الدخول";
    if (uInp && uInp.placeholder !== "أدخل اسم الحساب") uInp.placeholder = "أدخل اسم الحساب";
    if (pInp && pInp.placeholder !== "أدخل كلمة السر") pInp.placeholder = "أدخل كلمة السر";
    // Hide any extra button injected below #btn-login by older scripts
    var form = document.getElementById("form-login");
    if (form) {
      Array.from(form.children).forEach(function(ch) {
        if (ch.id !== "btn-login" && !ch.classList.contains("v156-field-group") && !ch.classList.contains("v156-forgot-row")) {
          ch.style.setProperty("display", "none", "important");
        }
      });
    }
  }
  document.addEventListener("DOMContentLoaded", function(){ applyExact(); setTimeout(applyExact, 120); setTimeout(applyExact, 600); });
  window.addEventListener("load", function(){ applyExact(); setTimeout(applyExact, 300); });
})();
