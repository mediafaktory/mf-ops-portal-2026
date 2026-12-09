// =========================================================================
// 16. v5.7 STORE ENQUIRIES: "Lost" with a reason, and plain-language lead temperature
//  - Won / Billed: they bought from us.
//  - Closed: finished, or the talk is paused and they may come back later.
//  - Lost: they bought somewhere else because of something on our side. A reason is kept.
// =========================================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => (typeof escapeHtml === "function" ? escapeHtml(v) : String(v == null ? "" : v));

  const LOST_REASONS = [
    "Our price was higher",
    "Delivery / build time too long",
    "Item not in stock with us",
    "We were slow to reply or follow up",
    "Wanted a brand or model we don't sell",
    "Didn't trust us / went to a known shop",
    "Other"
  ];
  window.MF_LOST_REASONS = LOST_REASONS;

  // ---- Temperature: a word, a colour and what it means --------------------
  const TEMPS = {
    Hot: { label: "Hot", meaning: "Buying this week", cls: "mf-temp-hot", stripe: "#ef4444" },
    Warm: { label: "Warm", meaning: "Interested, comparing", cls: "mf-temp-warm", stripe: "#f59e0b" },
    Cold: { label: "Cold", meaning: "Just asking", cls: "mf-temp-cold", stripe: "#38bdf8" }
  };
  window.mfTempPill = function (t, long) {
    const x = TEMPS[t];
    if (!x) return `<span class="mf-temp mf-temp-none" title="Not assessed yet">Not assessed</span>`;
    return `<span class="mf-temp ${x.cls}" title="${esc(x.label)}: ${esc(x.meaning)}"><span class="mf-temp-dot"></span>${esc(x.label)}${long ? ` · <span class="font-normal">${esc(x.meaning)}</span>` : `<span class="mf-temp-sub"> · ${esc(x.meaning)}</span>`}</span>`;
  };
  window.mfTempStripe = function (e) {
    const closed = ["Closed", "Won / Billed", "Lost"].includes(e.status);
    const x = TEMPS[e.leadTemp];
    return !closed && x ? `box-shadow: inset 4px 0 0 ${x.stripe};` : "";
  };
  function drawPicker() {
    const box = $("enqTempPicker"), sel = $("enqTempInput");
    if (!box || !sel) return;
    box.innerHTML = Object.keys(TEMPS).map(k => {
      const x = TEMPS[k];
      return `<button type="button" role="radio" aria-checked="${sel.value === k}" title="${x.meaning}" class="mf-temp-opt ${x.cls}" onclick="mfPickTemp('${k}')"><b><span class="mf-temp-dot"></span>${x.label}</b></button>`;
    }).join("") + `<div class="mf-temp-legend">${Object.values(TEMPS).map(x => `<span class="${x.cls}"><b>${x.label}</b>: ${x.meaning.toLowerCase()}</span>`).join(" · ")}</div>`;
  }
  window.mfPickTemp = function (k) { const sel = $("enqTempInput"); if (sel) { sel.value = k; drawPicker(); } };

  // ---- The enquiry form: show the Lost fields when the status is Lost -----
  function fillReasons(cur) {
    const s = $("enqLostReasonInput");
    if (!s) return;
    const opts = [["", "— choose —"], ...LOST_REASONS.map(r => [r, r]), ...(cur && !LOST_REASONS.includes(cur) ? [[cur, cur]] : [])];
    s.innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}" ${v === (cur || "") ? "selected" : ""}>${esc(l)}</option>`).join("");
  }
  function toggleLost() {
    const st = $("enqStatusInput"), box = $("enqLostBox");
    if (st && box) box.classList.toggle("hidden", st.value !== "Lost");
  }
  window.mfEnqFormSync = function (e) {
    e = e || {};
    fillReasons(e.lostReason || "");
    if ($("enqLostToInput")) $("enqLostToInput").value = e.lostTo || "";
    toggleLost();
    drawPicker();
  };
  document.addEventListener("change", (ev) => { if (ev.target && ev.target.id === "enqStatusInput") toggleLost(); });

  // ---- Quick "Lost" from a list row asks for the reason first -------------
  function lostDialog(e, done) {
    let dlg = $("mfLostDialog");
    if (!dlg) {
      dlg = document.createElement("div");
      dlg.id = "mfLostDialog";
      dlg.className = "fixed inset-0 z-[80] hidden items-center justify-center bg-black/60 p-4";
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = `<div class="w-full max-w-md bg-surface border border-line rounded-2xl p-4 space-y-3 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="mfLostTitle">
      <div id="mfLostTitle" class="text-base font-bold text-white">Mark as lost: ${esc(e.customer || e.phone || "enquiry")}</div>
      <p class="text-[12.5px] text-slate-400">They bought somewhere else. What made us lose it?</p>
      <div class="grid gap-1.5" id="mfLostOpts">${LOST_REASONS.map((r, i) => `<label class="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-inset border border-line cursor-pointer text-[13px] text-slate-200"><input type="radio" name="mfLostR" value="${esc(r)}" ${e.lostReason === r ? "checked" : ""} class="accent-red-500">${esc(r)}</label>`).join("")}</div>
      <input id="mfLostTo" type="text" value="${esc(e.lostTo || "")}" placeholder="Bought from (shop or website, optional)" class="w-full bg-inset border border-line rounded-xl px-2.5 py-2 text-white outline-none text-[13px]">
      <input id="mfLostNote" type="text" placeholder="Anything to remember (optional, goes into notes)" class="w-full bg-inset border border-line rounded-xl px-2.5 py-2 text-white outline-none text-[13px]">
      <div class="flex justify-end gap-2"><button type="button" id="mfLostCancel" class="mf-btn mf-btn-ghost">Cancel</button><button type="button" id="mfLostOk" class="mf-btn mf-btn-primary">Mark lost</button></div>
    </div>`;
    dlg.classList.remove("hidden"); dlg.classList.add("flex");
    const close = () => { dlg.classList.add("hidden"); dlg.classList.remove("flex"); };
    $("mfLostCancel").onclick = () => { close(); done(null); };
    $("mfLostOk").onclick = () => {
      const r = (dlg.querySelector('input[name="mfLostR"]:checked') || {}).value;
      if (!r) { showToast("Choose why it was lost.", "amber"); return; }
      close(); done({ reason: r, to: $("mfLostTo").value.trim(), note: $("mfLostNote").value.trim() });
    };
  }
  const _quick = window.quickUpdateEnquiryStatus;
  window.quickUpdateEnquiryStatus = function (enqId, newStatus) {
    if (newStatus !== "Lost") return _quick.apply(this, arguments);
    const e = (state.enquiries || []).find(x => x.id === enqId);
    if (!e) return;
    lostDialog(e, (res) => {
      if (!res) { if (typeof renderEnquiriesList === "function") renderEnquiriesList(); return; }
      e.lostReason = res.reason; e.lostTo = res.to; e.lostOn = getTodayIsoLocal();
      if (res.note) e.notes = (e.notes ? e.notes + "\n" : "") + `[${formatSheetDate(getTodayIsoLocal())}] Lost: ${res.note}`;
      _quick.call(this, enqId, "Lost");
    });
  };

  // ---- Lost this month, with the reasons -----------------------------------
  function lostSummary() {
    const grid = $("kpiEnqOverdue") && $("kpiEnqOverdue").closest(".grid");
    if (!grid) return;
    let box = $("enqLostSummary");
    if (!box) { box = document.createElement("div"); box.id = "enqLostSummary"; grid.insertAdjacentElement("afterend", box); }
    const mk = getTodayIsoLocal().slice(0, 7);
    const lost = (state.enquiries || []).filter(e => e.status === "Lost" && String(e.lostOn || e.dateIso || "").startsWith(mk));
    const won = (state.enquiries || []).filter(e => e.status === "Won / Billed" && String(e.dateIso || "").startsWith(mk)).length;
    if (!lost.length) { box.innerHTML = ""; box.className = ""; return; }
    const by = {};
    lost.forEach(e => { const k = e.lostReason || "Reason not recorded"; by[k] = (by[k] || 0) + 1; });
    box.className = "mt-3 bg-surface border border-red-500/30 rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-[12.5px]";
    box.innerHTML = `<button type="button" onclick="setEnquiryQuickFilter('Lost')" class="font-bold text-red-300 cursor-pointer">Lost this month: ${lost.length}</button>
      <span class="text-slate-500">(won ${won})</span>
      ${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([r, n]) => `<span class="px-2 py-0.5 rounded-md bg-red-500/10 border border-red-500/25 text-red-200">${esc(r)}: <b>${n}</b></span>`).join("")}`;
  }
  const _render = window.renderEnquiriesList;
  window.renderEnquiriesList = function () { const r = _render.apply(this, arguments); try { lostSummary(); } catch (e) { console.warn(e); } return r; };

  // Draw the picker once the page is ready
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => window.mfEnqFormSync({ leadTemp: "Warm" }));
  else window.mfEnqFormSync({});
})();
