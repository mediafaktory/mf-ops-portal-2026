/**
 * ============================================================================
 * MEDIA FAKTORY V4.9 — STANDALONE DROP-IN EXTENSION MODULE
 * ============================================================================
 *  1. Direct Edit Modal for Pre-Built PC Sets (4. Pre-Built PCs)
 *  2. 1-Click Push Pending Enquiries to Google Sheet (1. Enquiries)
 *  3. 1-Click Copy Customer Phone Number across Enquiries & Quotations
 *  4. 1-Tap Freelance Work-Type Chips (Rate left blank for manual entry)
 *  5. Initializes & activates Petty Cash, Store Cash & Freelance sub-tabs
 *  6. Mobile-First App UI + Capacitor Android/iOS Native Bridge
 */

(function () {
  if (window.__MF_V48_LOADED__) return;
  window.__MF_V48_LOADED__ = true;

  let editingPrebuiltParts = [];
  let activeGeneratorMobPane = "parts";

  // 1-CLICK COPY CUSTOMER PHONE NUMBER (USED IN ENQUIRIES & QUOTATIONS)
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

  // 1-TAP FREELANCE WORK-TYPE CHIPS (NO PRESET RATE — FOCUSES AMOUNT INPUT)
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

  // 1. PRE-BUILT PC SET EDITOR MODAL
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
      const catOpts = cats.map(c => `<option value="${escapeHtml(c)}" ${row.category === c ? "selected" : ""}>${escapeHtml(c)}</option>`).join("");
      const warOpts = wars.map(w => `<option value="${escapeHtml(w)}" ${row.warranty === w ? "selected" : ""}>${escapeHtml(w)}</option>`).join("");
      return `
        <div class="bg-[#0f172a] border border-[#334155] rounded-xl p-2.5 grid grid-cols-12 gap-2 items-center">
          <div class="col-span-6 sm:col-span-2"><select onchange="updatePrebuiltEditPart(${idx}, 'category', this.value)" class="w-full bg-[#1e293b] border border-[#334155] rounded-lg px-2 py-1.5 text-[11px] text-slate-200 outline-none">${catOpts}</select></div>
          <div class="col-span-12 sm:col-span-4 order-first sm:order-none"><input type="text" value="${escapeHtml(row.name)}" placeholder="Component Name (ALL-CAPS)" oninput="updatePrebuiltEditPart(${idx}, 'name', this.value)" class="w-full bg-[#1e293b] border border-[#334155] focus:border-cyan-400 rounded-lg px-2.5 py-1.5 text-[11px] text-white uppercase outline-none" /></div>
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
    const fmt = typeof formatINR === "function" ? formatINR : (n) => String(n);
    const setEl = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setEl("pbeLiveBase", `₹${fmt(Math.round(baseCost))}`);
    setEl("pbeLiveFloor24", `₹${fmt(Math.round(floor24))}`);
    setEl("pbeLiveTarget28", `₹${fmt(Math.round(target28))}`);
    setEl("pbeLiveQuotePrice", `₹${fmt(Math.round(quotePrice))}/-`);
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

  // 2. 1-CLICK PUSH PENDING ENQUIRIES TO GOOGLE SHEET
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

 // ... existing code ...
  // 3. COMPLETE PETTY CASH, STORE CASH & FREELANCE CONTROLLER (V4.9.6 SELF-CONTAINED OVERRIDE)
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

  // --- A. PETTY CASH & GPAY HANDLERS ---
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

  // --- B. STORE CASH & BANK DEPOSIT HANDLERS ---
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

  // --- C. FREELANCE WORK & WEEKLY PAYOUTS HANDLERS ---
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
// ... existing code ...
  function bootV496() {
    ensureAccountsStateAndDomReady();
    setupMobileAppEnhancements();
    bindDirectA4PdfHandlers();
    try {
      window.initPettyCashForm();
      window.initStoreCashForm();
      window.initFreelanceForm();
      window.renderPettyCashLedger();
      window.renderStoreCashLedger();
      window.renderFreelanceLedger();
    } catch (err) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootV496);
  } else {
    bootV496();
  }
})();
  // 4. MOBILE-FIRST APP UI CONTROLS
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

  // 5. CAPACITOR NATIVE ANDROID & IPHONE BRIDGE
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

  // 6. V4.9.2 — 1-CLICK DIRECT A4 PDF ENGINE (FORMAT: 1001_Rahul_Menon_MF_2026.pdf)
  function sanitizePdfSegment(str, fallback = "Customer") {
    const clean = String(str || "").trim().replace(/[^a-zA-Z0-9-]+/g, "_").replace(/^_+|_+$/g, "");
    return clean || fallback;
  }

  function buildQuotePdfFilename(issuedRef, customerName, rawDate) {
    const refStr = String(issuedRef || "").trim();
    const fallbackYear = String(rawDate || "").slice(0, 4) || String(new Date().getFullYear());
    let numPart = sanitizePdfSegment(refStr, "1001");
    let yearPart = fallbackYear;
    const m = refStr.match(/^MF-(\d{4})-(.+)$/i);
    if (m) {
      yearPart = m[1];
      numPart = sanitizePdfSegment(m[2], "1001");
    }
    const custPart = sanitizePdfSegment(customerName, "Customer");
    return `${numPart}_${custPart}_MF_${yearPart}.pdf`;
  }

  function loadScriptOnce(src, checkFn) {
    if (checkFn()) return Promise.resolve();
    window.__mfScriptPromises = window.__mfScriptPromises || {};
    if (window.__mfScriptPromises[src]) return window.__mfScriptPromises[src];
    window.__mfScriptPromises[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => (checkFn() ? resolve() : reject(new Error("Library did not initialize: " + src)));
      s.onerror = () => reject(new Error("Failed to load script: " + src));
      document.head.appendChild(s);
    });
    return window.__mfScriptPromises[src];
  }

  async function loadPdfEngines() {
    await Promise.all([
      loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js", () => typeof window.html2canvas === "function"),
      loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js", () => Boolean(window.jspdf && typeof window.jspdf.jsPDF === "function")),
      loadScriptOnce("https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js", () => typeof window.qrcode === "function").catch(() => {})
    ]);
  }

  function buildLocalQrDataUrl(text) {
    try {
      if (typeof window.qrcode === "function") {
        const qr = window.qrcode(0, "M");
        qr.addData(String(text || ""));
        qr.make();
        return qr.createDataURL(4, 2);
      }
    } catch (e) {}
    return "";
  }

  window.mfDownloadA4Pdf = async function (innerHtml, cssText, filename) {
    const safeFile = String(filename || "Media_Faktory_Document.pdf").endsWith(".pdf")
      ? String(filename || "Media_Faktory_Document.pdf")
      : `${filename}.pdf`;

    if (typeof showToast === "function") showToast(`Generating A4 PDF: ${safeFile}...`, "emerald");

    let iframe = null;
    try {
      await loadPdfEngines();

      // Render inside an isolated 794px (exact A4 width @ 96 DPI) iframe at (0,0)
      // Prevents parent Tailwind styles and screen-width centering offsets from clipping the left edge
      iframe = document.createElement("iframe");
      iframe.setAttribute("aria-hidden", "true");
      iframe.style.cssText = "position:fixed;top:0;left:0;width:794px;height:1123px;border:0;opacity:0.001;pointer-events:none;z-index:-9999;background:#ffffff;";
      document.body.appendChild(iframe);

      const iDoc = iframe.contentDocument || iframe.contentWindow.document;
      iDoc.open();
      iDoc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 794px;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      line-height: 1.38;
    }
    .mf-a4-sheet {
      width: 794px;
      padding: 28px 32px;
      background: #ffffff;
      color: #0f172a;
    }
    ${cssText || ""}
  </style>
</head>
<body>
  <div class="mf-a4-sheet">${innerHtml}</div>
</body>
</html>`);
      iDoc.close();

      // Wait for layout & any embedded images (e.g., UPI QR) to load cleanly
      const imgs = Array.from(iDoc.querySelectorAll("img"));
      await Promise.all(imgs.map(img => new Promise(res => {
        if (img.complete && img.naturalWidth > 0) return res();
        img.onload = res;
        img.onerror = res;
        setTimeout(res, 1500);
      })));
      await new Promise(r => setTimeout(r, 120));

      const sheetEl = iDoc.querySelector(".mf-a4-sheet");
      const contentHeight = Math.max(sheetEl.scrollHeight, sheetEl.offsetHeight, 100);
      iframe.style.height = (contentHeight + 40) + "px";

      const canvas = await window.html2canvas(sheetEl, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        width: 794,
        height: contentHeight,
        windowWidth: 794,
        windowHeight: contentHeight,
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0
      });

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
      const pdfW = 210;
      const pdfH = 297;
      const imgData = canvas.toDataURL("image/jpeg", 0.96);
      const imgH = (canvas.height * pdfW) / canvas.width;

      if (imgH <= pdfH) {
        pdf.addImage(imgData, "JPEG", 0, 0, pdfW, imgH);
      } else if (imgH <= pdfH * 1.18) {
        // Fit slightly tall single-page quotes cleanly onto 1 A4 sheet
        const fitScale = pdfH / imgH;
        const fitW = pdfW * fitScale;
        const offsetX = (pdfW - fitW) / 2;
        pdf.addImage(imgData, "JPEG", offsetX, 0, fitW, pdfH);
      } else {
        // Multi-page ledgers (Petty Cash / Store Cash / Freelance)
        let heightLeft = imgH;
        let position = 0;
        pdf.addImage(imgData, "JPEG", 0, position, pdfW, imgH);
        heightLeft -= pdfH;
        while (heightLeft > 2) {
          position -= pdfH;
          pdf.addPage();
          pdf.addImage(imgData, "JPEG", 0, position, pdfW, imgH);
          heightLeft -= pdfH;
        }
      }

      pdf.save(safeFile);
      if (typeof showToast === "function") showToast(`Downloaded ${safeFile}`, "emerald");
      return true;
    } catch (err) {
      console.warn("Direct A4 PDF fallback to print:", err);
      const win = window.open("", "_blank");
      if (win) {
        win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${escapeHtml(safeFile.replace(/\.pdf$/i, ""))}</title><style>@page{size:A4 portrait;margin:10mm;}body{font-family:'Inter',sans-serif;color:#0f172a;margin:0;padding:16px;}${cssText || ""}</style></head><body>${innerHtml}</body></html>`);
        win.document.close();
        setTimeout(() => { try { win.focus(); win.print(); } catch {} }, 350);
      }
      return false;
    } finally {
      if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }
  };

  function bindDirectA4PdfHandlers() {
    // 1. Official Quotation A4 PDF -> 1001_Rahul_Menon_MF_2026.pdf
    window.downloadOfficialPDF = async function () {
      const syncResult = typeof saveQuoteAndSyncAll === "function" ? saveQuoteAndSyncAll(true) : null;
      const issuedRef = syncResult ? syncResult.issuedRefCode : (document.getElementById("refCodeInput")?.value.trim() || (typeof generateNextRefCode === "function" ? generateNextRefCode(getTodayIsoLocal()) : "MF-2026-1001"));
      const docType = document.getElementById("docTypeInput")?.value || "Custom PC Build Quotation";
      const rawDate = document.getElementById("quoteDateInput")?.value || (typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "");
      const buildTitle = document.getElementById("buildTitleInput")?.value.trim() || "Custom PC Build";
      const customerName = document.getElementById("customerNameInput")?.value.trim() || "Valued Customer";
      const customerPhone = document.getElementById("customerPhoneInput")?.value.trim() || "";
      const branch = document.getElementById("branchSelectInput")?.value || "Calicut";
      const quoteValidity = document.getElementById("quoteValidityInput")?.value.trim() || "5 Days";
      const useCaseKey = document.getElementById("useCaseSelect")?.value || "gaming";
      const rawUseCaseLabel = (typeof USE_CASE_PRESETS !== "undefined" && USE_CASE_PRESETS[useCaseKey]?.label) || "Custom System";
      const useCaseLabel = String(rawUseCaseLabel).replace(/^[^\w]+/, "").trim() || "Custom System";
      const quoteDate = typeof formatReadableDate === "function" ? formatReadableDate(rawDate) : rawDate;
      const weekMeta = typeof getISOWeekMeta === "function" ? getISOWeekMeta(rawDate) : { weekKey: "" };
      const showItemPrices = document.getElementById("showItemPricesToggle")?.checked !== false;

      // Ensure QR generator library is loaded before rendering HTML
      await loadPdfEngines().catch(() => {});

      let totalFinal = 0;
      const rowsHtml = (state.components || []).map((row, i) => {
        const qty = Math.max(1, parseInt(row.qty, 10) || 1);
        const unitFinal = calculateUnitFinalPrice(row);
        const finalPrice = calculateFinalPrice(row);
        totalFinal += finalPrice;
        return `<tr>
          <td style="padding:7px 6px;border-bottom:1px solid #e2e8f0;text-align:center;color:#64748b;vertical-align:middle;">${i + 1}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#1e293b;vertical-align:middle;white-space:nowrap;">${escapeHtml(row.category)}</td>
          <td style="padding:7px 8px;border-bottom:1px solid #e2e8f0;color:#334155;vertical-align:middle;word-break:break-word;">${escapeHtml(String(row.name || "").toUpperCase())}</td>
          <td style="padding:7px 6px;border-bottom:1px solid #e2e8f0;text-align:center;color:#475569;vertical-align:middle;white-space:nowrap;">${escapeHtml(row.warranty)}</td>
          <td style="padding:7px 6px;border-bottom:1px solid #e2e8f0;text-align:center;font-family:monospace;font-weight:700;color:#0f172a;vertical-align:middle;">${qty}</td>
          ${showItemPrices ? `<td style="padding:7px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;color:#475569;vertical-align:middle;white-space:nowrap;">₹${formatINR(unitFinal)}</td><td style="padding:7px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:700;color:#0f172a;vertical-align:middle;white-space:nowrap;">₹${formatINR(finalPrice)}/-</td>` : ""}
        </tr>`;
      }).join("");

      const highlightsHtml = (state.highlights || []).map(h =>
        `<li style="margin-bottom:4px;color:#334155;line-height:1.4;"><strong style="color:#0f172a;">${escapeHtml(h.title)}:</strong> ${escapeHtml(h.desc)}</li>`
      ).join("");

      const upiUri = `upi://pay?pa=mediafaktorytech@ybl&pn=Media%20Faktory&am=${totalFinal}&cu=INR`;
      const localQrDataUrl = buildLocalQrDataUrl(upiUri);
      const qrImgHtml = localQrDataUrl
        ? `<img src="${localQrDataUrl}" alt="UPI QR" style="width:86px;height:86px;display:block;margin:0 auto 4px;" />`
        : `<div style="width:86px;height:86px;line-height:86px;text-align:center;font-size:9px;color:#64748b;border:1px dashed #cbd5e1;margin:0 auto 4px;">UPI QR</div>`;

      const cssText = `
        .mf-layout-tbl{width:100%;border-collapse:collapse;border:0;}
        .mf-layout-tbl td{padding:0;vertical-align:top;}
        .mf-hdr-wrap{border-bottom:3px solid #9d174d;padding-bottom:12px;margin-bottom:12px;}
        .mf-logo{width:56px;height:62px;border-radius:8px;background-color:#031618;border:1px solid #07262a;overflow:hidden;}
        .mf-brand h2{margin:0;font-size:20px;color:#0f172a;font-weight:800;line-height:1.15;}
        .mf-gst{display:inline-block;margin:3px 0 4px;font-size:10.5px;font-weight:700;color:#be185d;background:#fdf2f8;border:1px solid #fbcfe8;padding:2px 7px;border-radius:4px;font-family:monospace;}
        .mf-brand p{margin:1.5px 0;font-size:10.5px;color:#475569;line-height:1.35;}
        .mf-ref-badge{display:inline-block;background:#be185d;color:#ffffff;font-family:monospace;font-size:12px;font-weight:800;padding:5px 11px;border-radius:5px;margin-bottom:5px;}
        .mf-meta p{margin:2px 0;font-size:10.5px;color:#334155;text-align:right;}
        .mf-ref-box{width:100%;border-collapse:separate;border-spacing:0;background:#f8fafc;border:1px solid #cbd5e1;border-radius:7px;margin-bottom:12px;}
        .mf-ref-box td{width:33.33%;padding:9px 12px;vertical-align:top;font-size:11px;color:#0f172a;}
        .mf-ref-lbl{display:block;font-size:9px;text-transform:uppercase;letter-spacing:0.4px;color:#64748b;font-weight:700;margin-bottom:2px;}
        .mf-title-tbl{width:100%;border-collapse:collapse;background:#0f172a;border-left:5px solid #e11d48;border-radius:6px;margin-bottom:12px;}
        .mf-title-tbl td{padding:9px 12px;vertical-align:middle;}
        .mf-tbl{width:100%;border-collapse:collapse;margin-bottom:12px;font-size:10.5px;}
        .mf-tbl th{background:#f1f5f9;color:#1e293b;font-weight:700;text-align:left;padding:7px 8px;border-bottom:2px solid #cbd5e1;}
        .mf-total{text-align:right;font-size:15px;font-weight:800;color:#9d174d;margin-bottom:12px;padding:9px 14px;background:#fdf2f8;border-radius:7px;border:1px solid #f9a8d4;}
        .mf-pay-box{width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #cbd5e1;border-radius:7px;margin-bottom:10px;}
        .mf-bank-tbl{width:100%;border-collapse:collapse;font-size:10.5px;}
        .mf-bank-tbl td{padding:3px 6px;color:#334155;vertical-align:middle;}
        .mf-bank-tbl td.lbl{font-weight:700;color:#0f172a;width:96px;white-space:nowrap;}
        .mf-qr-card{background:#ffffff;border:1px solid #e2e8f0;border-radius:7px;padding:7px 10px;text-align:center;width:118px;}
        .mf-terms{font-size:9.5px;color:#475569;background:#f8fafc;padding:8px 12px;border-radius:6px;border:1px solid #cbd5e1;line-height:1.45;margin-bottom:12px;}
        .mf-footer-tbl{width:100%;border-collapse:collapse;border-top:1px solid #e2e8f0;padding-top:8px;font-size:10px;color:#64748b;}
      `;

      const bodyHtml = `
        <div class="mf-hdr-wrap">
          <table class="mf-layout-tbl">
            <tr>
              <td style="width:66px;padding-right:12px;">
                <div class="mf-logo">
                  <svg viewBox="0 0 100 112" width="56" height="62" xmlns="http://www.w3.org/2000/svg">
                    <rect width="100" height="112" fill="#031618" />
                    <polygon points="14,11 14,76 27,85 27,36 52,51 89,26 89,11 52,36" fill="#ffffff" />
                    <polygon points="53,63 89,39 89,54 53,78" fill="#be185d" />
                    <polygon points="53,89 64,81 64,96 53,104" fill="#9d174d" />
                  </svg>
                </div>
              </td>
              <td class="mf-brand">
                <h2>Media Faktory</h2>
                <div class="mf-gst">GSTIN: 32CWPPA4910C1Z3</div>
                <p>VV Building, Makolath Lane, Opp Coronation Theatre</p>
                <p>Calicut, Kerala - 673004</p>
                <p><strong>Phone:</strong> 9446242476 / 9446242404</p>
                <p><strong>Email:</strong> mediafaktory.in@gmail.com &bull; <strong>Web:</strong> https://mediafaktory.in/</p>
              </td>
              <td class="mf-meta" style="width:235px;text-align:right;">
                <div class="mf-ref-badge">QUOTATION #: ${escapeHtml(issuedRef)}</div>
                <p><strong style="color:#0f172a;">ORIGINAL FOR RECIPIENT</strong></p>
                <p><strong>Quotation Date:</strong> ${escapeHtml(quoteDate)}</p>
                <p><strong>Place of Supply:</strong> Kerala (32)</p>
                <p><strong>Batch / Week:</strong> ${escapeHtml(weekMeta.weekKey)}</p>
              </td>
            </tr>
          </table>
        </div>

        <table class="mf-ref-box">
          <tr>
            <td>
              <span class="mf-ref-lbl">Quotation Reference ID</span>
              <strong style="font-family:monospace;color:#be185d;font-size:11.5px;">${escapeHtml(issuedRef)}</strong>
            </td>
            <td>
              <span class="mf-ref-lbl">Details of Buyer / Billed To</span>
              <strong>${escapeHtml(customerName)}${customerPhone ? " &bull; " + escapeHtml(customerPhone) : ""}</strong>
            </td>
            <td>
              <span class="mf-ref-lbl">Issuing Branch &amp; Validity</span>
              <strong>${escapeHtml(branch)} Branch &bull; ${escapeHtml(quoteValidity)}</strong>
            </td>
          </tr>
        </table>

        <table class="mf-title-tbl">
          <tr>
            <td style="color:#ffffff;font-size:12.5px;font-weight:700;">${escapeHtml(docType)}: ${escapeHtml(buildTitle)}</td>
            <td style="text-align:right;white-space:nowrap;">
              <span style="display:inline-block;background:#be185d;color:#ffffff;font-size:10px;font-weight:700;padding:3px 10px;border-radius:999px;">${escapeHtml(useCaseLabel)}</span>
            </td>
          </tr>
        </table>

        <table class="mf-tbl">
          <thead>
            <tr>
              <th style="width:28px;text-align:center;">Sr.</th>
              <th style="width:98px;">Category</th>
              <th>Name of Product / Component Specification</th>
              <th style="width:66px;text-align:center;">Warranty</th>
              <th style="width:34px;text-align:center;">Qty</th>
              ${showItemPrices ? `<th style="width:82px;text-align:right;">Unit Rate</th><th style="width:96px;text-align:right;">Total (Incl. GST)</th>` : ""}
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="mf-total">Total Amount (All Inclusive of 18% GST): ₹${formatINR(totalFinal)}/-</div>

        ${highlightsHtml ? `
          <div style="margin-bottom:12px;">
            <div style="font-size:11.5px;font-weight:800;color:#0f172a;border-bottom:1px solid #e2e8f0;padding-bottom:3px;margin:0 0 6px;">System Workflow Highlights</div>
            <ul style="padding-left:16px;font-size:10px;margin:0;">${highlightsHtml}</ul>
          </div>
        ` : ""}

        <table class="mf-pay-box">
          <tr>
            <td style="padding:10px 12px;vertical-align:middle;">
              <div style="font-size:10.5px;font-weight:800;color:#0f172a;margin-bottom:5px;text-transform:uppercase;letter-spacing:0.3px;">Bank &amp; NEFT / RTGS / UPI Details</div>
              <table class="mf-bank-tbl">
                <tr>
                  <td class="lbl">Bank Name:</td><td><strong>Canara Bank</strong></td>
                  <td class="lbl">Account Name:</td><td><strong>Media Faktory</strong></td>
                </tr>
                <tr>
                  <td class="lbl">Branch:</td><td>Chalappuram</td>
                  <td class="lbl">Account Number:</td><td><strong style="font-family:monospace;font-size:11px;">125006331023</strong></td>
                </tr>
                <tr>
                  <td class="lbl">IFSC Code:</td><td><strong style="font-family:monospace;">CNRB0001144</strong></td>
                  <td class="lbl">UPI ID:</td><td><strong style="font-family:monospace;color:#be185d;">mediafaktorytech@ybl</strong></td>
                </tr>
              </table>
            </td>
            <td style="padding:10px 12px 10px 4px;width:130px;vertical-align:middle;text-align:right;">
              <div class="mf-qr-card">
                ${qrImgHtml}
                <div style="font-size:9px;font-weight:700;color:#0f172a;line-height:1.2;">Scan to Pay via UPI</div>
                <div style="font-family:monospace;font-size:8px;color:#64748b;margin-top:1px;">mediafaktorytech@ybl</div>
              </div>
            </td>
          </tr>
        </table>

        <div class="mf-terms">
          <strong style="color:#0f172a;">Terms &amp; Conditions (Ref: ${escapeHtml(issuedRef)}):</strong><br/>
          &bull; All prices include GST. Payment must be made in full before delivery.<br/>
          &bull; Warranty is covered directly by the respective manufacturer; claims require the original invoice.<br/>
          &bull; Quotation validity: <strong style="color:#0f172a;">${escapeHtml(quoteValidity)}</strong> | <strong style="color:#0f172a;">Fixed Price Sales - No Bargaining</strong>. Delivery is subject to stock availability.
        </div>

        <table class="mf-footer-tbl">
          <tr>
            <td style="padding-top:8px;">
              <strong style="color:#334155;">Media Faktory</strong> &bull; https://mediafaktory.in/ &bull; mediafaktory.in@gmail.com<br/>
              Ref: ${escapeHtml(issuedRef)} &bull; Place of Supply: Kerala (32)
            </td>
            <td style="padding-top:8px;text-align:right;">
              <div style="font-weight:700;color:#0f172a;">For Media Faktory</div>
              <div>Authorised Signatory</div>
            </td>
          </tr>
        </table>
      `;

      const filename = buildQuotePdfFilename(issuedRef, customerName, rawDate);
      window.mfDownloadA4Pdf(bodyHtml, cssText, filename);
    };

    // 2. Service & RMA Job Card A4 PDF -> SRV-101_Customer_MF_2026.pdf
    window.printServiceJobCard = function (ticketId) {
      const t = (state.serviceTickets || []).find(x => x.id === ticketId);
      if (!t) return;
      const balance = Math.max(0, (Number(t.chargeAmount) || 0) - (Number(t.advancePaid) || 0));
      const yr = String(t.intakeDate || "").slice(0, 4) || String(new Date().getFullYear());
      const m = String(t.ticketCode || "").match(/(\d+)$/);
      const numPart = m ? `SRV-${m[1]}` : sanitizePdfSegment(t.ticketCode, "SRV");
      const filename = `${numPart}_${sanitizePdfSegment(t.customer, "Customer")}_MF_${yr}.pdf`;

      const cssText = `.s-hdr{display:flex;justify-content:space-between;border-bottom:3px solid #7e22ce;padding-bottom:12px;margin-bottom:14px;}.s-badge{background:#7e22ce;color:#fff;font-family:monospace;font-weight:800;padding:5px 10px;border-radius:6px;font-size:13px;}.s-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;font-size:11.5px;}.s-box{background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:10px;}.s-tbl{width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:14px;}.s-tbl th,.s-tbl td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left;}.s-tbl th{background:#f1f5f9;width:165px;}`;
      const bodyHtml = `
        <div class="s-hdr">
          <div><h2 style="margin:0;font-size:19px;">Media Faktory — Service &amp; RMA Job Card</h2><p style="margin:3px 0 0;font-size:11px;color:#475569;">${escapeHtml(t.branch)} Branch • Phone: 9446242476 / 9446242404 • GSTIN: 32CWPPA4910C1Z3</p></div>
          <div style="text-align:right;"><div class="s-badge">${escapeHtml(t.ticketCode)}</div><p style="margin:5px 0 0;font-size:11px;">Intake: <strong>${escapeHtml(formatReadableDate(t.intakeDate))}</strong></p></div>
        </div>
        <div class="s-grid">
          <div class="s-box"><div style="font-size:9.5px;font-weight:700;color:#64748b;text-transform:uppercase;">Customer Details</div><strong>${escapeHtml(t.customer || "Customer")}</strong><br/>Phone: ${escapeHtml(t.phone || "—")}<br/>Location: ${escapeHtml(t.city || t.branch)}</div>
          <div class="s-box"><div style="font-size:9.5px;font-weight:700;color:#64748b;text-transform:uppercase;">Assigned Specialist</div><strong>${escapeHtml(t.assignedTo)} (${escapeHtml((typeof TECH_ROLE_LABELS !== "undefined" && TECH_ROLE_LABELS[t.assignedTo]) || "")})</strong><br/>Type: ${escapeHtml(t.serviceType)}<br/>Warranty: ${escapeHtml(t.warrantyStatus)}${t.rmaDocket ? ` • RMA #: ${escapeHtml(t.rmaDocket)}` : ""}</div>
        </div>
        <table class="s-tbl">
          <tr><th>Device / Model</th><td><strong>${escapeHtml(t.device)}</strong></td></tr>
          <tr><th>Serial Number (S/N)</th><td style="font-family:monospace;">${escapeHtml(t.serialNumber || "Not Recorded")}</td></tr>
          <tr><th>Accessories Received</th><td>${escapeHtml(t.accessories || "None")}</td></tr>
          <tr><th>Reported Issue</th><td>${escapeHtml(t.issue)}</td></tr>
          <tr><th>Diagnosis / Action</th><td>${escapeHtml(t.diagnosis || "Pending Technician Inspection")}</td></tr>
          <tr><th>Status</th><td><strong>${escapeHtml(t.status)}</strong> (Expected: ${escapeHtml(formatReadableDate(t.dueDate) || "TBD")})</td></tr>
          <tr><th>Charges &amp; Balance</th><td>Total: <strong>₹${formatINR(t.chargeAmount)}/-</strong> | Advance: <strong>₹${formatINR(t.advancePaid)}/-</strong> | Balance: <strong>₹${formatINR(balance)}/-</strong> (${escapeHtml(t.paymentStatus)})</td></tr>
        </table>
        <p style="font-size:10px;color:#475569;"><strong>Service Terms:</strong> Media Faktory is not responsible for customer data loss during diagnostics; please maintain a backup prior to service.</p>
        <div style="display:flex;justify-content:space-between;margin-top:36px;font-size:11px;"><div>___________________________<br/>Customer Signature</div><div style="text-align:right;">___________________________<br/>Media Faktory Counter (${escapeHtml(t.loggedBy || "Staff")})</div></div>
      `;
      window.mfDownloadA4Pdf(bodyHtml, cssText, filename);
    };

    // 3. Staff Work Report A4 PDF -> Report_Daily_Shaheer_MF_2026.pdf
    window.exportStaffReportPDF = function (r) {
      if (!r) return;
      const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
      const yr = String(r.periodKey || "").slice(0, 4) || String(new Date().getFullYear());
      const filename = `${sanitizePdfSegment(r.periodKey, "Report")}_${sanitizePdfSegment(r.staffName, "Staff")}_MF_${yr}.pdf`;
      const cssText = `.r-tbl{width:100%;border-collapse:collapse;margin:10px 0;font-size:11px;}.r-tbl th,.r-tbl td{border:1px solid #cbd5e1;padding:6px 8px;text-align:center;}.r-tbl th{background:#f1f5f9;}`;
      const bodyHtml = `
        <h2 style="margin:0 0 6px;border-bottom:3px solid #e11d48;padding-bottom:8px;">Media Faktory — ${escapeHtml(String(r.frequency || "daily").toUpperCase())} WORK REPORT</h2>
        <p style="font-size:11.5px;margin:6px 0 12px;"><strong>Staff:</strong> ${escapeHtml(r.staffName)} | <strong>Branch:</strong> ${escapeHtml(r.branch)} | <strong>Period:</strong> ${escapeHtml(r.periodKey)} | <strong>Shift:</strong> ${escapeHtml(r.attendance || "")}</p>
        <table class="r-tbl"><tr><th>Enq Received</th><th>Enq Attended</th><th>Follow-Ups</th><th>Quotes</th><th>Quoted Value</th><th>Deals Won</th><th>Won Value</th></tr><tr><td>${recCount}</td><td>${r.sales?.enquiries || 0}</td><td>${r.sales?.followups || 0}</td><td>${r.sales?.quotesCount || 0}</td><td>₹${formatINR(r.sales?.quotedVal || 0)}</td><td>${r.sales?.wonCount || 0}</td><td>₹${formatINR(r.sales?.wonVal || 0)}</td></tr></table>
        <table class="r-tbl"><tr><th>Repairs Done</th><th>Builds/QC</th><th>On-Site</th><th>Pending Bench</th><th>Service Collected</th></tr><tr><td>${r.service?.completed || 0}</td><td>${r.service?.buildsQc || 0}</td><td>${r.service?.onsite || 0}</td><td>${r.service?.pending || 0}</td><td>₹${formatINR(r.service?.collected || 0)}</td></tr></table>
        <table class="r-tbl"><tr><th>Invoices</th><th>Billed Total</th><th>Ready Accessories</th><th>UPI</th><th>Cash</th><th>Bank</th><th>Pending Due</th></tr><tr><td>${r.accounts?.invoicesCount || 0}</td><td>₹${formatINR(r.accounts?.billedTotal || 0)}</td><td>₹${formatINR(r.accounts?.accessoriesSales || 0)}</td><td>₹${formatINR(r.accounts?.upi || 0)}</td><td>₹${formatINR(r.accounts?.cash || 0)}</td><td>₹${formatINR(r.accounts?.bank || 0)}</td><td>₹${formatINR(r.accounts?.pendingDue || 0)}</td></tr></table>
        <p style="font-size:11.5px;"><strong>Highlights:</strong> ${escapeHtml(r.highlights || "—")}</p>
        <p style="font-size:11.5px;"><strong>Stock / Next Plan:</strong> ${escapeHtml(r.blockers || "—")}</p>
      `;
      window.mfDownloadA4Pdf(bodyHtml, cssText, filename);
    };

    // 4. Petty Cash Statement A4 PDF
    window.exportPettyCashPDF = function () {
      const today = typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "2026";
      const rowsHtml = (state.pettyCash || []).map(p => `<tr><td>${escapeHtml(p.voucher || "")}</td><td>${escapeHtml(p.dateIso || "")}</td><td>${escapeHtml(p.branch || "")}</td><td>${escapeHtml(p.paidByStaff || "")}</td><td>${escapeHtml(p.description || "")}</td><td style="text-align:right;font-family:monospace;font-weight:700;">${p.type === "LOAD" ? "+" : "-"}₹${formatINR(p.amount)}</td><td>${p.type === "LOAD" ? "Loaded" : (p.reimbursed ? "Paid" : "Unpaid")}</td></tr>`).join("");
      const cssText = `.l-tbl{width:100%;border-collapse:collapse;font-size:11px;margin-top:10px;}.l-tbl th,.l-tbl td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;}.l-tbl th{background:#f1f5f9;}`;
      const bodyHtml = `<h2 style="margin:0 0 4px;border-bottom:3px solid #d97706;padding-bottom:8px;">Media Faktory — Petty Cash &amp; GPay Statement</h2><p style="font-size:11px;color:#475569;">Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</p><table class="l-tbl"><thead><tr><th>Voucher #</th><th>Date</th><th>Branch</th><th>Staff</th><th>Description</th><th style="text-align:right;">Amount</th><th>Status</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="7">No entries</td></tr>'}</tbody></table>`;
      window.mfDownloadA4Pdf(bodyHtml, cssText, `PettyCash_${today}_MF_${today.slice(0, 4)}.pdf`);
    };

    // 5. Store Cash Book A4 PDF
    window.exportStoreCashPDF = function () {
      const today = typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "2026";
      const rowsHtml = (state.storeCash || []).map(c => `<tr><td>${escapeHtml(c.refNo || "")}</td><td>${escapeHtml(c.dateIso || "")}</td><td>${escapeHtml(c.branch || "")}</td><td>${escapeHtml(c.type || "")}</td><td>${escapeHtml(c.party || "")} (${escapeHtml(c.purpose || "")})</td><td style="text-align:right;font-family:monospace;font-weight:700;">${c.type === "CASH_IN" ? "+" : "-"}₹${formatINR(c.amount)}</td></tr>`).join("");
      const cssText = `.l-tbl{width:100%;border-collapse:collapse;font-size:11px;margin-top:10px;}.l-tbl th,.l-tbl td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;}.l-tbl th{background:#f1f5f9;}`;
      const bodyHtml = `<h2 style="margin:0 0 4px;border-bottom:3px solid #059669;padding-bottom:8px;">Media Faktory — Store Cash &amp; Bank Deposit Book</h2><p style="font-size:11px;color:#475569;">Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</p><table class="l-tbl"><thead><tr><th>Ref #</th><th>Date</th><th>Branch</th><th>Type</th><th>Party / Purpose</th><th style="text-align:right;">Amount</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="6">No entries</td></tr>'}</tbody></table>`;
      window.mfDownloadA4Pdf(bodyHtml, cssText, `StoreCash_${today}_MF_${today.slice(0, 4)}.pdf`);
    };

    // 6. Freelance Payout Statement A4 PDF
    window.exportFreelancePDF = function () {
      const today = typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "2026";
      const rowsHtml = (state.freelanceWork || []).map(f => `<tr><td>${escapeHtml(f.dateIso || "")}</td><td><strong>${escapeHtml(f.tech || "")}</strong></td><td>${escapeHtml(f.workType || "")} — ${escapeHtml(f.details || "")}</td><td style="text-align:right;font-family:monospace;font-weight:700;">₹${formatINR(f.amount)}</td><td>${f.status === "PAID" ? "Paid (" + escapeHtml(f.payoutBatchId || "") + ")" : "Unpaid"}</td></tr>`).join("");
      const cssText = `.l-tbl{width:100%;border-collapse:collapse;font-size:11px;margin-top:10px;}.l-tbl th,.l-tbl td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;}.l-tbl th{background:#f1f5f9;}`;
      const bodyHtml = `<h2 style="margin:0 0 4px;border-bottom:3px solid #0284c7;padding-bottom:8px;">Media Faktory — Technician Freelance Payout Statement</h2><p style="font-size:11px;color:#475569;">Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</p><table class="l-tbl"><thead><tr><th>Date</th><th>Technician</th><th>Work Details</th><th style="text-align:right;">Amount</th><th>Status</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="5">No entries</td></tr>'}</tbody></table>`;
      window.mfDownloadA4Pdf(bodyHtml, cssText, `Freelance_${today}_MF_${today.slice(0, 4)}.pdf`);
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { ensureAccountsStateAndDomReady(); setupMobileAppEnhancements(); bindDirectA4PdfHandlers(); });
  } else {
    ensureAccountsStateAndDomReady();
    setupMobileAppEnhancements();
    bindDirectA4PdfHandlers();
  }
})();

// ... existing code ...
  // 6. V4.9.5 — NATIVE VECTOR A4 PDF ENGINE (AUTO MULTI-PAGE, FORMAT: 1001_Rahul_Menon_MF_2026.pdf)
  function sanitizePdfSegment(str, fallback = "Customer") {
    const clean = String(str || "").trim().replace(/[^a-zA-Z0-9-]+/g, "_").replace(/^_+|_+$/g, "");
    return clean || fallback;
  }

  function buildQuotePdfFilename(issuedRef, customerName, rawDate) {
    const refStr = String(issuedRef || "").trim();
    const fallbackYear = String(rawDate || "").slice(0, 4) || String(new Date().getFullYear());
    let numPart = sanitizePdfSegment(refStr, "1001");
    let yearPart = fallbackYear;
    const m = refStr.match(/^MF-(\d{4})-(.+)$/i);
    if (m) {
      yearPart = m[1];
      numPart = sanitizePdfSegment(m[2], "1001");
    }
    const custPart = sanitizePdfSegment(customerName, "Customer");
    return `${numPart}_${custPart}_MF_${yearPart}.pdf`;
  }

  function loadScriptOnce(src, checkFn) {
    if (checkFn()) return Promise.resolve();
    window.__mfScriptPromises = window.__mfScriptPromises || {};
    if (window.__mfScriptPromises[src]) return window.__mfScriptPromises[src];
    window.__mfScriptPromises[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => (checkFn() ? resolve() : reject(new Error("Library did not initialize: " + src)));
      s.onerror = () => reject(new Error("Failed to load script: " + src));
      document.head.appendChild(s);
    });
    return window.__mfScriptPromises[src];
  }

  async function loadVectorPdfEngines() {
    await loadScriptOnce(
      "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
      () => Boolean(window.jspdf && typeof window.jspdf.jsPDF === "function")
    );
    await Promise.all([
      loadScriptOnce(
        "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js",
        () => Boolean(window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && typeof window.jspdf.jsPDF.API.autoTable === "function")
      ),
      loadScriptOnce(
        "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js",
        () => typeof window.qrcode === "function"
      ).catch(() => {})
    ]);
  }

  function buildLocalQrDataUrl(text) {
    try {
      if (typeof window.qrcode === "function") {
        const qr = window.qrcode(0, "M");
        qr.addData(String(text || ""));
        qr.make();
        return qr.createDataURL(6, 2);
      }
    } catch (e) {}
    return "";
  }

  function buildMfLogoPngDataUrl() {
    if (window.__mfLogoPngCache) return Promise.resolve(window.__mfLogoPngCache);
    return new Promise((resolve) => {
      try {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 112" width="200" height="224">
          <defs>
            <linearGradient id="g1" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#831843"/>
              <stop offset="48%" stop-color="#be185d"/>
              <stop offset="100%" stop-color="#ea580c"/>
            </linearGradient>
            <linearGradient id="g2" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#4c1d95"/>
              <stop offset="100%" stop-color="#9d174d"/>
            </linearGradient>
          </defs>
          <rect width="100" height="112" rx="14" fill="#031618"/>
          <polygon points="14,11 14,76 27,85 27,36 52,51 89,26 89,11 52,36" fill="#ffffff"/>
          <polygon points="53,63 89,39 89,54 53,78" fill="url(#g1)"/>
          <polygon points="53,89 64,81 64,96 53,104" fill="url(#g2)"/>
        </svg>`;
        const img = new Image();
        img.onload = () => {
          const c = document.createElement("canvas");
          c.width = 200;
          c.height = 224;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, 200, 224);
          window.__mfLogoPngCache = c.toDataURL("image/png");
          resolve(window.__mfLogoPngCache);
        };
        img.onerror = () => resolve("");
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      } catch (e) {
        resolve("");
      }
    });
  }

  function pdfRs(num) {
    const fn = typeof formatINR === "function" ? formatINR : (n) => String(Math.round(Number(n) || 0));
    return `Rs. ${fn(num)}`;
  }

  function cleanPdfText(str) {
    return String(str || "")
      .replace(/₹/g, "Rs. ")
      .replace(/[•●]/g, "-")
      .replace(/[—–]/g, "-")
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function addPageNumbersFooter(doc, refLabel) {
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Media Faktory  |  ${refLabel}`, 12, 291);
      doc.text(`Page ${i} of ${totalPages}`, 198, 291, { align: "right" });
    }
  }

  function bindDirectA4PdfHandlers() {
    // 1. Official Quotation A4 Vector PDF -> 1001_Rahul_Menon_MF_2026.pdf
    window.downloadOfficialPDF = async function () {
      const syncResult = typeof saveQuoteAndSyncAll === "function" ? saveQuoteAndSyncAll(true) : null;
      const issuedRef = syncResult ? syncResult.issuedRefCode : (document.getElementById("refCodeInput")?.value.trim() || (typeof generateNextRefCode === "function" ? generateNextRefCode(getTodayIsoLocal()) : "MF-2026-1001"));
      const docType = document.getElementById("docTypeInput")?.value || "Custom PC Build Quotation";
      const rawDate = document.getElementById("quoteDateInput")?.value || (typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "");
      const buildTitle = document.getElementById("buildTitleInput")?.value.trim() || "Custom PC Build";
      const customerName = document.getElementById("customerNameInput")?.value.trim() || "Valued Customer";
      const customerPhone = document.getElementById("customerPhoneInput")?.value.trim() || "";
      const branch = document.getElementById("branchSelectInput")?.value || "Calicut";
      const quoteValidity = document.getElementById("quoteValidityInput")?.value.trim() || "5 Days";
      const useCaseKey = document.getElementById("useCaseSelect")?.value || "gaming";
      const rawUseCaseLabel = (typeof USE_CASE_PRESETS !== "undefined" && USE_CASE_PRESETS[useCaseKey]?.label) || "Custom System";
      const useCaseLabel = cleanPdfText(rawUseCaseLabel) || "Custom System";
      const quoteDate = typeof formatReadableDate === "function" ? formatReadableDate(rawDate) : rawDate;
      const weekMeta = typeof getISOWeekMeta === "function" ? getISOWeekMeta(rawDate) : { weekKey: "" };
      const showItemPrices = document.getElementById("showItemPricesToggle")?.checked !== false;
      const filename = buildQuotePdfFilename(issuedRef, customerName, rawDate);

      if (typeof showToast === "function") showToast(`Generating A4 PDF: ${filename}...`, "emerald");

      try {
        await loadVectorPdfEngines();
        const logoPng = await buildMfLogoPngDataUrl();
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });

        const M = 12;          // Left & right margin (mm)
        const PW = 210;        // A4 width (mm)
        const PH = 297;        // A4 height (mm)
        const CW = PW - M * 2; // 186mm usable content width
        const BOTTOM_SAFE = 284;
        let y = 12;

        const ensureSpace = (neededMm) => {
          if (y + neededMm > BOTTOM_SAFE) {
            doc.addPage();
            y = 14;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(8.5);
            doc.setTextColor(100, 116, 139);
            doc.text(`Media Faktory - Quotation ${issuedRef} (Continued)`, M, y);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.3);
            doc.line(M, y + 2, PW - M, y + 2);
            y += 7;
          }
        };

        // --- A. TOP HEADER ---
        if (logoPng) {
          doc.addImage(logoPng, "PNG", M, y, 16, 18);
        }
        const brandX = logoPng ? M + 19 : M;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(15, 23, 42);
        doc.text("Media Faktory", brandX, y + 5.2);

        // GSTIN pill
        doc.setFillColor(253, 242, 248);
        doc.setDrawColor(251, 207, 232);
        doc.setLineWidth(0.25);
        doc.roundedRect(brandX, y + 7, 46, 5.2, 1.2, 1.2, "FD");
        doc.setFont("courier", "bold");
        doc.setFontSize(8);
        doc.setTextColor(190, 24, 93);
        doc.text("GSTIN: 32CWPPA4910C1Z3", brandX + 2, y + 10.6);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text("VV Building, Makolath Lane, Opp Coronation Theatre", brandX, y + 15.8);
        doc.text("Calicut, Kerala - 673004", brandX, y + 19.6);
        doc.text("Phone: 9446242476 / 9446242404", brandX, y + 23.4);
        doc.text("Email: mediafaktory.in@gmail.com  |  Web: https://mediafaktory.in/", brandX, y + 27.2);

        // Right-aligned Quotation # badge (auto-sized width so REV numbers NEVER wrap)
        const badgeText = `QUOTATION #: ${issuedRef}`;
        doc.setFont("courier", "bold");
        doc.setFontSize(9.5);
        const badgeW = Math.max(54, doc.getTextWidth(badgeText) + 8);
        const badgeX = PW - M - badgeW;
        doc.setFillColor(190, 24, 93);
        doc.roundedRect(badgeX, y, badgeW, 7.5, 1.8, 1.8, "F");
        doc.setTextColor(255, 255, 255);
        doc.text(badgeText, badgeX + badgeW / 2, y + 5, { align: "center" });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        doc.text("ORIGINAL FOR RECIPIENT", PW - M, y + 12, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.2);
        doc.setTextColor(51, 65, 85);
        doc.text(`Quotation Date: ${quoteDate}`, PW - M, y + 16.5, { align: "right" });
        doc.text("Place of Supply: Kerala (32)", PW - M, y + 20.5, { align: "right" });
        if (weekMeta.weekKey) {
          doc.text(`Batch / Week: ${weekMeta.weekKey}`, PW - M, y + 24.5, { align: "right" });
        }

        // Crimson divider
        y += 30.5;
        doc.setDrawColor(157, 23, 77);
        doc.setLineWidth(0.9);
        doc.line(M, y, PW - M, y);
        y += 4.5;

        // --- B. 3-COLUMN BUYER / REF CARD ---
        const colW = CW / 3;
        const buyerLine = customerPhone ? `${customerName} | ${customerPhone}` : customerName;
        const buyerWrapped = doc.splitTextToSize(cleanPdfText(buyerLine), colW - 6);
        const refWrapped = doc.splitTextToSize(issuedRef, colW - 6);
        const branchWrapped = doc.splitTextToSize(`${branch} Branch | ${quoteValidity}`, colW - 6);
        const cardH = Math.max(14, 7 + Math.max(buyerWrapped.length, refWrapped.length, branchWrapped.length) * 4.2);

        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(M, y, CW, cardH, 2, 2, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(100, 116, 139);
        doc.text("QUOTATION REFERENCE ID", M + 3.5, y + 4.8);
        doc.text("DETAILS OF BUYER / BILLED TO", M + colW + 3.5, y + 4.8);
        doc.text("ISSUING BRANCH & VALIDITY", M + colW * 2 + 3.5, y + 4.8);

        doc.setFont("courier", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(190, 24, 93);
        doc.text(refWrapped, M + 3.5, y + 10);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.2);
        doc.setTextColor(15, 23, 42);
        doc.text(buyerWrapped, M + colW + 3.5, y + 10);
        doc.text(branchWrapped, M + colW * 2 + 3.5, y + 10);
        y += cardH + 4;

        // --- C. DARK TITLE BAR ---
        doc.setFillColor(15, 23, 42);
        doc.roundedRect(M, y, CW, 10, 1.8, 1.8, "F");
        doc.setFillColor(225, 29, 72);
        doc.rect(M, y, 2, 10, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        const titleText = cleanPdfText(`${docType}: ${buildTitle}`);
        doc.text(titleText, M + 5, y + 6.4);

        // Use-Case pill on right
        doc.setFontSize(8);
        const ucW = Math.max(22, doc.getTextWidth(useCaseLabel) + 7);
        const ucX = PW - M - ucW - 3;
        doc.setFillColor(190, 24, 93);
        doc.roundedRect(ucX, y + 2, ucW, 6, 3, 3, "F");
        doc.setTextColor(255, 255, 255);
        doc.text(useCaseLabel, ucX + ucW / 2, y + 6, { align: "center" });
        y += 13;

        // --- D. COMPONENTS TABLE (AUTO-PAGINATED VECTOR TABLE) ---
        let totalFinal = 0;
        const tableHead = showItemPrices
          ? [["Sr.", "Category", "Name of Product / Component Specification", "Warranty", "Qty", "Unit Rate", "Total (Incl. GST)"]]
          : [["Sr.", "Category", "Name of Product / Component Specification", "Warranty", "Qty"]];

        const tableBody = (state.components || []).map((row, i) => {
          const qty = Math.max(1, parseInt(row.qty, 10) || 1);
          const unitFinal = calculateUnitFinalPrice(row);
          const finalPrice = calculateFinalPrice(row);
          totalFinal += finalPrice;
          const baseCols = [
            String(i + 1),
            cleanPdfText(row.category),
            cleanPdfText(String(row.name || "").toUpperCase()),
            cleanPdfText(row.warranty || "3 Years"),
            String(qty)
          ];
          return showItemPrices ? [...baseCols, pdfRs(unitFinal), `${pdfRs(finalPrice)}/-`] : baseCols;
        });

        const colStyles = showItemPrices
          ? {
              0: { cellWidth: 10, halign: "center", textColor: [100, 116, 139] },
              1: { cellWidth: 26, fontStyle: "bold", textColor: [30, 41, 59] },
              2: { cellWidth: 74, textColor: [30, 41, 59] },
              3: { cellWidth: 18, halign: "center", textColor: [71, 85, 105] },
              4: { cellWidth: 10, halign: "center", fontStyle: "bold", textColor: [15, 23, 42] },
              5: { cellWidth: 23, halign: "right", font: "courier", textColor: [71, 85, 105] },
              6: { cellWidth: 25, halign: "right", font: "courier", fontStyle: "bold", textColor: [15, 23, 42] }
            }
          : {
              0: { cellWidth: 12, halign: "center", textColor: [100, 116, 139] },
              1: { cellWidth: 32, fontStyle: "bold", textColor: [30, 41, 59] },
              2: { cellWidth: 108, textColor: [30, 41, 59] },
              3: { cellWidth: 22, halign: "center", textColor: [71, 85, 105] },
              4: { cellWidth: 12, halign: "center", fontStyle: "bold", textColor: [15, 23, 42] }
            };

        doc.autoTable({
          startY: y,
          head: tableHead,
          body: tableBody,
          margin: { left: M, right: M, top: 14, bottom: 16 },
          theme: "plain",
          styles: {
            font: "helvetica",
            fontSize: 8.5,
            cellPadding: { top: 2.6, right: 2.2, bottom: 2.6, left: 2.2 },
            lineColor: [226, 232, 240],
            lineWidth: { bottom: 0.25 },
            valign: "middle",
            overflow: "linebreak"
          },
          headStyles: {
            fillColor: [241, 245, 249],
            textColor: [15, 23, 42],
            fontStyle: "bold",
            fontSize: 8.3,
            lineColor: [203, 213, 225],
            lineWidth: { bottom: 0.5 }
          },
          columnStyles: colStyles
        });

        y = doc.lastAutoTable.finalY + 4;

        // --- E. TOTAL AMOUNT BAR ---
        ensureSpace(14);
        doc.setFillColor(253, 242, 248);
        doc.setDrawColor(249, 168, 212);
        doc.setLineWidth(0.35);
        doc.roundedRect(M, y, CW, 11, 2, 2, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(157, 23, 77);
        doc.text(`Total Amount (All Inclusive of 18% GST): ${pdfRs(totalFinal)}/-`, PW - M - 4, y + 7.2, { align: "right" });
        y += 16;

        // --- F. SYSTEM WORKFLOW HIGHLIGHTS ---
        const highlights = (state.highlights || []).filter(h => h && (h.title || h.desc));
        if (highlights.length > 0) {
          // Estimate height of highlights block
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          const hlLines = highlights.map(h => {
            const full = cleanPdfText(`${h.title ? h.title + ": " : ""}${h.desc || ""}`);
            return { title: cleanPdfText(h.title || ""), lines: doc.splitTextToSize(`- ${full}`, CW - 4) };
          });
          const hlHeight = 8 + hlLines.reduce((s, item) => s + item.lines.length * 4 + 1.5, 0);
          ensureSpace(Math.min(hlHeight, 55));

          doc.setFont("helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text("System Workflow Highlights", M, y);
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.3);
          doc.line(M, y + 1.8, PW - M, y + 1.8);
          y += 6;

          doc.setFont("helvetica", "normal");
          doc.setFontSize(8.5);
          doc.setTextColor(51, 65, 85);
          hlLines.forEach(item => {
            ensureSpace(item.lines.length * 4 + 2);
            doc.text(item.lines, M + 2, y);
            y += item.lines.length * 4 + 1.5;
          });
          y += 3;
        }

        // --- G. BANK & NEFT / RTGS / UPI QR BOX ---
        ensureSpace(36);
        const payBoxH = 33;
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(M, y, CW, payBoxH, 2.2, 2.2, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.8);
        doc.setTextColor(15, 23, 42);
        doc.text("BANK & NEFT / RTGS / UPI DETAILS", M + 4, y + 6.5);

        const bankRows = [
          ["Bank Name:", "Canara Bank", "Account Name:", "Media Faktory"],
          ["Branch:", "Chalappuram", "Account Number:", "125006331023"],
          ["IFSC Code:", "CNRB0001144", "UPI ID:", "mediafaktorytech@ybl"]
        ];
        let by = y + 13;
        bankRows.forEach((r, idx) => {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8.3);
          doc.setTextColor(15, 23, 42);
          doc.text(r[0], M + 4, by);
          doc.setFont(idx === 2 ? "courier" : "helvetica", idx === 1 ? "normal" : "bold");
          doc.setTextColor(51, 65, 85);
          doc.text(r[1], M + 26, by);

          doc.setFont("helvetica", "bold");
          doc.setTextColor(15, 23, 42);
          doc.text(r[2], M + 74, by);
          doc.setFont(idx >= 1 ? "courier" : "helvetica", "bold");
          doc.setTextColor(idx === 2 ? 190 : 15, idx === 2 ? 24 : 23, idx === 2 ? 93 : 42);
          doc.text(r[3], M + 104, by);
          by += 6.2;
        });

        // Local UPI QR Code box on right
        const qrCardW = 30;
        const qrCardX = PW - M - qrCardW - 3;
        const qrCardY = y + 2.5;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(qrCardX, qrCardY, qrCardW, 28, 1.5, 1.5, "FD");

        const upiUri = `upi://pay?pa=mediafaktorytech@ybl&pn=Media%20Faktory&am=${totalFinal}&cu=INR`;
        const qrDataUrl = buildLocalQrDataUrl(upiUri);
        if (qrDataUrl) {
          doc.addImage(qrDataUrl, "GIF", qrCardX + 5, qrCardY + 1.5, 20, 20);
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.setTextColor(15, 23, 42);
        doc.text("Scan to Pay via UPI", qrCardX + qrCardW / 2, qrCardY + 23.6, { align: "center" });
        doc.setFont("courier", "normal");
        doc.setFontSize(5.8);
        doc.setTextColor(100, 116, 139);
        doc.text("mediafaktorytech@ybl", qrCardX + qrCardW / 2, qrCardY + 26.5, { align: "center" });
        y += payBoxH + 4.5;

        // --- H. TERMS & CONDITIONS + AUTHORISED SIGNATORY ---
        ensureSpace(34);
        const termsLines = [
          `- All prices include GST. Payment must be made in full before delivery.`,
          `- Warranty is covered directly by the respective manufacturer; claims require the original invoice.`,
          `- Quotation validity: ${quoteValidity} | Fixed Price Sales - No Bargaining. Delivery is subject to stock availability.`
        ];
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.roundedRect(M, y, CW, 19.5, 1.8, 1.8, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(`Terms & Conditions (Ref: ${issuedRef}):`, M + 3.5, y + 4.8);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.6);
        doc.setTextColor(71, 85, 105);
        termsLines.forEach((line, idx) => {
          doc.text(line, M + 3.5, y + 9.2 + idx * 3.8);
        });
        y += 24;

        // Footer Signatory
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(M, y, PW - M, y);
        y += 5;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.2);
        doc.setTextColor(51, 65, 85);
        doc.text("Media Faktory  |  https://mediafaktory.in/  |  mediafaktory.in@gmail.com", M, y);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.8);
        doc.setTextColor(100, 116, 139);
        doc.text(`Ref: ${issuedRef}  |  Place of Supply: Kerala (32)`, M, y + 4);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        doc.text("For Media Faktory", PW - M, y, { align: "right" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("Authorised Signatory", PW - M, y + 4.2, { align: "right" });

        addPageNumbersFooter(doc, `Ref: ${issuedRef}`);
        doc.save(filename);
        if (typeof showToast === "function") showToast(`Downloaded ${filename}`, "emerald");
      } catch (err) {
        console.error("Vector Quotation PDF error:", err);
        if (typeof showToast === "function") showToast("Could not generate PDF. Check internet connection.", "amber");
      }
    };

    // 2. Service & RMA Job Card A4 Vector PDF -> SRV-101_Customer_MF_2026.pdf
    window.printServiceJobCard = async function (ticketId) {
      const t = (state.serviceTickets || []).find(x => x.id === ticketId);
      if (!t) return;
      const balance = Math.max(0, (Number(t.chargeAmount) || 0) - (Number(t.advancePaid) || 0));
      const yr = String(t.intakeDate || "").slice(0, 4) || String(new Date().getFullYear());
      const m = String(t.ticketCode || "").match(/(\d+)$/);
      const numPart = m ? `SRV-${m[1]}` : sanitizePdfSegment(t.ticketCode, "SRV");
      const filename = `${numPart}_${sanitizePdfSegment(t.customer, "Customer")}_MF_${yr}.pdf`;

      try {
        await loadVectorPdfEngines();
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
        const M = 12, PW = 210, CW = 186;
        let y = 14;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(15);
        doc.setTextColor(15, 23, 42);
        doc.text("Media Faktory - Service & RMA Job Card", M, y);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(`${t.branch || "Calicut"} Branch  |  Phone: 9446242476 / 9446242404  |  GSTIN: 32CWPPA4910C1Z3`, M, y + 5.5);

        doc.setFillColor(126, 34, 206);
        doc.roundedRect(PW - M - 44, y - 5, 44, 7.5, 1.5, 1.5, "F");
        doc.setFont("courier", "bold");
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        doc.text(String(t.ticketCode || "MF-SRV"), PW - M - 22, y + 0.2, { align: "center" });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.2);
        doc.setTextColor(51, 65, 85);
        doc.text(`Intake: ${formatReadableDate(t.intakeDate)}`, PW - M, y + 6.5, { align: "right" });

        doc.setDrawColor(126, 34, 206);
        doc.setLineWidth(0.8);
        doc.line(M, y + 9.5, PW - M, y + 9.5);
        y += 14;

        doc.autoTable({
          startY: y,
          margin: { left: M, right: M },
          theme: "grid",
          styles: { font: "helvetica", fontSize: 9, cellPadding: 3, lineColor: [203, 213, 225] },
          columnStyles: { 0: { cellWidth: 46, fillColor: [241, 245, 249], fontStyle: "bold", textColor: [30, 41, 59] }, 1: { cellWidth: 140, textColor: [15, 23, 42] } },
          body: [
            ["Customer Details", cleanPdfText(`${t.customer || "Customer"}  |  Phone: ${t.phone || "-"}  |  ${t.city || t.branch || ""}`)],
            ["Assigned Specialist", cleanPdfText(`${t.assignedTo || ""} (${(typeof TECH_ROLE_LABELS !== "undefined" && TECH_ROLE_LABELS[t.assignedTo]) || ""})  |  ${t.serviceType || ""}`)],
            ["Warranty / RMA", cleanPdfText(`${t.warrantyStatus || ""}${t.rmaDocket ? "  |  RMA #: " + t.rmaDocket : ""}`)],
            ["Device / Model", cleanPdfText(t.device || "")],
            ["Serial Number (S/N)", cleanPdfText(t.serialNumber || "Not Recorded")],
            ["Accessories Received", cleanPdfText(t.accessories || "None")],
            ["Reported Issue", cleanPdfText(t.issue || "")],
            ["Diagnosis / Action", cleanPdfText(t.diagnosis || "Pending Technician Inspection")],
            ["Current Status", cleanPdfText(`${t.status || ""}  (Expected: ${formatReadableDate(t.dueDate) || "TBD"})`)],
            ["Charges & Balance", `Total: ${pdfRs(t.chargeAmount)}/-  |  Advance: ${pdfRs(t.advancePaid)}/-  |  Balance: ${pdfRs(balance)}/- (${t.paymentStatus || "Unpaid"})`]
          ]
        });

        y = doc.lastAutoTable.finalY + 8;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text("Service Terms: Media Faktory is not responsible for customer data loss during hardware/OS diagnostics; please maintain a complete backup prior to service.", M, y, { maxWidth: CW });

        y += 22;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.8);
        doc.setTextColor(15, 23, 42);
        doc.text("___________________________", M, y);
        doc.text("Customer Signature", M, y + 5);
        doc.text("___________________________", PW - M, y, { align: "right" });
        doc.text(`Media Faktory Counter (${cleanPdfText(t.loggedBy || "Staff")})`, PW - M, y + 5, { align: "right" });

        addPageNumbersFooter(doc, String(t.ticketCode || "Service Job Card"));
        doc.save(filename);
        if (typeof showToast === "function") showToast(`Downloaded ${filename}`, "emerald");
      } catch (err) {
        console.error("Service PDF error:", err);
      }
    };

    // 3. Staff Work Report A4 Vector PDF
    window.exportStaffReportPDF = async function (r) {
      if (!r) return;
      const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
      const yr = String(r.periodKey || "").slice(0, 4) || String(new Date().getFullYear());
      const filename = `${sanitizePdfSegment(r.periodKey, "Report")}_${sanitizePdfSegment(r.staffName, "Staff")}_MF_${yr}.pdf`;

      try {
        await loadVectorPdfEngines();
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
        const M = 12, PW = 210, CW = 186;
        let y = 14;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(15, 23, 42);
        doc.text(`Media Faktory - ${String(r.frequency || "daily").toUpperCase()} WORK REPORT`, M, y);
        doc.setDrawColor(225, 29, 72);
        doc.setLineWidth(0.8);
        doc.line(M, y + 3, PW - M, y + 3);
        y += 9;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);
        doc.text(cleanPdfText(`Staff: ${r.staffName}   |   Branch: ${r.branch}   |   Period: ${r.periodKey}   |   Shift: ${r.attendance || "-"}`), M, y);
        y += 6;

        const tblOpts = { margin: { left: M, right: M }, theme: "grid", styles: { fontSize: 8.5, halign: "center", cellPadding: 2.5 }, headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" } };

        doc.autoTable({ ...tblOpts, startY: y, head: [["Enq Received", "Enq Attended", "Follow-Ups", "Quotes", "Quoted Value", "Deals Won", "Won Value"]], body: [[recCount, r.sales?.enquiries || 0, r.sales?.followups || 0, r.sales?.quotesCount || 0, pdfRs(r.sales?.quotedVal || 0), r.sales?.wonCount || 0, pdfRs(r.sales?.wonVal || 0)]] });
        doc.autoTable({ ...tblOpts, startY: doc.lastAutoTable.finalY + 5, head: [["Repairs Done", "Builds / QC", "On-Site Visits", "Pending Bench", "Service Collected"]], body: [[r.service?.completed || 0, r.service?.buildsQc || 0, r.service?.onsite || 0, r.service?.pending || 0, pdfRs(r.service?.collected || 0)]] });
        doc.autoTable({ ...tblOpts, startY: doc.lastAutoTable.finalY + 5, head: [["Invoices", "Billed Total", "Ready Accessories", "UPI", "Cash", "Bank", "Pending Due"]], body: [[r.accounts?.invoicesCount || 0, pdfRs(r.accounts?.billedTotal || 0), pdfRs(r.accounts?.accessoriesSales || 0), pdfRs(r.accounts?.upi || 0), pdfRs(r.accounts?.cash || 0), pdfRs(r.accounts?.bank || 0), pdfRs(r.accounts?.pendingDue || 0)]] });

        y = doc.lastAutoTable.finalY + 8;
        doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(15, 23, 42);
        doc.text("Highlights:", M, y);
        doc.setFont("helvetica", "normal"); doc.setTextColor(51, 65, 85);
        const hl = doc.splitTextToSize(cleanPdfText(r.highlights || "-"), CW);
        doc.text(hl, M, y + 4.5);
        y += 7 + hl.length * 4.2;

        doc.setFont("helvetica", "bold"); doc.setTextColor(15, 23, 42);
        doc.text("Stock / Next Plan:", M, y);
        doc.setFont("helvetica", "normal"); doc.setTextColor(51, 65, 85);
        doc.text(doc.splitTextToSize(cleanPdfText(r.blockers || "-"), CW), M, y + 4.5);

        addPageNumbersFooter(doc, `${r.staffName} (${r.periodKey})`);
        doc.save(filename);
        if (typeof showToast === "function") showToast(`Downloaded ${filename}`, "emerald");
      } catch (err) {
        console.error("Report PDF error:", err);
      }
    };

    // Helper for Multi-Page Ledger A4 PDFs (Petty Cash, Store Cash, Freelance)
    async function exportLedgerTablePdf(title, accentRgb, head, body, filename) {
      try {
        await loadVectorPdfEngines();
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
        const M = 12, PW = 210;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(15, 23, 42);
        doc.text(title, M, 15);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.2);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, M, 20.5);
        doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        doc.setLineWidth(0.8);
        doc.line(M, 23, PW - M, 23);

        doc.autoTable({
          startY: 27,
          head: [head],
          body: body.length ? body : [["No entries recorded"]],
          margin: { left: M, right: M, top: 14, bottom: 16 },
          theme: "grid",
          styles: { font: "helvetica", fontSize: 8.2, cellPadding: 2.3, lineColor: [203, 213, 225] },
          headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" }
        });

        addPageNumbersFooter(doc, title);
        doc.save(filename);
        if (typeof showToast === "function") showToast(`Downloaded ${filename}`, "emerald");
      } catch (err) {
        console.error("Ledger PDF error:", err);
      }
    }

    // 4. Petty Cash Statement A4 Vector PDF
    window.exportPettyCashPDF = function () {
      const today = typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "2026";
      const rows = (state.pettyCash || []).map(p => [
        p.voucher || "", p.dateIso || "", p.branch || "", cleanPdfText(p.paidByStaff || ""),
        cleanPdfText(p.description || ""), `${p.type === "LOAD" ? "+" : "-"}${pdfRs(p.amount)}`,
        p.type === "LOAD" ? "Loaded" : (p.reimbursed ? "Paid" : "Unpaid")
      ]);
      exportLedgerTablePdf("Media Faktory - Petty Cash & GPay Statement", [217, 119, 6], ["Voucher #", "Date", "Branch", "Staff", "Description", "Amount", "Status"], rows, `PettyCash_${today}_MF_${today.slice(0, 4)}.pdf`);
    };

    // 5. Store Cash Book A4 Vector PDF
    window.exportStoreCashPDF = function () {
      const today = typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "2026";
      const rows = (state.storeCash || []).map(c => [
        c.refNo || "", c.dateIso || "", c.branch || "", c.type || "",
        cleanPdfText(`${c.party || ""} (${c.purpose || ""})`), `${c.type === "CASH_IN" ? "+" : "-"}${pdfRs(c.amount)}`
      ]);
      exportLedgerTablePdf("Media Faktory - Store Cash & Bank Deposit Book", [5, 150, 105], ["Ref #", "Date", "Branch", "Type", "Party / Purpose", "Amount"], rows, `StoreCash_${today}_MF_${today.slice(0, 4)}.pdf`);
    };

    // 6. Freelance Payout Statement A4 Vector PDF
    window.exportFreelancePDF = function () {
      const today = typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "2026";
      const rows = (state.freelanceWork || []).map(f => [
        f.dateIso || "", cleanPdfText(f.tech || ""), cleanPdfText(`${f.workType || ""} - ${f.details || ""}`),
        pdfRs(f.amount), f.status === "PAID" ? `Paid (${f.payoutBatchId || ""})` : "Unpaid"
      ]);
      exportLedgerTablePdf("Media Faktory - Technician Freelance Payout Statement", [2, 132, 199], ["Date", "Technician", "Work Details", "Amount", "Status"], rows, `Freelance_${today}_MF_${today.slice(0, 4)}.pdf`);
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { ensureAccountsStateAndDomReady(); setupMobileAppEnhancements(); bindDirectA4PdfHandlers(); });
  } else {
    ensureAccountsStateAndDomReady();
    setupMobileAppEnhancements();
    bindDirectA4PdfHandlers();
  }
})();