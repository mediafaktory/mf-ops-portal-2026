// =========================================================================
// 15. MODULE ACCESS (v5.5)
// An admin can limit a team member to chosen modules (pages) of the app.
// A user record with `modules: [...]` sees only those pages; without it,
// their role and workspace decide, exactly as before. Admins see everything.
// =========================================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => (typeof escapeHtml === "function" ? escapeHtml(v) : String(v == null ? "" : v));

  const STORE = [
    ["today", "Today", "Follow-ups, pickups and builds at a glance"],
    ["enquiries", "Enquiries", "Leads and follow-ups"],
    ["generator", "Quote Builder", "Make a new quote"],
    ["quotations", "Quotations", "Saved quotes"],
    ["prebuilts", "Pre-built PCs", "Ready build sets"],
    ["master", "Price Sheet", "Master price list"],
    ["service", "Service & RMA", "Service jobs and warranty"],
    ["builds", "Build & QC", "Builds, parts and final billing"],
    ["reports", "Reports & Cash", "Daily reports, petty cash, freelance payouts"]
  ];
  const STUDIO = [
    ["st_today", "Today", "Follow-ups, sessions and deadlines"],
    ["st_enquiries", "Enquiries", "Studio leads and calls"],
    ["st_quotes", "Quotations", "Studio quotes"],
    ["st_projects", "Projects", "Projects and episodes"],
    ["st_bookings", "Bookings", "Rooms and engineers"],
    ["st_report", "Daily report", "Engineers' and enquiry desk's daily work"],
    ["st_sessions", "Studio jobs", "Paid studio work, charges and money with staff"],
    ["st_payments", "Payments", "Client advances and balances"],
    ["st_pratilipi", "Pratilipi month-end", "Monthly audiobook figures, bill and artist pay"],
    ["st_artistpay", "Artist pay", "Artist earnings, payouts, audiobook report"],
    ["st_worklog", "Recording log", "Engineer and artist recording entries"],
    ["st_mywork", "My work", "A voice artist's own work and pay"],
    ["st_settings", "Services & settings", "Rate card, rooms, team, import"]
  ];
  const ALL = new Map([...STORE.map(x => [x[0], x]), ...STUDIO.map(x => [x[0], x])]);
  const isStudioTab = (t) => String(t).startsWith("st_");
  window.MF_MODULES = { STORE, STUDIO };

  function rec(u) {
    if (u) return u;
    if (typeof currentUser === "undefined" || !currentUser) return null;
    return getAllTeamUsersMap()[currentUser.username] || currentUser;
  }
  function isAdminRec(u) { return !u || u.role === "admin" || u.username === "ashwin"; }

  // The person's module list, or null when no limit applies
  window.mfModuleList = function (u) {
    u = rec(u);
    if (!u || isAdminRec(u) || !Array.isArray(u.modules)) return null;
    const list = u.modules.filter(m => ALL.has(m));
    return list.length ? list : null;
  };
  window.mfCanModule = function (tab, u) {
    const m = window.mfModuleList(u);
    if (!m || !ALL.has(tab)) return true;
    return m.includes(tab);
  };
  function homeFor(tab) {
    const m = window.mfModuleList();
    if (!m) return tab;
    const order = isStudioTab(tab) ? [...STUDIO, ...STORE] : [...STORE, ...STUDIO];
    const hit = order.find(x => m.includes(x[0]));
    return hit ? hit[0] : tab;
  }
  window.mfModuleHome = () => homeFor("today");

  // Workspace (store / studio / both) follows the chosen modules
  const _plat = window.mfUserPlatform;
  window.mfUserPlatform = function (u) {
    const m = window.mfModuleList(u);
    if (m) {
      const st = m.some(isStudioTab), sys = m.some(t => !isStudioTab(t));
      return st && sys ? "both" : st ? "studio" : "systems";
    }
    return _plat.apply(this, arguments);
  };

  // Every route into a page passes through here
  const _switch = window.switchWorkspaceTab;
  window.switchWorkspaceTab = function (tab) {
    if (typeof currentUser !== "undefined" && currentUser && (tab === "admin" || tab === "overview") && !isAdminUser() && window.mfModuleList()) tab = "today";
    if (typeof currentUser !== "undefined" && currentUser && ALL.has(tab) && !window.mfCanModule(tab)) {
      tab = homeFor(tab);
    }
    return _switch.call(this, tab);
  };

  // ---------------------------------------------------------------------
  // NAVIGATION: sidebar, phone bottom bar, phone "More" sheet, Today page
  // ---------------------------------------------------------------------
  function setModHidden(el, hide) {
    if (!el) return;
    if (hide) { if (!el.classList.contains("hidden")) { el.classList.add("hidden"); el.dataset.modHidden = "1"; } }
    else if (el.dataset.modHidden) { el.classList.remove("hidden"); delete el.dataset.modHidden; }
  }
  function applyModuleNav() {
    STORE.forEach(([tab]) => {
      const hide = !window.mfCanModule(tab);
      [$(`tabBtn_${tab}`), $(`mobTabBtn_${tab}`)].forEach(el => setModHidden(el, hide));
      document.querySelectorAll(`#mobileMoreSheet [onclick*="switchWorkspaceTab('${tab}')"]`).forEach(el => setModHidden(el, hide));
    });
    // A group heading with nothing under it is hidden too
    document.querySelectorAll("#mfNavSystems .mf-nav-group, #mfSidebar > nav:first-of-type .mf-nav-group").forEach(g => {
      let n = g.nextElementSibling, any = false;
      while (n && !n.classList.contains("mf-nav-group")) { if (!n.classList.contains("hidden")) any = true; n = n.nextElementSibling; }
      setModHidden(g, !any);
    });
    fillBottomBars();
    applyTodayLimits();
  }
  window.mfApplyModuleNav = applyModuleNav;

  // Phone bottom bar: when someone's modules aren't among the fixed buttons,
  // their own modules fill the free slots (up to 4 next to "More").
  function fillBottomBars() {
    document.querySelectorAll("[data-mod-extra]").forEach(el => el.remove());
    const m = window.mfModuleList();
    if (!m) return;
    [["mobileBottomNav", STORE, "mobTabBtn_more"], ["mobileBottomNavStudio", STUDIO, "mobTabBtn_st_more"]].forEach(([barId, list, moreId]) => {
      const bar = $(barId), more = $(moreId);
      if (!bar || !more) return;
      const shown = () => [...bar.querySelectorAll(".mob-nav-btn")].filter(b => b !== more && !b.classList.contains("hidden"));
      list.forEach(([tab, label]) => {
        if (!m.includes(tab) || shown().length >= 4 || $(`mobTabBtn_${tab}`)) return;
        const side = $(`tabBtn_${tab}`);
        const svg = side && side.querySelector("svg") ? side.querySelector("svg").outerHTML : "";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.id = `mobTabBtn_${tab}`;
        btn.className = "mob-nav-btn";
        btn.dataset.modExtra = "1";
        btn.setAttribute("onclick", `switchWorkspaceTab('${tab}')`);
        btn.innerHTML = `${svg}<span>${esc(label.replace(" & settings", "").replace("Daily report", "Report").replace("Studio jobs", "Jobs").replace("Pratilipi month-end", "Month-end"))}</span>`;
        bar.insertBefore(btn, more);
      });
    });
  }

  function applyTodayLimits() {
    const page = $("workspace_today");
    if (!page) return;
    page.querySelectorAll('[onclick*="switchWorkspaceTab(\'"]').forEach(el => {
      const m = /switchWorkspaceTab\('([a-z_]+)'\)/.exec(el.getAttribute("onclick") || "");
      if (m && ALL.has(m[1]) && el.classList.contains("mf-kpi")) setModHidden(el, !window.mfCanModule(m[1]));
    });
    const quick = { enquiry: "enquiries", quote: "generator", service: "service" };
    page.querySelectorAll('[onclick^="mfQuickNew("]').forEach(el => {
      const k = (/mfQuickNew\('(\w+)'\)/.exec(el.getAttribute("onclick")) || [])[1];
      if (quick[k]) setModHidden(el, !window.mfCanModule(quick[k]));
    });
    [["mfFollowList", "enquiries"], ["mfPickupList", "service"], ["mfBuildList", "builds"]].forEach(([id, tab]) => {
      const card = $(id) && $(id).closest(".mf-card");
      setModHidden(card, !window.mfCanModule(tab));
    });
  }

  // ---------------------------------------------------------------------
  // SEARCH (Ctrl + K): only records and shortcuts from their modules
  // ---------------------------------------------------------------------
  const GROUP_TAB = { "Enquiries": "enquiries", "Quotations": "quotations", "Service jobs": "service", "Builds": "builds", "Pre-built PCs": "prebuilts", "Price sheet": "master", "Studio enquiries": "st_enquiries", "Studio projects": "st_projects", "Studio quotes": "st_quotes", "Bookings": "st_bookings" };
  const ACTION_TAB = { "New enquiry": "enquiries", "New quote": "generator", "New service job": "service", "Go to Today": "today", "Go to Enquiries": "enquiries", "Go to Quotations": "quotations", "Go to Pre-built PCs": "prebuilts", "Go to Price Sheet": "master", "Go to Service & RMA": "service", "Go to Build & QC": "builds", "Go to Reports & Cash": "reports" };
  window.mfModuleSearchOk = function (group, actionLabel) {
    const tab = group ? GROUP_TAB[group] : ACTION_TAB[actionLabel];
    return !tab || window.mfCanModule(tab);
  };

  // ---------------------------------------------------------------------
  // HOOKS
  // ---------------------------------------------------------------------
  function enforceCurrentTab() {
    if (typeof currentUser === "undefined" || !currentUser || typeof state === "undefined") return;
    const t = state.activeTab;
    if (t && ALL.has(t) && !window.mfCanModule(t)) window.switchWorkspaceTab(homeFor(t));
  }
  const _applySess = window.applySessionUiAndPermissions;
  window.applySessionUiAndPermissions = function () {
    const r = _applySess.apply(this, arguments);
    applyModuleNav();
    const m = window.mfModuleList(), badge = $("currentUserRoleBadge");
    if (m && badge) badge.textContent = m.length <= 2 ? m.map(t => ALL.get(t)[1]).join(" · ") : `${m.length} modules`;
    enforceCurrentTab();
    return r;
  };
  const _after = window.mfAfterLogin;
  if (typeof _after === "function") {
    window.mfAfterLogin = function () {
      const r = _after.apply(this, arguments);
      applyModuleNav();
      enforceCurrentTab();
      return r;
    };
  }
  const _today = window.mfRenderToday;
  if (typeof _today === "function") {
    window.mfRenderToday = function () { const r = _today.apply(this, arguments); applyTodayLimits(); return r; };
  }

  // ---------------------------------------------------------------------
  // USER EDITOR: "Module access"
  // ---------------------------------------------------------------------
  function groupHtml(title, list, key) {
    return `<div>
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <div class="font-semibold text-white">${title}</div>
        <button type="button" class="text-[11.5px] text-brand-300 hover:text-white cursor-pointer" onclick="mfUsrModAll('${key}')">Select all / none</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5" data-mod-group="${key}">
        ${list.map(([tab, label, sub]) => `<label class="flex items-start gap-2 p-2 rounded-lg bg-surface/70 border border-line cursor-pointer">
          <input type="checkbox" class="w-4 h-4 mt-0.5 accent-pink-600" data-mod="${tab}">
          <span><span class="font-semibold text-white">${esc(label)}</span><br><span class="text-[11px] text-slate-400">${esc(sub)}</span></span>
        </label>`).join("")}
      </div>
    </div>`;
  }
  function ensureGrid() {
    const g = $("usrModGrid");
    if (g && !g.dataset.built) {
      g.innerHTML = groupHtml("Systems store", STORE, "store") + groupHtml("Studio", STUDIO, "studio");
      g.dataset.built = "1";
    }
    return g;
  }
  window.mfUsrModMode = function (mode) {
    ensureGrid();
    const pick = mode === "pick";
    $("usrModModeAll").setAttribute("aria-pressed", String(!pick));
    $("usrModModePick").setAttribute("aria-pressed", String(pick));
    $("usrModGrid").classList.toggle("hidden", !pick);
    $("usrModHint").textContent = pick
      ? "They see only the ticked pages. Ticking studio pages opens the Studio workspace for them; ticking both opens both."
      : "They see every page their role and workspace allow.";
  };
  window.mfUsrModAll = function (key) {
    const boxes = [...document.querySelectorAll(`#usrModGrid [data-mod-group="${key}"] input[data-mod]`)];
    const on = !boxes.every(b => b.checked);
    boxes.forEach(b => { b.checked = on; });
  };
  window.mfUsrModFill = function (existing) {
    ensureGrid();
    const box = $("usrModulesBox");
    const m = existing && Array.isArray(existing.modules) ? existing.modules : null;
    document.querySelectorAll("#usrModGrid input[data-mod]").forEach(b => { b.checked = Boolean(m && m.includes(b.dataset.mod)); });
    window.mfUsrModMode(m && m.length ? "pick" : "all");
    if (box) box.classList.toggle("hidden", Boolean(existing && existing.username === "ashwin"));
  };
  window.mfUsrModRead = function () {
    if ($("usrModModePick") && $("usrModModePick").getAttribute("aria-pressed") !== "true") return null;
    const list = [...document.querySelectorAll("#usrModGrid input[data-mod]:checked")].map(b => b.dataset.mod);
    if (!list.length) {
      showToast("Tick at least one module, or choose \"Everything for their role\".", "amber");
      return false;
    }
    return list;
  };

  // Users table: what each person can open
  window.mfModulesCellHtml = function (u) {
    if (isAdminRec(u)) return `<span class="text-[12px] text-amber-300 font-semibold">Everything (admin)</span>`;
    const m = window.mfModuleList(u);
    if (!m) {
      const p = { systems: "Store", studio: "Studio", both: "Store + Studio" }[window.mfUserPlatform(u)] || "Store";
      return `<span class="text-[12px] text-slate-400">All for role · ${esc(p)}</span>`;
    }
    return `<div class="flex flex-wrap gap-1">${m.map(t => {
      const x = ALL.get(t);
      const studio = isStudioTab(t);
      return `<span class="px-1.5 py-0.5 rounded text-[11px] font-semibold border ${studio ? "bg-purple-500/10 text-purple-300 border-purple-500/30" : "bg-brand-500/10 text-brand-300 border-brand-500/30"}">${studio ? "Studio · " : ""}${esc(x[1])}</span>`;
    }).join("")}</div>`;
  };

  // If someone is already signed in when this loads, apply straight away
  if (typeof currentUser !== "undefined" && currentUser) { try { applyModuleNav(); enforceCurrentTab(); } catch (e) { console.warn(e); } }
})();
