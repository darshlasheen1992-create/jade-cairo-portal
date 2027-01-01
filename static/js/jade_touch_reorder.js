/* JADE TEXTILE EGYPT PANELS - Smooth 60fps Mobile Touch Drag-and-Drop + Multi-Photo Lightbox */
(function () {
  "use strict";

  function injectStyles() {
    if (document.getElementById("jade-touch-reorder-css")) {
      document.getElementById("jade-touch-reorder-css").remove();
    }
    const st = document.createElement("style");
    st.id = "jade-touch-reorder-css";
    st.textContent = `
      .jw-step-slot, .jw-path-slot {
        position: relative;
        transition: transform 170ms cubic-bezier(0.2, 0, 0, 1);
        will-change: transform;
      }
      .jw-step-slot.jw-dragging, .jw-path-slot.jw-dragging {
        transition: none !important;
        z-index: 80 !important;
      }
      .jw-step-slot.jw-dragging .jw-timeline-step,
      .jw-path-slot.jw-dragging > .jw-card,
      .jw-path-slot.jw-dragging {
        box-shadow: 0 16px 34px rgba(10, 77, 156, 0.28) !important;
        border: 2px solid #0A4D9C !important;
        background: #F8FBFF !important;
      }
      .jw-step-hdr {
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        cursor: grab;
      }
      .jw-drag-handle {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 9px;
        border-radius: 999px;
        background: #EFF6FF;
        color: #0A4D9C;
        border: 1px solid #BFDBFE;
        font-size: 11.5px;
        font-weight: 800;
        cursor: grab;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .jw-drag-handle:active {
        cursor: grabbing;
        background: #DBEAFE;
      }
      .jw-move-quick-btn {
        width: 29px;
        height: 29px;
        border-radius: 8px;
        border: 1px solid #CBD5E1;
        background: #F8FAFC;
        color: #0A4D9C;
        font-size: 12px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .jw-move-quick-btn:disabled {
        opacity: 0.35;
        cursor: default;
      }
      @keyframes jwDropFlash {
        0%   { box-shadow: 0 0 0 3px rgba(243, 112, 33, 0.55); background: #FFF7ED; }
        100% { box-shadow: none; background: #FFFFFF; }
      }
      .jw-just-moved .jw-timeline-step, .jw-just-moved.jw-path-slot {
        animation: jwDropFlash 650ms ease-out;
      }

      /* === 4+ MULTI-PHOTO STEP GRID STYLES === */
      .jw-mp-section {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px dashed #E2E8F0;
        width: 100%;
        direction: rtl;
      }
      .jw-mp-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 7px;
        gap: 8px;
      }
      .jw-mp-title {
        font-size: 12px;
        font-weight: 800;
        color: #0A4D9C;
      }
      .jw-mp-add-btn {
        border: 1px solid #BFDBFE;
        background: #EFF6FF;
        color: #0A4D9C;
        border-radius: 8px;
        padding: 4px 10px;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
      }
      .jw-mp-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 7px;
      }
      @media (max-width: 360px) {
        .jw-mp-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .jw-mp-slot {
        position: relative;
        height: 72px;
        border-radius: 10px;
        overflow: hidden;
        border: 1.5px solid #CBD5E1;
        background: #F1F5F9;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .jw-mp-slot img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .jw-mp-slot.empty {
        border: 1.5px dashed #93C5FD;
        background: #F8FBFF;
        flex-direction: column;
        gap: 2px;
        color: #0A4D9C;
        font-size: 11px;
        font-weight: 700;
      }
      .jw-mp-badge {
        position: absolute;
        bottom: 3px;
        right: 3px;
        background: rgba(10, 77, 156, 0.86);
        color: #FFF;
        font-size: 10px;
        font-weight: 800;
        border-radius: 999px;
        min-width: 18px;
        height: 18px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0 4px;
        pointer-events: none;
      }
      .jw-mp-del {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 21px;
        height: 21px;
        border-radius: 50%;
        border: none;
        background: rgba(220, 38, 38, 0.9);
        color: #FFF;
        font-size: 12px;
        font-weight: 900;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 3;
      }
      .jw-mp-rep {
        position: absolute;
        bottom: 3px;
        left: 3px;
        width: 21px;
        height: 21px;
        border-radius: 50%;
        border: none;
        background: rgba(15, 23, 42, 0.72);
        color: #FFF;
        font-size: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 3;
      }
      /* Form preview container override when rendering multi-photo grid */
      #jw-step-form-prev.jw-mp-form-host {
        height: auto !important;
        min-height: 92px;
        padding: 8px;
        background: transparent !important;
        border: none !important;
        display: block !important;
      }
      /* Fullscreen Lightbox */
      #jw-mp-lightbox {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.93);
        z-index: 99999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 14px;
      }
      #jw-mp-lightbox img {
        max-width: 96vw;
        max-height: 78vh;
        border-radius: 12px;
        object-fit: contain;
        box-shadow: 0 12px 40px rgba(0,0,0,0.5);
      }
    `;
    document.head.appendChild(st);
  }

  // Lightbox gallery viewer for tapping any step photo
  window.jwOpenStepPhotoGallery = function (containerEl, startIdx) {
    if (!containerEl) return;
    const imgs = Array.from(containerEl.querySelectorAll("img")).filter((im) => im.getAttribute("src"));
    if (!imgs.length) return;
    let cur = Math.max(0, Math.min(startIdx || 0, imgs.length - 1));

    const old = document.getElementById("jw-mp-lightbox");
    if (old) old.remove();

    const modal = document.createElement("div");
    modal.id = "jw-mp-lightbox";
    modal.innerHTML =
      '<div style="width:100%;max-width:520px;display:flex;justify-content:space-between;align-items:center;color:#FFF;margin-bottom:10px;direction:rtl;">' +
      '  <span id="jw-lb-counter" style="font-weight:800;font-size:14px;"></span>' +
      '  <button type="button" id="jw-lb-close" style="background:#DC2626;color:#FFF;border:none;border-radius:8px;padding:6px 14px;font-weight:800;cursor:pointer;">إغلاق ✕</button>' +
      "</div>" +
      '<img id="jw-lb-img" src="" alt="">' +
      (imgs.length > 1
        ? '<div style="display:flex;gap:16px;margin-top:14px;">' +
          '  <button type="button" id="jw-lb-prev" style="background:#0A4D9C;color:#FFF;border:none;border-radius:10px;padding:8px 18px;font-weight:800;cursor:pointer;">◀ السابقة</button>' +
          '  <button type="button" id="jw-lb-next" style="background:#0A4D9C;color:#FFF;border:none;border-radius:10px;padding:8px 18px;font-weight:800;cursor:pointer;">التالية ▶</button>' +
          "</div>"
        : "");
    document.body.appendChild(modal);

    function sync() {
      document.getElementById("jw-lb-img").src = imgs[cur].src;
      document.getElementById("jw-lb-counter").textContent = "صورة " + (cur + 1) + " من " + imgs.length;
    }
    sync();

    document.getElementById("jw-lb-close").onclick = () => modal.remove();
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
    if (imgs.length > 1) {
      document.getElementById("jw-lb-prev").onclick = () => { cur = (cur - 1 + imgs.length) % imgs.length; sync(); };
      document.getElementById("jw-lb-next").onclick = () => { cur = (cur + 1) % imgs.length; sync(); };
    }
  };

  function getScrollParent(el) {
    let cur = el ? el.parentElement : null;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const style = window.getComputedStyle(cur);
      const oy = style.overflowY;
      if ((oy === "auto" || oy === "scroll" || oy === "overlay") && cur.scrollHeight > cur.clientHeight + 10) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  }

  function isInteractiveControl(target) {
    if (!target || !target.closest) return false;
    return Boolean(target.closest("button, input, select, textarea, a, label, .jw-mp-slot, .jw-slot-img-box, .jw-stacked-view-img, .jw-slot-photo-item"));
  }

  function attachSortableContainer(container, slotSelector, onReorder) {
    if (!container || container.__jadeSortableAttached) return;
    container.__jadeSortableAttached = true;

    let state = null;
    let holdTimer = null;
    let autoScrollRaf = null;

    function clearHold() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    }

    function stopAutoScroll() {
      if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
    }

    function updatePositions(clientY) {
      if (!state || !state.active) return;
      state.lastClientY = clientY;

      const scrollNow = state.scroller ? state.scroller.scrollTop : 0;
      const scrollDelta = scrollNow - state.startScrollTop;
      const dy = (clientY - state.startY) + scrollDelta;

      state.dragEl.style.transform = `translate3d(0, ${dy}px, 0) scale(1.015)`;

      const draggedCenter = state.rects[state.fromIdx].center + dy;
      let newTarget = state.fromIdx;

      for (let i = 0; i < state.rects.length; i++) {
        if (i < state.fromIdx && draggedCenter < state.rects[i].center) {
          newTarget = i;
          break;
        }
        if (i > state.fromIdx && draggedCenter > state.rects[i].center) {
          newTarget = i;
        }
      }

      state.toIdx = newTarget;
      const shiftAmount = state.rects[state.fromIdx].fullStep;

      state.slots.forEach((slot, idx) => {
        if (idx === state.fromIdx) return;
        let offset = 0;
        if (state.fromIdx < state.toIdx && idx > state.fromIdx && idx <= state.toIdx) {
          offset = -shiftAmount;
        } else if (state.fromIdx > state.toIdx && idx >= state.toIdx && idx < state.fromIdx) {
          offset = shiftAmount;
        }
        slot.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : "";
      });
    }

    function runAutoScrollLoop() {
      if (!state || !state.active) return;
      const sc = state.scroller;
      if (sc) {
        const scRect = (sc === document.documentElement || sc === document.body)
          ? { top: 0, bottom: window.innerHeight }
          : sc.getBoundingClientRect();
        const edge = 75;
        let speed = 0;
        if (state.lastClientY < scRect.top + edge) {
          speed = -Math.ceil(((scRect.top + edge - state.lastClientY) / edge) * 12);
        } else if (state.lastClientY > scRect.bottom - edge) {
          speed = Math.ceil(((state.lastClientY - (scRect.bottom - edge)) / edge) * 12);
        }
        if (speed !== 0) {
          const prev = sc.scrollTop;
          sc.scrollTop += speed;
          if (sc.scrollTop !== prev) {
            updatePositions(state.lastClientY);
          }
        }
      }
      autoScrollRaf = requestAnimationFrame(runAutoScrollLoop);
    }

    function activateDrag() {
      if (window.JADE_RBAC && !window.JADE_RBAC.canPanel()) { state = null; return; }
      if (!state || state.active) return;
      const slots = Array.from(container.querySelectorAll(slotSelector));
      if (slots.length < 2) {
        state = null;
        return;
      }
      const fromIdx = slots.indexOf(state.dragEl);
      if (fromIdx < 0) {
        state = null;
        return;
      }

      const scroller = getScrollParent(container);
      const rawRects = slots.map((el) => el.getBoundingClientRect());
      const rects = rawRects.map((r, i) => {
        let fullStep = r.height + 12;
        if (i + 1 < rawRects.length) {
          fullStep = Math.max(40, rawRects[i + 1].top - r.top);
        } else if (i > 0) {
          fullStep = Math.max(40, r.top - rawRects[i - 1].top);
        }
        return {
          top: r.top,
          height: r.height,
          center: r.top + r.height / 2,
          fullStep: fullStep
        };
      });

      state.active = true;
      state.slots = slots;
      state.fromIdx = fromIdx;
      state.toIdx = fromIdx;
      state.rects = rects;
      state.scroller = scroller;
      state.startScrollTop = scroller ? scroller.scrollTop : 0;

      state.dragEl.classList.add("jw-dragging");
      if (navigator.vibrate) {
        try { navigator.vibrate(22); } catch (_) {}
      }
      autoScrollRaf = requestAnimationFrame(runAutoScrollLoop);
    }

    function finishDrag(cancelled) {
      clearHold();
      stopAutoScroll();
      if (!state) return;
      const wasActive = state.active;
      const fromIdx = state.fromIdx;
      const toIdx = state.toIdx;
      const slots = state.slots || [];

      slots.forEach((s) => {
        s.classList.remove("jw-dragging");
        s.style.transform = "";
      });
      if (state.dragEl) {
        state.dragEl.classList.remove("jw-dragging");
        state.dragEl.style.transform = "";
      }
      state = null;

      if (wasActive && !cancelled && typeof fromIdx === "number" && typeof toIdx === "number" && fromIdx !== toIdx) {
        onReorder(fromIdx, toIdx);
      }
    }

    container.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) return;
      const target = e.target;
      const slot = target && target.closest ? target.closest(slotSelector) : null;
      if (!slot || !container.contains(slot)) return;

      const onHandle = Boolean(target.closest(".jw-drag-handle, .jw-step-hdr"));
      if (!onHandle && isInteractiveControl(target)) return;

      const t = e.touches[0];
      clearHold();
      state = {
        active: false,
        dragEl: slot,
        startX: t.clientX,
        startY: t.clientY,
        lastClientY: t.clientY
      };

      if (onHandle) {
        activateDrag();
      } else {
        holdTimer = setTimeout(activateDrag, 220);
      }
    }, { passive: true });

    container.addEventListener("touchmove", function (e) {
      if (!state) return;
      const t = e.touches[0];
      if (!t) return;
      if (!state.active) {
        if (Math.abs(t.clientY - state.startY) > 10 || Math.abs(t.clientX - state.startX) > 10) {
          clearHold();
          state = null;
        }
        return;
      }
      if (e.cancelable) e.preventDefault();
      updatePositions(t.clientY);
    }, { passive: false });

    container.addEventListener("touchend", function () {
      finishDrag(false);
    });

    container.addEventListener("touchcancel", function () {
      finishDrag(true);
    });

    container.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      const target = e.target;
      if (!target.closest(".jw-drag-handle, .jw-step-hdr")) return;
      if (isInteractiveControl(target)) return;
      const slot = target.closest(slotSelector);
      if (!slot) return;
      e.preventDefault();
      state = {
        active: false,
        dragEl: slot,
        startX: e.clientX,
        startY: e.clientY,
        lastClientY: e.clientY
      };
      activateDrag();

      function onMm(ev) {
        if (!state || !state.active) return;
        updatePositions(ev.clientY);
      }
      function onMu() {
        window.removeEventListener("mousemove", onMm);
        window.removeEventListener("mouseup", onMu);
        finishDrag(false);
      }
      window.addEventListener("mousemove", onMm);
      window.addEventListener("mouseup", onMu);
    });
  }

  function enhancePathsListDom() {
    if (window.JADE_RBAC && !window.JADE_RBAC.canPanel()) return;
    const delBtns = document.querySelectorAll('[onclick*="jwDeletePath("]');
    if (!delBtns.length) return;

    let pathsContainer = null;
    delBtns.forEach((btn) => {
      const m = (btn.getAttribute("onclick") || "").match(/jwDeletePath\(\s*(\d+)\s*\)/);
      if (!m) return;
      const idx = parseInt(m[1], 10);
      const card = btn.closest(".jw-card") || btn.parentElement;
      if (!card) return;
      card.classList.add("jw-path-slot");
      card.setAttribute("data-path-idx", String(idx));
      pathsContainer = card.parentElement;

      if (!card.querySelector(".jw-drag-handle")) {
        const hdr = card.querySelector(".jw-path-top") || card.firstElementChild;
        if (hdr) {
          const h = document.createElement("span");
          h.className = "jw-drag-handle";
          h.innerHTML = "&#8942;&#8942; اسحب";
          h.title = "اسحب بإصبعك لتغيير ترتيب المسار";
          hdr.insertBefore(h, hdr.firstChild);
        }
      }
    });

    if (pathsContainer) {
      attachSortableContainer(pathsContainer, ".jw-path-slot", function (fromIdx, toIdx) {
        if (typeof window.jwMovePath === "function") {
          window.jwMovePath(fromIdx, toIdx);
        }
      });
    }
  }

  function bindStepsTimeline() {
    const box = document.getElementById("jw-steps-timeline");
    if (box) {
      attachSortableContainer(box, ".jw-step-slot", function (fromIdx, toIdx) {
        if (typeof window.jwMoveStep === "function") {
          window.jwMoveStep(fromIdx, toIdx);
        }
      });
    }
    enhancePathsListDom();
  }

  injectStyles();
  document.addEventListener("DOMContentLoaded", bindStepsTimeline);
  const mo = new MutationObserver(() => {
    bindStepsTimeline();
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(bindStepsTimeline, 400);
})();
