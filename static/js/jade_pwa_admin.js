/* === JADE_P1_MODALS_V31 === */
(function () {
  if (window.__JADE_P1_MODALS_V31__) return;
  window.__JADE_P1_MODALS_V31__ = true;

  function getActiveLang() {
    var lg = (localStorage.getItem("jade_active_lang") || document.documentElement.lang || "ar").toLowerCase();
    return (lg === "en" || lg === "tr") ? lg : "ar";
  }

  var I18N_P1 = {
    ar: {
      dir: "rtl",
      pinTitle: "تأكيد رمز PIN الأدمن",
      pinMsg: "أدخل رمز PIN الخاص بالأدمن (4 أرقام) للمتابعة:",
      pinErr: "يرجى إدخال رمز PIN صحيح مكون من 4 أرقام",
      pinShow: "إظهار الرمز",
      confirm: "تأكيد",
      cancel: "إلغاء",
      qrTitle: "ملصق باركود اللوحة (QR)",
      qrLoading: "جاري توليد ملصق الباركود...",
      qrErr: "تعذر تحميل صورة الباركود لهذه اللوحة",
      qrNoPanel: "يرجى فتح لوحة أولاً لعرض الباركود",
      qrDownload: "تحميل PNG",
      qrPrint: "طباعة الملصق",
      qrClose: "إغلاق"
    },
    en: {
      dir: "ltr",
      pinTitle: "Admin PIN Verification",
      pinMsg: "Enter your 4-digit Admin PIN to continue:",
      pinErr: "Please enter a valid 4-digit numeric PIN",
      pinShow: "Show PIN",
      confirm: "Confirm",
      cancel: "Cancel",
      qrTitle: "Panel QR Code Label",
      qrLoading: "Generating QR label...",
      qrErr: "Could not load QR image for this panel",
      qrNoPanel: "Please open a panel first to view its QR code",
      qrDownload: "Download PNG",
      qrPrint: "Print Label",
      qrClose: "Close"
    },
    tr: {
      dir: "ltr",
      pinTitle: "Yönetici PIN Doğrulaması",
      pinMsg: "Devam etmek için 4 haneli Yönetici PIN kodunu girin:",
      pinErr: "Lütfen 4 haneli geçerli bir PIN kodu girin",
      pinShow: "PIN Göster",
      confirm: "Onayla",
      cancel: "İptal",
      qrTitle: "Pano QR Kod Etiketi",
      qrLoading: "QR etiketi oluşturuluyor...",
      qrErr: "Bu pano için QR görüntüsü yüklenemedi",
      qrNoPanel: "QR kodunu görmek için önce bir pano açın",
      qrDownload: "PNG İndir",
      qrPrint: "Etiketi Yazdır",
      qrClose: "Kapat"
    }
  };

  function localizePinMessage(customMsg, lang) {
    var pack = I18N_P1[lang] || I18N_P1.ar;
    if (!customMsg) return pack.pinMsg;
    if (lang === "ar") return customMsg;
    if (typeof window.jadeTranslateText === "function") {
      try {
        var tr = window.jadeTranslateText(customMsg, lang);
        if (tr && tr !== customMsg) return tr;
      } catch (e) {}
    }
    var mUser = customMsg.match(/\(([^()]+)\)\s*:?\s*$/);
    var uname = mUser ? " (" + mUser[1] + ")" : "";
    if (customMsg.indexOf("لمنح كل الصلاحيات") !== -1) {
      return lang === "tr"
        ? "Tüm 7 yetkiyi teknisyene vermek için 4 haneli Yönetici PIN kodunu girin" + uname + ":"
        : "Enter 4-digit Admin PIN to grant all 7 permissions to technician" + uname + ":";
    }
    if (customMsg.indexOf("لنزع كل الصلاحيات") !== -1) {
      return lang === "tr"
        ? "Tüm yetkileri anında kaldırmak için 4 haneli Yönetici PIN kodunu girin" + uname + ":"
        : "Enter 4-digit Admin PIN to revoke all permissions immediately from" + uname + ":";
    }
    if (customMsg.indexOf("إلى حساب زائر") !== -1) {
      return lang === "tr"
        ? "Hesabı Ziyaretçi (salt okunur) yapmak için 4 haneli Yönetici PIN kodunu girin" + uname + ":"
        : "Enter 4-digit Admin PIN to convert account to Visitor (read-only)" + uname + ":";
    }
    if (customMsg.indexOf("كلمة مرور مؤقتة") !== -1) {
      return lang === "tr"
        ? "Yeni geçici şifre oluşturmak için 4 haneli Yönetici PIN kodunu girin" + uname + ":"
        : "Enter 4-digit Admin PIN to issue a new temporary password for" + uname + ":";
    }
    if (customMsg.indexOf("إيقاف") !== -1 || customMsg.indexOf("تفعيل") !== -1) {
      var isSusp = customMsg.indexOf("إيقاف") !== -1;
      if (lang === "tr") {
        return (isSusp ? "Hesabı askıya almak için " : "Hesabı etkinleştirmek için ") + "4 haneli Yönetici PIN kodunu girin" + uname + ":";
      }
      return "Enter 4-digit Admin PIN to " + (isSusp ? "suspend" : "reactivate") + " account" + uname + ":";
    }
    return pack.pinMsg;
  }

  // 1. Android-PWA-safe Async Admin PIN Modal (replaces window.prompt everywhere)
  window.askAdminPinModal = function (customMessage) {
    return new Promise(function (resolve) {
      var lang = getActiveLang();
      var pack = I18N_P1[lang] || I18N_P1.ar;
      var existing = document.getElementById("jade-pin-modal-v31");
      if (existing) existing.remove();

      var overlay = document.createElement("div");
      overlay.id = "jade-pin-modal-v31";
      overlay.dir = pack.dir;
      overlay.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(10,28,58,0.65);display:flex;align-items:center;justify-content:center;padding:16px;";

      var card = document.createElement("div");
      card.style.cssText = "background:#FFFFFF;color:#14253E;width:100%;max-width:360px;border-radius:18px;padding:18px;box-shadow:0 16px 42px rgba(0,0,0,0.30);border:1px solid #DCE5F2;";

      var msgText = localizePinMessage(customMessage, lang);
      card.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<h3 style="font-size:16px;font-weight:800;color:#0A4D9C;margin:0;">🔐 ' + pack.pinTitle + '</h3>' +
          '<button type="button" id="jpin-x-btn" style="border:none;background:#F1F5F9;color:#334155;width:30px;height:30px;border-radius:50%;font-size:16px;font-weight:800;cursor:pointer;">&times;</button>' +
        '</div>' +
        '<p id="jpin-msg-lbl" style="font-size:13px;color:#334155;line-height:1.5;margin:0 0 12px 0;"></p>' +
        '<input id="jpin-inp-v31" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="••••" ' +
          'style="width:100%;padding:12px;font-size:22px;font-weight:800;letter-spacing:10px;text-align:center;border:2px solid #CBD5E1;border-radius:12px;background:#F8FAFC;color:#0A4D9C;outline:none;" dir="ltr" />' +
        '<div id="jpin-err-v31" style="display:none;color:#DC2626;font-size:12px;font-weight:700;margin-top:6px;text-align:center;">' + pack.pinErr + '</div>' +
        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#475569;margin-top:10px;cursor:pointer;">' +
          '<input type="checkbox" id="jpin-show-chk" /> <span>' + pack.pinShow + '</span>' +
        '</label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px;">' +
          '<button type="button" id="jpin-ok-btn" class="btn btn-blue" style="width:100%;justify-content:center;padding:10px;">' + pack.confirm + '</button>' +
          '<button type="button" id="jpin-cancel-btn" class="btn btn-outline" style="width:100%;justify-content:center;padding:10px;">' + pack.cancel + '</button>' +
        '</div>';

      overlay.appendChild(card);
      document.body.appendChild(overlay);
      document.getElementById("jpin-msg-lbl").textContent = msgText;

      var inp = document.getElementById("jpin-inp-v31");
      var errEl = document.getElementById("jpin-err-v31");
      var done = false;

      function finish(val) {
        if (done) return;
        done = true;
        overlay.remove();
        resolve(val);
      }

      function submitPin() {
        var val = (inp.value || "").replace(/\D+/g, "").trim();
        if (val.length !== 4) {
          errEl.style.display = "block";
          inp.style.borderColor = "#DC2626";
          inp.focus();
          return;
        }
        finish(val);
      }

      inp.addEventListener("input", function () {
        var cleaned = (inp.value || "").replace(/\D+/g, "").slice(0, 4);
        if (inp.value !== cleaned) inp.value = cleaned;
        errEl.style.display = "none";
        inp.style.borderColor = "#0A4D9C";
      });
      inp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          submitPin();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          finish(null);
        }
      });

      document.getElementById("jpin-show-chk").addEventListener("change", function (ev) {
        inp.type = ev.target.checked ? "text" : "password";
        inp.focus();
      });
      document.getElementById("jpin-ok-btn").addEventListener("click", submitPin);
      document.getElementById("jpin-cancel-btn").addEventListener("click", function () { finish(null); });
      document.getElementById("jpin-x-btn").addEventListener("click", function () { finish(null); });
      overlay.addEventListener("click", function (ev) {
        if (ev.target === overlay) finish(null);
      });

      setTimeout(function () { inp.focus(); }, 40);
    });
  };

  // 2. Authenticated Panel QR Label Modal (#modal-panel-qr)
  var currentQrDataUrl = "";
  var currentQrPanelCode = "";

  function detectActivePanelInfo() {
    var code = "";
    var name = "";
    var meta = "";
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getActivePanel === "function") {
        var p = window.__JADE_BRIDGE__.getActivePanel();
        if (p && p.panel_code) {
          code = p.panel_code;
          name = p.name || "";
          meta = [p.department, p.floor, p.hall].filter(Boolean).join(" / ");
        }
      }
    } catch (e) {}
    if (!code) {
      var spanEl = document.querySelector("#hub-panel-heading span[dir='ltr']");
      if (spanEl && spanEl.textContent.trim()) {
        code = spanEl.textContent.trim();
      }
    }
    if (!name) {
      var subEl = document.getElementById("hub-panel-subname");
      if (subEl) name = subEl.textContent.trim();
    }
    if (!meta) {
      var metaEl = document.getElementById("det-panel-meta");
      if (metaEl) meta = metaEl.textContent.trim();
    }
    return { code: code, name: name, meta: meta };
  }

  window.closePanelQrModal = function () {
    var m = document.getElementById("modal-panel-qr");
    if (m) m.classList.add("hidden");
  };

  async function populateAndOpenQrModal() {
    var modal = document.getElementById("modal-panel-qr");
    if (!modal) return;
    var lang = getActiveLang();
    var pack = I18N_P1[lang] || I18N_P1.ar;
    modal.dir = pack.dir;

    var titleEl = document.getElementById("jqr-modal-title");
    var badgeEl = document.getElementById("jqr-panel-badge");
    var subEl = document.getElementById("jqr-panel-sub");
    var statusEl = document.getElementById("jqr-status-txt");
    var imgEl = document.getElementById("jqr-img-el");
    var dlBtn = document.getElementById("jqr-btn-download");
    var prBtn = document.getElementById("jqr-btn-print");
    var clBtn = document.getElementById("jqr-btn-close");

    if (titleEl) titleEl.textContent = pack.qrTitle;
    if (dlBtn) dlBtn.textContent = pack.qrDownload;
    if (prBtn) prBtn.textContent = pack.qrPrint;
    if (clBtn) clBtn.textContent = pack.qrClose;

    var info = detectActivePanelInfo();
    currentQrPanelCode = info.code || "";
    currentQrDataUrl = "";

    if (badgeEl) badgeEl.textContent = info.code ? (info.code + (info.name ? " — " + info.name : "")) : "";
    if (subEl) subEl.textContent = info.meta || "";
    if (imgEl) {
      imgEl.style.display = "none";
      imgEl.removeAttribute("src");
    }
    if (statusEl) {
      statusEl.style.display = "inline-block";
      statusEl.style.color = "#60728A";
      statusEl.textContent = info.code ? pack.qrLoading : pack.qrNoPanel;
    }

    modal.classList.remove("hidden");
    if (!info.code) return;

    try {
      var tok = localStorage.getItem("jade_session_token") || "";
      var res = await window.fetch("/api/panels/" + encodeURIComponent(info.code) + "/qr.png", {
        headers: tok ? { Authorization: "Bearer " + tok, "X-Session-Token": tok } : {}
      });
      if (!res.ok) {
        res = await window.fetch("/api/qr-preview.png?code=" + encodeURIComponent(info.code) + "&name=" + encodeURIComponent(info.name || info.code));
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      var blob = await res.blob();
      var rawDataUrl = await new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result); };
        fr.onerror = reject;
        fr.readAsDataURL(blob);
      });
      var dataUrl = rawDataUrl;
      if (typeof window.__JADE_BUILD_PRO_QR_STICKER__ === "function") {
        try {
          dataUrl = await window.__JADE_BUILD_PRO_QR_STICKER__(rawDataUrl, {
            panelCode: info.code,
            panelName: info.name || info.code,
            locationOrTr: info.meta || "",
            qrValue: "JADE-QR:" + info.code
          });
        } catch (_e) {}
      }
      currentQrDataUrl = dataUrl;
      if (imgEl) {
        imgEl.src = dataUrl;
        imgEl.style.display = "block";
      }
      if (statusEl) statusEl.style.display = "none";
    } catch (err) {
      if (statusEl) {
        statusEl.style.display = "inline-block";
        statusEl.style.color = "#DC2626";
        statusEl.textContent = pack.qrErr;
      }
    }
  }

  function wireQrModalButtons() {
    var modal = document.getElementById("modal-panel-qr");
    if (!modal || modal._wiredV31) return;
    modal._wiredV31 = true;

    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) window.closePanelQrModal();
    });

    var dlBtn = document.getElementById("jqr-btn-download");
    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        if (!currentQrDataUrl) return;
        var a = document.createElement("a");
        a.href = currentQrDataUrl;
        a.download = "JADE_QR_" + (currentQrPanelCode || "PANEL") + ".png";
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
    }

    var prBtn = document.getElementById("jqr-btn-print");
    if (prBtn) {
      prBtn.addEventListener("click", function () {
        if (!currentQrDataUrl) return;
        var info = detectActivePanelInfo();
        var oldFrame = document.getElementById("jqr-print-frame");
        if (oldFrame) oldFrame.remove();
        var iframe = document.createElement("iframe");
        iframe.id = "jqr-print-frame";
        iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
        document.body.appendChild(iframe);
        var doc = iframe.contentWindow.document;
        doc.open();
        doc.write(
          "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>QR " + (info.code || "") + "</title>" +
          "<style>body{font-family:sans-serif;text-align:center;padding:20px;margin:0;}" +
          ".box{display:inline-block;border:2px solid #0A4D9C;border-radius:12px;padding:16px 22px;}" +
          "h2{margin:0 0 6px;color:#0A4D9C;font-size:18px;}p{margin:4px 0 10px;color:#334155;font-size:13px;}" +
          "img{max-width:260px;height:auto;}</style></head><body>" +
          "<div class='box'><h2>JADE TEXTILE CAIRO.<br>ELECTRICAL PANELS.</h2>" +
          "<p><strong>" + (info.code || "") + "</strong>" + (info.name ? " — " + info.name : "") + "</p>" +
          "<img src='" + currentQrDataUrl + "' onload='setTimeout(function(){window.focus();window.print();},120);' />" +
          "<p>" + (info.meta || "") + "</p></div></body></html>"
        );
        doc.close();
      });
    }
  }

  function hookModalOpeners() {
    wireQrModalButtons();
    var origOpen = window.openModal;
    if (typeof origOpen === "function" && !origOpen._jadeQrWrappedV31) {
      var wrapped = function (id) {
        if (id === "modal-panel-qr") {
          wireQrModalButtons();
          populateAndOpenQrModal();
          return;
        }
        return origOpen.apply(this, arguments);
      };
      wrapped._jadeQrWrappedV31 = true;
      window.openModal = wrapped;
    }
    var origClose = window.closeModal;
    if (typeof origClose === "function" && !origClose._jadeQrWrappedV31) {
      var wrappedClose = function (id) {
        if (id === "modal-panel-qr") {
          window.closePanelQrModal();
          return;
        }
        return origClose.apply(this, arguments);
      };
      wrappedClose._jadeQrWrappedV31 = true;
      window.closeModal = wrappedClose;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookModalOpeners);
  } else {
    hookModalOpeners();
  }
  setTimeout(hookModalOpeners, 300);
})();

/* JADE TEXTILE EGYPT PANELS - PWA, Transformer Guard & Admin Maintenance Module */
(function () {
  "use strict";

  let deferredInstallPrompt = null;

  // 1. Register Root Service Worker & Install Button
  function initPwa() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () {});
      });
    }

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      renderInstallBanner(true);
    });

    window.addEventListener("appinstalled", function () {
      deferredInstallPrompt = null;
      renderInstallBanner(false);
    });
  }

  function purgeSwAuthCache() {
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      try {
        navigator.serviceWorker.controller.postMessage({ type: "PURGE_AUTH_CACHE" });
      } catch (_) {}
    }
  }

  function renderInstallBanner(visible) {
    let btn = document.getElementById("jade-pwa-install-btn");
    if (!visible) {
      if (btn) btn.style.display = "none";
      return;
    }
    if (!btn) {
      const target = document.getElementById("tab-settings") || document.body;
      const card = document.createElement("div");
      card.id = "jade-pwa-install-card";
      card.className = "card";
      card.style.cssText = "border:2px solid #0A4D9C; background:#EFF6FF; margin-bottom:12px;";
      card.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<div><strong style="color:#0A4D9C;font-size:14px;">📲 تثبيت التطبيق على الشاشة الرئيسية (PWA)</strong>' +
        '<div style="font-size:12px;color:#475569;margin-top:2px;">افتح النظام كتطبيق مستقل بملء الشاشة وسرعة أعلى</div></div>' +
        '<button type="button" id="jade-pwa-install-btn" class="btn btn-blue" style="white-space:nowrap;">تثبيت الآن</button>' +
        "</div>";
      if (target.firstChild) target.insertBefore(card, target.firstChild);
      else target.appendChild(card);
      btn = document.getElementById("jade-pwa-install-btn");
      btn.addEventListener("click", async function () {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        card.style.display = "none";
      });
    }
    btn.style.display = "inline-block";
  }

  // 2. Intercept fetch to:
  //    a) Purge SW cache on /api/auth/logout or 401
  //    b) Enforce strict_transformer on POST /api/panels when creating new panels
  const origFetch = window.fetch;
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
    const method = ((init && init.method) || "GET").toUpperCase();

    if (urlStr.includes("/api/auth/logout")) {
      purgeSwAuthCache();
    }

    if (urlStr.endsWith("/api/panels") && method === "POST" && init && typeof init.body === "string") {
      try {
        const toAsciiDigits = (v) =>
          String(v == null ? "" : v)
            .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
            .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
        const extractTr = (v) => {
          const s = toAsciiDigits(v).trim();
          const m = s.match(/^[1-6]$/) || s.match(/[1-6]/);
          if (!m) return 0;
          const n = parseInt(m[0], 10);
          return n >= 1 && n <= 6 ? n : 0;
        };
        const askTrModal = () =>
          new Promise((resolve) => {
            const old = document.getElementById("jade-tr-pick-modal");
            if (old) old.remove();
            const allowed = [];
            for (let r = 1; r <= 6; r++) {
              if (!window.JADE_RBAC || typeof window.JADE_RBAC.allowsTransformer !== "function" || window.JADE_RBAC.allowsTransformer(r)) {
                allowed.push(r);
              }
            }
            const list = allowed.length ? allowed : [1, 2, 3, 4, 5, 6];
            const ov = document.createElement("div");
            ov.id = "jade-tr-pick-modal";
            ov.style.cssText = "position:fixed;inset:0;z-index:10099;background:rgba(10,25,47,0.62);display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;";
            ov.innerHTML =
              '<div style="width:100%;max-width:360px;background:#FFF;border-radius:18px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,0.28);">' +
              '<h3 style="margin:0 0 8px;font-size:16px;color:#0A4D9C;font-weight:800;">اختر غرفة المحول للوحة</h3>' +
              '<p style="margin:0 0 12px;font-size:12.8px;color:#475569;">حدد غرفة المحول التابع لها هذه اللوحة لإتمام الحفظ:</p>' +
              '<select id="jade-tr-pick-sel" style="width:100%;padding:10px 12px;border-radius:11px;border:1.5px solid #CBD5E1;font-size:14px;font-weight:700;color:#0F294A;margin-bottom:14px;">' +
              list.map((r) => `<option value="${r}">غرفة محول ${r} (TR ${r})</option>`).join("") +
              "</select>" +
              '<div style="display:flex;gap:8px;">' +
              '<button type="button" id="jade-tr-pick-ok" style="flex:1;background:#005CE6;color:#FFF;border:none;border-radius:11px;padding:11px;font-weight:800;font-size:14px;cursor:pointer;">تأكيد وحفظ</button>' +
              '<button type="button" id="jade-tr-pick-cancel" style="background:#E8F0FE;color:#0F3D8A;border:none;border-radius:11px;padding:11px 16px;font-weight:700;font-size:13.5px;cursor:pointer;">إلغاء</button>' +
              "</div></div>";
            document.body.appendChild(ov);
            document.getElementById("jade-tr-pick-ok").onclick = function () {
              const v = parseInt(document.getElementById("jade-tr-pick-sel").value, 10) || list[0];
              ov.remove();
              resolve(v);
            };
            document.getElementById("jade-tr-pick-cancel").onclick = function () {
              ov.remove();
              resolve(0);
            };
          });

        const parsed = JSON.parse(init.body);
        if (parsed) {
          let trInt = extractTr(parsed.transformer_number);
          if (!trInt) {
            const wizSel = document.getElementById("jw-tr-num");
            if (wizSel && wizSel.value) trInt = extractTr(wizSel.value);
          }
          if (!trInt) {
            trInt = await askTrModal();
          }
          if (!trInt || trInt < 1 || trInt > 6) {
            if (typeof window.showToast === "function") {
              window.showToast("يرجى اختيار غرفة المحول (من TR 1 إلى TR 6) لحفظ اللوحة", true);
            }
            return new Response(JSON.stringify({ error: "transformer_number_required" }), {
              status: 400,
              headers: { "Content-Type": "application/json" }
            });
          }
          parsed.transformer_number = trInt;
          parsed.strict_transformer = true;
          init = Object.assign({}, init, { body: JSON.stringify(parsed) });
        }
      } catch (_) {}
    }

    const resp = await origFetch.call(this, input, init);
    if (resp && resp.status === 401 && urlStr.includes("/api/")) {
      purgeSwAuthCache();
    }
    return resp;
  };

  // 3. Admin System Maintenance, Data Health (Unassigned TR Fixer) & Instant Backup UI
  function getAuthHeaders(extra) {
    const headers = Object.assign({ "Content-Type": "application/json" }, extra || {});
    const tk = localStorage.getItem("jade_session_token") || (window.state && window.state.token) || "";
    if (tk) headers["Authorization"] = "Bearer " + tk;
    return headers;
  }

  function injectAdminSystemCard() {
    const adminWs = document.getElementById("admin-workspace");
    if (!adminWs) return;
    const existing = document.getElementById("jade-admin-sys-maint-card");
    const isAdm = !window.JADE_RBAC || window.JADE_RBAC.isAdmin();
    if (existing) { existing.style.display = isAdm ? "" : "none"; return; }
    if (!isAdm) return;

    const card = document.createElement("div");
    card.id = "jade-admin-sys-maint-card";
    card.className = "card";
    card.setAttribute("data-jade-adm-sec", "maintenance");
    card.style.cssText = "border:1.5px solid #0A4D9C; margin-top:14px;";
    card.innerHTML =
      '<h3 style="color:#0A4D9C; margin-bottom:6px; font-size:15px;">🛡️ صيانة النظام وجودة البيانات والنسخ الاحتياطي</h3>' +
      '<p style="font-size:12px; color:#64748B; margin-bottom:10px;">فحص ربط اللوحات بالمحولات (TR 1-6)، تنظيف الصور غير المربوطة في uploads/، وحفظ نسخة احتياطية فورية في Download.</p>' +
      '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">' +
      '  <button type="button" class="btn btn-blue" id="btn-sys-check-health">🔍 فحص حالة الداتا والصور</button>' +
      '  <button type="button" class="btn btn-outline" id="btn-sys-backup-now" style="border-color:#0A4D9C;color:#0A4D9C;">💾 نسخ احتياطي فوري (Download)</button>' +
      '  <button type="button" class="btn btn-outline" id="btn-sys-clean-orphans" style="border-color:#DC2626;color:#DC2626;">🧹 تنظيف الصور اليتيمة (PIN)</button>' +
      "</div>" +
      '<div id="jade-sys-maint-output" style="font-size:12.5px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; padding:10px; display:none;"></div>';

    adminWs.appendChild(card);
    if (typeof window.__JADE_SYNC_ADMIN_HUB__ === "function") window.__JADE_SYNC_ADMIN_HUB__();

    document.getElementById("btn-sys-check-health").addEventListener("click", loadSystemHealth);
    document.getElementById("btn-sys-backup-now").addEventListener("click", triggerInstantBackup);
    document.getElementById("btn-sys-clean-orphans").addEventListener("click", triggerOrphanCleanup);
  }

  async function askPinUnified() {
    if (typeof window.askAdminPinModal === "function") {
      return await window.askAdminPinModal();
    }
    return (await window.askAdminPinModal()) || "";
  }

  async function loadSystemHealth() {
    const box = document.getElementById("jade-sys-maint-output");
    if (!box) return;
    box.style.display = "block";
    box.innerHTML = "جاري الفحص...";
    try {
      const res = await origFetch("/api/admin/system/maintenance-status", { headers: getAuthHeaders() });
      const d = await res.json();
      if (!res.ok) {
        box.innerHTML = '<span style="color:#DC2626;">تعذر الفحص: ' + (d.error || res.status) + "</span>";
        return;
      }
      let html =
        '<div style="line-height:1.7;">' +
        "<div>• <strong>قاعدة البيانات الحية:</strong> " + d.db_size_kb + " KB | <strong>إجمالي اللوحات:</strong> " + d.total_panels + "</div>" +
        "<div>• <strong>الصور المسجلة (media_assets):</strong> " + d.registered_media_count + " | <strong>ملفات uploads/:</strong> " + d.uploads_file_count + " (" + d.uploads_size_mb + " MB)</div>" +
        "<div>• <strong>الصور اليتيمة غير المربوطة:</strong> " +
        (d.orphan_count > 0
          ? '<span style="color:#D97706;font-weight:700;">' + d.orphan_count + " ملف (" + d.orphan_size_kb + " KB)</span>"
          : '<span style="color:#16A34A;font-weight:700;">0 (نظيف 100%)</span>') +
        "</div>";

      if (Array.isArray(d.unassigned_panels) && d.unassigned_panels.length > 0) {
        html += '<div style="margin-top:8px;padding:8px;background:#FFF7ED;border:1px solid #FDBA74;border-radius:8px;">';
        html += '<strong style="color:#C2410C;">⚠️ لوحات غير مربوطة برقم محول (TR 1 - TR 6):</strong>';
        d.unassigned_panels.forEach(function (up) {
          const safeCode = String(up.panel_code).replace(/"/g, "&quot;");
          html +=
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;flex-wrap:wrap;">' +
            "<span>لوحة <strong>" + up.panel_code + "</strong> (" + (up.name || "") + ")</span>" +
            '<span style="display:flex;gap:4px;align-items:center;">' +
            '<select id="assign-tr-' + safeCode + '" class="inp" style="width:92px;padding:4px;">' +
            '<option value="1">TR 1</option><option value="2">TR 2</option><option value="3">TR 3</option>' +
            '<option value="4">TR 4</option><option value="5">TR 5</option><option value="6">TR 6</option>' +
            "</select>" +
            '<button type="button" class="btn btn-blue jade-assign-tr-btn" data-code="' + safeCode + '" style="padding:4px 10px;font-size:12px;">ربط</button>' +
            "</span></div>";
        });
        html += "</div>";
      } else {
        html += '<div>• <strong>عزل المحولات (TR 1..6):</strong> <span style="color:#16A34A;font-weight:700;">كل اللوحات مربوطة بمحولاتها 100%</span></div>';
      }
      html += "</div>";
      box.innerHTML = html;

      box.querySelectorAll(".jade-assign-tr-btn").forEach(function (b) {
        b.addEventListener("click", async function () {
          const code = b.getAttribute("data-code");
          const sel = document.getElementById("assign-tr-" + code);
          const trVal = parseInt(sel ? sel.value : "1", 10);
          const pr = await origFetch("/api/panels/" + encodeURIComponent(code), {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: JSON.stringify({ transformer_number: trVal, strict_transformer: true })
          });
          if (pr.ok) {
            if (typeof window.showToast === "function") window.showToast("تم ربط اللوحة " + code + " بالمحول TR " + trVal);
            await loadSystemHealth();
          } else {
            const errD = await pr.json().catch(function () { return {}; });
            window.alert("تعذر ربط المحول: " + (errD.error || pr.status));
          }
        });
      });
    } catch (e) {
      box.innerHTML = '<span style="color:#DC2626;">خطأ في الاتصال بالسيرفر</span>';
    }
  }

  async function triggerInstantBackup() {
    const box = document.getElementById("jade-sys-maint-output");
    if (box) {
      box.style.display = "block";
      box.innerHTML = "جاري إنشاء النسخة الاحتياطية المضغوطة...";
    }
    try {
      const res = await origFetch("/api/admin/system/backup-now", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({})
      });
      const d = await res.json();
      if (res.ok && d.ok) {
        if (box) {
          box.innerHTML =
            '<div style="color:#16A34A;font-weight:700;">✅ تم حفظ النسخة الاحتياطية بنجاح!</div>' +
            '<div style="margin-top:4px;word-break:break-all;">المسار: <code>' + d.backup_path + "</code> (" + d.size_mb + " MB)</div>";
        }
      } else if (box) {
        box.innerHTML = '<span style="color:#DC2626;">فشل النسخ الاحتياطي: ' + (d.error || res.status) + "</span>";
      }
    } catch (_) {
      if (box) box.innerHTML = '<span style="color:#DC2626;">خطأ أثناء إنشاء النسخة الاحتياطية</span>';
    }
  }

  async function triggerOrphanCleanup() {
    const pin = (await askPinUnified() || "").trim();
    if (!pin) return;
    const box = document.getElementById("jade-sys-maint-output");
    if (box) {
      box.style.display = "block";
      box.innerHTML = "جاري التحقق من PIN وتنظيف الصور غير المربوطة...";
    }
    try {
      const res = await origFetch("/api/admin/system/cleanup-orphan-media", {
        method: "POST",
        headers: getAuthHeaders({ "X-Admin-Pin": pin }),
        body: JSON.stringify({ admin_pin: pin })
      });
      const d = await res.json();
      if (res.ok && d.ok) {
        if (box) {
          box.innerHTML =
            '<div style="color:#16A34A;font-weight:700;">✅ تم تنظيف ' + d.deleted_count + " ملف يتيم وتوفير " + d.freed_kb + " KB.</div>";
        }
      } else if (box) {
        box.innerHTML = '<span style="color:#DC2626;">رفض العملية: ' + (d.error || res.status) + "</span>";
      }
    } catch (_) {
      if (box) box.innerHTML = '<span style="color:#DC2626;">خطأ في الاتصال بالسيرفر</span>';
    }
  }

  initPwa();
  document.addEventListener("DOMContentLoaded", injectAdminSystemCard);
  setTimeout(injectAdminSystemCard, 1200);
})();

/* === JADE_P2_IMG_COMPRESS_V32 === */
(function () {
  if (window.__JADE_P2_IMG_COMPRESS_V32__) return;
  window.__JADE_P2_IMG_COMPRESS_V32__ = true;

  var MIN_COMPRESS_BYTES = 280 * 1024; // Only compress images larger than 280 KB

  function loadImgFromBlob(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function (err) {
        URL.revokeObjectURL(url);
        reject(err || new Error("Image decode failed"));
      };
      img.src = url;
    });
  }

  async function compressImageFileOrBlob(file, maxDim, quality) {
    try {
      if (!file || typeof file.size !== "number" || file.size <= MIN_COMPRESS_BYTES) {
        return file;
      }
      var mime = (file.type || "").toLowerCase();
      var fname = (file.name || "photo.jpg");
      var looksImage = mime.indexOf("image/") === 0 || /\.(jpe?g|png|webp|bmp)$/i.test(fname);
      if (!looksImage || mime === "image/svg+xml" || mime === "image/gif") {
        return file;
      }

      var img = await loadImgFromBlob(file);
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (!w || !h) return file;

      var scale = 1;
      var longest = Math.max(w, h);
      if (longest > maxDim) {
        scale = maxDim / longest;
      }
      var outW = Math.max(1, Math.round(w * scale));
      var outH = Math.max(1, Math.round(h * scale));

      var canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      var ctx = canvas.getContext("2d");
      if (!ctx) return file;

      // Fill white background in case transparent PNG is converted to JPEG
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, 0, 0, outW, outH);

      var outBlob = await new Promise(function (resolve) {
        canvas.toBlob(function (b) { resolve(b); }, "image/jpeg", quality);
      });
      canvas.width = 1;
      canvas.height = 1;

      if (!outBlob || outBlob.size >= file.size) {
        return file;
      }
      var baseName = fname.replace(/\.[^/.]+$/, "") || "jade_photo";
      var outName = baseName + ".jpg";
      try {
        return new File([outBlob], outName, { type: "image/jpeg", lastModified: Date.now() });
      } catch (e) {
        outBlob.name = outName;
        return outBlob;
      }
    } catch (err) {
      return file;
    }
  }

  async function compressDataUrlIfNeeded(dataUrl, maxDim, quality) {
    try {
      if (typeof dataUrl !== "string" || dataUrl.indexOf("data:image/") !== 0 || dataUrl.length < 380000) {
        return dataUrl;
      }
      var res = await origDirectFetch(dataUrl);
      var blob = await res.blob();
      if (blob.size <= MIN_COMPRESS_BYTES) return dataUrl;
      var compressed = await compressImageFileOrBlob(blob, maxDim, quality);
      if (compressed === blob) return dataUrl;
      return await new Promise(function (resolve) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result || dataUrl); };
        fr.onerror = function () { resolve(dataUrl); };
        fr.readAsDataURL(compressed);
      });
    } catch (e) {
      return dataUrl;
    }
  }

  async function walkAndCompressJsonNode(node, maxDim, quality) {
    if (typeof node === "string") {
      if (node.indexOf("data:image/") === 0 && node.length >= 380000) {
        return await compressDataUrlIfNeeded(node, maxDim, quality);
      }
      return node;
    }
    if (Array.isArray(node)) {
      var outArr = [];
      for (var i = 0; i < node.length; i++) {
        outArr.push(await walkAndCompressJsonNode(node[i], maxDim, quality));
      }
      return outArr;
    }
    if (node && typeof node === "object") {
      var outObj = {};
      var keys = Object.keys(node);
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        outObj[key] = await walkAndCompressJsonNode(node[key], maxDim, quality);
      }
      return outObj;
    }
    return node;
  }

  var origDirectFetch = window.fetch.bind(window);
  var prevFetch = window.fetch;

  window.fetch = async function (input, init) {
    try {
      var urlStr = typeof input === "string" ? input : ((input && input.url) || "");
      var isTransformerMap = urlStr.indexOf("/transformers/") !== -1;
      var maxDim = isTransformerMap ? 2200 : 1600;
      var quality = isTransformerMap ? 0.86 : 0.80;

      if (init && init.body) {
        // 1. Multipart FormData uploads (/api/media/upload, /api/admin/transformers/<n>/image)
        if (typeof FormData !== "undefined" && init.body instanceof FormData) {
          var entries = Array.from(init.body.entries());
          var hasLargeImage = entries.some(function (pair) {
            var v = pair[1];
            return v && typeof v === "object" && typeof v.size === "number" && v.size > MIN_COMPRESS_BYTES;
          });
          if (hasLargeImage) {
            var newFd = new FormData();
            for (var i = 0; i < entries.length; i++) {
              var k = entries[i][0];
              var val = entries[i][1];
              if (val && typeof val === "object" && typeof val.size === "number" && val.size > MIN_COMPRESS_BYTES) {
                var comp = await compressImageFileOrBlob(val, maxDim, quality);
                newFd.append(k, comp, comp.name || val.name || "photo.jpg");
              } else {
                newFd.append(k, val);
              }
            }
            var nextInit = Object.assign({}, init, { body: newFd });
            return prevFetch.call(this, input, nextInit);
          }
        }
        // 2. JSON bodies containing embedded base64 data:image/... strings
        else if (typeof init.body === "string" && init.body.length >= 380000 && init.body.indexOf("data:image/") !== -1) {
          var parsed = JSON.parse(init.body);
          var compressedJson = await walkAndCompressJsonNode(parsed, maxDim, quality);
          var nextInitJson = Object.assign({}, init, { body: JSON.stringify(compressedJson) });
          return prevFetch.call(this, input, nextInitJson);
        }
      }
    } catch (err) {
      // Never block an API request if client-side compression encounters an unexpected edge case
    }
    return prevFetch.apply(this, arguments);
  };
})();

/* === JADE_P3_PDF_REPORT_V33 === */
(function () {
  if (window.__JADE_P3_PDF_REPORT_V33__) return;
  window.__JADE_P3_PDF_REPORT_V33__ = true;

  function getLang() {
    var lg = (localStorage.getItem("jade_active_lang") || document.documentElement.lang || "ar").toLowerCase();
    return (lg === "en" || lg === "tr") ? lg : "ar";
  }

  var REP_I18N = {
    ar: {
      dir: "rtl",
      align: "right",
      btnShort: "📄 تقرير PDF",
      btnCard: "📄 تصدير تقرير اللوحة الكامل (PDF)",
      previewTitle: "معاينة وتصدير التقرير الرسمي للوحة",
      loading: "جاري تجميع بيانات اللوحة والصور والباركود...",
      errLoad: "تعذر تحميل بيانات اللوحة للتقرير",
      noPanel: "يرجى فتح لوحة أولاً لتصدير تقريرها",
      printPdf: "🖨 حفظ / طباعة PDF",
      downloadHtml: "⬇ حفظ ملف التقرير",
      close: "إغلاق",
      orgTitle: "JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
      docTitle: "التقرير الهندسي الشامل للوحة الكهربائية وسجل الفحص",
      genDate: "تاريخ الإصدار",
      genBy: "بواسطة",
      trRoom: "غرفة المحول",
      sec1: "1. المواصفات الفنية للوحة",
      sec2: "2. صور اللوحة (الخارجية والداخلية) والملاحظات",
      sec3: "3. مسارات التغذية والربط وبير التأريض",
      sec4: "4. جدول القواطع الفرعية",
      sec5: "5. سجل الفحص الشهري والصيانة والأعطال",
      code: "كود اللوحة",
      num: "رقم الدفتر",
      name: "اسم اللوحة",
      type: "النوع",
      loc: "الموقع (القسم / الدور / الصالة)",
      volt: "الجهد الكهربائي",
      amp: "التيار المقنن (A)",
      mbrk: "القاطع الرئيسي",
      notes: "ملاحظات وكابلات",
      extPhotos: "صور اللوحة من الخارج",
      intPhotos: "صور اللوحة من الداخل",
      noPhotos: "لا توجد صور مرفقة في هذا القسم",
      photoNote: "الملاحظة",
      pathLbl: "مسار تغذية",
      stepLbl: "خطوة",
      earthPit: "بيانات بير التأريض",
      noPaths: "لا توجد مسارات تغذية مصورة مسجلة",
      brkNo: "رقم/كود القاطع",
      brkRate: "السعة (A)",
      brkLoad: "الحمل / الجهة المغذاة",
      brkNotes: "الكابل / ملاحظات",
      noBrks: "لا توجد قواطع فرعية مسجلة",
      mMonth: "الشهر / التاريخ",
      mTemp: "الحرارة °C",
      mAmp: "الأمبير A",
      mVolt: "الفولت 380V",
      mNeut: "النيوترال 220V",
      mEarth: "الإيرث V",
      mBus: "تربيط البسبارات",
      mNote: "الحالة / ملاحظات",
      noInsp: "لا توجد سجلات فحص شهري مسجلة بعد",
      maintTitle: "سجلات الصيانة الوقائية والأعطال",
      noMaint: "لا توجد سجلات صيانة أو أعطال مسجلة",
      sigEng: "توقيع مهندس / فني الفحص",
      sigMgr: "اعتماد مدير الصيانة الكهربائية"
    },
    en: {
      dir: "ltr",
      align: "left",
      btnShort: "📄 PDF Report",
      btnCard: "📄 Export Full Panel Report (PDF)",
      previewTitle: "Official Panel Report Preview & PDF Export",
      loading: "Compiling panel specs, photos, and QR barcode...",
      errLoad: "Failed to load panel report data",
      noPanel: "Please open a panel first to export its report",
      printPdf: "🖨 Save / Print PDF",
      downloadHtml: "⬇ Save Report File",
      close: "Close",
      orgTitle: "JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
      docTitle: "Comprehensive Electrical Panel & Inspection Report",
      genDate: "Generated On",
      genBy: "Prepared By",
      trRoom: "Transformer Room",
      sec1: "1. Panel Technical Specifications",
      sec2: "2. Exterior & Interior Photos with Notes",
      sec3: "3. Feeding Paths & Earthing Pit",
      sec4: "4. Outgoing Breakers Schedule",
      sec5: "5. Monthly Inspection Log, Maintenance & Faults",
      code: "Panel Code",
      num: "Ledger No.",
      name: "Panel Name",
      type: "Panel Type",
      loc: "Location (Dept / Floor / Hall)",
      volt: "Rated Voltage",
      amp: "Rated Current (A)",
      mbrk: "Main Breaker",
      notes: "Cables & Notes",
      extPhotos: "Exterior Panel Photos",
      intPhotos: "Interior Panel Photos",
      noPhotos: "No photos attached in this section",
      photoNote: "Note",
      pathLbl: "Feeding Path",
      stepLbl: "Step",
      earthPit: "Earthing Pit Data",
      noPaths: "No feeding paths recorded",
      brkNo: "Breaker #",
      brkRate: "Rating (A)",
      brkLoad: "Fed Load / Destination",
      brkNotes: "Cable / Notes",
      noBrks: "No outgoing breakers recorded",
      mMonth: "Month / Date",
      mTemp: "Temp °C",
      mAmp: "Current A",
      mVolt: "Line 380V",
      mNeut: "Neutral 220V",
      mEarth: "Earth V",
      mBus: "Busbar Tightness",
      mNote: "Status / Notes",
      noInsp: "No monthly inspection records logged yet",
      maintTitle: "Preventive Maintenance & Fault Records",
      noMaint: "No maintenance or fault records logged",
      sigEng: "Inspecting Engineer / Technician",
      sigMgr: "Electrical Maintenance Manager Approval"
    },
    tr: {
      dir: "ltr",
      align: "left",
      btnShort: "📄 PDF Raporu",
      btnCard: "📄 Tam Pano Raporunu İndir (PDF)",
      previewTitle: "Resmi Pano Raporu Önizleme ve PDF Çıktısı",
      loading: "Pano verileri, fotoğraflar ve QR barkod hazırlanıyor...",
      errLoad: "Pano raporu verileri yüklenemedi",
      noPanel: "Rapor oluşturmak için önce bir pano açın",
      printPdf: "🖨 PDF Kaydet / Yazdır",
      downloadHtml: "⬇ Rapor Dosyasını Kaydet",
      close: "Kapat",
      orgTitle: "JADE TEXTILE CAIRO. ELECTRICAL PANELS.",
      docTitle: "Kapsamlı Elektrik Panosu Teknik ve Kontrol Raporu",
      genDate: "Rapor Tarihi",
      genBy: "Hazırlayan",
      trRoom: "Trafo Odası",
      sec1: "1. Pano Teknik Özellikleri",
      sec2: "2. Pano Dış ve İç Fotoğrafları ve Notlar",
      sec3: "3. Besleme Hatları ve Topraklama Kuyusu",
      sec4: "4. Çıkış Şalterleri Tablosu",
      sec5: "5. Aylık Kontrol Kaydı, Bakım ve Arızalar",
      code: "Pano Kodu",
      num: "Defter No",
      name: "Pano Adı",
      type: "Pano Tipi",
      loc: "Konum (Bölüm / Kat / Salon)",
      volt: "Anma Gerilimi",
      amp: "Anma Akımı (A)",
      mbrk: "Ana Şalter",
      notes: "Kablo ve Notlar",
      extPhotos: "Dış Pano Fotoğrafları",
      intPhotos: "İç Pano Fotoğrafları",
      noPhotos: "Bu bölümde fotoğraf bulunmuyor",
      photoNote: "Not",
      pathLbl: "Besleme Hattı",
      stepLbl: "Adım",
      earthPit: "Topraklama Kuyusu Verileri",
      noPaths: "Kayıtlı besleme hattı bulunmuyor",
      brkNo: "Şalter No",
      brkRate: "Kapasite (A)",
      brkLoad: "Beslenen Yük / Hedef",
      brkNotes: "Kablo / Notlar",
      noBrks: "Kayıtlı çıkış şalteri bulunmuyor",
      mMonth: "Ay / Tarih",
      mTemp: "Sıcaklık °C",
      mAmp: "Akım A",
      mVolt: "Hat 380V",
      mNeut: "Nötr 220V",
      mEarth: "Toprak V",
      mBus: "Bara Sıkılığı",
      mNote: "Durum / Notlar",
      noInsp: "Henüz aylık kontrol kaydı yok",
      maintTitle: "Periyodik Bakım ve Arıza Kayıtları",
      noMaint: "Kayıtlı bakım veya arıza yok",
      sigEng: "Kontrol Mühendisi / Teknisyen İmzası",
      sigMgr: "Elektrik Bakım Müdürü Onayı"
    }
  };

  function esc(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function injectPrintStyles() {
    if (document.getElementById("jade-p3-print-css")) return;
    var st = document.createElement("style");
    st.id = "jade-p3-print-css";
    st.textContent =
      "#jade-pdf-print-root { display: none; }\n" +
      "@media print {\n" +
      "  @page { size: A4 portrait; margin: 10mm; }\n" +
      "  body > *:not(#jade-pdf-print-root) { display: none !important; }\n" +
      "  html, body { background: #FFFFFF !important; color: #0F172A !important; margin: 0 !important; padding: 0 !important; height: auto !important; min-height: 0 !important; overflow: visible !important; }\n" +
      "  #jade-pdf-print-root { display: block !important; position: static !important; width: 100% !important; background: #FFFFFF !important; margin: 0 !important; padding: 0 !important; }\n" +
      "  .jrep-block, .jrep-photo-item, .jrep-step-box, .jrep-table tr { break-inside: avoid; page-break-inside: avoid; }\n" +
      "  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }\n" +
      "}\n";
    document.head.appendChild(st);
  }

  function getActivePanelCode() {
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getActivePanel === "function") {
        var p = window.__JADE_BRIDGE__.getActivePanel();
        if (p && p.panel_code) return p.panel_code;
      }
    } catch (e) {}
    var span = document.querySelector("#hub-panel-heading span[dir='ltr']");
    return span ? span.textContent.trim() : "";
  }

  async function fetchAsDataUrl(url, tok) {
    if (!url || typeof url !== "string") return "";
    if (url.indexOf("data:image/") === 0) return url;
    try {
      var headers = {};
      if (tok && url.indexOf("/api/") === 0) {
        headers["Authorization"] = "Bearer " + tok;
        headers["X-Session-Token"] = tok;
      }
      var res = await window.fetch(url, { headers: headers });
      if (!res.ok) return "";
      var blob = await res.blob();
      return await new Promise(function (resolve) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result || ""); };
        fr.onerror = function () { resolve(""); };
        fr.readAsDataURL(blob);
      });
    } catch (e) {
      return "";
    }
  }

  function normalizePhotos(listOrSingle, fallbackUrl, fallbackNote) {
    var out = [];
    if (Array.isArray(listOrSingle)) {
      listOrSingle.forEach(function (item) {
        if (!item) return;
        if (typeof item === "string") {
          out.push({ url: item, note: "" });
        } else if (typeof item === "object") {
          var u = item.url || item.src || item.photo_url || item.media_url || item.image || "";
          var n = item.note || item.caption || item.description || item.comment || "";
          if (u) out.push({ url: u, note: n });
        }
      });
    } else if (typeof listOrSingle === "string" && listOrSingle) {
      out.push({ url: listOrSingle, note: fallbackNote || "" });
    }
    if (!out.length && fallbackUrl) {
      out.push({ url: fallbackUrl, note: fallbackNote || "" });
    }
    return out;
  }

  async function hydratePhotoArray(arr, tok, cache) {
    var hydrated = [];
    for (var i = 0; i < arr.length; i++) {
      var u = arr[i].url;
      if (!cache[u]) {
        cache[u] = await fetchAsDataUrl(u, tok);
      }
      hydrated.push({
        dataUrl: cache[u] || u,
        note: arr[i].note || ""
      });
    }
    return hydrated;
  }

  function buildReportInnerHtml(panel, assets, L) {
    var sp = panel.stage_photos || {};
    var trText = panel.transformer_number ? ("TR " + panel.transformer_number) : "---";
    var nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
    var userBadge = document.getElementById("hdr-user-badge");
    var actorText = (userBadge && userBadge.textContent.trim()) ? userBadge.textContent.trim() : "Admin / Engineer";

    function renderPhotoGrid(photos) {
      if (!photos || !photos.length) {
        return '<div style="font-size:12px;color:#64748B;padding:8px 0;">' + esc(L.noPhotos) + '</div>';
      }
      var cards = photos.map(function (ph, idx) {
        return (
          '<div class="jrep-photo-item" style="border:1px solid #CBD5E1;border-radius:10px;padding:8px;background:#F8FAFC;">' +
            '<div style="text-align:center;background:#FFFFFF;border-radius:8px;padding:6px;border:1px solid #E2E8F0;">' +
              '<img src="' + esc(ph.dataUrl) + '" alt="Photo ' + (idx + 1) + '" style="max-width:100%;max-height:210px;object-fit:contain;border-radius:6px;" />' +
            '</div>' +
            (ph.note
              ? '<div style="margin-top:6px;font-size:12px;color:#1E293B;background:#EFF6FF;border-radius:6px;padding:5px 8px;"><strong>' + esc(L.photoNote) + ':</strong> ' + esc(ph.note) + '</div>'
              : '') +
          '</div>'
        );
      }).join("");
      return '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:6px;">' + cards + '</div>';
    }

    // Feeding Paths
    var pathsHtml = "";
    if (assets.feedingPaths && assets.feedingPaths.length) {
      pathsHtml = assets.feedingPaths.map(function (fp, pIdx) {
        var stepsHtml = (fp.steps || []).map(function (st, sIdx) {
          return (
            '<div class="jrep-step-box" style="margin-top:8px;padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;background:#FFFFFF;">' +
              '<div style="font-size:12.5px;font-weight:700;color:#0A4D9C;">' + esc(L.stepLbl) + ' ' + (sIdx + 1) + ': ' + esc(st.title || st.name || st.step_name || "") + '</div>' +
              (st.note ? '<div style="font-size:12px;color:#334155;margin-top:3px;">' + esc(st.note) + '</div>' : '') +
              (st.hydratedPhotos && st.hydratedPhotos.length ? renderPhotoGrid(st.hydratedPhotos) : '') +
            '</div>'
          );
        }).join("");
        return (
          '<div class="jrep-block" style="border:1px solid #CBD5E1;border-radius:10px;padding:10px;margin-bottom:10px;background:#F8FAFC;">' +
            '<div style="font-size:13.5px;font-weight:800;color:#0F172A;">' + esc(L.pathLbl) + ' #' + (pIdx + 1) + ': ' + esc(fp.path_name || fp.name || fp.title || "") + '</div>' +
            (fp.note ? '<div style="font-size:12px;color:#0A4D9C;margin-top:4px;"><strong>' + esc(L.photoNote) + ':</strong> ' + esc(fp.note) + '</div>' : '') +
            stepsHtml +
          '</div>'
        );
      }).join("");
    } else {
      pathsHtml = '<div style="font-size:12px;color:#64748B;">' + esc(L.noPaths) + '</div>';
    }

    var ep = sp.earthing_pit_data || panel.earthing_pit_data;
    var earthHtml = "";
    if (ep && typeof ep === "object" && Object.keys(ep).length) {
      var epPairs = Object.keys(ep).filter(function (k) { return ep[k] !== null && ep[k] !== "" && typeof ep[k] !== "object"; })
        .map(function (k) { return '<span style="display:inline-block;margin-inline-end:14px;"><strong>' + esc(k) + ':</strong> ' + esc(ep[k]) + '</span>'; }).join("");
      if (epPairs) {
        earthHtml = '<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#ECFDF5;border:1px solid #A7F3D0;font-size:12px;color:#065F46;"><strong>⚡ ' + esc(L.earthPit) + ':</strong> ' + epPairs + '</div>';
      }
    }

    // Outgoing breakers
    var brks = Array.isArray(panel.outgoing_breakers) ? panel.outgoing_breakers : (Array.isArray(sp.outgoing_breakers) ? sp.outgoing_breakers : []);
    var brksHtml = "";
    if (brks.length) {
      var bRows = brks.map(function (b, idx) {
        var bNo = b.breaker_no || b.code || b.number || ("Q" + (idx + 1));
        var bRate = b.rating || b.amp || b.current_a || "-";
        var bLoad = b.load_name || b.destination || b.target || b.name || "-";
        var bNote = b.cable_size || b.notes || b.note || b.description || "-";
        return (
          '<tr>' +
            '<td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;" dir="ltr">' + esc(bNo) + '</td>' +
            '<td style="padding:6px 8px;border:1px solid #CBD5E1;" dir="ltr">' + esc(bRate) + '</td>' +
            '<td style="padding:6px 8px;border:1px solid #CBD5E1;">' + esc(bLoad) + '</td>' +
            '<td style="padding:6px 8px;border:1px solid #CBD5E1;">' + esc(bNote) + '</td>' +
          '</tr>'
        );
      }).join("");
      brksHtml =
        '<table class="jrep-table" style="width:100%;border-collapse:collapse;font-size:12px;">' +
          '<thead><tr style="background:#0A4D9C;color:#FFFFFF;">' +
            '<th style="padding:7px 8px;border:1px solid #0A4D9C;text-align:' + L.align + ';">' + esc(L.brkNo) + '</th>' +
            '<th style="padding:7px 8px;border:1px solid #0A4D9C;text-align:' + L.align + ';">' + esc(L.brkRate) + '</th>' +
            '<th style="padding:7px 8px;border:1px solid #0A4D9C;text-align:' + L.align + ';">' + esc(L.brkLoad) + '</th>' +
            '<th style="padding:7px 8px;border:1px solid #0A4D9C;text-align:' + L.align + ';">' + esc(L.brkNotes) + '</th>' +
          '</tr></thead><tbody>' + bRows + '</tbody></table>';
    } else {
      brksHtml = '<div style="font-size:12px;color:#64748B;">' + esc(L.noBrks) + '</div>';
    }

    // Monthly 6-point inspections (merge monthly_inspections from stage_photos/panel + recent_inspections)
    var mLogs = [];
    if (Array.isArray(panel.monthly_inspections)) mLogs = mLogs.concat(panel.monthly_inspections);
    else if (Array.isArray(sp.monthly_inspections)) mLogs = mLogs.concat(sp.monthly_inspections);
    if (Array.isArray(panel.recent_inspections)) {
      panel.recent_inspections.forEach(function (ri) {
        mLogs.push({
          month: (ri.created_at || "").slice(0, 16).replace("T", " "),
          temp_val: ri.breaker_temp_c,
          amp_val: [ri.current_l1_a, ri.current_l2_a, ri.current_l3_a].filter(function (v) { return v !== null && v !== undefined; }).join(" / "),
          volt_val: [ri.voltage_l1_l2, ri.voltage_l1_l3, ri.voltage_l3_l2].filter(function (v) { return v !== null && v !== undefined; }).join(" / "),
          neutral_val: [ri.voltage_l1_n, ri.voltage_l2_n, ri.voltage_l3_n].filter(function (v) { return v !== null && v !== undefined; }).join(" / "),
          earth_val: [ri.earthing_l_e_v, ri.earthing_n_e_v].filter(function (v) { return v !== null && v !== undefined; }).join(" / "),
          busbar_val: ri.busbar_tightness || ri.busbar_status || "-",
          notes: (ri.overall_level ? "[" + String(ri.overall_level).toUpperCase() + "] " : "") + (ri.notes || ri.approval_status || "")
        });
      });
    }

    var inspHtml = "";
    function _hasPdfVal(v) {
      return v !== null && v !== undefined && String(v).trim() !== "" && String(v).trim() !== "-";
    }
    function _fmtPdfTriplet(a, b, c, unit) {
      if (![_hasPdfVal(a), _hasPdfVal(b), _hasPdfVal(c)].some(Boolean)) return "";
      return (_hasPdfVal(a) ? a : "-") + " / " + (_hasPdfVal(b) ? b : "-") + " / " + (_hasPdfVal(c) ? c : "-") + (unit ? " " + unit : "");
    }
    if (mLogs.length) {
      var normLogs = mLogs.map(function (m) {
        var dtTxt = m.month_label || m.month_ym || m.month || m.date || (m.created_at || "").slice(0, 10) || "-";
        var rawT = m.temp_c ?? m.temp_val ?? m.breaker_temp_c ?? m.temperature;
        var tVal = _hasPdfVal(rawT) ? (String(rawT).indexOf("°") !== -1 ? String(rawT) : (rawT + " °C")) : "";

        var aVal = _fmtPdfTriplet(m.amp_l1, m.amp_l2, m.amp_l3, "A") || (_hasPdfVal(m.amp_val ?? m.current) ? String(m.amp_val ?? m.current) : "");
        var vVal = _fmtPdfTriplet(m.v_l12, m.v_l13, m.v_l32, "V") || (_hasPdfVal(m.volt_val ?? m.voltage_380) ? String(m.volt_val ?? m.voltage_380) : "");
        var nVal = _fmtPdfTriplet(m.v_l1n, m.v_l2n, m.v_l3n, "V") || (_hasPdfVal(m.neutral_val ?? m.neutral_220) ? String(m.neutral_val ?? m.neutral_220) : "");

        var eParts = [];
        if (_hasPdfVal(m.v_le)) eParts.push("L-E:" + m.v_le + "V");
        if (_hasPdfVal(m.v_ne)) eParts.push("N-E:" + m.v_ne + "V");
        if (_hasPdfVal(m.earth_ohm)) eParts.push(m.earth_ohm + " Ω");
        var eVal = eParts.length ? eParts.join(" | ") : (_hasPdfVal(m.earth_val ?? m.earthing) ? String(m.earth_val ?? m.earthing) : "");

        var bVal = "";
        if (m.bolts && typeof m.bolts === "object" && Object.keys(m.bolts).length > 0) {
          var bOk = !(m.bolts.l1 === false || m.bolts.l2 === false || m.bolts.l3 === false || m.bolts.n === false || m.bolts.pe === false);
          bVal = bOk ? "✓ OK" : "⚠️";
        } else if (_hasPdfVal(m.busbar_val ?? m.busbar)) {
          bVal = String(m.busbar_val ?? m.busbar);
        }

        var ntVal = _hasPdfVal(m.notes ?? m.note) ? String(m.notes ?? m.note).trim() : "";
        return { dt: dtTxt, temp: tVal, amp: aVal, volt: vVal, neut: nVal, earth: eVal, bus: bVal, note: ntVal };
      }).filter(function (row) {
        return _hasPdfVal(row.temp) || _hasPdfVal(row.amp) || _hasPdfVal(row.volt) || _hasPdfVal(row.neut) || _hasPdfVal(row.earth) || _hasPdfVal(row.bus) || _hasPdfVal(row.note);
      });

      if (normLogs.length) {
        var colDefs = [
          { key: "dt",    label: L.mMonth, dir: "auto", always: true, bold: true },
          { key: "temp",  label: L.mTemp,  dir: "ltr" },
          { key: "amp",   label: L.mAmp,   dir: "ltr" },
          { key: "volt",  label: L.mVolt,  dir: "ltr" },
          { key: "neut",  label: L.mNeut,  dir: "ltr" },
          { key: "earth", label: L.mEarth, dir: "ltr" },
          { key: "bus",   label: L.mBus,   dir: "auto" },
          { key: "note",  label: L.mNote,  dir: "auto" }
        ];
        // إخفاء أي عمود لم يُسجل به أي فحص في السجلات المعروضة
        var activeCols = colDefs.filter(function (c) {
          if (c.always) return true;
          return normLogs.some(function (r) { return _hasPdfVal(r[c.key]); });
        });

        var thHtml = activeCols.map(function (c) {
          return '<th style="padding:6px;border:1px solid #0A4D9C;text-align:' + L.align + ';">' + esc(c.label) + '</th>';
        }).join("");

        var iRows = normLogs.map(function (r) {
          return '<tr>' + activeCols.map(function (c) {
            var cellTxt = _hasPdfVal(r[c.key]) ? r[c.key] : "";
            var st = 'padding:6px;border:1px solid #CBD5E1;' + (c.bold ? 'font-weight:700;' : '');
            var dirAttr = c.dir === "ltr" ? ' dir="ltr"' : '';
            return '<td style="' + st + '"' + dirAttr + '>' + esc(cellTxt) + '</td>';
          }).join("") + '</tr>';
        }).join("");

        inspHtml =
          '<table class="jrep-table" style="width:100%;border-collapse:collapse;font-size:11.5px;">' +
            '<thead><tr style="background:#0A4D9C;color:#FFFFFF;">' + thHtml + '</tr></thead>' +
            '<tbody>' + iRows + '</tbody></table>';
      } else {
        inspHtml = '<div style="font-size:12px;color:#64748B;">' + esc(L.noInsp) + '</div>';
      }
    } else {
      inspHtml = '<div style="font-size:12px;color:#64748B;">' + esc(L.noInsp) + '</div>';
    }

    // Maintenance & Faults summary
    var maintItems = [];
    (panel.recent_maintenance || []).forEach(function (rm) {
      maintItems.push("🛠 [PM] " + ((rm.created_at || "").slice(0, 10)) + " — " + (rm.summary || rm.work_done || rm.notes || ""));
    });
    (panel.recent_faults || []).forEach(function (rf) {
      maintItems.push("⚠️ [FAULT - " + (rf.severity || "normal") + "] " + ((rf.created_at || "").slice(0, 10)) + " — " + (rf.title || rf.description || ""));
    });
    var maintHtml = maintItems.length
      ? '<ul style="margin:6px 0 0;padding-inline-start:18px;font-size:12px;color:#1E293B;">' +
          maintItems.map(function (line) { return '<li style="margin-bottom:4px;">' + esc(line) + '</li>'; }).join("") +
        '</ul>'
      : '<div style="font-size:12px;color:#64748B;margin-top:4px;">' + esc(L.noMaint) + '</div>';

    return (
      '<div dir="' + L.dir + '" style="font-family:system-ui,-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif;color:#0F172A;background:#FFFFFF;max-width:210mm;margin:0 auto;padding:8px;">' +
        // Header Banner
        '<div class="jrep-block" style="display:flex;align-items:center;justify-content:space-between;gap:14px;border:2px solid #0A4D9C;border-radius:14px;padding:14px 16px;background:linear-gradient(135deg,#F0F6FF 0%,#FFFFFF 100%);margin-bottom:14px;">' +
          '<div style="flex:1;">' +
            '<div style="font-size:12px;font-weight:900;color:#F37021;letter-spacing:0.6px;">' + esc(L.orgTitle) + '</div>' +
            '<h1 style="font-size:17px;font-weight:900;color:#0A4D9C;margin:4px 0 6px;">' + esc(L.docTitle) + '</h1>' +
            '<div style="font-size:13.5px;font-weight:800;color:#0F172A;">' + esc(panel.panel_code) + ' — ' + esc(panel.name || "") + ' <span style="display:inline-block;background:#0A4D9C;color:#FFF;padding:2px 9px;border-radius:99px;font-size:11.5px;margin-inline-start:6px;" dir="ltr">' + esc(trText) + '</span></div>' +
            '<div style="font-size:11.5px;color:#475569;margin-top:6px;">' +
              '<strong>' + esc(L.genDate) + ':</strong> <span dir="ltr">' + esc(nowStr) + '</span> &nbsp;|&nbsp; ' +
              '<strong>' + esc(L.genBy) + ':</strong> ' + esc(actorText) +
            '</div>' +
          '</div>' +
          (assets.qrDataUrl
            ? '<div style="text-align:center;border:1px solid #CBD5E1;background:#FFFFFF;border-radius:10px;padding:6px;min-width:96px;">' +
                '<img src="' + esc(assets.qrDataUrl) + '" alt="QR" style="width:86px;height:86px;object-fit:contain;display:block;margin:0 auto;" />' +
                '<div style="font-size:10px;font-weight:800;color:#0A4D9C;margin-top:3px;" dir="ltr">' + esc(panel.panel_code) + '</div>' +
              '</div>'
            : '') +
        '</div>' +

        // Section 1: Specs
        '<div class="jrep-block" style="border:1px solid #CBD5E1;border-radius:12px;padding:12px;margin-bottom:12px;">' +
          '<h2 style="font-size:14px;font-weight:800;color:#0A4D9C;border-bottom:2px solid #E2E8F0;padding-bottom:5px;margin:0 0 10px;">' + esc(L.sec1) + '</h2>' +
          '<table style="width:100%;border-collapse:collapse;font-size:12.5px;">' +
            '<tbody>' +
              '<tr>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;width:22%;">' + esc(L.code) + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;width:28%;" dir="ltr">' + esc(panel.panel_code) + ' (' + esc(panel.panel_number || "-") + ')</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;width:22%;">' + esc(L.trRoom) + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;width:28%;" dir="ltr">' + esc(trText) + '</td>' +
              '</tr>' +
              '<tr>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;">' + esc(L.volt) + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;" dir="ltr">' + esc(panel.voltage_rating || "-") + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;">' + esc(L.amp) + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;" dir="ltr">' + esc(panel.rated_current_a || "-") + '</td>' +
              '</tr>' +
              '<tr>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;">' + esc(L.mbrk) + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;" dir="ltr">' + esc(panel.main_breaker_rating || "-") + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;">' + esc(L.type) + '</td>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;">' + esc(panel.panel_type || "-") + '</td>' +
              '</tr>' +
              '<tr>' +
                '<td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;">' + esc(L.loc) + '</td>' +
                '<td colspan="3" style="padding:6px 8px;border:1px solid #E2E8F0;">' + esc([panel.department, panel.floor, panel.hall].filter(Boolean).join(" / ") || "-") + '</td>' +
              '</tr>' +
              (panel.cable_and_description
                ? '<tr><td style="padding:6px 8px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:700;">' + esc(L.notes) + '</td><td colspan="3" style="padding:6px 8px;border:1px solid #E2E8F0;">' + esc(panel.cable_and_description) + '</td></tr>'
                : '') +
            '</tbody>' +
          '</table>' +
        '</div>' +

        // Section 2: Exterior & Interior Photos
        '<div class="jrep-block" style="border:1px solid #CBD5E1;border-radius:12px;padding:12px;margin-bottom:12px;">' +
          '<h2 style="font-size:14px;font-weight:800;color:#0A4D9C;border-bottom:2px solid #E2E8F0;padding-bottom:5px;margin:0 0 8px;">' + esc(L.sec2) + '</h2>' +
          '<div style="font-size:12.5px;font-weight:800;color:#334155;margin-top:4px;">• ' + esc(L.extPhotos) + ' (' + assets.extPhotos.length + ')</div>' +
          renderPhotoGrid(assets.extPhotos) +
          '<div style="font-size:12.5px;font-weight:800;color:#334155;margin-top:10px;">• ' + esc(L.intPhotos) + ' (' + assets.intPhotos.length + ')</div>' +
          renderPhotoGrid(assets.intPhotos) +
        '</div>' +

        // Section 3: Feeding Paths & Earthing Pit
        '<div class="jrep-block" style="border:1px solid #CBD5E1;border-radius:12px;padding:12px;margin-bottom:12px;">' +
          '<h2 style="font-size:14px;font-weight:800;color:#0A4D9C;border-bottom:2px solid #E2E8F0;padding-bottom:5px;margin:0 0 10px;">' + esc(L.sec3) + '</h2>' +
          pathsHtml +
          earthHtml +
        '</div>' +

        // Section 4: Outgoing Breakers
        '<div class="jrep-block" style="border:1px solid #CBD5E1;border-radius:12px;padding:12px;margin-bottom:12px;">' +
          '<h2 style="font-size:14px;font-weight:800;color:#0A4D9C;border-bottom:2px solid #E2E8F0;padding-bottom:5px;margin:0 0 10px;">' + esc(L.sec4) + '</h2>' +
          brksHtml +
        '</div>' +

        // Section 5: Monthly 6-Point Inspection Log + Maintenance/Faults
        '<div class="jrep-block" style="border:1px solid #CBD5E1;border-radius:12px;padding:12px;margin-bottom:14px;">' +
          '<h2 style="font-size:14px;font-weight:800;color:#0A4D9C;border-bottom:2px solid #E2E8F0;padding-bottom:5px;margin:0 0 10px;">' + esc(L.sec5) + '</h2>' +
          inspHtml +
          '<div style="font-size:12.5px;font-weight:800;color:#334155;margin-top:12px;">• ' + esc(L.maintTitle) + '</div>' +
          maintHtml +
        '</div>' +

        // Signatures Footer
        '<div class="jrep-block" style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:18px;padding-top:12px;border-top:2px dashed #CBD5E1;font-size:12.5px;">' +
          '<div style="text-align:center;"><strong>' + esc(L.sigEng) + '</strong><div style="margin-top:28px;border-bottom:1px solid #64748B;width:75%;margin-inline:auto;"></div></div>' +
          '<div style="text-align:center;"><strong>' + esc(L.sigMgr) + '</strong><div style="margin-top:28px;border-bottom:1px solid #64748B;width:75%;margin-inline:auto;"></div></div>' +
        '</div>' +
      '</div>'
    );
  }

  window.openPanelPdfReport = async function (explicitCode) {
    injectPrintStyles();
    var lang = getLang();
    var L = REP_I18N[lang] || REP_I18N.ar;
    var pCode = explicitCode || getActivePanelCode();
    if (!pCode) {
      if (typeof window.showToast === "function") window.showToast(L.noPanel);
      return;
    }

    var oldModal = document.getElementById("jade-p3-report-modal");
    if (oldModal) oldModal.remove();

    var printRoot = document.getElementById("jade-pdf-print-root");
    if (!printRoot) {
      printRoot = document.createElement("div");
      printRoot.id = "jade-pdf-print-root";
      document.body.appendChild(printRoot);
    }
    printRoot.innerHTML = "";

    var overlay = document.createElement("div");
    overlay.id = "jade-p3-report-modal";
    overlay.dir = L.dir;
    overlay.style.cssText = "position:fixed;inset:0;z-index:99995;background:rgba(10,25,52,0.72);display:flex;flex-direction:column;padding:10px;";

    var sheet = document.createElement("div");
    sheet.style.cssText = "background:#F8FAFC;width:100%;max-width:860px;margin:0 auto;border-radius:16px;display:flex;flex-direction:column;max-height:96vh;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,0.35);border:1px solid #CBD5E1;";

    sheet.innerHTML =
      '<div style="background:#0A4D9C;color:#FFFFFF;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
        '<strong style="font-size:14.5px;">' + esc(L.previewTitle) + ' (' + esc(pCode) + ')</strong>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button type="button" id="jp3-btn-print" class="btn btn-orange" style="padding:7px 13px;font-size:12.5px;" disabled>' + esc(L.printPdf) + '</button>' +
          '<button type="button" id="jp3-btn-dl" class="btn" style="background:#FFFFFF;color:#0A4D9C;padding:7px 12px;font-size:12.5px;" disabled>' + esc(L.downloadHtml) + '</button>' +
          '<button type="button" id="jp3-btn-close" class="btn" style="background:rgba(255,255,255,0.18);color:#FFFFFF;padding:7px 12px;font-size:12.5px;">' + esc(L.close) + '</button>' +
        '</div>' +
      '</div>' +
      '<div id="jp3-preview-body" style="padding:14px;overflow-y:auto;flex:1;background:#E2E8F0;">' +
        '<div style="background:#FFFFFF;border-radius:12px;padding:28px;text-align:center;color:#475569;font-size:13.5px;">' + esc(L.loading) + '</div>' +
      '</div>';

    overlay.appendChild(sheet);
    document.body.appendChild(overlay);

    function closeReport() {
      overlay.remove();
    }
    document.getElementById("jp3-btn-close").addEventListener("click", closeReport);
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) closeReport(); });

    try {
      var tok = localStorage.getItem("jade_session_token") || "";
      var hdrs = tok ? { Authorization: "Bearer " + tok, "X-Session-Token": tok } : {};
      var res = await window.fetch("/api/panels/" + encodeURIComponent(pCode), { headers: hdrs });
      if (!res.ok) throw new Error("HTTP " + res.status);
      var raw = await res.json();
      var panel = raw.panel || raw;

      var urlCache = {};
      var qrDataUrl = await fetchAsDataUrl("/api/panels/" + encodeURIComponent(panel.panel_code || pCode) + "/qr.png", tok);

      var sp = panel.stage_photos || {};
      var extRaw = normalizePhotos(sp.exterior_photos || panel.exterior_photos, sp.exterior || panel.exterior_photo_url, sp.exterior_note);
      var intRaw = normalizePhotos(sp.interior_photos || panel.interior_photos, sp.interior || panel.interior_photo_url, sp.interior_note);
      var extHydrated = await hydratePhotoArray(extRaw, tok, urlCache);
      var intHydrated = await hydratePhotoArray(intRaw, tok, urlCache);

      var rawPaths = Array.isArray(sp.feeding_paths) ? sp.feeding_paths : (Array.isArray(panel.feeding_paths) ? panel.feeding_paths : []);
      var hydratedPaths = [];
      for (var p = 0; p < rawPaths.length; p++) {
        var fp = Object.assign({}, rawPaths[p]);
        var rawSteps = Array.isArray(fp.steps) ? fp.steps : [];
        var hSteps = [];
        for (var s = 0; s < rawSteps.length; s++) {
          var st = Object.assign({}, rawSteps[s]);
          var stPh = normalizePhotos(st.photos || st.images, st.photo_url || st.url || st.image, st.photo_note);
          st.hydratedPhotos = await hydratePhotoArray(stPh, tok, urlCache);
          hSteps.push(st);
        }
        fp.steps = hSteps;
        hydratedPaths.push(fp);
      }

      var reportHtml = buildReportInnerHtml(panel, {
        qrDataUrl: qrDataUrl,
        extPhotos: extHydrated,
        intPhotos: intHydrated,
        feedingPaths: hydratedPaths
      }, L);

      printRoot.innerHTML = reportHtml;
      var bodyEl = document.getElementById("jp3-preview-body");
      if (bodyEl) {
        bodyEl.innerHTML = '<div style="background:#FFFFFF;border-radius:12px;padding:12px;box-shadow:0 4px 16px rgba(0,0,0,0.08);">' + reportHtml + '</div>';
      }

      var prBtn = document.getElementById("jp3-btn-print");
      var dlBtn = document.getElementById("jp3-btn-dl");
      if (prBtn) {
        prBtn.disabled = false;
        prBtn.addEventListener("click", function () {
          window.print();
        });
      }
      if (dlBtn) {
        dlBtn.disabled = false;
        dlBtn.addEventListener("click", function () {
          var standaloneDoc =
            "<!DOCTYPE html><html lang='" + lang + "' dir='" + L.dir + "'><head><meta charset='UTF-8'>" +
            "<meta name='viewport' content='width=device-width,initial-scale=1.0'>" +
            "<title>JADE_Report_" + esc(panel.panel_code || pCode) + "</title>" +
            "<style>@page{size:A4 portrait;margin:10mm;}body{margin:0;padding:16px;background:#F1F5F9;}" +
            "@media print{body{background:#FFF;padding:0;}.no-pr{display:none!important;}.jrep-block,.jrep-photo-item,.jrep-step-box,tr{break-inside:avoid;page-break-inside:avoid;}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}}</style>" +
            "</head><body>" +
            "<div class='no-pr' style='max-width:210mm;margin:0 auto 12px;text-align:center;'>" +
              "<button onclick='window.print()' style='background:#0A4D9C;color:#FFF;border:none;border-radius:10px;padding:10px 22px;font-size:14px;font-weight:700;cursor:pointer;'>" + esc(L.printPdf) + "</button>" +
            "</div>" +
            "<div style='background:#FFF;max-width:210mm;margin:0 auto;padding:12px;border-radius:12px;'>" + reportHtml + "</div>" +
            "</body></html>";
          var blob = new Blob([standaloneDoc], { type: "text/html;charset=utf-8" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "JADE_Report_" + (panel.panel_code || pCode) + "_" + new Date().toISOString().slice(0, 10) + ".html";
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        });
      }
    } catch (err) {
      var bEl = document.getElementById("jp3-preview-body");
      if (bEl) {
        bEl.innerHTML = '<div style="background:#FEF2F2;color:#DC2626;border-radius:12px;padding:20px;text-align:center;font-weight:700;">' + esc(L.errLoad) + ' (' + esc(err.message || err) + ')</div>';
      }
    }
  };

  function ensurePdfButtonsInDom() {
    var lang = getLang();
    var L = REP_I18N[lang] || REP_I18N.ar;

    // 1. Update label on header #btn-export-panel-pdf if present
    var hdrBtn = document.getElementById("btn-export-panel-pdf");
    if (hdrBtn) {
      hdrBtn.textContent = L.btnShort;
    }

    // 2. Inject PDF export button inside Card 1 (#panel-specs-box) right below spec buttons
    var specsBox = document.getElementById("panel-specs-box");
    if (specsBox && specsBox.firstElementChild && !document.getElementById("btn-card1-export-pdf")) {
      var cardEl = specsBox.querySelector(".card") || specsBox.firstElementChild;
      var wrap = document.createElement("div");
      wrap.style.cssText = "margin-top:8px;";
      wrap.innerHTML =
        '<button type="button" id="btn-card1-export-pdf" class="btn btn-blue" style="width:100%;justify-content:center;" onclick="window.openPanelPdfReport && window.openPanelPdfReport()">' +
          esc(L.btnCard) +
        '</button>';
      var safetyBanner = cardEl.querySelector(".safety-banner");
      if (safetyBanner) {
        cardEl.insertBefore(wrap, safetyBanner);
      } else {
        cardEl.appendChild(wrap);
      }
    } else {
      var cBtn = document.getElementById("btn-card1-export-pdf");
      if (cBtn) cBtn.textContent = L.btnCard;
    }
  }

  function hookPanelPdfUi() {
    injectPrintStyles();
    ensurePdfButtonsInDom();
    var origOpenDetail = window.openPanelDetail;
    if (typeof origOpenDetail === "function" && !origOpenDetail._jadePdfHookV33) {
      var wrappedDetail = async function () {
        var r = await origOpenDetail.apply(this, arguments);
        setTimeout(ensurePdfButtonsInDom, 60);
        return r;
      };
      wrappedDetail._jadePdfHookV33 = true;
      window.openPanelDetail = wrappedDetail;
    }
    var origSetLang = window.setLang;
    if (typeof origSetLang === "function" && !origSetLang._jadePdfHookV33) {
      var wrappedLang = function () {
        var r = origSetLang.apply(this, arguments);
        setTimeout(ensurePdfButtonsInDom, 40);
        return r;
      };
      wrappedLang._jadePdfHookV33 = true;
      window.setLang = wrappedLang;
    }
    // Lightweight observer on #panel-specs-box only (zero whole-body mutation overhead)
    var specsBox = document.getElementById("panel-specs-box");
    if (specsBox && !specsBox._jadePdfObsV33 && typeof MutationObserver !== "undefined") {
      specsBox._jadePdfObsV33 = true;
      var obs = new MutationObserver(function () {
        if (!document.getElementById("btn-card1-export-pdf")) {
          ensurePdfButtonsInDom();
        }
      });
      obs.observe(specsBox, { childList: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hookPanelPdfUi);
  } else {
    hookPanelPdfUi();
  }
  setTimeout(hookPanelPdfUi, 350);
})();

/* === JADE_PROFILE_AVATAR_SYNC_V37 === */
(function () {
  if (window.__jadeProfileAvatarSyncV37) return;
  window.__jadeProfileAvatarSyncV37 = true;
  window.__jadeCurrentProfile = window.__jadeCurrentProfile || null;

  function applyHeaderAndCardAvatar(prof, fromProfileSave) {
    if (!prof || typeof prof !== "object") return;
    const avatarSrc = prof.avatar_data_url || prof.avatar_url || prof.avatar_data || prof.photo_url || "";
    const dispName = prof.display_name || prof.full_name || prof.username || "";
    const recEmail = prof.recovery_email || prof.email || "";

    const badge = document.getElementById("hdr-user-badge");
    if (badge) {
      if (fromProfileSave && dispName) {
        const existingImg = badge.querySelector("img");
        badge.textContent = dispName;
        if (existingImg) badge.insertBefore(existingImg, badge.firstChild);
      }
      if (avatarSrc) {
        let img = badge.querySelector("img");
        if (!img) {
          img = document.createElement("img");
          img.className = "jad-hdr-avatar-v37";
          img.alt = "";
          img.style.cssText = "width:22px;height:22px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-inline-end:6px;border:1.5px solid rgba(255,255,255,0.88);display:inline-block;";
          badge.insertBefore(img, badge.firstChild);
        }
        if (img.getAttribute("src") !== avatarSrc) {
          img.setAttribute("src", avatarSrc);
        }
      }
    }

    const card = document.querySelector(".jad-profile-card");
    if (card) {
      if (avatarSrc) {
        const previewImg = card.querySelector("img");
        if (previewImg) {
          const curSrc = previewImg.getAttribute("src") || "";
          if (fromProfileSave || !curSrc) {
            if (curSrc !== avatarSrc) previewImg.setAttribute("src", avatarSrc);
            previewImg.style.display = "block";
            previewImg.classList.remove("hidden");
          }
        }
      }
      const emailInp = card.querySelector('input[type="email"], input[placeholder*="example.com"]');
      if (emailInp && !emailInp.value && recEmail && document.activeElement !== emailInp) {
        emailInp.value = recEmail;
      }
      const nameInp = card.querySelector('input[type="text"]:not([placeholder*="example.com"])');
      if (nameInp && !nameInp.value && dispName && document.activeElement !== nameInp) {
        nameInp.value = dispName;
      }
    }
  }

  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = async function (input, init) {
      const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      const isProfSave = urlStr.includes("/api/auth/profile") && (!init || (init.method || "GET").toUpperCase() !== "GET");
      const res = await origFetch.apply(this, arguments);
      try {
        if (res && res.ok && (urlStr.includes("/api/auth/me") || urlStr.includes("/api/auth/profile"))) {
          const cloned = res.clone();
          cloned.json().then(function (data) {
            if (data && typeof data === "object") {
              const p = data.user && typeof data.user === "object" ? Object.assign({}, data, data.user) : data;
              window.__jadeCurrentProfile = Object.assign({}, window.__jadeCurrentProfile || {}, p);
              setTimeout(function () { applyHeaderAndCardAvatar(window.__jadeCurrentProfile, isProfSave); }, 30);
              setTimeout(function () { applyHeaderAndCardAvatar(window.__jadeCurrentProfile, isProfSave); }, 260);
            }
          }).catch(function () {});
        }
      } catch (_e) {}
      return res;
    };
  }
})();

/* === JADE_SETTINGS_UNIFIED_V50_START === */
(function () {
  "use strict";
  if (window.__JADE_SETTINGS_UNIFIED_V51__) return;
  window.__JADE_SETTINGS_UNIFIED_V51__ = true;
  window.__JADE_SETTINGS_UNIFIED_V50__ = true;

  var STYLE_ID = "jade-settings-unified-v50-css";
  var BACK_BAR_CLASS = "jade-v50-right-back-row";
  var SEC_DIVIDER_CLASS = "jade-v50-sec-divider-title";
  var isApplying = false;
  var detectedRole = "";

  var BACK_LABELS = { ar: "رجوع", en: "Back", tr: "Geri" };
  var SEC_TITLES = {
    ar: "ضبط بيانات الحماية (المدير)",
    en: "Admin Security Settings",
    tr: "Yönetici Güvenlik Ayarları"
  };

  var TITLE_GROUPS = {
    security: [
      "إعدادات الحماية", "اعدادات الحماية", "أعداد الحماية",
      "اعداد الحماية", "إعداد الحماية",
      "security settings", "admin security", "güvenlik ayarları"
    ],
    profile: [
      "إعداد الحساب الشخصي", "اعداد الحساب الشخصي",
      "إعدادات الحساب الشخصي", "اعدادات الحساب الشخصي", "الحساب الشخصي",
      "personal profile", "personal account", "profile settings",
      "account profile", "kişisel hesap", "profil ayarları"
    ],
    accounts: [
      "إعدادات الحسابات", "اعدادات الحسابات", "إدارة الحسابات",
      "account settings", "accounts settings", "user accounts", "hesap ayarları"
    ],
    ops: [
      "إعدادات التشغيل والاعتمادات", "اعدادات التشغيل والاعتمادات", "إعدادات التشغيل",
      "operations & approvals", "operation settings", "operations settings",
      "işletme ve onay", "işletme ayarları"
    ],
    maint: [
      "صيانة النظام والنسخ الاحتياطي", "صيانة النظام",
      "system maintenance & backup", "system maintenance",
      "sistem bakımı ve yedekleme", "sistem bakımı"
    ]
  };

  function getLang() {
    var l = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (l.indexOf("tr") === 0) return "tr";
    if (l.indexOf("en") === 0) return "en";
    try {
      var s = (localStorage.getItem("jade_lang") || localStorage.getItem("lang") || "").toLowerCase();
      if (s === "tr" || s === "en" || s === "ar") return s;
    } catch (e) {}
    return "ar";
  }

  function norm(s) {
    return String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function injectUnifiedStyles() {
    var existing = document.getElementById(STYLE_ID);
    if (existing && existing.getAttribute("data-ver") === "51") return;
    var st = existing || document.createElement("style");
    st.id = STYLE_ID;
    st.setAttribute("data-ver", "51");
    st.textContent = [
      "html, body {",
      "  max-width: 100vw !important;",
      "  overflow-x: hidden !important;",
      "  overscroll-behavior-x: none !important;",
      "}",
      "#app-shell, main.container, #tab-home, #tab-qr, #tab-panels, #tab-settings,",
      "#jade-admin-hub-shell, #jade-admin-hub-shell > * {",
      "  max-width: 100% !important;",
      "  min-width: 0 !important;",
      "  box-sizing: border-box !important;",
      "}",
      "[data-jade-v50-sec-card-hidden='1'],",
      "[data-jade-v50-desc-hidden='1'],",
      "[data-jade-v50-sec-pill-hidden='1'],",
      "[data-jade-v50-subhdr-hidden='1'] {",
      "  display: none !important;",
      "}",
      "[data-jade-v50-hub-card='1']:not([data-jade-v50-sec-card-hidden='1']) {",
      "  align-items: center !important;",
      "  padding-top: 13px !important;",
      "  padding-bottom: 13px !important;",
      "  min-height: 0 !important;",
      "}",
      "[data-jade-v50-hub-title='1'] {",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  font-size: 16px !important;",
      "  font-weight: 800 !important;",
      "  line-height: 1.35 !important;",
      "}",
      "." + BACK_BAR_CLASS + " {",
      "  display: flex !important;",
      "  direction: rtl !important;",
      "  justify-content: flex-start !important;",
      "  align-items: center !important;",
      "  width: 100% !important;",
      "  margin: 2px 0 10px 0 !important;",
      "  padding: 0 !important;",
      "  box-sizing: border-box !important;",
      "}",
      "." + BACK_BAR_CLASS + ".jade-v50-hidden {",
      "  display: none !important;",
      "}",
      ".jade-v50-back-btn {",
      "  display: inline-flex !important;",
      "  align-items: center !important;",
      "  justify-content: center !important;",
      "  gap: 7px !important;",
      "  background: #ffffff !important;",
      "  color: #0a4d9c !important;",
      "  border: 1.8px solid #0a4d9c !important;",
      "  border-radius: 12px !important;",
      "  padding: 8px 16px !important;",
      "  font-size: 14px !important;",
      "  font-weight: 800 !important;",
      "  line-height: 1.2 !important;",
      "  cursor: pointer !important;",
      "  box-shadow: 0 3px 10px rgba(10, 77, 156, 0.10) !important;",
      "}",
      "[data-jade-v50-sec-pane='active'] {",
      "  display: block !important;",
      "  margin-top: 14px !important;",
      "  padding-top: 14px !important;",
      "  border-top: 1.5px dashed #cbd5e1 !important;",
      "}",
      "[data-jade-v50-sec-pane='inactive'] {",
      "  display: none !important;",
      "}",
      "." + SEC_DIVIDER_CLASS + " {",
      "  display: flex;",
      "  align-items: center;",
      "  gap: 8px;",
      "  font-size: 16px;",
      "  font-weight: 900;",
      "  color: #0a4d9c;",
      "  margin: 0 0 12px 0;",
      "}"
    ].join("\n");
    if (!existing) {
      (document.head || document.documentElement).appendChild(st);
    }
  }

  function resolveRole() {
    try {
      if (window.__JADE_BRIDGE__ && window.__JADE_BRIDGE__.state && window.__JADE_BRIDGE__.state.me) {
        var r = window.__JADE_BRIDGE__.state.me.role;
        if (r) return String(r).toLowerCase();
      }
    } catch (e) {}
    if (detectedRole) return detectedRole;
    var badge = document.getElementById("hdr-user-badge");
    if (badge) {
      var bt = norm(badge.textContent);
      if (bt.indexOf("admin") !== -1 || bt.indexOf("مدير") !== -1 || bt.indexOf("yönetici") !== -1) {
        return "admin";
      }
    }
    return "";
  }

  function matchTitleGroup(txt) {
    var nt = norm(txt);
    if (!nt || nt.length > 65) return "";
    var groups = Object.keys(TITLE_GROUPS);
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      var phrases = TITLE_GROUPS[g];
      for (var j = 0; j < phrases.length; j++) {
        if (nt === phrases[j].toLowerCase()) return g;
      }
    }
    return "";
  }

  function isChevronText(t) {
    var s = String(t || "").trim();
    return s === "‹" || s === "›" || s === "<" || s === ">" || s === "❮" || s === "❯" || s === "←" || s === "→";
  }

  function isNaturallyHidden(el, stopAt) {
    var cur = el;
    while (cur && cur !== stopAt && cur !== document.body && cur !== document.documentElement) {
      if (cur.classList && cur.classList.contains("hidden")) return true;
      if (cur.style && cur.style.display === "none") return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function findHubListAndCards(scopeRoot) {
    var byClass = scopeRoot.querySelectorAll(".jad-hub-item");
    if (byClass && byClass.length >= 2) {
      var par = byClass[0].parentElement;
      if (par) return { listEl: par, cards: Array.prototype.slice.call(byClass) };
    }

    var allEls = scopeRoot.querySelectorAll("h1, h2, h3, h4, h5, strong, b, div, span");
    var hits = [];
    for (var i = 0; i < allEls.length; i++) {
      var el = allEls[i];
      if (el.children && el.children.length > 1) continue;
      if (el.children && el.children.length === 1) {
        var ot = (el.children[0].tagName || "").toUpperCase();
        if (ot !== "SPAN" && ot !== "STRONG" && ot !== "B") continue;
      }
      var grp = matchTitleGroup(el.textContent);
      if (grp) hits.push({ el: el, group: grp });
    }
    if (hits.length < 2) return null;

    for (var h = 0; h < hits.length; h++) {
      var anc = hits[h].el.parentElement;
      var depth = 0;
      while (anc && anc !== document.body && depth < 7) {
        var groups = new Set();
        var cards = [];
        for (var k = 0; k < anc.children.length; k++) {
          var kid = anc.children[k];
          for (var t = 0; t < hits.length; t++) {
            if (kid === hits[t].el || kid.contains(hits[t].el)) {
              groups.add(hits[t].group);
              if (cards.indexOf(kid) === -1) cards.push(kid);
            }
          }
        }
        if (groups.size >= 2 && cards.length >= 2) {
          return { listEl: anc, cards: cards };
        }
        anc = anc.parentElement;
        depth++;
      }
    }
    return null;
  }

  function findCardTitleEl(cardEl) {
    var all = cardEl.querySelectorAll("h1, h2, h3, h4, h5, strong, b, div, span");
    for (var i = 0; i < all.length; i++) {
      if (all[i].children && all[i].children.length > 1) continue;
      if (matchTitleGroup(all[i].textContent)) return all[i];
    }
    return cardEl.querySelector(".jad-hub-title, h2, h3, h4, strong");
  }

  function cleanCardToTitleOnly(cardEl) {
    var titleEl = findCardTitleEl(cardEl);
    if (!titleEl) return;

    var icoEl = cardEl.querySelector(".jad-hub-ico, .icon-box, .tile-icon, .card-icon, [class*='ico']");
    if (icoEl && icoEl.contains(titleEl)) icoEl = null;
    if (!icoEl) {
      var els = cardEl.querySelectorAll("div, span, img, svg");
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (e === titleEl || e.contains(titleEl) || titleEl.contains(e)) continue;
        var tg = (e.tagName || "").toUpperCase();
        if (tg === "SVG" || tg === "IMG") {
          icoEl = (e.parentElement && e.parentElement !== cardEl && !e.parentElement.contains(titleEl)) ? e.parentElement : e;
          break;
        }
        var tx = (e.textContent || "").trim();
        if (e.children.length === 0 && tx.length >= 1 && tx.length <= 4 && !isChevronText(tx) && !/^[0-9a-zA-Z]+$/.test(tx)) {
          icoEl = e;
          break;
        }
      }
    }

    var chevEl = null;
    var cEls = cardEl.querySelectorAll("span, div, i");
    for (var c = 0; c < cEls.length; c++) {
      if (cEls[c].children.length === 0 && isChevronText(cEls[c].textContent)) {
        chevEl = cEls[c];
        break;
      }
    }

    var keep = new Set([cardEl]);
    function keepTree(n) {
      if (!n) return;
      var cur = n;
      while (cur && cur !== cardEl.parentElement) { keep.add(cur); cur = cur.parentElement; }
      var ds = n.querySelectorAll ? n.querySelectorAll("*") : [];
      for (var d = 0; d < ds.length; d++) keep.add(ds[d]);
    }
    keepTree(titleEl);
    keepTree(icoEl);
    keepTree(chevEl);

    cardEl.setAttribute("data-jade-v50-hub-card", "1");
    titleEl.setAttribute("data-jade-v50-hub-title", "1");

    var all = cardEl.querySelectorAll("*");
    for (var a = 0; a < all.length; a++) {
      if (!keep.has(all[a])) {
        all[a].setAttribute("data-jade-v50-desc-hidden", "1");
      }
    }
  }

  function hasSettingsMenuBackButton(el) {
    if (!el || !el.querySelector) return false;
    var btns = el.querySelectorAll("button, a");
    for (var i = 0; i < btns.length; i++) {
      var bt = norm((btns[i].textContent || "") + " " + (btns[i].getAttribute("onclick") || ""));
      if (
        bt.indexOf("قائمة الإعدادات") !== -1 ||
        bt.indexOf("قائمه الاعدادات") !== -1 ||
        bt.indexOf("settings menu") !== -1 ||
        bt.indexOf("ayarlar menüsü") !== -1
      ) {
        return true;
      }
    }
    return false;
  }

  function isSubviewTopNavCard(el) {
    if (!el || !el.querySelector) return false;
    if (el.querySelector("input, select, textarea, form")) return false;
    return hasSettingsMenuBackButton(el);
  }

  function isExactOuterNavHeaderCard(box, shell, hubHomePane) {
    if (!box || box === shell) return false;
    if (hubHomePane && (box === hubHomePane || hubHomePane.contains(box) || box.contains(hubHomePane))) return false;
    if (!isSubviewTopNavCard(box)) return false;

    // Never match an entire subview pane (which wraps [navCard] + [contentCard]):
    // If any direct child of box is ITSELF a complete navCard (or if box has non-nav content card siblings inside it), skip box!
    var kids = box.children || [];
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (!isSubviewTopNavCard(k)) continue;
      // Check if another sibling inside box is a content section (not the pill switcher row!)
      var hasBodyContentSibling = false;
      for (var j = 0; j < kids.length; j++) {
        if (i === j) continue;
        var other = kids[j];
        if (other.classList && other.classList.contains(BACK_BAR_CLASS)) continue;
        var oTxt = norm(other.textContent);
        var isPillSwitcherRow = (
          !other.querySelector("input, select, textarea, form") &&
          ((oTxt.indexOf("الحسابات") !== -1 && oTxt.indexOf("التشغيل") !== -1) ||
           (oTxt.indexOf("accounts") !== -1 && oTxt.indexOf("operation") !== -1) ||
           (oTxt.indexOf("hesap") !== -1 && oTxt.indexOf("işletme") !== -1))
        );
        if (!isPillSwitcherRow && oTxt.length > 0) {
          hasBodyContentSibling = true;
          break;
        }
      }
      if (hasBodyContentSibling) {
        // box is the outer subview pane; its child k is the actual navCard!
        return false;
      }
    }
    return true;
  }

  function findBackButtonInNavCard(navCard) {
    var btns = navCard.querySelectorAll("button, a");
    for (var i = 0; i < btns.length; i++) {
      var bt = norm((btns[i].textContent || "") + " " + (btns[i].getAttribute("onclick") || ""));
      if (
        bt.indexOf("قائمة الإعدادات") !== -1 ||
        bt.indexOf("قائمه الاعدادات") !== -1 ||
        bt.indexOf("settings menu") !== -1 ||
        bt.indexOf("ayarlar menüsü") !== -1 ||
        bt.indexOf("رجوع") !== -1 ||
        bt.indexOf("back") !== -1 ||
        bt.indexOf("geri") !== -1
      ) {
        return btns[i];
      }
    }
    return btns.length ? btns[0] : null;
  }

  function hideSecurityQuickPills(scopeRoot) {
    var btns = scopeRoot.querySelectorAll("button, a");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.hasAttribute("data-jade-v50-hub-card")) continue;
      var t = norm(b.textContent);
      if (
        t === "🔐 الحماية" ||
        t === "🔒 الحماية" ||
        t === "الحماية" ||
        t === "🔐 security" ||
        t === "security" ||
        t === "🔐 güvenlik" ||
        t === "güvenlik"
      ) {
        b.setAttribute("data-jade-v50-sec-pill-hidden", "1");
      }
    }
  }

  function locateTopLevelSiblingPanes(scopeRoot, hubListEl) {
    var hubHomePane = hubListEl;
    while (
      hubHomePane &&
      hubHomePane.parentElement &&
      hubHomePane.parentElement !== scopeRoot &&
      hubHomePane.parentElement.id !== "jade-admin-hub-shell"
    ) {
      var par = hubHomePane.parentElement;
      var hasSubviewSibling = false;
      for (var i = 0; i < par.children.length; i++) {
        var sib = par.children[i];
        if (sib === hubHomePane) continue;
        if (sib.querySelector && (sib.querySelector("input, form") || hasSettingsMenuBackButton(sib))) {
          hasSubviewSibling = true;
          break;
        }
      }
      if (hasSubviewSibling) break;
      hubHomePane = par;
    }

    var shell = (hubHomePane && hubHomePane.parentElement) ? hubHomePane.parentElement : scopeRoot;
    var profPane = null;
    var secPane = null;

    var kids = shell.children;
    for (var k = 0; k < kids.length; k++) {
      var pane = kids[k];
      if (pane === hubHomePane || (hubListEl && pane.contains(hubListEl))) continue;
      if (pane.classList && pane.classList.contains(BACK_BAR_CLASS)) continue;

      var pid = (pane.id || "").toLowerCase();
      var ptxt = norm(pane.textContent);

      var isSec = (
        pid.indexOf("sec") !== -1 ||
        Boolean(pane.querySelector && pane.querySelector(".jad-sec-card, [onsubmit*='saveAdminPinSetup'], [onclick*='saveAdminPinSetup']")) ||
        (ptxt.indexOf("إنشاء حساب فني") === -1 && ptxt.indexOf("الصورة الشخصية") === -1 && (
          ptxt.indexOf("رمز التأكيد الأمني") !== -1 ||
          ptxt.indexOf("admin pin") !== -1 ||
          ptxt.indexOf("تغيير كلمة مرور المدير") !== -1
        ))
      );

      var isProf = (
        pid.indexOf("prof") !== -1 ||
        pid.indexOf("personal") !== -1 ||
        Boolean(pane.querySelector && pane.querySelector(".jad-profile-card, img[src*='/api/auth/avatar'], [id*='avatar']")) ||
        (ptxt.indexOf("إنشاء حساب فني") === -1 && (
          ptxt.indexOf("الصورة الشخصية") !== -1 ||
          ptxt.indexOf("تغيير الصورة") !== -1 ||
          ptxt.indexOf("إعداد الحساب الشخصي") !== -1 ||
          ptxt.indexOf("personal profile") !== -1
        ))
      );

      if (isSec && !isProf && !secPane) secPane = pane;
      if (isProf && !profPane) profPane = pane;
    }

    return { shell: shell, hubHomePane: hubHomePane, profPane: profPane, secPane: secPane };
  }

  function applyAllAdminSubviewHeaders(scopeRoot, shell, hubHomePane, secPane) {
    // Hide the bulky top white header card across ALL 4 Admin Settings subviews:
    // (الحسابات, التشغيل والاعتمادات, صيانة النظام والنسخ الاحتياطي, إعداد الحساب الشخصي)
    // and replace each with a compact right-aligned '→ رجوع' box (except secPane which sits below profPane).
    var allBoxes = scopeRoot.querySelectorAll("div, header, section");
    for (var i = 0; i < allBoxes.length; i++) {
      var box = allBoxes[i];
      // Skip if an ancestor is already hidden as the outer nav header card
      var anc = box.parentElement;
      var insideHiddenNav = false;
      while (anc && anc !== scopeRoot) {
        if (anc.getAttribute && anc.getAttribute("data-jade-v50-subhdr-hidden") === "1") {
          insideHiddenNav = true;
          break;
        }
        anc = anc.parentElement;
      }
      if (insideHiddenNav) continue;

      if (!isExactOuterNavHeaderCard(box, shell, hubHomePane)) continue;

      var origBack = findBackButtonInNavCard(box);
      if (!origBack || !box.parentElement) continue;

      box.setAttribute("data-jade-v50-subhdr-hidden", "1");

      // Do not insert a second mid-page Back button inside secPane (profPane above it already has the top-right Back button)
      if (secPane && (box === secPane || secPane.contains(box))) {
        box.setAttribute("data-jade-v50-sec-nav", "1");
        if (box._jadeV50BackBar) box._jadeV50BackBar.classList.add("jade-v50-hidden");
        continue;
      }

      var bar = box._jadeV50BackBar;
      if (!bar || !bar.parentElement) {
        bar = document.createElement("div");
        bar.classList.add(BACK_BAR_CLASS);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.classList.add("jade-v50-back-btn");
        bar.appendChild(btn);
        if (box.nextSibling) box.parentElement.insertBefore(bar, box.nextSibling);
        else box.parentElement.appendChild(bar);
        box._jadeV50BackBar = bar;
      }

      var lang = getLang();
      var bNode = bar.querySelector(".jade-v50-back-btn");
      if (bNode) {
        var _wantLbl = "<span>&#8594;</span> <span>" + (BACK_LABELS[lang] || BACK_LABELS.ar) + "</span>"; if (bNode.getAttribute("data-lbl") !== lang) { bNode.innerHTML = _wantLbl; bNode.setAttribute("data-lbl", lang); }
        (function (nativeBtn, barEl) {
          bNode.onclick = function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            barEl.classList.add("jade-v50-hidden");
            nativeBtn.click();
          };
        })(origBack, bar);
      }

      var hubIsOpen = hubHomePane ? !isNaturallyHidden(hubHomePane, scopeRoot) : false;
      if (!hubIsOpen && !isNaturallyHidden(box.parentElement, scopeRoot)) {
        bar.classList.remove("jade-v50-hidden");
      } else {
        bar.classList.add("jade-v50-hidden");
      }
    }
  }

  function applySettingsV51() {
    if (isApplying) return;
    isApplying = true;
    try {
      injectUnifiedStyles();
      var scopeRoot = document.getElementById("tab-settings") || document.body;
      if (!scopeRoot) return;

      var foundHub = findHubListAndCards(scopeRoot);
      var hubListEl = foundHub ? foundHub.listEl : null;
      var hasSecHubCard = false;

      if (foundHub && foundHub.cards) {
        for (var i = 0; i < foundHub.cards.length; i++) {
          var card = foundHub.cards[i];
          var titleEl = findCardTitleEl(card);
          var grp = titleEl ? matchTitleGroup(titleEl.textContent) : "";
          if (grp === "security") {
            hasSecHubCard = true;
            card.setAttribute("data-jade-v50-sec-card-hidden", "1");
          } else {
            cleanCardToTitleOnly(card);
          }
        }
      }

      hideSecurityQuickPills(scopeRoot);

      var panes = locateTopLevelSiblingPanes(scopeRoot, hubListEl);
      var profPane = panes.profPane;
      var secPane = panes.secPane;

      applyAllAdminSubviewHeaders(scopeRoot, panes.shell, panes.hubHomePane, secPane);

      var role = resolveRole();
      var isAdmin = (role === "admin") || (role === "" && (hasSecHubCard || Boolean(document.getElementById("jade-admin-hub-shell"))));

      if (secPane && profPane && secPane !== profPane && secPane !== panes.hubHomePane) {
        if (secPane.parentElement === profPane.parentElement && profPane.nextElementSibling !== secPane) {
          if (profPane.nextSibling) {
            profPane.parentElement.insertBefore(secPane, profPane.nextSibling);
          } else {
            profPane.parentElement.appendChild(secPane);
          }
        }

        var secDivider = secPane.querySelector("." + SEC_DIVIDER_CLASS);
        if (!secDivider) {
          secDivider = document.createElement("h4");
          secDivider.classList.add(SEC_DIVIDER_CLASS);
          if (secPane.firstChild) secPane.insertBefore(secDivider, secPane.firstChild);
          else secPane.appendChild(secDivider);
        }
        var lang = getLang();
        var expectedTitle = "🔐 " + (SEC_TITLES[lang] || SEC_TITLES.ar);
        if (secDivider.textContent !== expectedTitle) {
          secDivider.textContent = expectedTitle;
        }

        var hubIsOpen = panes.hubHomePane ? !isNaturallyHidden(panes.hubHomePane, scopeRoot) : false;
        var profIsOpen = !hubIsOpen && !isNaturallyHidden(profPane, scopeRoot);

        if (isAdmin && profIsOpen) {
          secPane.classList.remove("hidden");
          secPane.setAttribute("data-jade-v50-sec-pane", "active");
        } else {
          secPane.setAttribute("data-jade-v50-sec-pane", "inactive");
        }
      }
    } finally {
      isApplying = false;
    }
  }

  if (typeof window.fetch === "function" && !window.fetch._jadeUnifiedV51Wrapped) {
    var prevFetch = window.fetch.bind(window);
    var v51Fetch = function (input, init) {
      var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
      if (url.indexOf("/api/auth/me") !== -1) {
        return prevFetch(input, init).then(function (resp) {
          if (resp && resp.ok) {
            resp.clone().json().then(function (d) {
              var u = (d && d.user) ? d.user : d;
              if (u && u.role) {
                detectedRole = String(u.role).toLowerCase();
                applySettingsV51();
              }
            }).catch(function () {});
          }
          return resp;
        });
      }
      return prevFetch(input, init);
    };
    v51Fetch._jadeUnifiedV51Wrapped = true;
    window.fetch = v51Fetch;
  }

  var rafPending = false;
  function scheduleApply() {
    if (rafPending || isApplying) return;
    rafPending = true;
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
    raf(function () {
      rafPending = false;
      applySettingsV51();
    });
  }

  document.addEventListener("click", function () {
    scheduleApply();
    setTimeout(applySettingsV51, 50);
  }, true);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      applySettingsV51();
      if (document.body && typeof MutationObserver !== "undefined") {
        new MutationObserver(scheduleApply).observe(document.body, { childList: true, subtree: true });
      }
    });
  } else {
    applySettingsV51();
    if (document.body && typeof MutationObserver !== "undefined") {
      new MutationObserver(scheduleApply).observe(document.body, { childList: true, subtree: true });
    }
  }
})();
/* === JADE_SETTINGS_UNIFIED_V50_END === */

/* === JADE_SYS_MAINT_PRO_V53_START === */
(function () {
  "use strict";
  if (window.__JADE_SYS_MAINT_PRO_V53__) return;
  window.__JADE_SYS_MAINT_PRO_V53__ = true;

  var I18N_V53 = {
    ar: {
      refresh_btn: "🔄 تحديث فوري للحالة",
      sec1_title: "📊 مؤشرات صحة النظام وسلامة البيانات",
      sec1_sub: "فحص تلقائي لقاعدة البيانات، اللوحات، الصور، والمساحة المتاحة على السيرفر.",
      kpi_db: "سلامة وحجم القاعدة",
      kpi_panels: "اللوحات والفحوصات",
      kpi_media: "ملفات وصور النظام",
      kpi_disk: "المساحة الحرة المتاحة",
      db_ok: "سليمة 100%",
      panels_word: "لوحة",
      insp_word: "فحص",
      files_word: "ملف",
      orphans_word: "يتيمة",
      tr_all_ok: "✅ جميع اللوحات النشطة مربوطة بمحولاتها (TR 1 - TR 6)",
      tr_unassigned_warn: "⚠️ لوحات غير مربوطة برقم محول:",
      tr_link_btn: "ربط",
      sec2_title: "💾 النسخ الاحتياطي الذري والاستعادة",
      sec2_sub: "حفظ واسترجاع قاعدة البيانات وكل الصور والمخططات بحماية رمز PIN للمدير.",
      btn_bkp_data: "⬇️ إنشاء وتنزيل نسخة بيانات وصور",
      btn_bkp_full: "📦 حفظ نسخة شاملة للمشروع بالسيرفر",
      btn_upload_restore: "📂 رفع ملف نسخة (.zip) لاستعادتها (PIN)",
      auto_bkp_lbl: "النسخ التلقائي الدوري:",
      auto_off: "متوقف",
      auto_daily: "يومياً (كل 24 ساعة)",
      auto_weekly: "أسبوعياً (كل 7 أيام)",
      keep_lbl: "الاحتفاظ بآخر:",
      keep_unit: "نسخ",
      btn_save_auto: "حفظ الجدولة",
      bkp_list_title: "النسخ الاحتياطية المحفوظة",
      bkp_empty: "لا توجد نسخ احتياطية محفوظة حتى الآن — اضغط زر الإنشاء بالأعلى لأخذ أول نسخة.",
      btn_dl: "⬇️ تنزيل",
      btn_restore: "♻️ استعادة",
      btn_del: "🗑️ حذف",
      kind_data: "بيانات وصور",
      kind_full: "مشروع كامل",
      kind_auto: "تلقائية",
      kind_safety: "نسخة أمان",
      sec3_title: "⚡ تنظيف النظام وتحسين الأداء",
      sec3_sub: "ضغط وتسريع قاعدة البيانات، مسح الملفات غير المرتبطة، وتفريغ كاش الواجهة.",
      btn_vacuum: "⚡ ضغط وتسريع القاعدة (VACUUM)",
      btn_orphans: "🧹 تنظيف الصور اليتيمة (PIN)",
      btn_cache: "🔄 تحديث كاش الواجهة ومزامنة الأوفلاين",
      sec4_title: "📑 التصدير الإداري وسجل المراجعة وتصفير التجارب",
      sec4_sub: "تصدير شيتات Excel/CSV للإدارة الهندسية ومراجعة الحركات الحساسة.",
      btn_exp_panels: "📊 تصدير جرد اللوحات (CSV)",
      btn_exp_insp: "📋 تصدير سجل الفحوصات (CSV)",
      btn_exp_audit: "📜 تصدير سجل المراجعة (CSV)",
      btn_show_audit: "👁️ عرض آخر حركات النظام",
      danger_title: "⚠️ منطقة تصفير البيانات التجريبية (قبل التشغيل الفعلي)",
      danger_desc: "يأخذ نسخة أمان تلقائية أولاً، ثم يمسح اللوحات والفحوصات التجريبية فقط مع الحفاظ الكامل على كل حسابات المستخدمين والصلاحيات.",
      btn_reset_test: "🧨 تصفير اللوحات والفحوصات التجريبية (PIN)",
      loading: "جاري التحميل...",
      working: "جاري التنفيذ...",
      confirm_restore: "سيتم أخذ نسخة أمان تلقائية للوضع الحالي ثم استعادة البيانات والصور من النسخة المختارة. هل تريد المتابعة؟",
      confirm_delete_bkp: "هل تريد حذف ملف النسخة الاحتياطية المحدد نهائياً؟",
      confirm_reset_msg: "تأكيد نهائي: سيتم أخذ نسخة أمان أولاً ثم مسح جميع اللوحات والفحوصات التجريبية مع الإبقاء على حسابات المستخدمين. هل أنت متأكد؟",
      toast_auto_saved: "تم حفظ إعدادات النسخ التلقائي بنجاح",
      toast_bkp_done: "تم إنشاء النسخة الاحتياطية بنجاح",
      toast_restore_done: "تمت استعادة النسخة الاحتياطية بنجاح — جاري تحديث التطبيق...",
      toast_vacuum_done: "تم ضغط وتحسين قاعدة البيانات بنجاح",
      toast_cache_done: "تم تفريغ كاش المتصفح ومزامنة الطابور بنجاح",
      toast_reset_done: "تم تصفير البيانات التجريبية وحفظ نسخة أمان قبلها"
    },
    en: {
      refresh_btn: "🔄 Refresh Live Status",
      sec1_title: "📊 System Health & Data Integrity",
      sec1_sub: "Live database integrity, electrical panels, media storage, and free disk space.",
      kpi_db: "DB Health & Size",
      kpi_panels: "Panels & Inspections",
      kpi_media: "Media & Uploads",
      kpi_disk: "Free Disk Space",
      db_ok: "100% Healthy",
      panels_word: "Panels",
      insp_word: "Insp.",
      files_word: "Files",
      orphans_word: "Orphans",
      tr_all_ok: "✅ All active panels are linked to transformers (TR 1 - TR 6)",
      tr_unassigned_warn: "⚠️ Panels missing transformer assignment:",
      tr_link_btn: "Assign",
      sec2_title: "💾 Atomic Backup & Restore",
      sec2_sub: "Snapshot and restore SQLite database, diagrams, and photos (Admin PIN protected).",
      btn_bkp_data: "⬇️ Create & Download Data+Photos Backup",
      btn_bkp_full: "📦 Save Full Project Backup on Server",
      btn_upload_restore: "📂 Upload External (.zip) Backup to Restore (PIN)",
      auto_bkp_lbl: "Scheduled Auto-Backup:",
      auto_off: "Disabled",
      auto_daily: "Daily (Every 24h)",
      auto_weekly: "Weekly (Every 7d)",
      keep_lbl: "Keep latest:",
      keep_unit: "backups",
      btn_save_auto: "Save Schedule",
      bkp_list_title: "Saved Backup Archives",
      bkp_empty: "No saved backups yet — click Create above to take your first snapshot.",
      btn_dl: "⬇️ Download",
      btn_restore: "♻️ Restore",
      btn_del: "🗑️ Delete",
      kind_data: "Data + Media",
      kind_full: "Full Project",
      kind_auto: "Auto",
      kind_safety: "Safety Snapshot",
      sec3_title: "⚡ Cleanup & Performance Optimization",
      sec3_sub: "Compact SQLite database, remove unreferenced media, and refresh PWA cache.",
      btn_vacuum: "⚡ Compact & Optimize DB (VACUUM)",
      btn_orphans: "🧹 Clean Orphan Photos (PIN)",
      btn_cache: "🔄 Refresh UI Cache & Sync Offline Queue",
      sec4_title: "📑 Admin Exports, Audit Log & Test Reset",
      sec4_sub: "Export Excel-ready UTF-8 CSV sheets and review operational audit records.",
      btn_exp_panels: "📊 Export Panels Inventory (CSV)",
      btn_exp_insp: "📋 Export Inspections Log (CSV)",
      btn_exp_audit: "📜 Export Audit Log (CSV)",
      btn_show_audit: "👁️ View Latest Audit Actions",
      danger_title: "⚠️ Reset Trial Data (Pre-Go-Live)",
      danger_desc: "Takes an automatic safety backup first, then clears test panels and inspections while preserving all user accounts and permissions.",
      btn_reset_test: "🧨 Clear Trial Panels & Inspections (PIN)",
      loading: "Loading...",
      working: "Processing...",
      confirm_restore: "An automatic safety backup will be created before restoring this archive. Continue?",
      confirm_delete_bkp: "Permanently delete this backup archive?",
      confirm_reset_msg: "Final confirmation: A safety backup will be saved, then all trial panels & inspections will be cleared (user accounts are kept). Continue?",
      toast_auto_saved: "Auto-backup schedule saved",
      toast_bkp_done: "Backup archive created",
      toast_restore_done: "System restored — reloading...",
      toast_vacuum_done: "Database compacted & optimized",
      toast_cache_done: "UI cache refreshed & offline queue synced",
      toast_reset_done: "Trial data cleared (safety backup saved)"
    },
    tr: {
      refresh_btn: "🔄 Durumu Yenile",
      sec1_title: "📊 Sistem Sağlığı ve Veri Bütünlüğü",
      sec1_sub: "Canlı veritabanı bütünlüğü, panolar, medya alanı ve boş disk kapasitesi.",
      kpi_db: "DB Sağlığı ve Boyut",
      kpi_panels: "Panolar ve Kontroller",
      kpi_media: "Medya Dosyaları",
      kpi_disk: "Boş Disk Alanı",
      db_ok: "%100 Sağlam",
      panels_word: "Pano",
      insp_word: "Kontrol",
      files_word: "Dosya",
      orphans_word: "Yetim",
      tr_all_ok: "✅ Tüm aktif panolar trafolara bağlı (TR 1 - TR 6)",
      tr_unassigned_warn: "⚠️ Trafo numarası atanmamış panolar:",
      tr_link_btn: "Bağla",
      sec2_title: "💾 Tam Yedekleme ve Geri Yükleme",
      sec2_sub: "Veritabanı, şemalar ve fotoğrafları PIN korumasıyla yedekleyin veya geri yükleyin.",
      btn_bkp_data: "⬇️ Veri+Fotoğraf Yedeği Oluştur ve İndir",
      btn_bkp_full: "📦 Tam Proje Yedeğini Sunucuya Kaydet",
      btn_upload_restore: "📂 Dış (.zip) Yedek Yükle ve Kur (PIN)",
      auto_bkp_lbl: "Otomatik Yedekleme:",
      auto_off: "Kapalı",
      auto_daily: "Günlük (24 Saat)",
      auto_weekly: "Haftalık (7 Gün)",
      keep_lbl: "Saklanacak:",
      keep_unit: "yedek",
      btn_save_auto: "Kaydet",
      bkp_list_title: "Kayıtlı Yedekler",
      bkp_empty: "Henüz kayıtlı yedek yok — ilk yedeği almak için yukarıdaki butona basın.",
      btn_dl: "⬇️ İndir",
      btn_restore: "♻️ Yükle",
      btn_del: "🗑️ Sil",
      kind_data: "Veri + Medya",
      kind_full: "Tam Proje",
      kind_auto: "Otomatik",
      kind_safety: "Güvenlik Yedeği",
      sec3_title: "⚡ Temizlik ve Performans İyileştirme",
      sec3_sub: "Veritabanını sıkıştırın (VACUUM), sahipsiz resimleri silin ve önbelleği yenileyin.",
      btn_vacuum: "⚡ Veritabanını Sıkıştır (VACUUM)",
      btn_orphans: "🧹 Sahipsiz Resimleri Temizle (PIN)",
      btn_cache: "🔄 Önbelleği Temizle ve Senkronize Et",
      sec4_title: "📑 Dışa Aktarım, Denetim Kaydı ve Sıfırlama",
      sec4_sub: "Excel uyumlu CSV raporları indirin ve sistem hareketlerini inceleyin.",
      btn_exp_panels: "📊 Pano Envanteri (CSV)",
      btn_exp_insp: "📋 Kontrol Kayıtları (CSV)",
      btn_exp_audit: "📜 Denetim Kaydı (CSV)",
      btn_show_audit: "👁️ Son Sistem Hareketlerini Gör",
      danger_title: "⚠️ Test Verilerini Sıfırla (Canlıya Geçiş Öncesi)",
      danger_desc: "Önce otomatik güvenlik yedeği alır, ardından kullanıcı hesaplarını koruyarak yalnızca test panolarını ve kontrolleri siler.",
      btn_reset_test: "🧨 Test Pano ve Kontrollerini Sıfırla (PIN)",
      loading: "Yükleniyor...",
      working: "İşleniyor...",
      confirm_restore: "Geri yüklemeden önce mevcut durumun güvenlik yedeği alınacaktır. Devam edilsin mi?",
      confirm_delete_bkp: "Bu yedek dosyası kalıcı olarak silinsin mi?",
      confirm_reset_msg: "Son onay: Önce güvenlik yedeği alınacak, kullanıcı hesapları korunarak tüm test panoları silinecektir. Emin misiniz?",
      toast_auto_saved: "Otomatik yedekleme ayarı kaydedildi",
      toast_bkp_done: "Yedek başarıyla oluşturuldu",
      toast_restore_done: "Yedek geri yüklendi — sayfa yenileniyor...",
      toast_vacuum_done: "Veritabanı sıkıştırıldı ve optimize edildi",
      toast_cache_done: "Önbellek temizlendi",
      toast_reset_done: "Test verileri sıfırlandı (güvenlik yedeği alındı)"
    }
  };

  function getLang() {
    var l = ((window.state && window.state.lang) || document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (l.indexOf("tr") === 0) return "tr";
    if (l.indexOf("en") === 0) return "en";
    try {
      var s = (localStorage.getItem("jade_lang") || localStorage.getItem("lang") || "").toLowerCase();
      if (s === "tr" || s === "en" || s === "ar") return s;
    } catch (e) {}
    return "ar";
  }

  function tr53(key) {
    var lg = getLang();
    var dict = I18N_V53[lg] || I18N_V53.ar;
    return dict[key] || I18N_V53.ar[key] || key;
  }

  function getToken() {
    return localStorage.getItem("jade_session_token") || (window.state && window.state.token) || "";
  }

  function authHeaders(jsonType) {
    var h = {};
    if (jsonType !== false) h["Content-Type"] = "application/json";
    var tk = getToken();
    if (tk) h["Authorization"] = "Bearer " + tk;
    return h;
  }

  function notify(msg, isErr) {
    if (typeof window.showToast === "function") {
      window.showToast(msg, isErr ? "error" : "success");
    }
    var banner = document.getElementById("jade-v53-status-banner");
    if (banner) {
      banner.style.display = "block";
      banner.style.background = isErr ? "#FEF2F2" : "#ECFDF5";
      banner.style.borderColor = isErr ? "#FCA5A5" : "#6EE7B7";
      banner.style.color = isErr ? "#B91C1C" : "#065F46";
      banner.textContent = msg;
    }
  }

  async function askPin() {
    if (typeof window.askAdminPinModal === "function") {
      return (await window.askAdminPinModal()) || "";
    }
    return "";
  }

  function askConfirmModal(messageText) {
    return new Promise(function (resolve) {
      var ov = document.createElement("div");
      ov.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.62);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;";
      var box = document.createElement("div");
      box.style.cssText = "background:#FFFFFF;border-radius:14px;max-width:380px;width:100%;padding:18px;box-shadow:0 20px 40px rgba(0,0,0,0.28);border:1.5px solid #CBD5E1;box-sizing:border-box;";
      var lg = getLang();
      box.dir = lg === "ar" ? "rtl" : "ltr";
      var p = document.createElement("p");
      p.style.cssText = "margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#1E293B;font-weight:700;";
      p.textContent = messageText;
      var row = document.createElement("div");
      row.style.cssText = "display:flex;gap:8px;justify-content:flex-end;";
      var btnNo = document.createElement("button");
      btnNo.type = "button";
      btnNo.className = "btn btn-outline";
      btnNo.textContent = lg === "ar" ? "إلغاء" : (lg === "tr" ? "İptal" : "Cancel");
      var btnYes = document.createElement("button");
      btnYes.type = "button";
      btnYes.className = "btn btn-blue";
      btnYes.style.background = "#DC2626";
      btnYes.style.borderColor = "#DC2626";
      btnYes.style.color = "#FFFFFF";
      btnYes.textContent = lg === "ar" ? "تأكيد المتابعة" : (lg === "tr" ? "Onayla" : "Confirm");
      btnNo.onclick = function () { ov.remove(); resolve(false); };
      btnYes.onclick = function () { ov.remove(); resolve(true); };
      row.appendChild(btnNo);
      row.appendChild(btnYes);
      box.appendChild(p);
      box.appendChild(row);
      ov.appendChild(box);
      document.body.appendChild(ov);
    });
  }

  function injectV53Css() {
    if (document.getElementById("jade-v53-maint-css")) return;
    var st = document.createElement("style");
    st.id = "jade-v53-maint-css";
    st.textContent = [
      "#jade-admin-sys-maint-card[data-jade-v53='1'] {",
      "  background: transparent !important;",
      "  border: none !important;",
      "  box-shadow: none !important;",
      "  padding: 0 !important;",
      "  margin-top: 6px !important;",
      "  max-width: 100% !important;",
      "  box-sizing: border-box !important;",
      "}",
      ".jv53-card {",
      "  background: rgba(255,255,255,0.94);",
      "  border: 1.5px solid #CBD5E1;",
      "  border-radius: 14px;",
      "  padding: 13px;",
      "  margin-bottom: 12px;",
      "  box-sizing: border-box;",
      "  max-width: 100%;",
      "  box-shadow: 0 3px 10px rgba(15,23,42,0.06);",
      "}",
      ".jv53-card-danger {",
      "  border-color: #FCA5A5;",
      "  background: rgba(254,242,242,0.95);",
      "}",
      ".jv53-hdr {",
      "  font-size: 14.8px;",
      "  font-weight: 800;",
      "  color: #0A4D9C;",
      "  margin: 0 0 4px 0;",
      "}",
      ".jv53-sub {",
      "  font-size: 12px;",
      "  color: #475569;",
      "  margin: 0 0 11px 0;",
      "  line-height: 1.45;",
      "}",
      ".jv53-kpi-grid {",
      "  display: grid;",
      "  grid-template-columns: repeat(2, minmax(0, 1fr));",
      "  gap: 8px;",
      "  margin-bottom: 10px;",
      "}",
      ".jv53-kpi {",
      "  background: #F8FAFC;",
      "  border: 1px solid #E2E8F0;",
      "  border-radius: 10px;",
      "  padding: 9px 10px;",
      "  min-width: 0;",
      "}",
      ".jv53-kpi-lbl {",
      "  font-size: 11.2px;",
      "  color: #64748B;",
      "  font-weight: 700;",
      "  margin-bottom: 3px;",
      "}",
      ".jv53-kpi-val {",
      "  font-size: 13.5px;",
      "  font-weight: 800;",
      "  color: #0F172A;",
      "  overflow-wrap: anywhere;",
      "}",
      ".jv53-btn-grid {",
      "  display: flex;",
      "  flex-wrap: wrap;",
      "  gap: 8px;",
      "}",
      ".jv53-btn-grid .btn {",
      "  flex: 1 1 190px;",
      "  font-size: 12.6px;",
      "  padding: 9px 11px;",
      "  text-align: center;",
      "  justify-content: center;",
      "}",
      ".jv53-bkp-item {",
      "  background: #F8FAFC;",
      "  border: 1px solid #CBD5E1;",
      "  border-radius: 10px;",
      "  padding: 9px 10px;",
      "  margin-top: 8px;",
      "}",
      ".jv53-bkp-meta {",
      "  font-size: 11.8px;",
      "  color: #334155;",
      "  margin: 3px 0 7px 0;",
      "  overflow-wrap: anywhere;",
      "}",
      ".jv53-bkp-actions {",
      "  display: flex;",
      "  gap: 6px;",
      "  flex-wrap: wrap;",
      "}",
      ".jv53-bkp-actions .btn {",
      "  padding: 5px 10px;",
      "  font-size: 11.8px;",
      "  flex: 1 1 auto;",
      "}",
      ".jv53-pill {",
      "  display: inline-block;",
      "  padding: 2px 7px;",
      "  border-radius: 999px;",
      "  font-size: 10.8px;",
      "  font-weight: 700;",
      "  background: #DBEAFE;",
      "  color: #1E40AF;",
      "}"
    ].join(" ");
    document.head.appendChild(st);
  }

  function unhideFromV51(rootEl) {
    if (!rootEl) return;
    var attrs = [
      "data-jade-v50-sec-card-hidden",
      "data-jade-v50-desc-hidden",
      "data-jade-v50-sec-pill-hidden",
      "data-jade-v50-subhdr-hidden"
    ];
    attrs.forEach(function (a) { rootEl.removeAttribute(a); });
    rootEl.querySelectorAll("[data-jade-v50-subhdr-hidden],[data-jade-v50-sec-card-hidden],[data-jade-v50-desc-hidden]").forEach(function (el) {
      attrs.forEach(function (a) { el.removeAttribute(a); });
    });
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function downloadWithAuth(url, fallbackName) {
    try {
      var res = await fetch(url, { headers: authHeaders(false) });
      if (!res.ok) {
        var errObj = {};
        try { errObj = await res.json(); } catch (_e) {}
        notify("Error: " + (errObj.error || res.status), true);
        return;
      }
      var blob = await res.blob();
      var disp = res.headers.get("Content-Disposition") || "";
      var fname = fallbackName || "jade_download";
      var m = disp.match(/filename="?([^";]+)"?/i);
      if (m && m[1]) fname = m[1];
      var bUrl = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = bUrl;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(bUrl);
        a.remove();
      }, 900);
    } catch (e) {
      notify(String(e), true);
    }
  }

  var lastOverviewData = null;
  var renderedLang = "";

  function buildShellHtml() {
    renderedLang = getLang();
    return (
      '<div id="jade-v53-status-banner" style="display:none;padding:9px 12px;border-radius:10px;border:1.5px solid #6EE7B7;font-size:12.5px;font-weight:700;margin-bottom:10px;"></div>' +

      /* Top Quick Refresh Row */
      '<div style="display:flex;justify-content:flex-end;margin-bottom:8px;">' +
      '  <button type="button" class="btn btn-outline" id="jv53-btn-refresh" style="padding:6px 12px;font-size:12px;">' + tr53("refresh_btn") + '</button>' +
      '</div>' +

      /* SECTION 1: Health & Integrity */
      '<div class="jv53-card" data-jade-v53-keep="1">' +
      '  <div class="jv53-hdr">' + tr53("sec1_title") + '</div>' +
      '  <div class="jv53-sub">' + tr53("sec1_sub") + '</div>' +
      '  <div class="jv53-kpi-grid" id="jv53-kpi-box">' +
      '    <div class="jv53-kpi"><div class="jv53-kpi-lbl">' + tr53("kpi_db") + '</div><div class="jv53-kpi-val" id="jv53-val-db">...</div></div>' +
      '    <div class="jv53-kpi"><div class="jv53-kpi-lbl">' + tr53("kpi_panels") + '</div><div class="jv53-kpi-val" id="jv53-val-panels">...</div></div>' +
      '    <div class="jv53-kpi"><div class="jv53-kpi-lbl">' + tr53("kpi_media") + '</div><div class="jv53-kpi-val" id="jv53-val-media">...</div></div>' +
      '    <div class="jv53-kpi"><div class="jv53-kpi-lbl">' + tr53("kpi_disk") + '</div><div class="jv53-kpi-val" id="jv53-val-disk">...</div></div>' +
      '  </div>' +
      '  <div id="jv53-tr-guard-box" style="font-size:12.2px;"></div>' +
      '</div>' +

      /* SECTION 2: Atomic Backup & Restore */
      '<div class="jv53-card" data-jade-v53-keep="1">' +
      '  <div class="jv53-hdr">' + tr53("sec2_title") + '</div>' +
      '  <div class="jv53-sub">' + tr53("sec2_sub") + '</div>' +
      '  <div class="jv53-btn-grid" style="margin-bottom:10px;">' +
      '    <button type="button" class="btn btn-blue" id="jv53-btn-bkp-data">' + tr53("btn_bkp_data") + '</button>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-bkp-full" style="border-color:#0A4D9C;color:#0A4D9C;">' + tr53("btn_bkp_full") + '</button>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-upload-rest" style="border-color:#0F766E;color:#0F766E;">' + tr53("btn_upload_restore") + '</button>' +
      '    <input type="file" id="jv53-file-restore" accept=".zip,application/zip" style="display:none;">' +
      '  </div>' +

      /* Auto Backup Bar */
      '  <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:9px 10px;margin-bottom:10px;">' +
      '    <div style="font-size:12px;font-weight:700;color:#1E293B;margin-bottom:6px;">' + tr53("auto_bkp_lbl") + '</div>' +
      '    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
      '      <select id="jv53-auto-mode" class="inp" style="flex:1 1 135px;padding:6px 8px;font-size:12px;">' +
      '        <option value="off">' + tr53("auto_off") + '</option>' +
      '        <option value="24">' + tr53("auto_daily") + '</option>' +
      '        <option value="168">' + tr53("auto_weekly") + '</option>' +
      '      </select>' +
      '      <select id="jv53-auto-keep" class="inp" style="width:98px;padding:6px 8px;font-size:12px;">' +
      '        <option value="5">5 ' + tr53("keep_unit") + '</option>' +
      '        <option value="7" selected>7 ' + tr53("keep_unit") + '</option>' +
      '        <option value="14">14 ' + tr53("keep_unit") + '</option>' +
      '        <option value="30">30 ' + tr53("keep_unit") + '</option>' +
      '      </select>' +
      '      <button type="button" class="btn btn-outline" id="jv53-btn-save-auto" style="padding:6px 12px;font-size:12px;">' + tr53("btn_save_auto") + '</button>' +
      '    </div>' +
      '  </div>' +

      '  <div style="font-size:13px;font-weight:800;color:#1E293B;margin-bottom:4px;">' + tr53("bkp_list_title") + '</div>' +
      '  <div id="jv53-backups-list" style="font-size:12.2px;color:#64748B;">' + tr53("loading") + '</div>' +
      '</div>' +

      /* SECTION 3: Cleanup & Optimization */
      '<div class="jv53-card" data-jade-v53-keep="1">' +
      '  <div class="jv53-hdr">' + tr53("sec3_title") + '</div>' +
      '  <div class="jv53-sub">' + tr53("sec3_sub") + '</div>' +
      '  <div class="jv53-btn-grid">' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-vacuum" style="border-color:#0A4D9C;color:#0A4D9C;">' + tr53("btn_vacuum") + '</button>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-orphans" style="border-color:#D97706;color:#B45309;">' + tr53("btn_orphans") + '</button>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-cache" style="border-color:#0284C7;color:#0369A1;">' + tr53("btn_cache") + '</button>' +
      '  </div>' +
      '</div>' +

      /* SECTION 4: Admin Exports, Audit Log & Trial Reset */
      '<div class="jv53-card" data-jade-v53-keep="1">' +
      '  <div class="jv53-hdr">' + tr53("sec4_title") + '</div>' +
      '  <div class="jv53-sub">' + tr53("sec4_sub") + '</div>' +
      '  <div class="jv53-btn-grid" style="margin-bottom:10px;">' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-exp-panels">' + tr53("btn_exp_panels") + '</button>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-exp-insp">' + tr53("btn_exp_insp") + '</button>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-exp-audit">' + tr53("btn_exp_audit") + '</button>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-show-audit" style="border-color:#0A4D9C;color:#0A4D9C;">' + tr53("btn_show_audit") + '</button>' +
      '  </div>' +
      '  <div id="jv53-audit-box" style="display:none;max-height:230px;overflow-y:auto;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:9px;font-size:11.6px;margin-bottom:10px;"></div>' +

      '  <div class="jv53-card jv53-card-danger" style="margin-bottom:0;margin-top:8px;">' +
      '    <div style="font-size:13.2px;font-weight:800;color:#B91C1C;margin-bottom:4px;">' + tr53("danger_title") + '</div>' +
      '    <div style="font-size:11.8px;color:#7F1D1D;margin-bottom:9px;line-height:1.45;">' + tr53("danger_desc") + '</div>' +
      '    <button type="button" class="btn btn-outline" id="jv53-btn-reset-test" style="width:100%;border-color:#DC2626;background:#DC2626;color:#FFFFFF;font-weight:800;">' + tr53("btn_reset_test") + '</button>' +
      '  </div>' +
      '</div>'
    );
  }

  function renderOverviewData(d) {
    if (!d) return;
    lastOverviewData = d;
    var dbEl = document.getElementById("jv53-val-db");
    var panEl = document.getElementById("jv53-val-panels");
    var medEl = document.getElementById("jv53-val-media");
    var dskEl = document.getElementById("jv53-val-disk");

    var isOk = String(d.integrity || "").toLowerCase() === "ok";
    if (dbEl) {
      dbEl.innerHTML =
        '<span style="color:' + (isOk ? "#16A34A" : "#DC2626") + ';">' +
        (isOk ? tr53("db_ok") : escapeHtml(d.integrity)) +
        "</span> • " + (d.db_size_mb >= 1 ? d.db_size_mb + " MB" : d.db_size_kb + " KB");
    }
    if (panEl) {
      panEl.textContent = d.active_panels + " " + tr53("panels_word") + " • " + d.inspections_count + " " + tr53("insp_word");
    }
    if (medEl) {
      medEl.innerHTML =
        d.uploads_file_count + " " + tr53("files_word") + " (" + d.uploads_size_mb + " MB)" +
        (d.orphan_count > 0
          ? ' • <span style="color:#D97706;">' + d.orphan_count + " " + tr53("orphans_word") + "</span>"
          : "");
    }
    if (dskEl) {
      dskEl.textContent = d.disk_free_gb + " GB / " + d.disk_total_gb + " GB";
    }

    /* Auto backup selectors */
    var autoCfg = d.auto_backup || {};
    var modeSel = document.getElementById("jv53-auto-mode");
    var keepSel = document.getElementById("jv53-auto-keep");
    if (modeSel) {
      if (!autoCfg.enabled) modeSel.value = "off";
      else modeSel.value = Number(autoCfg.interval_hours) >= 100 ? "168" : "24";
    }
    if (keepSel && autoCfg.keep_count) {
      keepSel.value = String(autoCfg.keep_count);
    }

    /* Unassigned TR fixer */
    var trBox = document.getElementById("jv53-tr-guard-box");
    if (trBox) {
      if (Array.isArray(d.unassigned_panels) && d.unassigned_panels.length > 0) {
        var th = '<div style="padding:8px 10px;background:#FFF7ED;border:1px solid #FDBA74;border-radius:9px;">';
        th += '<div style="font-weight:800;color:#C2410C;margin-bottom:5px;">' + tr53("tr_unassigned_warn") + "</div>";
        d.unassigned_panels.forEach(function (up) {
          var code = escapeHtml(up.panel_code);
          th +=
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:5px;flex-wrap:wrap;">' +
            '<span><strong>' + code + '</strong> ' + escapeHtml(up.name || "") + '</span>' +
            '<span style="display:flex;gap:4px;align-items:center;">' +
            '<select data-tr-sel="' + code + '" class="inp" style="width:82px;padding:4px;font-size:12px;">' +
            '<option value="1">TR 1</option><option value="2">TR 2</option><option value="3">TR 3</option>' +
            '<option value="4">TR 4</option><option value="5">TR 5</option><option value="6">TR 6</option>' +
            '</select>' +
            '<button type="button" class="btn btn-blue jv53-tr-link-btn" data-code="' + code + '" style="padding:4px 10px;font-size:11.8px;">' + tr53("tr_link_btn") + '</button>' +
            '</span></div>';
        });
        th += "</div>";
        trBox.innerHTML = th;
        trBox.querySelectorAll(".jv53-tr-link-btn").forEach(function (btn) {
          btn.onclick = async function () {
            var c = btn.getAttribute("data-code");
            var sel = trBox.querySelector('select[data-tr-sel="' + c.replace(/"/g, '\\"') + '"]');
            var trNum = parseInt(sel ? sel.value : "1", 10);
            var r = await fetch("/api/panels/" + encodeURIComponent(c), {
              method: "PATCH",
              headers: authHeaders(true),
              body: JSON.stringify({ transformer_number: trNum })
            });
            if (!r.ok) {
              r = await fetch("/api/panels/" + encodeURIComponent(c), {
                method: "PUT",
                headers: authHeaders(true),
                body: JSON.stringify({ transformer_number: trNum })
              });
            }
            if (r.ok) loadOverview();
          };
        });
      } else {
        trBox.innerHTML = '<div style="color:#15803D;font-weight:700;">' + tr53("tr_all_ok") + "</div>";
      }
    }

    /* Saved Backups List */
    var listEl = document.getElementById("jv53-backups-list");
    if (listEl) {
      var arr = Array.isArray(d.backups) ? d.backups : [];
      if (arr.length === 0) {
        listEl.innerHTML = '<div style="padding:8px;color:#64748B;">' + tr53("bkp_empty") + "</div>";
      } else {
        var bh = "";
        arr.forEach(function (b) {
          var kindKey = "kind_" + (b.kind || "data");
          var fname = escapeHtml(b.filename);
          var szLabel = b.size_mb >= 1 ? (b.size_mb + " MB") : (b.size_kb + " KB");
          bh +=
            '<div class="jv53-bkp-item">' +
            '  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '    <strong style="font-size:12.2px;color:#0F172A;overflow-wrap:anywhere;" dir="ltr">' + fname + '</strong>' +
            '    <span class="jv53-pill">' + tr53(kindKey) + '</span>' +
            '  </div>' +
            '  <div class="jv53-bkp-meta">' + escapeHtml(b.created_at) + " • <strong>" + szLabel + "</strong> • " + (b.location === "sdcard" ? "Download/JADE_PROJECT_BACKUPS" : "backups/") + '</div>' +
            '  <div class="jv53-bkp-actions">' +
            '    <button type="button" class="btn btn-outline jv53-act-dl" data-fn="' + fname + '">' + tr53("btn_dl") + '</button>' +
            '    <button type="button" class="btn btn-outline jv53-act-rest" data-fn="' + fname + '" style="border-color:#0F766E;color:#0F766E;">' + tr53("btn_restore") + '</button>' +
            '    <button type="button" class="btn btn-outline jv53-act-del" data-fn="' + fname + '" style="border-color:#DC2626;color:#DC2626;">' + tr53("btn_del") + '</button>' +
            '  </div>' +
            '</div>';
        });
        listEl.innerHTML = bh;

        listEl.querySelectorAll(".jv53-act-dl").forEach(function (btn) {
          btn.onclick = function () {
            var fn = btn.getAttribute("data-fn");
            downloadWithAuth("/api/admin/system/backups/" + encodeURIComponent(fn) + "/download", fn);
          };
        });

        listEl.querySelectorAll(".jv53-act-rest").forEach(function (btn) {
          btn.onclick = async function () {
            var fn = btn.getAttribute("data-fn");
            var ok = await askConfirmModal(tr53("confirm_restore") + " (" + fn + ")");
            if (!ok) return;
            var pin = await askPin();
            if (!pin) return;
            notify(tr53("working"), false);
            var r = await fetch("/api/admin/system/restore-v53", {
              method: "POST",
              headers: authHeaders(true),
              body: JSON.stringify({ filename: fn, admin_pin: pin })
            });
            var jd = await r.json().catch(function () { return {}; });
            if (!r.ok) {
              notify("Error: " + (jd.error || r.status), true);
              return;
            }
            notify(tr53("toast_restore_done"), false);
            setTimeout(function () { window.location.reload(); }, 1100);
          };
        });

        listEl.querySelectorAll(".jv53-act-del").forEach(function (btn) {
          btn.onclick = async function () {
            var fn = btn.getAttribute("data-fn");
            var ok = await askConfirmModal(tr53("confirm_delete_bkp") + " (" + fn + ")");
            if (!ok) return;
            var pin = await askPin();
            if (!pin) return;
            var r = await fetch("/api/admin/system/backups/" + encodeURIComponent(fn), {
              method: "DELETE",
              headers: authHeaders(true),
              body: JSON.stringify({ admin_pin: pin })
            });
            var jd = await r.json().catch(function () { return {}; });
            if (!r.ok) {
              notify("Error: " + (jd.error || r.status), true);
              return;
            }
            loadOverview();
          };
        });
      }
    }
  }

  var isFetchingOverview = false;
  async function loadOverview() {
    if (isFetchingOverview) return;
    isFetchingOverview = true;
    try {
      var res = await fetch("/api/admin/system/overview-v53", { headers: authHeaders(false) });
      if (!res.ok) return;
      var d = await res.json();
      renderOverviewData(d);
    } catch (_e) {
    } finally {
      isFetchingOverview = false;
    }
  }

  function bindShellActions(root) {
    var btnRef = root.querySelector("#jv53-btn-refresh");
    if (btnRef) btnRef.onclick = loadOverview;

    var btnData = root.querySelector("#jv53-btn-bkp-data");
    if (btnData) {
      btnData.onclick = async function () {
        btnData.disabled = true;
        notify(tr53("working"), false);
        try {
          var r = await fetch("/api/admin/system/backup-create-v53", {
            method: "POST",
            headers: authHeaders(true),
            body: JSON.stringify({ mode: "data" })
          });
          var d = await r.json().catch(function () { return {}; });
          if (!r.ok) {
            notify("Error: " + (d.error || r.status), true);
            return;
          }
          notify(tr53("toast_bkp_done") + " (" + d.filename + ")", false);
          await loadOverview();
          if (d.download_url) {
            await downloadWithAuth(d.download_url, d.filename);
          }
        } finally {
          btnData.disabled = false;
        }
      };
    }

    var btnFull = root.querySelector("#jv53-btn-bkp-full");
    if (btnFull) {
      btnFull.onclick = async function () {
        btnFull.disabled = true;
        notify(tr53("working"), false);
        try {
          var r = await fetch("/api/admin/system/backup-create-v53", {
            method: "POST",
            headers: authHeaders(true),
            body: JSON.stringify({ mode: "full_project" })
          });
          var d = await r.json().catch(function () { return {}; });
          if (!r.ok) {
            notify("Error: " + (d.error || r.status), true);
            return;
          }
          notify(tr53("toast_bkp_done") + " (" + d.filename + " - " + d.size_mb + " MB)", false);
          await loadOverview();
        } finally {
          btnFull.disabled = false;
        }
      };
    }

    var btnUpRest = root.querySelector("#jv53-btn-upload-rest");
    var fileInp = root.querySelector("#jv53-file-restore");
    if (btnUpRest && fileInp) {
      btnUpRest.onclick = function () {
        fileInp.value = "";
        fileInp.click();
      };
      fileInp.onchange = async function () {
        var f = fileInp.files && fileInp.files[0];
        if (!f) return;
        var ok = await askConfirmModal(tr53("confirm_restore") + " (" + f.name + ")");
        if (!ok) return;
        var pin = await askPin();
        if (!pin) return;
        notify(tr53("working"), false);
        var fd = new FormData();
        fd.append("file", f);
        fd.append("admin_pin", pin);
        var headers = {};
        var tk = getToken();
        if (tk) headers["Authorization"] = "Bearer " + tk;
        headers["X-Admin-Pin"] = pin;
        var r = await fetch("/api/admin/system/restore-v53", {
          method: "POST",
          headers: headers,
          body: fd
        });
        var jd = await r.json().catch(function () { return {}; });
        if (!r.ok) {
          notify("Error: " + (jd.error || r.status), true);
          return;
        }
        notify(tr53("toast_restore_done"), false);
        setTimeout(function () { window.location.reload(); }, 1100);
      };
    }

    var btnAuto = root.querySelector("#jv53-btn-save-auto");
    if (btnAuto) {
      btnAuto.onclick = async function () {
        var modeVal = (root.querySelector("#jv53-auto-mode") || {}).value || "off";
        var keepVal = parseInt((root.querySelector("#jv53-auto-keep") || {}).value || "7", 10);
        var r = await fetch("/api/admin/system/auto-backup-config-v53", {
          method: "POST",
          headers: authHeaders(true),
          body: JSON.stringify({
            enabled: modeVal !== "off",
            interval_hours: modeVal === "168" ? 168 : 24,
            keep_count: keepVal
          })
        });
        if (r.ok) notify(tr53("toast_auto_saved"), false);
      };
    }

    var btnVac = root.querySelector("#jv53-btn-vacuum");
    if (btnVac) {
      btnVac.onclick = async function () {
        btnVac.disabled = true;
        try {
          var r = await fetch("/api/admin/system/optimize-db-v53", {
            method: "POST",
            headers: authHeaders(true),
            body: "{}"
          });
          var d = await r.json().catch(function () { return {}; });
          if (r.ok) {
            notify(tr53("toast_vacuum_done") + " (" + d.before_kb + " KB -> " + d.after_kb + " KB)", false);
            loadOverview();
          }
        } finally {
          btnVac.disabled = false;
        }
      };
    }

    var btnOrph = root.querySelector("#jv53-btn-orphans");
    if (btnOrph) {
      btnOrph.onclick = async function () {
        var pin = await askPin();
        if (!pin) return;
        var r = await fetch("/api/admin/system/cleanup-orphans-v53", {
          method: "POST",
          headers: authHeaders(true),
          body: JSON.stringify({ admin_pin: pin })
        });
        var d = await r.json().catch(function () { return {}; });
        if (!r.ok) {
          notify("Error: " + (d.error || r.status), true);
          return;
        }
        notify("OK: -" + d.deleted_count + " (" + d.freed_kb + " KB)", false);
        loadOverview();
      };
    }

    var btnCache = root.querySelector("#jv53-btn-cache");
    if (btnCache) {
      btnCache.onclick = async function () {
        try {
          if ("caches" in window) {
            var keys = await caches.keys();
            await Promise.all(keys.map(function (k) { return caches.delete(k); }));
          }
          if ("serviceWorker" in navigator) {
            var regs = await navigator.serviceWorker.getRegistrations();
            regs.forEach(function (reg) { try { reg.update(); } catch (_e) {} });
          }
          if (typeof window.syncOfflineQueueNow === "function") {
            window.syncOfflineQueueNow(); if (window.JadeOfflineQueue) window.JadeOfflineQueue.flushQueue();
          }
          notify(tr53("toast_cache_done"), false);
        } catch (e) {
          notify(String(e), true);
        }
      };
    }

    var expPanels = root.querySelector("#jv53-btn-exp-panels");
    if (expPanels) {
      expPanels.onclick = function () {
        downloadWithAuth("/api/admin/system/export-csv-v53?type=panels", "JADE_PANELS_INVENTORY.csv");
      };
    }
    var expInsp = root.querySelector("#jv53-btn-exp-insp");
    if (expInsp) {
      expInsp.onclick = function () {
        downloadWithAuth("/api/admin/system/export-csv-v53?type=inspections", "JADE_INSPECTIONS_LOG.csv");
      };
    }
    var expAud = root.querySelector("#jv53-btn-exp-audit");
    if (expAud) {
      expAud.onclick = function () {
        downloadWithAuth("/api/admin/system/export-csv-v53?type=audit", "JADE_AUDIT_LOG.csv");
      };
    }

    var btnShowAud = root.querySelector("#jv53-btn-show-audit");
    var audBox = root.querySelector("#jv53-audit-box");
    if (btnShowAud && audBox) {
      btnShowAud.onclick = async function () {
        if (audBox.style.display === "block") {
          audBox.style.display = "none";
          return;
        }
        audBox.style.display = "block";
        audBox.textContent = tr53("loading");
        var r = await fetch("/api/admin/audit-logs", { headers: authHeaders(false) });
        var d = await r.json().catch(function () { return {}; });
        var logs = (d && d.audit_logs) || [];
        if (!logs.length) {
          audBox.textContent = "---";
          return;
        }
        audBox.innerHTML = logs.slice(0, 25).map(function (a) {
          var dt = (a.created_at || "").replace("T", " ").slice(0, 19);
          return (
            '<div style="padding:5px 0;border-bottom:1px solid #E2E8F0;">' +
            '  <strong style="color:#0A4D9C;">' + escapeHtml(a.action) + '</strong> ' +
            '  <span style="color:#64748B;">(' + escapeHtml(dt) + ')</span>' +
            '  <div style="color:#334155;">' + escapeHtml(a.details || a.entity_id || "") + '</div>' +
            '</div>'
          );
        }).join("");
      };
    }

    var btnReset = root.querySelector("#jv53-btn-reset-test");
    if (btnReset) {
      btnReset.onclick = async function () {
        var ok = await askConfirmModal(tr53("confirm_reset_msg"));
        if (!ok) return;
        var pin = await askPin();
        if (!pin) return;
        notify(tr53("working"), false);
        var r = await fetch("/api/admin/system/reset-test-data-v53", {
          method: "POST",
          headers: authHeaders(true),
          body: JSON.stringify({ admin_pin: pin, confirm_code: "RESET" })
        });
        var jd = await r.json().catch(function () { return {}; });
        if (!r.ok) {
          notify("Error: " + (jd.error || r.status), true);
          return;
        }
        notify(tr53("toast_reset_done") + " (" + jd.safety_backup + ")", false);
        loadOverview();
      };
    }
  }

  function isCurrentUserAdmin() {
    if (window.JADE_RBAC && typeof window.JADE_RBAC.isAdmin === "function") {
      return !!window.JADE_RBAC.isAdmin();
    }
    if (window.state && window.state.me && window.state.me.role) {
      return String(window.state.me.role).toLowerCase() === "admin";
    }
    return false;
  }

  function mountOrUpgradeV53() {
    injectV53Css();
    var isAdm = isCurrentUserAdmin();
    var card = document.getElementById("jade-admin-sys-maint-card");

    if (!isAdm) {
      if (card) card.style.display = "none";
      return;
    }

    if (!card) {
      var adminWs = document.getElementById("admin-workspace");
      if (!adminWs) return;
      card = document.createElement("div");
      card.id = "jade-admin-sys-maint-card";
      card.className = "card";
      card.setAttribute("data-jade-adm-sec", "maintenance");
      adminWs.appendChild(card);
    } else {
      if (!card.classList.contains("card")) card.classList.add("card");
      card.setAttribute("data-jade-adm-sec", "maintenance");
      card.style.display = "";
    }

    if (card.getAttribute("data-jade-v53") !== "1" || renderedLang !== getLang()) {
      card.setAttribute("data-jade-v53", "1");
      card.innerHTML = buildShellHtml();
      bindShellActions(card);
      if (lastOverviewData) renderOverviewData(lastOverviewData);
    }

    if (card.parentElement && card.parentElement.id === "admin-workspace") {
      if (typeof window.__JADE_SYNC_ADMIN_HUB__ === "function") {
        try { window.__JADE_SYNC_ADMIN_HUB__(); } catch (_e) {}
      }
    }

    unhideFromV51(card);

    if (card.offsetParent !== null && !lastOverviewData) {
      loadOverview();
    }
  }

  /* Hook language changes & tab opens */
  var origSetLang = window.setLang;
  if (typeof origSetLang === "function" && !origSetLang.__v53Wrapped) {
    var wrappedLang = function (lg) {
      var r = origSetLang.apply(this, arguments);
      setTimeout(mountOrUpgradeV53, 60);
      return r;
    };
    wrappedLang.__v53Wrapped = true;
    window.setLang = wrappedLang;
  }

  document.addEventListener("click", function () {
    setTimeout(function () {
      var card = document.getElementById("jade-admin-sys-maint-card");
      if (card) {
        unhideFromV51(card);
        if (card.getAttribute("data-jade-v53") !== "1" || renderedLang !== getLang()) {
          mountOrUpgradeV53();
        } else if (card.offsetParent !== null) {
          if (!card.__v53LastAutoLoad || (Date.now() - card.__v53LastAutoLoad > 12000)) {
            card.__v53LastAutoLoad = Date.now();
            loadOverview();
          }
        }
      }
    }, 90);
  }, true);

  setInterval(function () {
    if (isCurrentUserAdmin()) {
      var c = document.getElementById("jade-admin-sys-maint-card");
      if (!c || c.getAttribute("data-jade-v53") !== "1" || c.style.display === "none" || (c.parentElement && c.parentElement.id === "admin-workspace")) {
        mountOrUpgradeV53();
      }
    }
  }, 900);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(mountOrUpgradeV53, 220);
      setTimeout(mountOrUpgradeV53, 850);
    });
  } else {
    setTimeout(mountOrUpgradeV53, 120);
    setTimeout(mountOrUpgradeV53, 750);
  }
})();
/* === JADE_SYS_MAINT_PRO_V53_END === */

/* === JADE_EMAIL_RECOVERY_PRO_V54_START === */
(function () {
  "use strict";
  if (window.__JADE_EMAIL_RECOVERY_PRO_V54__) return;
  window.__JADE_EMAIL_RECOVERY_PRO_V54__ = true;

  var LBL_V54 = {
    ar: {
      login_forgot_btn: "📧 نسيت كلمة المرور؟ (استعادة عبر الإيميل)",
      modal_title: "📧 استعادة كلمة المرور عبر الإيميل المسجل",
      modal_sub: "متاح لجميع الحسابات (فني / زائر / أدمن) المسجل لها إيميل استعادة، مع بقاء الاستعادة عن طريق الأدمن متاحة دائماً.",
      inp_ident_lbl: "اسم المستخدم أو الإيميل المسجل *",
      inp_ident_ph: "مثال: Darsh11 أو darsh.lasheen1992@gmail.com",
      btn_send_code: "📨 إرسال كود التحقق إلى الإيميل",
      step2_sent_to: "تم إرسال كود من 6 أرقام إلى:",
      inp_code_lbl: "كود التحقق (6 أرقام) *",
      inp_code_ph: "أدخل الكود المرسل لبريدك",
      inp_new_pw_lbl: "كلمة المرور الجديدة (8 خانات فأكثر) *",
      inp_new_pw_ph: "اكتب كلمة المرور الجديدة",
      show_pw: "إظهار كلمة المرور",
      btn_confirm_pw: "✅ تأكيد وحفظ كلمة المرور الجديدة",
      btn_back_step1: "تغيير الحساب / إعادة إرسال الكود",
      btn_close: "إغلاق",
      admin_fallback_note: "💡 ملاحظة: في حال عدم تسجيل إيميل أو عدم وجود إنترنت، يمكنك دائماً طلب إعادة تعيين كلمة السر مباشرة عن طريق الأدمن.",
      smtp_card_title: "📧 إعداد بريد النظام لاستعادة كلمات المرور (Gmail SMTP)",
      smtp_card_sub: "أدخل إيميل النظام وكود تطبيقات جوجل (App Password من 16 حرف) مرة واحدة لتمكين إرسال أكواد الاستعادة تلقائياً، مع بقاء إعادة التعيين اليدوية عبر الأدمن شغالة دائماً.",
      smtp_status_ok: "✅ بريد الإرسال مفعل وجاهز",
      smtp_status_unset: "⚠️ بريد الإرسال غير مضبوط بعد",
      smtp_sender_lbl: "إيميل الإرسال الخاص بالنظام (Gmail)",
      smtp_pw_lbl: "كود تطبيقات جوجل (App Password - 16 حرف)",
      smtp_pw_ph_saved: "محفوظ بالفعل (اتركه فارغاً للإبقاء عليه أو اكتب كوداً جديداً)",
      smtp_pw_ph_new: "مثال: abcd efgh ijkl mnop",
      smtp_save_btn: "💾 حفظ إعدادات البريد (PIN)",
      smtp_test_ph: "اكتب إيماً للتجربة (مثل darsh.lasheen1992@gmail.com)",
      smtp_test_btn: "📨 إرسال رسالة اختبار",
      sending: "جاري الإرسال...",
      saving: "جاري الحفظ...",
      test_ok: "✅ تم إرسال رسالة الاختبار بنجاح — افحص صندوق البريد الوارد",
      save_ok: "✅ تم حفظ إعدادات بريد النظام بنجاح"
    },
    en: {
      login_forgot_btn: "📧 Forgot Password? (Email Recovery)",
      modal_title: "📧 Recover Password via Registered Email",
      modal_sub: "Works for all accounts (Technician / Visitor / Admin) with a saved recovery email. Manual reset via Admin also remains available.",
      inp_ident_lbl: "Username or Registered Email *",
      inp_ident_ph: "e.g. Darsh11 or darsh.lasheen1992@gmail.com",
      btn_send_code: "📨 Send 6-Digit Code to Email",
      step2_sent_to: "A 6-digit verification code was sent to:",
      inp_code_lbl: "Verification Code (6 digits) *",
      inp_code_ph: "Enter 6-digit code",
      inp_new_pw_lbl: "New Password (min 8 chars) *",
      inp_new_pw_ph: "Enter new password",
      show_pw: "Show Password",
      btn_confirm_pw: "✅ Confirm & Save New Password",
      btn_back_step1: "Change Account / Resend Code",
      btn_close: "Close",
      admin_fallback_note: "💡 Note: Without a registered email or internet access, your Admin can reset your password manually anytime.",
      smtp_card_title: "📧 System Email Setup for Password Recovery (Gmail SMTP)",
      smtp_card_sub: "Set a system Gmail and 16-char Google App Password once so accounts can receive OTP recovery codes (Admin manual reset stays active).",
      smtp_status_ok: "✅ System SMTP Ready",
      smtp_status_unset: "⚠️ System SMTP Not Configured Yet",
      smtp_sender_lbl: "System Sender Gmail Address",
      smtp_pw_lbl: "Google App Password (16 characters)",
      smtp_pw_ph_saved: "Saved (leave blank to keep current or enter new)",
      smtp_pw_ph_new: "e.g. abcd efgh ijkl mnop",
      smtp_save_btn: "💾 Save Email Settings (PIN)",
      smtp_test_ph: "Recipient email for test (e.g. darsh.lasheen1992@gmail.com)",
      smtp_test_btn: "📨 Send Test Email",
      sending: "Sending...",
      saving: "Saving...",
      test_ok: "✅ Test email sent — check inbox",
      save_ok: "✅ SMTP settings saved"
    },
    tr: {
      login_forgot_btn: "📧 Şifremi Unuttum (E-posta ile Kurtarma)",
      modal_title: "📧 Kayıtlı E-posta ile Şifre Kurtarma",
      modal_sub: "Kayıtlı e-postası olan tüm hesaplar (Teknisyen / Ziyaretçi / Yönetici) için çalışır. Yönetici üzerinden sıfırlama da her zaman aktiftir.",
      inp_ident_lbl: "Kullanıcı Adı veya Kayıtlı E-posta *",
      inp_ident_ph: "Örn: Darsh11 veya darsh.lasheen1992@gmail.com",
      btn_send_code: "📨 E-postaya 6 Haneli Kod Gönder",
      step2_sent_to: "6 haneli doğrulama kodu gönderildi:",
      inp_code_lbl: "Doğrulama Kodu (6 haneli) *",
      inp_code_ph: "6 haneli kodu girin",
      inp_new_pw_lbl: "Yeni Şifre (en az 8 karakter) *",
      inp_new_pw_ph: "Yeni şifreyi girin",
      show_pw: "Şifreyi Göster",
      btn_confirm_pw: "✅ Yeni Şifreyi Kaydet",
      btn_back_step1: "Hesabı Değiştir / Yeniden Gönder",
      btn_close: "Kapat",
      admin_fallback_note: "💡 Not: Kayıtlı e-posta veya internet yoksa Yönetici şifrenizi her zaman manuel sıfırlayabilir.",
      smtp_card_title: "📧 Şifre Kurtarma E-posta Ayarları (Gmail SMTP)",
      smtp_card_sub: "Otomatik şifre kurtarma kodları için sistem Gmail adresini ve 16 haneli Uygulama Şifresini girin (Yönetici sıfırlaması aktif kalır).",
      smtp_status_ok: "✅ E-posta Gönderimi Hazır",
      smtp_status_unset: "⚠️ Henüz Ayarlanmadı",
      smtp_sender_lbl: "Sistem Gönderici Gmail Adresi",
      smtp_pw_lbl: "Google Uygulama Şifresi (16 karakter)",
      smtp_pw_ph_saved: "Kayıtlı (korumak için boş bırakın)",
      smtp_pw_ph_new: "Örn: abcd efgh ijkl mnop",
      smtp_save_btn: "💾 E-posta Ayarlarını Kaydet (PIN)",
      smtp_test_ph: "Test alıcı e-postası",
      smtp_test_btn: "📨 Test E-postası Gönder",
      sending: "Gönderiliyor...",
      saving: "Kaydediliyor...",
      test_ok: "✅ Test e-postası gönderildi",
      save_ok: "✅ E-posta ayarları kaydedildi"
    }
  };

  function getLang() {
    var l = ((window.state && window.state.lang) || document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (l.indexOf("tr") === 0) return "tr";
    if (l.indexOf("en") === 0) return "en";
    try {
      var s = (localStorage.getItem("jade_lang") || localStorage.getItem("lang") || "").toLowerCase();
      if (s === "tr" || s === "en" || s === "ar") return s;
    } catch (e) {}
    return "ar";
  }

  function t54(k) {
    var lg = getLang();
    return (LBL_V54[lg] && LBL_V54[lg][k]) || LBL_V54.ar[k] || k;
  }

  function getToken() {
    return localStorage.getItem("jade_session_token") || (window.state && window.state.token) || "";
  }

  function authHeaders() {
    var h = { "Content-Type": "application/json" };
    var tk = getToken();
    if (tk) h["Authorization"] = "Bearer " + tk;
    return h;
  }

  /* 1. Inject Login Screen "Forgot Password? (Email Recovery)" button WITHOUT touching #btn-admin-recovery */
  function injectLoginForgotButton() {
    var adminRecBtn = document.getElementById("btn-admin-recovery");
    var formLogin = document.getElementById("form-login");
    if (!adminRecBtn && !formLogin) return;

    var existing = document.getElementById("btn-v54-email-forgot");
    if (existing) {
      existing.textContent = t54("login_forgot_btn");
      return;
    }

    var wrap = document.createElement("div");
    wrap.style.cssText = "text-align:center;margin-top:10px;";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "btn-v54-email-forgot";
    btn.className = "btn btn-outline btn-block";
    btn.style.cssText = "font-size:12.8px;padding:8px 12px;border-color:#0A4D9C;color:#0A4D9C;font-weight:800;";
    btn.textContent = t54("login_forgot_btn");
    btn.onclick = openUniversalEmailRecoveryModal;
    wrap.appendChild(btn);

    if (adminRecBtn && adminRecBtn.parentNode) {
      adminRecBtn.parentNode.parentNode.insertBefore(wrap, adminRecBtn.parentNode);
    } else if (formLogin && formLogin.parentNode) {
      formLogin.parentNode.appendChild(wrap);
    }
  }

  /* 2. Universal Email Recovery Modal (Step 1: Identifier -> Step 2: 6-digit OTP + New Password) */
  function openUniversalEmailRecoveryModal() {
    var old = document.getElementById("jade-v54-email-rec-modal");
    if (old) old.remove();

    var lg = getLang();
    var ov = document.createElement("div");
    ov.id = "jade-v54-email-rec-modal";
    ov.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,0.65);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;overflow-y:auto;";

    var card = document.createElement("div");
    card.dir = lg === "ar" ? "rtl" : "ltr";
    card.style.cssText = "background:#FFFFFF;border-radius:16px;max-width:420px;width:100%;padding:18px;box-shadow:0 22px 45px rgba(0,0,0,0.3);border:1.5px solid #CBD5E1;box-sizing:border-box;";

    var loginUserInp = document.getElementById("inp-username");
    var prefillIdent = loginUserInp && loginUserInp.value ? loginUserInp.value.trim() : "";

    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:13px;">' +
      '  <h3 style="margin:0;font-size:15.5px;color:#0A4D9C;font-weight:800;">' + t54("modal_title") + '</h3>' +
      '  <button type="button" id="jv54-rec-x" style="background:none;border:none;font-size:20px;cursor:pointer;color:#64748B;padding:2px 6px;">&times;</button>' +
      '</div>' +
      '<div id="jv54-rec-alert" style="display:none;padding:9px 11px;border-radius:10px;font-size:12.3px;font-weight:700;margin-bottom:10px;line-height:1.5;"></div>' +

      /* STEP 1 */
      '<div id="jv54-step-1">' +
      '  <div class="form-group" style="margin-bottom:10px;">' +
      '    <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;color:#1E293B;">' + t54("inp_ident_lbl") + '</label>' +
      '    <input id="jv54-inp-ident" class="inp" type="text" dir="ltr" style="width:100%;box-sizing:border-box;" placeholder="' + t54("inp_ident_ph") + '">' +
      '  </div>' +
      '  <button type="button" id="jv54-btn-send" class="btn btn-blue btn-block" style="width:100%;padding:10px;font-weight:800;">' + t54("btn_send_code") + '</button>' +
      '</div>' +

      /* STEP 2 */
      '<div id="jv54-step-2" style="display:none;">' +
      '  <div style="background:#EFF6FF;border:1px solid #93C5FD;border-radius:10px;padding:8px 10px;font-size:12.2px;color:#1E3A8A;margin-bottom:10px;">' +
      '    ' + t54("step2_sent_to") + ' <strong id="jv54-masked-mail" dir="ltr"></strong>' +
      '  </div>' +
      '  <div class="form-group" style="margin-bottom:9px;">' +
      '    <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;color:#1E293B;">' + t54("inp_code_lbl") + '</label>' +
      '    <input id="jv54-inp-code" class="inp" type="text" inputmode="numeric" maxlength="6" dir="ltr" style="width:100%;box-sizing:border-box;text-align:center;font-size:18px;letter-spacing:4px;font-weight:800;" placeholder="000000">' +
      '  </div>' +
      '  <div class="form-group" style="margin-bottom:8px;">' +
      '    <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:4px;color:#1E293B;">' + t54("inp_new_pw_lbl") + '</label>' +
      '    <input id="jv54-inp-newpw" class="inp" type="password" minlength="8" dir="ltr" style="width:100%;box-sizing:border-box;" placeholder="' + t54("inp_new_pw_ph") + '">' +
      '  </div>' +
      '  <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:10px;color:#334155;">' +
      '    <input type="checkbox" id="jv54-chk-showpw"> <span>' + t54("show_pw") + '</span>' +
      '  </label>' +
      '  <button type="button" id="jv54-btn-confirm" class="btn btn-green btn-block" style="width:100%;padding:10px;font-weight:800;margin-bottom:7px;">' + t54("btn_confirm_pw") + '</button>' +
      '  <button type="button" id="jv54-btn-back1" class="btn btn-outline btn-block" style="width:100%;padding:7px;font-size:12px;">' + t54("btn_back_step1") + '</button>' +
      '</div>' +

      '<div style="margin-top:12px;padding-top:10px;border-top:1px solid #E2E8F0;font-size:11.5px;color:#64748B;line-height:1.45;">' +
      t54("admin_fallback_note") +
      '</div>';

    ov.appendChild(card);
    document.body.appendChild(ov);

    var identInp = card.querySelector("#jv54-inp-ident");
    if (identInp && prefillIdent) identInp.value = prefillIdent;

    function showAlert(msg, isErr) {
      var al = card.querySelector("#jv54-rec-alert");
      al.style.display = "block";
      al.style.background = isErr ? "#FEF2F2" : "#ECFDF5";
      al.style.border = "1px solid " + (isErr ? "#FCA5A5" : "#6EE7B7");
      al.style.color = isErr ? "#B91C1C" : "#065F46";
      al.textContent = msg;
    }

    card.querySelector("#jv54-rec-x").onclick = function () { ov.remove(); };
    card.querySelector("#jv54-chk-showpw").onchange = function (e) {
      card.querySelector("#jv54-inp-newpw").type = e.target.checked ? "text" : "password";
    };

    var activeIdentifier = "";

    card.querySelector("#jv54-btn-send").onclick = async function () {
      var val = (identInp.value || "").trim();
      if (!val) {
        showAlert(t54("inp_ident_lbl"), true);
        return;
      }
      var btn = card.querySelector("#jv54-btn-send");
      btn.disabled = true;
      var origTxt = btn.textContent;
      btn.textContent = t54("sending");
      try {
        var r = await fetch("/api/auth/email-recovery/request-v54", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identifier: val })
        });
        var d = await r.json().catch(function () { return {}; });
        if (!r.ok || !d.ok) {
          showAlert(d.message_ar || d.error || ("Error " + r.status), true);
          return;
        }
        activeIdentifier = d.username || val;
        card.querySelector("#jv54-rec-alert").style.display = "none";
        card.querySelector("#jv54-masked-mail").textContent = d.masked_email || "";
        card.querySelector("#jv54-step-1").style.display = "none";
        card.querySelector("#jv54-step-2").style.display = "block";
        card.querySelector("#jv54-inp-code").focus();
      } catch (e) {
        showAlert(String(e), true);
      } finally {
        btn.disabled = false;
        btn.textContent = origTxt;
      }
    };

    card.querySelector("#jv54-btn-back1").onclick = function () {
      card.querySelector("#jv54-step-2").style.display = "none";
      card.querySelector("#jv54-step-1").style.display = "block";
      card.querySelector("#jv54-rec-alert").style.display = "none";
    };

    card.querySelector("#jv54-btn-confirm").onclick = async function () {
      var codeVal = (card.querySelector("#jv54-inp-code").value || "").trim();
      var newPw = card.querySelector("#jv54-inp-newpw").value || "";
      var btn = card.querySelector("#jv54-btn-confirm");
      btn.disabled = true;
      try {
        var r = await fetch("/api/auth/email-recovery/confirm-v54", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: activeIdentifier || (identInp.value || "").trim(),
            code: codeVal,
            new_password: newPw
          })
        });
        var d = await r.json().catch(function () { return {}; });
        if (!r.ok || !d.ok) {
          showAlert(d.message_ar || d.error || ("Error " + r.status), true);
          return;
        }
        showAlert(d.message_ar || "OK", false);
        if (loginUserInp && d.username) loginUserInp.value = d.username;
        var loginPwInp = document.getElementById("inp-password");
        if (loginPwInp) loginPwInp.value = newPw;
        if (typeof window.showToast === "function") {
          window.showToast(d.message_ar || "Password updated", "success");
        }
        setTimeout(function () { ov.remove(); }, 1400);
      } catch (e) {
        showAlert(String(e), true);
      } finally {
        btn.disabled = false;
      }
    };
  }

  /* 3. Inject Gmail SMTP Setup + Test Email Card inside System Maintenance & Backup tab */
  var smtpLoadedOnce = false;
  var lastSmtpLang = "";

  async function refreshSmtpCardState() {
    var badge = document.getElementById("jv54-smtp-badge");
    var emailInp = document.getElementById("jv54-smtp-email");
    var pwInp = document.getElementById("jv54-smtp-pw");
    if (!badge || !emailInp || !pwInp) return;
    try {
      var r = await fetch("/api/admin/system/smtp-config-v54", { headers: authHeaders() });
      if (!r.ok) return;
      var d = await r.json();
      var s = (d && d.smtp) || {};
      if (s.sender_email && !emailInp.value) emailInp.value = s.sender_email;
      pwInp.placeholder = s.has_app_password ? t54("smtp_pw_ph_saved") : t54("smtp_pw_ph_new");
      badge.textContent = s.configured ? (t54("smtp_status_ok") + " (" + s.sender_email + ")") : t54("smtp_status_unset");
      badge.style.color = s.configured ? "#15803D" : "#B45309";
      badge.style.background = s.configured ? "#DCFCE7" : "#FEF3C7";
    } catch (_e) {}
  }

  function mountAdminSmtpCard() {
    var maintRoot = document.getElementById("jade-admin-sys-maint-card");
    if (!maintRoot || maintRoot.getAttribute("data-jade-v53") !== "1") return;

    var existing = document.getElementById("jade-v54-smtp-card");
    if (existing && lastSmtpLang === getLang()) {
      if (maintRoot.offsetParent !== null && !smtpLoadedOnce) {
        smtpLoadedOnce = true;
        refreshSmtpCardState();
      }
      return;
    }
    if (existing) existing.remove();
    lastSmtpLang = getLang();

    var box = document.createElement("div");
    box.id = "jade-v54-smtp-card";
    box.className = "jv53-card";
    box.setAttribute("data-jade-v53-keep", "1");
    box.style.cssText = "background:rgba(255,255,255,0.95);border:1.5px solid #0A4D9C;border-radius:14px;padding:13px;margin-bottom:12px;box-sizing:border-box;max-width:100%;";

    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
      '  <div style="font-size:14.6px;font-weight:800;color:#0A4D9C;">' + t54("smtp_card_title") + '</div>' +
      '  <span id="jv54-smtp-badge" style="font-size:11.2px;font-weight:800;padding:3px 8px;border-radius:999px;background:#FEF3C7;color:#B45309;">...</span>' +
      '</div>' +
      '<p style="font-size:11.9px;color:#475569;margin:0 0 10px 0;line-height:1.45;">' + t54("smtp_card_sub") + '</p>' +
      '<div id="jv54-smtp-msg" style="display:none;padding:8px 10px;border-radius:9px;font-size:12px;font-weight:700;margin-bottom:9px;"></div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-bottom:9px;">' +
      '  <div>' +
      '    <label style="display:block;font-size:11.8px;font-weight:700;margin-bottom:3px;color:#1E293B;">' + t54("smtp_sender_lbl") + '</label>' +
      '    <input id="jv54-smtp-email" class="inp" type="email" dir="ltr" style="width:100%;box-sizing:border-box;" placeholder="jadepanels.cairo@gmail.com">' +
      '  </div>' +
      '  <div>' +
      '    <label style="display:block;font-size:11.8px;font-weight:700;margin-bottom:3px;color:#1E293B;">' + t54("smtp_pw_lbl") + '</label>' +
      '    <input id="jv54-smtp-pw" class="inp" type="password" dir="ltr" style="width:100%;box-sizing:border-box;" placeholder="' + t54("smtp_pw_ph_new") + '">' +
      '  </div>' +
      '</div>' +
      '<button type="button" id="jv54-btn-save-smtp" class="btn btn-blue btn-block" style="width:100%;margin-bottom:10px;padding:9px;font-size:12.6px;font-weight:800;">' + t54("smtp_save_btn") + '</button>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:9px;border-top:1px dashed #CBD5E1;">' +
      '  <input id="jv54-smtp-test-to" class="inp" type="email" dir="ltr" value="darsh.lasheen1992@gmail.com" style="flex:1 1 190px;box-sizing:border-box;font-size:12.2px;" placeholder="' + t54("smtp_test_ph") + '">' +
      '  <button type="button" id="jv54-btn-test-smtp" class="btn btn-outline" style="border-color:#15803D;color:#15803D;font-weight:800;font-size:12.2px;padding:8px 12px;">' + t54("smtp_test_btn") + '</button>' +
      '</div>';

    /* Insert at top of maintenance container right after status banner/refresh button */
    var firstCard = maintRoot.querySelector(".jv53-card");
    if (firstCard) {
      maintRoot.insertBefore(box, firstCard);
    } else {
      maintRoot.insertBefore(box, maintRoot.firstChild);
    }

    function showSmtpMsg(txt, isErr) {
      var m = box.querySelector("#jv54-smtp-msg");
      m.style.display = "block";
      m.style.background = isErr ? "#FEF2F2" : "#ECFDF5";
      m.style.border = "1px solid " + (isErr ? "#FCA5A5" : "#6EE7B7");
      m.style.color = isErr ? "#B91C1C" : "#065F46";
      m.textContent = txt;
    }

    box.querySelector("#jv54-btn-save-smtp").onclick = async function () {
      var senderVal = (box.querySelector("#jv54-smtp-email").value || "").trim();
      var pwVal = (box.querySelector("#jv54-smtp-pw").value || "").trim();
      var pin = "";
      if (typeof window.askAdminPinModal === "function") {
        pin = (await window.askAdminPinModal()) || "";
      }
      if (!pin) return;
      var btn = box.querySelector("#jv54-btn-save-smtp");
      btn.disabled = true;
      try {
        var r = await fetch("/api/admin/system/smtp-config-v54", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            sender_email: senderVal,
            app_password: pwVal,
            admin_pin: pin
          })
        });
        var d = await r.json().catch(function () { return {}; });
        if (!r.ok) {
          showSmtpMsg("Error: " + (d.error || r.status), true);
          return;
        }
        box.querySelector("#jv54-smtp-pw").value = "";
        showSmtpMsg(t54("save_ok"), false);
        refreshSmtpCardState();
      } finally {
        btn.disabled = false;
      }
    };

    box.querySelector("#jv54-btn-test-smtp").onclick = async function () {
      var toVal = (box.querySelector("#jv54-smtp-test-to").value || "").trim();
      var btn = box.querySelector("#jv54-btn-test-smtp");
      btn.disabled = true;
      var orig = btn.textContent;
      btn.textContent = t54("sending");
      try {
        var r = await fetch("/api/admin/system/smtp-test-v54", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ to_email: toVal })
        });
        var d = await r.json().catch(function () { return {}; });
        if (!r.ok || !d.ok) {
          showSmtpMsg("Error: " + (d.error || r.status), true);
          return;
        }
        showSmtpMsg(t54("test_ok") + " (" + toVal + ")", false);
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    };

    smtpLoadedOnce = true;
    refreshSmtpCardState();
  }

  function syncAllV54() {
    injectLoginForgotButton();
    mountAdminSmtpCard();
  }

  document.addEventListener("click", function () {
    setTimeout(syncAllV54, 120);
  }, true);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(syncAllV54, 180);
      setTimeout(syncAllV54, 900);
    });
  } else {
    setTimeout(syncAllV54, 120);
    setTimeout(syncAllV54, 850);
  }
})();
/* === JADE_EMAIL_RECOVERY_PRO_V54_END === */

/* === JADE_PANEL_LOOKUPS_V57_START === */
(function () {
  "use strict";
  if (window.__JADE_PANEL_LOOKUPS_V57__) return;
  window.__JADE_PANEL_LOOKUPS_V57__ = true;

  var STORAGE_KEY = "jade_saved_panel_lookups_v57";
  var STANDARD_TYPES = [
    "لوحة عمومي المحول",
    "لوحة توزيع في غرفة المحول",
    "لوحة توزيع خارج غرفة المحول",
    "لوحة فرعية"
  ];

  var CUSTOM_LABELS = {
    type: "+ اسم آخر (كتابة يدوية)",
    hall: "+ موقع آخر (كتابة يدوية)",
    dept: "+ قسم آخر (كتابة يدوية)"
  };

  var CUSTOM_PLACEHOLDERS = {
    type: "اكتب نوع اللوحة يدوياً...",
    hall: "اكتب اسم الموقع يدوياً...",
    dept: "اكتب اسم القسم يدوياً..."
  };

  var TYPE_TRANSLATIONS = {
    "لوحة عمومي المحول": { ar: "لوحة عمومي المحول", en: "Transformer Main Panel", tr: "Trafo Ana Panosu" },
    "لوحة توزيع في غرفة المحول": { ar: "لوحة توزيع في غرفة المحول", en: "TR Room Distribution Panel", tr: "Trafo Odası Dağıtım Panosu" },
    "لوحة توزيع خارج غرفة المحول": { ar: "لوحة توزيع خارج غرفة المحول", en: "External Distribution Panel", tr: "Trafo Dışı Dağıtım Panosu" },
    "لوحة فرعية": { ar: "لوحة فرعية", en: "Sub Panel", tr: "Alt Pano" }
  };

  function loadLocalCache() {
    var def = { custom_panel_types: [], halls: [], departments: [] };
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (Array.isArray(parsed.custom_panel_types)) def.custom_panel_types = parsed.custom_panel_types;
          if (Array.isArray(parsed.halls)) def.halls = parsed.halls;
          if (Array.isArray(parsed.departments)) def.departments = parsed.departments;
        }
      }
    } catch (_e) {}
    return def;
  }

  function saveLocalCache(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        custom_panel_types: Array.isArray(data.custom_panel_types) ? data.custom_panel_types : [],
        halls: Array.isArray(data.halls) ? data.halls : [],
        departments: Array.isArray(data.departments) ? data.departments : []
      }));
    } catch (_e) {}
  }

  function addUniqueLocal(data) {
    var cur = loadLocalCache();
    var pt = String((data && data.panel_type) || "").trim();
    if (pt && pt !== "__custom__" && STANDARD_TYPES.indexOf(pt) === -1 && cur.custom_panel_types.indexOf(pt) === -1) {
      cur.custom_panel_types.push(pt);
    }
    var hl = String((data && data.hall) || "").trim();
    if (hl && hl !== "__custom__" && cur.halls.indexOf(hl) === -1) {
      cur.halls.push(hl);
    }
    var dp = String((data && data.department) || "").trim();
    if (dp && dp !== "__custom__" && cur.departments.indexOf(dp) === -1) {
      cur.departments.push(dp);
    }
    saveLocalCache(cur);
    return cur;
  }

  async function syncFromServer() {
    try {
      var tk = localStorage.getItem("jade_session_token") || (window.state && window.state.token) || "";
      var h = tk ? { "Authorization": "Bearer " + tk } : {};
      var r = await fetch("/api/lookups/panel-fields-v57", { headers: h });
      if (!r.ok) return;
      var d = await r.json();
      if (d && d.ok) {
        var loc = loadLocalCache();
        var merged = {
          custom_panel_types: mergeLists(d.custom_panel_types || [], loc.custom_panel_types),
          halls: mergeLists(d.halls || [], loc.halls),
          departments: mergeLists(d.departments || [], loc.departments)
        };
        saveLocalCache(merged);
        rebuildWizardDropdowns(true);
      }
    } catch (_e) {}
  }

  function mergeLists(a, b) {
    var out = [];
    [a, b].forEach(function (arr) {
      (arr || []).forEach(function (x) {
        var s = String(x || "").trim();
        if (s && s !== "__custom__" && out.indexOf(s) === -1) out.push(s);
      });
    });
    return out;
  }

  /* Ensure #jw-type has a companion #jw-type-custom manual input right beneath it */
  function ensureTypeCustomInput() {
    var typeSel = document.getElementById("jw-type");
    if (!typeSel) return null;
    var inp = document.getElementById("jw-type-custom");
    if (!inp) {
      inp = document.createElement("input");
      inp.id = "jw-type-custom";
      inp.type = "text";
      inp.className = "jw-inp hidden";
      inp.style.marginTop = "7px";
      inp.placeholder = CUSTOM_PLACEHOLDERS.type;
      if (typeSel.nextSibling) {
        typeSel.parentNode.insertBefore(inp, typeSel.nextSibling);
      } else {
        typeSel.parentNode.appendChild(inp);
      }
    }
    if (!typeSel.__v57Bound) {
      typeSel.__v57Bound = true;
      typeSel.addEventListener("change", function () {
        var isCust = typeSel.value === "__custom__";
        inp.classList.toggle("hidden", !isCust);
        if (isCust) inp.focus();
      });
    }
    return inp;
  }

  /* Locate Department select + custom input regardless of prefix ('dept' or 'department') */
  function findDeptControls() {
    var sel = document.getElementById("jw-dept-sel") || document.getElementById("jw-department-sel");
    var inp = document.getElementById("jw-dept-custom") || document.getElementById("jw-department-custom");
    return { sel: sel, inp: inp };
  }

  function fillSelectOptions(sel, items, customLabel, preserveCurrent, customInp) {
    if (!sel) return;
    var prevVal = sel.value;
    var prevCustomText = customInp ? customInp.value : "";

    sel.innerHTML = "";
    items.forEach(function (item) {
      var opt = document.createElement("option");
      opt.value = item;
      opt.textContent = item;
      sel.appendChild(opt);
    });
    var custOpt = document.createElement("option");
    custOpt.value = "__custom__";
    custOpt.textContent = customLabel;
    sel.appendChild(custOpt);

    if (preserveCurrent && prevVal) {
      if (prevVal === "__custom__") {
        sel.value = "__custom__";
        if (customInp) {
          customInp.value = prevCustomText;
          customInp.classList.remove("hidden");
        }
      } else if (items.indexOf(prevVal) !== -1) {
        sel.value = prevVal;
        if (customInp) customInp.classList.add("hidden");
      } else {
        sel.selectedIndex = 0;
        if (customInp) customInp.classList.toggle("hidden", sel.value !== "__custom__");
      }
    } else {
      sel.selectedIndex = 0;
      if (customInp) {
        customInp.classList.toggle("hidden", sel.value !== "__custom__");
      }
    }
  }

  function rebuildWizardDropdowns(preserveCurrent) {
    var cache = loadLocalCache();

    /* 1. Panel Type (#jw-type + #jw-type-custom) */
    var typeSel = document.getElementById("jw-type");
    var typeInp = ensureTypeCustomInput();
    if (typeSel) {
      var allTypes = STANDARD_TYPES.concat(
        (cache.custom_panel_types || []).filter(function (x) { return STANDARD_TYPES.indexOf(x) === -1; })
      );
      fillSelectOptions(typeSel, allTypes, CUSTOM_LABELS.type, preserveCurrent, typeInp);
    }

    /* 2. Location (#jw-hall-sel + #jw-hall-custom) — ONLY saved locations + manual option */
    var hallSel = document.getElementById("jw-hall-sel");
    var hallInp = document.getElementById("jw-hall-custom");
    if (hallInp) hallInp.placeholder = CUSTOM_PLACEHOLDERS.hall;
    if (hallSel) {
      fillSelectOptions(hallSel, cache.halls || [], CUSTOM_LABELS.hall, preserveCurrent, hallInp);
    }

    /* 3. Department (#jw-dept-sel + #jw-dept-custom) — ONLY saved departments + manual option */
    var dc = findDeptControls();
    if (dc.inp) dc.inp.placeholder = CUSTOM_PLACEHOLDERS.dept;
    if (dc.sel) {
      fillSelectOptions(dc.sel, cache.departments || [], CUSTOM_LABELS.dept, preserveCurrent, dc.inp);
    }
  }

  /* Public helpers used by patched jade_wizard.js */
  window.jwGetPanelTypeV57 = function () {
    var sel = document.getElementById("jw-type");
    var inp = document.getElementById("jw-type-custom");
    if (!sel) return STANDARD_TYPES[0];
    if (sel.value === "__custom__") {
      return inp ? inp.value.trim() : "";
    }
    return (sel.value || "").trim() || STANDARD_TYPES[0];
  };

  window.jwSetPanelTypeV57 = function (val) {
    rebuildWizardDropdowns(true);
    var sel = document.getElementById("jw-type");
    var inp = ensureTypeCustomInput();
    if (!sel) return;
    var clean = String(val || "").trim();
    if (!clean) {
      sel.selectedIndex = 0;
      if (inp) {
        inp.value = "";
        inp.classList.toggle("hidden", sel.value !== "__custom__");
      }
      return;
    }
    var exists = Array.prototype.some.call(sel.options, function (o) { return o.value === clean; });
    if (exists) {
      sel.value = clean;
      if (inp) {
        inp.value = "";
        inp.classList.add("hidden");
      }
    } else {
      sel.value = "__custom__";
      if (inp) {
        inp.value = clean;
        inp.classList.remove("hidden");
      }
    }
  };

  /* Clean ptype_* translation wrapper so new/custom panel types never show 'ptype_...' prefix */
  function wrapTranslationFn() {
    if (typeof window.t === "function" && !window.t.__v57Wrapped) {
      var origT = window.t;
      var wrapped = function (key) {
        var res = origT.apply(this, arguments);
        if (typeof key === "string" && key.indexOf("ptype_") === 0) {
          var rawType = key.slice(6);
          if (TYPE_TRANSLATIONS[rawType]) {
            var lg = ((window.state && window.state.lang) || "ar").toLowerCase();
            return TYPE_TRANSLATIONS[rawType][lg] || rawType;
          }
          if (!res || res === key || String(res).indexOf("ptype_") === 0) {
            return rawType;
          }
        }
        return res;
      };
      wrapped.__v57Wrapped = true;
      window.t = wrapped;
    }
  }

  /* Intercept fetch on POST/PUT/PATCH /api/panels* to substitute custom panel_type & save new options immediately */
  var origFetch = window.fetch;
  if (typeof origFetch === "function" && !origFetch.__v57PanelHook) {
    var hookedFetch = async function (input, init) {
      var url = typeof input === "string" ? input : ((input && input.url) || "");
      var method = ((init && init.method) || "GET").toUpperCase();
      var savedCandidate = null;

      if ((method === "POST" || method === "PUT" || method === "PATCH") && url.indexOf("/api/panels") !== -1 && init && typeof init.body === "string") {
        try {
          var bodyObj = JSON.parse(init.body);
          if (bodyObj && typeof bodyObj === "object") {
            if (bodyObj.panel_type === "__custom__") {
              bodyObj.panel_type = window.jwGetPanelTypeV57();
              init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
            }
            if (bodyObj.panel_type || bodyObj.hall || bodyObj.department) {
              savedCandidate = {
                panel_type: bodyObj.panel_type,
                hall: bodyObj.hall,
                department: bodyObj.department
              };
            }
          }
        } catch (_e) {}
      }

      var resp = await origFetch.call(this, input, init);
      if (savedCandidate && resp && (resp.status === 200 || resp.status === 201)) {
        addUniqueLocal(savedCandidate);
        rebuildWizardDropdowns(true);
      }
      return resp;
    };
    hookedFetch.__v57PanelHook = true;
    window.fetch = hookedFetch;
  }

  /* Watch #modal-add-panel opening so dropdowns are always crisp & manual inputs auto-show when list is empty */
  function setupModalWatcher() {
    var modal = document.getElementById("modal-add-panel");
    if (!modal || modal.__v57Observed) return;
    modal.__v57Observed = true;
    var wasHidden = modal.classList.contains("hidden");
    var obs = new MutationObserver(function () {
      var nowHidden = modal.classList.contains("hidden");
      if (wasHidden && !nowHidden) {
        setTimeout(function () {
          var codeInp = document.getElementById("jw-code");
          var isEditing = Boolean(codeInp && (codeInp.disabled || codeInp.readOnly) && codeInp.value);
          rebuildWizardDropdowns(isEditing);
          /* Ensure custom inputs match current select value (critical when __custom__ is index 0!) */
          ["hall", "dept", "department"].forEach(function (pfx) {
            var s = document.getElementById("jw-" + pfx + "-sel");
            var i = document.getElementById("jw-" + pfx + "-custom");
            if (s && i) i.classList.toggle("hidden", s.value !== "__custom__");
          });
          var ts = document.getElementById("jw-type");
          var ti = document.getElementById("jw-type-custom");
          if (ts && ti) ti.classList.toggle("hidden", ts.value !== "__custom__");
        }, 25);
      }
      wasHidden = nowHidden;
    });
    obs.observe(modal, { attributes: true, attributeFilter: ["class"] });
  }

  function bootV57() {
    wrapTranslationFn();
    rebuildWizardDropdowns(true);
    setupModalWatcher();
    syncFromServer();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootV57);
  } else {
    bootV57();
  }
  setTimeout(bootV57, 450);
})();
/* === JADE_PANEL_LOOKUPS_V57_END === */
