// =========================================================================
    // 4. PERSISTENT DATABASE, INITIALIZATION & REAL-TIME MULTI-PC MERGE ENGINE
    // =========================================================================
    const DB_KEYS = {
      QUOTES: "mf_ops_saved_quotes_v4",
      PREBUILTS: "mf_ops_prebuilt_sets_v4",
      MASTER: "mf_ops_master_prices_v4",
      ENQUIRIES: "mf_ops_enquiries_v4",
      SERVICE: "mf_ops_service_tickets_v1",
      BUILDS: "mf_ops_build_orders_v1",
      REPORTS: "mf_ops_staff_reports_v1",
      PETTY_CASH: "mf_ops_petty_cash_v1",
      STORE_CASH: "mf_ops_store_cash_v1",
      FREELANCE: "mf_ops_freelance_work_v1",
      USERS: "mf_ops_custom_users_v1",
      DELETED: "mf_ops_deleted_ids_v4",
      CLOUD_URL: "mf_ops_cloud_sync_url_v4",
      SHEET_URL: "mf_ops_sheet_sync_url_v4",
      SHEET_SECRET: "mf_ops_sheet_sync_secret_v4",
      OWNER_PREF: "mf_ops_preferred_owner_v4",
      WEEKLY_PB_AUDIT: "mf_ops_weekly_pb_audit_v1",
      PENDING_PUSH: "mf_ops_pending_push_v5",
      THEME: "mf_ops_theme_v5",
      FB_AUTH: "mf_ops_fb_auth_cfg_v5"
    };

    // v5.1: studio platform collections. Listed once here; load, save, merge and upload all use this list.
    const STUDIO_COLLECTIONS = {
      stEnquiries: "mf_studio_enquiries_v1",
      stQuotes: "mf_studio_quotes_v1",
      stProjects: "mf_studio_projects_v1",
      stBookings: "mf_studio_bookings_v1",
      stPayments: "mf_studio_payments_v1",
      stRates: "mf_studio_rates_v1",
      stWorkLogs: "mf_studio_worklogs_v1",
      stArtistPayouts: "mf_studio_artist_payouts_v1", stSessions: "mf_studio_sessions_v1",
      stMonthBills: "mf_studio_month_bills_v1", stDailyReports: "mf_studio_daily_reports_v1"
    };
    const STUDIO_SETTINGS_KEY = "mf_studio_settings_v1";

    const DEFAULT_CLOUD_SYNC_URL = "https://pc-quote-bb378-default-rtdb.firebaseio.com/mf_ops.json";
    const PREVIOUS_SHEET_SYNC_URL = "https://script.google.com/macros/s/AKfycbwLm-iGOVblr8qY83rl4nk2xsqWN5mO5m3ED3Vh_PwfjyU5ET9VtqUnTdGirsdcFzyG/exec";
    const DEFAULT_SHEET_SYNC_URL = "https://script.google.com/macros/s/AKfycbx3XswfD9OK2DoOkrFE1XTB0yqYFiYZUj8P4gr9FCXiOZp0A5i4-7tXGULukSlLZTLp/exec";
    const DEFAULT_SHEET_SECRET = "MF_SECRET_2026";

    let state = {
      activeTab: "today",
      reportFreq: "daily",
      globalMargin: 26,
      components: [],
      highlights: [],
      enquiries: [],
      serviceTickets: [],
      buildOrders: [],
      staffReports: [],
      pettyCash: [],
      storeCash: [],
      freelanceWork: [],
      customUsers: {},
      stEnquiries: [], stQuotes: [], stProjects: [], stBookings: [], stPayments: [], stRates: [], stWorkLogs: [], stArtistPayouts: [], stSessions: [], stMonthBills: [], stDailyReports: [],
      stSettings: {},
      savedQuotes: [],
      prebuiltSets: [],
      masterItems: [],
      selectedMasterIds: [],
      deletedIds: [],
      cloudSyncUrl: DEFAULT_CLOUD_SYNC_URL,
      sheetSyncUrl: DEFAULT_SHEET_SYNC_URL,
      sheetSyncSecret: DEFAULT_SHEET_SECRET,
      activeEnquiryId: null,
      editingQuoteBaseCode: null,
      cloudPollTimer: null,
      weeklyMondayCleanTimer: null,
      cloudPushTimer: null,
      lastCloudUpdatedAt: 0,
      isSyncing: false,
      visibleLimits: {
        enquiries: 40,
        quotations: 30,
        master: 60,
        service: 40,
        builds: 30
      }
    };

    function getMostRecentMonday11AmMs() {
      const now = new Date();
      const daysSinceMonday = (now.getDay() + 6) % 7;
      const candidate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - daysSinceMonday,
        11, 0, 0, 0
      );
      if (now.getTime() < candidate.getTime()) {
        candidate.setDate(candidate.getDate() - 7);
      }
      return candidate.getTime();
    }

    function formatMondayCycleLabel(cycleMs) {
      const d = new Date(cycleMs);
      return d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
      }) + " at 11:00 AM";
    }

    function runWeeklyAutoPrebuiltAnalysis(forceCheck = false) {
      const latestMonday11AmMs = getMostRecentMonday11AmMs();
      const cycleKey = String(latestMonday11AmMs);
      const lastCleanedCycle = localStorage.getItem(DB_KEYS.WEEKLY_PB_AUDIT) || "";

      const isDue = forceCheck || (lastCleanedCycle !== cycleKey);
      if (!isDue) return;
      // FIX v5.0: deleting catalog entries automatically is an admin decision. Previously every
      // device ran it, even at the login screen.
      if (typeof isAdminUser === "function" && !isAdminUser()) return;

      const { duplicateGroups, staleIds } = analyzePrebuiltSetsHealth();
      const toRemove = new Set();
      let dupRemovedCount = 0;

      duplicateGroups.forEach(grp => {
        grp.slice(1).forEach(dup => {
          toRemove.add(dup.id);
          dupRemovedCount++;
        });
      });
      staleIds.forEach(id => toRemove.add(id));

      localStorage.setItem(DB_KEYS.WEEKLY_PB_AUDIT, cycleKey);

      const banner = document.getElementById("prebuiltWeeklyAutoBanner");
      const titleEl = document.getElementById("prebuiltWeeklyAutoTitle");
      const descEl = document.getElementById("prebuiltWeeklyAutoDesc");
      const cycleLabel = formatMondayCycleLabel(latestMonday11AmMs);

      if (toRemove.size > 0) {
        toRemove.forEach(id => recordDeletedId(id));
        state.prebuiltSets = state.prebuiltSets.filter(s => !toRemove.has(s.id));
        persistDatabaseToStorage();
        refreshAllViews();
        syncMasterAndPrebuiltsToGoogleSheet(true);

        if (titleEl && descEl && banner) {
          titleEl.textContent = `Monday 11:00 AM Auto-Cleanup Completed (${cycleLabel})`;
          descEl.textContent = `Automatically removed ${dupRemovedCount} duplicate build(s) and ${staleIds.size} unused build(s) older than 3 months.`;
          banner.classList.remove("hidden");
        }

        setTimeout(() => {
          showToast(`🧹 Monday 11 AM Auto-Clean: Removed ${dupRemovedCount} duplicate & ${staleIds.size} unused (>3M) Pre-Built PC(s)!`, "emerald");
        }, 900);
      } else if (forceCheck) {
        if (titleEl && descEl && banner) {
          titleEl.textContent = `Monday 11:00 AM Auto-Cleanup Checked (${cycleLabel})`;
          descEl.textContent = `Zero duplicate builds or unused builds older than 3 months found. Catalog is clean!`;
          banner.classList.remove("hidden");
        }
        showToast("✅ Monday 11 AM Auto-Clean: Pre-Built catalog is already 100% clean!", "emerald");
      }
    }

    function startWeeklyMonday11AmScheduler() {
      if (state.weeklyMondayCleanTimer) clearInterval(state.weeklyMondayCleanTimer);
      runWeeklyAutoPrebuiltAnalysis(false);
      state.weeklyMondayCleanTimer = setInterval(() => {
        runWeeklyAutoPrebuiltAnalysis(false);
      }, 60000);
    }

    function dismissWeeklyPrebuiltBanner() {
      const banner = document.getElementById("prebuiltWeeklyAutoBanner");
      if (banner) banner.classList.add("hidden");
    }

    function debounce(fn, delay = 140) {
      let timer = null;
      return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
      };
    }

    const debouncedEnquirySearch = debounce(() => { state.visibleLimits.enquiries = 40; renderEnquiriesList(); }, 140);
    const debouncedQuotationsSearch = debounce(() => { state.visibleLimits.quotations = 30; renderQuotationsWorkspace(); }, 140);
    const debouncedPrebuiltSearch = debounce(() => renderPrebuiltSets(), 140);
    const debouncedMasterSearch = debounce(() => { state.visibleLimits.master = 60; renderMasterSheet(); }, 140);
    const debouncedServiceSearch = debounce(() => { state.visibleLimits.service = 40; renderServiceTickets(); }, 140);
    const debouncedBuildsSearch = debounce(() => { state.visibleLimits.builds = 30; renderBuildOrders(); }, 140);
    const debouncedRowAutocomplete = debounce((rowId, val) => openRowMasterAutocomplete(rowId, val), 130);
    const debouncedRenderPreview = debounce(() => renderPreview(), 90);

    function showMoreListItems(tabKey, increment = 40) {
      state.visibleLimits[tabKey] = (state.visibleLimits[tabKey] || 40) + increment;
      if (tabKey === "enquiries") renderEnquiriesList();
      else if (tabKey === "quotations") renderQuotationsWorkspace();
      else if (tabKey === "master") renderMasterSheet();
      else if (tabKey === "service") renderServiceTickets();
      else if (tabKey === "builds") renderBuildOrders();
    }

    function uid() {
      return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 8);
    }

    function escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    // FIX v5.0: safe way to pass text into an inline onclick="fn(...)". escapeHtml alone let an
    // apostrophe (e.g. "D'Souza") break the handler.
    function jsArg(value) {
      return escapeHtml(JSON.stringify(String(value ?? "")));
    }

    function formatINR(num) {
      const val = Number(num) || 0;
      return val.toLocaleString("en-IN", {
        maximumFractionDigits: Number.isInteger(val) ? 0 : 2
      });
    }

    function formatReadableDate(isoDateStr) {
      if (!isoDateStr) return "";
      const parts = String(isoDateStr).split("-");
      if (parts.length !== 3) return isoDateStr;
      const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return dateObj.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
      });
    }

    function whatsappMarkdownToHtml(text) {
      const escaped = escapeHtml(text);
      return escaped.replace(/\*([^\*\n]+)\*/g, '<strong class="font-bold text-white">$1</strong>');
    }

    function isCategoryExternal(category, name = "") {
      if (EXTERNAL_CATEGORIES.has(category)) return true;
      const u = String(name || "").toUpperCase();
      return /\b(MONITOR|KEYBOARD|MOUSE|UPS|PRINTER|SPEAKER)\b/.test(u) && category === "Other";
    }

    function calculateUnitFinalPrice(row) {
      const base = parseFloat(row.basePrice) || 0;
      if (row.isNetPrice || state.globalMargin === 0) {
        return Math.round(base);
      }
      return Math.round(base * (1 + state.globalMargin / 100));
    }

    function calculateFinalPrice(row) {
      const qty = Math.max(1, parseInt(row.qty) || 1);
      return calculateUnitFinalPrice(row) * qty;
    }

    function getISOWeekMeta(isoDateStr) {
      const parts = String(isoDateStr || getTodayIsoLocal()).split("-");
      const d = parts.length === 3
        ? new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])))
        : new Date();
      const dayNum = d.getUTCDay() || 7;
      d.setUTCDate(d.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
      const wk = `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
      return { weekKey: wk, weekLabel: `Week ${weekNo}, ${d.getUTCFullYear()}` };
    }

    function extractBaseQuoteCode(refCode) {
      return String(refCode || "").trim().replace(/-REV\d+$/i, "");
    }

    function extractRevisionNumber(refCode) {
      const m = String(refCode || "").trim().match(/-REV(\d+)$/i);
      return m ? (parseInt(m[1], 10) || 0) : 0;
    }

    function getNextRevisionCodeForBase(baseCode) {
      const cleanBase = extractBaseQuoteCode(baseCode);
      let maxRev = 0;
      (state.savedQuotes || []).forEach(q => {
        if (extractBaseQuoteCode(q.refCode) === cleanBase) {
          const rev = extractRevisionNumber(q.refCode);
          if (rev > maxRev) maxRev = rev;
        }
      });
      return `${cleanBase}-REV${maxRev + 1}`;
    }

    function generateNextRefCode(isoDateStr) {
      // V471_STAFF_SERIES_GEN
      const year = String(isoDateStr || getTodayIsoLocal()).slice(0, 4) || String(new Date().getFullYear());
      const prefix = `MF-${year}-`;
      const seriesStart = typeof getStaffQuoteSeriesStart === "function" ? getStaffQuoteSeriesStart() : 1001;
      const seriesEnd = seriesStart + 998;
      let maxSeq = seriesStart - 1;
      (state.savedQuotes || []).forEach(q => {
        const base = extractBaseQuoteCode(q.refCode);
        if (base.startsWith(prefix)) {
          const num = parseInt(base.slice(prefix.length), 10);
          if (!isNaN(num) && num >= seriesStart && num <= seriesEnd && num > maxSeq) maxSeq = num;
        }
      });
      return `${prefix}${maxSeq + 1}`;
    }

    function generateNextPrebuiltBuildNumber() {
      let maxNum = 0;
      (state.prebuiltSets || []).forEach(s => {
        const n = parseInt(s.buildNumber, 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      });
      return maxNum + 1;
    }

    function generateNextServiceTicketCode() {
      const year = String(new Date().getFullYear());
      const prefix = `MF-SRV-${year}-`;
      let maxSeq = 100;
      (state.serviceTickets || []).forEach(t => {
        const code = String(t.ticketCode || "");
        if (code.startsWith(prefix)) {
          const num = parseInt(code.slice(prefix.length), 10);
          if (!isNaN(num) && num > maxSeq) maxSeq = num;
        }
      });
      return `${prefix}${maxSeq + 1}`;
    }

    function updateQuoteModeBadge() {
      const tag = document.getElementById("quoteModeTag");
      if (!tag) return;
      if (state.editingQuoteBaseCode) {
        tag.textContent = `(Revision Mode: ${state.editingQuoteBaseCode})`;
        tag.className = "text-amber-300 text-[11.5px] font-bold";
      } else {
        const sb = (typeof getStaffQuoteSeriesBase === "function") ? getStaffQuoteSeriesBase() : 3000; tag.textContent = `(Series ${sb + 1}–${sb + 999})`; // V43_QUOTE_SERIES_BADGE
        tag.className = "text-emerald-400 text-[11.5px]";
      }
    }

    function startFreshBaseQuoteNumber() {
      const todayIso = document.getElementById("quoteDateInput").value || getTodayIsoLocal();
      state.editingQuoteBaseCode = null;
      document.getElementById("refCodeInput").value = generateNextRefCode(todayIso);
      updateQuoteModeBadge();
      renderPreview();
      showToast(`Assigned new quote # ${document.getElementById("refCodeInput").value}`, "emerald");
    }

    function onQuoteDateChange() {
      const newDate = document.getElementById("quoteDateInput").value;
      if (!state.editingQuoteBaseCode && newDate) {
        document.getElementById("refCodeInput").value = generateNextRefCode(newDate);
      }
      renderPreview();
    }

    function switchWorkspaceTab(tabName) {
      if (tabName === "admin" && !isAdminUser()) {
        showToast("The admin dashboard is only available to admins.", "amber");
        tabName = "today";
      }
      state.activeTab = tabName;
      document.querySelectorAll(".workspace-panel").forEach(panel => {
        panel.classList.add("hidden");
        panel.classList.remove("flex", "grid");
      });

      const activePanel = document.getElementById(`workspace_${tabName}`);
      if (activePanel) {
        activePanel.classList.remove("hidden");
        if (tabName === "generator") {
          activePanel.classList.add("grid");
        } else {
          activePanel.classList.add("flex");
        }
      }

      // v5: the sidebar styles itself from aria-current, so only that is toggled here.
      document.querySelectorAll(".workspace-tab-btn").forEach(btn => btn.removeAttribute("aria-current"));
      const activeBtn = document.getElementById(`tabBtn_${tabName}`);
      if (typeof updateMobileBottomNavActive === "function") updateMobileBottomNavActive(tabName);
      if (typeof closeMobileMoreSheet === "function") closeMobileMoreSheet();
      if (activeBtn) activeBtn.setAttribute("aria-current", "page");
      if (typeof mfOnTabChanged === "function") mfOnTabChanged(tabName);
      try { window.scrollTo({ top: 0, behavior: "instant" }); } catch { window.scrollTo(0, 0); }

      if (tabName === "today" && typeof mfRenderToday === "function") mfRenderToday();
      if (tabName === "admin") renderAdminDashboard();
      if (tabName === "enquiries") renderEnquiriesList();
      if (tabName === "quotations") renderQuotationsWorkspace();
      if (tabName === "prebuilts") renderPrebuiltSets();
      if (tabName === "master") renderMasterSheet();
      if (tabName === "service") renderServiceTickets();
      if (tabName === "builds") renderBuildOrders();
      if (tabName === "generator" && typeof enforceActiveUserQuoteSeriesOnInput === "function") {
        enforceActiveUserQuoteSeriesOnInput();
      }
      // V46_TAB_HOOKS
      if (tabName === "reports") {
        if (typeof syncPettyCashRoleUI === "function") syncPettyCashRoleUI();
        if (typeof renderPettyCashLedger === "function") renderPettyCashLedger();
        if (typeof syncStoreCashAndFreelanceUI === "function") syncStoreCashAndFreelanceUI();
        if (typeof renderStoreCashLedger === "function") renderStoreCashLedger();
        if (typeof renderFreelanceLedger === "function") renderFreelanceLedger();
        if (typeof renderPettyCashLedger === "function") renderPettyCashLedger();
        applyReportModuleVisibility();
        renderStaffReportsList();
      }
    }

    function populateCategorySelects() {
      const catOpts = CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
      const masterCatFilter = document.getElementById("masterCategoryFilter");
      if (masterCatFilter) masterCatFilter.innerHTML = `<option value="ALL">All Categories</option>` + catOpts;
      const pickerCatFilter = document.getElementById("pickerCatFilter");
      if (pickerCatFilter) pickerCatFilter.innerHTML = `<option value="ALL">All Categories</option>` + catOpts;
      const singleMasterCat = document.getElementById("singleMasterCat");
      if (singleMasterCat) singleMasterCat.innerHTML = catOpts;
      const singleMasterWarranty = document.getElementById("singleMasterWarranty");
      if (singleMasterWarranty) {
        singleMasterWarranty.innerHTML = WARRANTIES.map(w => `<option value="${escapeHtml(w)}">${escapeHtml(w)}</option>`).join("");
      }
    }

    function recordDeletedId(id) {
      if (!id) return;
      const set = new Set((state.deletedIds || []).map(String));
      set.add(String(id));
      state.deletedIds = Array.from(set).slice(-5000);
      localStorage.setItem(DB_KEYS.DELETED, JSON.stringify(state.deletedIds));
    }

    function loadDatabaseFromStorage() {
      try {
        state.savedQuotes = JSON.parse(localStorage.getItem(DB_KEYS.QUOTES) || "[]");
        state.prebuiltSets = JSON.parse(localStorage.getItem(DB_KEYS.PREBUILTS) || "[]");
        state.masterItems = JSON.parse(localStorage.getItem(DB_KEYS.MASTER) || "[]");
        state.enquiries = JSON.parse(localStorage.getItem(DB_KEYS.ENQUIRIES) || "[]");
        state.serviceTickets = JSON.parse(localStorage.getItem(DB_KEYS.SERVICE) || "[]");
        state.buildOrders = JSON.parse(localStorage.getItem(DB_KEYS.BUILDS) || "[]");
        state.staffReports = JSON.parse(localStorage.getItem(DB_KEYS.REPORTS) || "[]");
        state.pettyCash = JSON.parse(localStorage.getItem(DB_KEYS.PETTY_CASH) || "[]");
        state.storeCash = JSON.parse(localStorage.getItem(DB_KEYS.STORE_CASH) || "[]");
        state.freelanceWork = JSON.parse(localStorage.getItem(DB_KEYS.FREELANCE) || "[]");
        state.customUsers = JSON.parse(localStorage.getItem(DB_KEYS.USERS) || "{}");
        state.deletedIds = JSON.parse(localStorage.getItem(DB_KEYS.DELETED) || "[]");
        Object.entries(STUDIO_COLLECTIONS).forEach(([k, lsKey]) => {
          try { state[k] = JSON.parse(localStorage.getItem(lsKey) || "[]"); } catch { state[k] = []; }
        });
        try { state.stSettings = JSON.parse(localStorage.getItem(STUDIO_SETTINGS_KEY) || "{}"); } catch { state.stSettings = {}; }
        state.pendingCloudPush = localStorage.getItem(DB_KEYS.PENDING_PUSH) === "1";

        state.masterItems.forEach(m => {
          if (m && !m.normKey) m.normKey = buildTokenFingerprint(m.name);
        });

        if (typeof migrateLegacyPasswords === "function" && migrateLegacyPasswords()) {
          state.pendingCloudPush = true;
          localStorage.setItem(DB_KEYS.USERS, JSON.stringify(state.customUsers));
          localStorage.setItem(DB_KEYS.PENDING_PUSH, "1");
        }

        const savedCloudUrl = localStorage.getItem(DB_KEYS.CLOUD_URL);
        if (savedCloudUrl !== null) state.cloudSyncUrl = savedCloudUrl;

        const savedSheetUrl = localStorage.getItem(DB_KEYS.SHEET_URL);
        if (savedSheetUrl && savedSheetUrl !== PREVIOUS_SHEET_SYNC_URL) {
          state.sheetSyncUrl = savedSheetUrl;
        }
        const savedSheetSecret = localStorage.getItem(DB_KEYS.SHEET_SECRET);
        if (savedSheetSecret) state.sheetSyncSecret = savedSheetSecret;
      } catch {
        // Fallback to defaults
      }

      const cloudInp = document.getElementById("cloudSyncUrlInput");
      if (cloudInp) cloudInp.value = state.cloudSyncUrl || "";
      const sheetInp = document.getElementById("sheetSyncUrlInput");
      if (sheetInp) sheetInp.value = state.sheetSyncUrl || "";
      const secretInp = document.getElementById("sheetSyncSecretInput");
      if (secretInp) secretInp.value = state.sheetSyncSecret || DEFAULT_SHEET_SECRET;
    }

    function saveLocalOnly() {
      localStorage.setItem(DB_KEYS.QUOTES, JSON.stringify(state.savedQuotes));
      localStorage.setItem(DB_KEYS.PREBUILTS, JSON.stringify(state.prebuiltSets));
      localStorage.setItem(DB_KEYS.MASTER, JSON.stringify(state.masterItems));
      localStorage.setItem(DB_KEYS.ENQUIRIES, JSON.stringify(state.enquiries));
      localStorage.setItem(DB_KEYS.SERVICE, JSON.stringify(state.serviceTickets));
      localStorage.setItem(DB_KEYS.BUILDS, JSON.stringify(state.buildOrders));
      localStorage.setItem(DB_KEYS.REPORTS, JSON.stringify(state.staffReports));
      localStorage.setItem(DB_KEYS.PETTY_CASH, JSON.stringify(state.pettyCash));
      localStorage.setItem(DB_KEYS.STORE_CASH, JSON.stringify(state.storeCash));
      localStorage.setItem(DB_KEYS.FREELANCE, JSON.stringify(state.freelanceWork));
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify(state.customUsers));
      localStorage.setItem(DB_KEYS.DELETED, JSON.stringify(state.deletedIds));
      Object.entries(STUDIO_COLLECTIONS).forEach(([k, lsKey]) => localStorage.setItem(lsKey, JSON.stringify(state[k] || [])));
      localStorage.setItem(STUDIO_SETTINGS_KEY, JSON.stringify(state.stSettings || {}));
    }

    function persistDatabaseToStorage() {
      saveLocalOnly();
      // FIX v5.0: remember that this device has unsent changes. Before, a save made while a
      // background pull was running was silently dropped and never reached the cloud.
      state.pendingCloudPush = true;
      state.localEditSeq = (state.localEditSeq || 0) + 1;
      try { localStorage.setItem(DB_KEYS.PENDING_PUSH, "1"); } catch {}
      if (typeof mfUpdateSyncPill === "function") mfUpdateSyncPill();
      scheduleCloudPush(1200);
    }

    function scheduleCloudPush(delayMs = 1200) {
      if (!state.cloudSyncUrl) return;
      clearTimeout(state.cloudPushTimer);
      state.cloudPushTimer = setTimeout(() => {
        if (state.isSyncing) {
          scheduleCloudPush(1500); // a pull is running; try again right after it
          return;
        }
        pushMergedToCloud();
      }, delayMs);
    }

    // True when this device holds a record the cloud copy lacks, or a newer version of one.
    function localHasChangesMissingFromRemote(remoteData) {
      if (!remoteData || typeof remoteData !== "object") return true;
      const keys = ["enquiries", "serviceTickets", "buildOrders", "staffReports", "pettyCash", "storeCash", "freelanceWork", "savedQuotes", "prebuiltSets", "masterItems", ...Object.keys(STUDIO_COLLECTIONS)];
      if (Number(state.stSettings?.updatedAt || 0) > Number(remoteData.stSettings?.updatedAt || 0)) return true;
      for (const k of keys) {
        const remoteArr = Array.isArray(remoteData[k]) ? remoteData[k] : (remoteData[k] && typeof remoteData[k] === "object" ? Object.values(remoteData[k]) : []);
        const rMap = new Map(remoteArr.filter(Boolean).map(x => [String(x.id), Number(x.updatedAt || 0)]));
        for (const item of (state[k] || [])) {
          if (!item || !item.id) continue;
          const rTs = rMap.get(String(item.id));
          if (rTs === undefined || Number(item.updatedAt || 0) > rTs) return true;
        }
      }
      // FIX v5.3: deletions and merges. If the cloud still holds a record this PC deleted or merged
      // away (another PC overwrote the cloud at the same moment), push again so it is removed.
      const delSet = new Set((state.deletedIds || []).map(String));
      if (delSet.size) {
        for (const k of keys) {
          const remoteArr = Array.isArray(remoteData[k]) ? remoteData[k] : (remoteData[k] && typeof remoteData[k] === "object" ? Object.values(remoteData[k]) : []);
          for (const x of remoteArr) {
            if (!x || !x.id) continue;
            if (delSet.has(String(x.id))) return true;
            if (k === "masterItems" && x.normKey && delSet.has(String(x.normKey))) return true;
          }
        }
        const rDel = new Set((remoteData.deletedIds || []).map(String));
        for (const id of (state.deletedIds || []).slice(-300)) { if (!rDel.has(String(id))) return true; }
      }
      const rUsers = remoteData.customUsers || {};
      for (const [u, obj] of Object.entries(state.customUsers || {})) {
        if (!rUsers[u] || Number(obj?.updatedAt || 0) > Number(rUsers[u]?.updatedAt || 0)) return true;
      }
      return false;
    }

    // FIX v5.0: record IDs are placed inside onclick handlers. A record pushed to the shared
    // database with a crafted ID could run code on every staff device, so only plain IDs are accepted.
    const MF_SAFE_ID_RE = /^[A-Za-z0-9_\-.:]{1,80}$/;
    function mfIsSafeId(id) { return MF_SAFE_ID_RE.test(String(id ?? "")); }
    function mfAsArray(v) {
      if (Array.isArray(v)) return v;
      if (v && typeof v === "object") return Object.values(v); // Firebase can return arrays as objects
      return [];
    }

    function mergeByIdAndTimestamp(localArr, remoteArr, delSet) {
      const map = new Map();
      remoteArr = mfAsArray(remoteArr).filter(it => it && mfIsSafeId(it.id));
      (localArr || []).forEach(item => {
        if (item && item.id && !delSet.has(String(item.id))) {
          map.set(String(item.id), item);
        }
      });
      (remoteArr || []).forEach(item => {
        if (!item || !item.id || delSet.has(String(item.id))) return;
        const existing = map.get(String(item.id));
        if (!existing || Number(item.updatedAt || 0) > Number(existing.updatedAt || 0)) {
          map.set(String(item.id), item);
        } else if (Number(item.updatedAt || 0) === Number(existing.updatedAt || 0) && item.sheetSynced && !existing.sheetSynced) {
          // FIX v5.3: same version, already in the Google Sheet from another PC. Before, every PC
          // kept its own "not yet in the sheet" flag, so the pending count grew on each PC.
          map.set(String(item.id), { ...existing, sheetSynced: true });
        }
      });
      return Array.from(map.values()).sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    }

    function mergeMasterCollections(localArr, remoteArr, delSet) {
      const map = new Map();
      remoteArr = mfAsArray(remoteArr).filter(it => it && mfIsSafeId(it.id));
      const all = [...(localArr || []), ...(remoteArr || [])];
      all.forEach(item => {
        if (!item || !item.id || delSet.has(String(item.id))) return;
        const fp = item.normKey || buildTokenFingerprint(item.name);
        if (fp && delSet.has(String(fp))) return;
        const compositeKey = `${item.category || "Other"}::${fp}`;
        const existing = map.get(compositeKey);
        if (!existing || Number(item.updatedAt || 0) >= Number(existing.updatedAt || 0)) {
          map.set(compositeKey, { ...item, normKey: fp });
        }
      });
      return Array.from(map.values());
    }

    function applyRemoteSnapshot(remoteData) {
      if (!remoteData || typeof remoteData !== "object") return false;
      const delSet = new Set([
        ...(state.deletedIds || []).map(String),
        ...((remoteData.deletedIds || []).map(String))
      ]);
      state.deletedIds = Array.from(delSet).slice(-5000);

      let changed = false;
      if (remoteData.enquiries && typeof remoteData.enquiries === "object") {
        state.enquiries = mergeByIdAndTimestamp(state.enquiries, remoteData.enquiries, delSet);
        changed = true;
      }
      if (remoteData.serviceTickets && typeof remoteData.serviceTickets === "object") {
        state.serviceTickets = mergeByIdAndTimestamp(state.serviceTickets, remoteData.serviceTickets, delSet);
        changed = true;
      }
      if (remoteData.buildOrders && typeof remoteData.buildOrders === "object") {
        state.buildOrders = mergeByIdAndTimestamp(state.buildOrders, remoteData.buildOrders, delSet);
        changed = true;
      }
      if (remoteData.storeCash && typeof remoteData.storeCash === "object") { state.storeCash = mergeByIdAndTimestamp(state.storeCash, remoteData.storeCash, delSet); changed = true; }
      if (remoteData.freelanceWork && typeof remoteData.freelanceWork === "object") { state.freelanceWork = mergeByIdAndTimestamp(state.freelanceWork, remoteData.freelanceWork, delSet); changed = true; }
      if (remoteData.pettyCash && typeof remoteData.pettyCash === "object") {
        state.pettyCash = mergeByIdAndTimestamp(state.pettyCash, remoteData.pettyCash, delSet);
        changed = true;
      }
      if (remoteData.staffReports && typeof remoteData.staffReports === "object") {
        state.staffReports = mergeByIdAndTimestamp(state.staffReports, remoteData.staffReports, delSet);
        changed = true;
      }
      if (remoteData.customUsers && typeof remoteData.customUsers === "object") {
        Object.entries(remoteData.customUsers).forEach(([uname, uObj]) => {
          if (!/^[a-z0-9_]{1,40}$/.test(uname) || !uObj || typeof uObj !== "object") return;
          const localU = state.customUsers[uname];
          if (!localU || Number(uObj.updatedAt || 0) > Number(localU.updatedAt || 0)) {
            state.customUsers[uname] = uObj;
          }
        });
        changed = true;
        // FIX v5.0: scrub any plain-text passwords an older device uploaded
        if (typeof migrateLegacyPasswords === "function" && migrateLegacyPasswords()) {
          state.pendingCloudPush = true;
          state.localEditSeq = (state.localEditSeq || 0) + 1;
          try { localStorage.setItem(DB_KEYS.PENDING_PUSH, "1"); } catch {}
        }
      }
      if (remoteData.savedQuotes && typeof remoteData.savedQuotes === "object") {
        state.savedQuotes = mergeByIdAndTimestamp(state.savedQuotes, remoteData.savedQuotes, delSet);
        changed = true;
      }
      if (remoteData.prebuiltSets && typeof remoteData.prebuiltSets === "object") {
        state.prebuiltSets = mergeByIdAndTimestamp(state.prebuiltSets, remoteData.prebuiltSets, delSet);
        changed = true;
      }
      if (remoteData.masterItems && typeof remoteData.masterItems === "object") {
        state.masterItems = mergeMasterCollections(state.masterItems, remoteData.masterItems, delSet);
        changed = true;
      }

      Object.keys(STUDIO_COLLECTIONS).forEach(k => {
        if (remoteData[k] && typeof remoteData[k] === "object") {
          state[k] = mergeByIdAndTimestamp(state[k], remoteData[k], delSet);
          changed = true;
        }
      });
      if (remoteData.stSettings && typeof remoteData.stSettings === "object" &&
          Number(remoteData.stSettings.updatedAt || 0) > Number(state.stSettings?.updatedAt || 0)) {
        state.stSettings = remoteData.stSettings;
        changed = true;
      }

      if (remoteData.updatedAt) {
        state.lastCloudUpdatedAt = Number(remoteData.updatedAt) || Date.now();
      }

      if (changed) {
        saveLocalOnly();
        if (currentUser) applySessionUiAndPermissions();
        else refreshAllViews();
      }
      return changed;
    }

    function setCloudSyncIndicator(statusMode, metaMsg = "") {
      const statusText = document.getElementById("cloudStatusText");
      const metaEl = document.getElementById("lastSyncedMeta");
      const syncNowBtn = document.getElementById("syncNowBtn");
      const stopBtn = document.getElementById("stopSyncHeaderBtn");
      state.syncMode = statusMode;
      if (metaMsg) state.syncMeta = metaMsg;
      if (typeof mfUpdateSyncPill === "function") mfUpdateSyncPill();

      if (statusText) {
        statusText.textContent = statusMode === "connected"
          ? "Live Team Sync Active ✓"
          : (statusMode === "syncing" ? "Syncing..." : (statusMode === "error" ? "Offline / Retry" : "LocalStorage Active"));
      }
      if (metaEl && metaMsg) metaEl.textContent = metaMsg;
      if (syncNowBtn) {
        if (state.cloudSyncUrl && isAdminUser()) syncNowBtn.classList.remove("hidden");
        else syncNowBtn.classList.add("hidden");
      }
      if (stopBtn) {
        if (state.cloudSyncUrl && isAdminUser()) stopBtn.classList.remove("hidden");
        else stopBtn.classList.add("hidden");
      }
    }

    async function manualPullFromCloud(silent = false) {
      if (!state.cloudSyncUrl || state.isSyncing) return;
      state.isSyncing = true;
      setCloudSyncIndicator("syncing");
      try {
        if (silent && state.lastCloudUpdatedAt > 0 && state.cloudSyncUrl.endsWith(".json")) {
          const tsUrl = mfAuthUrl(state.cloudSyncUrl.replace(/\.json$/, "/updatedAt.json"));
          const tsRes = await fetch(tsUrl);
          if (tsRes.ok) {
            const remoteTs = await tsRes.json();
            // FIX v5.3: compare for equality, not "newer". A PC whose clock is behind (or that built
            // its save a moment earlier) writes a smaller stamp, and "<=" made every other PC skip it.
            if (remoteTs && Number(remoteTs) === state.lastCloudUpdatedAt) {
              setCloudSyncIndicator("connected", `Up to date • ${new Date().toLocaleTimeString()}`);
              state.isSyncing = false;
              if (state.pendingCloudPush) scheduleCloudPush(300);
              return;
            }
          }
        }

        const res = await fetch(mfAuthUrl(state.cloudSyncUrl));
        if (res.ok) {
          const data = await res.json();
          if (data) applyRemoteSnapshot(data);
          if (data && data.updatedAt) state.lastCloudUpdatedAt = Number(data.updatedAt) || state.lastCloudUpdatedAt;
          setCloudSyncIndicator("connected", `Last Synced: ${new Date().toLocaleTimeString()}`);
          if (!silent) showToast("Synced latest team updates", "emerald");
          // FIX v5.0: self-heal. If another device overwrote the cloud copy at the same moment we
          // saved, our record exists only here. Detect it and push again instead of losing it.
          if (state.pendingCloudPush || localHasChangesMissingFromRemote(data)) {
            state.pendingCloudPush = true;
            scheduleCloudPush(300);
          }
        } else {
          setCloudSyncIndicator("error");
          if (res.status === 401 || res.status === 403) mfHandleCloudAuthError();
        }
      } catch {
        setCloudSyncIndicator("error");
      } finally {
        state.isSyncing = false;
      }
    }

    // FIX v5.3: safe save. The app writes the whole database in one go, so two PCs saving at the
    // same moment used to overwrite each other (a merge or edit made on one PC could vanish).
    // Now each save reads the cloud with its version tag (ETag) and writes "only if nothing
    // changed since". If another PC wrote in between, Firebase refuses (412); we read again,
    // merge both sets of changes and retry. Browsers that can't use the tags fall back to the
    // old write, and the self-heal check above repairs anything lost.
    async function pushMergedToCloud() {
      if (!state.cloudSyncUrl) return;
      // Until a write succeeds, this PC has changes the cloud lacks (retried on the next poll).
      state.pendingCloudPush = true;
      try { localStorage.setItem(DB_KEYS.PENDING_PUSH, "1"); } catch {}
      if (state.isSyncing) { scheduleCloudPush(1500); return; }
      state.isSyncing = true;
      setCloudSyncIndicator("syncing");
      try {
        for (let attempt = 0; attempt < 5; attempt++) {
          let getRes = null, etag = null;
          if (!state.cloudEtagUnsupported) {
            try {
              getRes = await fetch(mfAuthUrl(state.cloudSyncUrl), { headers: { "X-Firebase-ETag": "true" } });
              etag = getRes.headers.get("ETag");
              if (getRes.ok && !etag) state.cloudEtagUnsupported = true;
            } catch { state.cloudEtagUnsupported = true; getRes = null; }
          }
          if (!getRes) getRes = await fetch(mfAuthUrl(state.cloudSyncUrl));
          if (getRes.ok) {
            const remote = await getRes.json();
            if (remote) applyRemoteSnapshot(remote);
          } else if (getRes.status === 401 || getRes.status === 403) {
            mfHandleCloudAuthError();
            setCloudSyncIndicator("error");
            return;
          }
          const status = await putSnapshotToCloud(etag);
          if (status !== 412) break;
          // Another PC saved in between: loop, read their changes, merge, try again.
        }
      } catch {
        setCloudSyncIndicator("error");
      } finally {
        state.isSyncing = false;
      }
    }

    // Kept for existing callers: every save now goes through the safe path.
    async function pushDirectSnapshotToCloud() { return pushMergedToCloud(); }

    async function putSnapshotToCloud(etag) {
      if (!state.cloudSyncUrl) return 0;
      try {
        const nowTs = Date.now();
        const payload = {
          updatedAt: nowTs,
          deletedIds: state.deletedIds,
          enquiries: state.enquiries,
          serviceTickets: state.serviceTickets,
          buildOrders: state.buildOrders,
          staffReports: state.staffReports,
          pettyCash: state.pettyCash,
          storeCash: state.storeCash,
          freelanceWork: state.freelanceWork,
          customUsers: state.customUsers,
          savedQuotes: state.savedQuotes,
          prebuiltSets: state.prebuiltSets,
          masterItems: state.masterItems,
          stEnquiries: state.stEnquiries, stQuotes: state.stQuotes, stProjects: state.stProjects,
          stBookings: state.stBookings, stPayments: state.stPayments, stRates: state.stRates,
          stWorkLogs: state.stWorkLogs, stArtistPayouts: state.stArtistPayouts, stSessions: state.stSessions, stMonthBills: state.stMonthBills, stDailyReports: state.stDailyReports,
          stSettings: state.stSettings
        };
        const seqAtPayload = state.localEditSeq || 0;
        const headers = { "Content-Type": "application/json" };
        if (etag) headers["if-match"] = etag;
        let putRes;
        try {
          putRes = await fetch(mfAuthUrl(state.cloudSyncUrl), { method: "PUT", headers, body: JSON.stringify(payload) });
        } catch (err) {
          if (!etag) throw err;
          // The browser refused the conditional header: stop using it and write the old way.
          state.cloudEtagUnsupported = true;
          putRes = await fetch(mfAuthUrl(state.cloudSyncUrl), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        }
        if (putRes.status === 412) return 412;
        if (putRes.ok) {
          state.lastCloudUpdatedAt = nowTs;
          // Only mark clean if nothing new was saved while this upload was in flight.
          if ((state.localEditSeq || 0) === seqAtPayload) {
            state.pendingCloudPush = false;
            try { localStorage.removeItem(DB_KEYS.PENDING_PUSH); } catch {}
          } else {
            scheduleCloudPush(800);
          }
          state.lastCloudPushOkAt = Date.now();
          setCloudSyncIndicator("connected", `Last Synced: ${new Date().toLocaleTimeString()}`);
        } else {
          setCloudSyncIndicator("error");
          if (putRes.status === 401 || putRes.status === 403) mfHandleCloudAuthError();
        }
      } catch {
        setCloudSyncIndicator("error");
      }
    }

    function startCloudAutoPoll() {
      if (state.cloudPollTimer) clearInterval(state.cloudPollTimer);
      if (!state.cloudSyncUrl) {
        setCloudSyncIndicator("offline");
        return;
      }
      setCloudSyncIndicator("connected");
      manualPullFromCloud(true);
      state.cloudPollTimer = setInterval(() => {
        if (!document.hidden && state.cloudSyncUrl) {
          manualPullFromCloud(true);
        }
      }, 15000);
    }

    function saveCloudSyncConfig() {
      if (!isAdminUser()) return;
      const url = document.getElementById("cloudSyncUrlInput").value.trim();
      state.cloudSyncUrl = url;
      localStorage.setItem(DB_KEYS.CLOUD_URL, url);
      startCloudAutoPoll();
      showToast(url ? "Connected to Firebase Team Sync!" : "Cloud Sync URL cleared.", "emerald");
    }

    function stopCloudSync() {
      if (!isAdminUser()) return;
      state.cloudSyncUrl = "";
      localStorage.setItem(DB_KEYS.CLOUD_URL, "");
      if (state.cloudPollTimer) clearInterval(state.cloudPollTimer);
      setCloudSyncIndicator("offline", "Auto-Sync: Stopped");
      showToast("Cloud syncing stopped. Working locally.", "amber");
    }

    function clearDemoData() {
      if (!isAdminUser()) return;
      state.enquiries = [];
      state.serviceTickets = [];
      state.buildOrders = [];
      state.staffReports = [];
      state.pettyCash = [];
      state.storeCash = [];
      state.freelanceWork = [];
      state.savedQuotes = [];
      state.prebuiltSets = [];
      state.masterItems = [];
      saveLocalOnly();
      refreshAllViews();
      closeModal("backupModal");
      showToast("Local workspace cleared.", "amber");
    }

    function refreshAllViews() {
      const openEnqCount = state.enquiries.filter(e => e.status !== "Closed" && e.status !== "Won / Billed" && e.status !== "Lost").length;
      const openSrvCount = state.serviceTickets.filter(t => t.status !== "Delivered / Closed").length;
      const activeBldCount = state.buildOrders.filter(b => b.stage !== "Delivered").length;

      const enqBadge = document.getElementById("navEnquiriesCount");
      if (enqBadge) enqBadge.textContent = openEnqCount;
      const qtBadge = document.getElementById("navQuotesCount");
      if (qtBadge) qtBadge.textContent = state.savedQuotes.length;
      const pbBadge = document.getElementById("navBuildSetsCount");
      if (pbBadge) pbBadge.textContent = state.prebuiltSets.length;
      updatePrebuiltCleanupBadge();
      const mstBadge = document.getElementById("navMasterCount");
      if (mstBadge) mstBadge.textContent = state.masterItems.length;
      const srvBadge = document.getElementById("navServiceCount");
      if (srvBadge) srvBadge.textContent = openSrvCount;
      const bldBadge = document.getElementById("navBuildsCount");
      if (bldBadge) bldBadge.textContent = activeBldCount;
      if (typeof updateMobileBottomNavBadges === "function") updateMobileBottomNavBadges();
      const repBadge = document.getElementById("navReportsCount");
      if (repBadge) repBadge.textContent = state.staffReports.length;

      if (isAdminUser()) {
        const todayIso = getTodayIsoLocal();
        const overdueAlerts = state.enquiries.filter(e => e.status !== "Closed" && e.status !== "Won / Billed" && e.status !== "Lost" && e.nextFollowUp && e.nextFollowUp < todayIso).length;
        const adminBadge = document.getElementById("navAdminAlertsCount");
        if (adminBadge) adminBadge.textContent = overdueAlerts;
        const adminSide = document.getElementById("navAdminSideCount");
        if (adminSide) { adminSide.textContent = overdueAlerts; adminSide.classList.toggle("hidden", !overdueAlerts); }
      }

      const tab = state.activeTab || "today";
      if (typeof mfUpdateTodayBadge === "function") mfUpdateTodayBadge();
      if (tab === "today" && typeof mfRenderToday === "function") mfRenderToday();
      else if (tab === "admin") renderAdminDashboard();
      else if (tab === "enquiries") renderEnquiriesList();
      else if (tab === "quotations") renderQuotationsWorkspace();
      else if (tab === "prebuilts") renderPrebuiltSets();
      else if (tab === "master") renderMasterSheet();
      else if (tab === "service") renderServiceTickets();
      else if (tab === "builds") renderBuildOrders();
      else if (tab === "reports") renderStaffReportsList();

      updateSheetSyncBadges();
    }

    function updateMobileBottomNavActive(tabName) {
      const primaryTabs = new Set(["today", "enquiries", "generator", "service", "st_today", "st_enquiries", "st_quotes", "st_projects", "st_mywork", "st_worklog", "st_artistpay"]);
      const activeKey = (primaryTabs.has(tabName) || document.getElementById("mobTabBtn_" + tabName)) ? tabName : (String(tabName).startsWith("st_") ? "st_more" : "more");
      document.querySelectorAll(".mob-nav-btn").forEach(btn => {
        if (btn.id === "mobTabBtn_" + activeKey) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
      });
    }
    function updateMobileBottomNavBadges() {
      const openEnq = (state.enquiries || []).filter(e => e.status !== "Closed" && e.status !== "Won / Billed" && e.status !== "Lost").length;
      const openSrv = (state.serviceTickets || []).filter(t => t.status !== "Delivered / Closed").length;
      const activeBld = (state.buildOrders || []).filter(b => b.stage !== "Delivered").length;
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt("mobEnquiriesCount", openEnq);
      setTxt("mobServiceCount", openSrv);
      setTxt("mobQuotesMoreCount", (state.savedQuotes || []).length);
      setTxt("mobBuildsMoreCount", activeBld);
      setTxt("mobMasterMoreCount", (state.masterItems || []).length);
      setTxt("mobPrebuiltsMoreCount", (state.prebuiltSets || []).length);
    }
    function toggleMobileMoreSheet() {
      const sheet = document.getElementById("mobileMoreSheet");
      if (!sheet) return;
      const isHidden = sheet.classList.contains("hidden");
      if (isHidden) { sheet.classList.remove("hidden"); sheet.classList.add("flex"); }
      else { sheet.classList.add("hidden"); sheet.classList.remove("flex"); }
    }
    function closeMobileMoreSheet() {
      const sheet = document.getElementById("mobileMoreSheet");
      if (sheet) { sheet.classList.add("hidden"); sheet.classList.remove("flex"); }
    }

    async function deleteRecordFromGoogleSheet(sheetKey, recordId) {
      if (!state.sheetSyncUrl || !sheetKey || !recordId) return false;
      try {
        const res = await fetch(state.sheetSyncUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            secret: state.sheetSyncSecret,
            action: "deleteRecord",
            sheetKey: sheetKey,
            id: String(recordId)
          })
        });
        const data = await res.json();
        return Boolean(data && data.ok);
      } catch {
        return false;
      }
    }
