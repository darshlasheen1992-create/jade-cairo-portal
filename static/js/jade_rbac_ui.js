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

/* JADE TEXTILE EGYPT PANELS - Screen-by-Screen RBAC Guard + Organized Admin Settings Hub v6 */
(function () {
  "use strict";

  const PERM_CATALOG_V81 = [
    {
      key: "manage_tr_paths",
      num: 1,
      title: "إضافة أو تعديل أو حذف مسارات المحولات",
      desc: "يشمل تحرير مخطط مسار المحول (SLD)، إضافة ونقل وحذف المربعات وربط التفريعات وصورها"
    },
    {
      key: "create_panel",
      num: 2,
      title: "إنشاء لوحة جديدة",
      desc: "يشمل معالج إضافة لوحة جديدة، تحديد مسار تغذيتها، تصوير اللوحة، وتوليد كود QR"
    },
    {
      key: "edit_all_panels",
      num: 3,
      title: "تعديل في جميع اللوح",
      desc: "يشمل تعديل البيانات الفنية، القواطع، مسارات التغذية والأرضي، وتحديث صور اللوحات"
    },
    {
      key: "delete_panel",
      num: 4,
      title: "حذف أي لوحة",
      desc: "يشمل أرشفة أو حذف أي لوحة كهربائية نهائياً داخل نطاق الوصول المسموح للحساب"
    },
    {
      key: "create_inspection",
      num: 5,
      title: "تسجيل الفحص الدوري",
      desc: "يشمل تسجيل الفحص الشهري، قراءات الحرارة والأمبير والفولت والأرضي، التصوير بالكاميرا، والصيانة"
    },
    {
      key: "edit_inspection",
      num: 6,
      title: "تعديل الفحص الدوري",
      desc: "يشمل تعديل قراءات وصور الفحص الدوري الذي قام نفس الحساب بتسجيله مسبقاً"
    },
    {
      key: "report_fault",
      num: 7,
      title: "الإبلاغ عن الأعطال",
      desc: "يشمل فتح بلاغ عطل، تحديد درجة الأهمية والحالة، إرفاق صور العطل، وتعديل بلاغات الحساب"
    },
    {
      key: "add_note",
      num: 8,
      title: "إضافة ملاحظات فنية",
      desc: "يشمل إضافة الملاحظات والتوصيات الفنية للوحة وإرفاق الصور التوضيحية وتعديل ملاحظات الحساب"
    }
  ];

  const PERM_LABELS_AR = {
    manage_tr_paths: "1. إضافة أو تعديل أو حذف مسارات المحولات",
    create_panel: "2. إنشاء لوحة جديدة",
    edit_all_panels: "3. تعديل في جميع اللوح",
    delete_panel: "4. حذف أي لوحة",
    create_inspection: "5. تسجيل الفحص الدوري",
    edit_inspection: "6. تعديل الفحص الدوري",
    report_fault: "7. الإبلاغ عن الأعطال",
    add_note: "8. إضافة ملاحظات فنية",
    add_panel: "إنشاء وتعديل اللوحات",
    photograph_panel: "تصوير اللوحات",
    inspect_panel: "تسجيل وتعديل الفحص الدوري",
    submit_readings: "إرسال قراءات القياس",
    perform_maintenance: "تسجيل الصيانة الوقائية"
  };

  const ALL_PERMS = PERM_CATALOG_V81.map((x) => x.key);

  window.JADE_PERM_CATALOG_V81 = PERM_CATALOG_V81;
  window.jadeSyncPermCardsUiV81 = function () {
    const chks = Array.from(document.querySelectorAll("#ue-perms-checks .ue-perm-chk"));
    let activeCnt = 0;
    chks.forEach((chk) => {
      if (chk.checked) activeCnt++;
      const card = chk.closest(".jade-pro-perm-card-v81");
      if (card) {
        card.style.borderColor = chk.checked ? "#3B82F6" : "#E2E8F0";
        card.style.background = chk.checked ? "#EFF6FF" : "#FFFFFF";
        const badge = card.querySelector(".jade-pro-perm-num-v81");
        if (badge) {
          badge.style.background = chk.checked ? "#005CE6" : "#E2E8F0";
          badge.style.color = chk.checked ? "#FFFFFF" : "#334155";
        }
      }
    });
    const cntBadge = document.getElementById("ue-perms-active-count-v81");
    if (cntBadge) {
      cntBadge.textContent = activeCnt + " / " + PERM_CATALOG_V81.length + " مفعلة";
      cntBadge.style.background = activeCnt > 0 ? "#DBEAFE" : "#F1F5F9";
      cntBadge.style.color = activeCnt > 0 ? "#1D4ED8" : "#64748B";
    }
  };

  window.jadeRenderProPermsV81 = function (selectedIter) {
    const checksHost = document.getElementById("ue-perms-checks");
    if (!checksHost) return;
    const rawSet = new Set(Array.isArray(selectedIter) ? selectedIter : Array.from(selectedIter || []));
    if (rawSet.has("add_panel")) { rawSet.add("create_panel"); rawSet.add("edit_all_panels"); }
    if (rawSet.has("inspect_panel")) { rawSet.add("create_inspection"); rawSet.add("edit_inspection"); }
    if (rawSet.has("submit_readings") || rawSet.has("perform_maintenance")) { rawSet.add("create_inspection"); }

    checksHost.className = "jade-pro-perms-stack-v81";
    checksHost.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-top:8px;direction:rtl;";

    const lblHeader = document.getElementById("lbl-ue-perms");
    if (lblHeader) {
      lblHeader.innerHTML = '<span style="font-size:13.5px;font-weight:900;color:#0F294A;">صلاحيات الفني التشغيلية (8 صلاحيات)</span> <span id="ue-perms-active-count-v81" style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;margin-right:4px;">0 / 8</span>';
    }

    checksHost.innerHTML = PERM_CATALOG_V81.map((item) => {
      const isChecked = rawSet.has(item.key);
      return '<label class="jade-pro-perm-card-v81" style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;width:100%;padding:10px 12px;border-radius:12px;border:1.5px solid ' + (isChecked ? "#3B82F6" : "#E2E8F0") + ';background:' + (isChecked ? "#EFF6FF" : "#FFFFFF") + ';cursor:pointer;transition:all 0.14s ease;box-sizing:border-box;margin:0;">' +
        '<div style="display:flex;align-items:flex-start;gap:10px;flex:1;min-width:0;">' +
          '<span class="jade-pro-perm-num-v81" style="width:24px;height:24px;border-radius:7px;background:' + (isChecked ? "#005CE6" : "#E2E8F0") + ';color:' + (isChecked ? "#FFFFFF" : "#334155") + ';display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;flex-shrink:0;margin-top:1px;">' + item.num + '</span>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="font-size:13.2px;font-weight:800;color:#0F172A;line-height:1.35;">' + item.title + '</div>' +
            '<div style="font-size:11.2px;color:#475569;line-height:1.4;margin-top:3px;">' + item.desc + '</div>' +
          '</div>' +
        '</div>' +
        '<input type="checkbox" class="ue-perm-chk" value="' + item.key + '" ' + (isChecked ? "checked" : "") + ' onchange="window.jadeSyncPermCardsUiV81 && window.jadeSyncPermCardsUiV81()" style="width:20px;height:20px;accent-color:#005CE6;flex-shrink:0;margin-top:3px;cursor:pointer;">' +
      '</label>';
    }).join("");

    window.jadeSyncPermCardsUiV81();
  };

  // Admin Settings Hub state
  let activeAdminSection = "menu"; // "menu" | "accounts" | "security" | "operations" | "maintenance"
  let activeAccountsRoleFilter = "split"; // "split" | "technician" | "visitor" | "admin"
  let accountsSearchQuery = "";
  let cachedManagedUsers = [];

  function getAuthToken() {
    if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
      const st = window.__JADE_BRIDGE__.getState();
      if (st && st.token) return st.token;
    }
    return localStorage.getItem("jade_session_token") || "";
  }

  function getCurrentMe() {
    if (window.__JADE_ME__) return window.__JADE_ME__;
    if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
      const st = window.__JADE_BRIDGE__.getState();
      if (st && st.me) return st.me;
    }
    return null;
  }

  function syncAppStateMe(me) {
    window.__JADE_ME__ = me || null;
    if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
      const st = window.__JADE_BRIDGE__.getState();
      if (st) st.me = me || null;
    }
  }

  // --- Central Granular RBAC Engine (window.JADE_RBAC) ---
  const RBAC = {
    me: function () { return getCurrentMe(); },
    role: function () {
      const m = getCurrentMe();
      return (m && m.role) ? String(m.role).toLowerCase() : "visitor";
    },
    isAuthenticated: function () {
      return Boolean(getAuthToken() && getCurrentMe());
    },
    isAdmin: function () {
      return this.role() === "admin";
    },
    isVisitor: function () {
      return this.role() === "visitor";
    },
    permsSet: function () {
      const m = getCurrentMe();
      if (!m || m.role === "visitor") return new Set();
      if (m.role === "admin") return new Set(ALL_PERMS);
      return new Set(Array.isArray(m.permissions) ? m.permissions : []);
    },
    can: function (perm) {
      if (this.isAdmin()) return true;
      if (this.isVisitor()) return false;
      return this.permsSet().has(perm);
    },
    canPanel: function () { return this.can("edit_all_panels") || this.can("add_panel"); },
    canTree: function (trNum) {
      if (!(this.can("manage_tr_paths") || this.can("add_panel"))) return false;
      if (trNum != null && trNum !== "" && !this.allowsTr(trNum)) return false;
      return true;
    },
    canManageTrPaths: function () { return this.can("manage_tr_paths") || this.can("add_panel"); },
    canCreatePanel: function () { return this.can("create_panel") || this.can("add_panel"); },
    canEditPanels: function () { return this.can("edit_all_panels") || this.can("add_panel"); },
    canDeletePanel: function () { return this.can("delete_panel"); },
    canCreateInspection: function () { return this.can("create_inspection") || this.can("inspect_panel") || this.can("submit_readings"); },
    canEditInspection: function () { return this.can("edit_inspection") || this.can("inspect_panel"); },
    canPhoto: function () { return this.can("edit_all_panels") || this.can("create_panel") || this.can("manage_tr_paths") || this.can("photograph_panel"); },
    canInspect: function () { return this.canCreateInspection() || this.canEditInspection(); },
    canMaint: function () { return this.can("create_inspection") || this.can("perform_maintenance"); },
    canFault: function () { return this.can("report_fault"); },
    canNote: function () { return this.can("add_note"); },
    hasAnyWrite: function () {
      if (this.isAdmin()) return true;
      if (this.isVisitor()) return false;
      return this.permsSet().size > 0;
    },
    hasAnyScope: function () {
      const m = getCurrentMe();
      if (!m) return false;
      if (m.role === "admin") return true;
      const sc = m.scope || {};
      if (sc.all_factory) return true;
      const keys = ["transformers", "departments", "floors", "halls", "warehouses", "panel_ids"];
      return keys.some((k) => Array.isArray(sc[k]) && sc[k].length > 0);
    },
    allowsTr: function (trNum) {
      const m = getCurrentMe();
      if (!m) return false;
      if (m.role === "admin") return true;
      const sc = m.scope || {};
      if (sc.all_factory) return true;
      if (!this.hasAnyScope()) return false;
      const trs = Array.isArray(sc.transformers) ? sc.transformers.map(String) : [];
      if (trs.length > 0) {
        return trs.includes(String(trNum));
      }
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        const st = window.__JADE_BRIDGE__.getState();
        const panels = (st && Array.isArray(st.panels)) ? st.panels : [];
        if (panels.length > 0) {
          return panels.some((p) => String(p.transformer_number) === String(trNum));
        }
      }
      return true;
    },
    stamp: function () {
      const m = getCurrentMe();
      if (!m) return "anon";
      const ps = Array.from(this.permsSet()).sort().join(",");
      const sc = m.scope || {};
      const trs = Array.isArray(sc.transformers) ? sc.transformers.join(",") : "";
      return [m.user_id || m.username || "u", m.role, m.is_supervisor ? "SUP1" : "SUP0", ps, sc.all_factory ? "ALL" : trs, this.hasAnyScope() ? "S1" : "S0"].join("|");
    },
    refresh: function () {
      return syncMyPermissionsAndEnforceUi(true);
    }
  };

  window.JADE_RBAC = RBAC;

  function authHeaders(pin) {
    const h = { "Content-Type": "application/json" };
    const tk = getAuthToken();
    if (tk) h["Authorization"] = "Bearer " + tk;
    if (pin) h["X-Admin-Pin"] = pin;
    return h;
  }

  function escHtml(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function notify(msg, isErr) {
    if (typeof window.showToast === "function") {
      window.showToast(msg, Boolean(isErr));
    } else {
      window.alert(msg);
    }
  }

  function injectAdminHubStaticStyles() {
    if (document.getElementById("jade-admin-hub-static-css")) return;
    const st = document.createElement("style");
    st.id = "jade-admin-hub-static-css";
    st.textContent = `
      #tab-settings {
        padding-top: 12px !important;
      }
      #btn-sync-24h,
      #sync-24h-badge,
      #offline-24h-badge,
      #header-sync-badge,
      .sync-24h-pill,
      [onclick*="syncOfflineQueueNow"],
      #btn-sync-offline,
      #offline-sync-card,
      #offline-queue-banner {
        display: none !important;
      }
      .jad-hdr-lang-stack {
        display: inline-flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 3px;
        flex-shrink: 0;
      }
      .jad-hdr-lang-pills {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        background: rgba(255, 255, 255, 0.16);
        border: 1px solid rgba(255, 255, 255, 0.30);
        border-radius: 10px;
        padding: 2px;
      }
      .jad-hdr-lang-btn {
        border: none;
        background: transparent;
        color: #FFFFFF;
        font-size: 11px;
        font-weight: 800;
        padding: 3px 7px;
        border-radius: 7px;
        cursor: pointer;
        line-height: 1.1;
        transition: background 0.12s ease, color 0.12s ease;
      }
      .jad-hdr-lang-btn.active {
        background: #FFFFFF;
        color: #0A4D9C;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
      }
      .jad-hdr-account-name {
        color: rgba(255, 255, 255, 0.96);
        font-size: 11.5px;
        font-weight: 700;
        line-height: 1.2;
        white-space: nowrap;
        max-width: 175px;
        overflow: hidden;
        text-overflow: ellipsis;
        text-align: end;
      }
      .jad-logout-footer-btn {
        width: 100%;
        margin-top: 14px;
        padding: 13px 16px;
        border-radius: 14px;
        border: 1.5px solid #FECACA;
        background: #FEF2F2;
        color: #DC2626;
        font-weight: 800;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        cursor: pointer;
        box-shadow: 0 2px 6px rgba(220, 38, 38, 0.08);
      }
      .jml-subtabs-bar {
        display: flex;
        gap: 8px;
        background: #EEF4FC;
        border: 1px solid #D5E3F7;
        border-radius: 14px;
        padding: 5px;
        margin-bottom: 12px;
        direction: rtl;
      }
      .jml-subtab-btn {
        flex: 1;
        border: none;
        background: transparent;
        color: #334155;
        font-size: 13px;
        font-weight: 800;
        padding: 10px 10px;
        border-radius: 10px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: background 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
      }
      .jml-subtab-btn.active {
        background: #0A4D9C;
        color: #FFFFFF;
        box-shadow: 0 3px 10px rgba(10, 77, 156, 0.22);
      }
      .jml-subtab-cnt {
        background: rgba(15, 41, 74, 0.10);
        color: inherit;
        border-radius: 999px;
        padding: 1px 7px;
        font-size: 11px;
        font-weight: 900;
      }
      .jml-subtab-btn.active .jml-subtab-cnt {
        background: rgba(255, 255, 255, 0.22);
        color: #FFFFFF;
      }
      .jml-inp-3 > * {
        min-width: 0;
      }
      .jml-field-photo-col {
        min-width: 0;
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .jml-field-photo-col input {
        min-width: 0;
        width: 100%;
        box-sizing: border-box;
      }
      .jml-mini-screen-bar {
        min-width: 0;
        width: 100%;
        box-sizing: border-box;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        background: #F8FAFE;
        border: 1px dashed #CBD9EE;
        border-radius: 9px;
        padding: 4px;
      }
      .jml-mini-screen-thumb {
        width: 30px;
        height: 26px;
        border-radius: 6px;
        overflow: hidden;
        background: #E2ECF9;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        flex-shrink: 0;
      }
      .jml-mini-screen-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .jml-mini-screen-btn {
        border: 1px solid #BFDBFE;
        background: #EFF6FF;
        color: #0A4D9C;
        border-radius: 7px;
        padding: 3px 4px;
        font-size: 10px;
        font-weight: 800;
        cursor: pointer;
        white-space: normal;
        line-height: 1.15;
        flex: 1;
        min-width: 0;
        text-align: center;
      }
      .jml-pt-thumbs-wrap {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .jml-pt-thumb-chip {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        cursor: pointer;
      }
      .jml-pt-thumb-chip span {
        font-size: 10px;
        font-weight: 800;
        color: #475569;
      }
      .jml-cam-overlay {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.92);
        z-index: 99999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 14px;
        direction: rtl;
      }
      .jml-cam-card {
        width: 100%;
        max-width: 440px;
        background: #0F172A;
        border: 1.5px solid #334155;
        border-radius: 18px;
        overflow: hidden;
        color: #FFFFFF;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
      }
      .jml-cam-hdr {
        padding: 12px 14px;
        background: #0A4D9C;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 13.5px;
        font-weight: 800;
      }
      .jml-cam-view {
        position: relative;
        background: #000000;
        width: 100%;
        aspect-ratio: 4 / 3;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .jml-cam-view video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .jml-cam-frame {
        position: absolute;
        inset: 14% 10%;
        border: 2px dashed rgba(96, 165, 250, 0.85);
        border-radius: 12px;
        pointer-events: none;
      }
      .jml-cam-actions {
        padding: 12px 14px;
        display: flex;
        gap: 10px;
      }
      .jad-prof-card {
        background: #FFFFFF;
        border: 1px solid #D5E3F7;
        border-radius: 16px;
        padding: 14px;
        margin-bottom: 12px;
        direction: rtl;
        box-shadow: 0 2px 8px rgba(15, 41, 74, 0.05);
      }
      .jad-prof-top {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      .jad-prof-avatar {
        width: 58px;
        height: 58px;
        border-radius: 50%;
        background: linear-gradient(135deg, #0A4D9C, #1E40AF);
        color: #FFFFFF;
        font-size: 20px;
        font-weight: 900;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        flex-shrink: 0;
        border: 2px solid #BFDBFE;
      }
      .jad-prof-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .jad-hdr-mini-av {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        object-fit: cover;
        vertical-align: middle;
        margin-inline-end: 4px;
        border: 1px solid rgba(255,255,255,0.65);
      }
      /* === V26 Compact Home Screen: Hide Hero QR, Admin Accounts Card, UPS & Generator Shortcuts === */
      #tab-home > .hero-banner,
      #tab-home .hero-banner,
      #home-admin-accounts-card,
      #home-admin-card,
      #home-power-shortcuts-grid,
      #tab-home .shortcut-card {
        display: none !important;
      }
      /* === V30 Official JADE TEXTILE Cairo App Cover Banner === */
      .jade-official-cover {
        margin: -14px -14px 15px -14px;
        overflow: hidden;
        background: #0A4D9C;
        box-shadow: 0 6px 18px rgba(10, 77, 156, 0.14);
        border-bottom: 1px solid rgba(10, 77, 156, 0.15);
      }
      @media (min-width: 760px) {
        .jade-official-cover {
          margin: 0 0 16px 0;
          border-radius: 18px;
          border: 1px solid rgba(10, 77, 156, 0.15);
        }
      }
      .jade-official-cover img {
        width: 100%;
        height: auto;
        display: block;
      }
      .jade-login-cover {
        margin: -4px -4px 14px -4px;
        border-radius: 14px;
        overflow: hidden;
        background: #0A4D9C;
        box-shadow: 0 4px 14px rgba(10, 77, 156, 0.16);
      }
      .jade-login-cover img {
        width: 100%;
        height: auto;
        display: block;
      }
      #tab-home > .sec-head:first-of-type {
        margin-top: 2px;
      }
      .jad-logout-footer-btn:active {
        background: #FEE2E2;
        transform: scale(0.99);
      }
      .jad-hub-shell {
        direction: rtl;
        margin-top: 10px;
      }
      .jad-hub-header {
        background: linear-gradient(135deg, #0A4D9C 0%, #0F294A 100%);
        color: #FFFFFF;
        border-radius: 16px;
        padding: 15px 16px;
        margin-bottom: 12px;
        box-shadow: 0 6px 18px rgba(10, 77, 156, 0.16);
      }
      .jad-hub-header h3 {
        margin: 0 0 4px 0;
        font-size: 16px;
        font-weight: 900;
        color: #FFFFFF;
      }
      .jad-hub-header p {
        margin: 0;
        font-size: 12px;
        color: #DBEAFE;
        line-height: 1.5;
      }
      .jad-menu-grid {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .jad-menu-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        width: 100%;
        text-align: right;
        background: #FFFFFF;
        border: 1.5px solid #D5E3F7;
        border-radius: 16px;
        padding: 14px 14px;
        cursor: pointer;
        transition: transform 0.12s ease, box-shadow 0.12s ease, border-color 0.12s ease;
        box-shadow: 0 2px 8px rgba(15, 41, 74, 0.05);
      }
      .jad-menu-item:active {
        transform: scale(0.99);
        background: #F8FBFF;
      }
      .jad-menu-icon {
        width: 46px;
        height: 46px;
        border-radius: 13px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        flex-shrink: 0;
      }
      .jad-menu-body {
        flex: 1;
        min-width: 0;
      }
      .jad-menu-title {
        font-size: 15px;
        font-weight: 900;
        color: #0F294A;
        margin-bottom: 3px;
      }
      .jad-menu-desc {
        font-size: 12px;
        color: #64748B;
        line-height: 1.45;
      }
      .jad-menu-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 7px;
      }
      .jad-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11.2px;
        font-weight: 800;
        padding: 2.5px 9px;
        border-radius: 999px;
      }
      .jad-pill-tech {
        background: #DBEAFE;
        color: #1E40AF;
      }
      .jad-pill-vis {
        background: #CCFBF1;
        color: #0F766E;
      }
      .jad-pill-sec {
        background: #FEF3C7;
        color: #B45309;
      }
      .jad-pill-susp {
        background: #FEE2E2;
        color: #B91C1C;
      }
      .jad-menu-arrow {
        font-size: 18px;
        font-weight: 900;
        color: #0A4D9C;
        padding: 0 4px;
      }
      .jad-subbar {
        direction: rtl;
        background: #FFFFFF;
        border: 1.5px solid #CBD5E1;
        border-radius: 14px;
        padding: 10px 12px;
        margin-top: 10px;
        margin-bottom: 12px;
      }
      .jad-subbar-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .jad-back-btn {
        border: 1.5px solid #0A4D9C;
        background: #EFF6FF;
        color: #0A4D9C;
        font-weight: 800;
        font-size: 12.5px;
        padding: 6px 12px;
        border-radius: 10px;
        cursor: pointer;
      }
      .jad-quick-tabs {
        display: flex;
        gap: 6px;
        overflow-x: auto;
        padding-top: 9px;
        margin-top: 9px;
        border-top: 1px dashed #E2E8F0;
      }
      .jad-qtab {
        border: 1px solid #CBD5E1;
        background: #F8FAFC;
        color: #334155;
        font-size: 11.8px;
        font-weight: 800;
        padding: 5px 10px;
        border-radius: 999px;
        white-space: nowrap;
        cursor: pointer;
      }
      .jad-qtab.active {
        background: #0A4D9C;
        border-color: #0A4D9C;
        color: #FFFFFF;
      }
      /* Accounts Directory Role Separation */
      .jad-acc-controls {
        background: #F8FAFC;
        border: 1px solid #E2E8F0;
        border-radius: 14px;
        padding: 12px;
        margin-bottom: 14px;
        direction: rtl;
      }
      .jad-create-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 10px;
      }
      @media (max-width: 350px) {
        .jad-create-row { grid-template-columns: 1fr; }
      }
      .jad-btn-create-tech {
        background: #0A4D9C;
        color: #FFFFFF;
        border: none;
        border-radius: 11px;
        padding: 10px 10px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
      }
      .jad-btn-create-vis {
        background: #0F766E;
        color: #FFFFFF;
        border: none;
        border-radius: 11px;
        padding: 10px 10px;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
      }
      .jad-role-tabs {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .jad-rtab {
        flex: 1;
        min-width: 82px;
        text-align: center;
        border: 1.5px solid #CBD5E1;
        background: #FFFFFF;
        color: #334155;
        border-radius: 10px;
        padding: 7px 8px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .jad-rtab.active-all {
        border-color: #0F294A;
        background: #0F294A;
        color: #FFFFFF;
      }
      .jad-rtab.active-tech {
        border-color: #0A4D9C;
        background: #0A4D9C;
        color: #FFFFFF;
      }
      .jad-rtab.active-vis {
        border-color: #0F766E;
        background: #0F766E;
        color: #FFFFFF;
      }
      .jad-rtab.active-adm {
        border-color: #1D4ED8;
        background: #EFF6FF;
        color: #1D4ED8;
      }
      .jad-group-box {
        border-radius: 15px;
        padding: 12px;
        margin-bottom: 14px;
        direction: rtl;
      }
      .jad-group-tech {
        background: #F4F8FF;
        border: 1.5px solid #BFDBFE;
      }
      .jad-group-vis {
        background: #F0FDFA;
        border: 1.5px solid #99F6E4;
      }
      .jad-group-adm {
        background: #F8FAFC;
        border: 1.5px solid #CBD5E1;
      }
      .jad-group-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
        padding-bottom: 8px;
        border-bottom: 1px solid rgba(15, 41, 74, 0.08);
      }
      .jad-user-card {
        background: #FFFFFF;
        border-radius: 13px;
        padding: 12px;
        margin-bottom: 10px;
        border: 1px solid #E2E8F0;
        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04);
      }
      .jad-user-card:last-child {
        margin-bottom: 0;
      }
      .jad-user-card.suspended {
        background: #FEF2F2;
        border-color: #FECACA;
      }
      .jad-perm-chip {
        display: inline-block;
        background: #EFF6FF;
        color: #1E40AF;
        border: 1px solid #BFDBFE;
        border-radius: 999px;
        padding: 2px 8px;
        font-size: 11px;
        font-weight: 700;
        margin: 2px;
      }
      .jad-pw-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.65);
        z-index: 99990;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        direction: rtl;
      }
      .jad-pw-modal-box {
        background: #FFFFFF;
        border-radius: 16px;
        max-width: 400px;
        width: 100%;
        padding: 18px;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.25);
      }
    `;
    document.head.appendChild(st);
  }

  let lastSyncAt = 0;

  async function syncMyPermissionsAndEnforceUi(force) {
    const tk = getAuthToken();
    if (!tk) {
      syncAppStateMe(null);
      applyAllScreensRbac(null);
      return;
    }
    const now = Date.now();
    if (!force && now - lastSyncAt < 4000 && getCurrentMe()) {
      applyAllScreensRbac(getCurrentMe());
      return;
    }
    lastSyncAt = now;
    try {
      const res = await window.fetch("/api/auth/me", {
        headers: authHeaders(),
        _jadeRbacInternal: true
      });
      if (!res.ok) {
        if (res.status === 401) {
          syncAppStateMe(null);
          applyAllScreensRbac(null);
        }
        return;
      }
      const me = await res.json();
      const prevStamp = window.__JADE_LAST_RBAC_STAMP__ || "";
      syncAppStateMe(me);
      const nextStamp = RBAC.stamp();
      window.__JADE_LAST_RBAC_STAMP__ = nextStamp;

      applyAllScreensRbac(me);
      renderMyPermissionsBanner(me);

      if (prevStamp !== nextStamp) {
        if (typeof window.__JW_REFRESH_4CARDS__ === "function") {
          window.__JW_REFRESH_4CARDS__();
        }
        if (typeof window.__JW_REFRESH_DIR_AND_HUB__ === "function") {
          window.__JW_REFRESH_DIR_AND_HUB__();
        }
      }
      if (me && me.role === "admin") {
        organizeAdminWorkspaceHub();
        refreshManagedUsersCards();
      }
    } catch (_) {
      applyAllScreensRbac(getCurrentMe());
    }
  }

  function applyAllScreensRbac(me) {
    injectAdminHubStaticStyles();
    let st = document.getElementById("jade-rbac-dynamic-css");
    if (!st) {
      st = document.createElement("style");
      st.id = "jade-rbac-dynamic-css";
      document.head.appendChild(st);
    }

    const rules = [];
    rules.push(`
      #subview-insp,
      #panel-insp-history-box {
        display: none !important;
      }
    `);

    if (!me) {
      st.textContent = rules.join("\n");
      return;
    }

    syncHeaderAndGlobalChrome(me);

    // Visitor panel-section restriction: hide the 3 other Hub card tiles themselves (anywhere in DOM)
    const isVisitorUser = RBAC.isVisitor();
    const blockedTitles = [
      "التغذية والربط",
      "القواطع الخاصة باللوحة",
      "الصيانة والصور والتقارير",
      "Feeding & Linking",
      "Panel Breakers",
      "Maintenance, Photos & Reports",
      "Besleme ve Bağlantı",
      "Pano Kesicileri",
      "Bakım, Fotoğraf ve Raporlar"
    ];
    const techTitles = [
      "البيانات الفنية والفحص",
      "Technical Specs",
      "Teknik Özellikler"
    ];
    const hasTechText = (node) => {
      const t = (node && node.textContent) || "";
      return techTitles.some((k) => t.includes(k));
    };

    document.querySelectorAll("h1, h2, h3, h4, strong, span, div, p, button, a").forEach((el) => {
      if (el.children.length > 0 && el.tagName !== "BUTTON" && el.tagName !== "A") return;
      const txt = (el.textContent || "").trim();
      if (!txt) return;

      if (el.closest("#panel-hub-view") && blockedTitles.some((bt) => txt === bt || (txt.length < 60 && txt.includes(bt)))) {
        let tile = el;
        while (
          tile.parentElement &&
          tile.parentElement !== document.body &&
          !hasTechText(tile.parentElement)
        ) {
          tile = tile.parentElement;
        }
        if (tile && tile !== document.body && !hasTechText(tile)) {
          if (isVisitorUser) {
            tile.style.setProperty("display", "none", "important");
          } else {
            tile.style.removeProperty("display");
          }
        }
      }

      if (el.closest("#panel-hub-view") && techTitles.some((tt) => txt === tt || (txt.length < 60 && txt.includes(tt)))) {
        let techTile = el;
        while (
          techTile.parentElement &&
          techTile.parentElement !== document.body &&
          !blockedTitles.some((bt) => (techTile.parentElement.textContent || "").includes(bt))
        ) {
          techTile = techTile.parentElement;
        }
        if (techTile && techTile !== document.body) {
          if (isVisitorUser) {
            techTile.style.setProperty("grid-column", "1 / -1");
          } else {
            techTile.style.removeProperty("grid-column");
          }
        }
      }
    });
    if (typeof window.openPanelHubSection === "function" && !window.__JADE_VISITOR_PANEL_HUB_WRAPPED__) {
      const _origOpenPanelHub = window.openPanelHubSection;
      window.openPanelHubSection = function (sec) {
        if (RBAC.isVisitor() && sec && sec !== "specs") {
          notify("🔒 حساب الزائر مخصص لعرض البيانات الفنية للوحة فقط", true);
          return _origOpenPanelHub.call(this, "specs");
        }
        return _origOpenPanelHub.apply(this, arguments);
      };
      window.__JADE_VISITOR_PANEL_HUB_WRAPPED__ = true;
    }
    if (typeof window.openHubSection === "function" && !window.__JADE_VISITOR_HUB_WRAPPED__) {
      const _origOpenHub = window.openHubSection;
      window.openHubSection = function (sec) {
        if (RBAC.isVisitor() && sec && sec !== "tech") {
          return _origOpenHub.call(this, "tech");
        }
        return _origOpenHub.apply(this, arguments);
      };
      window.__JADE_VISITOR_HUB_WRAPPED__ = true;
    }
    const isAdmin = RBAC.isAdmin();
    const canManageTr = RBAC.canManageTrPaths ? RBAC.canManageTrPaths() : RBAC.can("manage_tr_paths");
    const canCreatePnl = RBAC.canCreatePanel ? RBAC.canCreatePanel() : (RBAC.can("create_panel") || RBAC.can("add_panel"));
    const canEditPnl = RBAC.canEditPanels ? RBAC.canEditPanels() : (RBAC.can("edit_all_panels") || RBAC.can("add_panel"));
    const canDelPnl = RBAC.canDeletePanel ? RBAC.canDeletePanel() : RBAC.can("delete_panel");
    const canPanel = canEditPnl;
    const canPhoto = canEditPnl || RBAC.can("photograph_panel");
    const canCreateInsp = RBAC.canCreateInspection ? RBAC.canCreateInspection() : RBAC.can("create_inspection");
    const canEditInsp = RBAC.canEditInspection ? RBAC.canEditInspection() : RBAC.can("edit_inspection");
    const canInspect = canCreateInsp || canEditInsp;
    const canMaint = RBAC.canMaint();
    const canFault = RBAC.canFault();
    const canNote = RBAC.canNote();
    const anyWrite = RBAC.hasAnyWrite();

    if (!isAdmin) {
      rules.push(`
        #admin-workspace,
        #jade-admin-sys-maint-card,
        #home-admin-card,
        #pending-approvals-card,
        #btn-home-create-acc,
        #btn-home-manage-acc,
        #btn-set-create-acc,
        #jw-admin-archive-bar,
        .jw-act-arch,
        .jw-act-restore,
        [onclick*="openCreateUserModal"],
        [onclick*="openEditUserModal"],
        [onclick*="openUserEditorModal"],
        [onclick*="adminResetUserPw"],
        [onclick*="adminUserAction"],
        [onclick*="handlePendingBannerClick"],
        [onclick*="adminDecide"],
        [onclick*="saveAdminPinSetup"],
        [onclick*="saveAdminRecoveryEmail"],
        [onclick*="adminUpdateThreshold"],
        [onclick*="jwPromptArchivePanel"],
        .jade-tr-edit-name-btn-v105,
        #jade-tr-modal-edit-name-btn-v105,
        [onclick*="jadeOpenRenameTrModalV105"],
        [onclick*="jmlDeleteMonthlyInspection"] {
          display: none !important;
        }
      `);
    }

    if (!canManageTr) {
      rules.push(`
        .jade-sld-add-btn,
        [onclick*="jadeToggleAddBoxDrawer"],
        [onclick*="jadeToggleSldEditor"],
        [onclick*="jadeDeleteCustomSldBox"],
        [onclick*="jadeOpenTrRootBoxEditor"],
        #jade-sld-del-toggle-v44,
        .jade-sld-del-btn-v44,
        .jade-sld-node-del-badge-v44,
        [data-sld-del-btn],
        #jade-sld-editor-mount-v39,
        #jade-sld-addbox-mount-v39,
        [onclick*="uploadTransformerRoomImage"],
        [onchange*="uploadTransformerRoomImage"],
        #modal-tr-room input[type="file"],
        #modal-tr-room label[for*="tr"],
        #btn-upload-tr,
        #btn-tr-upload {
          display: none !important;
        }
      `);
    }

    if (!canCreatePnl) {
      rules.push(`
        #btn-add-panel,
        .jw-create-btn,
        [onclick*="openAddPanelModal"],
        [onclick*="openEasyCreatePanelV86"],
        [onclick*="submitNewPanel"] {
          display: none !important;
        }
      `);
    }

    if (!canEditPnl) {
      rules.push(`
        #btn-top-edit-panel,
        [onclick*="openEditPanelInfoModal"],
        [onclick*="jcOpenEditSpecsModal"],
        [onclick*="jcOpenCustomSpecModal"],
        [onclick*="jcDeleteCustomSpec"],
        [onclick*="jwOpenFeederEditorOnly"],
        [onclick*="jcOpenFeedingAndEarthingModal"],
        [onclick*="jcOpenBreakerModal"],
        [onclick*="jcDeleteBreaker"],
        [onclick*="jwCreateNewPath"],
        [onclick*="jwDeletePath"],
        [onclick*="jwOpenAddStep"],
        [onclick*="jwOpenEditStep"],
        [onclick*="jwDeleteStep"],
        [onclick*="jwMoveStep"],
        [onclick*="jwPrependTargetPanelStep"],
        [onclick*="jwAppendTargetPanelStep"],
        .jw-drag-handle,
        .jw-move-quick-btn {
          display: none !important;
        }
      `);
    }

    if (!canDelPnl) {
      rules.push(`
        .jw-act-del,
        [onclick*="jwPromptDeletePanel"] {
          display: none !important;
        }
      `);
    }

    if (!canPhoto) {
      rules.push(`
        [onclick*="jcOpenExtraPhotoModal"],
        [onclick*="jcDeleteExtraPhoto"],
        [onclick*="jwOpenPhotosEditorOnly"],
        [onclick*="jcOpenStepPhotosModal"],
        [onchange*="uploadDirectPanelPhoto"],
        [onclick*="uploadDirectPanelPhoto"],
        #inp-direct-panel-photo,
        label[for="inp-direct-panel-photo"],
        label[for="jw-file-ext"],
        label[for="jw-file-int"],
        label[for="jc-ep-f1"],
        label[for="jc-ep-f2"],
        label[for="jc-bk-file"],
        label[for="jc-ph-file"],
        .jw-mp-add-btn,
        .jw-mp-slot.empty,
        .jw-mp-del,
        .jw-mp-rep,
        [onclick*="jwPickQuickStepPhoto"],
        [onclick*="jwPickStepPhoto"] {
          display: none !important;
        }
      `);
    }

    if (!canCreateInsp) {
      rules.push(`
        .jml-add-monthly-btn {
          display: none !important;
        }
      `);
    }

    if (!canInspect) {
      rules.push(`
        [onclick*="jmlOpenMonthlyInspectionModal"],
        [onclick*="jcOpenInspectionModal"],
        [onclick*="jcDeleteInspection"],
        [onclick*="openInspectionModal"],
        label[for^="jml-file-"],
        label[for="jc-in-file"],
        .jml-pt-photo-pick-btn {
          display: none !important;
        }
      `);
    }

    if (!canMaint) {
      rules.push(`
        [onclick*="jcOpenMaintReportModal('maint'"],
        [onclick*='jcOpenMaintReportModal("maint"'],
        [onclick*="jcDeleteMaintReport('maint'"],
        [onclick*='jcDeleteMaintReport("maint"'],
        [onclick*="showMaintForm('maint'"],
        [onclick*='showMaintForm("maint"'],
        #subview-maint,
        [onsubmit*="submitMaintenanceForm"] {
          display: none !important;
        }
      `);
    }

    if (!canFault) {
      rules.push(`
        [onclick*="jcOpenMaintReportModal('fault'"],
        [onclick*='jcOpenMaintReportModal("fault"'],
        [onclick*="jcDeleteMaintReport('fault'"],
        [onclick*='jcDeleteMaintReport("fault"'],
        [onclick*="showMaintForm('fault'"],
        [onclick*='showMaintForm("fault"'],
        #subview-fault,
        [onsubmit*="submitFaultForm"] {
          display: none !important;
        }
      `);
    }

    if (!canNote) {
      rules.push(`
        [onclick*="jcOpenMaintReportModal('note'"],
        [onclick*='jcOpenMaintReportModal("note"'],
        [onclick*="jcDeleteMaintReport('note'"],
        [onclick*='jcDeleteMaintReport("note"'],
        [onclick*="showMaintForm('cr'"],
        [onclick*='showMaintForm("cr"'],
        #subview-cr,
        [onsubmit*="submitChangeRequestForm"] {
          display: none !important;
        }
      `);
    }

    if (RBAC.isVisitor()) {
      rules.push(`
        #hub-sec-feeding,
        #hub-sec-breakers,
        #hub-sec-maint,
        #panel-feeding-box,
        #panel-breakers-box,
        #panel-maint-box,
        [onclick*="openPanelHubSection('feeding')"],
        [onclick*='openPanelHubSection("feeding")'],
        [onclick*="openPanelHubSection('breakers')"],
        [onclick*='openPanelHubSection("breakers")'],
        [onclick*="openPanelHubSection('maint')"],
        [onclick*='openPanelHubSection("maint")'],
        [onclick*="openHubSection('feeding')"],
        [onclick*='openHubSection("feeding")'],
        [onclick*="openHubSection('breakers')"],
        [onclick*='openHubSection("breakers")'],
        [onclick*="openHubSection('maint')"],
        [onclick*='openHubSection("maint")'],
        [data-hub-sec="feeding"],
        [data-hub-sec="breakers"],
        [data-hub-sec="maint"] {
          display: none !important;
        }
      `);
    }

    if (!anyWrite) {
      rules.push(`
        [onclick*="syncOfflineQueueNow"],
        #btn-sync-offline,
        #offline-sync-card,
        #offline-queue-banner {
          display: none !important;
        }
      `);
    }

    for (let tr = 1; tr <= 6; tr++) {
      if (!RBAC.allowsTr(tr)) {
        rules.push(`
          [onclick*="openTransformerRoomModal(${tr})"],
          [onclick*="setTrNetworkFilter(${tr})"],
          [onclick*="setTrNetworkFilter('${tr}')"],
          [onclick*='setTrNetworkFilter("${tr}")'],
          [data-tr-room="${tr}"] {
            display: none !important;
          }
        `);
      }
    }

    st.textContent = rules.join("\n");
    scrubDomElementsByScopeAndRole();
  }

  function getCurrentLangCode() {
    try {
      const stored = (
        localStorage.getItem("jade_lang") ||
        localStorage.getItem("lang") ||
        (window.JADE_I18N && window.JADE_I18N.lang) ||
        document.documentElement.lang ||
        "ar"
      ).toLowerCase();
      if (stored.startsWith("en")) return "en";
      if (stored.startsWith("tr")) return "tr";
      return "ar";
    } catch (_) {
      return "ar";
    }
  }

  function applyJadeLanguageSwitch(code) {
    const lang = (code === "en" || code === "tr") ? code : "ar";
    try {
      localStorage.setItem("jade_lang", lang);
      localStorage.setItem("lang", lang);
    } catch (_) {}
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    if (typeof window.setLanguage === "function") {
      try { window.setLanguage(lang); } catch (_) {}
    } else if (typeof window.changeLanguage === "function") {
      try { window.changeLanguage(lang); } catch (_) {}
    } else if (typeof window.setLang === "function") {
      try { window.setLang(lang); } catch (_) {}
    } else {
      const nativeBtn = document.querySelector(
        `#tab-settings [data-lang="${lang}"], #tab-settings [onclick*="'${lang}'"], #tab-settings [onclick*='"${lang}"']`
      );
      if (nativeBtn) {
        try { nativeBtn.click(); } catch (_) {}
      }
    }
    setTimeout(() => {
      syncHeaderAndGlobalChrome(getCurrentMe());
    }, 30);
  }

  async function performJadeLogout() {
    if (typeof window.logout === "function") {
      try { await window.logout(); return; } catch (_) {}
    }
    if (typeof window.doLogout === "function") {
      try { await window.doLogout(); return; } catch (_) {}
    }
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: authHeaders(),
        credentials: "include",
      });
    } catch (_) {}
    try {
      localStorage.removeItem("jade_access_token");
      localStorage.removeItem("access_token");
      localStorage.removeItem("jade_token");
      localStorage.removeItem("token");
      sessionStorage.clear();
    } catch (_) {}
    window.location.reload();
  }
  window.performJadeLogout = performJadeLogout;

  function syncHeaderAndGlobalChrome(me) {
    // 1. Locate top header bar
    let headerEl = document.querySelector("header, .app-header, .topbar, .navbar, #app-header");
    if (!headerEl) {
      const logoutCandidate = document.querySelector('[onclick*="logout"], #btn-logout');
      if (logoutCandidate) headerEl = logoutCandidate.closest("div[style*='background'], div[class*='head'], nav, header") || logoutCandidate.parentElement;
    }

    if (headerEl) {
      // Hide 24.0h badge and old logout button inside header
      headerEl.querySelectorAll("button, a, span, div").forEach((el) => {
        if (el.id === "jade-header-lang-stack" || el.closest("#jade-header-lang-stack")) return;
        const txt = (el.textContent || "").trim();
        const oc = (el.getAttribute("onclick") || "").toLowerCase();
        const id = (el.id || "").toLowerCase();
        if (
          (el.children.length === 0 && /^(24(\.0)?h(\s*ok)?|sync\s*24h)$/i.test(txt)) ||
          id.includes("24h") ||
          id.includes("sync-badge")
        ) {
          el.style.setProperty("display", "none", "important");
        }
        if (
          oc.includes("logout") ||
          id === "btn-logout" ||
          (el.tagName === "BUTTON" && /^(خروج|logout|çıkış)$/i.test(txt))
        ) {
          el.style.setProperty("display", "none", "important");
        }
        // Hide role/permissions subtitle under JADE TEXTILE EGYPT PANELS
        if (
          el.children.length === 0 &&
          (/\((ADMIN|TECHNICIAN|VISITOR|فني|زائر)\)/i.test(txt) || id === "header-user-info" || id === "header-user-sub")
        ) {
          el.style.setProperty("display", "none", "important");
        }
      });

      // Find action container (where old logout button lived)
      const oldLogout = headerEl.querySelector('[onclick*="logout"], #btn-logout');
      const actionHost = (oldLogout && oldLogout.parentElement) ? oldLogout.parentElement : headerEl;

      let stack = document.getElementById("jade-header-lang-stack");
      if (!stack) {
        stack = document.createElement("div");
        stack.id = "jade-header-lang-stack";
        stack.className = "jad-hdr-lang-stack";
        if (actionHost === headerEl) {
          headerEl.appendChild(stack);
        } else {
          actionHost.insertBefore(stack, actionHost.firstChild);
        }
      }

      const curLang = getCurrentLangCode();
      const accName = me ? String(me.display_name || me.full_name || me.username || "").trim() : "";

      stack.innerHTML = `
        <div class="jad-hdr-lang-pills" role="group" aria-label="Language">
          <button type="button" class="jad-hdr-lang-btn ${curLang === "ar" ? "active" : ""}" data-jad-lang="ar">AR</button>
          <button type="button" class="jad-hdr-lang-btn ${curLang === "en" ? "active" : ""}" data-jad-lang="en">EN</button>
          <button type="button" class="jad-hdr-lang-btn ${curLang === "tr" ? "active" : ""}" data-jad-lang="tr">TR</button>
        </div>
        ${accName ? `<div class="jad-hdr-account-name" title="${escHtml(accName)}">${(me && me.avatar_data_url) ? `<img class="jad-hdr-mini-av" src="${escHtml(me.avatar_data_url)}" alt="">` : ""}${escHtml(accName)}${(me && me.role && me.role !== "admin") ? ` • ${me.role === "visitor" ? "زائر" : (me.is_supervisor ? "مشرف" : "فني")}` : ""}</div>` : ""}
      `;

      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === "function") { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} } // hdr
      stack.querySelectorAll("[data-jad-lang]").forEach((btn) => {
        btn.onclick = () => applyJadeLanguageSwitch(btn.getAttribute("data-jad-lang"));
      });
    }

    // 2. Hide any 24h counter / Sync 24h / redundant Language+Sync card across all tabs
    document.querySelectorAll("#tab-home, #tab-panels, #tab-qr, #tab-settings").forEach((tab) => {
      tab.querySelectorAll("button, span, div").forEach((el) => {
        if (el.id === "jade-admin-hub-shell" || el.closest("#jade-admin-hub-shell")) return;
        if (el.id === "jade-my-rbac-summary" || el.closest("#jade-my-rbac-summary")) return;
        if (el.children.length === 0) {
          const t = (el.textContent || "").trim();
          if (/^(24(\.0)?h(\s*ok)?|sync\s*24h|offline\s*queue:\s*\d+)$/i.test(t) && t !== "مزامنة") {
            el.style.setProperty("display", "none", "important");
          }
        }
      });
    });

    const tabSet = document.getElementById("tab-settings");
    if (tabSet) {
      Array.from(tabSet.children).forEach((ch) => {
        if (
          ch.id === "jade-my-rbac-summary" ||
          ch.id === "jade-my-profile-card" ||
          ch.id === "admin-workspace" ||
          ch.id === "jade-user-logout-wrap"
        ) {
          return;
        }
        const txt = ch.textContent || "";
        if (
          (txt.includes("Language / Dil / AR") || txt.includes("Sync 24h") || txt.includes("Offline Queue")) &&
          !ch.querySelector("#admin-workspace")
        ) {
          ch.style.setProperty("display", "none", "important");
        }
      });

      // Non-admin bottom logout button
      let userLogoutWrap = document.getElementById("jade-user-logout-wrap");
      const isAdmin = RBAC.isAdmin();
      if (!isAdmin && me) {
        if (!userLogoutWrap) {
          userLogoutWrap = document.createElement("div");
          userLogoutWrap.id = "jade-user-logout-wrap";
          userLogoutWrap.innerHTML = `
            <button type="button" id="btn-jad-user-logout" class="jad-logout-footer-btn">
              <span>🚪</span>
              <span>تسجيل الخروج</span>
            </button>
          `;
          tabSet.appendChild(userLogoutWrap);
          const uBtn = document.getElementById("btn-jad-user-logout");
          if (uBtn) uBtn.onclick = performJadeLogout;
        }
        userLogoutWrap.style.display = "block";
      } else if (userLogoutWrap) {
        userLogoutWrap.style.display = "none";
      }
    }
  }

  function scrubDomElementsByScopeAndRole() {
    const me = getCurrentMe();
    if (!me) return;
    const isAdmin = RBAC.isAdmin();

    const homeCreateBtn = document.getElementById("btn-home-create-acc");
    if (homeCreateBtn) {
      const card = homeCreateBtn.closest(".card");
      if (card) card.style.display = isAdmin ? "" : "none";
    }
    const pendingTitle = document.getElementById("lbl-pending-title");
    if (pendingTitle) {
      const pCard = pendingTitle.closest(".card, [onclick*='handlePendingBannerClick']");
      if (pCard) pCard.style.display = isAdmin ? "" : "none";
    }

    const maintSec = document.getElementById("hub-sec-maint");
    if (maintSec) {
      maintSec.querySelectorAll('[onclick*="showMaintForm"], #subview-maint, #subview-fault, #subview-cr, [onchange*="uploadDirectPanelPhoto"]').forEach((el) => {
        const wrap = el.tagName === "FORM" ? el : (el.closest(".row-3, .row-2, .form-group") || el);
        if (wrap && !wrap.contains(document.getElementById("panel-maint-overview-box"))) {
          wrap.style.display = "none";
        }
      });
    }

    for (let tr = 1; tr <= 6; tr++) {
      const allowed = RBAC.allowsTr(tr);
      document.querySelectorAll(`[onclick*="openTransformerRoomModal(${tr})"]`).forEach((el) => {
        el.style.display = allowed ? "" : "none";
      });
    }

    const canManageTrTree = isAdmin || RBAC.canManageTrPaths();
    const trModal = document.getElementById("modal-tr-room");
    if (trModal) {
      trModal.querySelectorAll('input[type="file"], [onclick*="uploadTransformerRoomImage"], [onchange*="uploadTransformerRoomImage"]').forEach((inp) => {
        inp.style.display = canManageTrTree ? "" : "none";
        if (inp.id) {
          trModal.querySelectorAll(`label[for="${inp.id}"]`).forEach((lbl) => {
            lbl.style.display = canManageTrTree ? "" : "none";
          });
        }
        if (inp.parentElement && inp.parentElement.tagName === "LABEL") {
          inp.parentElement.style.display = canManageTrTree ? "" : "none";
        }
      });
    }

    if (isAdmin) {
      organizeAdminWorkspaceHub();
    }
  }

  // =========================================================================
  // 3. ORGANIZED ADMIN SETTINGS HUB (قائمة إعدادات الحسابات + إعدادات الحماية)
  // =========================================================================
  function classifyAdminWorkspaceChildren(adminWs) {
    Array.from(adminWs.children).forEach((ch) => {
      if (ch.id === "jade-admin-hub-shell" || ch.id === "jade-admin-subview-bar" || ch.id === "jade-admin-sec-extra-wrap") {
        return;
      }
      if (ch.getAttribute("data-jade-adm-sec")) return;

      if (ch.id === "jade-admin-sys-maint-card") {
        ch.setAttribute("data-jade-adm-sec", "maintenance");
      } else if (ch.querySelector("#admin-users-list, #btn-set-create-acc, [onclick*='openCreateUserModal'], [onclick*='openUserEditorModal']")) {
        ch.setAttribute("data-jade-adm-sec", "accounts");
        // Hide old unstyled top row inside the accounts card so our clean header takes over without losing #btn-set-create-acc in DOM
        const oldCreateBtn = ch.querySelector("#btn-set-create-acc");
        if (oldCreateBtn) {
          oldCreateBtn.style.display = "none";
          const oldTitle = ch.querySelector("#lbl-set-acc-title");
          if (oldTitle && oldTitle.parentElement && oldTitle.parentElement !== ch) {
            oldTitle.parentElement.style.display = "none";
          } else if (oldTitle) {
            oldTitle.style.display = "none";
          }
        }
      } else if (
        ch.querySelector(
          "[onclick*='saveAdminPinSetup'], [onsubmit*='saveAdminPinSetup'], [onclick*='saveAdminRecoveryEmail'], [onsubmit*='saveAdminRecoveryEmail'], input[id*='pin' i], input[id*='recovery' i]"
        )
      ) {
        ch.setAttribute("data-jade-adm-sec", "security");
      } else {
        ch.setAttribute("data-jade-adm-sec", "operations");
      }
    });
  }

  function ensureSecurityExtraCard(adminWs) {
    let wrap = document.getElementById("jade-admin-sec-extra-wrap");
    if (wrap) return wrap;
    wrap = document.createElement("div");
    wrap.id = "jade-admin-sec-extra-wrap";
    wrap.setAttribute("data-jade-adm-sec", "security");
    wrap.innerHTML = `
      <div class="card" style="border:1.5px solid #CBD5E1; direction:rtl; margin-bottom:12px;">
        <h3 style="color:#0A4D9C; font-size:15px; margin:0 0 6px 0;">🔑 تغيير كلمة مرور حساب المدير</h3>
        <p style="font-size:12px; color:#64748B; margin:0 0 10px 0;">تحديث كلمة المرور الرئيسية لحساب مدير النظام (تشفير Argon2id القياسي).</p>
        <div class="form-group" style="margin-bottom:8px;">
          <label style="font-size:12px; font-weight:700;">كلمة المرور الحالية</label>
          <input type="password" id="jad-sec-cur-pw" class="inp" placeholder="••••••••">
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label style="font-size:12px; font-weight:700;">كلمة المرور القوية الجديدة (8 خانات فأكثر)</label>
          <input type="password" id="jad-sec-new-pw" class="inp" placeholder="••••••••">
        </div>
        <button type="button" class="btn btn-blue btn-block" id="btn-jad-change-own-pw">حفظ كلمة المرور الجديدة</button>
      </div>
      <div class="card" style="background:#F8FAFC; border:1px solid #CBD5E1; direction:rtl; margin-bottom:12px;">
        <h4 style="color:#0F294A; font-size:13.5px; margin:0 0 8px 0;">🛡️ سياسات الحماية النشطة في النظام</h4>
        <div style="font-size:12px; color:#334155; line-height:1.75;">
          <div>✅ <strong>تشفير كلمات المرور ورمز PIN:</strong> خوارزمية <code>Argon2id</code> المعتمدة.</div>
          <div>✅ <strong>حماية الجلسات:</strong> جلسة نشطة واحدة فقط لكل حساب + قفل تلقائي بعد 10 دقائق خمول.</div>
          <div>✅ <strong>حماية العمليات الحساسة:</strong> إلزام رمز <code>Admin PIN</code> (4 أرقام) مع قفل مؤقت بعد 3 محاولات خاطئة.</div>
          <div>✅ <strong>العزل اللحظي للصلاحيات:</strong> أي تعديل أو إيقاف لحساب فني أو زائر يُطبّق فوراً على جلسته النشطة.</div>
        </div>
      </div>
    `;
    adminWs.appendChild(wrap);

    const btn = document.getElementById("btn-jad-change-own-pw");
    if (btn) {
      btn.addEventListener("click", async function () {
        const curPw = (document.getElementById("jad-sec-cur-pw").value || "").trim();
        const newPw = (document.getElementById("jad-sec-new-pw").value || "").trim();
        if (!curPw || newPw.length < 8) {
          notify("يرجى إدخال كلمة المرور الحالية وكلمة مرور جديدة لا تقل عن 8 خانات", true);
          return;
        }
        btn.disabled = true;
        try {
          const r = await window.fetch("/api/auth/password/change", {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({ current_password: curPw, new_password: newPw })
          });
          const d = await r.json().catch(() => ({}));
          if (r.ok) {
            document.getElementById("jad-sec-cur-pw").value = "";
            document.getElementById("jad-sec-new-pw").value = "";
            notify("✅ تم تحديث كلمة مرور المدير بنجاح");
          } else {
            notify("تعذر تغيير كلمة المرور: " + (d.error || r.status), true);
          }
        } catch (_) {
          notify("خطأ اتصال بالسيرفر", true);
        } finally {
          btn.disabled = false;
        }
      });
    }
    return wrap;
  }

  function getAccountsStats() {
    const activeList = cachedManagedUsers.filter((u) => u.status !== "deleted");
    const techs = activeList.filter((u) => u.role === "technician");
    const visitors = activeList.filter((u) => u.role === "visitor");
    const admins = activeList.filter((u) => u.role === "admin");
    const suspended = activeList.filter((u) => u.status === "suspended");
    return { techs, visitors, admins, suspended, total: activeList.length };
  }

  window.jadeOpenAdminSection = function (sec) {
    activeAdminSection = sec || "menu";
    organizeAdminWorkspaceHub();
    if (sec === "accounts") {
      refreshManagedUsersCards();
    } else if (sec === "maintenance") {
      const checkBtn = document.getElementById("btn-sys-check-health");
      const outBox = document.getElementById("jade-sys-maint-output");
      if (checkBtn && outBox && outBox.style.display === "none") {
        checkBtn.click();
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  function organizeAdminWorkspaceHub() {
    if (!RBAC.isAdmin()) return;
    const adminWs = document.getElementById("admin-workspace");
    if (!adminWs) return;

    classifyAdminWorkspaceChildren(adminWs);
    ensureSecurityExtraCard(adminWs);

    // 1. Build / update Hub Main Menu Shell
    let hubShell = document.getElementById("jade-admin-hub-shell");
    if (!hubShell) {
      hubShell = document.createElement("div");
      hubShell.id = "jade-admin-hub-shell";
      hubShell.className = "jad-hub-shell";
      adminWs.insertBefore(hubShell, adminWs.firstChild);
    }

    // 2. Build / update Subview Top Navigation Bar
    let subBar = document.getElementById("jade-admin-subview-bar");
    if (!subBar) {
      subBar = document.createElement("div");
      subBar.id = "jade-admin-subview-bar";
      subBar.className = "jad-subbar";
      hubShell.insertAdjacentElement("afterend", subBar);
    }

    const st = getAccountsStats();

    hubShell.innerHTML = `
      <div class="jad-hub-header">
        <h3>⚙️ قائمة إعدادات مدير النظام (Admin)</h3>
        <p>اختر القسم المطلوب لإدارة حسابات الفنيين والزوار أو ضبط إعدادات الحماية والتشغيل</p>
      </div>
      <div class="jad-menu-grid">
        <button type="button" class="jad-menu-item" onclick="jadeOpenAdminSection('accounts')">
          <div class="jad-menu-icon" style="background:#EFF6FF; color:#0A4D9C;">👥</div>
          <div class="jad-menu-body">
            <div class="jad-menu-title">إعدادات الحسابات</div>
            <div class="jad-menu-desc">قائمة منفصلة لحسابات الفنيين وحسابات الزوار وتخصيص الصلاحيات ونطاقات المحولات</div>
            <div class="jad-menu-badges">
              <span class="jad-pill jad-pill-tech">🔧 الفنيون: ${st.techs.length}</span>
              <span class="jad-pill jad-pill-vis">👁️ الزوار: ${st.visitors.length}</span>
              ${st.suspended.length ? `<span class="jad-pill jad-pill-susp">⏸️ موقوف: ${st.suspended.length}</span>` : ""}
            </div>
          </div>
          <span class="jad-menu-arrow">&#10095;</span>
        </button>

        <button type="button" class="jad-menu-item" onclick="jadeOpenAdminSection('security')">
          <div class="jad-menu-icon" style="background:#FEF3C7; color:#B45309;">🔐</div>
          <div class="jad-menu-body">
            <div class="jad-menu-title">إعدادات الحماية</div>
            <div class="jad-menu-desc">إعداد رمز التأكيد الأمني (Admin PIN)، بريد الاسترداد، وتغيير كلمة مرور المدير</div>
            <div class="jad-menu-badges">
              <span class="jad-pill jad-pill-sec">🛡️ Argon2id • رمز PIN رباعي</span>
            </div>
          </div>
          <span class="jad-menu-arrow">&#10095;</span>
        </button>

        <button type="button" class="jad-menu-item" onclick="jadeOpenAdminSection('operations')">
          <div class="jad-menu-icon" style="background:#F0FDF4; color:#15803D;">⚡</div>
          <div class="jad-menu-body">
            <div class="jad-menu-title">إعدادات التشغيل والاعتمادات</div>
            <div class="jad-menu-desc">ضبط الحدود الحرارية للقواطع، مراجعة واعتماد الفحوصات المعلقة، والتقارير الشهرية</div>
          </div>
          <span class="jad-menu-arrow">&#10095;</span>
        </button>

        <button type="button" class="jad-menu-item" onclick="jadeOpenAdminSection('maintenance')">
          <div class="jad-menu-icon" style="background:#F1F5F9; color:#0F294A;">💾</div>
          <div class="jad-menu-body">
            <div class="jad-menu-title">صيانة النظام والنسخ الاحتياطي</div>
            <div class="jad-menu-desc">فحص ربط اللوحات بالمحولات (TR 1-6)، تنظيف الصور اليتيمة، وحفظ نسخة احتياطية فورية</div>
          </div>
          <span class="jad-menu-arrow">&#10095;</span>
        </button>

        <button type="button" class="jad-menu-item" onclick="jadeOpenAdminSection('profile')">
          <div class="jad-menu-icon" style="background:#EFF6FF; color:#0A4D9C;">👤</div>
          <div class="jad-menu-body">
            <div class="jad-menu-title">إعداد الحساب الشخصي</div>
            <div class="jad-menu-desc">تغيير الصورة الشخصية، تعديل الاسم، وإيميل استعادة كلمة المرور</div>
          </div>
          <span class="jad-menu-arrow">&#10095;</span>
        </button>
      </div>
      <button type="button" id="btn-jad-admin-logout" class="jad-logout-footer-btn">
        <span>🚪</span>
        <span>تسجيل الخروج</span>
      </button>
    `;
    const admLogoutBtn = document.getElementById("btn-jad-admin-logout");
    if (admLogoutBtn) admLogoutBtn.onclick = performJadeLogout;

    const secTitles = {
      accounts: "👥 إعدادات الحسابات (الفنيون والزوار)",
      security: "🔐 إعدادات الحماية والأمان",
      operations: "⚡ إعدادات التشغيل والاعتمادات",
      maintenance: "💾 صيانة النظام والنسخ الاحتياطي",
      profile: "👤 إعداد الحساب الشخصي"
    };

    subBar.innerHTML = `
      <div class="jad-subbar-top">
        <strong style="color:#0F294A; font-size:14.5px;">${secTitles[activeAdminSection] || ""}</strong>
        <button type="button" class="jad-back-btn" onclick="jadeOpenAdminSection('menu')">&#8594; قائمة الإعدادات</button>
      </div>
      <div class="jad-quick-tabs">
        <button type="button" class="jad-qtab ${activeAdminSection === "accounts" ? "active" : ""}" onclick="jadeOpenAdminSection('accounts')">👥 الحسابات (${st.techs.length + st.visitors.length})</button>
        <button type="button" class="jad-qtab ${activeAdminSection === "security" ? "active" : ""}" onclick="jadeOpenAdminSection('security')">🔐 الحماية</button>
        <button type="button" class="jad-qtab ${activeAdminSection === "operations" ? "active" : ""}" onclick="jadeOpenAdminSection('operations')">⚡ التشغيل والاعتمادات</button>
        <button type="button" class="jad-qtab ${activeAdminSection === "maintenance" ? "active" : ""}" onclick="jadeOpenAdminSection('maintenance')">💾 الصيانة والنسخ</button>
        <button type="button" class="jad-qtab ${activeAdminSection === "profile" ? "active" : ""}" onclick="jadeOpenAdminSection('profile')">👤 حسابي</button>
      </div>
    `;

    const onMenu = activeAdminSection === "menu";
    hubShell.style.display = onMenu ? "block" : "none";
    subBar.style.display = onMenu ? "none" : "block";

    Array.from(adminWs.children).forEach((ch) => {
      if (ch === hubShell || ch === subBar) return;
      const sec = ch.getAttribute("data-jade-adm-sec") || "operations";
      ch.style.display = (!onMenu && sec === activeAdminSection) ? "" : "none";
    });
  }

  window.__JADE_SYNC_ADMIN_HUB__ = organizeAdminWorkspaceHub;

  function renderMyPermissionsBanner(me) {
    const tabSet = document.getElementById("tab-settings");
    if (!tabSet || !me) return;
    let box = document.getElementById("jade-my-rbac-summary");
    if (!box) {
      box = document.createElement("div");
      box.id = "jade-my-rbac-summary";
      box.className = "card";
      box.style.cssText = "border:1px solid #CBD5E1; background:#F8FAFC; margin-bottom:12px; font-size:12.5px; direction:rtl;";
      tabSet.insertBefore(box, tabSet.firstChild);
    }
    if (me.role === "admin") {
      box.style.display = "none";
      const adminWs = document.getElementById("admin-workspace");
      renderMyProfileSettingsCard(adminWs || tabSet, null, me, true);
      if (adminWs) organizeAdminWorkspaceHub();
      return;
    }
    box.style.display = "";
    const perms = Array.isArray(me.permissions) ? me.permissions : [];
    const sc = me.scope || {};
    const scopeParts = [];
    if (sc.all_factory) scopeParts.push("المصنع بالكامل");
    if (Array.isArray(sc.transformers) && sc.transformers.length) scopeParts.push("محولات: TR " + sc.transformers.map(escHtml).join(", TR "));
    if (Array.isArray(sc.departments) && sc.departments.length) scopeParts.push("أقسام: " + sc.departments.map(escHtml).join("، "));
    if (Array.isArray(sc.halls) && sc.halls.length) scopeParts.push("صالات: " + sc.halls.map(escHtml).join("، "));
    if (Array.isArray(sc.floors) && sc.floors.length) scopeParts.push("أدوار: " + sc.floors.map(escHtml).join("، "));
    if (Array.isArray(sc.warehouses) && sc.warehouses.length) scopeParts.push("مخازن: " + sc.warehouses.map(escHtml).join("، "));
    if (Array.isArray(sc.panel_ids) && sc.panel_ids.length) scopeParts.push("لوحات: " + sc.panel_ids.map(escHtml).join("، "));

    const permBadges = perms.length
      ? perms.map((p) => `<span style="display:inline-block;background:#DBEAFE;color:#1E40AF;padding:2px 8px;border-radius:999px;margin:2px;font-weight:700;">${escHtml(PERM_LABELS_AR[p] || p)}</span>`).join("")
      : '<span style="color:#DC2626;font-weight:800;">لا توجد صلاحيات تعديل (وضع قراءة ومشاهدة فقط — جميع أزرار الإضافة والتعديل مخفية)</span>';

    box.innerHTML =
      `<div style="margin-bottom:4px;"><strong style="color:#0A4D9C;">👤 الحساب:</strong> ${escHtml(me.display_name || me.username)} (<code dir="ltr">@${escHtml(me.username)}</code> — ${me.role === "visitor" ? "👁️ زائر" : (me.is_supervisor ? "🛡️ مشرف" : "🔧 فني")})</div>` +
      `<div style="margin-bottom:4px;"><strong style="color:#0A4D9C;">📍 نطاق الوصول:</strong> ${scopeParts.length ? scopeParts.join(" | ") : '<span style="color:#DC2626;font-weight:800;">لا يوجد نطاق مخصص (محجوب)</span>'}</div>` +
      `<div><strong style="color:#0A4D9C;">🛡️ الصلاحيات المفعّلة (${perms.length} من 8):</strong><div style="margin-top:4px;">${permBadges}</div></div>`;
    renderMyProfileSettingsCard(tabSet, box, me);
    if (typeof window.jadeSyncOwnerAccountRoleBadgesV106 === 'function') { try { window.jadeSyncOwnerAccountRoleBadgesV106(me); } catch (_) {} }
  }

  let pendingAvatarDataUrl = null;
  function compressAvatarFileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = 160;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function renderMyProfileSettingsCard(targetParent, summaryBox, me, isAdminInsideHub) {
    if (!targetParent || !me) return;
    let card = document.getElementById("jade-my-profile-card");
    if (card && isAdminInsideHub && card.parentElement !== targetParent) {
      targetParent.appendChild(card);
      card.setAttribute("data-jade-adm-sec", "profile");
    }
    if (!card) {
      card = document.createElement("div");
      card.id = "jade-my-profile-card";
      card.className = "jad-prof-card";
      if (isAdminInsideHub) {
        card.setAttribute("data-jade-adm-sec", "profile");
        targetParent.appendChild(card);
      } else if (summaryBox && summaryBox.nextSibling) {
        targetParent.insertBefore(card, summaryBox.nextSibling);
      } else {
        targetParent.appendChild(card);
      }
      const dispName = String(me.display_name || me.full_name || me.username || "").trim();
      const recEmail = String(me.recovery_email || "").trim();
      const avUrl = String(me.avatar_data_url || "").trim();
      const initial = (dispName || "U").slice(0, 1).toUpperCase();

      card.innerHTML = `
        <div style="font-weight:900;font-size:14px;color:#0A4D9C;margin-bottom:10px;">👤 إعداد الحساب الشخصي</div>
        <div class="jad-prof-top">
          <div class="jad-prof-avatar" id="jad-prof-av-preview">
            ${avUrl ? `<img src="${escHtml(avUrl)}" alt="">` : escHtml(initial)}
          </div>
          <div style="flex:1;min-width:0;">
            <label for="jad-prof-av-input" class="btn btn-outline" style="padding:7px 12px;font-size:12px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              📷 اختيار / تغيير الصورة الشخصية
            </label>
            <input id="jad-prof-av-input" type="file" accept="image/*" style="display:none;">
            <div style="font-size:11px;color:#64748B;margin-top:4px;">تظهر الصورة بجانب اسم حسابك</div>
          </div>
        </div>
        <div class="jw-field" style="margin-bottom:8px;">
          <label class="jw-label">تعديل الاسم *</label>
          <input id="jad-prof-fullname" type="text" class="jw-inp" value="${escHtml(dispName)}" placeholder="الاسم الكامل">
        </div>
        <div class="jw-field" style="margin-bottom:10px;">
          <label class="jw-label">إيميل استعادة كلمة المرور</label>
          <input id="jad-prof-email" type="email" dir="ltr" class="jw-inp" value="${escHtml(recEmail)}" placeholder="name@example.com">
        </div>
        <button type="button" id="btn-jad-save-profile" class="btn btn-blue btn-block" style="padding:10px;font-weight:800;">
          💾 حفظ بيانات الحساب
        </button>
        <div id="jad-prof-msg" style="margin-top:7px;font-size:12px;font-weight:700;"></div>
      `;

      const avInput = document.getElementById("jad-prof-av-input");
      if (avInput) {
        avInput.onchange = async function () {
          const f = avInput.files && avInput.files[0];
          if (!f) return;
          try {
            pendingAvatarDataUrl = await compressAvatarFileToDataUrl(f);
            const prev = document.getElementById("jad-prof-av-preview");
            if (prev) prev.innerHTML = `<img src="${escHtml(pendingAvatarDataUrl)}" alt="">`;
          } catch (_) {}
        };
      }

      const saveBtn = document.getElementById("btn-jad-save-profile");
      if (saveBtn) {
        saveBtn.onclick = async function () {
          const msgEl = document.getElementById("jad-prof-msg");
          const fullName = (document.getElementById("jad-prof-fullname").value || "").trim();
          const recoveryEmail = (document.getElementById("jad-prof-email").value || "").trim();
          if (fullName.length < 2) {
            if (msgEl) { msgEl.style.color = "#DC2626"; msgEl.textContent = "يرجى إدخال اسم صحيح (حرفين على الأقل)."; }
            return;
          }
          saveBtn.disabled = true;
          try {
            const payload = { full_name: fullName, recovery_email: recoveryEmail };
            if (pendingAvatarDataUrl !== null) payload.avatar_data_url = pendingAvatarDataUrl;
            const res = await window.fetch("/api/auth/profile", {
              method: "POST",
              headers: authHeaders(),
              credentials: "include",
              body: JSON.stringify(payload),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              if (msgEl) { msgEl.style.color = "#DC2626"; msgEl.textContent = "تعذر الحفظ: " + (data.error || res.status); }
            } else {
              pendingAvatarDataUrl = null;
              if (msgEl) { msgEl.style.color = "#15803D"; msgEl.textContent = "✓ تم حفظ بيانات الحساب بنجاح"; }
              await syncMyPermissionsAndEnforceUi(true);
            }
          } catch (e) {
            if (msgEl) { msgEl.style.color = "#DC2626"; msgEl.textContent = "خطأ في الاتصال بالخادم"; }
          } finally {
            saveBtn.disabled = false;
          }
        };
      }
    }
  }

  // =========================================================================
  // 4. USER EDITOR MODAL & SEPARATED TECHNICIAN vs VISITOR RENDERER
  // =========================================================================
  function showTempPasswordModal(username, roleLabel, tempPw) {
    const old = document.getElementById("jad-temp-pw-modal");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.id = "jad-temp-pw-modal";
    wrap.className = "jad-pw-modal-backdrop";
    wrap.innerHTML = `
      <div class="jad-pw-modal-box">
        <h3 style="margin:0 0 6px 0; color:#0A4D9C; font-size:16px;">✅ بيانات الدخول المؤقتة للحساب</h3>
        <p style="margin:0 0 12px 0; font-size:12.5px; color:#475569;">انسخ كلمة المرور المؤقتة وسلمها للمستخدم (سيُطلب منه تغييرها تلقائياً عند أول دخول):</p>
        <div style="background:#F8FAFC; border:1.5px dashed #93C5FD; border-radius:12px; padding:12px; margin-bottom:14px; font-size:13px; line-height:1.8;">
          <div><strong>نوع الحساب:</strong> ${escHtml(roleLabel)}</div>
          <div><strong>اسم المستخدم:</strong> <code dir="ltr" style="font-weight:800;color:#0F294A;">${escHtml(username)}</code></div>
          <div><strong>كلمة المرور المؤقتة:</strong> <code dir="ltr" id="jad-generated-pw-txt" style="font-weight:900;color:#DC2626;font-size:14px;">${escHtml(tempPw)}</code></div>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-blue" style="flex:1;" id="btn-jad-copy-pw">📋 نسخ البيانات</button>
          <button type="button" class="btn btn-outline" id="btn-jad-close-pw">إغلاق</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    document.getElementById("btn-jad-close-pw").onclick = () => wrap.remove();
    document.getElementById("btn-jad-copy-pw").onclick = () => {
      const txt = `اسم المستخدم: ${username}\nكلمة المرور المؤقتة: ${tempPw}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => notify("✅ تم نسخ بيانات الحساب للحافظة")).catch(() => {});
      }
    };
  }

  function upgradeUserEditorModal() {
    const form = document.getElementById("form-user-editor");
    if (!form || form.__jadeRbacUpgraded) return;
    form.__jadeRbacUpgraded = true;

    form.setAttribute("novalidate", "novalidate");

    const dispInput = document.getElementById("ue-disp");
    if (dispInput && !document.getElementById("ue-edit-role-wrap")) {
      const roleWrap = document.createElement("div");
      roleWrap.id = "ue-edit-role-wrap";
      roleWrap.className = "form-group";
      roleWrap.innerHTML =
        '<label style="font-weight:800;color:#0A4D9C;">تصنيف الحساب (فني / زائر)</label>' +
        '<select id="ue-role-unified" class="inp">' +
        '  <option value="technician">🔧 حساب فني (Technician — بصلاحيات تشغيل وفحص قابلة للتخصيص)</option>' +
        '  <option value="visitor">👁️ حساب زائر (Visitor — مشاهدة وقراءة فقط بدون أي أزرار تعديل)</option>' +
        "</select>";
      dispInput.parentElement.insertAdjacentElement("afterend", roleWrap);

      // Hide legacy duplicate role select inside #ue-create-only-fields so there is only ONE clear role selector
      const origRole = document.getElementById("ue-role");
      if (origRole && origRole.parentElement) {
        origRole.parentElement.style.display = "none";
      }

      document.getElementById("ue-role-unified").addEventListener("change", function () {
        const r = this.value;
        if (origRole) origRole.value = r;
        const pBox = document.getElementById("ue-perms-box");
        const vNote = document.getElementById("ue-visitor-note");
        if (pBox) pBox.classList.toggle("hidden", r === "visitor");
        if (vNote) {
          vNote.textContent = "👁️ حساب الزائر مخصص للمشاهدة والمتابعة فقط — يتم إخفاء كافة أزرار الإضافة والتعديل والحذف تلقائياً.";
          vNote.classList.toggle("hidden", r !== "visitor");
        }
      });
    }

    const allBtn = form.querySelector('[onclick*="selectAllTechPerms"]');
    if (allBtn && !document.getElementById("btn-revoke-all-perms")) {
      allBtn.textContent = "✅ منح الكل";
      allBtn.onclick = function (ev) {
        if (ev) ev.preventDefault();
        document.querySelectorAll(".ue-perm-chk").forEach((c) => { c.checked = true; }); if (window.jadeSyncPermCardsUiV81) window.jadeSyncPermCardsUiV81();
      };
      const revBtn = document.createElement("button");
      revBtn.type = "button";
      revBtn.id = "btn-revoke-all-perms";
      revBtn.className = "btn btn-outline";
      revBtn.style.cssText = "padding:3px 8px; font-size:11px; border-color:#DC2626; color:#DC2626; margin-right:6px;";
      revBtn.textContent = "🚫 نزع الكل";
      revBtn.addEventListener("click", function () {
        document.querySelectorAll(".ue-perm-chk").forEach((c) => { c.checked = false; }); if (window.jadeSyncPermCardsUiV81) window.jadeSyncPermCardsUiV81();
      });
      allBtn.insertAdjacentElement("afterend", revBtn);
    }

    const scType = document.getElementById("ue-scope-type");
    if (scType && !scType.querySelector('option[value="transformer"]')) {
      const optTr = document.createElement("option");
      optTr.value = "transformer";
      optTr.textContent = "غرف محولات محددة (TR 1 - TR 6)";
      scType.insertBefore(optTr, scType.firstChild.nextSibling);

      const optNone = document.createElement("option");
      optNone.value = "none";
      optNone.textContent = "🚫 نزع النطاق بالكامل (حجب كل اللوحات والمحولات)";
      scType.appendChild(optNone);

      const trChecksBox = document.createElement("div");
      trChecksBox.id = "ue-tr-multi-box";
      trChecksBox.className = "hidden";
      trChecksBox.style.cssText = "display:none; flex-wrap:wrap; gap:6px; margin-top:8px;";
      trChecksBox.innerHTML = [1, 2, 3, 4, 5, 6].map((n) =>
        `<label class="check-chip" style="padding:4px 10px;border:1px solid #93C5FD;border-radius:8px;background:#EFF6FF;font-weight:700;cursor:pointer;">` +
        `<input type="checkbox" class="ue-tr-scope-chk" value="${n}"> TR ${n}</label>`
      ).join("");
      scType.parentElement.insertAdjacentElement("afterend", trChecksBox);

      scType.addEventListener("change", syncScopeInputsUi);
    }

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();

      const editId = (document.getElementById("ue-edit-id").value || "").trim();
      const dispName = (document.getElementById("ue-disp").value || "").trim();
      const pin = (document.getElementById("ue-admin-pin").value || "").trim();
      const roleUnified = document.getElementById("ue-role-unified");
      const origRole = document.getElementById("ue-role");
      const role = (roleUnified ? roleUnified.value : (origRole ? origRole.value : "technician")).trim();

      if (!dispName) {
        notify("يرجى إدخال الاسم المعروض للحساب", true);
        return;
      }
      if (!/^\d{4}$/.test(pin)) {
        notify("يرجى إدخال رمز PIN الأدمن المكون من 4 أرقام", true);
        return;
      }

      const perms = role === "technician"
        ? Array.from(document.querySelectorAll(".ue-perm-chk:checked")).map((c) => c.value)
        : [];

      const stype = document.getElementById("ue-scope-type").value;
      const scopes = [];
      if (stype === "all_factory") {
        scopes.push({ scope_type: "all_factory", scope_value: "*" });
      } else if (stype === "transformer") {
        const pickedTrs = Array.from(document.querySelectorAll(".ue-tr-scope-chk:checked")).map((c) => c.value);
        if (!pickedTrs.length) {
          notify("اختر محولاً واحداً على الأقل (TR 1 - TR 6) أو اختر نزع النطاق", true);
          return;
        }
        pickedTrs.forEach((tr) => scopes.push({ scope_type: "transformer", scope_value: String(tr) }));
      } else if (stype === "none") {
        // Empty scopes = revoke all panel visibility
      } else {
        const sval = (document.getElementById("ue-scope-val").value || "").trim();
        if (!sval) {
          notify("يرجى كتابة قيمة النطاق (اسم الصالة / القسم / كود اللوحة)", true);
          return;
        }
        scopes.push({ scope_type: stype, scope_value: sval });
      }

      try {
        let res;
        let createdUsername = "";
        if (!editId) {
          const uname = (document.getElementById("ue-username").value || "").trim();
          const tempPw = (document.getElementById("ue-temp-pw").value || "").trim();
          if (uname.length < 3) {
            notify("اسم المستخدم يجب أن يكون 3 حروف على الأقل", true);
            return;
          }
          if (tempPw && tempPw.length < 8) {
            notify("كلمة المرور المؤقتة يجب ألا تقل عن 8 خانات", true);
            return;
          }
          createdUsername = uname;
          res = await window.fetch("/api/admin/users", {
            method: "POST",
            headers: authHeaders(pin),
            body: JSON.stringify({
              username: uname,
              display_name: dispName,
              role: role,
              temp_password: tempPw || undefined,
              permissions: perms,
              scopes: scopes,
              admin_pin: pin
            })
          });
        } else {
          res = await window.fetch("/api/admin/users/" + encodeURIComponent(editId), {
            method: "PATCH",
            headers: authHeaders(pin),
            body: JSON.stringify({
              action: "update_access",
              display_name: dispName,
              role: role,
              permissions: perms,
              scopes: scopes,
              admin_pin: pin
            })
          });
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          notify("فشل حفظ الحساب: " + (data.error || res.status), true);
          return;
        }

        document.getElementById("ue-admin-pin").value = "";
        if (typeof window.closeModal === "function") {
          window.closeModal("modal-user-editor");
        } else {
          document.getElementById("modal-user-editor").classList.add("hidden");
        }

        if (!editId && data.temporary_password) {
          showTempPasswordModal(data.username || createdUsername, role === "visitor" ? "زائر (مشاهدة فقط)" : "فني", data.temporary_password);
        } else {
          notify(role === "visitor"
            ? "✅ تم حفظ إعدادات حساب الزائر ونطاق المشاهدة بنجاح"
            : "✅ تم حفظ صلاحيات ونطاق الفني بنجاح (" + perms.length + " صلاحيات)");
        }

        await refreshManagedUsersCards();
      } catch (err) {
        notify("خطأ اتصال بالسيرفر أثناء حفظ الحساب", true);
      }
    }, true);
  }

  function syncScopeInputsUi() {
    const scType = document.getElementById("ue-scope-type");
    const scVal = document.getElementById("ue-scope-val");
    const trBox = document.getElementById("ue-tr-multi-box");
    if (!scType) return;
    const v = scType.value;
    if (trBox) {
      trBox.style.display = v === "transformer" ? "flex" : "none";
      trBox.classList.toggle("hidden", v !== "transformer");
    }
    if (scVal) {
      const needText = !["all_factory", "transformer", "none"].includes(v);
      scVal.classList.toggle("hidden", !needText);
    }
  }

  async function refreshManagedUsersCards() {
    if (!RBAC.isAdmin()) return;
    const tk = getAuthToken();
    const listEl = document.getElementById("admin-users-list");
    if (!tk || !listEl) return;
    try {
      const res = await window.fetch("/api/admin/users", {
        headers: authHeaders(),
        _jadeRbacInternal: true
      });
      if (!res.ok) return;
      const d = await res.json();
      cachedManagedUsers = Array.isArray(d.users) ? d.users : [];
      organizeAdminWorkspaceHub();
      renderSeparatedAccountsWorkspace(listEl, cachedManagedUsers);
    } catch (_) {}
  }

  function renderPermChecksList(selectedSet) {
    if (typeof window.jadeRenderProPermsV81 === "function") {
      window.jadeRenderProPermsV81(selectedSet);
    }
  }

  window.jadeOpenCreateAccountByRole = function (initialRole) {
    openEnhancedEditorForUser(null, initialRole === "visitor" ? "visitor" : "technician");
  };

  function openEnhancedEditorForUser(u, forcedInitialRole) {
    if (!RBAC.isAdmin()) return;
    upgradeUserEditorModal();
    const modal = document.getElementById("modal-user-editor");
    if (modal) modal.classList.remove("hidden");

    const titleEl = document.getElementById("ue-modal-title");
    const createBox = document.getElementById("ue-create-only-fields");
    const editIdEl = document.getElementById("ue-edit-id");
    const dispEl = document.getElementById("ue-disp");
    const unameEl = document.getElementById("ue-username");
    const tempPwEl = document.getElementById("ue-temp-pw");
    const pinEl = document.getElementById("ue-admin-pin");
    const roleUnified = document.getElementById("ue-role-unified");
    const origRole = document.getElementById("ue-role");
    const scType = document.getElementById("ue-scope-type");
    const scVal = document.getElementById("ue-scope-val");
    const pBox = document.getElementById("ue-perms-box");
    const vNote = document.getElementById("ue-visitor-note");

    if (pinEl) pinEl.value = "";

    if (!u) {
      const initRole = forcedInitialRole === "visitor" ? "visitor" : "technician";
      if (titleEl) titleEl.textContent = initRole === "visitor" ? "👁️ إنشاء حساب زائر جديد (مشاهدة فقط)" : "🔧 إنشاء حساب فني جديد";
      if (editIdEl) editIdEl.value = "";
      if (createBox) createBox.classList.remove("hidden");
      if (unameEl) unameEl.value = "";
      if (tempPwEl) tempPwEl.value = "";
      if (dispEl) dispEl.value = "";
      if (roleUnified) roleUnified.value = initRole;
      if (origRole) origRole.value = initRole;
      if (pBox) pBox.classList.toggle("hidden", initRole === "visitor");
      if (vNote) {
        vNote.textContent = "👁️ حساب الزائر مخصص للمشاهدة والمتابعة فقط — يتم إخفاء كافة أزرار الإضافة والتعديل والحذف تلقائياً.";
        vNote.classList.toggle("hidden", initRole !== "visitor");
      }
      renderPermChecksList(initRole === "technician" ? new Set(ALL_PERMS) : new Set());
      if (scType) scType.value = "all_factory";
      if (scVal) scVal.value = "";
      document.querySelectorAll(".ue-tr-scope-chk").forEach((c) => { c.checked = false; });
      syncScopeInputsUi();
      return;
    }

    const r = forcedInitialRole || (u.role === "visitor" ? "visitor" : "technician");
    if (titleEl) {
      titleEl.textContent = r === "visitor"
        ? `👁️ إعدادات حساب الزائر (@${u.username})`
        : `🔧 إعدادات وصلاحيات الفني (@${u.username})`;
    }
    if (editIdEl) editIdEl.value = u.id;
    if (createBox) createBox.classList.add("hidden");
    if (dispEl) dispEl.value = u.display_name || u.username || "";
    if (roleUnified) roleUnified.value = r;
    if (origRole) origRole.value = r;
    if (pBox) pBox.classList.toggle("hidden", r === "visitor");
    if (vNote) {
      vNote.textContent = "👁️ حساب الزائر مخصص للمشاهدة والمتابعة فقط — يتم إخفاء كافة أزرار الإضافة والتعديل والحذف تلقائياً.";
      vNote.classList.toggle("hidden", r !== "visitor");
    }

    const uPerms = new Set(Array.isArray(u.permissions) ? u.permissions : []);
    renderPermChecksList(uPerms);

    const uScopes = Array.isArray(u.scopes) ? u.scopes : [];
    document.querySelectorAll(".ue-tr-scope-chk").forEach((c) => { c.checked = false; });
    if (!uScopes.length) {
      if (scType) scType.value = "none";
    } else if (uScopes.some((s) => s.scope_type === "all_factory")) {
      if (scType) scType.value = "all_factory";
    } else if (uScopes.some((s) => s.scope_type === "transformer")) {
      if (scType) scType.value = "transformer";
      const trSet = new Set(uScopes.filter((s) => s.scope_type === "transformer").map((s) => String(s.scope_value)));
      document.querySelectorAll(".ue-tr-scope-chk").forEach((c) => {
        c.checked = trSet.has(c.value);
      });
    } else {
      if (scType) scType.value = uScopes[0].scope_type;
      if (scVal) scVal.value = uScopes[0].scope_value || "";
    }
    syncScopeInputsUi();
  }

  async function quickInstantRevokeOrGrant(user, grantAll) {
    if (!user || !RBAC.isAdmin()) return;
    const pin = await window.askAdminPinModal(
      grantAll
        ? `أدخل رمز PIN الأدمن (4 أرقام) لمنح كل الصلاحيات الـ 7 للفني (${user.username}):`
        : `أدخل رمز PIN الأدمن (4 أرقام) لنزع كل الصلاحيات وإخفاء كافة أزرار التعديل فوراً من الفني (${user.username}):`
    );
    if (!pin || !/^\d{4}$/.test(pin.trim())) return;
    const newPerms = grantAll ? ALL_PERMS.slice() : [];
    const curScopes = (Array.isArray(user.scopes) && user.scopes.length)
      ? user.scopes
      : (grantAll ? [{ scope_type: "all_factory", scope_value: "*" }] : []);

    const res = await window.fetch("/api/admin/users/" + encodeURIComponent(user.id), {
      method: "PATCH",
      headers: authHeaders(pin.trim()),
      body: JSON.stringify({
        action: "update_access",
        display_name: user.display_name || user.username,
        role: "technician",
        permissions: newPerms,
        scopes: curScopes,
        admin_pin: pin.trim()
      })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      notify(grantAll ? `✅ تم منح كل الصلاحيات للفني ${user.username}` : `🚫 تم نزع كل الصلاحيات من الفني ${user.username} فوراً`);
      await refreshManagedUsersCards();
    } else {
      notify("فشل العملية: " + (d.error || res.status), true);
    }
  }

  async function quickToggleSupervisorTitle(user) {
    if (!user || !RBAC.isAdmin()) return;
    const nextSup = !Boolean(user.is_supervisor);
    const promptMsg = nextSup
      ? `أدخل رمز PIN الأدمن (4 أرقام) لترقية مسمى (${user.display_name || user.username}) إلى "مشرف"`
      : `أدخل رمز PIN الأدمن (4 أرقام) لإرجاع مسمى (${user.display_name || user.username}) إلى "فني"`;
    const pin = await window.askAdminPinModal(promptMsg);
    if (!pin || !/^\d{4}$/.test(pin.trim())) return;
    const res = await window.fetch("/api/admin/users/" + encodeURIComponent(user.id) + "/supervisor-title", {
      method: "POST",
      headers: authHeaders(pin.trim()),
      body: JSON.stringify({
        is_supervisor: nextSup,
        admin_pin: pin.trim()
      })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.ok) {
      notify(nextSup
        ? `🛡️ تمت ترقية مسمى الحساب (${user.display_name || user.username}) إلى مشرف`
        : `🔧 تم إرجاع مسمى الحساب (${user.display_name || user.username}) إلى فني`);
      await refreshManagedUsersCards();
    } else {
      notify("تعذر تحديث المسمى الوظيفي: " + (d.error || res.status), true);
    }
  }

  async function quickConvertRole(user, targetRole) {
    if (!user || !RBAC.isAdmin()) return;
    if (targetRole === "technician") {
      // Open editor pre-switched to Technician so Admin picks exact permissions right away!
      openEnhancedEditorForUser(user, "technician");
      notify("اختر الصلاحيات المراد منحها للفني ثم أدخل رمز PIN للحفظ");
      return;
    }
    const pin = await window.askAdminPinModal(`أدخل رمز PIN الأدمن (4 أرقام) لتحويل (${user.username}) إلى حساب زائر (مشاهدة فقط ونزع كافة صلاحيات التعديل):`);
    if (!pin || !/^\d{4}$/.test(pin.trim())) return;
    const curScopes = Array.isArray(user.scopes) ? user.scopes : [];
    const res = await window.fetch("/api/admin/users/" + encodeURIComponent(user.id), {
      method: "PATCH",
      headers: authHeaders(pin.trim()),
      body: JSON.stringify({
        action: "update_access",
        display_name: user.display_name || user.username,
        role: "visitor",
        permissions: [],
        scopes: curScopes,
        admin_pin: pin.trim()
      })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      notify(`👁️ تم تحويل الحساب ${user.username} إلى قسم الزوار (قراءة فقط)`);
      await refreshManagedUsersCards();
    } else {
      notify("تعذر تحويل نوع الحساب: " + (d.error || res.status), true);
    }
  }

  async function quickResetUserPassword(user) {
    if (!user || !RBAC.isAdmin()) return;
    const pin = await window.askAdminPinModal(`أدخل رمز PIN الأدمن (4 أرقام) لإصدار كلمة مرور مؤقتة جديدة للحساب (${user.username}):`);
    if (!pin || !/^\d{4}$/.test(pin.trim())) return;
    const res = await window.fetch("/api/admin/users/" + encodeURIComponent(user.id), {
      method: "PATCH",
      headers: authHeaders(pin.trim()),
      body: JSON.stringify({
        action: "reset_password",
        admin_pin: pin.trim()
      })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok && d.temporary_password) {
      showTempPasswordModal(
        user.username,
        user.role === "visitor" ? "زائر (مشاهدة فقط)" : "فني",
        d.temporary_password
      );
    } else {
      notify("فشل إعادة تعيين كلمة المرور: " + (d.error || res.status), true);
    }
  }

  async function quickSuspendOrActivate(user) {
    if (!user || !RBAC.isAdmin()) return;
    const act = user.status === "suspended" ? "reactivate" : "suspend";
    const pin = await window.askAdminPinModal(`أدخل رمز PIN الأدمن (4 أرقام) لتأكيد ${act === "suspend" ? "إيقاف" : "تفعيل"} الحساب (${user.username}):`);
    if (!pin || !/^\d{4}$/.test(pin.trim())) return;
    const res = await window.fetch("/api/admin/users/" + encodeURIComponent(user.id), {
      method: "PATCH",
      headers: authHeaders(pin.trim()),
      body: JSON.stringify({ action: act, admin_pin: pin.trim() })
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      notify(act === "suspend" ? `⏸️ تم إيقاف حساب ${user.username} وإنهاء جلسته فوراً` : `✅ تم إعادة تفعيل حساب ${user.username}`);
      await refreshManagedUsersCards();
    } else {
      notify("فشل العملية: " + (d.error || res.status), true);
    }
  }

  function formatScopesText(scopes, isAdm) {
    if (isAdm) return "المصنع بالكامل (Admin)";
    if (!Array.isArray(scopes) || !scopes.length) {
      return '<span style="color:#DC2626;font-weight:800;">🚫 بدون نطاق (محجوب)</span>';
    }
    return scopes.map((s) => {
      if (s.scope_type === "all_factory") return "المصنع بالكامل";
      if (s.scope_type === "transformer") return `محول TR ${escHtml(s.scope_value)}`;
      return `${escHtml(s.scope_type)}: ${escHtml(s.scope_value)}`;
    }).join(" ، ");
  }

  const expandedAccountIdsV84 = new Set();

  function ensureProAccStylesV84() {
    if (document.getElementById("jade-pro-acc-styles-v84")) return;
    const st = document.createElement("style");
    st.id = "jade-pro-acc-styles-v84";
    st.textContent = `
      .jad-role-tabs {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 7px !important;
      }
      @media (min-width: 520px) {
        .jad-role-tabs {
          grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
        }
      }
      .jad-role-tabs .jad-rtab {
        width: 100% !important;
        margin: 0 !important;
        text-align: center !important;
        justify-content: center !important;
        padding: 8px 6px !important;
        font-size: 12.2px !important;
      }
      .jad-rec-card {
        background: #FFFFFF;
        border: 1.5px solid #E2E8F0;
        border-radius: 14px;
        margin-bottom: 10px;
        overflow: hidden;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .jad-rec-card.is-open {
        border-color: #3B82F6;
        box-shadow: 0 4px 14px rgba(15, 41, 74, 0.08);
      }
      .jad-rec-card.is-sup { border-right: 4px solid #7C3AED; }
      .jad-rec-card.is-tech { border-right: 4px solid #005CE6; }
      .jad-rec-card.is-vis { border-right: 4px solid #0F766E; }
      .jad-rec-card.is-adm { border-right: 4px solid #1E3A8A; }
      .jad-rec-card.is-susp { border-right: 4px solid #DC2626; background: #FFFBFB; }
      .jad-rec-hdr {
        width: 100%;
        background: transparent;
        border: 0;
        padding: 11px 12px;
        display: flex;
        flex-direction: column;
        gap: 7px;
        cursor: pointer;
        text-align: right;
        direction: rtl;
      }
      .jad-rec-hdr:active { background: #F8FAFC; }
      .jad-rec-top-line {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: 100%;
      }
      .jad-rec-ident {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1;
        min-width: 0;
      }
      .jad-rec-avatar {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        font-weight: 900;
        flex-shrink: 0;
        overflow: hidden;
        border: 2px solid #E2E8F0;
        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
        position: relative;
      }
      .jad-rec-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .jad-rec-main {
        flex: 1;
        min-width: 0;
      }
      .jad-rec-name {
        font-size: 14px;
        font-weight: 900;
        color: #0F172A;
        line-height: 1.3;
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .jad-rec-handle {
        display: inline-block;
        margin-top: 2px;
        font-size: 11.3px;
        color: #0A4D9C;
        font-weight: 700;
        background: #F1F5F9;
        padding: 1px 7px;
        border-radius: 6px;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .jad-rec-sub-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 6px;
        width: 100%;
        padding: 5px 9px;
        background: #F8FAFC;
        border: 1px solid #EEF2F6;
        border-radius: 9px;
        font-size: 11.4px;
        color: #475569;
        font-weight: 800;
        box-sizing: border-box;
      }
      .jad-rec-chev {
        width: 26px;
        height: 26px;
        border-radius: 8px;
        background: #F1F5F9;
        color: #334155;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 900;
        flex-shrink: 0;
        transition: transform 0.16s ease, background 0.16s ease;
      }
      .jad-rec-card.is-open .jad-rec-chev {
        transform: rotate(180deg);
        background: #DBEAFE;
        color: #1D4ED8;
      }
      .jad-rec-body {
        display: none;
        padding: 0 12px 12px 12px;
        border-top: 1px solid #EEF2F6;
        background: #FAFBFD;
        direction: rtl;
      }
      .jad-rec-card.is-open .jad-rec-body { display: block; }
      .jad-rec-metrics {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-top: 10px;
      }
      .jad-rec-metric-box {
        background: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 10px;
        padding: 8px 10px;
      }
      .jad-rec-metric-lbl {
        font-size: 10.8px;
        color: #64748B;
        font-weight: 800;
        margin-bottom: 3px;
      }
      .jad-rec-metric-val {
        font-size: 12.2px;
        color: #0F172A;
        font-weight: 800;
        line-height: 1.35;
      }
      .jad-rec-perms-box {
        background: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 10px;
        padding: 9px 10px;
        margin-top: 8px;
      }
      .jad-rec-perm-list {
        display: grid;
        grid-template-columns: 1fr;
        gap: 5px;
        margin-top: 6px;
      }
      .jad-rec-perm-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 5px 8px;
        border-radius: 8px;
        background: #F8FAFC;
        border: 1px solid #E2E8F0;
        font-size: 12px;
        font-weight: 800;
        color: #0F294A;
      }
      .jad-rec-perm-num {
        width: 20px;
        height: 20px;
        border-radius: 6px;
        background: #005CE6;
        color: #FFFFFF;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 900;
        flex-shrink: 0;
      }
      .jad-rec-actions-wrap {
        margin-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .jad-rec-primary-btn {
        width: 100%;
        padding: 9px 12px !important;
        font-size: 12.5px !important;
        font-weight: 900 !important;
        border-radius: 10px !important;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .jad-rec-actions-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px;
      }
      .jad-rec-act-btn {
        width: 100%;
        padding: 7px 8px !important;
        font-size: 11.6px !important;
        font-weight: 800 !important;
        border-radius: 9px !important;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        margin: 0 !important;
      }
    `;
    document.head.appendChild(st);
  }

  window.jadeToggleAccRecordV84 = function (uid) {
    if (!uid) return;
    if (expandedAccountIdsV84.has(uid)) expandedAccountIdsV84.delete(uid);
    else expandedAccountIdsV84.add(uid);
    const card = document.querySelector('.jad-rec-card[data-acc-uid="' + uid + '"]');
    if (card) card.classList.toggle("is-open", expandedAccountIdsV84.has(uid));
  };

  function getSortedPermItemsV84(perms) {
    const raw = new Set(Array.isArray(perms) ? perms : []);
    if (raw.has("add_panel")) { raw.add("create_panel"); raw.add("edit_all_panels"); }
    if (raw.has("inspect_panel")) { raw.add("create_inspection"); raw.add("edit_inspection"); }
    if (raw.has("submit_readings") || raw.has("perform_maintenance")) { raw.add("create_inspection"); }
    return PERM_CATALOG_V81.filter((item) => raw.has(item.key));
  }

  function getPlainScopesSummaryV84(scopes, isAdm) {
    if (isAdm) return "المصنع بالكامل";
    if (!Array.isArray(scopes) || !scopes.length) return "بدون نطاق (محجوب)";
    const list = scopes.map((s) => {
      if (s.scope_type === "all_factory") return "المصنع بالكامل";
      if (s.scope_type === "transformer") return "TR " + s.scope_value;
      return s.scope_value || s.scope_type;
    });
    return list.length > 2 ? (list.slice(0, 2).join("، ") + " +" + (list.length - 2)) : list.join("، ");
  }

  function getInitialCharV84(u) {
    const s = String((u && (u.display_name || u.username)) || "U").trim();
    return s ? s.charAt(0).toUpperCase() : "U";
  }

  function renderAccountAvatarV85(u, bg, col, borderCol) {
    const ch = escHtml(getInitialCharV84(u));
    const explicitUrl = String((u && (u.avatar_url || u.avatar_data_url)) || "").trim();
    const fallbackApiUrl = (u && u.id) ? ("/api/auth/avatar/" + encodeURIComponent(u.id)) : "";
    const imgSrc = explicitUrl || fallbackApiUrl;
    const bdr = borderCol || "#CBD5E1";
    if (!imgSrc) {
      return `<span class="jad-rec-avatar" style="background:${bg};color:${col};border-color:${bdr};">${ch}</span>`;
    }
    return `<span class="jad-rec-avatar" style="background:${bg};color:${col};border-color:${bdr};">` +
      `<span class="jad-av-init">${ch}</span>` +
      `<img src="${escHtml(imgSrc)}" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" onload="if(this.previousElementSibling)this.previousElementSibling.style.display='none';" onerror="this.remove();">` +
    `</span>`;
  }

  function renderSingleTechnicianCard(u) {
    ensureProAccStylesV84();
    const isSusp = u.status === "suspended";
    const isSup = Boolean(u.is_supervisor);
    const isOpen = expandedAccountIdsV84.has(u.id);
    const sortedPerms = getSortedPermItemsV84(u.permissions);
    const pCount = sortedPerms.length;
    const shortScope = getPlainScopesSummaryV84(u.scopes, false);

    const roleClass = isSusp ? "is-susp" : (isSup ? "is-sup" : "is-tech");
    const avBg = isSusp ? "#FEE2E2" : (isSup ? "#EDE9FE" : "#DBEAFE");
    const avCol = isSusp ? "#B91C1C" : (isSup ? "#5B21B6" : "#1D4ED8");
    const avBdr = isSusp ? "#FCA5A5" : (isSup ? "#C4B5FD" : "#93C5FD");

    const badgeStyle = isSusp
      ? ""
      : (isSup ? "background:#EDE9FE;color:#5B21B6;border:1px solid #C4B5FD;" : "");
    const badgeLabel = (isSup ? "🛡️ مشرف" : "🔧 فني") + " • " + (isSusp ? "موقوف" : "نشط");

    const permsDetailHtml = pCount
      ? '<div class="jad-rec-perm-list">' + sortedPerms.map((it) =>
          '<div class="jad-rec-perm-row">' +
            '<span class="jad-rec-perm-num">' + it.num + '</span>' +
            '<span>' + escHtml(it.title) + '</span>' +
          '</div>'
        ).join("") + '</div>'
      : '<div style="margin-top:5px;font-size:11.8px;color:#D97706;font-weight:800;">⚠️ لا توجد صلاحيات تعديل مفعّلة حالياً (وضع مشاهدة فقط داخل النطاق)</div>';

    return `
      <div class="jad-rec-card ${roleClass} ${isOpen ? "is-open" : ""}" data-acc-uid="${escHtml(u.id)}">
        <button type="button" class="jad-rec-hdr" onclick="window.jadeToggleAccRecordV84('${escHtml(u.id)}')">
          <div class="jad-rec-top-line">
            <div class="jad-rec-ident">
              ${renderAccountAvatarV85(u, avBg, avCol, avBdr)}
              <div class="jad-rec-main">
                <span class="jad-rec-name">${escHtml(u.display_name || u.username)}</span>
                <code dir="ltr" class="jad-rec-handle">@${escHtml(u.username)}</code>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <span class="jad-pill ${isSusp ? "jad-pill-susp" : "jad-pill-tech"}" style="${badgeStyle}">${badgeLabel}</span>
              <span class="jad-rec-chev">&#9662;</span>
            </div>
          </div>
          <div class="jad-rec-sub-bar">
            <span>📍 النطاق: <strong style="color:#0F172A;">${escHtml(shortScope)}</strong></span>
            <span style="color:${pCount > 0 ? "#005CE6" : "#D97706"};">🛡️ ${pCount} من 8 صلاحيات</span>
          </div>
        </button>

        <div class="jad-rec-body">
          <div class="jad-rec-metrics">
            <div class="jad-rec-metric-box">
              <div class="jad-rec-metric-lbl">📍 نطاق العمل المسموح</div>
              <div class="jad-rec-metric-val">${formatScopesText(u.scopes, false)}</div>
            </div>
            <div class="jad-rec-metric-box">
              <div class="jad-rec-metric-lbl">🪪 التصنيف التشغيلي</div>
              <div class="jad-rec-metric-val" style="color:${isSup ? "#5B21B6" : "#0A4D9C"};">${isSup ? "مشرف ميداني" : "فني تشغيل وصيانة"} (${pCount} من 8)</div>
            </div>
          </div>

          <div class="jad-rec-perms-box">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:11.6px;font-weight:900;color:#0F294A;">🛡️ سجل الصلاحيات الممنوحة للحساب</span>
              <span style="font-size:11px;font-weight:800;color:#1D4ED8;background:#EFF6FF;padding:2px 8px;border-radius:999px;">${pCount} / 8 مفعّلة</span>
            </div>
            ${permsDetailHtml}
          </div>

          <div class="jad-rec-actions-wrap">
            <button type="button" class="btn btn-blue jad-rec-primary-btn j-rbac-edit" data-uid="${escHtml(u.id)}">
              🔑 تعديل الصلاحيات والنطاق
            </button>
            <div class="jad-rec-actions-grid">
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-grantall" data-uid="${escHtml(u.id)}" style="border-color:#16A34A;color:#15803D;background:#F0FDF4;">✅ منح الكل (8)</button>
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-revokeall" data-uid="${escHtml(u.id)}" style="border-color:#DC2626;color:#DC2626;background:#FEF2F2;">🚫 نزع الكل</button>
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-tosup" data-uid="${escHtml(u.id)}" style="border-color:${isSup ? "#64748B" : "#7C3AED"};color:${isSup ? "#334155" : "#6D28D9"};background:${isSup ? "#F8FAFC" : "#F5F3FF"};">${isSup ? "🔧 إرجاع لمسمى فني" : "🛡️ ترقية لمشرف"}</button>
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-pw" data-uid="${escHtml(u.id)}" style="border-color:#CBD5E1;color:#1E293B;background:#FFFFFF;">🔄 كلمة مرور جديدة</button>
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-tovis" data-uid="${escHtml(u.id)}" style="border-color:#0F766E;color:#0F766E;background:#F0FDFA;">👁️ تحويل لزائر</button>
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-susp" data-uid="${escHtml(u.id)}" style="border-color:${isSusp ? "#16A34A" : "#D97706"};color:${isSusp ? "#15803D" : "#B45309"};background:${isSusp ? "#F0FDF4" : "#FFFBEB"};">${isSusp ? "▶️ تفعيل الحساب" : "⏸️ إيقاف مؤقت"}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSingleVisitorCard(u) {
    ensureProAccStylesV84();
    const isSusp = u.status === "suspended";
    const isOpen = expandedAccountIdsV84.has(u.id);
    const shortScope = getPlainScopesSummaryV84(u.scopes, false);
    const avBg = isSusp ? "#FEE2E2" : "#CCFBF1";
    const avCol = isSusp ? "#B91C1C" : "#0F766E";
    const avBdr = isSusp ? "#FCA5A5" : "#5EEAD4";

    return `
      <div class="jad-rec-card ${isSusp ? "is-susp" : "is-vis"} ${isOpen ? "is-open" : ""}" data-acc-uid="${escHtml(u.id)}">
        <button type="button" class="jad-rec-hdr" onclick="window.jadeToggleAccRecordV84('${escHtml(u.id)}')">
          <div class="jad-rec-top-line">
            <div class="jad-rec-ident">
              ${renderAccountAvatarV85(u, avBg, avCol, avBdr)}
              <div class="jad-rec-main">
                <span class="jad-rec-name">${escHtml(u.display_name || u.username)}</span>
                <code dir="ltr" class="jad-rec-handle" style="color:#0F766E;">@${escHtml(u.username)}</code>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <span class="jad-pill ${isSusp ? "jad-pill-susp" : "jad-pill-vis"}">👁️ زائر • ${isSusp ? "موقوف" : "نشط"}</span>
              <span class="jad-rec-chev">&#9662;</span>
            </div>
          </div>
          <div class="jad-rec-sub-bar">
            <span>📍 النطاق: <strong style="color:#0F172A;">${escHtml(shortScope)}</strong></span>
            <span style="color:#0F766E;">🔒 مشاهدة فقط</span>
          </div>
        </button>

        <div class="jad-rec-body">
          <div class="jad-rec-metrics">
            <div class="jad-rec-metric-box">
              <div class="jad-rec-metric-lbl">📍 نطاق المشاهدة المسموح</div>
              <div class="jad-rec-metric-val">${formatScopesText(u.scopes, false)}</div>
            </div>
            <div class="jad-rec-metric-box">
              <div class="jad-rec-metric-lbl">🔒 مستوى الوصول</div>
              <div class="jad-rec-metric-val" style="color:#0F766E;">قراءة ومتابعة فقط (بدون تعديل)</div>
            </div>
          </div>

          <div class="jad-rec-actions-wrap">
            <button type="button" class="btn btn-blue jad-rec-primary-btn j-rbac-edit" data-uid="${escHtml(u.id)}" style="background:#0F766E;border-color:#0F766E;">
              📍 تعديل نطاق المشاهدة والبيانات
            </button>
            <div class="jad-rec-actions-grid">
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-totech" data-uid="${escHtml(u.id)}" style="border-color:#005CE6;color:#005CE6;background:#EFF6FF;">🔧 ترقية لحساب فني</button>
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-pw" data-uid="${escHtml(u.id)}" style="border-color:#CBD5E1;color:#1E293B;background:#FFFFFF;">🔄 كلمة مرور جديدة</button>
              <button type="button" class="btn btn-outline jad-rec-act-btn j-rbac-susp" data-uid="${escHtml(u.id)}" style="grid-column:span 2;border-color:${isSusp ? "#16A34A" : "#D97706"};color:${isSusp ? "#15803D" : "#B45309"};background:${isSusp ? "#F0FDF4" : "#FFFBEB"};">${isSusp ? "▶️ تفعيل حساب الزائر" : "⏸️ إيقاف حساب الزائر مؤقتاً"}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSingleAdminCard(u) {
    ensureProAccStylesV84();
    const isOpen = expandedAccountIdsV84.has(u.id);
    return `
      <div class="jad-rec-card is-adm ${isOpen ? "is-open" : ""}" data-acc-uid="${escHtml(u.id)}">
        <button type="button" class="jad-rec-hdr" onclick="window.jadeToggleAccRecordV84('${escHtml(u.id)}')">
          <div class="jad-rec-top-line">
            <div class="jad-rec-ident">
              ${renderAccountAvatarV85(u, "#1E3A8A", "#FFFFFF", "#93C5FD")}
              <div class="jad-rec-main">
                <span class="jad-rec-name">${escHtml(u.display_name || u.username)}</span>
                <code dir="ltr" class="jad-rec-handle">@${escHtml(u.username)}</code>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <span class="jad-pill jad-pill-tech">🛡️ مدير النظام • نشط</span>
              <span class="jad-rec-chev">&#9662;</span>
            </div>
          </div>
          <div class="jad-rec-sub-bar">
            <span>📍 النطاق: <strong style="color:#0F172A;">المصنع بالكامل</strong></span>
            <span style="color:#15803D;">🛡️ صلاحيات إدارية كاملة</span>
          </div>
        </button>

        <div class="jad-rec-body">
          <div class="jad-rec-metrics">
            <div class="jad-rec-metric-box">
              <div class="jad-rec-metric-lbl">📍 النطاق الإداري</div>
              <div class="jad-rec-metric-val">المصنع بالكامل (TR 1 - TR 6)</div>
            </div>
            <div class="jad-rec-metric-box">
              <div class="jad-rec-metric-lbl">🛡️ الصلاحيات الرقابية</div>
              <div class="jad-rec-metric-val" style="color:#15803D;">إدارة الحسابات والصلاحيات وحذف السجلات</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSeparatedAccountsWorkspace(container, users) {
    if (!RBAC.isAdmin()) {
      container.innerHTML = "";
      return;
    }
    const q = (accountsSearchQuery || "").trim().toLowerCase();
    const activeUsers = users.filter((u) => u.status !== "deleted");
    const matchFn = (u) => {
      if (!q) return true;
      return String(u.username || "").toLowerCase().includes(q) || String(u.display_name || "").toLowerCase().includes(q);
    };

    const allTechs = activeUsers.filter((u) => u.role === "technician");
    const allVis = activeUsers.filter((u) => u.role === "visitor");
    const allAdm = activeUsers.filter((u) => u.role === "admin");

    const techs = allTechs.filter(matchFn);
    const visitors = allVis.filter(matchFn);
    const admins = allAdm.filter(matchFn);

    let controlsHtml = `
      <div class="jad-acc-controls">
        <div class="jad-create-row">
          <button type="button" class="jad-btn-create-tech" onclick="jadeOpenCreateAccountByRole('technician')">🔧 + إنشاء حساب فني</button>
          <button type="button" class="jad-btn-create-vis" onclick="jadeOpenCreateAccountByRole('visitor')">👁️ + إنشاء حساب زائر</button>
        </div>
        <div class="jad-role-tabs">
          <button type="button" class="jad-rtab ${activeAccountsRoleFilter === "split" ? "active-all" : ""}" data-rflt="split">
            الكل مقسم (${allTechs.length + allVis.length})
          </button>
          <button type="button" class="jad-rtab ${activeAccountsRoleFilter === "technician" ? "active-tech" : ""}" data-rflt="technician">
            🔧 الفنيون (${allTechs.length})
          </button>
          <button type="button" class="jad-rtab ${activeAccountsRoleFilter === "visitor" ? "active-vis" : ""}" data-rflt="visitor">
            👁️ الزوار (${allVis.length})
          </button>
          <button type="button" class="jad-rtab ${activeAccountsRoleFilter === "admin" ? "active-adm" : ""}" data-rflt="admin">
            🛡️ المدير (${allAdm.length})
          </button>
        </div>
        <input type="search" id="jad-acc-search-inp" class="inp" style="background:#FFFFFF;" placeholder="🔍 بحث باسم الفني أو الزائر أو @username..." value="${escHtml(accountsSearchQuery)}">
      </div>
    `;

    let groupsHtml = "";

    if (activeAccountsRoleFilter === "split" || activeAccountsRoleFilter === "technician") {
      groupsHtml += `
        <div class="jad-group-box jad-group-tech">
          <div class="jad-group-hdr">
            <div>
              <strong style="color:#0A4D9C;font-size:14.2px;">🔧 قائمة حسابات الفنيين (${techs.length})</strong>
              <div style="font-size:11.5px;color:#475569;">حسابات العمل الميداني بصلاحيات مخصصة للفحص والصيانة واللوحات</div>
            </div>
            <span class="jad-pill jad-pill-tech">${techs.length} فني</span>
          </div>
          ${techs.length
            ? techs.map(renderSingleTechnicianCard).join("")
            : '<div style="text-align:center;padding:14px;color:#64748B;font-size:12.5px;background:#FFFFFF;border-radius:10px;">لا توجد حسابات فنيين مطابقة حالياً.</div>'}
        </div>
      `;
    }

    if (activeAccountsRoleFilter === "split" || activeAccountsRoleFilter === "visitor") {
      groupsHtml += `
        <div class="jad-group-box jad-group-vis">
          <div class="jad-group-hdr">
            <div>
              <strong style="color:#0F766E;font-size:14.2px;">👁️ قائمة حسابات الزوار (${visitors.length})</strong>
              <div style="font-size:11.5px;color:#475569;">حسابات المتابعة والمشاهدة فقط بدون أي صلاحية تعديل أو إضافة</div>
            </div>
            <span class="jad-pill jad-pill-vis">${visitors.length} زائر</span>
          </div>
          ${visitors.length
            ? visitors.map(renderSingleVisitorCard).join("")
            : '<div style="text-align:center;padding:14px;color:#64748B;font-size:12.5px;background:#FFFFFF;border-radius:10px;">لا توجد حسابات زوار مطابقة حالياً.</div>'}
        </div>
      `;
    }

    if (activeAccountsRoleFilter === "admin") {
      groupsHtml += `
        <div class="jad-group-box jad-group-adm">
          <div class="jad-group-hdr">
            <strong style="color:#1E40AF;font-size:14.2px;">🛡️ حساب مدير النظام (${admins.length})</strong>
          </div>
          ${admins.map(renderSingleAdminCard).join("")}
        </div>
      `;
    }

    container.innerHTML = controlsHtml + groupsHtml;

    // Bind filter tabs & search input preserving focus cleanly
    container.querySelectorAll(".jad-rtab").forEach((tabBtn) => {
      tabBtn.onclick = () => {
        activeAccountsRoleFilter = tabBtn.getAttribute("data-rflt") || "split";
        renderSeparatedAccountsWorkspace(container, cachedManagedUsers);
      };
    });

    const searchInp = document.getElementById("jad-acc-search-inp");
    if (searchInp) {
      searchInp.addEventListener("input", function () {
        const pos = this.selectionStart;
        accountsSearchQuery = this.value;
        renderSeparatedAccountsWorkspace(container, cachedManagedUsers);
        const freshInp = document.getElementById("jad-acc-search-inp");
        if (freshInp) {
          freshInp.focus();
          try { freshInp.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    // Bind per-card action buttons
    container.querySelectorAll(".j-rbac-edit").forEach((b) => {
      b.onclick = () => openEnhancedEditorForUser(cachedManagedUsers.find((x) => x.id === b.dataset.uid));
    });
    container.querySelectorAll(".j-rbac-grantall").forEach((b) => {
      b.onclick = () => quickInstantRevokeOrGrant(cachedManagedUsers.find((x) => x.id === b.dataset.uid), true);
    });
    container.querySelectorAll(".j-rbac-revokeall").forEach((b) => {
      b.onclick = () => quickInstantRevokeOrGrant(cachedManagedUsers.find((x) => x.id === b.dataset.uid), false);
    });
    container.querySelectorAll(".j-rbac-tosup").forEach((b) => {
      b.onclick = () => quickToggleSupervisorTitle(cachedManagedUsers.find((x) => x.id === b.dataset.uid));
    });
    container.querySelectorAll(".j-rbac-tovis").forEach((b) => {
      b.onclick = () => quickConvertRole(cachedManagedUsers.find((x) => x.id === b.dataset.uid), "visitor");
    });
    container.querySelectorAll(".j-rbac-totech").forEach((b) => {
      b.onclick = () => quickConvertRole(cachedManagedUsers.find((x) => x.id === b.dataset.uid), "technician");
    });
    container.querySelectorAll(".j-rbac-pw").forEach((b) => {
      b.onclick = () => quickResetUserPassword(cachedManagedUsers.find((x) => x.id === b.dataset.uid));
    });
    container.querySelectorAll(".j-rbac-susp").forEach((b) => {
      b.onclick = () => quickSuspendOrActivate(cachedManagedUsers.find((x) => x.id === b.dataset.uid));
    });
  }

  // Watch API traffic to keep permissions, accounts & hub counters live
  const prevFetch = window.fetch;
  window.fetch = async function (input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
    const isInternal = Boolean(init && init._jadeRbacInternal);
    const resp = await prevFetch.call(this, input, init);

    if (!isInternal && resp && resp.ok) {
      if (urlStr.includes("/api/auth/logout")) {
        syncAppStateMe(null);
        activeAdminSection = "menu";
        applyAllScreensRbac(null);
        const listEl = document.getElementById("admin-users-list");
        if (listEl) listEl.innerHTML = "";
      } else if (urlStr.includes("/api/auth/login")) {
        activeAdminSection = "menu";
        setTimeout(() => { syncMyPermissionsAndEnforceUi(true); }, 90);
      } else if (urlStr.includes("/api/auth/me")) {
        resp.clone().json().then((meObj) => {
          if (meObj && meObj.role) {
            const prev = window.__JADE_LAST_RBAC_STAMP__ || "";
            syncAppStateMe(meObj);
            const nxt = RBAC.stamp();
            window.__JADE_LAST_RBAC_STAMP__ = nxt;
            applyAllScreensRbac(meObj);
            renderMyPermissionsBanner(meObj);
            if (prev !== nxt && typeof window.__JW_REFRESH_4CARDS__ === "function") {
              window.__JW_REFRESH_4CARDS__();
            }
          }
        }).catch(() => {});
      } else if (urlStr.includes("/api/panels")) {
        setTimeout(() => { syncMyPermissionsAndEnforceUi(false); }, 60);
      } else if (/\/api\/admin\/users(?:\?|$)/.test(urlStr) && (!init || !init.method || init.method.toUpperCase() === "GET")) {
        resp.clone().json().then((d) => {
          if (d && Array.isArray(d.users)) {
            cachedManagedUsers = d.users;
            setTimeout(() => {
              organizeAdminWorkspaceHub();
              const listEl = document.getElementById("admin-users-list");
              if (listEl) renderSeparatedAccountsWorkspace(listEl, cachedManagedUsers);
            }, 60);
          }
        }).catch(() => {});
      }
    }

    if (resp && resp.status === 403 && urlStr.includes("/api/") && !urlStr.includes("/api/admin/")) {
      resp.clone().json().then((d) => {
        if (d && (d.error === "permission_denied" || d.error === "outside_access_scope" || d.error === "visitor_read_only")) {
          notify("🔒 هذه العملية خارج صلاحيات أو نطاق حسابك الحالي", true);
          syncMyPermissionsAndEnforceUi(true);
        }
      }).catch(() => {});
    }
    return resp;
  };

  function hookNavigationForLiveRbac() {
    ["switchTab", "openPanelDetail", "openPanelHubSection", "openTransformerRoomModal"].forEach((fnName) => {
      const orig = window[fnName];
      if (typeof orig === "function" && !orig.__jadeRbacHooked) {
        const wrapped = function () {
          if (fnName === "openTransformerRoomModal" && arguments.length > 0) {
            const trNum = arguments[0];
            if (!RBAC.allowsTr(trNum)) {
              notify("🔒 غرفة المحول TR " + trNum + " خارج نطاق صلاحيات حسابك", true);
              return;
            }
          }
          const out = orig.apply(this, arguments);
          setTimeout(() => {
            applyAllScreensRbac(getCurrentMe());
            syncMyPermissionsAndEnforceUi(false);
          }, 40);
          return out;
        };
        wrapped.__jadeRbacHooked = true;
        window[fnName] = wrapped;
      }
    });

    if (typeof window.handlePendingBannerClick === "function" && !window.handlePendingBannerClick.__jadeHubHooked) {
      const origPending = window.handlePendingBannerClick;
      const wrappedPending = function () {
        if (!RBAC.isAdmin()) return;
        const r = origPending.apply(this, arguments);
        window.jadeOpenAdminSection("operations");
        return r;
      };
      wrappedPending.__jadeHubHooked = true;
      window.handlePendingBannerClick = wrappedPending;
    }

    if (typeof window.openUserEditorModal === "function" && !window.openUserEditorModal.__jadeWrapped) {
      const wrapped = function (uid) {
        const u = uid ? cachedManagedUsers.find((x) => x.id === uid) : null;
        openEnhancedEditorForUser(u || null);
      };
      wrapped.__jadeWrapped = true;
      window.openUserEditorModal = wrapped;
    }

    ["btn-home-create-acc", "btn-set-create-acc"].forEach((id) => {
      const el = document.getElementById(id);
      if (el && !el.__jHooked) {
        el.__jHooked = true;
        el.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          openEnhancedEditorForUser(null, "technician");
        }, true);
      }
    });

    const homeManageBtn = document.getElementById("btn-home-manage-acc");
    if (homeManageBtn && !homeManageBtn.__jManageHooked) {
      homeManageBtn.__jManageHooked = true;
      homeManageBtn.addEventListener("click", () => {
        setTimeout(() => { window.jadeOpenAdminSection("accounts"); }, 60);
      });
    }
  }

  let domScrubTimer = null;
  const domObs = new MutationObserver(() => {
    clearTimeout(domScrubTimer);
    domScrubTimer = setTimeout(() => {
      scrubDomElementsByScopeAndRole();
    }, 80);
  });

  function hideRequestedHomeCards() {
    try {
      const home = document.getElementById("tab-home");
      if (!home) return;
      home.querySelectorAll(".hero-banner, #home-admin-accounts-card, #home-admin-card, .shortcut-card").forEach((el) => {
        el.classList.add("hidden");
        el.style.setProperty("display", "none", "important");
      });
      home.querySelectorAll(".grid-2").forEach((g) => {
        if (g.querySelector(".shortcut-card")) {
          g.id = "home-power-shortcuts-grid";
          g.classList.add("hidden");
          g.style.setProperty("display", "none", "important");
        }
      });
    } catch (_) {}
  }

  function purgeLegacyUiArtifacts() {
    try {
      hideRequestedHomeCards();
      ["jade-splash", "jade-splash-overlay"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.remove();
      });
      document.querySelectorAll('link[href*="jade_design_v24.css"]').forEach((el) => el.remove());
      document.querySelectorAll(".jade-home-top-banner").forEach((el) => el.remove());
      /* [v114] Cache lifecycle is managed exclusively by /sw.js */
      if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === "function") {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.update().catch(() => {}));
        }).catch(() => {});
      }
    } catch (_) {}
  }

  function boot() {
    purgeLegacyUiArtifacts();
    injectAdminHubStaticStyles();
    upgradeUserEditorModal();
    hookNavigationForLiveRbac();
    syncMyPermissionsAndEnforceUi(true);
    setTimeout(() => {
      organizeAdminWorkspaceHub();
      refreshManagedUsersCards();
    }, 550);
    if (document.body && !document.body.__jadeRbacObserved) {
      document.body.__jadeRbacObserved = true;
      domObs.observe(document.body, { childList: true, subtree: true });
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      syncMyPermissionsAndEnforceUi(true);
    }
  });

  document.addEventListener("DOMContentLoaded", boot);
  setTimeout(boot, 450);

  // === JADE_UNIFIED_ADD_PANEL_AND_TREE_PERM_V67 ===
  function syncUnifiedAddPanelTreeI18nV67() {
    if (window.JADE_I18N) {
      if (window.JADE_I18N.ar) window.JADE_I18N.ar.perm_add_panel = "إضافة لوحة جديدة وإدارة مخطط مسار المحول";
      if (window.JADE_I18N.en) window.JADE_I18N.en.perm_add_panel = "Add New Panel & Manage Transformer Path Diagram";
      if (window.JADE_I18N.tr) window.JADE_I18N.tr.perm_add_panel = "Yeni Pano Ekleme ve Trafo Hat Ağacı Yönetimi";
    }
  }
  syncUnifiedAddPanelTreeI18nV67();

  window.jadeCanManageTrTree = function (trNum) {
    return RBAC.canTree(trNum);
  };
  window.__jadeCanEditSldV58 = function () {
    var trNum = null;
    if (typeof window.__jadeGetSldBusbarStateV58 === "function") {
      try {
        var info = window.__jadeGetSldBusbarStateV58();
        if (info && info.trNum) trNum = info.trNum;
      } catch (_e) {}
    }
    return RBAC.canTree(trNum);
  };

})();
