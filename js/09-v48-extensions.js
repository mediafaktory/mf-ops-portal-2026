/**
 * ============================================================================
 * MEDIA FAKTORY V4.9.8 — COMPLETE STANDALONE DROP-IN EXTENSION MODULE
 * ============================================================================
 *  1. Direct Edit Modal for Pre-Built PC Sets (4. Pre-Built PCs)
 *  2. 1-Click Push Pending Enquiries to Google Sheet (1. Enquiries)
 *  3. 1-Click Copy Customer Phone Number across Enquiries & Quotations
 *  4. 1-Tap Freelance Work-Type Chips (Rate left blank for manual entry)
 *  5. Complete Self-Contained Petty Cash, Store Cash & Freelance Controller
 *  6. Mobile-First App UI + Capacitor Android/iOS Native Bridge
 *  7. Browser Print-to-PDF for Petty Cash, Store Cash & Freelance (keeps
 *     original Print-to-PDF untouched for Quotes, Service & Staff Reports)
 *  8. Global Outline SVG Icon Engine (Replaces all UI emojis with crisp
 *     main-tab style outline vector icons)
 */

(function () {
  if (window.__MF_V48_LOADED__) return;
  window.__MF_V48_LOADED__ = true;

  let editingPrebuiltParts = [];
  let activeGeneratorMobPane = "parts";

  // =========================================================================
  // 1. 1-CLICK COPY PHONE & 1-TAP FREELANCE WORK-TYPE CHIPS
  // =========================================================================
  window.copyCustomerPhoneNumber = function (rawPhone) {
    const cleanPhone = String(rawPhone || "").trim();
    if (!cleanPhone) return;
    if (typeof copyTextToClipboard === "function") {
      copyTextToClipboard(cleanPhone, `Copied phone number: ${cleanPhone}`);
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(cleanPhone).then(() => {
        if (typeof showToast === "function") showToast(`Copied phone number: ${cleanPhone}`, "emerald");
      }).catch(() => {});
    }
  };

  window.selectFreelanceWorkTypePreset = function (workTypeLabel) {
    const sel = document.getElementById("flWorkTypeInput");
    if (sel) {
      const hasOpt = Array.from(sel.options).some(o => o.value === workTypeLabel);
      if (hasOpt) sel.value = workTypeLabel;
    }
    const amtInp = document.getElementById("flAmountInput");
    if (amtInp) {
      amtInp.focus();
      amtInp.select();
    }
    if (typeof showToast === "function") showToast(`Selected "${workTypeLabel}" — enter payout amount.`, "emerald");
  };

  // =========================================================================
  // 2. PRE-BUILT PC SET EDITOR MODAL
  // =========================================================================
  function ensurePrebuiltEditModalExists() {
    if (document.getElementById("prebuiltEditModal")) return;
    const modalHtml = `
      <div id="prebuiltEditModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div class="bg-[#1e293b] border border-cyan-500/40 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
          <div class="px-5 py-4 border-b border-[#334155] flex items-center justify-between gap-3 bg-[#0f172a]">
            <div class="flex items-center gap-2 min-w-0">
              <span id="pbeBuildNumBadge" class="px-2.5 py-0.5 rounded-md font-mono text-xs font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">Build #1</span>
              <h3 class="text-sm sm:text-base font-bold text-white truncate">Edit Pre-Built PC Set</h3>
            </div>
            <button type="button" onclick="closeModal('prebuiltEditModal')" class="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer">✕</button>
          </div>
          <div class="p-5 overflow-y-auto space-y-4 text-xs flex-1">
            <input type="hidden" id="pbeSetId" />
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div class="sm:col-span-6">
                <label class="block font-semibold text-slate-300 mb-1">Build Title *</label>
                <input type="text" id="pbeTitleInput" placeholder="e.g., Ryzen 5 7600X + RX 9060 XT Gaming PC"
                  class="w-full bg-[#0f172a] border border-[#334155] focus:border-cyan-400 rounded-xl px-3 py-2 text-white outline-none" />
              </div>
              <div class="sm:col-span-3">
                <label class="block font-semibold text-slate-300 mb-1">Use-Case</label>
                <select id="pbeUseCaseInput" class="w-full bg-[#0f172a] border border-[#334155] focus:border-cyan-400 rounded-xl px-2.5 py-2 text-cyan-200 font-semibold outline-none">
                  <option value="gaming">Gaming</option>
                  <option value="vfx">VFX &amp; 3D Rendering</option>
                  <option value="autocad">AutoCAD &amp; Drafting</option>
                  <option value="editing">Photo / Video Editing</option>
                  <option value="printing">Digital Printing</option>
                  <option value="office">Office &amp; Everyday</option>
                </select>
              </div>
              <div class="sm:col-span-3">
                <label class="block font-semibold text-slate-300 mb-1">Markup % (Profit+GST)</label>
                <input type="number" id="pbeMarginInput" step="0.5" min="0" value="26" oninput="recalcPrebuiltEditTotals()"
                  class="w-full bg-[#0f172a] border border-amber-500/40 rounded-xl px-3 py-2 text-amber-300 font-mono font-bold outline-none" />
              </div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#0f172a] border border-[#334155] rounded-xl p-3">
              <div><div class="text-[10px] text-slate-400 uppercase font-semibold">Core Base Cost</div><div id="pbeLiveBase" class="text-sm font-mono font-bold text-slate-200 mt-0.5">₹0</div></div>
              <div><div class="text-[10px] text-amber-400 uppercase font-semibold">24% Floor Price</div><div id="pbeLiveFloor24" class="text-sm font-mono font-bold text-amber-300 mt-0.5">₹0</div></div>
              <div><div class="text-[10px] text-cyan-400 uppercase font-semibold">28% Target Price</div><div id="pbeLiveTarget28" class="text-sm font-mono font-bold text-cyan-300 mt-0.5">₹0</div></div>
              <div><div class="text-[10px] text-emerald-400 uppercase font-semibold">Catalog Quote Price</div><div id="pbeLiveQuotePrice" class="text-sm font-mono font-extrabold text-emerald-300 mt-0.5">₹0/-</div></div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span class="font-bold text-slate-300 uppercase tracking-wider">Core PC Components (Auto-Sorted Standard Order)</span>
              <div class="flex items-center gap-2">
                <button type="button" onclick="syncPrebuiltPartsFromMasterPrices()" class="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 font-bold cursor-pointer">Refresh Master Prices</button>
                <button type="button" onclick="addPrebuiltEditRow()" class="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 font-bold cursor-pointer">+ Add Component</button>
              </div>
            </div>
            <div id="pbePartsContainer" class="space-y-2"></div>
          </div>
          <div class="px-5 py-3.5 border-t border-[#334155] bg-[#0f172a] flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-400">Updates existing Build # without creating duplicates</span>
            <div class="flex items-center gap-2">
              <button type="button" onclick="closeModal('prebuiltEditModal')" class="px-3.5 py-2 rounded-xl bg-[#1e293b] text-slate-300 border border-[#334155] cursor-pointer">Cancel</button>
              <button type="button" onclick="savePrebuiltSetEdits()" class="px-4 py-2 rounded-xl font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow cursor-pointer">Save Pre-Built Set</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", modalHtml);
  }

  window.openPrebuiltEditModal = function (setId) {
    if (typeof hasPermission === "function" && !hasPermission("canManagePrebuilts")) {
      if (typeof showToast === "function") showToast("You do not have permission to edit Pre-Built PC sets.", "amber");
      return;
    }
    ensurePrebuiltEditModalExists();
    const set = (state.prebuiltSets || []).find(s => s.id === setId);
    if (!set) return;
    document.getElementById("pbeSetId").value = set.id;
    document.getElementById("pbeBuildNumBadge").textContent = set.buildNumber ? `Build #${set.buildNumber}` : (set.refCode || "PRE-BUILT");
    const cleanTitle = String(set.buildName || set.title || "").replace(/^Build\s*#?\d+\s*[—\-:]\s*/i, "").trim();
    document.getElementById("pbeTitleInput").value = cleanTitle;
    document.getElementById("pbeUseCaseInput").value = set.useCase || "gaming";
    document.getElementById("pbeMarginInput").value = Number(set.marginUsed ?? 26);
    editingPrebuiltParts = JSON.parse(JSON.stringify(set.coreComponents || [])).map(c => ({
      id: c.id || (typeof uid === "function" ? uid() : "p_" + Math.random()),
      category: c.category || "Other",
      name: String(c.name || "").toUpperCase(),
      warranty: c.warranty || "3 Years",
      qty: Math.max(1, parseInt(c.qty, 10) || 1),
      basePrice: Number(c.basePrice) || 0,
      isNetPrice: Boolean(c.isNetPrice),
      isExternal: false
    }));
    renderPrebuiltEditPartsList();
    recalcPrebuiltEditTotals();
    if (typeof openModal === "function") openModal("prebuiltEditModal");
  };

  function renderPrebuiltEditPartsList() {
    const container = document.getElementById("pbePartsContainer");
    if (!container) return;
    const cats = (typeof CATEGORIES !== "undefined" ? CATEGORIES : ["Processor", "Motherboard", "RAM", "Storage (SSD)", "Storage (HDD)", "Graphics Card", "CPU Cooler", "Power Supply", "Cabinet", "Other"]).filter(c => typeof isCategoryExternal === "function" ? !isCategoryExternal(c) : true);
    const wars = typeof WARRANTIES !== "undefined" ? WARRANTIES : ["1 Year", "2 Years", "3 Years", "5 Years", "10 Years", "Lifetime"];
    container.innerHTML = editingPrebuiltParts.map((row, idx) => {
      const catOpts = cats.map(c => `<option value="${v496Esc(c)}" ${row.category === c ? "selected" : ""}>${v496Esc(c)}</option>`).join("");
      const warOpts = wars.map(w => `<option value="${v496Esc(w)}" ${row.warranty === w ? "selected" : ""}>${v496Esc(w)}</option>`).join("");
      return `
        <div class="bg-[#0f172a] border border-[#334155] rounded-xl p-2.5 grid grid-cols-12 gap-2 items-center">
          <div class="col-span-6 sm:col-span-2"><select onchange="updatePrebuiltEditPart(${idx}, 'category', this.value)" class="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-2 py-1.5 text-[11px] text-slate-200 outline-none">${catOpts}</select></div>
          <div class="col-span-12 sm:col-span-4 order-first sm:order-none"><input type="text" value="${v496Esc(row.name)}" placeholder="Component Name (ALL-CAPS)" oninput="updatePrebuiltEditPart(${idx}, 'name', this.value)" class="w-full bg-[#1e293b] border border-[#334155] focus:border-cyan-400 rounded-lg px-2.5 py-1.5 text-[11px] text-white uppercase outline-none" /></div>
          <div class="col-span-4 sm:col-span-2"><select onchange="updatePrebuiltEditPart(${idx}, 'warranty', this.value)" class="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-2 py-1.5 text-[11px] text-slate-300 outline-none">${warOpts}</select></div>
          <div class="col-span-3 sm:col-span-1"><input type="number" min="1" max="99" value="${row.qty || 1}" oninput="updatePrebuiltEditPart(${idx}, 'qty', Math.max(1, parseInt(this.value) || 1))" class="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-2 py-1.5 text-[11px] font-mono text-white text-center outline-none" /></div>
          <div class="col-span-5 sm:col-span-2"><input type="number" min="0" step="any" value="${row.basePrice}" oninput="updatePrebuiltEditPart(${idx}, 'basePrice', parseFloat(this.value) || 0)" class="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-2 py-1.5 text-[11px] font-mono text-amber-300 outline-none" /></div>
          <div class="col-span-12 sm:col-span-1 flex items-center justify-end gap-1"><button type="button" onclick="removePrebuiltEditRow(${idx})" class="p-1.5 rounded-lg bg-[#1e293b] hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer">✕</button></div>
        </div>
      `;
    }).join("");
  }

  window.updatePrebuiltEditPart = function (idx, field, val) { if (!editingPrebuiltParts[idx]) return; editingPrebuiltParts[idx][field] = val; recalcPrebuiltEditTotals(); };
  window.addPrebuiltEditRow = function () { editingPrebuiltParts.push({ id: typeof uid === "function" ? uid() : "p_" + Date.now(), category: "Other", name: "", warranty: "3 Years", qty: 1, basePrice: 0, isNetPrice: false, isExternal: false }); renderPrebuiltEditPartsList(); recalcPrebuiltEditTotals(); };
  window.removePrebuiltEditRow = function (idx) { editingPrebuiltParts.splice(idx, 1); renderPrebuiltEditPartsList(); recalcPrebuiltEditTotals(); };

  window.syncPrebuiltPartsFromMasterPrices = function () {
    if (typeof findMasterFuzzyMatch !== "function") return;
    let updatedCount = 0;
    editingPrebuiltParts.forEach(p => {
      const hit = findMasterFuzzyMatch(p.name, p.category);
      if (hit && hit.item && hit.item.gettingPrice > 0) {
        p.name = String(hit.item.name).toUpperCase();
        p.basePrice = hit.item.gettingPrice;
        p.isNetPrice = Boolean(hit.item.isNetPrice);
        updatedCount++;
      }
    });
    renderPrebuiltEditPartsList();
    recalcPrebuiltEditTotals();
    if (typeof showToast === "function") showToast(`Refreshed ${updatedCount} part price(s) from Master Sheet!`, "emerald");
  };

  window.recalcPrebuiltEditTotals = function () {
    const margin = Math.max(0, parseFloat(document.getElementById("pbeMarginInput")?.value) || 0);
    let baseCost = 0, floor24 = 0, target28 = 0, quotePrice = 0;
    editingPrebuiltParts.forEach(c => {
      const qty = Math.max(1, parseInt(c.qty, 10) || 1);
      const unitBase = parseFloat(c.basePrice) || 0;
      baseCost += unitBase * qty;
      floor24 += (c.isNetPrice ? Math.round(unitBase) : Math.round(unitBase * 1.24)) * qty;
      target28 += (c.isNetPrice ? Math.round(unitBase) : Math.round(unitBase * 1.28)) * qty;
      quotePrice += (c.isNetPrice || margin === 0 ? Math.round(unitBase) : Math.round(unitBase * (1 + margin / 100))) * qty;
    });
    const setEl = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setEl("pbeLiveBase", `₹${v496Fmt(Math.round(baseCost))}`);
    setEl("pbeLiveFloor24", `₹${v496Fmt(Math.round(floor24))}`);
    setEl("pbeLiveTarget28", `₹${v496Fmt(Math.round(target28))}`);
    setEl("pbeLiveQuotePrice", `₹${v496Fmt(Math.round(quotePrice))}/-`);
    return { coreBaseCost: Math.round(baseCost), coreFloor24Price: Math.round(floor24), coreTarget28Price: Math.round(target28), coreQuotePrice: Math.round(quotePrice), marginUsed: margin };
  };

  window.savePrebuiltSetEdits = function () {
    const setId = document.getElementById("pbeSetId")?.value;
    const set = (state.prebuiltSets || []).find(s => s.id === setId);
    if (!set) return;
    const cleanParts = editingPrebuiltParts.map(p => ({
      ...p,
      name: typeof standardizeAllCapsComponentName === "function" ? standardizeAllCapsComponentName(p.name, p.category, false) : String(p.name || "").trim().toUpperCase(),
      qty: Math.max(1, parseInt(p.qty, 10) || 1),
      basePrice: Math.max(0, parseFloat(p.basePrice) || 0)
    })).filter(p => p.name);
    if (cleanParts.length === 0) { if (typeof showToast === "function") showToast("Keep at least one component in the Pre-Built PC set.", "amber"); return; }
    const sortedParts = typeof sortComponentsByStandardOrder === "function" ? sortComponentsByStandardOrder(cleanParts) : cleanParts;
    const totals = window.recalcPrebuiltEditTotals();
    const rawTitle = (document.getElementById("pbeTitleInput")?.value || "").trim() || "Custom PC Build";
    const cleanBaseTitle = rawTitle.replace(/^Build\s*#?\d+\s*[—\-:]\s*/i, "").trim();
    const useCase = document.getElementById("pbeUseCaseInput")?.value || set.useCase || "gaming";
    set.buildName = set.buildNumber ? `Build #${set.buildNumber} — ${cleanBaseTitle}` : cleanBaseTitle;
    set.title = set.buildName;
    set.useCase = useCase;
    set.useCaseLabel = (typeof USE_CASE_PRESETS !== "undefined" && USE_CASE_PRESETS[useCase]?.label) || set.useCaseLabel || "Custom PC";
    set.coreComponents = sortedParts;
    set.marginUsed = totals.marginUsed;
    set.coreBaseCost = totals.coreBaseCost;
    set.coreFloor24Price = totals.coreFloor24Price;
    set.coreTarget28Price = totals.coreTarget28Price;
    set.coreQuotePrice = totals.coreQuotePrice;
    set.updatedAt = Date.now();
    if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage();
    if (typeof refreshAllViews === "function") refreshAllViews();
    if (typeof syncMasterAndPrebuiltsToGoogleSheet === "function") syncMasterAndPrebuiltsToGoogleSheet(true);
    if (typeof closeModal === "function") closeModal("prebuiltEditModal");
    if (typeof showToast === "function") showToast(`Updated ${set.buildName}!`, "emerald");
  };

  if (typeof window.renderPrebuiltSets === "function") {
    const origRenderPrebuiltSets = window.renderPrebuiltSets;
    window.renderPrebuiltSets = function () {
      origRenderPrebuiltSets.apply(this, arguments);
      const container = document.getElementById("prebuiltWeeksContainer");
      if (!container) return;
      const canEdit = typeof hasPermission === "function" ? hasPermission("canManagePrebuilts") : true;
      if (!canEdit) return;
      container.querySelectorAll("button[onclick^=\"loadPrebuiltIntoGenerator('\"").forEach(loadBtn => {
        const parentRow = loadBtn.parentElement;
        if (!parentRow || parentRow.querySelector(".v48-edit-pb-btn")) return;
        const m = loadBtn.getAttribute("onclick").match(/loadPrebuiltIntoGenerator\('([^']+)'\)/);
        if (!m) return;
        const setId = m[1];
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "v48-edit-pb-btn py-2 px-3 rounded-xl text-xs font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition cursor-pointer shrink-0";
        editBtn.title = "Edit Pre-Built Specs & Pricing";
        editBtn.textContent = "Edit";
        editBtn.onclick = () => window.openPrebuiltEditModal(setId);
        parentRow.insertBefore(editBtn, loadBtn.nextSibling);
      });
    };
  }

  // =========================================================================
  // 3. 1-CLICK PUSH PENDING ENQUIRIES TO GOOGLE SHEET
  // =========================================================================
  window.pushSingleEnquiryToSheet = async function (enqId, btnEl) {
    if (!state.sheetSyncUrl) { if (typeof showToast === "function") showToast("Google Sheet Web App URL is not configured.", "amber"); return; }
    const enq = (state.enquiries || []).find(e => e.id === enqId);
    if (!enq) return;
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "Pushing..."; }
    const ok = typeof syncEnquiryToGoogleSheet === "function" ? await syncEnquiryToGoogleSheet(enq) : false;
    if (ok) {
      if (typeof showToast === "function") showToast(`Pushed "${enq.customer || enq.phone}" to Google Sheet!`, "emerald");
      if (typeof renderEnquiriesList === "function") renderEnquiriesList();
    } else {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = "Push Now"; }
      if (typeof showToast === "function") showToast("Failed to push to Google Sheet. Check internet or Apps Script URL.", "amber");
    }
  };

  if (typeof window.renderEnquiriesList === "function") {
    const origRenderEnquiriesList = window.renderEnquiriesList;
    window.renderEnquiriesList = function () {
      origRenderEnquiriesList.apply(this, arguments);
      const feed = document.getElementById("enquiriesFeedContainer");
      if (!feed || !state.sheetSyncUrl) return;
      feed.querySelectorAll('span[title="Pending sync to Google Sheet"]').forEach(span => {
        const card = span.closest(".perf-card");
        if (!card) return;
        const editBtn = card.querySelector("button[onclick^=\"editEnquiry('\"");
        const m = editBtn ? editBtn.getAttribute("onclick").match(/editEnquiry\('([^']+)'\)/) : null;
        if (!m) return;
        const enqId = m[1];
        const pushBtn = document.createElement("button");
        pushBtn.type = "button";
        pushBtn.className = "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border border-amber-500/45 transition cursor-pointer";
        pushBtn.title = "Click to push this enquiry to Google Sheet now";
        pushBtn.textContent = "Push Now";
        pushBtn.onclick = () => window.pushSingleEnquiryToSheet(enqId, pushBtn);
        span.replaceWith(pushBtn);
      });
      const oldBulkBar = document.getElementById("v48EnqPendingBulkBar");
      if (oldBulkBar) oldBulkBar.remove();
    };
  }

  // =========================================================================
  // 4. COMPLETE PETTY CASH, STORE CASH & FREELANCE CONTROLLER (V4.9.6)
  // =========================================================================
  const V496_PC_EXPENSE_CATS = [
    "Courier / Shipping", "Tea / Refreshments", "Local Transport / Fuel",
    "Office Supplies / Stationery", "Spares / Consumables",
    "Utilities / Internet / EB", "Staff Advance", "Misc / Other"
  ];
  const V496_PC_LOAD_CATS = [
    "Cash Float Top-Up (Admin)", "GPay Transfer to Athulya", "Store Cash Transfer",
    "Bank ATM Withdrawal", "Opening Balance", "Other Cash In"
  ];

  function ensureAccountsStateAndDomReady() {
    if (typeof state !== "undefined" && state) {
      if (!Array.isArray(state.pettyCash)) {
        try { state.pettyCash = JSON.parse(localStorage.getItem("mf_ops_petty_cash_v1") || "[]"); } catch { state.pettyCash = []; }
      }
      if (!Array.isArray(state.storeCash)) {
        try { state.storeCash = JSON.parse(localStorage.getItem("mf_ops_store_cash_v1") || "[]"); } catch { state.storeCash = []; }
      }
      if (!Array.isArray(state.freelanceWork)) {
        try { state.freelanceWork = JSON.parse(localStorage.getItem("mf_ops_freelance_work_v1") || "[]"); } catch { state.freelanceWork = []; }
      }
    }
  }

  function v496Today() {
    if (typeof getTodayIsoLocal === "function") return getTodayIsoLocal();
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function v496Esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function v496Fmt(n) {
    if (typeof formatINR === "function") return formatINR(n);
    return (Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  }

  function v496CanManageAccounts() {
    if (typeof canManagePettyCashAdmin === "function") return canManagePettyCashAdmin();
    if (typeof isAdminUser === "function") return isAdminUser();
    return true;
  }

  function v496NormPettyAcc(rawVal) {
    const s = String(rawVal || "").trim().toUpperCase();
    if (s === "ATHULYA_GPAY" || s.includes("GPAY") || s.includes("GOOGLE PAY")) return "ATHULYA_GPAY";
    if (s === "COUNTER_CASH" || s.includes("COUNTER") || s.includes("CASH BOX")) return "COUNTER_CASH";
    if (s === "STAFF_POCKET" || s.includes("POCKET") || s.includes("REIMBURSE")) return "STAFF_POCKET";
    return "COUNTER_CASH";
  }

  function v496PettyAccLabel(code) {
    const c = v496NormPettyAcc(code);
    if (c === "ATHULYA_GPAY") return "Athulya GPay Petty";
    if (c === "STAFF_POCKET") return "Staff Own Pocket";
    return "Counter Petty Cash Box";
  }

  function v496NextVoucherNo() {
    ensureAccountsStateAndDomReady();
    const yr = String(new Date().getFullYear());
    const prefix = `MF-VCH-${yr}-`;
    let maxSeq = 0;
    (state.pettyCash || []).forEach(p => {
      const v = String(p.voucher || "");
      if (v.startsWith(prefix)) {
        const n = parseInt(v.slice(prefix.length), 10);
        if (!isNaN(n) && n > maxSeq) maxSeq = n;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
  }

  function v496NextStoreCashRef() {
    ensureAccountsStateAndDomReady();
    const yr = String(new Date().getFullYear());
    const prefix = `MF-CSH-${yr}-`;
    let maxSeq = 0;
    (state.storeCash || []).forEach(c => {
      const r = String(c.refNo || "");
      if (r.startsWith(prefix)) {
        const n = parseInt(r.slice(prefix.length), 10);
        if (!isNaN(n) && n > maxSeq) maxSeq = n;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
  }

  // --- A. PETTY CASH & GPAY ---
  window.syncPettyCashRoleUI = function () {
    const canLoad = v496CanManageAccounts();
    const loadBtn = document.getElementById("pcModeBtn_LOAD");
    if (loadBtn) loadBtn.classList.toggle("opacity-50", !canLoad);
  };

  window.refreshNextVoucherInput = function () {
    const inp = document.getElementById("pcVoucherInput");
    if (inp) inp.value = v496NextVoucherNo();
  };

  window.setPettyCashMode = function (type) {
    const mode = type === "LOAD" ? "LOAD" : "EXPENSE";
    if (mode === "LOAD" && !v496CanManageAccounts()) {
      if (typeof showToast === "function") showToast("Only Admin or Accounts (Athulya) can load petty cash.", "amber");
      return;
    }
    const typeInp = document.getElementById("pcEntryTypeInput");
    if (typeInp) typeInp.value = mode;

    const catSel = document.getElementById("pcCategoryInput");
    const catLbl = document.getElementById("pcCategoryLabel");
    const list = mode === "LOAD" ? V496_PC_LOAD_CATS : V496_PC_EXPENSE_CATS;
    if (catSel) catSel.innerHTML = list.map(c => `<option value="${v496Esc(c)}">${v496Esc(c)}</option>`).join("");
    if (catLbl) catLbl.textContent = mode === "LOAD" ? "Load Source / Category" : "Expense Category";

    const loadRow = document.getElementById("pcLoadAccountRow");
    const expRow = document.getElementById("pcExpenseSourceRow");
    const descLbl = document.getElementById("pcDescLabel");
    const submitBtn = document.getElementById("pcSubmitBtn");
    if (loadRow) loadRow.classList.toggle("hidden", mode !== "LOAD");
    if (expRow) expRow.classList.toggle("hidden", mode === "LOAD");
    if (descLbl) descLbl.textContent = mode === "LOAD" ? "Load Reference / Notes *" : "Paid To / Expense Details *";
    if (submitBtn) {
      submitBtn.textContent = mode === "LOAD" ? "+ Record Petty / GPay Load" : "- Submit Expense Voucher";
      submitBtn.className = mode === "LOAD"
        ? "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition cursor-pointer"
        : "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow transition cursor-pointer";
    }
    const expBtn = document.getElementById("pcModeBtn_EXPENSE");
    const loadBtn = document.getElementById("pcModeBtn_LOAD");
    if (expBtn) expBtn.className = mode === "EXPENSE" ? "py-2 rounded-lg text-xs font-bold bg-rose-600 text-white shadow cursor-pointer transition" : "py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition";
    if (loadBtn) loadBtn.className = mode === "LOAD" ? "py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow cursor-pointer transition" : "py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition";
  };
  window.setPettyCashEntryType = window.setPettyCashMode;

  window.initPettyCashForm = function () {
    const dInp = document.getElementById("pcDateInput");
    if (dInp && !dInp.value) dInp.value = v496Today();
    const pInp = document.getElementById("pcPaidByInput");
    if (pInp && !pInp.value && typeof currentUser !== "undefined" && currentUser) pInp.value = currentUser.displayName;
    window.syncPettyCashRoleUI();
    window.setPettyCashMode(document.getElementById("pcEntryTypeInput")?.value || "EXPENSE");
    window.refreshNextVoucherInput();
  };

  window.savePettyCashEntry = function () {
    ensureAccountsStateAndDomReady();
    const type = document.getElementById("pcEntryTypeInput")?.value || "EXPENSE";
    const dateIso = document.getElementById("pcDateInput")?.value || v496Today();
    const branch = document.getElementById("pcBranchInput")?.value || "Calicut";
    const category = document.getElementById("pcCategoryInput")?.value || "Misc / Other";
    const amount = Math.max(0, parseFloat(document.getElementById("pcAmountInput")?.value) || 0);
    const description = (document.getElementById("pcDescInput")?.value || "").trim();

    if (amount <= 0 || !description) {
      if (typeof showToast === "function") showToast("Enter a valid amount and description!", "amber");
      return;
    }

    const activeName = (typeof currentUser !== "undefined" && currentUser) ? currentUser.displayName : "Staff";
    let paidByStaff = (document.getElementById("pcPaidByInput")?.value || "").trim() || activeName;
    let srcCode = "COUNTER_CASH";
    if (type === "LOAD") {
      srcCode = document.getElementById("pcLoadAccountInput")?.value || "COUNTER_CASH";
      paidByStaff = activeName;
    } else {
      srcCode = document.getElementById("pcPaymentSourceInput")?.value || document.getElementById("pcSourceInput")?.value || "STAFF_POCKET";
    }

    const voucher = v496NextVoucherNo();
    const accCode = v496NormPettyAcc(srcCode);
    const isOwnPocket = accCode === "STAFF_POCKET";
    const entry = {
      id: "pc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      type, dateIso, branch, category, amount, paidByStaff,
      paymentSource: v496PettyAccLabel(accCode),
      accountCode: accCode,
      description, voucher,
      reimbursed: type === "LOAD" ? true : !isOwnPocket,
      settledVia: type === "LOAD" ? "" : (isOwnPocket ? "" : v496PettyAccLabel(accCode)),
      settledBy: "", settledAt: "",
      enteredBy: activeName,
      updatedAt: Date.now()
    };

    state.pettyCash.unshift(entry);
    if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage();
    const amtEl = document.getElementById("pcAmountInput"); if (amtEl) amtEl.value = "";
    const descEl = document.getElementById("pcDescInput"); if (descEl) descEl.value = "";
    window.refreshNextVoucherInput();
    window.renderPettyCashLedger();

    if (state.sheetSyncUrl) {
      fetch(state.sheetSyncUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertPettyCash", entry })
      }).catch(() => {});
    }
    if (typeof showToast === "function") showToast(`Saved ${voucher} (₹${v496Fmt(amount)})!`, "emerald");
  };

  window.togglePettyCashReimbursed = function (id, settleMode = "Counter Petty Cash Box") {
    if (!v496CanManageAccounts()) {
      if (typeof showToast === "function") showToast("Only Admin or Accounts (Athulya) can mark vouchers paid.", "amber");
      return;
    }
    ensureAccountsStateAndDomReady();
    const item = (state.pettyCash || []).find(x => x.id === id);
    if (!item) return;
    item.reimbursed = !item.reimbursed;
    item.settledVia = item.reimbursed ? settleMode : "";
    item.settledBy = item.reimbursed ? ((typeof currentUser !== "undefined" && currentUser) ? currentUser.displayName : "Accounts") : "";
    item.settledAt = item.reimbursed ? v496Today() : "";
    item.updatedAt = Date.now();
    if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage();
    window.renderPettyCashLedger();
    if (state.sheetSyncUrl) {
      fetch(state.sheetSyncUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertPettyCash", entry: item })
      }).catch(() => {});
    }
    if (typeof showToast === "function") showToast(item.reimbursed ? `Marked ${item.voucher} PAID!` : `Marked ${item.voucher} UNPAID.`, "emerald");
  };

  window.deletePettyCashEntry = function (id) {
    if (!v496CanManageAccounts()) return;
    ensureAccountsStateAndDomReady();
    if (typeof recordDeletedId === "function") recordDeletedId(id);
    state.pettyCash = (state.pettyCash || []).filter(x => x.id !== id);
    if (typeof saveLocalOnly === "function") saveLocalOnly();
    window.renderPettyCashLedger();
    window.refreshNextVoucherInput();
    if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud();
    if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("PETTY_CASH", id);
    if (typeof showToast === "function") showToast("Petty cash entry deleted.", "amber");
  };

  window.renderPettyCashLedger = function () {
    ensureAccountsStateAndDomReady();
    const list = state.pettyCash || [];
    let boxBal = 0, gpayBal = 0, unpaidStaff = 0, totalLoaded = 0, totalSpent = 0, unpaidCount = 0;

    list.forEach(p => {
      const amt = Number(p.amount) || 0;
      const acc = v496NormPettyAcc(p.accountCode || p.paymentSource || p.category);
      const settledAcc = p.settledVia ? v496NormPettyAcc(p.settledVia) : acc;
      if (p.type === "LOAD") {
        totalLoaded += amt;
        if (acc === "ATHULYA_GPAY") gpayBal += amt;
        else boxBal += amt;
      } else {
        totalSpent += amt;
        if (!p.reimbursed) { unpaidStaff += amt; unpaidCount++; }
        else if (settledAcc === "ATHULYA_GPAY") gpayBal -= amt;
        else boxBal -= amt;
      }
    });

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt("pcKpiBalance", `₹${v496Fmt(boxBal)}`);
    setTxt("pcKpiGpayBalance", `₹${v496Fmt(gpayBal)}`);
    setTxt("pcKpiPendingReimb", `₹${v496Fmt(unpaidStaff)}`);
    setTxt("pcKpiLoaded", `₹${v496Fmt(totalLoaded)}`);
    setTxt("pcKpiSpent", `₹${v496Fmt(totalSpent)}`);
    setTxt("pettyUnpaidCountBadge", String(unpaidCount));

    const accFilter = document.getElementById("pcFilterAccount")?.value || "ALL";
    const typeFilter = document.getElementById("pcFilterType")?.value || "ALL";
    const brFilter = document.getElementById("pcFilterBranch")?.value || "ALL";
    const moFilter = document.getElementById("pcFilterMonth")?.value || "";

    const filtered = list.filter(p => {
      const acc = v496NormPettyAcc(p.accountCode || p.paymentSource || p.category);
      if (accFilter !== "ALL" && acc !== accFilter) return false;
      if (brFilter !== "ALL" && p.branch !== brFilter) return false;
      if (moFilter && !String(p.dateIso || "").startsWith(moFilter)) return false;
      if (typeFilter === "UNPAID" && (p.type === "LOAD" || p.reimbursed)) return false;
      if (typeFilter === "PAID" && (p.type === "LOAD" || !p.reimbursed)) return false;
      if (typeFilter === "LOAD" && p.type !== "LOAD") return false;
      if (typeFilter === "EXPENSE" && p.type === "LOAD") return false;
      return true;
    });

    const canManage = v496CanManageAccounts();
    const tbody = document.getElementById("pettyCashTableBody");
    if (!tbody) return;
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">No petty cash vouchers match this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(p => {
      const isLoad = p.type === "LOAD";
      const settleBtns = (!isLoad && canManage) ? (p.reimbursed
        ? `<button type="button" onclick="togglePettyCashReimbursed('${p.id}')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-pointer">Paid</button>`
        : `<div class="inline-flex items-center gap-1"><button type="button" onclick="togglePettyCashReimbursed('${p.id}', 'Counter Petty Cash Box')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 cursor-pointer">Pay Cash</button><button type="button" onclick="togglePettyCashReimbursed('${p.id}', 'Athulya GPay Petty Account')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 cursor-pointer">Pay GPay</button></div>`)
        : (!isLoad ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold ${p.reimbursed ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">${p.reimbursed ? "Paid" : "Unpaid"}</span>` : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">LOAD</span>`);
      const delBtn = canManage ? `<button type="button" onclick="deletePettyCashEntry('${p.id}')" class="p-1 rounded bg-[#1e293b] text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer" title="Delete">✕</button>` : "";

      return `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-2 whitespace-nowrap"><div class="font-mono font-bold text-amber-300">${v496Esc(p.voucher || "")}</div><div class="text-[10px] text-slate-400 font-mono">${v496Esc(p.dateIso || "")} • ${v496Esc(p.branch || "")}</div></td>
          <td class="py-2.5 px-2"><div class="font-semibold text-white">${v496Esc(p.paidByStaff || "")}</div><div class="text-[10px] text-slate-400">${v496Esc(v496PettyAccLabel(p.accountCode || p.paymentSource))}</div></td>
          <td class="py-2.5 px-2"><div class="text-white font-medium">${v496Esc(p.description || "")}</div><div class="text-[10px] text-slate-400">${v496Esc(p.category || "")}</div></td>
          <td class="py-2.5 px-2 text-right font-mono font-extrabold whitespace-nowrap ${isLoad ? "text-emerald-300" : "text-rose-300"}">${isLoad ? "+" : "-"}₹${v496Fmt(p.amount)}</td>
          <td class="py-2.5 px-2 text-center whitespace-nowrap">${settleBtns}</td>
          <td class="py-2.5 px-2 text-right whitespace-nowrap">${delBtn}</td>
        </tr>
      `;
    }).join("");
  };

  window.exportPettyCashCSV = function () {
    ensureAccountsStateAndDomReady();
    const headers = ["Voucher #", "Date", "Branch", "Type", "Category", "Paid By", "Source", "Description", "Amount", "Status", "Settled Via"];
    const rows = (state.pettyCash || []).map(p => [p.voucher, p.dateIso, p.branch, p.type, p.category, p.paidByStaff, p.paymentSource, p.description, p.amount, p.reimbursed ? "Paid" : "Unpaid", p.settledVia || ""]);
    if (typeof downloadCSVFile === "function") downloadCSVFile(`Media_Faktory_Petty_Cash_${v496Today()}.csv`, headers, rows);
  };

  window.copyPettyCashWhatsApp = function () {
    ensureAccountsStateAndDomReady();
    const lines = ["*Media Faktory — Petty Cash & Vouchers Summary*", ""];
    (state.pettyCash || []).slice(0, 15).forEach(p => lines.push(`• *${p.voucher}* (${p.dateIso}): ${p.description} — *${p.type === "LOAD" ? "+" : "-"}₹${v496Fmt(p.amount)}* [${p.type === "LOAD" ? "Loaded" : (p.reimbursed ? "Paid" : "Unpaid to " + p.paidByStaff)}]`));
    if (typeof copyTextToClipboard === "function") copyTextToClipboard(lines.join("\n"), "Petty Cash summary copied for WhatsApp!");
  };

  // --- B. STORE CASH & BANK DEPOSIT LEDGER ---
  window.toggleStoreCashAutoPetty = function () {
    const purp = document.getElementById("scPurposeInput")?.value || "";
    const wrap = document.getElementById("scAutoPettyWrap");
    if (wrap) wrap.classList.toggle("hidden", purp !== "Transfer to Counter Petty Cash");
  };

  window.setStoreCashMode = function (type) {
    const mode = ["CASH_IN", "BANK_DEPOSIT", "CASH_OUT"].includes(type) ? type : "CASH_IN";
    const typeInp = document.getElementById("scEntryTypeInput");
    if (typeInp) typeInp.value = mode;

    const lbl = document.getElementById("scPartyLabel");
    const partyInp = document.getElementById("scPartyInput");
    const billLbl = document.getElementById("scBillRefLabel");
    const purpRow = document.getElementById("scPurposeRow");
    const submitBtn = document.getElementById("scSubmitBtn");

    if (lbl) lbl.textContent = mode === "BANK_DEPOSIT" ? "Bank Name *" : (mode === "CASH_OUT" ? "Paid To / Recipient *" : "Customer Name *");
    if (partyInp) partyInp.placeholder = mode === "BANK_DEPOSIT" ? "e.g., Canara Bank Chalappuram" : (mode === "CASH_OUT" ? "e.g., Counter Petty Cash / Supplier" : "e.g., Mr. Rahul / Walk-In");
    if (billLbl) billLbl.textContent = mode === "BANK_DEPOSIT" ? "Deposit Slip / Ref #" : "Bill / Quote / Slip #";
    if (purpRow) purpRow.classList.toggle("hidden", mode !== "CASH_OUT");

    if (submitBtn) {
      if (mode === "CASH_IN") {
        submitBtn.textContent = "Record Customer Cash Received";
        submitBtn.className = "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition cursor-pointer";
      } else if (mode === "BANK_DEPOSIT") {
        submitBtn.textContent = "Record Bank Cash Deposit";
        submitBtn.className = "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow transition cursor-pointer";
      } else {
        submitBtn.textContent = "Record Counter Cash Out / Transfer";
        submitBtn.className = "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow transition cursor-pointer";
      }
    }

    ["CASH_IN", "BANK_DEPOSIT", "CASH_OUT"].forEach(t => {
      const b = document.getElementById("scModeBtn_" + t);
      if (!b) return;
      b.className = t === mode
        ? (t === "CASH_IN" ? "py-2 rounded-lg text-[11px] font-bold bg-emerald-600 text-white shadow cursor-pointer"
          : (t === "BANK_DEPOSIT" ? "py-2 rounded-lg text-[11px] font-bold bg-indigo-600 text-white shadow cursor-pointer"
            : "py-2 rounded-lg text-[11px] font-bold bg-amber-600 text-white shadow cursor-pointer"))
        : "py-2 rounded-lg text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer";
    });
    window.toggleStoreCashAutoPetty();
  };
  window.setStoreCashType = window.setStoreCashMode;

  window.initStoreCashForm = function () {
    const dInp = document.getElementById("scDateInput");
    if (dInp && !dInp.value) dInp.value = v496Today();
    const refInp = document.getElementById("scRefInput");
    if (refInp) refInp.value = v496NextStoreCashRef();
    const hInp = document.getElementById("scHandledByInput");
    if (hInp && !hInp.value && typeof currentUser !== "undefined" && currentUser) hInp.value = currentUser.displayName;
    window.setStoreCashMode(document.getElementById("scEntryTypeInput")?.value || "CASH_IN");
  };

  window.saveStoreCashEntry = function () {
    ensureAccountsStateAndDomReady();
    const type = document.getElementById("scEntryTypeInput")?.value || "CASH_IN";
    const dateIso = document.getElementById("scDateInput")?.value || v496Today();
    const branch = document.getElementById("scBranchInput")?.value || "Calicut";
    const party = (document.getElementById("scPartyInput")?.value || "").trim();
    const amount = Math.max(0, parseFloat(document.getElementById("scAmountInput")?.value) || 0);
    const billRef = (document.getElementById("scBillRefInput")?.value || "").trim();
    const purpose = type === "CASH_IN"
      ? "Customer Cash Sale"
      : (type === "BANK_DEPOSIT" ? "Bank Deposit" : (document.getElementById("scPurposeInput")?.value || "Direct Store Expense"));
    const activeName = (typeof currentUser !== "undefined" && currentUser) ? currentUser.displayName : "Staff";
    const handledBy = (document.getElementById("scHandledByInput")?.value || "").trim() || activeName;
    const notes = (document.getElementById("scNotesInput")?.value || "").trim();

    if (!party || amount <= 0) {
      if (typeof showToast === "function") showToast("Enter customer/bank name and a valid amount!", "amber");
      return;
    }

    const refNo = v496NextStoreCashRef();
    const entry = {
      id: "sc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      refNo, dateIso, branch, type, party, billRef, purpose, handledBy, notes, amount,
      updatedAt: Date.now()
    };
    state.storeCash.unshift(entry);

    let linkedPcEntry = null;
    const autoAddPetty = document.getElementById("scAutoAddToPettyToggle")?.checked !== false;
    if (type === "CASH_OUT" && purpose === "Transfer to Counter Petty Cash" && autoAddPetty) {
      linkedPcEntry = {
        id: "pc_" + (Date.now() + 1) + "_" + Math.random().toString(36).slice(2, 6),
        type: "LOAD", dateIso, branch, category: "Store Cash Transfer", amount,
        paidByStaff: handledBy, paymentSource: "Counter Petty Cash Box", accountCode: "COUNTER_CASH",
        description: `Transferred from Store Cash (${refNo}) — ${party}`,
        voucher: v496NextVoucherNo(), reimbursed: true, settledVia: "", settledBy: "", settledAt: "",
        enteredBy: handledBy, updatedAt: Date.now()
      };
      state.pettyCash.unshift(linkedPcEntry);
    }

    if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage();
    ["scPartyInput", "scAmountInput", "scBillRefInput", "scNotesInput"].forEach(id => {
      const el = document.getElementById(id); if (el) el.value = "";
    });
    window.initStoreCashForm();
    window.renderStoreCashLedger();
    if (linkedPcEntry) window.renderPettyCashLedger();

    if (state.sheetSyncUrl) {
      fetch(state.sheetSyncUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertStoreCash", entry })
      }).catch(() => {});
      if (linkedPcEntry) {
        fetch(state.sheetSyncUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertPettyCash", entry: linkedPcEntry })
        }).catch(() => {});
      }
    }
    if (typeof showToast === "function") {
      showToast(linkedPcEntry ? `Saved ${refNo} & credited ₹${v496Fmt(amount)} to Counter Petty Cash!` : `Saved ${refNo} (₹${v496Fmt(amount)})!`, "emerald");
    }
  };

  window.deleteStoreCashEntry = function (id) {
    if (!v496CanManageAccounts()) return;
    ensureAccountsStateAndDomReady();
    if (typeof recordDeletedId === "function") recordDeletedId(id);
    state.storeCash = (state.storeCash || []).filter(x => x.id !== id);
    if (typeof saveLocalOnly === "function") saveLocalOnly();
    window.renderStoreCashLedger();
    if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud();
    if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("STORE_CASH", id);
    if (typeof showToast === "function") showToast("Store cash entry deleted.", "amber");
  };

  window.renderStoreCashLedger = function () {
    ensureAccountsStateAndDomReady();
    const list = state.storeCash || [];
    let cashIn = 0, bankDep = 0, cashOut = 0;
    list.forEach(c => {
      const a = Number(c.amount) || 0;
      if (c.type === "CASH_IN") cashIn += a;
      else if (c.type === "BANK_DEPOSIT") bankDep += a;
      else cashOut += a;
    });
    const netDrawer = cashIn - bankDep - cashOut;

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt("scKpiDrawer", `₹${v496Fmt(netDrawer)}`);
    setTxt("scKpiCashIn", `₹${v496Fmt(cashIn)}`);
    setTxt("scKpiDeposited", `₹${v496Fmt(bankDep)}`);
    setTxt("scKpiCashOut", `₹${v496Fmt(cashOut)}`);
    setTxt("storeCashBalanceBadge", `₹${v496Fmt(netDrawer)}`);

    const typeFilter = document.getElementById("scFilterType")?.value || "ALL";
    const brFilter = document.getElementById("scFilterBranch")?.value || "ALL";
    const moFilter = document.getElementById("scFilterMonth")?.value || "";
    const filtered = list.filter(c =>
      (typeFilter === "ALL" || c.type === typeFilter) &&
      (brFilter === "ALL" || c.branch === brFilter) &&
      (!moFilter || String(c.dateIso || "").startsWith(moFilter))
    );

    const canManage = v496CanManageAccounts();
    const tbody = document.getElementById("storeCashTableBody");
    if (!tbody) return;
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">No store cash entries recorded for this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(c => {
      const isIn = c.type === "CASH_IN";
      const typeBadge = isIn
        ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">CASH IN</span>`
        : (c.type === "BANK_DEPOSIT"
          ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">BANK DEP</span>`
          : `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">CASH OUT</span>`);
      const delBtn = canManage ? `<button type="button" onclick="deleteStoreCashEntry('${c.id}')" class="p-1 rounded bg-[#1e293b] text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer" title="Delete">✕</button>` : "";
      return `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-2 whitespace-nowrap"><div class="font-mono font-bold text-cyan-300">${v496Esc(c.refNo || "")}</div><div class="text-[10px] text-slate-400 font-mono">${v496Esc(c.dateIso || "")}</div></td>
          <td class="py-2.5 px-2 whitespace-nowrap">${typeBadge}<div class="text-[10px] text-slate-400 mt-0.5">${v496Esc(c.branch || "")} • ${v496Esc(c.handledBy || "")}</div></td>
          <td class="py-2.5 px-2"><div class="font-semibold text-white">${v496Esc(c.party || "")}</div><div class="text-[10px] text-slate-400">${v496Esc(c.purpose || "")}${c.billRef ? " • Ref: " + v496Esc(c.billRef) : ""}${c.notes ? " • " + v496Esc(c.notes) : ""}</div></td>
          <td class="py-2.5 px-2 text-right font-mono font-extrabold whitespace-nowrap ${isIn ? "text-emerald-300" : "text-amber-300"}">${isIn ? "+" : "-"}₹${v496Fmt(c.amount)}</td>
          <td class="py-2.5 px-2 text-right whitespace-nowrap">${delBtn}</td>
        </tr>
      `;
    }).join("");
  };

  window.exportStoreCashCSV = function () {
    ensureAccountsStateAndDomReady();
    const headers = ["Ref #", "Date", "Branch", "Type", "Party / Bank", "Bill / Slip #", "Purpose", "Handled By", "Notes", "Amount"];
    const rows = (state.storeCash || []).map(c => [c.refNo, c.dateIso, c.branch, c.type, c.party, c.billRef, c.purpose, c.handledBy, c.notes, c.type === "CASH_IN" ? c.amount : -c.amount]);
    if (typeof downloadCSVFile === "function") downloadCSVFile(`Media_Faktory_Store_Cash_${v496Today()}.csv`, headers, rows);
  };

  window.copyStoreCashWhatsApp = function () {
    ensureAccountsStateAndDomReady();
    const lines = ["*Media Faktory — Store Cash & Bank Deposit Summary*", ""];
    (state.storeCash || []).slice(0, 15).forEach(c => lines.push(`• *${c.refNo}* (${c.dateIso}): ${c.party} (${c.purpose}) — *${c.type === "CASH_IN" ? "+" : "-"}₹${v496Fmt(c.amount)}*`));
    if (typeof copyTextToClipboard === "function") copyTextToClipboard(lines.join("\n"), "Store Cash summary copied for WhatsApp!");
  };

  // --- C. FREELANCE WORK & WEEKLY PAYOUTS ---
  window.initFreelanceForm = function () {
    const dInp = document.getElementById("flDateInput");
    if (dInp && !dInp.value) dInp.value = v496Today();
    const tInp = document.getElementById("flTechInput");
    if (tInp && typeof currentUser !== "undefined" && currentUser && (currentUser.displayName === "Rijil" || currentUser.displayName === "Rinoj")) {
      tInp.value = currentUser.displayName;
    }
  };

  window.syncStoreCashAndFreelanceUI = function () {
    window.initStoreCashForm();
    window.initFreelanceForm();
  };

  window.saveFreelanceWorkEntry = function () {
    ensureAccountsStateAndDomReady();
    const tech = document.getElementById("flTechInput")?.value || "Rijil";
    const dateIso = document.getElementById("flDateInput")?.value || v496Today();
    const workType = document.getElementById("flWorkTypeInput")?.value || "Custom PC Assembly";
    const amount = Math.max(0, parseFloat(document.getElementById("flAmountInput")?.value) || 0);
    const branch = document.getElementById("flBranchInput")?.value || "Calicut";
    const customerRef = (document.getElementById("flCustomerRefInput")?.value || document.getElementById("flCustRefInput")?.value || "").trim();
    const details = (document.getElementById("flDetailsInput")?.value || "").trim();

    if (amount <= 0 || !details) {
      if (typeof showToast === "function") showToast("Enter a valid payout amount and work details!", "amber");
      return;
    }

    const entry = {
      id: "fl_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      dateIso, tech, branch, workType, customerRef, details, amount,
      status: "UNPAID", payoutBatchId: "", paymentMode: "", utrRef: "", paidDate: "",
      enteredBy: (typeof currentUser !== "undefined" && currentUser) ? currentUser.displayName : tech,
      updatedAt: Date.now()
    };

    state.freelanceWork.unshift(entry);
    if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage();
    ["flAmountInput", "flCustomerRefInput", "flCustRefInput", "flDetailsInput"].forEach(id => {
      const el = document.getElementById(id); if (el) el.value = "";
    });
    window.renderFreelanceLedger();

    if (state.sheetSyncUrl) {
      fetch(state.sheetSyncUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertFreelanceWork", entry })
      }).catch(() => {});
    }
    if (typeof showToast === "function") showToast(`Logged ₹${v496Fmt(amount)} freelance job for ${tech}!`, "emerald");
  };
  window.saveFreelanceEntry = window.saveFreelanceWorkEntry;

  window.openFreelanceSettlePrompt = function (techName) {
    if (!v496CanManageAccounts()) {
      if (typeof showToast === "function") showToast("Only Admin or Accounts (Athulya) can settle freelance payouts.", "amber");
      return;
    }
    ensureAccountsStateAndDomReady();
    const unpaid = (state.freelanceWork || []).filter(f => f.tech === techName && f.status !== "PAID");
    if (unpaid.length === 0) {
      if (typeof showToast === "function") showToast(`No unpaid jobs pending for ${techName}.`, "amber");
      return;
    }
    const totalPaid = unpaid.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const batchId = `MF-PAY-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    const paidDate = v496Today();

    unpaid.forEach(f => {
      f.status = "PAID";
      f.payoutBatchId = batchId;
      f.paymentMode = "Bank Transfer / UPI";
      f.paidDate = paidDate;
      f.updatedAt = Date.now();
      if (state.sheetSyncUrl) {
        fetch(state.sheetSyncUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertFreelanceWork", entry: f })
        }).catch(() => {});
      }
    });

    if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage();
    window.renderFreelanceLedger();
    if (typeof copyTextToClipboard === "function") {
      copyTextToClipboard(
        `*Media Faktory — Freelance Payout Receipt*\n*Technician:* ${techName}\n*Batch ID:* ${batchId}\n*Jobs Settled:* ${unpaid.length}\n*Total Paid:* ₹${v496Fmt(totalPaid)}/-\n*Date:* ${paidDate}`,
        `Settled ₹${v496Fmt(totalPaid)} (${unpaid.length} jobs) for ${techName} & copied WhatsApp receipt!`
      );
    } else if (typeof showToast === "function") {
      showToast(`Settled ₹${v496Fmt(totalPaid)} for ${techName}!`, "emerald");
    }
  };
  window.settleFreelanceTechAll = window.openFreelanceSettlePrompt;

  window.deleteFreelanceEntry = function (id) {
    if (!v496CanManageAccounts()) return;
    ensureAccountsStateAndDomReady();
    if (typeof recordDeletedId === "function") recordDeletedId(id);
    state.freelanceWork = (state.freelanceWork || []).filter(x => x.id !== id);
    if (typeof saveLocalOnly === "function") saveLocalOnly();
    window.renderFreelanceLedger();
    if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud();
    if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("FREELANCE", id);
    if (typeof showToast === "function") showToast("Freelance entry deleted.", "amber");
  };

  window.renderFreelanceLedger = function () {
    ensureAccountsStateAndDomReady();
    const list = state.freelanceWork || [];
    let rijilDue = 0, rijilCnt = 0, rinojDue = 0, rinojCnt = 0, paidTotal = 0;

    list.forEach(f => {
      const a = Number(f.amount) || 0;
      if (f.status === "PAID") paidTotal += a;
      else if (f.tech === "Rijil") { rijilDue += a; rijilCnt++; }
      else if (f.tech === "Rinoj") { rinojDue += a; rinojCnt++; }
    });

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt("flKpiRijilDue", `₹${v496Fmt(rijilDue)}`);
    setTxt("flKpiRijilCount", `${rijilCnt} unpaid job${rijilCnt === 1 ? "" : "s"}`);
    setTxt("flKpiRinojDue", `₹${v496Fmt(rinojDue)}`);
    setTxt("flKpiRinojCount", `${rinojCnt} unpaid job${rinojCnt === 1 ? "" : "s"}`);
    setTxt("flKpiPaidTotal", `₹${v496Fmt(paidTotal)}`);
    setTxt("freelanceUnpaidBadge", `₹${v496Fmt(rijilDue + rinojDue)} Due`);

    const canManage = v496CanManageAccounts();
    const rjBtn = document.getElementById("flSettleRijilBtn");
    const rnBtn = document.getElementById("flSettleRinojBtn");
    if (rjBtn) rjBtn.classList.toggle("hidden", !canManage || rijilDue <= 0);
    if (rnBtn) rnBtn.classList.toggle("hidden", !canManage || rinojDue <= 0);

    const tFilter = document.getElementById("flFilterTech")?.value || "ALL";
    const sFilter = document.getElementById("flFilterStatus")?.value || "ALL";
    const moFilter = document.getElementById("flFilterMonth")?.value || "";
    const filtered = list.filter(f =>
      (tFilter === "ALL" || f.tech === tFilter) &&
      (sFilter !== "UNPAID" || f.status !== "PAID") &&
      (sFilter !== "PAID" || f.status === "PAID") &&
      (!moFilter || String(f.dateIso || "").startsWith(moFilter))
    );

    const tbody = document.getElementById("freelanceTableBody");
    if (!tbody) return;
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">No freelance jobs match this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(f => {
      const isPaid = f.status === "PAID";
      const delBtn = canManage ? `<button type="button" onclick="deleteFreelanceEntry('${f.id}')" class="p-1 rounded bg-[#1e293b] text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer" title="Delete">✕</button>` : "";
      return `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-2 whitespace-nowrap"><div class="font-bold text-cyan-300">${v496Esc(f.tech || "")}</div><div class="text-[10px] text-slate-400 font-mono">${v496Esc(f.dateIso || "")} • ${v496Esc(f.branch || "")}</div></td>
          <td class="py-2.5 px-2"><div class="font-semibold text-white">${v496Esc(f.workType || "")}${f.customerRef ? ` <span class="text-slate-400 font-normal">(${v496Esc(f.customerRef)})</span>` : ""}</div><div class="text-[10px] text-slate-400">${v496Esc(f.details || "")}</div></td>
          <td class="py-2.5 px-2 text-right font-mono font-extrabold text-emerald-300 whitespace-nowrap">₹${v496Fmt(f.amount)}</td>
          <td class="py-2.5 px-2 text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${isPaid ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">${isPaid ? "Paid (" + v496Esc(f.payoutBatchId || "") + ")" : "Unpaid"}</span></td>
          <td class="py-2.5 px-2 text-right whitespace-nowrap">${delBtn}</td>
        </tr>
      `;
    }).join("");
  };

  window.exportFreelanceCSV = function () {
    ensureAccountsStateAndDomReady();
    const headers = ["Date", "Technician", "Branch", "Work Type", "Customer / Ref", "Work Details", "Amount", "Status", "Batch ID", "Paid Date"];
    const rows = (state.freelanceWork || []).map(f => [f.dateIso, f.tech, f.branch, f.workType, f.customerRef, f.details, f.amount, f.status, f.payoutBatchId || "", f.paidDate || ""]);
    if (typeof downloadCSVFile === "function") downloadCSVFile(`Media_Faktory_Freelance_Payouts_${v496Today()}.csv`, headers, rows);
  };

  // --- D. TAB 8 SUB-TAB SWITCHER ---
  window.switchReportsSubTab = function (subTab) {
    ensureAccountsStateAndDomReady();
    const normalized = subTab === "reports" ? "work" : (subTab === "store_cash" ? "storecash" : subTab);
    const active = ["work", "petty", "storecash", "freelance"].includes(normalized) ? normalized : "work";
    const panelMap = {
      work: "repSubPanel_work",
      petty: "repSubPanel_petty",
      storecash: "repSubPanel_storecash",
      freelance: "repSubPanel_freelance"
    };
    const activeBtnStyles = {
      work: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white shadow transition cursor-pointer",
      petty: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 shadow transition cursor-pointer",
      storecash: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow transition cursor-pointer",
      freelance: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white shadow transition cursor-pointer"
    };
    const inactiveBtnStyles = {
      work: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0f172a] hover:bg-slate-800 text-slate-300 border border-[#334155] transition cursor-pointer",
      petty: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0f172a] hover:bg-slate-800 text-amber-300 border border-amber-500/40 transition cursor-pointer",
      storecash: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0f172a] hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 transition cursor-pointer",
      freelance: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0f172a] hover:bg-slate-800 text-cyan-300 border border-cyan-500/40 transition cursor-pointer"
    };

    Object.entries(panelMap).forEach(([key, elId]) => {
      const el = document.getElementById(elId);
      const btn = document.getElementById("repSubTabBtn_" + key);
      if (el) {
        if (key === active) { el.classList.remove("hidden"); el.style.display = ""; }
        else { el.classList.add("hidden"); el.style.display = "none"; }
      }
      if (btn) btn.className = key === active ? activeBtnStyles[key] : inactiveBtnStyles[key];
    });

    try {
      if (active === "petty") { window.initPettyCashForm(); window.renderPettyCashLedger(); }
      if (active === "storecash") { window.initStoreCashForm(); window.renderStoreCashLedger(); }
      if (active === "freelance") { window.initFreelanceForm(); window.renderFreelanceLedger(); }
      if (active === "work" && typeof renderStaffReportsList === "function") renderStaffReportsList();
    } catch (err) { console.warn("Sub-tab render recovered:", err); }
  };
  window.switchReportSubTab = window.switchReportsSubTab;

  // =========================================================================
  // 5. MOBILE-FIRST APP UI CONTROLS & CAPACITOR NATIVE BRIDGE
  // =========================================================================
  window.setGeneratorMobilePane = function (pane) {
    activeGeneratorMobPane = pane === "preview" ? "preview" : "parts";
    const mainEl = document.getElementById("workspace_generator");
    if (!mainEl) return;
    mainEl.classList.remove("mf-mob-pane-parts", "mf-mob-pane-preview");
    mainEl.classList.add(activeGeneratorMobPane === "preview" ? "mf-mob-pane-preview" : "mf-mob-pane-parts");
    const pBtn = document.getElementById("v48GenMobBtn_parts");
    const vBtn = document.getElementById("v48GenMobBtn_preview");
    if (pBtn) pBtn.className = activeGeneratorMobPane === "parts" ? "flex-1 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white shadow cursor-pointer" : "flex-1 py-2 rounded-xl text-xs font-semibold text-slate-300 cursor-pointer";
    if (vBtn) vBtn.className = activeGeneratorMobPane === "preview" ? "flex-1 py-2 rounded-xl text-xs font-extrabold bg-cyan-600 text-white shadow cursor-pointer" : "flex-1 py-2 rounded-xl text-xs font-semibold text-slate-300 cursor-pointer";
  };

  function setupMobileAppEnhancements() {
    const genMain = document.getElementById("workspace_generator");
    if (genMain && !document.getElementById("v48GenMobileSwitcher")) {
      const bar = document.createElement("div");
      bar.id = "v48GenMobileSwitcher";
      bar.className = "lg:hidden col-span-full bg-[#1e293b] border border-[#334155] rounded-2xl p-1.5 flex items-center gap-1.5 shadow-lg sticky top-[58px] z-20";
      bar.innerHTML = `<button type="button" id="v48GenMobBtn_parts" onclick="setGeneratorMobilePane('parts')" class="flex-1 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white shadow cursor-pointer">Build Parts</button><button type="button" id="v48GenMobBtn_preview" onclick="setGeneratorMobilePane('preview')" class="flex-1 py-2 rounded-xl text-xs font-semibold text-slate-300 cursor-pointer">Live Preview &amp; Send</button>`;
      genMain.insertBefore(bar, genMain.firstChild);
      window.setGeneratorMobilePane("parts");
    }
    const formSections = [
      { gridParent: "#workspace_enquiries > .grid.lg\\:grid-cols-12", label: "+ New Sales Enquiry Form" },
      { gridParent: "#workspace_service > .grid.lg\\:grid-cols-12", label: "+ New Service / RMA Job Card" },
      { gridParent: "#repSubPanel_petty > .grid.lg\\:grid-cols-12", label: "+ New Petty Cash Voucher" },
      { gridParent: "#repSubPanel_storecash > .grid.lg\\:grid-cols-12", label: "+ New Store Cash / Bank Entry" },
      { gridParent: "#repSubPanel_freelance > .grid.lg\\:grid-cols-12", label: "+ Log Freelance Work" }
    ];
    formSections.forEach(cfg => {
      const grid = document.querySelector(cfg.gridParent);
      if (!grid || grid.querySelector(".v48-mob-form-toggle")) return;
      const formEl = grid.firstElementChild;
      if (!formEl) return;
      formEl.classList.add("mf-mob-form-collapsed");
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "v48-mob-form-toggle lg:hidden w-full py-2.5 px-4 rounded-2xl text-xs font-extrabold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/45 flex items-center justify-between cursor-pointer";
      toggleBtn.innerHTML = `<span>${cfg.label}</span><span>▼ Open</span>`;
      toggleBtn.onclick = () => {
        const isClosed = formEl.classList.toggle("mf-mob-form-collapsed");
        toggleBtn.innerHTML = `<span>${cfg.label}</span><span>${isClosed ? "▼ Open" : "▲ Hide"}</span>`;
      };
      grid.insertBefore(toggleBtn, formEl);
    });
  }

  ["editEnquiry", "editServiceTicket"].forEach(fnName => {
    if (typeof window[fnName] === "function") {
      const origFn = window[fnName];
      window[fnName] = function () {
        origFn.apply(this, arguments);
        document.querySelectorAll(".mf-mob-form-collapsed").forEach(el => el.classList.remove("mf-mob-form-collapsed"));
      };
    }
  });

  const Cap = window.Capacitor;
  const isNative = Boolean(Cap && typeof Cap.isNativePlatform === "function" && Cap.isNativePlatform());
  window.MFNative = {
    isNative,
    platform: isNative ? Cap.getPlatform() : "web",
    async shareText(title, text) {
      if (isNative && Cap.Plugins && Cap.Plugins.Share) {
        try { await Cap.Plugins.Share.share({ title: title || "Media Faktory", text: text || "", dialogTitle: title || "Share Quotation" }); return true; } catch (e) {}
      }
      if (navigator.share && (/Android|iPhone|iPad/i.test(navigator.userAgent) || isNative)) {
        try { await navigator.share({ title, text }); return true; } catch (e) {}
      }
      return false;
    }
  };

  if (isNative && Cap.Plugins && Cap.Plugins.App) {
    Cap.Plugins.App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) {
        if (typeof manualPullFromCloud === "function") manualPullFromCloud(true);
        if (typeof pullOpenEnquiriesFromSheet === "function") pullOpenEnquiriesFromSheet(true);
      }
    });
  }

  // =========================================================================
  // 6. BROWSER PRINT-TO-PDF FOR ACCOUNTS LEDGERS (ORIGINAL QUOTE PDF UNTOUCHED)
  // =========================================================================
  function openPrintableLedgerWindow(title, heading, accentHex, headers, rowsHtml) {
    const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${v496Esc(title)}</title>
  <style>
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    @page { size: A4 portrait; margin: 12mm; }
    body { font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; margin: 0; padding: 16px; background: #fff; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid ${accentHex}; padding-bottom: 10px; margin-bottom: 14px; }
    .hdr h2 { margin: 0; font-size: 18px; }
    .hdr p { margin: 3px 0 0; font-size: 11px; color: #475569; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; color: #1e293b; }
    .no-print { text-align: right; margin-bottom: 10px; }
    .print-btn { background: #0284c7; color: #fff; border: none; padding: 7px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
    @media print { .no-print { display: none !important; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print"><button class="print-btn" onclick="window.print()">Print / Save as PDF</button></div>
  <div class="hdr">
    <div>
      <h2>${v496Esc(heading)}</h2>
      <p>VV Building, Calicut | Kochi &bull; Phone: 9446242476 / 9446242404 &bull; GSTIN: 32CWPPA4910C1Z3</p>
    </div>
    <div style="font-size:11px;color:#475569;">Generated: <strong>${v496Esc(new Date().toLocaleString("en-IN"))}</strong></div>
  </div>
  <table>
    <thead><tr>${headers.map(h => `<th>${v496Esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };<\/script>
</body>
</html>`;

    const win = window.open("", "_blank");
    if (win) {
      win.document.open();
      win.document.write(htmlDoc);
      win.document.close();
    } else if (typeof showToast === "function") {
      showToast("Please allow pop-ups to print / save PDF.", "amber");
    }
  }

  window.exportPettyCashPDF = function () {
    ensureAccountsStateAndDomReady();
    const today = v496Today();
    const rowsHtml = (state.pettyCash || []).map(p =>
      `<tr>
        <td style="font-family:monospace;font-weight:700;">${v496Esc(p.voucher || "")}</td>
        <td>${v496Esc(p.dateIso || "")}</td>
        <td>${v496Esc(p.branch || "")}</td>
        <td>${v496Esc(p.paidByStaff || "")}</td>
        <td>${v496Esc(p.description || "")}</td>
        <td style="text-align:right;font-family:monospace;font-weight:700;">${p.type === "LOAD" ? "+" : "-"}₹${v496Fmt(p.amount)}</td>
        <td>${p.type === "LOAD" ? "Loaded" : (p.reimbursed ? "Paid" : "Unpaid")}</td>
      </tr>`
    ).join("") || `<tr><td colspan="7" style="text-align:center;color:#64748b;">No entries recorded</td></tr>`;

    openPrintableLedgerWindow(
      `PettyCash_${today}_MF_${today.slice(0, 4)}`,
      "Media Faktory — Petty Cash & GPay Statement",
      "#d97706",
      ["Voucher #", "Date", "Branch", "Staff", "Description", "Amount", "Status"],
      rowsHtml
    );
  };

  window.exportStoreCashPDF = function () {
    ensureAccountsStateAndDomReady();
    const today = v496Today();
    const rowsHtml = (state.storeCash || []).map(c =>
      `<tr>
        <td style="font-family:monospace;font-weight:700;">${v496Esc(c.refNo || "")}</td>
        <td>${v496Esc(c.dateIso || "")}</td>
        <td>${v496Esc(c.branch || "")}</td>
        <td>${v496Esc(c.type || "")}</td>
        <td>${v496Esc(c.party || "")} (${v496Esc(c.purpose || "")})</td>
        <td style="text-align:right;font-family:monospace;font-weight:700;">${c.type === "CASH_IN" ? "+" : "-"}₹${v496Fmt(c.amount)}</td>
      </tr>`
    ).join("") || `<tr><td colspan="6" style="text-align:center;color:#64748b;">No entries recorded</td></tr>`;

    openPrintableLedgerWindow(
      `StoreCash_${today}_MF_${today.slice(0, 4)}`,
      "Media Faktory — Store Cash & Bank Deposit Book",
      "#059669",
      ["Ref #", "Date", "Branch", "Type", "Party / Purpose", "Amount"],
      rowsHtml
    );
  };

  window.exportFreelancePDF = function () {
    ensureAccountsStateAndDomReady();
    const today = v496Today();
    const rowsHtml = (state.freelanceWork || []).map(f =>
      `<tr>
        <td>${v496Esc(f.dateIso || "")}</td>
        <td><strong>${v496Esc(f.tech || "")}</strong></td>
        <td>${v496Esc(f.workType || "")} — ${v496Esc(f.details || "")}</td>
        <td style="text-align:right;font-family:monospace;font-weight:700;">₹${v496Fmt(f.amount)}</td>
        <td>${f.status === "PAID" ? "Paid (" + v496Esc(f.payoutBatchId || "") + ")" : "Unpaid"}</td>
      </tr>`
    ).join("") || `<tr><td colspan="5" style="text-align:center;color:#64748b;">No entries recorded</td></tr>`;

    openPrintableLedgerWindow(
      `Freelance_${today}_MF_${today.slice(0, 4)}`,
      "Media Faktory — Technician Freelance Payout Statement",
      "#0284c7",
      ["Date", "Technician", "Work Details", "Amount", "Status"],
      rowsHtml
    );
  };

  // =========================================================================
  // 7. GLOBAL OUTLINE SVG ICON ENGINE (MATCHES MAIN TAB VECTOR STYLE)
  // =========================================================================
  const MF_SVG_BASE = 'class="mf-ui-icon inline-block w-3.5 h-3.5 mr-1 -mt-0.5 align-middle shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"';

  const MF_SVG_PATHS = {
    doc: '<path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>',
    receipt: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    phone: '<path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>',
    message: '<path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    bank: '<path d="M3 10h18M5 10V7l7-4 7 4v3M4 19h16M6 10v9m4-9v9m4-9v9m4-9v9"/>',
    mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M12 18h.01"/>',
    chart: '<path d="M4 19V5m5 14v-7m5 7V9m5 10V4"/>',
    trend: '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    flame: '<path d="M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 008 0c0-2-1-4-2.5-5.5.5 2-1 3-1 3S15 5 12 2z"/><path d="M8.5 14.5A4.5 4.5 0 0012 21a4.5 4.5 0 004.5-4.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/>',
    snow: '<path d="M12 2v20M4.93 4.93l14.14 14.14M2 12h20M4.93 19.07L19.07 4.93"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>',
    user: '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>',
    download: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
    sparkle: '<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"/><path d="M5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9L5 17z"/>',
    link: '<path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="M21 2l-9.6 9.6M15.5 7.5l3 3"/>',
    logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    save: '<path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    dotRed: '<circle cx="12" cy="12" r="5" fill="#f87171" stroke="none"/>',
    dotAmber: '<circle cx="12" cy="12" r="5" fill="#fbbf24" stroke="none"/>',
    dotGreen: '<circle cx="12" cy="12" r="5" fill="#34d399" stroke="none"/>',
    dotBlue: '<circle cx="12" cy="12" r="5" fill="#38bdf8" stroke="none"/>',
    dotPurple: '<circle cx="12" cy="12" r="5" fill="#c084fc" stroke="none"/>'
  };

  const MF_EMOJI_MAP = {
    "📋": "doc", "📑": "doc", "📝": "doc", "📄": "doc",
    "🧾": "receipt",
    "👁️": "eye", "👁": "eye",
    "✏️": "edit", "✏": "edit",
    "📞": "phone",
    "📲": "message", "💬": "message",
    "🖨️": "printer", "🖨": "printer",
    "🛠️": "wrench", "🛠": "wrench", "🔧": "wrench", "⚙️": "wrench", "⚙": "wrench",
    "💵": "cash", "💸": "cash",
    "💳": "card",
    "🏦": "bank",
    "📱": "mobile",
    "📊": "chart",
    "📈": "trend",
    "📅": "calendar", "📆": "calendar", "🗓️": "calendar", "🗓": "calendar",
    "⏳": "clock", "⏱️": "clock", "⏱": "clock",
    "✅": "check",
    "⚠️": "alert", "⚠": "alert",
    "🔥": "flame",
    "🌤️": "sun", "🌤": "sun",
    "❄️": "snow", "❄": "snow",
    "📍": "pin",
    "👤": "user",
    "🔄": "refresh", "🔁": "refresh",
    "📥": "download",
    "📤": "upload",
    "🧹": "sparkle", "✨": "sparkle", "🎉": "sparkle",
    "🔗": "link",
    "🔑": "key",
    "🚪": "logout",
    "⚡": "zap",
    "📦": "box", "🏪": "box",
    "🖥️": "monitor", "🖥": "monitor", "💻": "monitor",
    "➕": "plus",
    "➖": "minus",
    "💾": "save",
    "🔴": "dotRed",
    "🟡": "dotAmber",
    "🟢": "dotGreen",
    "🔵": "dotBlue",
    "🟣": "dotPurple",
    "🎮": "monitor", "🎬": "monitor", "📐": "edit", "📸": "monitor", "💼": "doc", "🚗": "pin", "🌓": "clock", "🏖️": "sun", "🏖": "sun"
  };

  const MF_EMOJI_KEYS = Object.keys(MF_EMOJI_MAP).sort((a, b) => b.length - a.length);
  const MF_EMOJI_REGEX = new RegExp("(" + MF_EMOJI_KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\s*", "g");

  let mfIconScanScheduled = false;
  let mfIsReplacingIcons = false;

  function mfCleanOptionLabels(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("option").forEach(opt => {
      const txt = opt.textContent || "";
      if (MF_EMOJI_REGEX.test(txt)) {
        MF_EMOJI_REGEX.lastIndex = 0;
        opt.textContent = txt.replace(MF_EMOJI_REGEX, "").trim();
      }
      MF_EMOJI_REGEX.lastIndex = 0;
    });
  }

  function mfReplaceEmojisInTree(root) {
    if (!root || mfIsReplacingIcons) return;
    mfIsReplacingIcons = true;
    try {
      mfCleanOptionLabels(root);

      const skipTags = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "SELECT", "OPTION", "CODE", "PRE", "SVG", "NOSCRIPT"]);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.parentElement) return NodeFilter.FILTER_REJECT;
          const parent = node.parentElement;
          if (skipTags.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
          if (parent.closest && parent.closest("#visualPreviewContainer, svg, code, pre")) return NodeFilter.FILTER_REJECT;
          MF_EMOJI_REGEX.lastIndex = 0;
          return MF_EMOJI_REGEX.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });

      const textNodes = [];
      let current;
      while ((current = walker.nextNode())) {
        textNodes.push(current);
      }

      textNodes.forEach(node => {
        const text = node.nodeValue;
        MF_EMOJI_REGEX.lastIndex = 0;
        const frag = document.createDocumentFragment();
        let lastIdx = 0;
        let match;

        while ((match = MF_EMOJI_REGEX.exec(text)) !== null) {
          if (match.index > lastIdx) {
            frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
          }
          const iconKey = MF_EMOJI_MAP[match[1]];
          const pathMarkup = iconKey ? MF_SVG_PATHS[iconKey] : "";
          if (pathMarkup) {
            const tpl = document.createElement("template");
            tpl.innerHTML = `<svg ${MF_SVG_BASE}>${pathMarkup}</svg>`;
            frag.appendChild(tpl.content.firstChild);
          }
          lastIdx = match.index + match[0].length;
        }

        if (lastIdx < text.length) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx)));
        }

        if (node.parentNode) {
          node.parentNode.replaceChild(frag, node);
        }
      });
    } finally {
      mfIsReplacingIcons = false;
    }
  }

  function scheduleMfIconRefresh() {
    if (mfIconScanScheduled || mfIsReplacingIcons) return;
    mfIconScanScheduled = true;
    requestAnimationFrame(() => {
      mfIconScanScheduled = false;
      mfReplaceEmojisInTree(document.body);
    });
  }

  function initMfSvgIconEngine() {
    mfReplaceEmojisInTree(document.body);
    if (typeof MutationObserver === "function" && !window.__MF_ICON_OBSERVER__) {
      window.__MF_ICON_OBSERVER__ = new MutationObserver(() => {
        if (!mfIsReplacingIcons) scheduleMfIconRefresh();
      });
      window.__MF_ICON_OBSERVER__.observe(document.body, {
        childList: true,
        subtree: true
      });
    }
  }

  // =========================================================================
  // 8. CLEAN SINGLE INITIALIZATION
  // =========================================================================
  function bootV496() {
    ensureAccountsStateAndDomReady();
    setupMobileAppEnhancements();
    try {
      window.initPettyCashForm();
      window.initStoreCashForm();
      window.initFreelanceForm();
      window.renderPettyCashLedger();
      window.renderStoreCashLedger();
      window.renderFreelanceLedger();
    } catch (err) {
      console.warn("Accounts init recovered:", err);
    }
    initMfSvgIconEngine();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootV496);
  } else {
    bootV496();
  }
})();