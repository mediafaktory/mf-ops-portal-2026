/**
 * ============================================================================
 * MEDIA FAKTORY V4.8 — STANDALONE DROP-IN EXTENSION MODULE
 * ============================================================================
 * Adds:
 *  1. Direct Edit Modal for Pre-Built PC Sets (4. Pre-Built PCs)
 *  2. 1-Click & Bulk Push Pending Enquiries to Google Sheet (1. Enquiries)
 *  3. Stock Qty badges (-/+) & In-Stock Sorting in Master Sheet (5. Master Sheet)
 *  4. Mobile-First App UI + Capacitor Android/iOS Native Bridge
 */

(function () {
  if (window.__MF_V48_LOADED__) return;
  window.__MF_V48_LOADED__ = true;

  let editingPrebuiltParts = [];
  let activeGeneratorMobPane = "parts";

  // 1. PRE-BUILT PC SET EDITOR MODAL
  function ensurePrebuiltEditModalExists() {
    if (document.getElementById("prebuiltEditModal")) return;
    const modalHtml = `
      <div id="prebuiltEditModal" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div class="bg-[#1e293b] border border-cyan-500/40 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
          <div class="px-5 py-4 border-b border-[#334155] flex items-center justify-between gap-3 bg-[#0f172a]">
            <div class="flex items-center gap-2 min-w-0">
              <span id="pbeBuildNumBadge" class="px-2.5 py-0.5 rounded-md font-mono text-xs font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">Build #1</span>
              <h3 class="text-sm sm:text-base font-bold text-white truncate">✏️ Edit Pre-Built PC Set</h3>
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
                  <option value="gaming">🎮 Gaming</option>
                  <option value="vfx">🎬 VFX &amp; 3D Rendering</option>
                  <option value="autocad">📐 AutoCAD &amp; Drafting</option>
                  <option value="editing">📸 Photo / Video Editing</option>
                  <option value="printing">🖨️ Digital Printing</option>
                  <option value="office">💼 Office &amp; Everyday</option>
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
                <button type="button" onclick="syncPrebuiltPartsFromMasterPrices()" class="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 font-bold cursor-pointer">🔄 Refresh Master Prices</button>
                <button type="button" onclick="addPrebuiltEditRow()" class="px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 font-bold cursor-pointer">+ Add Component</button>
              </div>
            </div>
            <div id="pbePartsContainer" class="space-y-2"></div>
          </div>
          <div class="px-5 py-3.5 border-t border-[#334155] bg-[#0f172a] flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-400">Updates existing Build # without creating duplicates</span>
            <div class="flex items-center gap-2">
              <button type="button" onclick="closeModal('prebuiltEditModal')" class="px-3.5 py-2 rounded-xl bg-[#1e293b] text-slate-300 border border-[#334155] cursor-pointer">Cancel</button>
              <button type="button" onclick="savePrebuiltSetEdits()" class="px-4 py-2 rounded-xl font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow cursor-pointer">💾 Save Pre-Built Set</button>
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
    if (typeof showToast === "function") showToast(`✅ Updated ${set.buildName}!`, "emerald");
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
        editBtn.textContent = "✏️ Edit";
        editBtn.onclick = () => window.openPrebuiltEditModal(setId);
        parentRow.insertBefore(editBtn, loadBtn.nextSibling);
      });
    };
  }

  // 2. 1-CLICK & BULK PUSH PENDING ENQUIRIES TO GOOGLE SHEET
  window.pushSingleEnquiryToSheet = async function (enqId, btnEl) {
    if (!state.sheetSyncUrl) { if (typeof showToast === "function") showToast("Google Sheet Web App URL is not configured.", "amber"); return; }
    const enq = (state.enquiries || []).find(e => e.id === enqId);
    if (!enq) return;
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Pushing..."; }
    const ok = typeof syncEnquiryToGoogleSheet === "function" ? await syncEnquiryToGoogleSheet(enq) : false;
    if (ok) {
      if (typeof showToast === "function") showToast(`✅ Pushed "${enq.customer || enq.phone}" to Google Sheet!`, "emerald");
      if (typeof renderEnquiriesList === "function") renderEnquiriesList();
    } else {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = "📤 Push Now"; }
      if (typeof showToast === "function") showToast("⚠️ Failed to push to Google Sheet. Check internet or Apps Script URL.", "amber");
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
        pushBtn.textContent = "📤 Push Now";
        pushBtn.onclick = () => window.pushSingleEnquiryToSheet(enqId, pushBtn);
        span.replaceWith(pushBtn);
      });
      const pendingCount = (state.enquiries || []).filter(e => !e.sheetSynced).length;
      let bulkBar = document.getElementById("v48EnqPendingBulkBar");
      if (pendingCount > 0) {
        if (!bulkBar) {
          bulkBar = document.createElement("div");
          bulkBar.id = "v48EnqPendingBulkBar";
          bulkBar.className = "bg-amber-950/50 border border-amber-500/45 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-lg";
          feed.parentElement.insertBefore(bulkBar, feed);
        }
        bulkBar.innerHTML = `<div class="flex items-center gap-2 text-amber-200"><span class="px-2 py-0.5 rounded-md bg-amber-500/25 font-mono font-bold text-amber-300">${pendingCount}</span><span>enquir${pendingCount === 1 ? "y is" : "ies are"} waiting to sync to Google Sheets.</span></div><button type="button" onclick="pushAllPendingToSheet()" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow transition cursor-pointer">📤 Push All Pending to Sheet (${pendingCount})</button>`;
      } else if (bulkBar) {
        bulkBar.remove();
      }
    };
  }

  // 3. MASTER SHEET STOCK QUANTITY & IN-STOCK SORTING
  window.adjustMasterStockQty = function (itemId, delta) {
    if (typeof hasPermission === "function" && !hasPermission("canEditMasterPrices")) {
      if (typeof showToast === "function") showToast("You do not have permission to edit stock.", "amber");
      return;
    }
    const item = (state.masterItems || []).find(m => m.id === itemId);
    if (!item) return;
    item.stockQty = Math.max(0, (Number(item.stockQty) || 0) + delta);
    item.updatedAt = Date.now();
    if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage();
    if (typeof renderMasterSheet === "function") renderMasterSheet();
  };

  function injectMasterStockSortOptions() {
    const sortSel = document.getElementById("masterSortSelect");
    if (!sortSel || sortSel.querySelector('option[value="stock_desc"]')) return;
    const opt1 = document.createElement("option");
    opt1.value = "stock_desc";
    opt1.textContent = "📦 In Stock First (High → Low Qty)";
    sortSel.insertBefore(opt1, sortSel.firstChild);
    const opt2 = document.createElement("option");
    opt2.value = "stock_only";
    opt2.textContent = "✅ Show In-Stock Items Only";
    sortSel.insertBefore(opt2, opt1.nextSibling);
  }

  function injectMasterModalStockField() {
    const priceInput = document.getElementById("singleMasterPrice");
    if (!priceInput || document.getElementById("singleMasterStockQty")) return;
    const gridRow = priceInput.closest(".grid");
    if (!gridRow) return;
    const stockWrap = document.createElement("div");
    stockWrap.className = "col-span-2";
    stockWrap.innerHTML = `<label class="block text-slate-300 font-medium mb-1">In-Stock Quantity (0 = Out of Stock)</label><input type="number" id="singleMasterStockQty" min="0" step="1" value="0" class="w-full bg-[#0f172a] border border-emerald-500/40 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold outline-none" />`;
    gridRow.appendChild(stockWrap);
  }

  if (typeof window.openAddMasterItemModal === "function") {
    const origOpenAddMaster = window.openAddMasterItemModal;
    window.openAddMasterItemModal = function () { origOpenAddMaster.apply(this, arguments); injectMasterModalStockField(); const sInp = document.getElementById("singleMasterStockQty"); if (sInp) sInp.value = "0"; };
  }

  if (typeof window.openEditMasterItemModal === "function") {
    const origOpenEditMaster = window.openEditMasterItemModal;
    window.openEditMasterItemModal = function (itemId) { origOpenEditMaster.apply(this, arguments); injectMasterModalStockField(); const item = (state.masterItems || []).find(m => m.id === itemId); const sInp = document.getElementById("singleMasterStockQty"); if (sInp) sInp.value = item ? (Number(item.stockQty) || 0) : 0; };
  }

  if (typeof window.saveSingleMasterItem === "function") {
    const origSaveSingleMaster = window.saveSingleMasterItem;
    window.saveSingleMasterItem = function () {
      const editId = document.getElementById("editMasterItemId")?.value;
      const rawName = (document.getElementById("singleMasterName")?.value || "").trim();
      const cat = document.getElementById("singleMasterCat")?.value || "Other";
      const stockQty = Math.max(0, parseInt(document.getElementById("singleMasterStockQty")?.value, 10) || 0);
      origSaveSingleMaster.apply(this, arguments);
      const target = editId ? (state.masterItems || []).find(m => m.id === editId) : (state.masterItems || []).find(m => m.category === cat && m.name.includes(rawName.toUpperCase()));
      if (target) { target.stockQty = stockQty; if (typeof persistDatabaseToStorage === "function") persistDatabaseToStorage(); if (typeof renderMasterSheet === "function") renderMasterSheet(); }
    };
  }

  if (typeof window.renderMasterSheet === "function") {
    const origRenderMasterSheet = window.renderMasterSheet;
    window.renderMasterSheet = function () {
      injectMasterStockSortOptions();
      const sortSel = document.getElementById("masterSortSelect");
      const activeSort = sortSel ? sortSel.value : "price_asc";
      if (activeSort === "stock_desc" || activeSort === "stock_only") {
        state.masterItems.sort((a, b) => (Number(b.stockQty) || 0) - (Number(a.stockQty) || 0));
      }
      origRenderMasterSheet.apply(this, arguments);
      const tbody = document.getElementById("masterTableBody");
      if (!tbody) return;
      const canEdit = typeof hasPermission === "function" ? hasPermission("canEditMasterPrices") : true;
      tbody.querySelectorAll("tr").forEach(tr => {
        const quoteBtn = tr.querySelector("button[onclick^=\"addMasterItemToQuote('\"");
        if (!quoteBtn) return;
        const m = quoteBtn.getAttribute("onclick").match(/addMasterItemToQuote\('([^']+)'\)/);
        if (!m) return;
        const item = (state.masterItems || []).find(x => x.id === m[1]);
        if (!item) return;
        const qty = Number(item.stockQty) || 0;
        if (activeSort === "stock_only" && qty <= 0) { tr.style.display = "none"; return; }
        const nameCell = tr.children[2];
        if (nameCell && !nameCell.querySelector(".v48-stock-pill")) {
          const badgeWrap = document.createElement("div");
          badgeWrap.className = "v48-stock-pill mt-1 inline-flex items-center gap-1.5";
          badgeWrap.innerHTML = qty > 0
            ? `<span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">✅ In Stock: ${qty}</span>`
            : `<span class="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-800 text-slate-400 border border-[#334155]">Out of Stock (0)</span>`;
          if (canEdit) {
            badgeWrap.innerHTML += `<button type="button" onclick="adjustMasterStockQty('${item.id}', -1)" class="px-1.5 py-0.2 rounded bg-[#1e293b] hover:bg-slate-700 text-slate-200 border border-[#334155] font-mono font-bold cursor-pointer">−</button><button type="button" onclick="adjustMasterStockQty('${item.id}', 1)" class="px-1.5 py-0.2 rounded bg-[#1e293b] hover:bg-slate-700 text-emerald-300 border border-[#334155] font-mono font-bold cursor-pointer">+</button>`;
          }
          nameCell.appendChild(badgeWrap);
        }
      });
    };
  }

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
      bar.className = "lg:hidden col-span-full bg-[#1e293b] border border-[#334155] rounded-2xl p-1.5 flex items-center gap-1.5 shadow-lg sticky top-[54px] z-20";
      bar.innerHTML = `<button type="button" id="v48GenMobBtn_parts" onclick="setGeneratorMobilePane('parts')" class="flex-1 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white shadow cursor-pointer">🛠️ Build Parts</button><button type="button" id="v48GenMobBtn_preview" onclick="setGeneratorMobilePane('preview')" class="flex-1 py-2 rounded-xl text-xs font-semibold text-slate-300 cursor-pointer">👁️ Live Preview &amp; Send</button>`;
      genMain.insertBefore(bar, genMain.firstChild);
      window.setGeneratorMobilePane("parts");
    }
    const formSections = [
      { gridParent: "#workspace_enquiries > .grid.lg\\:grid-cols-12", label: "➕ New Sales Enquiry Form" },
      { gridParent: "#workspace_service > .grid.lg\\:grid-cols-12", label: "➕ New Service / RMA Job Card" },
      { gridParent: "#pettyCashPanel > .grid.lg\\:grid-cols-12", label: "➕ New Petty Cash Voucher" },
      { gridParent: "#storeCashPanel > .grid.lg\\:grid-cols-12", label: "➕ New Store Cash / Bank Entry" },
      { gridParent: "#freelancePanel > .grid.lg\\:grid-cols-12", label: "➕ Log Freelance Work" }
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
        try { await Cap.Plugins.Share.share({ title: title || "Media Faktory", text: text || "" }); return true; } catch (e) {}
      }
      if (navigator.share) {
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupMobileAppEnhancements);
  } else {
    setupMobileAppEnhancements();
  }
})();