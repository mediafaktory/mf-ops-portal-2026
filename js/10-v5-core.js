// =========================================================================
// MEDIA FAKTORY OPS v5.0 — CORE
//   1. Page titles, theme, login state
//   2. Sync status pill
//   3. Today screen
//   4. Search everything (Ctrl + K)
//   5. Keyboard shortcuts
//   6. Optional secure cloud sign-in (Firebase Authentication)
// Loaded last, so it can rely on every earlier module.
// =========================================================================
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const esc = (v) => (typeof escapeHtml === "function" ? escapeHtml(v) : String(v ?? ""));
  const todayIso = () => (typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : new Date().toISOString().slice(0, 10));
  const inr = (n) => (typeof formatINR === "function" ? formatINR(n) : String(n));
  const isClosedEnq = (e) => e.status === "Closed" || e.status === "Won / Billed" || e.status === "Lost";

  // -----------------------------------------------------------------------
  // 1. PAGE TITLES, THEME, LOGIN STATE
  // -----------------------------------------------------------------------
  const PAGE_META = {
    today: ["Today", "Your follow-ups, pickups and builds at a glance"],
    enquiries: ["Enquiries", "Log leads, follow up and convert to quotes"],
    generator: ["Quote Builder", "Build a configuration, price it and send it"],
    quotations: ["Quotations", "Every quote and revision, grouped by customer"],
    prebuilts: ["Pre-built PCs", "Ready configurations saved from quotes"],
    master: ["Price Sheet", "Distributor prices for every component"],
    service: ["Service & RMA", "Job cards, repairs and warranty returns"],
    builds: ["Build & QC", "Parts, assembly and stress-test checks"],
    reports: ["Reports & Cash", "Daily reports, petty cash, store cash and payouts"],
    admin: ["Admin", "Team performance, alerts and permissions"]
  };

  window.MF_PAGE_META = PAGE_META;
  window.MF_SEARCH_PROVIDERS = window.MF_SEARCH_PROVIDERS || [];
  window.MF_ACTION_PROVIDERS = window.MF_ACTION_PROVIDERS || [];

  window.mfOnTabChanged = function (tab) {
    const meta = PAGE_META[tab] || ["Media Faktory Ops", ""];
    if ($("mfPageTitle")) $("mfPageTitle").textContent = meta[0];
    if ($("mfPageSub")) $("mfPageSub").textContent = meta[1];
    document.title = `${meta[0]} · Media Faktory Ops`;
    try { sessionStorage.setItem("mf_ops_last_tab_v5", tab); } catch {}
  };

  window.mfToggleTheme = function () {
    const html = document.documentElement;
    const toLight = !html.classList.contains("light");
    html.classList.toggle("light", toLight);
    html.classList.toggle("dark", !toLight);
    try { localStorage.setItem("mf_ops_theme_v5", toLight ? "light" : "dark"); } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", toLight ? "#eef2f2" : "#071315");
  };

  function syncLoginClass() {
    document.body.classList.toggle("mf-logged-out", !currentUser);
  }

  const _apply = window.applySessionUiAndPermissions;
  window.applySessionUiAndPermissions = function () {
    const r = _apply.apply(this, arguments);
    syncLoginClass();
    if (currentUser) {
      mfUpdateTodayBadge();
      if (state.activeTab === "today") mfRenderToday();
    }
    return r;
  };
  const _logout = window.logoutTeamUser;
  window.logoutTeamUser = function () {
    mfFirebaseSignOut();
    const r = _logout.apply(this, arguments);
    syncLoginClass();
    return r;
  };

  window.mfAfterLogin = function (username, pwd) {
    syncLoginClass();
    switchWorkspaceTab("today");
  };

  // Show "0" counts as hidden so the sidebar only highlights what needs attention.
  function markZeroCounts() {
    document.querySelectorAll(".mf-count, .mf-mob-badge").forEach(el => {
      el.dataset.zero = String(el.textContent).trim() === "0" ? "1" : "0";
    });
  }
  const _refresh = window.refreshAllViews;
  window.refreshAllViews = function () {
    const r = _refresh.apply(this, arguments);
    markZeroCounts();
    return r;
  };

  // -----------------------------------------------------------------------
  // 2. SYNC STATUS PILL
  // -----------------------------------------------------------------------
  window.mfUpdateSyncPill = function () {
    const pill = $("mfSyncPill"), txt = $("mfSyncPillText");
    if (!pill) return;
    let mode = state.syncMode || (state.cloudSyncUrl ? "connected" : "offline");
    let label = "Local only";
    if (!state.cloudSyncUrl) { mode = "offline"; label = "Local only"; }
    else if (mode === "syncing") label = "Syncing…";
    else if (mode === "error") label = navigator.onLine === false ? "Offline" : "Sync problem";
    else if (state.pendingCloudPush) { mode = "pending"; label = "Saving…"; }
    else { mode = "connected"; label = "Synced"; }
    pill.dataset.state = mode;
    if (txt) txt.textContent = label;
    const meta = state.syncMeta ? ` · ${state.syncMeta}` : "";
    pill.title = (state.cloudSyncUrl
      ? (mode === "error" ? "Couldn't reach the team cloud. Changes are kept on this device and will upload when the connection is back." : "Live team sync")
      : "Cloud sync is off. Data stays on this device.") + meta;
  };

  window.mfSyncPillClick = function () {
    if (!state.cloudSyncUrl) {
      showToast("Cloud sync is off on this device.", "amber");
      return;
    }
    manualPullFromCloud(false);
  };
  window.addEventListener("online", () => { mfUpdateSyncPill(); if (state.cloudSyncUrl) manualPullFromCloud(true); });
  window.addEventListener("offline", () => { state.syncMode = "error"; mfUpdateSyncPill(); });

  // -----------------------------------------------------------------------
  // 3. TODAY
  // -----------------------------------------------------------------------
  const SCOPE_KEY = "mf_ops_today_scope_v5";
  function scope() {
    try { return localStorage.getItem(SCOPE_KEY) || "mine"; } catch { return "mine"; }
  }
  window.mfSetTodayScope = function (s) {
    try { localStorage.setItem(SCOPE_KEY, s); } catch {}
    mfRenderToday();
    mfUpdateTodayBadge();
  };
  const me = () => (currentUser && currentUser.displayName) || "";
  const mineEnq = (e) => scope() === "all" || !e.owner || e.owner === me();
  const mineSrv = (t) => scope() === "all" || [t.assignedTo, t.loggedBy].includes(me()) || isAdminUser();
  const mineBld = (b) => scope() === "all" || b.assignedTech === me() || isAdminUser();

  function followUps() {
    const t = todayIso();
    return (state.enquiries || [])
      .filter(e => !isClosedEnq(e) && e.nextFollowUp && e.nextFollowUp <= t && mineEnq(e))
      .sort((a, b) => (a.nextFollowUp || "").localeCompare(b.nextFollowUp || "") || (b.leadTemp === "Hot") - (a.leadTemp === "Hot"));
  }

  window.mfUpdateTodayBadge = function () {
    if (!currentUser) return;
    const n = followUps().length + (state.serviceTickets || []).filter(t => t.status === "Ready for Pickup" && mineSrv(t)).length;
    if ($("navTodayCount")) $("navTodayCount").textContent = n;
    if ($("mobTodayCount")) { $("mobTodayCount").textContent = n; $("mobTodayCount").classList.toggle("hidden", !n); }
    markZeroCounts();
  };

  function waNumber(phone) {
    const d = String(phone || "").replace(/\D/g, "");
    if (d.length === 10) return "91" + d;
    if (d.length === 11 && d.startsWith("0")) return "91" + d.slice(1);
    return d;
  }
  window.mfOpenWhatsApp = function (phone, text) {
    const n = waNumber(phone);
    if (!n) { showToast("No phone number saved for this customer.", "amber"); return; }
    window.open(`https://wa.me/${n}${text ? "?text=" + encodeURIComponent(text) : ""}`, "_blank", "noopener");
  };
  window.mfCall = function (phone) {
    const d = String(phone || "").replace(/[^\d+]/g, "");
    if (!d) { showToast("No phone number saved for this customer.", "amber"); return; }
    window.location.href = "tel:" + d;
  };

  const ICON = {
    call: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.3a1 1 0 01.95.68l1.5 4.5a1 1 0 01-.5 1.2l-2.26 1.13a11 11 0 005.52 5.52l1.13-2.26a1 1 0 011.2-.5l4.5 1.5a1 1 0 01.68.95V19a2 2 0 01-2 2h-1C9.7 21 3 14.3 3 6V5z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.15l-.3-.18-3 .78.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.13-.16.24-.63.8-.77.96-.14.16-.29.18-.53.06a6.7 6.7 0 01-1.98-1.22 7.4 7.4 0 01-1.37-1.7c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 00-.65.3 2.7 2.7 0 00-.85 2.03 4.8 4.8 0 001 2.5 10.9 10.9 0 004.18 3.7c.58.25 1.04.4 1.4.52.58.18 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.15-1.17-.06-.1-.22-.16-.47-.28z"/></svg>',
    snooze: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path stroke-linecap="round" d="M12 9v4l2.5 2.5M5 3L2 6m17-3l3 3"/></svg>',
    done: '<svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>',
    open: '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>'
  };

  function daysBetween(fromIso, toIso) {
    const a = new Date(fromIso + "T00:00:00"), b = new Date(toIso + "T00:00:00");
    return Math.round((b - a) / 86400000);
  }

  window.mfSnoozeEnquiry = function (id, days) {
    if (typeof addDaysIso === "function") quickUpdateEnquiryFollowUp(id, addDaysIso(days));
  };
  window.mfLogFollowUpDone = function (id) {
    const e = (state.enquiries || []).find(x => x.id === id);
    if (!e) return;
    const stamp = `${typeof formatSheetDate === "function" ? formatSheetDate(todayIso()) : todayIso()} (${me() || "Staff"})`;
    e.notes = (e.notes ? e.notes + "\n" : "") + `[${stamp}] Followed up`;
    if (e.status === "Open") e.status = "Follow-Up";
    e.nextFollowUp = typeof addDaysIso === "function" ? addDaysIso(3) : e.nextFollowUp;
    e.updatedAt = Date.now();
    e.sheetSynced = false;
    persistDatabaseToStorage();
    refreshAllViews();
    if (typeof syncEnquiryToGoogleSheet === "function") syncEnquiryToGoogleSheet(e);
    showToast("Logged. Next follow-up in 3 days.", "emerald");
  };

  function followRow(e, t) {
    const d = daysBetween(e.nextFollowUp, t);
    const due = d <= 0 ? '<span class="mf-tag mf-tag-amber">Today</span>' : `<span class="mf-tag mf-tag-red">${d} day${d > 1 ? "s" : ""} late</span>`;
    const temp = typeof mfTempPill === "function" ? mfTempPill(e.leadTemp) : "";
    const sub = [e.requirement, e.budget ? "₹" + String(e.budget).replace(/^₹/, "") : "", e.city, scope() === "all" && e.owner ? e.owner : ""].filter(Boolean).map(esc).join(" · ");
    const firstName = String(e.customer || "").split(" ")[0];
    const msg = `Hi ${firstName || ""}, this is ${me() || "Media Faktory"} from Media Faktory. Following up on your ${e.requirement || "PC"} enquiry. Is now a good time to talk?`;
    return `<div class="mf-row">
      <div class="mf-row-main" onclick="openEnquiryViewModal(${jsArg(e.id)})">
        <div class="flex items-center gap-2 min-w-0"><span class="mf-row-title">${esc(e.customer || e.phone || "Unnamed lead")}</span>${due}${temp}</div>
        <div class="mf-row-sub">${sub || esc(e.phone || "")}</div>
      </div>
      <div class="mf-acts">
        <button type="button" class="mf-act" title="Call" onclick="mfCall(${jsArg(e.phone)})">${ICON.call}</button>
        <button type="button" class="mf-act mf-act-wa" title="WhatsApp" onclick="mfOpenWhatsApp(${jsArg(e.phone)}, ${jsArg(msg)})">${ICON.wa}</button>
        <button type="button" class="mf-act" title="Snooze to tomorrow" onclick="mfSnoozeEnquiry(${jsArg(e.id)}, 1)">${ICON.snooze}</button>
        <button type="button" class="mf-act" title="Mark followed up (next in 3 days)" onclick="mfLogFollowUpDone(${jsArg(e.id)})">${ICON.done}</button>
      </div>
    </div>`;
  }

  function kpi(label, value, foot, color, tab) {
    return `<button type="button" class="mf-kpi" onclick="switchWorkspaceTab('${tab}')">
      <div class="mf-kpi-label"><span class="mf-kpi-dot" style="background:rgb(var(--${color}))"></span>${label}</div>
      <div class="mf-kpi-value">${value}</div>
      <div class="mf-kpi-foot">${foot}</div>
    </button>`;
  }

  window.mfRenderToday = function () {
    if (!currentUser || !$("workspace_today")) return;
    const t = todayIso();
    const now = new Date();
    const hr = now.getHours();
    const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    $("mfTodayGreeting").textContent = `${greet}, ${String(me()).split(" ")[0]}`;
    $("mfTodayDate").textContent = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
    const sc = scope();
    $("mfScopeMine").setAttribute("aria-pressed", String(sc === "mine"));
    $("mfScopeAll").setAttribute("aria-pressed", String(sc === "all"));

    const fu = followUps();
    const overdue = fu.filter(e => e.nextFollowUp < t).length;
    const openLeads = (state.enquiries || []).filter(e => !isClosedEnq(e) && mineEnq(e));
    const hot = openLeads.filter(e => e.leadTemp === "Hot").length;
    const pickups = (state.serviceTickets || []).filter(x => x.status === "Ready for Pickup" && mineSrv(x));
    const bench = (state.serviceTickets || []).filter(x => x.status !== "Delivered / Closed" && x.status !== "Ready for Pickup" && mineSrv(x));
    const builds = (state.buildOrders || []).filter(b => b.stage !== "Delivered" && mineBld(b));
    const monthKey = t.slice(0, 7);
    const quotesMonth = (state.savedQuotes || []).filter(q => String(q.quoteDate || "").startsWith(monthKey) && (sc === "all" || q.createdBy === me()));
    const quotedVal = quotesMonth.reduce((s, q) => s + (Number(q.totalFinal) || 0), 0);

    const parts = [];
    if (fu.length) parts.push(`${fu.length} follow-up${fu.length > 1 ? "s" : ""} due${overdue ? ` (${overdue} late)` : ""}`);
    if (pickups.length) parts.push(`${pickups.length} ready for pickup`);
    if (builds.length) parts.push(`${builds.length} build${builds.length > 1 ? "s" : ""} in progress`);
    $("mfTodaySummary").textContent = parts.length ? parts.join(" · ") : "Nothing waiting on you right now.";

    $("mfTodayKpis").innerHTML = [
      kpi("Follow-ups due", fu.length, overdue ? `${overdue} overdue` : "All on time", overdue ? "red-400" : "amber-400", "enquiries"),
      kpi("Open leads", openLeads.length, `${hot} hot`, "brand-400", "enquiries"),
      kpi("Quotes this month", quotesMonth.length, `₹${inr(quotedVal)} quoted`, "emerald-400", "quotations"),
      kpi("On the bench", bench.length, "Service jobs open", "purple-400", "service"),
      kpi("Ready for pickup", pickups.length, "Call the customer", "emerald-400", "service"),
      kpi("Builds active", builds.length, `${builds.filter(b => b.stage === "Awaiting Parts").length} awaiting parts`, "sky-400", "builds")
    ].join("");

    $("mfFollowMeta").textContent = fu.length ? `${fu.length} customer${fu.length > 1 ? "s" : ""}` : "";
    $("mfFollowList").innerHTML = fu.length
      ? fu.slice(0, 40).map(e => followRow(e, t)).join("") + (fu.length > 40 ? `<div class="mf-empty"><button class="mf-btn mf-btn-ghost mf-btn-sm" onclick="setEnquiryQuickFilter && setEnquiryQuickFilter('overdue'); switchWorkspaceTab('enquiries')">See all ${fu.length}</button></div>` : "")
      : `<div class="mf-empty"><b>You're all caught up</b>No follow-ups are due today. New enquiries will show up here on their follow-up date.</div>`;

    $("mfPickupList").innerHTML = pickups.length
      ? pickups.slice(0, 12).map(x => {
          const msg = `Hi ${String(x.customer || "").split(" ")[0]}, your ${x.device || "device"} (job ${x.ticketCode}) is ready for pickup at Media Faktory ${x.branch || ""}.${Number(x.chargeAmount) ? ` Amount due: ₹${inr(Math.max(0, Number(x.chargeAmount) - Number(x.advancePaid || 0)))}.` : ""} Thank you!`;
          return `<div class="mf-row">
            <div class="mf-row-main" onclick="switchWorkspaceTab('service'); editServiceTicket(${jsArg(x.id)})">
              <div class="mf-row-title">${esc(x.customer || x.phone)}</div>
              <div class="mf-row-sub">${esc(x.ticketCode)} · ${esc(x.device || "")}</div>
            </div>
            <div class="mf-acts">
              <button type="button" class="mf-act mf-act-wa" title="WhatsApp: ready for pickup" onclick="mfOpenWhatsApp(${jsArg(x.phone)}, ${jsArg(msg)})">${ICON.wa}</button>
              <button type="button" class="mf-act" title="Mark delivered" onclick="quickUpdateServiceStatus(${jsArg(x.id)}, 'Delivered / Closed')">${ICON.done}</button>
            </div>
          </div>`;
        }).join("")
      : `<div class="mf-empty">Nothing waiting for pickup.</div>`;

    const STAGES = [["Awaiting Parts", "amber"], ["Assembly & Stress-Test QC", "sky"], ["Stress-Tested & Ready for Delivery", "green"]];
    $("mfBuildList").innerHTML = builds.length
      ? builds.slice(0, 10).map(b => {
          const parts = b.parts || [];
          const arrived = parts.filter(p => p.status && p.status !== "Ordered from Distributor").length;
          const st = STAGES.find(s => s[0] === b.stage) || ["", "slate"];
          const label = b.stage === "Stress-Tested & Ready for Delivery" ? "Ready to deliver" : b.stage === "Awaiting Parts" ? `Parts ${arrived}/${parts.length}` : "Assembly & QC";
          return `<div class="mf-row">
            <div class="mf-row-main" onclick="switchWorkspaceTab('builds')">
              <div class="flex items-center gap-2 min-w-0"><span class="mf-row-title">${esc(b.customerName || b.refCode)}</span><span class="mf-tag mf-tag-${st[1]}">${esc(label)}</span></div>
              <div class="mf-row-sub">${esc(b.refCode)} · ${esc(b.assignedTech || "Unassigned")} · ₹${inr(b.totalFinal || 0)}</div>
            </div>
            <div class="mf-acts"><button type="button" class="mf-act" title="Open" onclick="openBuildOrderEditModal(${jsArg(b.id)})">${ICON.open}</button></div>
          </div>`;
        }).join("")
      : `<div class="mf-empty">No builds in progress.</div>`;
  };

  window.mfQuickNew = function (kind) {
    if (kind === "enquiry") {
      switchWorkspaceTab("enquiries");
      if (typeof resetEnquiryForm === "function") resetEnquiryForm();
      setTimeout(() => { const el = $("enqPhoneInput"); if (el) { el.scrollIntoView({ block: "center" }); el.focus(); } }, 60);
    } else if (kind === "quote") {
      if (typeof startBrandNewQuoteFromArchive === "function") startBrandNewQuoteFromArchive();
      else switchWorkspaceTab("generator");
    } else if (kind === "service") {
      switchWorkspaceTab("service");
      if (typeof resetServiceForm === "function") resetServiceForm();
      setTimeout(() => { const el = $("srvPhoneInput"); if (el) { el.scrollIntoView({ block: "center" }); el.focus(); } }, 60);
    }
  };

  // -----------------------------------------------------------------------
  // 4. SEARCH EVERYTHING (Ctrl + K)
  // -----------------------------------------------------------------------
  let pal = null, palItems = [], palSel = 0;

  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function hl(text, q) {
    const t = esc(text);
    if (!q) return t;
    const words = q.split(/\s+/).filter(w => w.length > 1).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!words.length) return t;
    return t.replace(new RegExp(`(${words.join("|")})`, "gi"), '<mark class="mf-hl">$1</mark>');
  }

  const studioOnly = () => typeof window.mfAllowedPlatform === "function" && window.mfAllowedPlatform() === "studio";
  function buildIndex() {
    const out = [];
    if (studioOnly()) { (window.MF_SEARCH_PROVIDERS || []).forEach(fn => { try { fn((g, i, c, t, su, h, r, ts) => out.push({ group: g, ico: i, color: c, title: t, sub: su, hay: h.toLowerCase(), digits: digits(h), run: r, ts: Number(ts || 0) })); } catch (e) {} }); return out; }
    const push = (group, ico, color, title, sub, hay, run, ts) => out.push({ group, ico, color, title, sub, hay: hay.toLowerCase(), digits: digits(hay), run, ts: Number(ts || 0) });
    (state.enquiries || []).forEach(e => push("Enquiries", "EQ", "brand", e.customer || e.phone || "Lead", [e.phone, e.requirement, e.status, e.owner].filter(Boolean).join(" · "), `${e.customer} ${e.phone} ${e.city} ${e.requirement} ${e.notes} ${e.budget}`, () => openEnquiryViewModal(e.id), e.updatedAt));
    (state.savedQuotes || []).forEach(q => push("Quotations", "QT", "emerald", `${q.refCode} · ${q.customerName || "Customer"}`, [q.title, "₹" + inr(q.totalFinal || 0), q.createdBy].filter(Boolean).join(" · "), `${q.refCode} ${q.customerName} ${q.customerPhone} ${q.title}`, () => { switchWorkspaceTab("quotations"); if (typeof openQuotationViewModal === "function") openQuotationViewModal(q.id); }, q.updatedAt));
    (state.serviceTickets || []).forEach(x => push("Service jobs", "SV", "purple", `${x.ticketCode} · ${x.customer || ""}`, [x.device, x.status, x.assignedTo].filter(Boolean).join(" · "), `${x.ticketCode} ${x.customer} ${x.phone} ${x.device} ${x.serialNumber} ${x.issue}`, () => { switchWorkspaceTab("service"); editServiceTicket(x.id); }, x.updatedAt));
    (state.buildOrders || []).forEach(b => push("Builds", "BD", "sky", `${b.refCode} · ${b.customerName || ""}`, [b.stage, b.assignedTech].filter(Boolean).join(" · "), `${b.refCode} ${b.customerName} ${b.customerPhone} ${b.title}`, () => { switchWorkspaceTab("builds"); openBuildOrderEditModal(b.id); }, b.updatedAt));
    (state.prebuiltSets || []).forEach(p => push("Pre-built PCs", "PB", "cyan", p.buildName || p.title || "Build", "₹" + inr(p.coreQuotePrice || 0), `${p.buildName} ${p.title} ${(p.coreComponents || []).map(c => c.name).join(" ")}`, () => { switchWorkspaceTab("prebuilts"); if (typeof openPrebuiltEditModal === "function") openPrebuiltEditModal(p.id); }, p.updatedAt));
    (state.masterItems || []).forEach(m => push("Price sheet", "PS", "amber", m.name, [m.category, "₹" + inr(m.gettingPrice || 0)].join(" · "), `${m.name} ${m.category}`, () => { switchWorkspaceTab("master"); if (typeof openEditMasterItemModal === "function") openEditMasterItemModal(m.id); }, m.updatedAt));
    (window.MF_SEARCH_PROVIDERS || []).forEach(fn => { try { fn(push); } catch (e) { console.warn(e); } });
    return out;
  }

  const ACTIONS = () => (studioOnly() ? [
    ["Switch light / dark theme", "", () => mfToggleTheme()],
    ["Sync with team now", "", () => manualPullFromCloud(false)],
    ["Change my password", "", () => openPasswordModal()],
    ["Log out", "", () => logoutTeamUser()]
  ].concat((window.MF_ACTION_PROVIDERS || []).flatMap(fn => { try { return fn() || []; } catch { return []; } })) : [
    ["New enquiry", "N", () => mfQuickNew("enquiry")],
    ["New quote", "Q", () => mfQuickNew("quote")],
    ["New service job", "", () => mfQuickNew("service")],
    ["Go to Today", "", () => switchWorkspaceTab("today")],
    ["Go to Enquiries", "", () => switchWorkspaceTab("enquiries")],
    ["Go to Quotations", "", () => switchWorkspaceTab("quotations")],
    ["Go to Pre-built PCs", "", () => switchWorkspaceTab("prebuilts")],
    ["Go to Price Sheet", "", () => switchWorkspaceTab("master")],
    ["Go to Service & RMA", "", () => switchWorkspaceTab("service")],
    ["Go to Build & QC", "", () => switchWorkspaceTab("builds")],
    ["Go to Reports & Cash", "", () => switchWorkspaceTab("reports")],
    ["Switch light / dark theme", "", () => mfToggleTheme()],
    ["Sync with team now", "", () => manualPullFromCloud(false)],
    ["Change my password", "", () => openPasswordModal()],
    ["Log out", "", () => logoutTeamUser()]
  ].concat(isAdminUser() ? [["Go to Admin", "", () => switchWorkspaceTab("admin")]] : [])
   .concat((window.MF_ACTION_PROVIDERS || []).flatMap(fn => { try { return fn() || []; } catch { return []; } })));

  function search(q) {
    q = q.trim().toLowerCase();
    const modOk = typeof window.mfModuleSearchOk === "function" ? window.mfModuleSearchOk : () => true;
    if (!q) {
      return ACTIONS().filter(a => modOk("", a[0])).slice(0, 8).map(a => ({ group: "Quick actions", ico: "→", color: "slate", title: a[0], sub: "", kbd: a[1], run: a[2] }));
    }
    const words = q.split(/\s+/).filter(Boolean);
    const qd = digits(q);
    const acts = ACTIONS().filter(a => modOk("", a[0]) && words.every(w => a[0].toLowerCase().includes(w)))
      .map(a => ({ group: "Actions", ico: "→", color: "slate", title: a[0], sub: "", kbd: a[1], run: a[2], score: 50 }));
    const hits = [];
    for (const it of buildIndex()) {
      if (!modOk(it.group, "")) continue;
      let ok = words.every(w => it.hay.includes(w));
      let score = 0;
      if (!ok && qd.length >= 4 && it.digits.includes(qd)) { ok = true; score += 40; }
      if (!ok) continue;
      if (it.title.toLowerCase().startsWith(q)) score += 30;
      if (it.title.toLowerCase().includes(q)) score += 15;
      score += Math.min(10, (it.ts / 1e12)); // recent first among equals
      hits.push({ ...it, score });
    }
    hits.sort((a, b) => b.score - a.score || b.ts - a.ts);
    const order = ["Studio enquiries", "Studio projects", "Studio quotes", "Enquiries", "Quotations", "Service jobs", "Builds", "Pre-built PCs", "Price sheet", "Bookings"];
    const grouped = [];
    order.forEach(g => grouped.push(...hits.filter(h => h.group === g).slice(0, g === "Price sheet" ? 5 : 6)));
    return grouped.concat(acts);
  }

  function renderPal() {
    const q = $("mfPalInput").value;
    palItems = search(q);
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    let html = "", last = "";
    palItems.forEach((it, i) => {
      if (it.group !== last) { html += `<div class="mf-pal-group">${esc(it.group)}</div>`; last = it.group; }
      html += `<button type="button" class="mf-pal-item" data-i="${i}" aria-selected="${i === palSel}">
        <span class="mf-pal-ico" style="background:rgb(var(--${it.color === "brand" ? "brand-600" : it.color + "-500"}) / .16);color:rgb(var(--${it.color === "brand" ? "brand-400" : it.color + "-300"}))">${esc(it.ico)}</span>
        <span class="min-w-0 flex-1"><span class="block mf-pal-t">${hl(it.title, q)}</span>${it.sub ? `<span class="block mf-pal-s">${hl(it.sub, q)}</span>` : ""}</span>
        ${it.kbd ? `<kbd class="mf-kbd">${esc(it.kbd)}</kbd>` : ""}
      </button>`;
    });
    if (!palItems.length) html = `<div class="mf-empty"><b>No matches</b>Try a name, phone number, quote number or part.</div>`;
    $("mfPalList").innerHTML = html;
    const sel = $("mfPalList").querySelector('[aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: "nearest" });
  }

  window.mfOpenPalette = function () {
    if (!currentUser) return;
    if (typeof closeMobileMoreSheet === "function") closeMobileMoreSheet();
    if (!pal) {
      pal = document.createElement("div");
      pal.className = "mf-pal-wrap hidden";
      pal.innerHTML = `<div class="mf-pal" role="dialog" aria-label="Search">
        <div class="mf-pal-input-row">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path stroke-linecap="round" d="M20 20l-3.5-3.5"/></svg>
          <input id="mfPalInput" class="mf-pal-input" placeholder="Name, phone, quote #, job #, part…" autocomplete="off" spellcheck="false" />
          <kbd class="mf-kbd">Esc</kbd>
        </div>
        <div id="mfPalList" class="mf-pal-list"></div>
        <div class="mf-pal-foot hidden sm:flex"><span>↑↓ move</span><span>Enter open</span><span>Esc close</span></div>
      </div>`;
      document.body.appendChild(pal);
      pal.addEventListener("mousedown", (ev) => { if (ev.target === pal) mfClosePalette(); });
      pal.addEventListener("click", (ev) => {
        const b = ev.target.closest(".mf-pal-item");
        if (b) runPal(Number(b.dataset.i));
      });
      $("mfPalInput").addEventListener("input", () => { palSel = 0; renderPal(); });
      $("mfPalInput").addEventListener("keydown", (ev) => {
        if (ev.key === "ArrowDown") { palSel = Math.min(palItems.length - 1, palSel + 1); renderPal(); ev.preventDefault(); }
        else if (ev.key === "ArrowUp") { palSel = Math.max(0, palSel - 1); renderPal(); ev.preventDefault(); }
        else if (ev.key === "Enter") { runPal(palSel); ev.preventDefault(); }
        else if (ev.key === "Escape") { mfClosePalette(); ev.preventDefault(); }
      });
    }
    pal.classList.remove("hidden");
    $("mfPalInput").value = "";
    palSel = 0;
    renderPal();
    setTimeout(() => $("mfPalInput").focus(), 10);
  };
  window.mfClosePalette = function () { if (pal) pal.classList.add("hidden"); };
  function runPal(i) {
    const it = palItems[i];
    if (!it) return;
    mfClosePalette();
    try { it.run(); } catch (e) { console.warn(e); }
  }

  // -----------------------------------------------------------------------
  // 5. KEYBOARD SHORTCUTS
  // -----------------------------------------------------------------------
  function typing(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }
  function anyModalOpen() {
    return [...document.querySelectorAll('[id$="Modal"]')].some(m => !m.classList.contains("hidden"));
  }
  document.addEventListener("keydown", (ev) => {
    if (!currentUser) return;
    if ((ev.ctrlKey || ev.metaKey) && (ev.key === "k" || ev.key === "K")) {
      ev.preventDefault();
      pal && !pal.classList.contains("hidden") ? mfClosePalette() : mfOpenPalette();
      return;
    }
    if (ev.key === "Escape") {
      if (pal && !pal.classList.contains("hidden")) return mfClosePalette();
      const open = [...document.querySelectorAll('[id$="Modal"]')].filter(m => !m.classList.contains("hidden"));
      if (open.length && typeof closeModal === "function") closeModal(open[open.length - 1].id);
      return;
    }
    if (typing(document.activeElement) || ev.ctrlKey || ev.metaKey || ev.altKey || anyModalOpen()) return;
    if (pal && !pal.classList.contains("hidden")) return;
    const k = ev.key;
    if (k === "/") { ev.preventDefault(); mfOpenPalette(); }
    else if (k === "n" || k === "N") { ev.preventDefault(); mfQuickNew("enquiry"); }
    else if (k === "q" || k === "Q") { ev.preventDefault(); switchWorkspaceTab("generator"); }
    else if (k === "t" || k === "T") { ev.preventDefault(); switchWorkspaceTab("today"); }
    else if (k === "?") { ev.preventDefault(); mfOpenShortcuts(); }
  });

  window.mfOpenShortcuts = function () {
    const rows = [["Ctrl K  or  /", "Search everything"], ["N", "New enquiry"], ["Q", "Quote builder"], ["T", "Today"], ["Esc", "Close window"], ["?", "This list"]];
    let el = $("mfShortcutsModal");
    if (!el) {
      el = document.createElement("div");
      el.id = "mfShortcutsModal";
      el.className = "fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-4";
      el.innerHTML = `<div class="bg-surface border border-line rounded-2xl max-w-sm w-full p-5">
        <div class="flex items-center justify-between mb-3"><h3 class="text-base font-bold text-white">Keyboard shortcuts</h3>
        <button type="button" onclick="closeModal('mfShortcutsModal')" class="mf-icon-btn" aria-label="Close">✕</button></div>
        <div class="space-y-2 text-[13.5px]">${rows.map(r => `<div class="flex items-center justify-between"><span class="text-slate-300">${r[1]}</span><kbd class="mf-kbd">${r[0]}</kbd></div>`).join("")}</div>
      </div>`;
      el.addEventListener("click", (ev) => { if (ev.target === el) closeModal("mfShortcutsModal"); });
      document.body.appendChild(el);
    }
    openModal("mfShortcutsModal");
  };

  // -----------------------------------------------------------------------
  // 6. OPTIONAL SECURE CLOUD SIGN-IN (Firebase Authentication)
  //
  // Off until an admin turns it on (Backup & Sync → Secure sign-in). When on:
  //  - each person signs in with Firebase using <username>@<domain> and their password
  //  - every cloud request carries their sign-in token
  //  - the database can then be locked with rules so strangers can't read or change it
  // See SECURITY-SETUP.md for the five console steps.
  // -----------------------------------------------------------------------
  const FB_DEFAULT = { enabled: false, apiKey: "", emailDomain: "mediafaktory.in" };
  const FB_SESSION = "mf_ops_fb_session_v5";
  let fbTokenTimer = null;

  function fbCfg() {
    try { return { ...FB_DEFAULT, ...(JSON.parse(localStorage.getItem(DB_KEYS.FB_AUTH) || "{}")) }; } catch { return { ...FB_DEFAULT }; }
  }
  function fbOn() { const c = fbCfg(); return Boolean(c.enabled && c.apiKey); }
  function fbSession() { try { return JSON.parse(sessionStorage.getItem(FB_SESSION) || "null"); } catch { return null; } }
  function fbSaveSession(s) { try { s ? sessionStorage.setItem(FB_SESSION, JSON.stringify(s)) : sessionStorage.removeItem(FB_SESSION); } catch {} }
  const fbEmail = (u) => `${String(u).toLowerCase()}@${fbCfg().emailDomain}`;

  window.mfAuthUrl = function (url) {
    if (!fbOn()) return url;
    const s = fbSession();
    if (!s || !s.idToken) return url;
    return url + (url.includes("?") ? "&" : "?") + "auth=" + encodeURIComponent(s.idToken);
  };

  async function fbRefresh() {
    const s = fbSession();
    if (!s || !s.refreshToken) return false;
    try {
      const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(fbCfg().apiKey)}`, {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(s.refreshToken)
      });
      if (!r.ok) return false;
      const d = await r.json();
      if (!d.id_token) return false;
      fbSaveSession({ ...s, idToken: d.id_token, refreshToken: d.refresh_token, exp: Date.now() + Number(d.expires_in || 3600) * 1000 });
      return true;
    } catch { return false; }
  }
  function fbScheduleRefresh() {
    clearInterval(fbTokenTimer);
    fbTokenTimer = setInterval(() => {
      const s = fbSession();
      if (s && s.exp && s.exp - Date.now() < 10 * 60 * 1000) fbRefresh();
    }, 60 * 1000);
  }

  let fbAuthErrShown = 0;
  window.mfHandleCloudAuthError = async function () {
    if (fbOn() && await fbRefresh()) return;
    if (Date.now() - fbAuthErrShown > 60000) {
      fbAuthErrShown = Date.now();
      showToast(fbOn() ? "Cloud sign-in expired. Please log out and sign in again." : "The cloud database refused access. If secure sign-in was switched on, turn it on for this device in Backup & Sync.", "amber");
    }
  };

  async function fbSignIn(username, password) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(fbCfg().apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: fbEmail(username), password, returnSecureToken: true })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.idToken) {
      const code = (d && d.error && d.error.message) || (r.ok ? "NO_TOKEN" : "ERROR");
      const err = new Error(code); err.auth = r.status >= 400 && r.status < 500; throw err;
    }
    fbSaveSession({ idToken: d.idToken, refreshToken: d.refreshToken, exp: Date.now() + Number(d.expiresIn || 3600) * 1000, uid: d.localId, user: username });
    fbScheduleRefresh();
  }
  function mfFirebaseSignOut() { fbSaveSession(null); clearInterval(fbTokenTimer); }

  window.mfOnPasswordChanged = async function (oldPwd, newPwd) {
    if (!fbOn()) return;
    const s = fbSession();
    if (!s) return;
    try {
      const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:update?key=${encodeURIComponent(fbCfg().apiKey)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: s.idToken, password: newPwd, returnSecureToken: true })
      });
      const d = await r.json();
      if (r.ok && d.idToken) fbSaveSession({ ...s, idToken: d.idToken, refreshToken: d.refreshToken, exp: Date.now() + Number(d.expiresIn || 3600) * 1000 });
      else showToast("Password changed here, but the cloud sign-in didn't update. Ask the admin to reset it in Firebase.", "amber");
    } catch {
      showToast("Password changed here. Reconnect to update your cloud sign-in.", "amber");
    }
  };

  // Secure-mode login: Firebase first (so a brand-new device can download the team data),
  // then the normal checks. Falls back to the on-device check when there's no internet.
  const _login = window.handleTeamLogin;
  window.handleTeamLogin = function (event) {
    if (!fbOn()) return _login.call(this, event);
    if (event && event.preventDefault) event.preventDefault();
    const user = ($("loginUsernameInput").value || "").trim().toLowerCase();
    const pwd = $("loginPasswordInput").value || "";
    const btn = $("loginSubmitBtn");
    const err = $("loginErrorBox");
    if (btn) { btn.disabled = true; btn.textContent = "Signing in…"; }
    (async () => {
      try {
        await fbSignIn(user, pwd);
        await manualPullFromCloud(true);
        // Firebase accepted this password, so make sure the on-device copy matches it too.
        if (getAllTeamUsersMap()[user] && !verifyUserPassword(user, pwd).ok) {
          mfSetUserPasswordHash(user, pwd);
          saveLocalOnly();
        }
        _login.call(window, null);
      } catch (e) {
        if (e && e.auth) {
          err.textContent = /TOO_MANY/.test(e.message) ? "Too many attempts. Wait a few minutes and try again." : "Wrong username or password.";
          err.classList.remove("hidden");
        } else {
          // No internet: use the copy of the team list stored on this device.
          _login.call(window, null);
          if (!currentUser) { err.textContent = "Couldn't reach the cloud, and these details don't match this device's copy."; err.classList.remove("hidden"); }
          else showToast("Signed in offline. Changes will sync when you're back online.", "amber");
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "Sign in"; }
      }
    })();
    return false;
  };

  // Admin settings card injected into the Backup & Sync window
  function injectSecureCard() {
    const modal = $("backupModal");
    if (!modal || $("mfSecureCard")) return;
    const body = modal.querySelector(".p-5.space-y-4") || modal.querySelector(".p-5");
    if (!body) return;
    const c = fbCfg();
    const card = document.createElement("div");
    card.id = "mfSecureCard";
    card.className = "p-4 rounded-xl bg-inset border border-line space-y-3";
    card.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="font-bold text-white text-[13.5px]">Secure cloud sign-in</div>
          <p class="text-slate-400 text-[12px] mt-0.5">Locks the team database so only signed-in staff can read or change it. Follow SECURITY-SETUP.md first, then switch this on in each device.</p>
        </div>
        <label class="inline-flex items-center gap-2 shrink-0 cursor-pointer text-[12.5px] font-semibold text-slate-200">
          <input type="checkbox" id="mfFbEnabled" ${c.enabled ? "checked" : ""} class="w-4 h-4 accent-pink-600"> On
        </label>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div><label class="block text-slate-300 font-semibold mb-1 text-[12px]">Firebase Web API key</label>
          <input id="mfFbApiKey" value="${esc(c.apiKey)}" placeholder="AIza…" class="w-full bg-surface border border-line rounded-xl px-3 py-2 text-white font-mono outline-none" /></div>
        <div><label class="block text-slate-300 font-semibold mb-1 text-[12px]">Staff email domain</label>
          <input id="mfFbDomain" value="${esc(c.emailDomain)}" class="w-full bg-surface border border-line rounded-xl px-3 py-2 text-white font-mono outline-none" /></div>
      </div>
      <div class="flex justify-end"><button type="button" id="mfFbSave" class="mf-btn mf-btn-primary mf-btn-sm">Save secure sign-in</button></div>`;
    body.insertBefore(card, body.firstChild);
    $("mfFbSave").addEventListener("click", () => {
      if (!isAdminUser()) return showToast("Only an admin can change this.", "amber");
      const cfg = { enabled: $("mfFbEnabled").checked, apiKey: $("mfFbApiKey").value.trim(), emailDomain: ($("mfFbDomain").value.trim() || "mediafaktory.in").replace(/^@/, "") };
      if (cfg.enabled && !cfg.apiKey) return showToast("Paste the Firebase Web API key first.", "amber");
      localStorage.setItem(DB_KEYS.FB_AUTH, JSON.stringify(cfg));
      $("loginSecureNote") && $("loginSecureNote").classList.toggle("hidden", !fbOn());
      showToast(cfg.enabled ? "Secure sign-in is on for this device. Log out and back in to start using it." : "Secure sign-in is off for this device.", "emerald");
    });
  }
  const _openBackup = window.openBackupModal;
  window.openBackupModal = function () {
    const r = _openBackup.apply(this, arguments);
    injectSecureCard();
    return r;
  };

  // -----------------------------------------------------------------------
  // BOOT
  // -----------------------------------------------------------------------
  function boot() {
    syncLoginClass();
    if ($("loginSecureNote")) $("loginSecureNote").classList.toggle("hidden", !fbOn());
    if (fbOn() && fbSession()) fbScheduleRefresh();
    mfUpdateSyncPill();
    markZeroCounts();
    let last = null;
    try { last = sessionStorage.getItem("mf_ops_last_tab_v5"); } catch {}
    if (currentUser) {
      switchWorkspaceTab(last && PAGE_META[last] && (last !== "admin" || isAdminUser()) ? last : "today");
    }
    // Keep "late" labels correct if the app stays open past midnight
    setInterval(() => { if (currentUser && state.activeTab === "today") mfRenderToday(); mfUpdateTodayBadge(); }, 5 * 60 * 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 0));
  else setTimeout(boot, 0);
})();
