/* JADE TEXTILE EGYPT PANELS - v70 Standard Panel Names & Sequential QR (001 LV PANEL) */
(function () {
  "use strict";

  window.JADE_STANDARD_PANEL_TYPES = [
    { code: "MDB",   ar: "لوحة توزيع رئيسية (MDB)",              en: "Main Distribution Board (MDB)",            tr: "Ana Dağıtım Panosu (MDB)" },
    { code: "ODP",   ar: "لوحة توزيع خارجية (ODP)",              en: "Outdoor Distribution Panel (ODP)",         tr: "Harici Dağıtım Panosu (ODP)" },
    { code: "EMDB",  ar: "لوحة طوارئ رئيسية (EMDB)",             en: "Emergency Main Distribution Board (EMDB)", tr: "Acil Durum Ana Dağıtım Panosu (EMDB)" },
    { code: "ATS",   ar: "لوحة تحويل أوتوماتيكي (ATS)",          en: "Automatic Transfer Switch (ATS)",          tr: "Otomatik Transfer Panosu (ATS)" },
    { code: "SYNC",  ar: "لوحة تزامن مولدات (SYNC)",             en: "Synchronization Panel (SYNC)",             tr: "Senkronizasyon Panosu (SYNC)" },
    { code: "SMDB",  ar: "لوحة توزيع فرعية رئيسية (SMDB)",       en: "Sub-Main Distribution Board (SMDB)",       tr: "Tali Ana Dağıtım Panosu (SMDB)" },
    { code: "DB",    ar: "لوحة توزيع فرعية / نهائية (DB/SDB)",   en: "Distribution Board (DB/SDB)",              tr: "Dağıtım Panosu (DB/SDB)" },
    { code: "LP_PP", ar: "لوحة إنارة / قوى (LP / PP)",           en: "Lighting / Power Panel (LP / PP)",         tr: "Aydınlatma / Güç Panosu (LP / PP)" },
    { code: "MCC",   ar: "لوحة تحكم محركات (MCC)",               en: "Motor Control Center (MCC)",               tr: "Motor Kontrol Panosu (MCC)" },
    { code: "APFC",  ar: "لوحة تحسين معامل القدرة (APFC)",       en: "Capacitor Bank / APFC",                    tr: "Kompanzasyon Panosu (APFC)" },
    { code: "UPS",   ar: "لوحة تغذية UPS",                       en: "UPS Distribution Panel",                   tr: "UPS Dağıtım Panosu" },
    { code: "HVAC",  ar: "لوحة تكييف وتهوية (HVAC)",             en: "HVAC Panel",                               tr: "İklimlendirme (HVAC) Panosu" },
    { code: "OTHER", ar: "أخرى (إدخال مخصص)",                   en: "Other (Custom)",                           tr: "Diğer (Özel)" }
  ];

  window.JADE_ALLOWED_ALERT_EVENTS = [
    "PANEL_CREATED",
    "PANEL_DELETED",
    "PANEL_PATH_UPDATED",
    "TRANSFORMER_DIAGRAM_UPDATED",
    "INSPECTION_OUT_OF_SPEC"
  ];

  function currentLang() {
    var lang = (document.documentElement.getAttribute("lang") || localStorage.getItem("jade_lang") || "ar").toLowerCase();
    if (lang.indexOf("tr") === 0) return "tr";
    if (lang.indexOf("en") === 0) return "en";
    return "ar";
  }

  function populatePanelTypeSelect(sel) {
    if (!sel || sel.dataset.jadeV70Bound === "1") return;
    var lang = currentLang();
    var prevVal = sel.value;
    sel.innerHTML = "";
    window.JADE_STANDARD_PANEL_TYPES.forEach(function (item) {
      var opt = document.createElement("option");
      opt.value = item.code;
      opt.textContent = item[lang] || item.ar;
      sel.appendChild(opt);
    });
    if (prevVal && Array.from(sel.options).some(function (o) { return o.value === prevVal; })) {
      sel.value = prevVal;
    } else {
      sel.value = "MDB";
    }
    sel.dataset.jadeV70Bound = "1";

    // Handle OTHER custom input visibility if present nearby
    sel.addEventListener("change", function () {
      var container = sel.closest("form, .modal, .wizard-step, .card, div") || document;
      var customWrap = container.querySelector("[data-custom-panel-type], #customPanelTypeWrap, #otherPanelTypeInput");
      if (customWrap) {
        customWrap.style.display = sel.value === "OTHER" ? "" : "none";
      }
    });
  }

  async function syncNextQrSerialIntoForm(root) {
    var scope = root || document;
    var qrInputs = scope.querySelectorAll(
      'input[name="qr_serial_code"], input[name="panel_code"], #wizPanelCode, #panelQrSerialInput, [data-jade-qr-serial]'
    );
    var qrImg = scope.querySelector("#wizQrPreviewImg, #panelQrPreviewImg, [data-jade-qr-preview]");
    if (!qrInputs.length && !qrImg) return;

    try {
      var resp = await fetch("/api/panels/next-qr-serial", { credentials: "same-origin" });
      if (!resp.ok) return;
      var data = await resp.json();
      if (!data || !data.ok) return;

      qrInputs.forEach(function (inp) {
        if (!inp.value || /^(PNL-|AUTO|NEW|$)/i.test(inp.value.trim())) {
          inp.value = data.qr_serial_code;
          inp.setAttribute("readonly", "readonly");
          inp.dataset.qrSerialLocked = "1";
        }
      });
      if (qrImg && data.qr_image) {
        qrImg.src = data.qr_image;
        qrImg.style.display = "inline-block";
      }
      var badge = scope.querySelector("[data-jade-qr-serial-label], #wizQrSerialLabel");
      if (badge) badge.textContent = data.qr_serial_code;
    } catch (err) {
      console.warn("v70 QR serial fetch skipped:", err);
    }
  }

  function scanAndUpgradeDom() {
    var selectors = [
      'select[name="panel_type"]',
      'select[name="panel_category"]',
      '#wizPanelType',
      '#panelTypeSelect',
      '#createPanelType',
      'select[data-jade-panel-type]'
    ];
    document.querySelectorAll(selectors.join(",")).forEach(populatePanelTypeSelect);
    syncNextQrSerialIntoForm(document);
  }

  window.jadeV70SyncQrSerial = syncNextQrSerialIntoForm;
  window.jadeV70UpgradePanelTypes = scanAndUpgradeDom;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scanAndUpgradeDom);
  } else {
    scanAndUpgradeDom();
  }

  // Watch dynamic modals / wizard steps cleanly (lightweight observer)
  var debounceTimer = null;
  var obs = new MutationObserver(function () {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(scanAndUpgradeDom, 180);
  });
  if (document.documentElement) {
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  // fetch_interceptor_v70: ensure new panel creation from UI carries sequential LV PANEL QR & standard category
  var _origFetch = window.fetch;
  if (_origFetch && !window.__jadeV70FetchWrapped) {
    window.__jadeV70FetchWrapped = true;
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : (input && input.url) || "";
        var method = ((init && init.method) || "GET").toUpperCase();
        if (method === "POST" && /\/api\/panels\/?$/.test(url.split("?")[0]) && init && typeof init.body === "string") {
          var bodyObj = JSON.parse(init.body);
          if (!bodyObj.panel_code || /^(AUTO|NEW|PNL-AUTO)$/i.test(String(bodyObj.panel_code).trim())) {
            bodyObj.panel_code = "AUTO_LV_PANEL";
          }
          init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
        }
      } catch (_e) {}
      return _origFetch.call(this, input, init);
    };
  }

})();
