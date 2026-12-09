// =========================================================================
// MEDIA FAKTORY OPS v5.4 — STUDIO PLATFORM + TEAM + STUDIO SHEETS
// Audio & video production: enquiries, rate-card quotations, projects with
// per-episode / per-song pipelines, room & engineer bookings, payments,
// settings, and the owner's combined overview.
// Shares login, sync, design, search and PDF engine with the Systems store.
// =========================================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => escapeHtml(v);
  const money = (n) => { const v = Math.round(Number(n) || 0); return (v < 0 ? "-" : "") + "₹" + formatINR(Math.abs(v)); };
  const today = () => getTodayIsoLocal();
  const me = () => (currentUser && currentUser.displayName) || "Staff";
  const nid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const fmtDate = (iso) => iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";
  const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const daysFrom = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);

  // -----------------------------------------------------------------------
  // CONFIGURATION
  // -----------------------------------------------------------------------
  const TYPES = {
    audio_series: {
      label: "Audio series & audiobooks", short: "Audio series", color: "purple", unit: "Episode",
      stages: ["Script", "Recording", "Editing", "SFX & BGM", "QC", "Delivered"],
      fields: [
        ["platform", "Platform", "select", ["Pocket FM", "KUKU FM", "Pratilipi FM", "Audible", "Spotify", "Other"]],
        ["show", "Show / book title", "text"],
        ["episodes", "Episodes", "number"],
        ["minutes", "Minutes per episode", "number"],
        ["language", "Language", "select", ["Malayalam", "Tamil", "Hindi", "English", "Telugu", "Kannada", "Other"]],
        ["services", "Services needed", "text", "VO, editing, SFX/BGM, binaural, mastering"]
      ],
      unitsFrom: (d) => Number(d.episodes) || 0,
      terms: ["Delivery in batches as agreed; each batch is invoiced on delivery.", "Two rounds of corrections per episode are included; script changes after recording are charged.", "Voice artist fees are as quoted; additional artists are charged separately."]
    },
    dubbing_vo: {
      label: "Dubbing & voice-over", short: "Dubbing / VO", color: "sky", unit: "Part",
      stages: ["Script", "Recording", "Sync & Edit", "QC", "Delivered"],
      fields: [
        ["kind", "Project kind", "select", ["Ad / commercial", "Film or series dubbing", "Corporate / e-learning", "IVR / announcements", "Character / animation"]],
        ["languages", "Language(s)", "text"],
        ["runtime", "Runtime (minutes)", "number"],
        ["voices", "Voices needed", "text", "e.g. 1 male, 1 female"],
        ["scriptReady", "Script ready?", "select", ["Yes", "Partly", "No"]]
      ],
      unitsFrom: () => 1,
      terms: ["Final script must be approved before recording; re-recording due to script changes is charged.", "Usage rights for voice artists are limited to the media agreed in writing.", "Two rounds of sync corrections are included."]
    },
    music: {
      label: "Music recording & mixing", short: "Music", color: "amber", unit: "Song",
      stages: ["Recording", "Editing", "Mixing", "Mastering", "Client review", "Delivered"],
      fields: [
        ["songs", "Number of songs", "number"],
        ["genre", "Genre", "text"],
        ["artists", "Vocals / instruments", "text", "e.g. vocals, acoustic guitar"],
        ["reference", "Reference track (link)", "text"]
      ],
      unitsFrom: (d) => Number(d.songs) || 1,
      terms: ["Studio time is booked in advance; cancellations within 24 hours are charged.", "Two mix revisions per song are included; further revisions are charged hourly.", "Final masters are delivered as WAV (24-bit) and MP3 after full payment."]
    },
    podcast_video: {
      label: "Podcast & video production", short: "Podcast / Video", color: "emerald", unit: "Episode",
      stages: ["Shoot / Record", "Editing", "Colour & Sound", "Client review", "Delivered"],
      fields: [
        ["format", "Format", "select", ["Podcast (audio)", "Video podcast", "YouTube / reels", "Corporate video", "Ad film", "Event coverage"]],
        ["episodes", "Episodes / videos", "number"],
        ["duration", "Length each", "text", "e.g. 30 min"],
        ["location", "Shoot location", "select", ["Our studio", "On-site", "Both"]],
        ["deliverables", "Deliverables", "text", "e.g. full episode + 3 reels, subtitles"]
      ],
      unitsFrom: (d) => Number(d.episodes) || 1,
      terms: ["Shoot dates are confirmed after the advance is paid.", "Two rounds of edit changes per video are included.", "Raw footage is kept for 30 days after delivery."]
    }
  };
  const TYPE_KEYS = Object.keys(TYPES);
  const ENQ_STATUS = ["New", "Quoted", "Follow-Up", "Confirmed", "Lost", "Closed"];
  const OPEN_ENQ = (e) => !["Confirmed", "Lost", "Closed"].includes(e.status);
  const PROJECT_STAGES = ["Pre-production", "In production", "QC", "Client review", "Delivered", "Closed"];
  const QUOTE_STATUS = ["Draft", "Sent", "Accepted", "Rejected"];
  const SOURCES = ["WhatsApp", "Instagram", "Phone call", "Walk-in", "Referral", "Website", "Email", "Platform"];
  const UNITS = [["hour", "per hour"], ["episode", "per episode"], ["minute", "per finished minute"], ["song", "per song"], ["project", "per project"], ["day", "per day"], ["item", "per item"]];
  const PAY_MODES = ["UPI", "Bank transfer", "Cash", "Card", "Cheque"];

  const DEFAULT_SETTINGS = {
    business: {
      name: "Media Faktory Studio", tagline: "Recording · Mixing · Dubbing · Sound design",
      gstin: "", address: ["VV Building, Makolath Lane, Opp Coronation Theatre", "Calicut, Kerala - 673004"],
      phone: "9446242476", email: "mediafaktory.in@gmail.com", web: "mediafaktory.in",
      bank: { bank: "", branch: "", accName: "", accNo: "", ifsc: "", upi: "" },
      placeOfSupply: "Kerala (32)"
    },
    rooms: ["Main studio", "Vocal booth", "Edit suite"],
    engineers: ["Jishnu", "Shamil", "Sreejith"],
    artists: [],
    promoRate: 150,
    promoPayFrom: "2026-10",
    defaultArtistRate: 500,
    quotePrefix: "MFS"
  };
  function S() {
    const s = state.stSettings || {};
    return {
      ...DEFAULT_SETTINGS, ...s,
      business: { ...DEFAULT_SETTINGS.business, ...(s.business || {}), bank: { ...DEFAULT_SETTINGS.business.bank, ...((s.business || {}).bank || {}) } }
    };
  }
  const engineers = () => {
    const fromUsers = getActiveUsersList().filter(u => u.studioRole === "engineer" || u.studioRole === "manager").map(u => u.displayName);
    return [...new Set([...S().engineers, ...fromUsers])].filter(Boolean);
  };

  function saveAll(msg) {
    persistDatabaseToStorage();
    refreshAllViews();
    if (msg) showToast(msg, "emerald");
  }
  function del(coll, id, label) {
    if (!confirm(`Delete this ${label}? This can't be undone.`)) return false;
    state[coll] = (state[coll] || []).filter(x => x.id !== id);
    recordDeletedId(id);
    saveAll(`Deleted ${label}`);
    return true;
  }

  // -----------------------------------------------------------------------
  // PLATFORM (Systems / Studio) & SHELL
  // -----------------------------------------------------------------------
  const PLATFORM_KEY = "mf_ops_platform_view_v1";
  function allowed() { return currentUser ? mfUserPlatform(getAllTeamUsersMap()[currentUser.username] || currentUser) : "systems"; }
  function view() {
    const a = allowed();
    if (a !== "both") return a;
    try { return localStorage.getItem(PLATFORM_KEY) || "systems"; } catch { return "systems"; }
  }
  window.mfCurrentPlatform = view;
  window.mfAllowedPlatform = allowed;
  window.mfSetPlatform = function (p, go = true) {
    if (allowed() !== "both" && p !== allowed()) return;
    try { localStorage.setItem(PLATFORM_KEY, p); } catch {}
    applyPlatform();
    if (go) switchWorkspaceTab(p === "studio" ? stHome() : "today");
  };
  function applyPlatform() {
    const v = view();
    document.body.dataset.platform = v;
    document.body.dataset.platformAccess = allowed();
    document.querySelectorAll("[data-plat-btn]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.platBtn === v)));
    const sub = document.querySelector(".mf-brand-sub");
    if (sub) sub.textContent = v === "studio" ? "Studio" : "Systems";
    if (typeof applyRoleNav === "function" && document.getElementById("mfNavStudio")) applyRoleNav();
  }

  function navBtn(tab, label, icon, countId) {
    return `<button type="button" id="tabBtn_${tab}" onclick="switchWorkspaceTab('${tab}')" class="workspace-tab-btn mf-nav-btn">
      <svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24">${icon}</svg><span>${label}</span>${countId ? `<span id="${countId}" class="mf-count">0</span>` : ""}</button>`;
  }
  const IC = {
    sun: '<circle cx="12" cy="12" r="4"/><path stroke-linecap="round" d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4"/>',
    chat: '<path stroke-linecap="round" stroke-linejoin="round" d="M8 10h8M8 14h5M21 12c0 4.4-4 8-9 8a9.9 9.9 0 01-4.3-.95L3 20l1.4-3.7A7.6 7.6 0 013 12c0-4.4 4-8 9-8s9 3.6 9 8z"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path stroke-linecap="round" d="M9 7h6M9 11h6M9 15h4"/>',
    wave: '<path stroke-linecap="round" d="M3 12h2m3-5v10m4-13v16m4-11v6m4-3h1"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path stroke-linecap="round" d="M3 10h18M8 3v4m8-4v4"/>',
    rupee: '<path stroke-linecap="round" stroke-linejoin="round" d="M7 5h10M7 9h10M13 21L7 13h2a4 4 0 000-8"/>',
    gear: '<path stroke-linecap="round" stroke-linejoin="round" d="M10.3 4.3c.4-1.8 2.9-1.8 3.4 0a1.7 1.7 0 002.6 1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 001 2.6c1.8.4 1.8 2.9 0 3.4a1.7 1.7 0 00-1 2.6c.9 1.5-.8 3.3-2.4 2.4a1.7 1.7 0 00-2.6 1c-.4 1.8-2.9 1.8-3.4 0a1.7 1.7 0 00-2.6-1c-1.5.9-3.3-.8-2.4-2.4a1.7 1.7 0 00-1-2.6c-1.8-.4-1.8-2.9 0-3.4a1.7 1.7 0 001-2.6c-.9-1.5.8-3.3 2.4-2.4 1 .6 2.3.1 2.6-1z"/><circle cx="12" cy="12" r="3"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
  };

  function injectShell() {
    if ($("mfNavStudio")) return;
    const sysNav = document.querySelector("#mfSidebar .mf-nav");
    if (!sysNav) return;
    sysNav.id = "mfNavSystems";
    // platform switch
    const sw = document.createElement("div");
    sw.id = "mfPlatformSwitch";
    sw.className = "mf-plat-switch";
    sw.innerHTML = `<button type="button" data-plat-btn="systems" onclick="mfSetPlatform('systems')">Systems</button><button type="button" data-plat-btn="studio" onclick="mfSetPlatform('studio')">Studio</button>`;
    sysNav.parentNode.insertBefore(sw, sysNav);
    // overview (admin) in systems nav, top
    const ov = document.createElement("div");
    ov.innerHTML = navBtn("overview", "Owner overview", IC.grid, "");
    const ovBtn = ov.firstElementChild; ovBtn.classList.add("admin-only-control", "hidden"); ovBtn.id = "tabBtn_overview";
    sysNav.insertBefore(ovBtn, sysNav.firstChild);
    // studio nav
    const st = document.createElement("nav");
    st.id = "mfNavStudio";
    st.className = "mf-nav";
    st.innerHTML = `
      <button type="button" id="tabBtn_overview_st" onclick="switchWorkspaceTab('overview')" class="workspace-tab-btn mf-nav-btn admin-only-control hidden"><svg fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24">${IC.grid}</svg><span>Owner overview</span></button>
      ${navBtn("st_today", "Today", IC.sun, "navStTodayCount")}
      ${navBtn("st_mywork", "My work", IC.sun, "")}
      <div class="mf-nav-group">Work</div>
      ${navBtn("st_enquiries", "Enquiries", IC.chat, "navStEnqCount")}
      ${navBtn("st_report", "Daily report", IC.doc, "navStRepCount")}
      ${navBtn("st_worklog", "Recording log", IC.wave, "")}
      ${navBtn("st_projects", "Projects", IC.wave, "navStProjCount")}
      ${navBtn("st_bookings", "Bookings", IC.cal, "navStBookCount")}
      <div class="mf-nav-group">Money</div>
      ${navBtn("st_sessions", "Studio jobs", IC.rupee, "navStSessCount")}
      ${navBtn("st_quotes", "Quotations", IC.doc, "navStQuoteCount")}
      ${navBtn("st_payments", "Payments", IC.rupee, "navStDueCount")}
      ${navBtn("st_pratilipi", "Pratilipi month-end", IC.doc, "")}
      ${navBtn("st_artistpay", "Artist pay", IC.rupee, "")}
      <div class="mf-nav-group">Setup</div>
      ${navBtn("st_settings", "Services & settings", IC.gear, "")}`;
    sysNav.parentNode.insertBefore(st, sysNav.nextSibling);
    $("navStTodayCount").classList.add("mf-count-hot");

    // sections
    const anchor = $("workspace_today");
    ["st_today", "st_enquiries", "st_report", "st_quotes", "st_projects", "st_bookings", "st_sessions", "st_payments", "st_settings", "st_worklog", "st_artistpay", "st_pratilipi", "st_mywork", "overview"].forEach(t => {
      const sec = document.createElement("section");
      sec.id = `workspace_${t}`;
      sec.className = "workspace-panel hidden flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 flex-col gap-5";
      anchor.parentNode.insertBefore(sec, anchor);
    });

    // phone nav for studio
    const mob = document.createElement("nav");
    mob.id = "mobileBottomNavStudio";
    mob.className = "mf-bottom-nav lg:hidden";
    const mb = (tab, label, icon, badge, primary) => `<button type="button" id="mobTabBtn_${tab}" onclick="${tab === "st_more" ? "mfToggleStudioSheet()" : `switchWorkspaceTab('${tab}')`}" class="mob-nav-btn ${primary ? "mob-nav-primary" : ""}"><svg fill="none" stroke="currentColor" stroke-width="${primary ? 2 : 1.9}" viewBox="0 0 24 24">${icon}</svg><span>${label}</span>${badge ? `<span id="${badge}" class="mf-mob-badge">0</span>` : ""}</button>`;
    mob.innerHTML = mb("st_today", "Today", IC.sun, "mobStTodayCount") + mb("st_enquiries", "Enquiries", IC.chat, "mobStEnqCount") +
      mb("st_mywork", "My work", IC.sun, "") + mb("st_report", "Report", IC.doc, "") +
      mb("st_quotes", "Quote", '<path stroke-linecap="round" d="M12 5v14M5 12h14"/>', "", true) + mb("st_projects", "Projects", IC.wave, "") + mb("st_worklog", "Recordings", IC.wave, "") + mb("st_artistpay", "Artist pay", IC.rupee, "") +
      mb("st_more", "More", '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', "");
    document.body.appendChild(mob);
    const sheet = document.createElement("div");
    sheet.id = "mobileMoreSheetStudio";
    sheet.className = "lg:hidden fixed inset-0 z-50 hidden items-end bg-black/60 backdrop-blur-sm";
    sheet.addEventListener("click", (e) => { if (e.target === sheet) mfToggleStudioSheet(false); });
    const si = (tab, label, icon, color) => `<button type="button" data-tab="${tab}" onclick="mfToggleStudioSheet(false); switchWorkspaceTab('${tab}')" class="mf-sheet-item"><span class="mf-sheet-ico bg-${color}-500/15 text-${color}-300"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${icon}</svg></span><span>${label}</span></button>`;
    sheet.innerHTML = `<div class="mf-sheet"><div class="mf-sheet-handle"></div><div class="mf-sheet-grid">
      ${si("st_report", "Daily report", IC.doc, "cyan")}${si("st_bookings", "Bookings", IC.cal, "sky")}${si("st_sessions", "Studio jobs", IC.rupee, "sky")}${si("st_payments", "Payments", IC.rupee, "emerald")}
      ${si("st_worklog", "Recording log", IC.wave, "purple")}${si("st_projects", "Projects", IC.wave, "purple")}${si("st_quotes", "Quotations", IC.doc, "brand")}${si("st_pratilipi", "Pratilipi month-end", IC.doc, "pink")}${si("st_artistpay", "Artist pay", IC.rupee, "amber")}
      ${si("st_enquiries", "Enquiries", IC.chat, "brand")}${si("st_settings", "Services & settings", IC.gear, "slate")}
      <button type="button" onclick="mfToggleStudioSheet(false); mfOpenPalette()" class="mf-sheet-item"><span class="mf-sheet-ico bg-slate-500/15 text-slate-300"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path stroke-linecap="round" d="M20 20l-3.5-3.5"/></svg></span><span>Search</span></button>
      <button type="button" data-plat-only="both" onclick="mfToggleStudioSheet(false); mfSetPlatform('systems')" class="mf-sheet-item col-span-2"><span class="mf-sheet-ico bg-brand-500/15 text-brand-300"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M7 16l-4-4 4-4m10 0l4 4-4 4"/></svg></span><span>Switch to Systems store</span></button>
      <button type="button" onclick="mfToggleStudioSheet(false); switchWorkspaceTab('overview')" class="admin-only-control hidden mf-sheet-item col-span-2"><span class="mf-sheet-ico bg-amber-500/15 text-amber-300"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${IC.grid}</svg></span><span>Owner overview</span></button>
    </div></div>`;
    document.body.appendChild(sheet);
    // systems "More" sheet: add switch to studio + overview
    const sysGrid = document.querySelector("#mobileMoreSheet .mf-sheet-grid");
    if (sysGrid) {
      sysGrid.insertAdjacentHTML("beforeend", `<button type="button" data-plat-only="both" onclick="closeMobileMoreSheet(); mfSetPlatform('studio')" class="mf-sheet-item col-span-2"><span class="mf-sheet-ico bg-brand-500/15 text-brand-300"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M7 16l-4-4 4-4m10 0l4 4-4 4"/></svg></span><span>Switch to Studio</span></button>
        <button type="button" onclick="closeMobileMoreSheet(); switchWorkspaceTab('overview')" class="admin-only-control hidden mf-sheet-item col-span-2"><span class="mf-sheet-ico bg-amber-500/15 text-amber-300"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${IC.grid}</svg></span><span>Owner overview</span></button>`);
    }

    Object.assign(MF_PAGE_META, {
      st_today: ["Studio · Today", "Follow-ups, sessions and deadlines at a glance"],
      st_enquiries: ["Enquiry register", "Every call and enquiry: songs, voice-overs, dubbing, audiobooks"],
      st_quotes: ["Studio quotations", "Rate-card quotes with one-click A4 PDF"],
      st_projects: ["Projects", "Every project and episode, from script to delivery"],
      st_bookings: ["Bookings", "Rooms and engineers, by day and week"],
      st_payments: ["Payments", "Advances, balances and what's outstanding"],
      st_settings: ["Services & settings", "Services with descriptions and rates, rooms, team and studio business details"],
      st_worklog: ["Recording log", "Engineers' recording entries (used for pay), artists' own entries to cross-check"],
      st_report: ["Daily report", "What each engineer and the enquiry desk did, day by day"],
      st_artistpay: ["Artist pay", "Voice artist earnings, the monthly audiobook report, payouts and balances"],
      st_sessions: ["Studio jobs", "Paid studio work (not Pratilipi): client, work, charges, payment and who holds the cash"],
      st_pratilipi: ["Pratilipi month-end", "Monthly audiobook figures for the bill and artist payments"],
      st_mywork: ["My work", "Your studio days, credited episodes and payments"],
      overview: ["Owner overview", "Systems store and Studio side by side"]
    });
  }
  window.mfToggleStudioSheet = function (force) {
    const s = $("mobileMoreSheetStudio");
    if (!s) return;
    const show = force === undefined ? s.classList.contains("hidden") : force;
    s.classList.toggle("hidden", !show);
    s.classList.toggle("flex", show);
  };

  // -----------------------------------------------------------------------
  // GENERIC FORM MODAL
  // -----------------------------------------------------------------------
  function field(f, val) {
    const [key, label, type, opts, ph] = f;
    const v = val ?? "";
    const base = 'class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white outline-none"';
    let input;
    if (type === "select") input = `<select data-k="${key}" ${base}>${(opts || []).map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(v) ? "selected" : ""}>${esc(ol)}</option>`; }).join("")}</select>`;
    else if (type === "textarea") input = `<textarea data-k="${key}" rows="3" ${base} placeholder="${esc(ph || opts || "")}">${esc(v)}</textarea>`;
    else input = `<input data-k="${key}" type="${type}" value="${esc(v)}" placeholder="${esc(typeof opts === "string" ? opts : (ph || ""))}" ${base} ${type === "number" ? 'min="0"' : ""}>`;
    return `<div class="${f.wide ? "sm:col-span-2" : ""}"><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">${esc(label)}</label>${input}</div>`;
  }
  function readFields(root) {
    const out = {};
    root.querySelectorAll("[data-k]").forEach(el => { out[el.dataset.k] = el.type === "number" ? (el.value === "" ? "" : Number(el.value)) : el.value.trim(); });
    return out;
  }
  function modal(title, body, onSave, opts = {}) {
    let el = $("mfStModal");
    if (!el) {
      el = document.createElement("div");
      el.id = "mfStModal";
      el.className = "fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-4";
      el.addEventListener("click", (e) => { if (e.target === el) closeModal("mfStModal"); });
      document.body.appendChild(el);
    }
    el.innerHTML = `<div class="bg-surface border border-line rounded-2xl ${opts.wide ? "max-w-5xl" : "max-w-2xl"} w-full flex flex-col">
      <div class="px-5 py-4 border-b border-line flex items-center justify-between gap-3"><h3 class="text-base font-bold text-white">${title}</h3>
        <button type="button" onclick="closeModal('mfStModal')" class="mf-icon-btn" aria-label="Close">✕</button></div>
      <div id="mfStModalBody" class="p-5 overflow-y-auto">${body}</div>
      <div class="px-5 py-3.5 border-t border-line flex flex-wrap items-center justify-between gap-2">
        <div>${opts.left || ""}</div>
        <div class="flex gap-2"><button type="button" onclick="closeModal('mfStModal')" class="mf-btn mf-btn-ghost">Cancel</button>
        ${opts.extra || ""}<button type="button" id="mfStModalSave" class="mf-btn mf-btn-primary">${opts.saveLabel || "Save"}</button></div>
      </div></div>`;
    $("mfStModalSave").onclick = () => { if (onSave($("mfStModalBody")) !== false) closeModal("mfStModal"); };
    openModal("mfStModal");
    if (opts.after) opts.after($("mfStModalBody"));
  }
  const tag = (txt, color) => `<span class="mf-tag mf-tag-${color}">${esc(txt)}</span>`;
  const typeTag = (t) => TYPES[t] ? `<span class="mf-tag" style="background:rgb(var(--${TYPES[t].color}-500)/.15);color:rgb(var(--${TYPES[t].color}-300))">${esc(TYPES[t].short)}</span>` : "";
  const ICON_WA = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm4.5 12.1c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.13-.16.24-.63.8-.77.96-.14.16-.29.18-.53.06a6.7 6.7 0 01-1.98-1.22 7.4 7.4 0 01-1.37-1.7c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 00-.65.3 2.7 2.7 0 00-.85 2.03 4.8 4.8 0 001 2.5 10.9 10.9 0 004.18 3.7c.58.25 1.04.4 1.4.52.58.18 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.15-1.17-.06-.1-.22-.16-.47-.28z"/></svg>';
  const ICON_CALL = '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.3a1 1 0 01.95.68l1.5 4.5a1 1 0 01-.5 1.2l-2.26 1.13a11 11 0 005.52 5.52l1.13-2.26a1 1 0 011.2-.5l4.5 1.5a1 1 0 01.68.95V19a2 2 0 01-2 2h-1C9.7 21 3 14.3 3 6V5z"/></svg>';
  const ICON_OK = '<svg fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>';
  const ICON_SNZ = '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path stroke-linecap="round" d="M12 9v4l2.5 2.5"/></svg>';
  const pageHead = (title, sub, actions) => `<div class="flex flex-wrap items-end justify-between gap-3"><div><h2 class="text-xl font-extrabold text-white tracking-tight">${title}</h2>${sub ? `<p class="text-[13px] text-slate-400 mt-0.5">${sub}</p>` : ""}</div><div class="flex flex-wrap gap-2">${actions || ""}</div></div>`;
  const chips = (name, items, active) => `<div class="flex flex-wrap gap-1.5">${items.map(([v, l, n]) => `<button type="button" onclick="mfStFilter('${name}','${v}')" class="mf-chip" aria-pressed="${v === active}">${esc(l)}${n !== undefined ? ` <span class="opacity-60">${n}</span>` : ""}</button>`).join("")}</div>`;
  const F = { enqType: "all", enqStatus: "open", enqQ: "", quoteStatus: "all", projView: "board", projType: "all", payFilter: "due", bookWeek: null, bookRoom: "all" };
  window.mfStFilter = function (k, v) { F[k] = v; renderCurrent(); };

  // -----------------------------------------------------------------------
  // ENQUIRIES
  // -----------------------------------------------------------------------
  // v5.6: what the caller wants, as in the enquiry register
  // v5.7: eight clear services. For an original song, what the client already has is ticked;
  // anything else goes into the notes.
  const REQUIREMENTS = [["Original song", "music"], ["AI song", "music"], ["Cover / karaoke", "music"], ["Recording / mixing", "music"],
    ["Voice-over / dubbing", "dubbing_vo"], ["Audiobook / series", "audio_series"], ["Podcast / video", "podcast_video"], ["Other", ""]];
  const SONG_HAS = [["lyrics", "Lyrics"], ["tune", "Tune"], ["track", "Karaoke / track"], ["reference", "Reference song"]];
  const OLD_REQ = {
    "Original song – lyrics & tune ready": ["Original song", ["lyrics", "tune"]], "Original song – lyrics only": ["Original song", ["lyrics"]],
    "Original song – tune only": ["Original song", ["tune"]], "Original song – full production": ["Original song", []], "Song – other": ["Original song", []],
    "Song recording": ["Recording / mixing", [], "Song recording"], "Karaoke / mixing": ["Cover / karaoke", []], "Cover song": ["Cover / karaoke", []],
    "Announcement / voice-over": ["Voice-over / dubbing", []], "Dubbing": ["Voice-over / dubbing", []], "Audiobook / audio series": ["Audiobook / series", []],
    "Podcast": ["Podcast / video", []], "Video production / editing": ["Podcast / video", [], "Video production / editing"], "Upload to Spotify / YouTube": ["Other", [], "Upload to Spotify / YouTube"]
  };
  // Moves an enquiry from the long v5.6 list to the eight services (returns true if changed)
  function migrateReq(e) {
    const m = OLD_REQ[e.requirement];
    if (!m) return false;
    e.requirement = m[0];
    if (m[1].length) e.songHas = [...new Set([...(e.songHas || []), ...m[1]])];
    if (m[2] && !String(e.notes || "").includes(m[2])) e.notes = m[2] + (e.notes ? " · " + e.notes : "");
    if (e.details && e.details.service) delete e.details.service;
    return true;
  }
  window.mfStMigrateRequirements = function () {
    let n = 0;
    (state.stEnquiries || []).forEach(e => { if (migrateReq(e)) { e.updatedAt = Date.now(); n++; } });
    return n;
  };
  const songHasText = (e) => (e.songHas || []).map(k => (SONG_HAS.find(x => x[0] === k) || [k, k])[1]).join(", ");
  function enquiryForm(e) {
    e = e || { dateIso: today(), workType: "music", status: "New", source: SOURCES.includes("Phone call") ? "Phone call" : SOURCES[0], nextFollowUp: addDays(today(), 1), owner: me(), details: {} };
    const t = TYPES[e.workType] || TYPES.audio_series;
    const base = [
      ["client", "Client / contact name", "text"], ["phone", "Phone / WhatsApp", "tel"],
      ["city", "Location", "text", "e.g. Calicut"], ["requirement", "Requirement", "select", [["", "— not known yet —"], ...REQUIREMENTS.map(r => [r[0], r[0]]), ...(e.requirement && !REQUIREMENTS.some(r => r[0] === e.requirement) ? [[e.requirement, e.requirement]] : [])]],
      ["dateIso", "Enquiry date", "date"], ["company", "Company / channel (optional)", "text"],
      ["workType", "Type of work", "select", TYPE_KEYS.map(k => [k, TYPES[k].label])], ["source", "Lead source", "select", SOURCES],
      ["budget", "Budget", "text", "e.g. 50k, ₹400/episode"], ["status", "Status", "select", ENQ_STATUS],
      ["email", "Email (optional)", "email"], ["nextFollowUp", "Next follow-up", "date"], ["owner", "Owner", "select", [...new Set([me(), ...getActiveUsersList().filter(u => mfUserPlatform(u) !== "systems").map(u => u.displayName)])]]
    ];
    const has = e.songHas || [];
    return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${base.map(f => field(f, e[f[0]])).join("")}</div>
      <div id="mfStSongHas" class="${e.requirement === "Original song" ? "" : "hidden"} mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3">
        <div class="text-[12.5px] font-bold text-amber-200 mb-2">What does the client already have?</div>
        <div class="flex flex-wrap gap-2">${SONG_HAS.map(([k, l]) => `<label class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-inset border border-line cursor-pointer text-[13px] text-slate-200"><input type="checkbox" data-has="${k}" ${has.includes(k) ? "checked" : ""} class="w-4 h-4 accent-pink-600">${esc(l)}</label>`).join("")}</div>
        <div class="text-[11.5px] text-slate-500 mt-2">Anything else (mood, language, deadline, budget details) goes in Notes.</div></div>
      <div class="mt-4 rounded-2xl border border-line p-4"><div id="mfStTypeTitle" class="text-[13px] font-bold text-white mb-3">${esc(t.label)} details</div>
      <div id="mfStTypeFields" class="grid grid-cols-1 sm:grid-cols-2 gap-3">${t.fields.map(f => field(["d_" + f[0], f[1], f[2], f[3]], (e.details || {})[f[0]])).join("")}</div></div>
      <div class="mt-4">${field(["notes", "Notes", "textarea", "What they need, references, deadlines…"], e.notes)}</div>`;
  }
  function wireTypeSwitch(root, e) {
    const sel = root.querySelector('[data-k="workType"]');
    const req = root.querySelector('[data-k="requirement"]');
    if (req) req.addEventListener("change", () => {
      const r = REQUIREMENTS.find(x => x[0] === req.value); if (r && r[1] && sel.value !== r[1]) { sel.value = r[1]; sel.dispatchEvent(new Event("change")); }
      const box = root.querySelector("#mfStSongHas"); if (box) box.classList.toggle("hidden", req.value !== "Original song");
    });
    sel.addEventListener("change", () => {
      const t = TYPES[sel.value];
      root.querySelector("#mfStTypeTitle").textContent = t.label + " details";
      root.querySelector("#mfStTypeFields").innerHTML = t.fields.map(f => field(["d_" + f[0], f[1], f[2], f[3]], "")).join("");
    });
  }
  function splitDetails(v) {
    const details = {}; const out = {};
    Object.entries(v).forEach(([k, val]) => { if (k.startsWith("d_")) details[k.slice(2)] = val; else out[k] = val; });
    out.details = details;
    return out;
  }
  window.mfStNewEnquiry = function (id) {
    const e = id ? state.stEnquiries.find(x => x.id === id) : null;
    modal(e ? "Edit enquiry" : "New studio enquiry", enquiryForm(e), (root) => {
      const v = splitDetails(readFields(root));
      if (!v.client && !v.phone) { showToast("Enter at least a name or phone number.", "amber"); return false; }
      v.songHas = v.requirement === "Original song" ? [...root.querySelectorAll("[data-has]:checked")].map(b => b.dataset.has) : [];
      const now = Date.now();
      if (e) Object.assign(e, v, { updatedAt: now });
      else state.stEnquiries.unshift({ id: nid("ste"), dateIso: today(), createdBy: me(), ...v, updatedAt: now });
      saveAll(e ? "Enquiry updated" : "Enquiry saved");
    }, { after: (root) => wireTypeSwitch(root, e), left: e ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="closeModal('mfStModal'); mfStQuoteFromEnquiry('${e.id}')">Create quote →</button>` : "" });
  };
  window.mfStEnqStatus = function (id, status) {
    const e = state.stEnquiries.find(x => x.id === id); if (!e) return;
    e.status = status; e.updatedAt = Date.now(); saveAll(`Marked ${status}`);
  };
  window.mfStSnooze = function (id, days) {
    const e = state.stEnquiries.find(x => x.id === id); if (!e) return;
    e.nextFollowUp = addDays(today(), days); e.updatedAt = Date.now(); saveAll(`Follow-up moved to ${fmtDate(e.nextFollowUp)}`);
  };
  window.mfStFollowed = function (id) {
    const e = state.stEnquiries.find(x => x.id === id); if (!e) return;
    e.notes = (e.notes ? e.notes + "\n" : "") + `[${fmtDate(today())} ${me()}] Followed up`;
    if (e.status === "New") e.status = "Follow-Up";
    e.nextFollowUp = addDays(today(), 3); e.updatedAt = Date.now(); saveAll("Logged. Next follow-up in 3 days.");
  };
  window.mfStDelEnquiry = (id) => del("stEnquiries", id, "enquiry");

  function detailSummary(e) {
    const t = TYPES[e.workType]; if (!t) return "";
    const d = e.details || {};
    const bits = t.fields.map(f => d[f[0]] ? (f[2] === "number" ? `${d[f[0]]} ${f[1].toLowerCase()}` : d[f[0]]) : "").filter(Boolean).slice(0, 4);
    return bits.join(" · ");
  }
  function waMsgEnquiry(e) {
    return `Hi ${String(e.client || "").split(" ")[0]}, this is ${me()} from Media Faktory Studio. Following up on your ${TYPES[e.workType]?.short || "studio"} enquiry. When would be a good time to talk?`;
  }
  function enquiryRow(e, compact) {
    const t = today();
    const due = e.nextFollowUp && OPEN_ENQ(e) && e.nextFollowUp <= t ? (e.nextFollowUp < t ? tag(`${daysFrom(e.nextFollowUp, t)}d late`, "red") : tag("Today", "amber")) : "";
    const st = e.status === "Confirmed" ? "green" : e.status === "Lost" || e.status === "Closed" ? "slate" : e.status === "Quoted" ? "sky" : "amber";
    return `<div class="mf-row">
      <div class="mf-row-main" onclick="mfStNewEnquiry('${e.id}')">
        <div class="flex items-center gap-2 min-w-0 flex-wrap"><span class="mf-row-title">${esc(e.client || e.phone || "Client")}</span>${e.company ? `<span class="text-[12px] text-slate-400">${esc(e.company)}</span>` : ""}${typeTag(e.workType)}${due}${compact ? "" : tag(e.status, st)}</div>
        <div class="mf-row-sub">${e.requirement ? `<span class="text-white">${esc(e.requirement)}</span>${(e.songHas || []).length ? ` <span class="text-amber-200/80">(has ${esc(songHasText(e))})</span>` : ""} · ` : ""}${e.lastCall ? `<span class="text-cyan-300">${esc(e.lastCall)}</span> · ` : ""}${esc((e.requirement ? "" : detailSummary(e)) || e.notes || "")}${e.dateIso ? " · " + esc(fmtDate(e.dateIso)) : ""}${e.city ? " · " + esc(e.city) : ""}${e.budget ? " · " + esc(e.budget) : ""}${e.owner ? " · " + esc(e.owner) : ""}</div>
      </div>
      <div class="mf-acts">
        <button type="button" class="mf-act" title="Call" onclick="mfCall(${jsArg(e.phone)})">${ICON_CALL}</button>
        <button type="button" class="mf-act mf-act-wa" title="WhatsApp" onclick="mfOpenWhatsApp(${jsArg(e.phone)}, ${jsArg(waMsgEnquiry(e))})">${ICON_WA}</button>
        ${OPEN_ENQ(e) ? `<button type="button" class="mf-act" title="Snooze to tomorrow" onclick="mfStSnooze('${e.id}',1)">${ICON_SNZ}</button>
        <button type="button" class="mf-act" title="Log a call" onclick="mfStCall('${e.id}')">${ICON_OK}</button>` : ""}
        ${compact ? "" : `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm hidden sm:inline-flex" onclick="mfStQuoteFromEnquiry('${e.id}')">Quote</button>`}
      </div></div>`;
  }

  function renderEnquiries() {
    const q = F.enqQ.toLowerCase();
    const all = state.stEnquiries || [];
    const byType = (e) => F.enqType === "all" || e.workType === F.enqType;
    const bySt = (e) => F.enqStatus === "all" ? true : F.enqStatus === "open" ? OPEN_ENQ(e) : e.status === F.enqStatus;
    const list = all.filter(e => byType(e) && bySt(e) && (!q || `${e.client} ${e.company} ${e.phone} ${e.city} ${e.requirement} ${e.notes} ${JSON.stringify(e.details || {})}`.toLowerCase().includes(q)))
      .sort((a, b) => (OPEN_ENQ(b) - OPEN_ENQ(a)) || String(a.nextFollowUp || "9").localeCompare(String(b.nextFollowUp || "9")) || b.updatedAt - a.updatedAt);
    $("workspace_st_enquiries").innerHTML = `
      ${pageHead("Enquiry register", `${all.filter(OPEN_ENQ).length} open · ${all.filter(e => e.status === "Confirmed").length} confirmed`, `<button type="button" class="mf-btn mf-btn-primary" onclick="mfStNewEnquiry()">+ New enquiry</button>`)}
      <div class="mf-card p-3 sm:p-4 space-y-3">
        <input id="mfStEnqSearch" value="${esc(F.enqQ)}" placeholder="Search name, phone, show, notes…" class="w-full bg-inset border border-line rounded-xl px-3.5 py-2.5 text-white outline-none">
        ${chips("enqType", [["all", "All work"], ...TYPE_KEYS.map(k => [k, TYPES[k].short, all.filter(e => e.workType === k && OPEN_ENQ(e)).length])], F.enqType)}
        ${chips("enqStatus", [["open", "Open"], ...ENQ_STATUS.map(s => [s, s]), ["all", "Everything"]], F.enqStatus)}
      </div>
      <div class="mf-card">${list.length ? list.map(e => enquiryRow(e)).join("") : `<div class="mf-empty"><b>No enquiries here</b>Use “New enquiry” to log a call, WhatsApp or walk-in.</div>`}</div>`;
    const s = $("mfStEnqSearch");
    s.oninput = debounce(() => { F.enqQ = s.value; renderEnquiries(); const n = $("mfStEnqSearch"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200);
  }

  // -----------------------------------------------------------------------
  // QUOTATIONS (rate card)
  // -----------------------------------------------------------------------
  function nextQuoteNo() {
    const y = today().slice(0, 4), pre = `${S().quotePrefix || "MFS"}-${y}-`;
    let max = 0;
    (state.stQuotes || []).forEach(q => { const m = String(q.refCode || "").match(/-(\d{4})-(\d+)/); if (m && m[1] === y) max = Math.max(max, Number(m[2])); });
    return pre + String(max + 1).padStart(4, "0");
  }
  function quoteTotals(q) {
    const sub = (q.lines || []).reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);
    const afterDisc = Math.max(0, sub - (Number(q.discount) || 0));
    const grand = q.gstIncluded === false ? Math.round(afterDisc * 1.18) : Math.round(afterDisc);
    return { sub, afterDisc, grand };
  }
  let qEdit = null;
  function lineRow(l, i) {
    return `<div class="grid grid-cols-12 gap-2 items-center py-2 border-t border-line first:border-t-0">
      <input value="${esc(l.name)}" oninput="mfStQ(${i},'name',this.value)" placeholder="Service" class="col-span-12 sm:col-span-5 bg-inset border border-line rounded-lg px-2.5 py-1.5 text-[13px] text-white">
      <select onchange="mfStQ(${i},'unit',this.value)" class="col-span-4 sm:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12.5px] text-slate-200">${UNITS.map(u => `<option value="${u[0]}" ${u[0] === l.unit ? "selected" : ""}>${u[1]}</option>`).join("")}</select>
      <input type="number" min="0" step="0.5" value="${l.qty}" oninput="mfStQ(${i},'qty',this.value)" class="col-span-2 sm:col-span-1 bg-inset border border-line rounded-lg px-2 py-1.5 text-[13px] text-white text-center font-mono">
      <input type="number" min="0" value="${l.rate}" oninput="mfStQ(${i},'rate',this.value)" class="col-span-3 sm:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[13px] text-white text-right font-mono">
      <div class="col-span-2 sm:col-span-1 text-right text-[13px] font-mono font-semibold text-white" data-amt="${i}">${money((Number(l.qty) || 0) * (Number(l.rate) || 0))}</div>
      <button type="button" onclick="mfStQDel(${i})" class="col-span-1 justify-self-end mf-act" title="Remove">✕</button>
      <input value="${esc(l.desc || "")}" oninput="mfStQ(${i},'desc',this.value)" placeholder="Description for the client (optional)" class="col-span-12 bg-transparent border border-dashed border-line rounded-lg px-2.5 py-1 text-[12px] text-slate-300"></div>`;
  }
  function renderQLines() {
    $("mfStQLines").innerHTML = qEdit.lines.map(lineRow).join("") || `<div class="py-4 text-center text-[13px] text-slate-400">Add services from the rate card or type your own.</div>`;
    updQ();
  }
  function updQ() {
    qEdit.lines.forEach((l, i) => { const el = document.querySelector(`[data-amt="${i}"]`); if (el) el.textContent = money((Number(l.qty) || 0) * (Number(l.rate) || 0)); });
    const t = quoteTotals(qEdit);
    $("mfStQTotals").innerHTML = `<div class="flex justify-between"><span class="text-slate-400">Subtotal</span><span class="font-mono">${money(t.sub)}</span></div>
      ${qEdit.discount ? `<div class="flex justify-between"><span class="text-slate-400">Discount</span><span class="font-mono text-emerald-300">-${money(qEdit.discount)}</span></div>` : ""}
      ${qEdit.gstIncluded === false ? `<div class="flex justify-between"><span class="text-slate-400">GST 18%</span><span class="font-mono">${money(t.grand - t.afterDisc)}</span></div>` : ""}
      <div class="flex justify-between text-base font-bold text-white pt-1 border-t border-line mt-1"><span>Total</span><span class="font-mono">${money(t.grand)}</span></div>`;
  }
  window.mfStQ = function (i, k, v) { const l = qEdit.lines[i]; if (!l) return; l[k] = k === "qty" || k === "rate" ? Number(v) || 0 : v; updQ(); };
  window.mfStQDel = function (i) { qEdit.lines.splice(i, 1); renderQLines(); };
  window.mfStQAddRate = function (rid) {
    if (!rid) return;
    if (rid === "custom") qEdit.lines.push({ id: nid("ln"), name: "", unit: "hour", qty: 1, rate: 0 });
    else { const r = (state.stRates || []).find(x => x.id === rid); if (r) qEdit.lines.push({ id: nid("ln"), name: r.name, desc: r.desc || "", unit: r.unit, qty: 1, rate: Number(r.rate) || 0 }); }
    renderQLines();
    const sel = $("mfStQRatePick"); if (sel) sel.value = "";
  };

  function quoteEditor(q) {
    qEdit = JSON.parse(JSON.stringify(q));
    const rates = (state.stRates || []).filter(r => !qEdit.workType || r.workType === qEdit.workType || r.workType === "any");
    const others = (state.stRates || []).filter(r => !rates.includes(r));
    const opt = (r) => `<option value="${r.id}">${esc(r.name)} · ${money(r.rate)} ${esc((UNITS.find(u => u[0] === r.unit) || ["", ""])[1])}</option>`;
    return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${field(["client", "Client", "text"], qEdit.client)}${field(["phone", "Phone", "tel"], qEdit.phone)}
        ${field(["company", "Company / channel", "text"], qEdit.company)}${field(["workType", "Type of work", "select", TYPE_KEYS.map(k => [k, TYPES[k].label])], qEdit.workType)}
        ${field(["title", "Project title", "text", "e.g. 'Ente Kadha' S1 — 40 episodes"], qEdit.title)}${field(["validity", "Valid for", "select", ["7 Days", "15 Days", "30 Days"]], qEdit.validity)}
      </div>
      <div class="mt-4 rounded-2xl border border-line px-3 sm:px-4 py-2">
        <div class="hidden sm:grid grid-cols-12 gap-2 pt-1 pb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-slate-400"><div class="col-span-5">Service</div><div class="col-span-2">Unit</div><div class="col-span-1 text-center">Qty</div><div class="col-span-2 text-right">Rate (₹)</div><div class="col-span-1 text-right">Amount</div></div>
        <div id="mfStQLines"></div>
        <div class="flex flex-wrap items-center gap-2 py-2.5 border-t border-line">
          <select id="mfStQRatePick" onchange="mfStQAddRate(this.value)" class="flex-1 min-w-[200px] bg-inset border border-line rounded-lg px-2.5 py-2 text-[13px] text-slate-200">
            <option value="">+ Add from rate card…</option>${rates.map(opt).join("")}${others.length ? `<optgroup label="Other work types">${others.map(opt).join("")}</optgroup>` : ""}<option value="custom">+ Custom line</option></select>
        </div>
      </div>
      <div class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-3">${field(["discount", "Discount (₹)", "number"], qEdit.discount || "")}
            ${field(["gstIncluded", "Rates are", "select", [["yes", "Including GST"], ["no", "Plus 18% GST"]]], qEdit.gstIncluded === false ? "no" : "yes")}</div>
          ${field(["scope", "Scope & deliverables (one per line, shown on PDF)", "textarea", "e.g. 40 episodes × 25 min, Malayalam\nVO + edit + SFX/BGM + mastering\nDelivery: 10 episodes per week"], qEdit.scope)}
        </div>
        <div class="space-y-3">
          <div id="mfStQTotals" class="rounded-2xl bg-inset border border-line p-4 space-y-1 text-[13.5px]"></div>
          ${field(["terms", "Terms (one per line)", "textarea"], qEdit.terms)}
          ${field(["status", "Status", "select", QUOTE_STATUS], qEdit.status)}
        </div>
      </div>`;
  }
  function wireQuote(root) {
    renderQLines();
    root.querySelector('[data-k="discount"]').addEventListener("input", (e) => { qEdit.discount = Number(e.target.value) || 0; updQ(); });
    root.querySelector('[data-k="gstIncluded"]').addEventListener("change", (e) => { qEdit.gstIncluded = e.target.value !== "no"; updQ(); });
    root.querySelector('[data-k="workType"]').addEventListener("change", (e) => {
      qEdit.workType = e.target.value;
      const ta = root.querySelector('[data-k="terms"]');
      if (!ta.dataset.touched) ta.value = TYPES[qEdit.workType].terms.join("\n");
    });
    root.querySelector('[data-k="terms"]').addEventListener("input", (e) => { e.target.dataset.touched = "1"; });
  }
  function collectQuote(root) {
    const v = readFields(root);
    Object.assign(qEdit, { client: v.client, phone: v.phone, company: v.company, workType: v.workType, title: v.title, validity: v.validity, discount: Number(v.discount) || 0, gstIncluded: v.gstIncluded !== "no", scope: v.scope, terms: v.terms, status: v.status });
    qEdit.lines = qEdit.lines.filter(l => l.name && (Number(l.qty) || 0) > 0);
    qEdit.total = quoteTotals(qEdit).grand;
    return qEdit;
  }
  function blankQuote(e) {
    const wt = (e && e.workType) || "audio_series";
    const d = (e && e.details) || {};
    const t = TYPES[wt];
    let title = "";
    if (wt === "audio_series") title = [d.show, d.episodes ? `${d.episodes} episodes` : ""].filter(Boolean).join(" — ");
    else if (wt === "music") title = [d.service, d.songs ? `${d.songs} song${d.songs > 1 ? "s" : ""}` : ""].filter(Boolean).join(" — ");
    else if (wt === "dubbing_vo") title = [d.kind, d.languages].filter(Boolean).join(" — ");
    else title = [d.format, d.episodes ? `${d.episodes} episode${d.episodes > 1 ? "s" : ""}` : ""].filter(Boolean).join(" — ");
    return { id: "", refCode: "", dateIso: today(), client: e?.client || "", phone: e?.phone || "", company: e?.company || "", enquiryId: e?.id || "", workType: wt, title: title || t.label, validity: "15 Days", lines: [], discount: 0, gstIncluded: true, scope: e ? detailSummary(e).split(" · ").join("\n") : "", terms: t.terms.join("\n"), status: "Draft", createdBy: me() };
  }
  function saveQuote(q, silent) {
    const now = Date.now();
    if (!q.lines.length) { showToast("Add at least one service line.", "amber"); return null; }
    if (!q.id) { q.id = nid("stq"); q.refCode = nextQuoteNo(); q.dateIso = today(); state.stQuotes.unshift(q); }
    else { const i = state.stQuotes.findIndex(x => x.id === q.id); if (i >= 0) state.stQuotes[i] = q; }
    q.updatedAt = now;
    if (q.enquiryId) {
      const e = state.stEnquiries.find(x => x.id === q.enquiryId);
      if (e && (e.status === "New" || e.status === "Follow-Up")) { e.status = "Quoted"; e.nextFollowUp = addDays(today(), 2); e.updatedAt = now; }
      if (e && q.status === "Accepted") { e.status = "Confirmed"; e.updatedAt = now; }
    }
    saveAll(silent ? "" : `Saved ${q.refCode}`);
    return q;
  }
  window.mfStQuoteFromEnquiry = function (eid) { const e = state.stEnquiries.find(x => x.id === eid); mfStOpenQuote(null, e); };
  window.mfStOpenQuote = function (id, enquiry) {
    const existing = id ? state.stQuotes.find(x => x.id === id) : null;
    const q = existing || blankQuote(enquiry);
    if (!existing) switchWorkspaceTab("st_quotes");
    modal(existing ? `Quotation ${esc(existing.refCode)}` : "New studio quotation", quoteEditor(q), (root) => saveQuote(collectQuote(root)) ? true : false, {
      wide: true, after: wireQuote, saveLabel: "Save",
      extra: `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStQuoteSaveAndPdf()">Save &amp; PDF</button>`,
      left: existing ? `<div class="flex flex-wrap gap-2"><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStQuoteWA('${existing.id}')">WhatsApp</button>
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="closeModal('mfStModal'); mfStProjectFromQuote('${existing.id}')">Start project →</button>
        ${isAdminUser() ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelQuote('${existing.id}')">Delete</button>` : ""}</div>` : ""
    });
  };
  window.mfStQuoteSaveAndPdf = function () {
    const q = saveQuote(collectQuote($("mfStModalBody")));
    if (!q) return;
    closeModal("mfStModal");
    mfStQuotePdf(q.id);
  };
  window.mfStDelQuote = (id) => del("stQuotes", id, "quotation");

  window.mfStQuotePdf = async function (id) {
    const q = state.stQuotes.find(x => x.id === id); if (!q) return;
    const st = S(); const B = st.business;
    if (!B.gstin || !B.bank.accNo) showToast("Tip: add the studio GSTIN and bank details in Services & settings so they print on the PDF.", "amber");
    const units = Object.fromEntries(UNITS);
    const t = quoteTotals(q);
    const rows = q.lines.map(l => ({ cat: units[l.unit] || "", name: l.name, desc: l.desc || "", qty: l.qty, unit: Number(l.rate) || 0, amount: (Number(l.qty) || 0) * (Number(l.rate) || 0) }));
    if (q.discount) rows.push({ cat: "", name: "Discount", qty: 1, unit: -q.discount, amount: -q.discount });
    const terms = String(q.terms || "").split("\n").map(s => s.trim()).filter(Boolean);
    if (q.gstIncluded === false) terms.unshift("Rates above are before GST; 18% GST is added in the total.");
    else terms.unshift("All rates include 18% GST.");
    const spec = {
      business: { ...B, name: B.name || "Media Faktory Studio", gstin: B.gstin || "—", address: B.address && B.address.length ? B.address : DEFAULT_SETTINGS.business.address, bank: { ...B.bank, accName: B.bank.accName || B.name } },
      docTitle: "QUOTATION", number: q.refCode, dateIso: q.dateIso, validity: q.validity,
      billTo: { name: q.client || "Client", phone: q.phone || "", extra: q.company || "" },
      preparedBy: q.createdBy || me(), branch: "", infoLabel: "STUDIO PROJECT", heading: q.title || TYPES[q.workType]?.label, tag: TYPES[q.workType]?.label || "",
      columns: "prices", hideWarranty: true, rows, grand: t.grand,
      highlights: String(q.scope || "").split("\n").map(s => s.trim()).filter(Boolean).map(s => ({ title: "", desc: s })),
      highlightsLabel: "SCOPE & DELIVERABLES", terms, accent: [190, 24, 93],
      fileName: mfPdfFileName(q.refCode, q.client, st.quotePrefix || "MFS")
    };
    try {
      const doc = await mfBuildPdf(spec);
      await mfSavePdf(doc, spec.fileName);
      if (q.status === "Draft") { q.status = "Sent"; q.updatedAt = Date.now(); saveAll(""); }
    } catch (e) { console.error(e); showToast("Couldn't create the PDF.", "amber"); }
  };
  window.mfStQuoteWA = function (id) {
    const q = state.stQuotes.find(x => x.id === id); if (!q) return;
    const units = Object.fromEntries(UNITS);
    const lines = [`*Media Faktory Studio — Quotation ${q.refCode}*`, `For: ${q.client}${q.company ? " (" + q.company + ")" : ""}`, `Project: ${q.title}`, ""];
    q.lines.forEach(l => lines.push(`• ${l.name}: ${l.qty} × ${money(l.rate)} ${units[l.unit] || ""} = *${money(l.qty * l.rate)}*`));
    if (q.discount) lines.push(`• Discount: -${money(q.discount)}`);
    lines.push("", `*Total: ${money(quoteTotals(q).grand)}* ${q.gstIncluded === false ? "(incl. 18% GST)" : "(GST included)"}`, `Valid for ${q.validity}.`);
    mfOpenWhatsApp(q.phone, lines.join("\n"));
    if (q.status === "Draft") { q.status = "Sent"; q.updatedAt = Date.now(); saveAll(""); }
  };

  function renderQuotes() {
    const all = state.stQuotes || [];
    const list = all.filter(q => F.quoteStatus === "all" || q.status === F.quoteStatus);
    const col = { Draft: "slate", Sent: "sky", Accepted: "green", Rejected: "red" };
    $("workspace_st_quotes").innerHTML = `
      ${pageHead("Quotations", `${all.length} total · ${money(all.filter(q => q.status === "Accepted").reduce((s, q) => s + (q.total || 0), 0))} accepted`, `<button type="button" class="mf-btn mf-btn-primary" onclick="mfStOpenQuote()">+ New quotation</button>`)}
      ${chips("quoteStatus", [["all", "All", all.length], ...QUOTE_STATUS.map(s => [s, s, all.filter(q => q.status === s).length])], F.quoteStatus)}
      <div class="mf-card">${list.length ? list.map(q => `<div class="mf-row">
        <div class="mf-row-main" onclick="mfStOpenQuote('${q.id}')">
          <div class="flex items-center gap-2 flex-wrap"><span class="font-mono text-[12.5px] text-brand-300 font-semibold">${esc(q.refCode)}</span><span class="mf-row-title">${esc(q.client)}</span>${typeTag(q.workType)}${tag(q.status, col[q.status] || "slate")}</div>
          <div class="mf-row-sub">${esc(q.title)} · ${fmtDate(q.dateIso)} · ${esc(q.createdBy || "")}</div></div>
        <div class="text-right shrink-0 mr-1"><div class="font-mono font-bold text-white">${money(q.total)}</div></div>
        <div class="mf-acts">
          <button type="button" class="mf-act" title="Download A4 PDF" onclick="mfStQuotePdf('${q.id}')"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/></svg></button>
          <button type="button" class="mf-act mf-act-wa" title="Send on WhatsApp" onclick="mfStQuoteWA('${q.id}')">${ICON_WA}</button>
        </div></div>`).join("") : `<div class="mf-empty"><b>No quotations yet</b>Create one from an enquiry, or start fresh with “New quotation”.</div>`}</div>`;
  }

  // -----------------------------------------------------------------------
  // PROJECTS (per-episode / per-song pipeline)
  // -----------------------------------------------------------------------
  function nextProjectCode() {
    const y = today().slice(0, 4);
    let max = 0;
    (state.stProjects || []).forEach(p => { const m = String(p.code || "").match(/P-(\d{4})-(\d+)/); if (m && m[1] === y) max = Math.max(max, Number(m[2])); });
    return `${S().quotePrefix || "MFS"}-P-${y}-${String(max + 1).padStart(3, "0")}`;
  }
  const paidFor = (p) => (state.stPayments || []).filter(x => x.projectId === p.id).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const unitsDone = (p) => (p.units || []).filter(u => u.status === "Delivered").length;
  function makeUnits(type, n, startAt = 1) {
    const t = TYPES[type] || TYPES.audio_series;
    return Array.from({ length: Math.max(0, n) }, (_, i) => ({ id: nid("u"), name: `${t.unit} ${startAt + i}`, status: t.stages[0], assignee: "", due: "" }));
  }
  window.mfStProjectFromQuote = function (qid) {
    const q = state.stQuotes.find(x => x.id === qid); if (!q) return;
    const ex = state.stProjects.find(p => p.quoteId === qid);
    if (ex) { switchWorkspaceTab("st_projects"); mfStOpenProject(ex.id); return; }
    const e = q.enquiryId ? state.stEnquiries.find(x => x.id === q.enquiryId) : null;
    const t = TYPES[q.workType];
    let n = e ? t.unitsFrom(e.details || {}) : 0;
    if (!n) { const l = q.lines.find(l => ["episode", "song"].includes(l.unit)); n = l ? Math.round(l.qty) : 1; }
    const p = { id: nid("stp"), code: nextProjectCode(), quoteId: q.id, enquiryId: q.enquiryId || "", client: q.client, phone: q.phone, company: q.company, workType: q.workType, title: q.title, stage: "Pre-production", engineer: engineers()[0] || "", qcBy: "", startDate: today(), dueDate: addDays(today(), 14), value: quoteTotals(q).grand, revisions: 0, notes: "", units: makeUnits(q.workType, Math.min(n, 300)), createdBy: me(), updatedAt: Date.now() };
    state.stProjects.unshift(p);
    q.status = "Accepted"; q.updatedAt = Date.now();
    if (e) { e.status = "Confirmed"; e.updatedAt = Date.now(); }
    saveAll(`Project ${p.code} started`);
    switchWorkspaceTab("st_projects");
    mfStOpenProject(p.id);
  };
  window.mfStNewProject = function () {
    mfStOpenProject(null);
  };
  let pEdit = null;
  function unitRows() {
    const t = TYPES[pEdit.workType] || TYPES.audio_series;
    const eng = engineers();
    const artists = S().artists || [];
    return (pEdit.units || []).map((u, i) => `<div class="grid grid-cols-12 gap-2 items-center py-1.5 border-t border-line first:border-t-0">
      <input value="${esc(u.name)}" oninput="mfStU(${i},'name',this.value)" class="col-span-12 sm:col-span-3 bg-inset border border-line rounded-lg px-2.5 py-1.5 text-[13px] text-white">
      <select onchange="mfStU(${i},'status',this.value)" class="col-span-6 sm:col-span-3 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12.5px] font-semibold ${u.status === "Delivered" ? "text-emerald-300" : u.status === "QC" ? "text-amber-300" : "text-slate-200"}">${t.stages.map(s => `<option ${s === u.status ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
      <input list="mfStPeople" value="${esc(u.assignee || "")}" oninput="mfStU(${i},'assignee',this.value)" placeholder="Artist / engineer" class="col-span-6 sm:col-span-3 bg-inset border border-line rounded-lg px-2.5 py-1.5 text-[12.5px] text-white">
      <input type="date" value="${esc(u.due || "")}" onchange="mfStU(${i},'due',this.value)" class="col-span-10 sm:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12.5px] text-white">
      <button type="button" onclick="mfStUDel(${i})" class="col-span-2 sm:col-span-1 justify-self-end mf-act" title="Remove">✕</button></div>`).join("") +
      `<datalist id="mfStPeople">${[...eng, ...artists].map(n => `<option value="${esc(n)}">`).join("")}</datalist>`;
  }
  function unitSummary() {
    const t = TYPES[pEdit.workType] || TYPES.audio_series;
    const n = (pEdit.units || []).length;
    const counts = t.stages.map(s => [s, pEdit.units.filter(u => u.status === s).length]);
    return `<div class="flex flex-wrap gap-1.5">${counts.map(([s, c]) => `<span class="mf-tag ${s === "Delivered" ? "mf-tag-green" : s === "QC" ? "mf-tag-amber" : "mf-tag-slate"}">${esc(s)} ${c}</span>`).join("")}<span class="text-[12px] text-slate-400 ml-1">${n} ${esc(t.unit.toLowerCase())}${n === 1 ? "" : "s"}</span></div>`;
  }
  function refreshUnits() { const b = $("mfStUnits"); if (b) b.innerHTML = unitRows(); const s = $("mfStUnitSum"); if (s) s.innerHTML = unitSummary(); }
  window.mfStU = function (i, k, v) { const u = pEdit.units[i]; if (!u) return; u[k] = v; if (k === "status") { u.doneAt = v === "Delivered" ? today() : ""; refreshUnits(); } };
  window.mfStUDel = function (i) { pEdit.units.splice(i, 1); refreshUnits(); };
  window.mfStUAdd = function (n) {
    n = Math.max(1, Math.min(200, Number(n) || 1));
    pEdit.units.push(...makeUnits(pEdit.workType, n, pEdit.units.length + 1));
    refreshUnits();
  };
  window.mfStUBulk = function () {
    const t = TYPES[pEdit.workType] || TYPES.audio_series;
    const sel = $("mfStBulkStage").value, from = Number($("mfStBulkFrom").value) || 1, to = Number($("mfStBulkTo").value) || from;
    pEdit.units.forEach((u, i) => { if (i + 1 >= from && i + 1 <= to) { u.status = sel; u.doneAt = sel === "Delivered" ? today() : ""; } });
    refreshUnits();
    showToast(`${t.unit}s ${from}–${to} → ${sel}`, "emerald");
  };

  window.mfStOpenProject = function (id) {
    const p = id ? state.stProjects.find(x => x.id === id) : null;
    pEdit = JSON.parse(JSON.stringify(p || { id: "", code: "", client: "", phone: "", workType: "audio_series", title: "", stage: "Pre-production", engineer: engineers()[0] || "", qcBy: "", startDate: today(), dueDate: addDays(today(), 14), value: 0, revisions: 0, notes: "", units: [] }));
    const t = TYPES[pEdit.workType] || TYPES.audio_series;
    const paid = p ? paidFor(p) : 0;
    const eng = engineers();
    const body = `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${field(["title", "Project title", "text"], pEdit.title)}${field(["client", "Client", "text"], pEdit.client)}${field(["phone", "Phone", "tel"], pEdit.phone)}
        ${field(["workType", "Type of work", "select", TYPE_KEYS.map(k => [k, TYPES[k].label])], pEdit.workType)}
        ${field(["stage", "Project stage", "select", PROJECT_STAGES], pEdit.stage)}
        ${canMoney() ? field(["value", "Project value (₹, incl. GST)", "number"], pEdit.value) : ""}
        ${field(["engineer", "Lead engineer", "select", ["", ...eng]], pEdit.engineer)}
        ${field(["qcBy", "QC / delivery by", "select", ["", ...eng]], pEdit.qcBy)}
        ${field(["dueDate", "Final delivery date", "date"], pEdit.dueDate)}
        ${canArtistPay() ? field(["artistRate", "Voice artist rate (₹ per hour of final edited audio)", "number"], pEdit.artistRate ?? (S().defaultArtistRate || 500)) : ""}
        ${canArtistPay() ? field(["payBasis", "Artist pay worked out from", "select", [["auto", "Automatic (recording log if used, else episode log)"], ["recording", "Recording log (output duration per session)"], ["episodes", "Episode log (duration of each episode)"]]], pEdit.payBasis || "auto") : ""}
        ${canArtistPay() ? field(["payAfterQC", "Count episodes for artist pay (episode log)", "select", [["no", "When the engineer logs the final edit"], ["yes", "Only after QC passes"]]], pEdit.payAfterQC ? "yes" : "no") : ""}
      </div>
      <div class="mt-4 rounded-2xl border border-line">
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-3 border-b border-line">
          <div><div class="text-[13.5px] font-bold text-white">${esc(t.unit)}s</div><div id="mfStUnitSum" class="mt-1">${unitSummary()}</div></div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStUAdd(1)">+1</button>
            <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStUAdd(5)">+5</button>
            <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStUAdd(10)">+10</button>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2 px-3 sm:px-4 py-2.5 border-b border-line text-[12.5px] text-slate-300">
          Move ${esc(t.unit.toLowerCase())}s
          <input id="mfStBulkFrom" type="number" min="1" value="1" class="w-16 bg-inset border border-line rounded-lg px-2 py-1 text-white text-center">to
          <input id="mfStBulkTo" type="number" min="1" value="${Math.max(1, (pEdit.units || []).length)}" class="w-16 bg-inset border border-line rounded-lg px-2 py-1 text-white text-center">to
          <select id="mfStBulkStage" class="bg-inset border border-line rounded-lg px-2 py-1 text-white">${t.stages.map(s => `<option>${esc(s)}</option>`).join("")}</select>
          <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStUBulk()">Apply</button>
        </div>
        <div id="mfStUnits" class="px-3 sm:px-4 py-1 max-h-[40vh] overflow-y-auto">${unitRows()}</div>
      </div>
      <div class="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>${field(["notes", "Notes (references, client feedback, file locations)", "textarea"], pEdit.notes)}</div>
        <div class="rounded-2xl bg-inset border border-line p-4 text-[13.5px] space-y-1.5 ${canMoney() ? "" : "hidden"}">
          <div class="flex justify-between"><span class="text-slate-400">Value</span><span class="font-mono">${money(pEdit.value)}</span></div>
          <div class="flex justify-between"><span class="text-slate-400">Received</span><span class="font-mono text-emerald-300">${money(paid)}</span></div>
          <div class="flex justify-between font-bold text-white border-t border-line pt-1.5"><span>Balance</span><span class="font-mono">${money(Math.max(0, pEdit.value - paid))}</span></div>
          <div class="flex items-center justify-between pt-1"><span class="text-slate-400">Client revisions</span>
            <span class="flex items-center gap-2"><button type="button" class="mf-act" onclick="pEditRev(-1)">−</button><b id="mfStRev" class="font-mono">${pEdit.revisions || 0}</b><button type="button" class="mf-act" onclick="pEditRev(1)">+</button></span></div>
        </div>
      </div>`;
    window.pEditRev = (d) => { pEdit.revisions = Math.max(0, (pEdit.revisions || 0) + d); $("mfStRev").textContent = pEdit.revisions; };
    modal(p ? `${esc(p.code)} · ${esc(p.title || "Project")}` : "New project", body, (root) => {
      const v = readFields(root);
      ["title", "client", "phone", "workType", "stage", "engineer", "qcBy", "dueDate", "notes"].forEach(k => { if (k in v) pEdit[k] = v[k]; });
      if ("value" in v) pEdit.value = Number(v.value) || 0;
      if ("artistRate" in v) pEdit.artistRate = Number(v.artistRate) || 0;
      if ("payAfterQC" in v) pEdit.payAfterQC = v.payAfterQC === "yes";
      if ("payBasis" in v) pEdit.payBasis = v.payBasis;
      if (!pEdit.title && !pEdit.client) { showToast("Give the project a title or client.", "amber"); return false; }
      if (pEdit.units.length && pEdit.units.every(u => u.status === "Delivered") && !["Delivered", "Closed"].includes(pEdit.stage)) pEdit.stage = "Delivered";
      pEdit.updatedAt = Date.now();
      if (!pEdit.id) { pEdit.id = nid("stp"); pEdit.code = nextProjectCode(); pEdit.createdBy = me(); state.stProjects.unshift(pEdit); }
      else { const i = state.stProjects.findIndex(x => x.id === pEdit.id); state.stProjects[i] = pEdit; }
      saveAll(`Saved ${pEdit.code}`);
    }, {
      wide: true,
      after: (root) => root.querySelector('[data-k="workType"]').addEventListener("change", (e) => { pEdit.workType = e.target.value; pEdit.units.forEach(u => { if (!TYPES[pEdit.workType].stages.includes(u.status)) u.status = TYPES[pEdit.workType].stages[0]; }); refreshUnits(); }),
      left: p ? `<div class="flex flex-wrap gap-2">
        ${canEpisodeLog() ? `<button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="closeModal('mfStModal'); mfStEpisodeLog('${p.id}')">Log episodes</button>` : ""}
        ${canMoney() ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStPayment('${p.id}')">+ Payment</button>
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStProjectWA('${p.id}')">WhatsApp update</button>` : ""}
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="closeModal('mfStModal'); mfStNewBooking(null, '${p.id}')">Book session</button>
        ${isAdminUser() ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelProject('${p.id}')">Delete</button>` : ""}</div>` : ""
    });
  };
  window.mfStDelProject = (id) => del("stProjects", id, "project");
  window.mfStProjectWA = function (id) {
    const p = state.stProjects.find(x => x.id === id); if (!p) return;
    const t = TYPES[p.workType] || TYPES.audio_series;
    const done = (p.units || []).filter(u => u.status === "Delivered");
    const total = (p.units || []).length;
    const bal = Math.max(0, (p.value || 0) - paidFor(p));
    const msg = [`Hi ${String(p.client || "").split(" ")[0]}, update on *${p.title}* from Media Faktory Studio:`,
      total ? `• ${done.length} of ${total} ${t.unit.toLowerCase()}s delivered${done.length ? ` (latest: ${done[done.length - 1].name})` : ""}` : `• Stage: ${p.stage}`,
      p.dueDate ? `• Final delivery planned for ${fmtDate(p.dueDate)}` : "",
      bal ? `• Balance due: ${money(bal)}` : ""].filter(Boolean).join("\n");
    mfOpenWhatsApp(p.phone, msg);
  };
  window.mfStProjectStage = function (id, stage) { const p = state.stProjects.find(x => x.id === id); if (!p) return; p.stage = stage; p.updatedAt = Date.now(); saveAll(`${p.code} → ${stage}`); };

  function projectCard(p) {
    const t = TYPES[p.workType] || TYPES.audio_series;
    const n = (p.units || []).length, d = unitsDone(p);
    const pct = n ? Math.round(d / n * 100) : (p.stage === "Delivered" || p.stage === "Closed" ? 100 : 0);
    const late = p.dueDate && p.dueDate < today() && !["Delivered", "Closed"].includes(p.stage);
    const qc = (p.units || []).filter(u => u.status === "QC").length;
    const bal = Math.max(0, (p.value || 0) - paidFor(p));
    return `<button type="button" onclick="mfStOpenProject('${p.id}')" class="mf-pcard">
      <div class="flex items-center justify-between gap-2"><span class="font-mono text-[11.5px] text-slate-400">${esc(p.code)}</span>${typeTag(p.workType)}</div>
      <div class="mt-1.5 text-[14px] font-semibold text-white leading-snug">${esc(p.title || "Untitled")}</div>
      <div class="text-[12.5px] text-slate-400 truncate">${esc(p.client || "")}${p.engineer ? " · " + esc(p.engineer) : ""}</div>
      <div class="mt-2.5 h-1.5 rounded-full bg-inset overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%;background:linear-gradient(90deg,#db2777,#7c3aed)"></div></div>
      <div class="mt-1.5 flex items-center justify-between text-[11.5px]"><span class="text-slate-400">${n ? `${d}/${n} ${esc(t.unit.toLowerCase())}s` : esc(p.stage)}${qc ? ` · <span class="text-amber-300">${qc} in QC</span>` : ""}</span>
        <span class="${late ? "text-red-300 font-semibold" : "text-slate-400"}">${p.dueDate ? (late ? "Late · " : "Due ") + fmtDate(p.dueDate) : ""}</span></div>
      ${bal && canMoney() ? `<div class="mt-1 text-[11.5px] text-amber-300">${money(bal)} due</div>` : ""}
    </button>`;
  }
  function renderProjects() {
    const all = (state.stProjects || []).filter(p => F.projType === "all" || p.workType === F.projType);
    const active = all.filter(p => p.stage !== "Closed");
    const board = PROJECT_STAGES.filter(s => s !== "Closed").map(s => {
      const items = active.filter(p => p.stage === s).sort((a, b) => String(a.dueDate || "9").localeCompare(String(b.dueDate || "9")));
      return `<div class="mf-col"><div class="mf-col-head"><span>${esc(s)}</span><span class="mf-count" data-zero="${items.length ? 0 : 1}">${items.length}</span></div>
        <div class="space-y-2.5">${items.map(projectCard).join("") || `<div class="text-[12px] text-slate-500 px-1 py-3">Nothing here</div>`}</div></div>`;
    }).join("");
    const closed = all.filter(p => p.stage === "Closed");
    $("workspace_st_projects").innerHTML = `
      ${pageHead("Projects", `${active.length} active · ${active.filter(p => p.dueDate && p.dueDate < today() && p.stage !== "Delivered").length} late`, `<button type="button" class="mf-btn mf-btn-primary" onclick="mfStNewProject()">+ New project</button>`)}
      ${chips("projType", [["all", "All work"], ...TYPE_KEYS.map(k => [k, TYPES[k].short, all.filter(p => p.workType === k && p.stage !== "Closed").length])], F.projType)}
      <div class="mf-board">${board}</div>
      ${closed.length ? `<details class="mf-card"><summary class="px-4 py-3 cursor-pointer text-[13px] font-semibold text-slate-300">Closed projects (${closed.length})</summary><div class="p-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">${closed.map(projectCard).join("")}</div></details>` : ""}
      ${!all.length ? `<div class="mf-card"><div class="mf-empty"><b>No projects yet</b>Accept a quotation and tap “Start project”, or create one directly.</div></div>` : ""}`;
  }

  // -----------------------------------------------------------------------
  // BOOKINGS (rooms & engineers)
  // -----------------------------------------------------------------------
  const toMin = (hm) => { const [h, m] = String(hm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
  function clashes(b) {
    return (state.stBookings || []).filter(x => x.id !== b.id && x.dateIso === b.dateIso && x.status !== "Cancelled" &&
      toMin(x.start) < toMin(b.end) && toMin(b.start) < toMin(x.end) && (x.room === b.room || (b.engineer && x.engineer === b.engineer)));
  }
  window.mfStNewBooking = function (id, projectId, dateIso, start) {
    const b = id ? state.stBookings.find(x => x.id === id) : null;
    const proj = projectId ? state.stProjects.find(x => x.id === projectId) : null;
    const st = S();
    const v0 = b || { dateIso: dateIso || today(), start: start || "10:00", end: start ? `${String(Math.min(23, Number(start.split(":")[0]) + 2)).padStart(2, "0")}:00` : "13:00", room: st.rooms[0], engineer: proj?.engineer || engineers()[0] || "", client: proj?.client || "", projectId: proj?.id || "", purpose: proj ? `${TYPES[proj.workType]?.short || ""} session — ${proj.title}` : "", status: "Confirmed" };
    const projOpts = [["", "— none —"], ...(state.stProjects || []).filter(p => p.stage !== "Closed").map(p => [p.id, `${p.code} · ${p.title}`])];
    if (!id && !projectId) switchWorkspaceTab("st_bookings");
    modal(b ? "Edit booking" : "New booking", `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${field(["dateIso", "Date", "date"], v0.dateIso)}${field(["start", "From", "time"], v0.start)}${field(["end", "To", "time"], v0.end)}
        ${field(["room", "Room", "select", st.rooms], v0.room)}${field(["engineer", "Engineer", "select", ["", ...engineers()]], v0.engineer)}${field(["status", "Status", "select", ["Confirmed", "Tentative", "Done", "Cancelled"]], v0.status)}
      </div><div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
        ${field(["client", "Client", "text"], v0.client)}${field(["projectId", "Project", "select", projOpts], v0.projectId)}
        <div class="sm:col-span-2">${field(["purpose", "Session", "text", "e.g. VO recording ep 11–15, Arun + Divya"], v0.purpose)}</div>
      </div><div id="mfStClash" class="mt-3 text-[13px]"></div>`, (root) => {
      const v = readFields(root);
      if (toMin(v.end) <= toMin(v.start)) { showToast("End time must be after start time.", "amber"); return false; }
      const rec = { ...(b || { id: nid("stb"), createdBy: me() }), ...v, updatedAt: Date.now() };
      const c = clashes(rec);
      if (c.length && v.status !== "Cancelled" && !confirm(`This clashes with ${c.map(x => `${x.start}–${x.end} ${x.room}${x.engineer ? " (" + x.engineer + ")" : ""}`).join(", ")}. Save anyway?`)) return false;
      if (b) Object.assign(b, rec); else state.stBookings.push(rec);
      F.bookWeek = weekStart(rec.dateIso);
      saveAll(b ? "Booking updated" : "Session booked");
    }, {
      left: b ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelBooking('${b.id}')">Delete</button>` : "",
      after: (root) => {
        const check = () => {
          const v = readFields(root); const c = clashes({ ...(b || {}), ...v });
          root.querySelector("#mfStClash").innerHTML = c.length ? `<span class="text-amber-300">Clashes with: ${c.map(x => esc(`${x.start}–${x.end} · ${x.room}${x.engineer ? " · " + x.engineer : ""}`)).join("; ")}</span>` : `<span class="text-emerald-300">Room and engineer are free.</span>`;
        };
        root.querySelectorAll("input,select").forEach(el => el.addEventListener("change", check));
        check();
      }
    });
  };
  window.mfStDelBooking = (id) => del("stBookings", id, "booking");
  function weekStart(iso) { const d = new Date(iso + "T00:00:00"); const k = (d.getDay() + 6) % 7; return addDays(iso, -k); }
  window.mfStWeek = function (delta) { F.bookWeek = delta === 0 ? weekStart(today()) : addDays(F.bookWeek || weekStart(today()), delta * 7); renderBookings(); };
  function renderBookings() {
    const ws = F.bookWeek || weekStart(today());
    const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
    const st = S();
    const list = (state.stBookings || []).filter(b => days.includes(b.dateIso) && (F.bookRoom === "all" || b.room === F.bookRoom));
    const HSTART = 8, HEND = 22, PX = 44;
    const roomColor = (r) => ["brand", "sky", "emerald", "amber", "purple", "cyan"][Math.max(0, st.rooms.indexOf(r)) % 6];
    const cols = days.map(d => {
      const items = list.filter(b => b.dateIso === d);
      const blocks = items.map(b => {
        const top = (toMin(b.start) - HSTART * 60) / 60 * PX, h = Math.max(22, (toMin(b.end) - toMin(b.start)) / 60 * PX - 3);
        const c = roomColor(b.room);
        return `<button type="button" onclick="event.stopPropagation(); mfStNewBooking('${b.id}')" class="mf-book ${b.status === "Cancelled" ? "opacity-40 line-through" : ""} ${b.status === "Tentative" ? "mf-book-tent" : ""}" style="top:${top}px;height:${h}px;--c:var(--${c === "brand" ? "brand-500" : c + "-500"})">
          <b>${esc(b.start)}–${esc(b.end)}</b> ${esc(b.room)}<br><span>${esc(b.client || b.purpose || "")}${b.engineer ? " · " + esc(b.engineer) : ""}</span></button>`;
      }).join("");
      const isToday = d === today();
      return `<div class="mf-cal-day"><div class="mf-cal-dh ${isToday ? "mf-cal-today" : ""}">${new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short" })} <b>${new Date(d + "T00:00:00").getDate()}</b></div>
        <div class="mf-cal-body" style="height:${(HEND - HSTART) * PX}px" onclick="mfStCalClick(event,'${d}')">${blocks}</div></div>`;
    }).join("");
    const hours = Array.from({ length: HEND - HSTART }, (_, i) => `<div style="height:${PX}px">${String(HSTART + i).padStart(2, "0")}:00</div>`).join("");
    const upcoming = (state.stBookings || []).filter(b => b.dateIso >= today() && b.status !== "Cancelled" && (F.bookRoom === "all" || b.room === F.bookRoom)).sort((a, b) => (a.dateIso + a.start).localeCompare(b.dateIso + b.start)).slice(0, 20);
    $("workspace_st_bookings").innerHTML = `
      ${pageHead("Bookings", `Week of ${fmtDate(ws)} · ${list.filter(b => b.status !== "Cancelled").length} sessions`, `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStWeek(-1)">←</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfStWeek(0)">This week</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfStWeek(1)">→</button><button type="button" class="mf-btn mf-btn-primary" onclick="mfStNewBooking()">+ Book</button>`)}
      ${chips("bookRoom", [["all", "All rooms"], ...st.rooms.map(r => [r, r])], F.bookRoom)}
      <div class="mf-card hidden md:block overflow-x-auto"><div class="mf-cal"><div class="mf-cal-hours"><div class="mf-cal-dh">&nbsp;</div>${hours}</div>${cols}</div></div>
      <div class="mf-card md:hidden">${upcoming.length ? upcoming.map(b => `<div class="mf-row"><div class="mf-row-main" onclick="mfStNewBooking('${b.id}')">
        <div class="flex items-center gap-2"><span class="mf-row-title">${fmtDate(b.dateIso)} · ${esc(b.start)}–${esc(b.end)}</span>${b.status === "Tentative" ? tag("Tentative", "amber") : ""}</div>
        <div class="mf-row-sub">${esc(b.room)}${b.engineer ? " · " + esc(b.engineer) : ""} · ${esc(b.client || b.purpose || "")}</div></div></div>`).join("") : `<div class="mf-empty">No upcoming sessions.</div>`}</div>
      <p class="text-[12px] text-slate-500 hidden md:block">Click an empty slot to book it. Dashed blocks are tentative.</p>`;
  }
  window.mfStCalClick = function (ev, d) {
    const r = ev.currentTarget.getBoundingClientRect();
    const h = 8 + Math.floor((ev.clientY - r.top) / 44);
    mfStNewBooking(null, null, d, `${String(h).padStart(2, "0")}:00`);
  };

  // -----------------------------------------------------------------------
  // PAYMENTS
  // -----------------------------------------------------------------------
  window.mfStPayment = function (projectId, payId) {
    const p = state.stProjects.find(x => x.id === projectId);
    const pay = payId ? state.stPayments.find(x => x.id === payId) : null;
    if (!p && !pay) return;
    const proj = p || state.stProjects.find(x => x.id === pay.projectId);
    const bal = Math.max(0, (proj.value || 0) - paidFor(proj));
    const v0 = pay || { dateIso: today(), amount: bal, mode: "UPI", kind: paidFor(proj) ? "Balance" : "Advance", note: "" };
    modal(`Payment · ${esc(proj.code)}`, `<p class="text-[13px] text-slate-400 mb-3">${esc(proj.title)} · ${esc(proj.client)} · balance ${money(bal)}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${field(["amount", "Amount (₹)", "number"], v0.amount)}${field(["dateIso", "Date", "date"], v0.dateIso)}
      ${field(["mode", "Mode", "select", PAY_MODES], v0.mode)}${field(["kind", "Type", "select", ["Advance", "Part payment", "Balance", "Full payment"]], v0.kind)}
      <div class="sm:col-span-2">${field(["note", "Reference / note", "text", "UPI ref, cheque no…"], v0.note)}</div></div>`, (root) => {
      const v = readFields(root);
      if (!(Number(v.amount) > 0)) { showToast("Enter an amount.", "amber"); return false; }
      if (pay) Object.assign(pay, v, { amount: Number(v.amount), updatedAt: Date.now() });
      else state.stPayments.unshift({ id: nid("stpay"), projectId: proj.id, client: proj.client, receivedBy: me(), ...v, amount: Number(v.amount), updatedAt: Date.now() });
      saveAll(`Recorded ${money(v.amount)} from ${proj.client}`);
    }, { left: pay ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelPayment('${pay.id}')">Delete</button>` : "" });
  };
  window.mfStDelPayment = (id) => del("stPayments", id, "payment");
  window.mfStRemind = function (projectId) {
    const p = state.stProjects.find(x => x.id === projectId); if (!p) return;
    const bal = Math.max(0, (p.value || 0) - paidFor(p));
    const b = S().business;
    mfOpenWhatsApp(p.phone, `Hi ${String(p.client || "").split(" ")[0]}, a gentle reminder from Media Faktory Studio: ${money(bal)} is pending for *${p.title}*.${b.bank.upi ? ` You can pay by UPI to ${b.bank.upi}.` : ""} Thank you!`);
  };
  function renderPayments() {
    const projs = (state.stProjects || []).map(p => ({ p, paid: paidFor(p) })).map(x => ({ ...x, bal: Math.max(0, (x.p.value || 0) - x.paid) }));
    const shown = projs.filter(x => F.payFilter === "all" || x.bal > 0).sort((a, b) => b.bal - a.bal);
    const totalDue = projs.reduce((s, x) => s + x.bal, 0);
    const month = today().slice(0, 7);
    const recvMonth = (state.stPayments || []).filter(x => String(x.dateIso || "").startsWith(month)).reduce((s, x) => s + (Number(x.amount) || 0), 0);
    $("workspace_st_payments").innerHTML = `
      ${pageHead("Payments", `${money(totalDue)} outstanding on projects · ${money(recvMonth)} received this month${(() => { const ss = (state.stSessions || []).filter(x => String(x.dateIso || "").startsWith(month)); const got = ss.reduce((a, x) => a + sessPaidAmt(x), 0); return ss.length ? ` · sessions: ${money(got)} received` : ""; })()}`, canTab("st_sessions") ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="switchWorkspaceTab('st_sessions')">Studio jobs →</button>` : "")}
      ${(() => { const mp = {}; (state.stPayments || []).filter(x => String(x.dateIso || "").startsWith(month)).forEach(x => { mp[x.mode] = (mp[x.mode] || 0) + (Number(x.amount) || 0); }); const ks = Object.keys(mp); return ks.length ? `<div class="mf-kpis">${ks.map(k => `<div class="mf-kpi cursor-default"><div class="mf-kpi-label">${esc(k)}</div><div class="mf-kpi-value !text-[22px]">${money(mp[k])}</div><div class="mf-kpi-foot">Received this month</div></div>`).join("")}</div>` : ""; })()}
      ${chips("payFilter", [["due", "With balance"], ["all", "All projects"]], F.payFilter)}
      <div class="mf-card">${shown.length ? shown.map(({ p, paid, bal }) => `<div class="mf-row">
        <div class="mf-row-main" onclick="mfStOpenProject('${p.id}')"><div class="flex items-center gap-2 flex-wrap"><span class="mf-row-title">${esc(p.client)}</span>${typeTag(p.workType)}<span class="font-mono text-[11.5px] text-slate-400">${esc(p.code)}</span></div>
          <div class="mf-row-sub">${esc(p.title)} · value ${money(p.value)} · received ${money(paid)}</div></div>
        <div class="text-right shrink-0 mr-1"><div class="font-mono font-bold ${bal ? "text-amber-300" : "text-emerald-300"}">${bal ? money(bal) : "Paid"}</div></div>
        <div class="mf-acts"><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStPayment('${p.id}')">+ Payment</button>
          ${bal ? `<button type="button" class="mf-act mf-act-wa" title="WhatsApp reminder" onclick="mfStRemind('${p.id}')">${ICON_WA}</button>` : ""}</div></div>`).join("") : `<div class="mf-empty"><b>Nothing outstanding</b>Every project is fully paid.</div>`}</div>
      <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Recent payments</div></div>
        ${(state.stPayments || []).slice(0, 25).map(x => { const p = state.stProjects.find(y => y.id === x.projectId); return `<div class="mf-row"><div class="mf-row-main" onclick="mfStPayment('${x.projectId}','${x.id}')"><div class="mf-row-title">${money(x.amount)} · ${esc(x.client || "")}</div><div class="mf-row-sub">${fmtDate(x.dateIso)} · ${esc(x.mode)} · ${esc(x.kind)}${p ? " · " + esc(p.code) : ""}${x.note ? " · " + esc(x.note) : ""}</div></div></div>`; }).join("") || `<div class="mf-empty">No payments recorded yet.</div>`}</div>`;
  }

  // -----------------------------------------------------------------------
  // RATES & SETTINGS
  // -----------------------------------------------------------------------
  window.mfStRate = function (id) {
    const r = id ? state.stRates.find(x => x.id === id) : null;
    const v0 = r || { name: "", desc: "", workType: "audio_series", unit: "episode", rate: "", note: "" };
    modal(r ? "Edit service" : "New service", `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div class="sm:col-span-2">${field(["name", "Service", "text", "e.g. Voice-over recording + edit"], v0.name)}</div>
      <div class="sm:col-span-2">${field(["desc", "Description (shown to the client on quotes)", "textarea", "e.g. Studio recording with a dedicated engineer, cleaned and edited, delivered as WAV + MP3"], v0.desc || "")}</div>
      ${field(["workType", "Work type", "select", [["any", "Any"], ...TYPE_KEYS.map(k => [k, TYPES[k].label])]], v0.workType)}
      ${field(["unit", "Charged", "select", UNITS], v0.unit)}${field(["rate", "Rate (₹)", "number"], v0.rate)}${field(["note", "Note (staff only)", "text"], v0.note)}</div>`, (root) => {
      const v = readFields(root);
      if (!v.name) { showToast("Name the service.", "amber"); return false; }
      if (r) Object.assign(r, v, { rate: Number(v.rate) || 0, updatedAt: Date.now() });
      else state.stRates.push({ id: nid("str"), ...v, rate: Number(v.rate) || 0, updatedAt: Date.now() });
      saveAll("Rate card updated");
    }, { left: r ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelRate('${r.id}')">Delete</button>` : "" });
  };
  window.mfStDelRate = (id) => del("stRates", id, "rate");
  window.mfStSaveSettings = function () {
    if (!canSettings()) { showToast("Only an admin or the studio manager can change studio settings.", "amber"); return; }
    const root = $("workspace_st_settings");
    const v = readFields(root);
    const lines = (s) => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
    const list = (s) => String(s || "").split(",").map(x => x.trim()).filter(Boolean);
    state.stSettings = {
      ...(state.stSettings || {}),
      business: { name: v.b_name, tagline: v.b_tagline, gstin: v.b_gstin.toUpperCase(), address: lines(v.b_address), phone: v.b_phone, email: v.b_email, web: v.b_web, placeOfSupply: v.b_pos || "Kerala (32)",
        bank: { bank: v.k_bank, branch: v.k_branch, accName: v.k_accName, accNo: v.k_accNo, ifsc: v.k_ifsc.toUpperCase(), upi: v.k_upi } },
      rooms: list(v.rooms).length ? list(v.rooms) : DEFAULT_SETTINGS.rooms,
      engineers: list(v.engineers), artists: [],
      defaultArtistRate: Number(v.defaultArtistRate) || 500,
      promoRate: Number(v.promoRate) || 0,
      promoPayFrom: /^\d{4}-\d{2}$/.test(v.promoPayFrom || "") ? v.promoPayFrom : "",
      reportTimeOffice: /^\d{2}:\d{2}$/.test(v.reportTimeOffice || "") ? v.reportTimeOffice : "18:00",
      reportTimeEngineer: /^\d{2}:\d{2}$/.test(v.reportTimeEngineer || "") ? v.reportTimeEngineer : "19:00",
      pratilipiBillRate: Number(v.pratilipiBillRate) || 0,
      pratilipiPromoBillRate: Number(v.pratilipiPromoBillRate) || 0,
      artistDirectory: lines(v.artistDirectory).map(l => { const [name, phone, upi] = l.split("|").map(x => x.trim()); return { name, phone: phone || "", upi: upi || "" }; }).filter(a => a.name),
      quotePrefix: (v.quotePrefix || "MFS").toUpperCase().replace(/[^A-Z]/g, "") || "MFS",
      updatedAt: Date.now()
    };
    saveAll("Studio settings saved");
  };
  function renderSettings() {
    const st = S(), B = st.business, k = B.bank;
    const admin = canSettings();
    const byType = TYPE_KEYS.concat(["any"]).map(t => {
      const rs = (state.stRates || []).filter(r => r.workType === t);
      if (!rs.length) return "";
      return `<div class="px-4 pt-3 pb-1 text-[11.5px] font-bold uppercase tracking-wider text-slate-500">${esc(t === "any" ? "Any work" : TYPES[t].label)}</div>` +
        rs.map(r => `<div class="mf-row"><div class="mf-row-main" onclick="mfStRate('${r.id}')"><div class="mf-row-title">${esc(r.name)}</div>${r.desc ? `<div class="mf-row-sub">${esc(r.desc)}</div>` : ""}${r.note ? `<div class="mf-row-sub text-slate-500">Staff note: ${esc(r.note)}</div>` : ""}</div>
          <div class="font-mono text-white font-semibold shrink-0">${money(r.rate)} <span class="text-[12px] text-slate-400 font-sans font-normal">${esc((UNITS.find(u => u[0] === r.unit) || ["", ""])[1])}</span></div></div>`).join("");
    }).join("");
    const f = (key, label, val, type = "text", ph = "") => field([key, label, type, ph], val);
    $("workspace_st_settings").innerHTML = `
      ${pageHead("Services & settings", "Your studio services with descriptions and rates, used in quotations, plus the details printed on studio PDFs", `<button type="button" class="mf-btn mf-btn-primary" onclick="mfStRate()">+ Add service</button>`)}
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Services &amp; rates</div><span class="mf-card-meta">${(state.stRates || []).length} services</span></div>
          ${byType || `<div class="mf-empty"><b>No rates yet</b>Add your standard rates once (per hour, per episode, per song…). Quotations then fill in with one tap.</div>`}</div>
        <div class="mf-card p-4 sm:p-5 space-y-4 ${admin ? "" : "opacity-60 pointer-events-none"}">
          <div class="mf-card-title">Studio business details ${admin ? "" : "(admin only)"}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${f("b_name", "Business name", B.name)}${f("b_gstin", "GSTIN", B.gstin, "text", "Studio GSTIN")}
            ${f("b_phone", "Phone", B.phone)}${f("b_email", "Email", B.email)}
            ${f("b_web", "Website", B.web)}${f("b_pos", "Place of supply", B.placeOfSupply)}
            <div class="sm:col-span-2">${field(["b_address", "Address (one line per row)", "textarea"], (B.address || []).join("\n"))}</div>
            <div class="sm:col-span-2">${f("b_tagline", "Tagline", B.tagline)}</div>
          </div>
          <div class="mf-card-title pt-1">Bank &amp; UPI (printed on the PDF with a pay QR)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${f("k_bank", "Bank", k.bank)}${f("k_branch", "Branch", k.branch)}${f("k_accName", "Account name", k.accName)}${f("k_accNo", "Account number", k.accNo)}${f("k_ifsc", "IFSC", k.ifsc)}${f("k_upi", "UPI ID", k.upi)}
          </div>
          <div class="mf-card-title pt-1">Rooms, team &amp; numbering</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">${f("rooms", "Rooms (comma separated)", st.rooms.join(", "))}</div>
            ${f("engineers", "Engineers (comma separated)", st.engineers.join(", "))}${f("defaultArtistRate", "Default artist rate (₹ per edited hour)", st.defaultArtistRate || 500, "number")}${f("promoRate", "Promo rate (₹ per promo, 0 = not paid separately)", st.promoRate || 0, "number")}${f("promoPayFrom", "Promos paid from (month, e.g. 2026-10)", st.promoPayFrom || "")}${f("reportTimeOffice", "Daily report due: enquiry desk (24 h, e.g. 18:00)", st.reportTimeOffice || "18:00")}${f("reportTimeEngineer", "Daily report due: engineers (e.g. 19:00)", st.reportTimeEngineer || "19:00")}${f("pratilipiBillRate", "Pratilipi bill rate (₹ per finished hour)", st.pratilipiBillRate || "", "number")}${f("pratilipiPromoBillRate", "Pratilipi bill rate (₹ per promo)", st.pratilipiPromoBillRate || "", "number")}
            <div class="sm:col-span-2">${field(["artistDirectory", "Voice artists — one per line: Name | phone | UPI ID", "textarea", "Arun | 9846000000 | arun@okaxis"], artistDirectory().map(a => [a.name, a.phone || "", a.upi || ""].join(" | ").replace(/( \| )+$/, "")).join("\n"))}</div>
            ${f("quotePrefix", "Quote number prefix", st.quotePrefix)}
          </div>
          <div class="flex justify-end"><button type="button" class="mf-btn mf-btn-primary" onclick="mfStSaveSettings()">Save settings</button></div>
        </div>
      </div>
      ${admin && typeof window.mfStudioSheetCard === "function" ? window.mfStudioSheetCard() : ""}
      ${admin ? importCard() : ""}`;
  }

  // -----------------------------------------------------------------------
  // STUDIO TODAY
  // -----------------------------------------------------------------------
  const ST_SCOPE_KEY = "mf_studio_today_scope_v1";
  const stScope = () => { try { return localStorage.getItem(ST_SCOPE_KEY) || "mine"; } catch { return "mine"; } };
  window.mfStScope = function (s) { try { localStorage.setItem(ST_SCOPE_KEY, s); } catch {} renderToday(); };
  const mineE = (e) => stScope() === "all" || !e.owner || e.owner === me();
  const mineP = (p) => stScope() === "all" || isAdminUser() || [p.engineer, p.qcBy, p.createdBy].includes(me()) || (p.units || []).some(u => u.assignee === me());
  function stFollowUps() { const t = today(); return (state.stEnquiries || []).filter(e => OPEN_ENQ(e) && e.nextFollowUp && e.nextFollowUp <= t && mineE(e)).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp)); }
  function stTodayCount() {
    const t = today();
    const sessions = (state.stBookings || []).filter(b => b.dateIso === t && b.status !== "Cancelled" && (stScope() === "all" || isAdminUser() || b.engineer === me())).length;
    return stFollowUps().length + sessions;
  }

  function renderToday() {
    const t = today(), sc = stScope();
    const fu = stFollowUps();
    const sess = (state.stBookings || []).filter(b => (b.dateIso === t || b.dateIso === addDays(t, 1)) && b.status !== "Cancelled" && (sc === "all" || isAdminUser() || b.engineer === me())).sort((a, b) => (a.dateIso + a.start).localeCompare(b.dateIso + b.start));
    const active = (state.stProjects || []).filter(p => !["Delivered", "Closed"].includes(p.stage) && mineP(p));
    const dueSoon = active.filter(p => p.dueDate && p.dueDate <= addDays(t, 7)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const qc = [];
    (state.stProjects || []).filter(mineP).forEach(p => (p.units || []).forEach(u => { if (u.status === "QC") qc.push({ p, u }); }));
    const outstanding = (state.stProjects || []).reduce((s, p) => s + Math.max(0, (p.value || 0) - paidFor(p)), 0);
    const openE = (state.stEnquiries || []).filter(e => OPEN_ENQ(e) && mineE(e));
    const hr = new Date().getHours();
    const kpi = (label, val, foot, color, tab) => `<button type="button" class="mf-kpi" onclick="switchWorkspaceTab('${tab}')"><div class="mf-kpi-label"><span class="mf-kpi-dot" style="background:rgb(var(--${color}))"></span>${label}</div><div class="mf-kpi-value">${val}</div><div class="mf-kpi-foot">${foot}</div></button>`;
    const sum = [fu.length ? `${fu.length} follow-up${fu.length > 1 ? "s" : ""} due` : "", sess.filter(b => b.dateIso === t).length ? `${sess.filter(b => b.dateIso === t).length} session${sess.filter(b => b.dateIso === t).length > 1 ? "s" : ""} today` : "", dueSoon.length ? `${dueSoon.length} deadline${dueSoon.length > 1 ? "s" : ""} this week` : ""].filter(Boolean).join(" · ");
    $("workspace_st_today").innerHTML = `
      <div class="mf-hero">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div><div class="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-pink-200/80">${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · Studio</div>
            <h2 class="mf-hero-title mt-1">${hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening"}, ${esc(String(me()).split(" ")[0])}</h2>
            <p class="mf-hero-sub">${esc(sum || "Nothing waiting on you right now.")}</p></div>
          <div class="mf-seg"><button type="button" onclick="mfStScope('mine')" aria-pressed="${sc === "mine"}">Mine</button><button type="button" onclick="mfStScope('all')" aria-pressed="${sc === "all"}">Everyone</button></div>
        </div>
        <div class="mf-quick">
          <button type="button" class="mf-btn mf-btn-primary" onclick="mfStNewEnquiry()">+ New enquiry</button>
          <button type="button" class="mf-btn mf-btn-ghost" onclick="mfStOpenQuote()">New quote</button>
          <button type="button" class="mf-btn mf-btn-ghost" onclick="mfStNewBooking()">Book session</button>
          <button type="button" class="mf-btn mf-btn-ghost" onclick="mfOpenPalette()">Find client</button>
          ${canReport() ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="F_openReport()">Today's report</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfStNotifyOn()">Turn on reminders</button>` : ""}
        </div>
      </div>
      ${canReport() ? window.mfStReportBanner() : ""}
      ${window.mfStReportsTodayCard ? window.mfStReportsTodayCard() : ""}
      <div class="mf-kpis">
        ${kpi("Follow-ups due", fu.length, fu.filter(e => e.nextFollowUp < t).length + " overdue", "red-400", "st_enquiries")}
        ${kpi("Open enquiries", openE.length, `${openE.filter(e => e.status === "Quoted").length} quoted`, "brand-400", "st_enquiries")}
        ${kpi("Sessions today", sess.filter(b => b.dateIso === t).length, `${sess.filter(b => b.dateIso !== t).length} tomorrow`, "sky-400", "st_bookings")}
        ${kpi("Active projects", active.length, `${dueSoon.length} due this week`, "purple-400", "st_projects")}
        ${kpi("Waiting for QC", qc.length, "Episodes / songs", "amber-400", "st_projects")}
        ${kpi("Outstanding", money(outstanding), "To collect", "emerald-400", "st_payments")}
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start">
        <div class="xl:col-span-3 flex flex-col gap-5">
          <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-brand-500"></span>Follow-ups due</div><span class="mf-card-meta">${fu.length || ""}</span></div>
            ${fu.length ? fu.slice(0, 30).map(e => enquiryRow(e, true)).join("") : `<div class="mf-empty"><b>All caught up</b>No studio follow-ups due today.</div>`}</div>
          <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-purple-400"></span>Deadlines in the next 7 days</div><button type="button" class="mf-card-meta hover:text-white" onclick="switchWorkspaceTab('st_projects')">Projects →</button></div>
            ${dueSoon.length ? dueSoon.map(p => { const late = p.dueDate < t; const n = (p.units || []).length; return `<div class="mf-row"><div class="mf-row-main" onclick="mfStOpenProject('${p.id}')"><div class="flex items-center gap-2 flex-wrap"><span class="mf-row-title">${esc(p.title)}</span>${typeTag(p.workType)}${late ? tag("Late", "red") : tag(fmtDate(p.dueDate), "amber")}</div><div class="mf-row-sub">${esc(p.client)} · ${esc(p.stage)}${n ? ` · ${unitsDone(p)}/${n} done` : ""}${p.engineer ? " · " + esc(p.engineer) : ""}</div></div><div class="mf-acts"><button type="button" class="mf-act mf-act-wa" title="WhatsApp update" onclick="mfStProjectWA('${p.id}')">${ICON_WA}</button></div></div>`; }).join("") : `<div class="mf-empty">No deadlines this week.</div>`}</div>
        </div>
        <div class="xl:col-span-2 flex flex-col gap-5">
          <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-sky-400"></span>Sessions today &amp; tomorrow</div><button type="button" class="mf-card-meta hover:text-white" onclick="switchWorkspaceTab('st_bookings')">Calendar →</button></div>
            ${sess.length ? sess.map(b => `<div class="mf-row"><div class="mf-row-main" onclick="mfStNewBooking('${b.id}')"><div class="flex items-center gap-2"><span class="mf-row-title">${b.dateIso === t ? "" : "Tomorrow · "}${esc(b.start)}–${esc(b.end)}</span>${b.status === "Tentative" ? tag("Tentative", "amber") : ""}</div><div class="mf-row-sub">${esc(b.room)}${b.engineer ? " · " + esc(b.engineer) : ""} · ${esc(b.client || b.purpose || "")}</div></div></div>`).join("") : `<div class="mf-empty">No sessions booked.</div>`}</div>
          <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-amber-400"></span>Waiting for QC</div><span class="mf-card-meta">${qc.length || ""}</span></div>
            ${qc.length ? qc.slice(0, 12).map(({ p, u }) => `<div class="mf-row"><div class="mf-row-main" onclick="mfStOpenProject('${p.id}')"><div class="mf-row-title">${esc(u.name)} · ${esc(p.title)}</div><div class="mf-row-sub">${esc(p.client)}${u.assignee ? " · " + esc(u.assignee) : ""}${p.qcBy ? " · QC: " + esc(p.qcBy) : ""}</div></div></div>`).join("") : `<div class="mf-empty">Nothing waiting for QC.</div>`}</div>
        </div>
      </div>`;
  }

  // -----------------------------------------------------------------------
  // OWNER OVERVIEW (admin) — Systems + Studio side by side
  // -----------------------------------------------------------------------
  function renderOverview() {
    if (!isAdminUser()) { $("workspace_overview").innerHTML = `<div class="mf-card"><div class="mf-empty">Only admins can see the owner overview.</div></div>`; return; }
    const t = today(), month = t.slice(0, 7);
    const sysOpen = (state.enquiries || []).filter(e => !["Closed", "Won / Billed", "Lost"].includes(e.status));
    const sysOver = sysOpen.filter(e => e.nextFollowUp && e.nextFollowUp < t);
    const sysQ = (state.savedQuotes || []).filter(q => String(q.quoteDate || "").startsWith(month));
    const sysWon = (state.enquiries || []).filter(e => e.status === "Won / Billed" && String(e.dateIso || "").startsWith(month)).length;
    const builds = (state.buildOrders || []).filter(b => b.stage !== "Delivered");
    const srv = (state.serviceTickets || []).filter(x => x.status !== "Delivered / Closed");
    const cashIn = (state.storeCash || []).filter(c => c.type === "CASH_IN" && String(c.dateIso || "").startsWith(month)).reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const stOpen = (state.stEnquiries || []).filter(OPEN_ENQ);
    const stOver = stOpen.filter(e => e.nextFollowUp && e.nextFollowUp < t);
    const stQ = (state.stQuotes || []).filter(q => String(q.dateIso || "").startsWith(month));
    const stAct = (state.stProjects || []).filter(p => !["Delivered", "Closed"].includes(p.stage));
    const stLate = stAct.filter(p => p.dueDate && p.dueDate < t);
    const stRecv = (state.stPayments || []).filter(x => String(x.dateIso || "").startsWith(month)).reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const stDue = (state.stProjects || []).reduce((s, p) => s + Math.max(0, (p.value || 0) - paidFor(p)), 0);
    const stat = (label, val, foot, tab, warn) => `<button type="button" class="mf-kpi" onclick="${tab}"><div class="mf-kpi-label">${label}</div><div class="mf-kpi-value ${warn ? "!text-red-300" : ""}">${val}</div><div class="mf-kpi-foot">${foot}</div></button>`;
    const people = getActiveUsersList().map(u => {
      const n = u.displayName;
      const sysF = sysOpen.filter(e => e.owner === n && e.nextFollowUp && e.nextFollowUp < t).length;
      const stF = stOpen.filter(e => e.owner === n && e.nextFollowUp && e.nextFollowUp < t).length;
      const q = sysQ.filter(x => x.createdBy === n).length + stQ.filter(x => x.createdBy === n).length;
      const work = builds.filter(b => b.assignedTech === n).length + srv.filter(x => x.assignedTo === n || String(x.assignedTo || "").startsWith(n)).length + stAct.filter(p => p.engineer === n || p.qcBy === n).length;
      return { n, plat: mfUserPlatform(u), sysF, stF, q, work };
    });
    $("workspace_overview").innerHTML = `
      ${pageHead("Owner overview", new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" }) + " · both businesses", "")}
      <div class="mf-card p-4 sm:p-5"><div class="flex items-center justify-between mb-3"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-sky-400"></span>Systems store</div><button type="button" class="mf-card-meta hover:text-white" onclick="mfSetPlatform('systems')">Open →</button></div>
        <div class="mf-kpis">
          ${stat("Open leads", sysOpen.length, `${sysOver.length} follow-ups overdue`, "mfSetPlatform('systems',false);switchWorkspaceTab('enquiries')", sysOver.length > 5)}
          ${stat("Quotes this month", sysQ.length, money(sysQ.reduce((s, q) => s + (q.totalFinal || 0), 0)) + " quoted", "mfSetPlatform('systems',false);switchWorkspaceTab('quotations')")}
          ${stat("Won this month", sysWon, "Leads marked Won / Billed", "mfSetPlatform('systems',false);switchWorkspaceTab('enquiries')")}
          ${stat("Builds in progress", builds.length, `${builds.filter(b => b.stage === "Awaiting Parts").length} awaiting parts`, "mfSetPlatform('systems',false);switchWorkspaceTab('builds')")}
          ${stat("Service jobs open", srv.length, `${srv.filter(x => x.status === "Ready for Pickup").length} ready for pickup`, "mfSetPlatform('systems',false);switchWorkspaceTab('service')")}
          ${stat("Store cash in", money(cashIn), "This month", "mfSetPlatform('systems',false);switchWorkspaceTab('reports')")}
        </div></div>
      <div class="mf-card p-4 sm:p-5"><div class="flex items-center justify-between mb-3"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-brand-500"></span>Studio</div><button type="button" class="mf-card-meta hover:text-white" onclick="mfSetPlatform('studio')">Open →</button></div>
        <div class="mf-kpis">
          ${stat("Open enquiries", stOpen.length, `${stOver.length} follow-ups overdue`, "mfSetPlatform('studio',false);switchWorkspaceTab('st_enquiries')", stOver.length > 5)}
          ${stat("Quotes this month", stQ.length, money(stQ.reduce((s, q) => s + (q.total || 0), 0)) + " quoted", "mfSetPlatform('studio',false);switchWorkspaceTab('st_quotes')")}
          ${stat("Active projects", stAct.length, `${stLate.length} late`, "mfSetPlatform('studio',false);switchWorkspaceTab('st_projects')", stLate.length > 0)}
          ${(() => { const owed = artistNames().reduce((s, n) => s + Math.max(0, balanceFor(n)), 0); return stat("Artists to pay", money(owed), `${fmtHours(artistNames().reduce((s, n) => s + earningsFor(n, month).sec, 0)) || "0"} final audio this month`, "mfSetPlatform('studio',false);switchWorkspaceTab('st_artistpay')", false); })()}
          ${stat("Received", money(stRecv), "This month", "mfSetPlatform('studio',false);switchWorkspaceTab('st_payments')")}
          ${stat("Outstanding", money(stDue), "To collect", "mfSetPlatform('studio',false);switchWorkspaceTab('st_payments')", stDue > 0)}
        </div></div>
      <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Team</div><span class="mf-card-meta">Overdue follow-ups, quotes this month, open work</span></div>
        <div class="overflow-x-auto"><table class="w-full text-[13px]"><thead><tr class="text-left text-[11.5px] uppercase tracking-wide text-slate-400"><th class="px-4 py-2.5">Person</th><th class="px-3">Works on</th><th class="px-3 text-right">Overdue (store)</th><th class="px-3 text-right">Overdue (studio)</th><th class="px-3 text-right">Quotes</th><th class="px-4 text-right">Open work</th></tr></thead>
        <tbody>${people.map(p => `<tr class="border-t border-line"><td class="px-4 py-2.5 font-semibold text-white">${esc(p.n)}</td><td class="px-3 text-slate-300">${p.plat === "both" ? "Both" : p.plat === "studio" ? "Studio" : "Systems"}</td><td class="px-3 text-right font-mono ${p.sysF ? "text-red-300" : "text-slate-400"}">${p.sysF}</td><td class="px-3 text-right font-mono ${p.stF ? "text-red-300" : "text-slate-400"}">${p.stF}</td><td class="px-3 text-right font-mono">${p.q}</td><td class="px-4 text-right font-mono">${p.work}</td></tr>`).join("")}</tbody></table></div></div>`;
  }

  // -----------------------------------------------------------------------
  // v5.2 STUDIO TEAM: roles, episode log, artist attendance, artist pay
  // -----------------------------------------------------------------------
  const STUDIO_ROLE_LABEL = { admin: "Admin", manager: "Studio manager", office: "Office admin", engineer: "Audio engineer", artist: "Voice artist", accounts: "Accounts", none: "" };
  function stRole() {
    if (!currentUser) return "none";
    if (isAdminUser()) return "admin";
    const u = getAllTeamUsersMap()[currentUser.username] || currentUser;
    if (u.studioRole && u.studioRole !== "none") return u.studioRole;
    // v5.5: given studio modules but no studio role → full use of those modules
    if (Array.isArray(u.modules) && u.modules.some(m => String(m).startsWith("st_"))) return "manager";
    return mfUserPlatform(u) !== "systems" ? "office" : "none";
  }
  window.mfStudioRole = stRole;
  const ROLE_TABS = {
    admin: "*", manager: "*",
    office: ["st_today", "st_enquiries", "st_report", "st_quotes", "st_projects", "st_bookings", "st_sessions", "st_payments"],
    engineer: ["st_today", "st_report", "st_worklog", "st_projects", "st_bookings", "st_sessions"],
    artist: ["st_mywork"],
    accounts: ["st_artistpay", "st_pratilipi", "st_report", "st_worklog", "st_sessions", "st_payments", "st_projects"],
    none: []
  };
  const ROLE_HOME = { artist: "st_mywork", accounts: "st_artistpay" };
  function canTab(t) {
    // v5.5: a chosen module list decides the pages; otherwise the studio role does
    const m = typeof window.mfModuleList === "function" ? window.mfModuleList() : null;
    if (m) return m.includes(t);
    const r = ROLE_TABS[stRole()] || []; return r === "*" || r.includes(t);
  }
  const stHome = () => {
    const h = ROLE_HOME[stRole()] || "st_today";
    if (canTab(h)) return h;
    return ["st_today", "st_enquiries", "st_projects", "st_bookings", "st_sessions", "st_quotes", "st_payments", "st_artistpay", "st_pratilipi", "st_report", "st_worklog", "st_mywork", "st_settings"].find(canTab) || h;
  };
  const canMoney = () => ["admin", "manager", "accounts", "office"].includes(stRole());
  const canArtistPay = () => ["admin", "manager", "accounts"].includes(stRole());
  const canAllLogs = () => ["admin", "manager", "accounts", "office"].includes(stRole());
  const canQc = () => ["admin", "manager"].includes(stRole());
  const canEpisodeLog = () => ["admin", "manager", "engineer", "office"].includes(stRole());
  const canSettings = () => ["admin", "manager"].includes(stRole());

  function artistDirectory() {
    const st = S();
    const raw = st.artistDirectory;
    const dir = (Array.isArray(raw) ? raw : String(raw || "").split("\n").map(l => { const [name, phone, upi] = l.split("|").map(x => (x || "").trim()); return { name, phone, upi }; }))
      .filter(a => a && typeof a.name === "string" && a.name.trim()).map(a => ({ name: String(a.name).trim(), phone: a.phone ? String(a.phone) : "", upi: a.upi ? String(a.upi) : "", username: a.username }));
    const names = new Set(dir.map(a => a.name));
    (Array.isArray(st.artists) ? st.artists : String(st.artists || "").split(",").map(x => x.trim())).forEach(n => { if (n && !names.has(n)) { dir.push({ name: n }); names.add(n); } });
    getActiveUsersList().filter(u => u.studioRole === "artist").forEach(u => {
      const pd = u.payDetails || {};
      const ex = dir.find(a => a.name === u.displayName);
      if (ex) { ex.username = u.username; if (!ex.upi && pd.upi) ex.upi = pd.upi; ex.pay = pd; }
      else { dir.push({ name: u.displayName, username: u.username, upi: pd.upi || "", pay: pd }); names.add(u.displayName); }
    });
    return dir;
  }
  const artistNames = () => artistDirectory().map(a => a.name);
  const artistInfo = (name) => artistDirectory().find(a => a.name === name) || { name };

  // durations: "22:30" = 22 min 30 s · "1:02:30" · "22.5" = 22.5 min
  function parseDur(v) {
    v = String(v ?? "").trim();
    if (!v) return 0;
    if (/^\d+(\.\d+)?$/.test(v)) return Math.round(parseFloat(v) * 60);
    const p = v.split(":").map(x => parseInt(x, 10) || 0);
    if (p.length === 2) return p[0] * 60 + p[1];
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    return 0;
  }
  function fmtDur(sec) {
    sec = Math.round(Number(sec) || 0);
    if (!sec) return "";
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  }
  function fmtHours(sec) {
    if (!(Number(sec) > 0)) return "";
    const h = (Number(sec) || 0) / 3600;
    return h >= 1 ? `${h.toFixed(2)} h` : `${Math.round(h * 60)} min`;
  }
  function voicesToText(u) {
    return voicesOf(u).map(v => v.sec ? `${v.name} ${fmtDur(v.sec)}` : v.name).join(", ");
  }
  function parseVoices(txt) {
    return String(txt || "").split(",").map(s => s.trim()).filter(Boolean).map(s => {
      const m = s.match(/^(.*?)\s+(\d+(?::\d{1,2}){0,2}(?:\.\d+)?)$/);
      return m ? { name: m[1].trim(), sec: parseDur(m[2]) } : { name: s, sec: 0 };
    });
  }
  function voicesOf(u) {
    return (Array.isArray(u && u.voices) ? u.voices : parseVoices(u && u.voices)).filter(v => v && typeof v.name === "string" && v.name).map(v => ({ name: v.name, sec: Number(v.sec) || 0 }));
  }
  function voiceShares(u) {
    const vs = voicesOf(u);
    if (!vs.length) return [];
    const known = vs.filter(v => v.sec > 0).reduce((s, v) => s + v.sec, 0);
    const open = vs.filter(v => !(v.sec > 0));
    const rest = Math.max(0, (Number(u.durSec) || 0) - known);
    return vs.map(v => ({ name: v.name, sec: v.sec > 0 ? v.sec : (open.length ? rest / open.length : 0) }));
  }
  const unitCounts = (p, u) => (Number(u.durSec) || 0) > 0 && (!p.payAfterQC || u.qcOk || u.status === "Delivered");
  const artistRate = (p, name) => Number((p.artistRates || {})[name]) || Number(p.artistRate) || Number(S().defaultArtistRate) || 500;

  // Everything an artist has earned, from the engineers' episode data
  // Artist pay comes from either the recording log (output per session, like the artist
  // recording sheets) or the episode log (per-episode durations). Chosen per project.
  // "auto" (default): the recording log if this book has recordings logged, otherwise the episode log.
  const payBasisOf = (p) => {
    if (p.payBasis === "recording" || p.payBasis === "episodes") return p.payBasis;
    return (state.stWorkLogs || []).some(l => l.kind === "recording" && !l.promo && l.projectId === p.id) ? "recording" : "episodes";
  };
  const recordingsOf = (name, projectId, monthKey) => (state.stWorkLogs || []).filter(l => l.kind === "recording" && l.person === name && (!projectId || l.projectId === projectId) && (!monthKey || String(l.dateIso || "").startsWith(monthKey)));
  // Pay like the Pratilipi sheet: whole minutes × (rate ÷ 60), rounded down.
  const payForSec = (sec, rate) => Math.floor(Math.floor((Number(sec) || 0) / 60) * (Number(rate) || 0) / 60);
  window.mfStPayForSec = payForSec;
  const entryAmount = (l, rate) => (l.payAmount !== undefined && l.payAmount !== null && l.payAmount !== "") ? Math.round(Number(l.payAmount) || 0) : payForSec(l.durSec, rate);
  // v5.6: the month-end figures (summary rows) replace the day-by-day log for that
  // artist, book and month, so nothing is paid twice. Without month-end figures the
  // daily log gives a running total.
  function payableRecs(list) {
    const key = (l) => `${String(l.dateIso || "").slice(0, 7)}|${l.promo ? "promo" : (l.projectId || "")}`;
    const finals = new Set(list.filter(l => l.summaryRow).map(key));
    return list.filter(l => !l.noPay && (l.summaryRow || !finals.has(key(l))));
  }
  const promoPaid = (l) => { const from = S().promoPayFrom || ""; return !from || String(l.dateIso || "").slice(0, 7) >= from; };
  function earningsFor(name, monthKey) {
    const rows = []; let sec = 0, amount = 0, pendingSec = 0;
    const allRecs = recordingsOf(name, "", monthKey);
    const payRecs = payableRecs(allRecs);
    (state.stProjects || []).forEach(p => {
      if (payBasisOf(p) === "recording") {
        const ents = payRecs.filter(l => !l.promo && l.projectId === p.id);
        if (!ents.length) return;
        const rate = artistRate(p, name);
        const s = ents.reduce((a, l) => a + (Number(l.durSec) || 0), 0);
        const amt = ents.reduce((a, l) => a + entryAmount(l, rate), 0);
        rows.push({ p, units: [], entries: ents.slice().sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso))), sec: s, rate, amount: amt });
        sec += s; amount += amt;
        return;
      }
      const units = [];
      (p.units || []).forEach(u => {
        if (monthKey && !String(u.editedOn || "").startsWith(monthKey)) return;
        const share = voiceShares(u).find(v => v.name === name);
        if (!share || !share.sec) return;
        if (unitCounts(p, u)) units.push({ u, sec: share.sec });
        else if ((Number(u.durSec) || 0) > 0) pendingSec += share.sec;
      });
      if (!units.length) return;
      const s = units.reduce((a, x) => a + x.sec, 0), rate = artistRate(p, name);
      const amt = Math.round(s / 3600 * rate);
      rows.push({ p, units, sec: s, rate, amount: amt });
      sec += s; amount += amt;
    });
    // Promos: counted for the monthly report; paid only if a promo rate is set.
    const promos = payRecs.filter(l => l.promo);
    const promoCount = promos.reduce((a, l) => a + (Number(l.promoCount) || 0), 0);
    const promoSec = promos.reduce((a, l) => a + (Number(l.durSec) || 0), 0);
    const promoRate = Number(S().promoRate) || 0;
    const paidPromos = promos.filter(promoPaid);
    const paidCount = paidPromos.reduce((a, l) => a + (Number(l.promoCount) || 0), 0);
    if (paidCount && promoRate) {
      const amt = paidPromos.reduce((a, l) => a + ((l.payAmount !== undefined && l.payAmount !== null && l.payAmount !== "") ? Math.round(Number(l.payAmount) || 0) : (Number(l.promoCount) || 0) * promoRate), 0);
      rows.push({ p: { title: "Promos", client: "" }, units: [], entries: paidPromos, sec: 0, rate: promoRate, amount: amt, promo: true }); amount += amt;
    }
    return { rows, sec, amount, pendingSec, promoCount, promoSec };
  }
  // A payout counts for the month it was paid for (or, if not set, the month it was paid in).
  const payMonthOf = (x) => x.forMonth || String(x.dateIso || "").slice(0, 7);
  const payoutsFor = (name, monthKey) => (state.stArtistPayouts || []).filter(x => x.artist === name && (!monthKey || payMonthOf(x) === monthKey));
  const paidTo = (name, monthKey) => payoutsFor(name, monthKey).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const balanceFor = (name) => earningsFor(name).amount - paidTo(name);

  function logEntry(entry) {
    state.stWorkLogs = state.stWorkLogs || [];
    state.stWorkLogs.unshift({ id: nid("stl"), createdBy: me(), createdAt: Date.now(), updatedAt: Date.now(), ...entry });
  }
  // Episode numbers inside "21-28", "01 - 28", "4, 6"
  function epNums(txt) {
    const out = [];
    String(txt || "").split(/[,;]/).forEach(part => {
      const m = part.match(/(\d+)\s*[-–to]+\s*(\d+)/i);
      if (m) { const a = +m[1], b = +m[2]; if (b >= a && b - a < 2000) for (let i = a; i <= b; i++) out.push(i); }
      else { const n = part.match(/\d+/); if (n) out.push(+n[0]); }
    });
    return out;
  }
  function episodeSpan(entries) {
    const nums = entries.flatMap(l => epNums(l.unitsText));
    if (!nums.length) return entries.map(l => l.unitsText).filter(Boolean).join(", ");
    return `${Math.min(...nums)}–${Math.max(...nums)}`;
  }
  function rowTags(r) {
    if (r.entries) return r.entries.map(l => `<span class="mf-tag mf-tag-slate" title="${esc(l.createdBy || "")}">${esc(fmtDate(l.dateIso))} · ${l.promo ? `${esc(l.promoCount || 0)} promo${l.promoCount == 1 ? "" : "s"}` : `Ep ${esc(l.unitsText || "?")}`}${l.durSec ? " · " + fmtDur(l.durSec) : ""}${l.summaryRow ? " · monthly total" : ""}</span>`).join("");
    return r.units.map(x => `<span class="mf-tag mf-tag-slate" title="${esc(x.u.editedBy || "")} · ${esc(x.u.editedOn || "")}">${esc(x.u.name)} · ${fmtDur(x.sec)}</span>`).join("");
  }
  function rangesText(names) {
    // "Episode 11, Episode 12, Episode 13" -> "Episode 11–13"
    const nums = names.map(n => { const m = String(n).match(/^(.*?)(\d+)\s*$/); return m ? [m[1], Number(m[2])] : null; });
    if (nums.some(x => !x) || new Set(nums.map(x => x[0])).size > 1) return names.join(", ");
    const pre = nums[0][0]; const ns = nums.map(x => x[1]).sort((a, b) => a - b);
    const out = []; let a = ns[0], b = ns[0];
    for (let i = 1; i <= ns.length; i++) { if (ns[i] === b + 1) b = ns[i]; else { out.push(a === b ? `${a}` : `${a}–${b}`); a = b = ns[i]; } }
    return pre + out.join(", ");
  }

  // ----- Episode log (engineers) ----------------------------------------
  let elog = null;
  window.mfStEpisodeLog = function (projectId, filter) {
    const p = state.stProjects.find(x => x.id === projectId);
    if (!p) return;
    if (!canEpisodeLog()) { showToast("Only engineers and the manager can log episodes.", "amber"); return; }
    const t = TYPES[p.workType] || TYPES.audio_series;
    elog = { id: p.id, filter: filter || "open", units: JSON.parse(JSON.stringify(Array.isArray(p.units) ? p.units : [])).map(u => ({ ...u, voices: voicesOf(u) })) };
    const qc = canQc();
    const rows = () => elog.units.map((u, i) => ({ u, i })).filter(({ u }) => elog.filter === "all" || u.status !== "Delivered" || !u.durSec).map(({ u, i }) => `
      <div class="grid grid-cols-12 gap-2 items-center py-2 border-t border-line first:border-t-0">
        <div class="col-span-12 sm:col-span-2 text-[13px] font-semibold text-white">${esc(u.name)}${u.editedBy ? `<div class="text-[11px] font-normal text-slate-500">${esc(u.editedBy)} · ${fmtDate(u.editedOn)}</div>` : ""}</div>
        <input list="mfStArtistList" value="${esc(voicesToText(u))}" onchange="mfStEL(${i},'voices',this.value)" placeholder="Voice artist(s): Arun, or Arun 12:30, Divya 9:40" class="col-span-12 sm:col-span-4 bg-inset border border-line rounded-lg px-2.5 py-1.5 text-[13px] text-white">
        <input value="${esc(fmtDur(u.durSec))}" onchange="mfStEL(${i},'dur',this.value)" placeholder="mm:ss" title="Final edited duration" class="col-span-4 sm:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[13px] text-white text-center font-mono">
        <select onchange="mfStEL(${i},'status',this.value)" class="col-span-5 sm:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12.5px] font-semibold ${u.status === "Delivered" ? "text-emerald-300" : "text-slate-200"}">${t.stages.map(s => `<option ${s === u.status ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
        <label class="col-span-3 sm:col-span-2 flex items-center gap-1.5 text-[12.5px] ${qc ? "text-slate-200 cursor-pointer" : "text-slate-500"}" title="${qc ? "QC passed" : "Only the manager can tick QC"}">
          <input type="checkbox" ${u.qcOk ? "checked" : ""} ${qc ? "" : "disabled"} onchange="mfStEL(${i},'qc',this.checked)" class="w-4 h-4 accent-pink-600"> QC ok</label>
      </div>`).join("") || `<div class="py-6 text-center text-[13px] text-slate-400">Every ${esc(t.unit.toLowerCase())} is finished. Switch to "All" to edit older ones.</div>`;
    const done = elog.units.filter(u => u.durSec > 0).length;
    modal(`${esc(t.unit)} log · ${esc(p.title)}`, `
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <p class="text-[13px] text-slate-400">For each ${esc(t.unit.toLowerCase())}: who voiced it and the <b class="text-slate-200">final edited duration</b>. Artist pay is worked out from this.${p.payAfterQC ? " This project pays only after QC." : ""}</p>
        <div class="mf-seg"><button type="button" aria-pressed="${elog.filter === "open"}" onclick="mfStELFilter('open')">Not finished</button><button type="button" aria-pressed="${elog.filter === "all"}" onclick="mfStELFilter('all')">All ${elog.units.length}</button></div>
      </div>
      <datalist id="mfStArtistList">${artistNames().map(n => `<option value="${esc(n)}">`).join("")}</datalist>
      <div class="hidden sm:grid grid-cols-12 gap-2 pb-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-slate-400"><div class="col-span-2">${esc(t.unit)}</div><div class="col-span-4">Voice artist(s)</div><div class="col-span-2 text-center">Final duration</div><div class="col-span-2">Status</div><div class="col-span-2">QC</div></div>
      <div id="mfStELRows" class="max-h-[55vh] overflow-y-auto">${rows()}</div>
      <p class="text-[12px] text-slate-500 mt-3">${done} of ${elog.units.length} have a final duration. One artist gets the whole duration; for several, add each one's share (e.g. "Arun 12:30, Divya 9:40").</p>`,
      () => saveEpisodeLog(p), { wide: true, saveLabel: "Save log" });
    window.mfStELFilter = (f) => { elog.filter = f; $("mfStELRows").innerHTML = rows(); document.querySelectorAll("#mfStModalBody .mf-seg button").forEach((b, k) => b.setAttribute("aria-pressed", String((k === 0) === (f === "open")))); };
  };
  window.mfStEL = function (i, k, v) {
    const u = elog.units[i]; if (!u) return;
    u._touched = true;
    if (k === "voices") u.voices = parseVoices(v);
    else if (k === "dur") { u.durSec = parseDur(v); if (u.durSec && TYPES.audio_series.stages.indexOf(u.status) < 2) u.status = "Editing"; }
    else if (k === "status") u.status = v;
    else if (k === "qc") { u.qcOk = Boolean(v); u.qcBy = v ? me() : ""; }
  };
  function saveEpisodeLog(p) {
    const changed = elog.units.filter(u => u._touched);
    if (!changed.length) return true;
    for (const u of changed) {
      const sum = voicesOf(u).reduce((s, v) => s + (v.sec || 0), 0);
      if (u.durSec && sum > u.durSec + 5) { showToast(`${u.name}: the artists' shares add up to more than the final duration.`, "amber"); return false; }
    }
    const t = today();
    changed.forEach(u => { if (u.durSec > 0) { u.editedBy = u.editedBy || me(); u.editedOn = u.editedOn || t; } delete u._touched; });
    p.units = elog.units.map(u => { const c = { ...u }; delete c._touched; return c; });
    if (p.units.length && p.units.every(u => u.status === "Delivered") && !["Delivered", "Closed"].includes(p.stage)) p.stage = "Delivered";
    else if (p.stage === "Pre-production") p.stage = "In production";
    p.updatedAt = Date.now();
    const secs = changed.reduce((s, u) => s + (u.durSec || 0), 0);
    const voices = [...new Set(changed.flatMap(u => voicesOf(u).map(v => v.name)))];
    logEntry({ kind: "engineer", dateIso: t, person: me(), projectId: p.id, units: changed.map(u => u.name),
      summary: `${rangesText(changed.map(u => u.name))} · ${fmtHours(secs)} final audio${voices.length ? " · voices: " + voices.join(", ") : ""}` });
    saveAll(`Logged ${changed.length} ${(TYPES[p.workType] || TYPES.audio_series).unit.toLowerCase()}${changed.length > 1 ? "s" : ""}`);
    return true;
  }

  // ----- Artist attendance (artist logs a day) ---------------------------
  const audioProjects = () => (state.stProjects || []).filter(p => p.stage !== "Closed");
  window.mfStArtistDay = function (id, artistName) {
    const ex = id ? (state.stWorkLogs || []).find(x => x.id === id) : null;
    const isArtist = stRole() === "artist";
    const name = ex ? ex.person : (isArtist ? me() : (artistName || artistNames()[0] || ""));
    const v0 = ex || { dateIso: today(), projectId: (audioProjects()[0] || {}).id || "", units: "", hours: "", note: "" };
    modal(ex ? "Edit day" : "Log a studio day", `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${isArtist ? `<div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Artist</label><div class="px-3 py-2 rounded-xl bg-inset border border-line text-white">${esc(name)}</div></div>` : field(["person", "Voice artist", "select", artistNames()], name)}
      ${field(["dateIso", "Date", "date"], v0.dateIso)}
      ${field(["projectId", "Project", "select", [["", "— choose —"], ...audioProjects().map(p => [p.id, `${p.title} (${p.code})`])]], v0.projectId)}
      ${field(["unitsText", "Episodes voiced", "text", "e.g. 11-15 or 21, 22, 24"], v0.unitsText || "")}
      ${field(["hours", "Hours in studio", "number"], v0.hours)}
      ${field(["note", "Note", "text", "Retakes, character names…"], v0.note)}</div>
      <p class="text-[12px] text-slate-500 mt-3">This is the artist's own record of attendance. Pay is still calculated from the engineer's final edited durations.</p>`, (root) => {
      const v = readFields(root);
      const person = isArtist ? me() : v.person;
      if (!person || !v.projectId) { showToast("Choose the artist and project.", "amber"); return false; }
      const rec = { kind: "artist", person, dateIso: v.dateIso, projectId: v.projectId, unitsText: v.unitsText, hours: Number(v.hours) || 0, note: v.note,
        summary: `${v.unitsText ? "Episodes " + v.unitsText : "Studio day"}${v.hours ? ` · ${v.hours} h in studio` : ""}${v.note ? " · " + v.note : ""}` };
      if (ex) Object.assign(ex, rec, { updatedAt: Date.now() }); else logEntry(rec);
      saveAll(ex ? "Day updated" : "Day logged");
    }, { left: ex && (canAllLogs() || ex.createdBy === me()) ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelLog('${ex.id}')">Delete</button>` : "" });
  };
  window.mfStDelLog = (id) => {
    const l = (state.stWorkLogs || []).find(x => x.id === id); if (!l) return;
    if (stRole() === "artist" && !(l.selfLog && l.person === me())) return;
    if (l.fromReport) { showToast("This entry comes from a daily report. Change or remove the line in that report.", "amber"); return; }
    del("stWorkLogs", id, "log entry");
  };

  // ----- Artist payouts ---------------------------------------------------
  const PAYOUT_MODES = ["UPI", "Bank transfer", "Cash", "Cheque"];
  window.mfStPayout = function (artist, id) {
    if (!canArtistPay()) return;
    const ex = id ? state.stArtistPayouts.find(x => x.id === id) : null;
    const name = ex ? ex.artist : artist;
    const bal = balanceFor(name);
    const info = artistInfo(name);
    const forM = F.payMonth && F.payMonth !== "all" ? F.payMonth : "";
    const owedMonth = forM ? Math.max(0, earningsFor(name, forM).amount - paidTo(name, forM)) : 0;
    const v0 = ex || { amount: forM ? owedMonth : Math.max(0, bal), dateIso: today(), mode: info.upi ? "UPI" : "Bank transfer", ref: "", note: "", forMonth: forM || today().slice(0, 7) };
    modal(`Pay ${esc(name)}`, `<p class="text-[13px] text-slate-400 mb-3">${forM ? `Still owed for ${esc(monthTitle(forM))}: <b class="text-white">${money(owedMonth)}</b> · ` : ""}Total balance: <b class="text-white">${money(bal)}</b>${info.upi ? ` · UPI ${esc(info.upi)}` : ""}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${field(["amount", "Amount (₹)", "number"], v0.amount)}${field(["dateIso", "Date", "date"], v0.dateIso)}
      ${field(["mode", "Paid by", "select", PAYOUT_MODES], v0.mode)}${field(["ref", "Reference (UTR / cheque no.)", "text"], v0.ref)}
      ${field(["forMonth", "Payment for (month)", "select", monthList(18).map(([k, l]) => [k, l])], v0.forMonth || (F.payMonth && F.payMonth !== "all" ? F.payMonth : today().slice(0, 7)))}
      <div class="sm:col-span-2">${field(["note", "Note", "text", "e.g. November settlement, Moonlight Detective"], v0.note)}</div></div>`, (root) => {
      const v = readFields(root);
      if (!(Number(v.amount) > 0)) { showToast("Enter an amount.", "amber"); return false; }
      const rec = { artist: name, amount: Number(v.amount), dateIso: v.dateIso, mode: v.mode, ref: v.ref, note: v.note, forMonth: v.forMonth, paidBy: me() };
      if (ex) Object.assign(ex, rec, { updatedAt: Date.now() });
      else state.stArtistPayouts.unshift({ id: nid("sto"), ...rec, updatedAt: Date.now() });
      saveAll(`Paid ${money(v.amount)} to ${name}`);
    }, { left: ex ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelPayout('${ex.id}')">Delete</button>` : "" });
  };
  window.mfStDelPayout = (id) => del("stArtistPayouts", id, "payout");

  function statementHtml(name, monthKey) {
    const e = earningsFor(name, monthKey);
    const pays = payoutsFor(name, monthKey);
    const days = (state.stWorkLogs || []).filter(l => l.kind === "artist" && l.person === name && (!monthKey || String(l.dateIso).startsWith(monthKey)));
    const dayCount = new Set(days.map(d => d.dateIso)).size;
    return `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Final audio credited</div><div class="mf-kpi-value !text-[22px]">${fmtHours(e.sec) || "0"}</div><div class="mf-kpi-foot">${e.rows.reduce((s, r) => s + r.units.length, 0)} episodes</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Earned</div><div class="mf-kpi-value !text-[22px]">${money(e.amount)}</div><div class="mf-kpi-foot">${e.pendingSec ? fmtHours(e.pendingSec) + " waiting for QC" : "From engineers' log"}</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Paid</div><div class="mf-kpi-value !text-[22px]">${money(pays.reduce((s, x) => s + x.amount, 0))}</div><div class="mf-kpi-foot">${pays.length} payment${pays.length === 1 ? "" : "s"}</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Balance (all time)</div><div class="mf-kpi-value !text-[22px] ${balanceFor(name) > 0 ? "!text-amber-300" : ""}">${money(balanceFor(name))}</div><div class="mf-kpi-foot">${dayCount} studio day${dayCount === 1 ? "" : "s"} logged${monthKey ? " this period" : ""}</div></div>
      </div>
      ${e.rows.map(r => `<div class="mf-card mt-4"><div class="mf-card-head"><div class="mf-card-title">${esc(r.p.title)}</div><span class="mf-card-meta">${r.promo ? `${e.promoCount} promos × ${money(r.rate)}` : `${fmtHours(r.sec)} × ${money(r.rate)}/hour`} = <b class="text-white">${money(r.amount)}</b></span></div>
        <div class="px-4 py-2 flex flex-wrap gap-1.5">${rowTags(r)}</div></div>`).join("") || `<div class="mf-empty">No credited episodes${monthKey ? " in this period" : ""} yet.</div>`}
      ${pays.length ? `<div class="mf-card mt-4"><div class="mf-card-head"><div class="mf-card-title">Payments</div></div>${pays.map(x => `<div class="mf-row"><div class="mf-row-main" ${canArtistPay() ? `onclick="mfStPayout(${jsArg(name)}, '${x.id}')"` : ""}><div class="mf-row-title">${money(x.amount)} · ${fmtDate(x.dateIso)}</div><div class="mf-row-sub">${esc(x.mode)}${x.ref ? " · " + esc(x.ref) : ""}${x.note ? " · " + esc(x.note) : ""}</div></div></div>`).join("")}</div>` : ""}`;
  }
  window.mfStStatement = function (name) {
    modal(`Statement · ${esc(name)}`, statementHtml(name, F.payMonth === "all" ? "" : F.payMonth), () => true, {
      wide: true, saveLabel: "Close",
      left: `<div class="flex gap-2">${canArtistPay() ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="closeModal('mfStModal'); mfStPayout(${jsArg(name)})">+ Payout</button>` : ""}
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStStatementWA(${jsArg(name)})">WhatsApp statement</button>
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStStatementPdf(${jsArg(name)})">PDF</button></div>`
    });
  };
  window.mfStStatementWA = function (name) {
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    const e = earningsFor(name, mk);
    const lines = [`*Media Faktory Studio · statement for ${name}*${mk ? ` (${new Date(mk + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" })})` : ""}`, ""];
    e.rows.forEach(r => lines.push(`• ${r.p.title}: ${rangesText(r.units.map(x => x.u.name))}, ${fmtHours(r.sec)} × ${money(r.rate)}/h = *${money(r.amount)}*`));
    lines.push("", `Earned: ${money(e.amount)}`, `Paid: ${money(paidTo(name, mk))}`, `*Balance (all time): ${money(balanceFor(name))}*`);
    mfOpenWhatsApp(artistInfo(name).phone || "", lines.join("\n"));
  };
  window.mfStStatementPdf = function (name) {
    if (stRole() === "artist" && name !== me()) return;
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    const monthName = mk ? new Date(mk + "-01T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "All time";
    mfRunReportPdf(() => {
      const e = earningsFor(name, mk), pays = payoutsFor(name, mk), info = artistInfo(name), pd = info.pay || {};
      const paid = pays.reduce((s, x) => s + (Number(x.amount) || 0), 0), bal = balanceFor(name);
      const payTo = [pd.upi || info.upi ? "UPI: " + (pd.upi || info.upi) : "", pd.accNo ? `A/c ${pd.accNo} · ${pd.ifsc || ""}` : "", info.phone ? "Phone: " + info.phone : ""].filter(Boolean);
      return {
        business: S().business, title: "ARTIST STATEMENT", number: name, subtitle: monthName,
        cards: [["Voice artist", [name, info.phone || ""]], ["Pay to", payTo.length ? payTo : ["No payment details saved"]], ["Basis", ["Final edited audio × project rate per hour", e.pendingSec ? fmtHours(e.pendingSec) + " waiting for QC (not counted)" : ""]]],
        kpis: [{ label: "Final audio", value: fmtHours(e.sec) || "0 min", tone: "ink" }, { label: "Earned", value: money(e.amount), tone: "ink" }, { label: "Paid", value: money(paid), tone: "green" }, { label: "Balance (all time)", value: money(bal), tone: bal > 0 ? "amber" : "green" }],
        blocks: [
          { heading: "Credited episodes", table: { cols: [{ h: "Project", w: 2.6 }, { h: "Episodes", w: 2.6 }, { h: "Final audio", w: 1.1, align: "right" }, { h: "Rate / hour", w: 1.1, align: "right" }, { h: "Amount", w: 1.2, align: "right" }],
            rows: e.rows.map(r => [{ t: r.p.title, bold: true, sub: r.p.client || "" }, r.entries ? (r.promo ? `${e.promoCount} promos` : episodeSpan(r.entries)) : rangesText(r.units.map(x => x.u.name)), r.promo ? fmtDur(e.promoSec) : fmtHours(r.sec), money(r.rate), { t: money(r.amount), bold: true }]),
            foot: ["Total", "", fmtHours(e.sec) || "0 min", "", money(e.amount)], empty: "No credited episodes in this period." } },
          { heading: "Payments", table: { cols: [{ h: "Date", w: 1.2 }, { h: "Mode", w: 1.3 }, { h: "Reference", w: 2.4 }, { h: "Amount", w: 1.2, align: "right" }],
            rows: pays.map(x => [fmtDate(x.dateIso), x.mode || "", [x.ref, x.note].filter(Boolean).join(" · "), { t: money(x.amount), bold: true, tone: "green" }]),
            foot: ["Total paid", "", "", money(paid)], empty: "No payments in this period." } },
          { signatures: ["Artist", "Accounts"] }
        ],
        fileName: `Artist Statement_${String(name).replace(/[^\w\s.-]+/g, " ").trim()}_${monthName}_${(S().quotePrefix || "MFS")}-${(mk || today()).slice(0, 4)}.pdf`
      };
    });
  };
  window.mfStExportArtistCsv = function () {
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    const rows = [["Artist", "Project", "Episode", "Final duration (min)", "Rate per hour", "Amount", "Edited by", "Edited on", "QC"]];
    artistNames().forEach(n => earningsFor(n, mk).rows.forEach(r => {
      r.units.forEach(x => rows.push([n, r.p.title, x.u.name, (x.sec / 60).toFixed(2), r.rate, Math.round(x.sec / 3600 * r.rate), x.u.editedBy || "", x.u.editedOn || "", x.u.qcOk ? "Passed" : ""]));
      (r.entries || []).forEach(l => rows.push([n, r.p.title, l.promo ? `${l.promoCount || 0} promos` : `Ep ${l.unitsText || ""}`, ((Number(l.durSec) || 0) / 60).toFixed(2), r.rate, r.promo ? (Number(l.promoCount) || 0) * r.rate : entryAmount(l, r.rate), l.createdBy || "", l.dateIso || "", l.summaryRow ? "From monthly sheet" : ""]));
    }));
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = `Artist_Pay_${mk || "All"}.csv`;
    a.click();
  };

  F.payMonth = today().slice(0, 7);
  function monthList(n) {
    const out = [];
    for (let i = 0; i < n; i++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; out.push([k, d.toLocaleDateString("en-IN", { month: "short", year: "numeric" })]); }
    return out;
  }
  function monthOptions() {
    const out = [["all", "All time"]];
    for (let i = 0; i < 12; i++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; out.push([k, d.toLocaleDateString("en-IN", { month: "short", year: "numeric" })]); }
    return out;
  }

  function renderArtistPay() {
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    const list = artistNames().map(n => { const e = earningsFor(n, mk); return { n, e, paid: paidTo(n, mk), bal: balanceFor(n) }; });
    const tot = list.reduce((s, x) => ({ sec: s.sec + x.e.sec, earned: s.earned + x.e.amount, paid: s.paid + x.paid, bal: s.bal + x.bal }), { sec: 0, earned: 0, paid: 0, bal: 0 });
    $("workspace_st_artistpay").innerHTML = `
      ${pageHead("Artist pay", "Pratilipi month-end figures (or the recording / episode log during the month) × each audiobook's rate, plus promos", F.payView === "books" ? `${canMonthEnd() ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="switchWorkspaceTab('st_pratilipi')">Enter month-end figures →</button>` : ""}<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStBookReportCsv()">Export CSV</button><button type="button" class="mf-btn mf-btn-primary" onclick="mfStBookReportPdf()">Report PDF</button>` : `${canRecord() ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStRecording()">+ Recording</button>` : ""}<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStExportArtistCsv()">Export CSV</button>`)}
      <div class="flex flex-wrap gap-3">${chips("payView", [["artist", "By artist"], ["books", "Audiobook report (monthly)"]], F.payView)}${chips("payMonth", monthOptions(), F.payMonth)}</div>
      ${F.payView === "books" ? renderBookReport() : `
      <div class="mf-kpis">
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Final audio credited</div><div class="mf-kpi-value">${fmtHours(tot.sec) || "0"}</div><div class="mf-kpi-foot">${mk ? "This period" : "All time"}</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Earned by artists</div><div class="mf-kpi-value">${money(tot.earned)}</div><div class="mf-kpi-foot">${list.filter(x => x.e.amount).length} artists</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Paid out</div><div class="mf-kpi-value">${money(tot.paid)}</div><div class="mf-kpi-foot">${mk ? "This period" : "All time"}</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Still to pay</div><div class="mf-kpi-value ${tot.bal > 0 ? "!text-amber-300" : ""}">${money(tot.bal)}</div><div class="mf-kpi-foot">All time, all artists</div></div>
      </div>
      <div class="mf-card">${list.length ? list.map(x => `<div class="mf-row">
        <div class="mf-row-main" onclick="mfStStatement(${jsArg(x.n)})"><div class="mf-row-title">${esc(x.n)}</div>
          <div class="mf-row-sub">${fmtHours(x.e.sec) || "No"} final audio · earned ${money(x.e.amount)} · paid ${money(x.paid)}${x.e.pendingSec ? ` · ${fmtHours(x.e.pendingSec)} waiting for QC` : ""}</div></div>
        <div class="text-right shrink-0 mr-1"><div class="font-mono font-bold ${x.bal > 0 ? "text-amber-300" : x.bal < 0 ? "text-sky-300" : "text-emerald-300"}">${x.bal > 0 ? money(x.bal) : x.bal < 0 ? "Advance " + money(-x.bal) : (x.e.amount || x.paid ? "Settled" : "—")}</div><div class="text-[11px] text-slate-500">${x.bal < 0 ? "paid ahead" : "balance"}</div></div>
        <div class="mf-acts">${canArtistPay() ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStPayout(${jsArg(x.n)})">Pay</button>` : ""}
          <button type="button" class="mf-act mf-act-wa" title="WhatsApp statement" onclick="mfStStatementWA(${jsArg(x.n)})">${ICON_WA}</button></div></div>`).join("")
        : `<div class="mf-empty"><b>No voice artists yet</b>Add artists in Services &amp; settings, or create a login with the "Voice artist" studio role.</div>`}</div>`}`;
  }

  // ----- Work log timeline ------------------------------------------------
  F.logPerson = "all"; F.logKind = "all"; F.logMonth = today().slice(0, 7);
  function visibleLogs() {
    const r = stRole();
    return (state.stWorkLogs || []).filter(l => {
      if (canAllLogs()) return true;
      if (r === "artist") return l.person === me();
      if (r === "engineer") { const p = state.stProjects.find(x => x.id === l.projectId); return l.person === me() || (p && (p.engineer === me() || p.qcBy === me())); }
      return false;
    });
  }
  function renderWorkLog() {
    // v5.7 Recording log: engineers' entries (used for pay), artists' own entries (cross-check), compare
    F.logView = F.logView || "engineer";
    if (F.logMonth === undefined || F.logMonth === null || F.logMonth === "") F.logMonth = today().slice(0, 7);
    const mk = F.logMonth === "all" ? "" : F.logMonth;
    const inMonth = (l) => !mk || String(l.dateIso).startsWith(mk);
    const all = visibleLogs();
    const recs = all.filter(l => l.kind === "recording" && !l.summaryRow && inMonth(l));
    const eng = recs.filter(l => !l.selfLog), self = recs.filter(l => l.selfLog);
    const older = all.filter(l => l.kind !== "recording" && inMonth(l));
    const people = [...new Set(recs.map(l => l.person))].sort();
    const pf = (l) => F.logPerson === "all" || !F.logPerson || l.person === F.logPerson;
    const dayCards = (list) => {
      const byDay = {};
      list.filter(pf).sort((a, b) => String(b.dateIso).localeCompare(String(a.dateIso)) || (b.createdAt || 0) - (a.createdAt || 0)).forEach(l => { (byDay[l.dateIso] = byDay[l.dateIso] || []).push(l); });
      return Object.keys(byDay).length ? Object.entries(byDay).map(([d, ls]) => `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">${new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</div><span class="mf-card-meta">${ls.length} entr${ls.length === 1 ? "y" : "ies"}</span></div>
        ${ls.map(l => { const p = state.stProjects.find(x => x.id === l.projectId); const mine = canAllLogs() || l.createdBy === me();
          const click = l.fromReport ? `onclick="mfRepOpenFor(${jsArg(l.fromReport)})"` : l.kind === "recording" && (canRecord() || (l.selfLog && l.person === me())) ? `onclick="mfStRecording('${l.id}')"` : l.kind === "artist" && mine ? `onclick="mfStArtistDay('${l.id}')"` : l.kind === "engineer" && p && canEpisodeLog() ? `onclick="mfStEpisodeLog('${p.id}','all')"` : "";
          return `<div class="mf-row">
          <span class="mf-tag ${l.selfLog ? "mf-tag-amber" : l.kind === "engineer" ? "mf-tag-sky" : l.kind === "recording" ? "mf-tag-purple" : "mf-tag-amber"}">${l.selfLog ? "Artist's entry" : l.kind === "engineer" ? "Episode log" : l.kind === "recording" ? (l.promo ? "Promo" : "Recording") : "Artist day"}</span>
          <div class="mf-row-main" ${click}>
            <div class="mf-row-title">${esc(l.person)} · ${esc(p ? p.title : (l.promo ? "Promos" : "Project"))}${l.noPay && !l.selfLog ? ' <span class="text-[11px] text-slate-500 font-normal">history</span>' : ""}</div>
            <div class="mf-row-sub">${esc(l.summary || "")}${l.createdBy && l.createdBy !== l.person ? ` · ${l.fromReport ? "from " + esc(l.createdBy) + "'s daily report" : "logged by " + esc(l.createdBy)}` : ""}</div></div></div>`; }).join("")}</div>`).join("")
        : `<div class="mf-card"><div class="mf-empty"><b>Nothing ${mk ? "in " + esc(monthTitle(mk)) : "yet"}</b></div></div>`;
    };
    let body = "";
    if (F.logView === "engineer") body = `<div class="text-[12.5px] text-slate-400">These come from the engineers' daily reports and are what artist pay and the Pratilipi month-end use.</div>` + dayCards(eng);
    else if (F.logView === "artist") body = `<div class="text-[12.5px] text-slate-400">What the voice artists logged themselves. Only for cross-checking; not used for pay.</div>` + dayCards(self);
    else if (F.logView === "older") body = dayCards(older);
    else body = compareHtml(eng.filter(pf), self.filter(pf));
    $("workspace_st_worklog").innerHTML = `
      ${pageHead("Recording log", "Engineers' recording entries, and artists' own entries to cross-check", `
        ${canReport() ? `<button type="button" class="mf-btn mf-btn-primary" onclick="F_openReport()">Today's report</button>` : ""}
        ${canAllLogs() && stRole() !== "office" ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStRecording()">+ Recording entry</button>` : ""}`)}
      <div class="flex flex-wrap gap-3">
        ${chips("logView", [["engineer", "Engineers' entries", eng.length], ["artist", "Artists' entries", self.length], ["compare", "Compare"], ...(older.length ? [["older", "Other logs", older.length]] : [])], F.logView)}
        ${chips("logMonth", monthOptions(), F.logMonth)}
      </div>
      ${people.length > 1 ? chips("logPerson", [["all", "Every artist"], ...people.map(p => [p, p])], F.logPerson || "all") : ""}
      ${body}`;
  }
  // Engineers' figures against what each artist logged: per day, artist and book
  function compareHtml(eng, self) {
    const key = (l) => `${l.dateIso}|${l.person}|${l.promo ? "promo" : l.projectId}`;
    const g = {};
    const add = (l, side) => { const k = key(l); const x = g[k] = g[k] || { d: l.dateIso, person: l.person, pid: l.projectId, promo: l.promo, s: { sec: 0, eps: [], n: 0 }, a: { sec: 0, eps: [], n: 0 } }; const y = x[side]; y.sec += Number(l.durSec) || 0; y.n += Number(l.promoCount) || 0; y.eps.push(...epNumbers(l.unitsText)); };
    eng.forEach(l => add(l, "s")); self.forEach(l => add(l, "a"));
    const rows = Object.values(g).sort((a, b) => b.d.localeCompare(a.d) || a.person.localeCompare(b.person));
    const span = (eps) => eps.length ? (Math.min(...eps) === Math.max(...eps) ? String(eps[0]) : `${Math.min(...eps)}–${Math.max(...eps)}`) : "";
    const verdict = (x) => {
      if (!x.a.sec && !x.a.n) return ["Only studio", "slate"];
      if (!x.s.sec && !x.s.n) return ["Only artist", "amber"];
      const diff = Math.abs(x.s.sec - x.a.sec);
      return diff <= 60 && span(x.s.eps) === span(x.a.eps) && x.s.n === x.a.n ? ["Matches", "green"] : [`Differs${diff > 60 ? " by " + fmtDur(diff) : ""}`, "red"];
    };
    const tot = {};
    rows.forEach(x => { const t = tot[x.person] = tot[x.person] || { s: 0, a: 0, diff: 0 }; t.s += x.s.sec; t.a += x.a.sec; if (verdict(x)[1] === "red") t.diff++; });
    return `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Totals by artist</div><span class="mf-card-meta">Studio's figure is what's paid</span></div>
      ${Object.entries(tot).map(([n, t]) => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${esc(n)}</div><div class="mf-row-sub">Studio ${fmtDur(t.s) || "0"} · artist ${fmtDur(t.a) || "0"}${t.diff ? ` · ${t.diff} day(s) differ` : ""}</div></div>${tag(Math.abs(t.s - t.a) <= 60 ? "Matches" : `Off by ${fmtDur(Math.abs(t.s - t.a))}`, Math.abs(t.s - t.a) <= 60 ? "green" : "amber")}</div>`).join("") || `<div class="mf-empty">Nothing to compare yet.</div>`}</div>
      <div class="mf-card overflow-x-auto"><table class="w-full text-[13px] min-w-[720px]"><thead><tr class="text-left text-[11px] uppercase tracking-wider text-slate-500"><th class="px-3 py-2">Date</th><th class="px-3 py-2">Artist</th><th class="px-3 py-2">Book</th><th class="px-3 py-2">Studio's entry</th><th class="px-3 py-2">Artist's entry</th><th class="px-3 py-2"></th></tr></thead><tbody>
      ${rows.map(x => { const v = verdict(x); const side = (y) => y.sec || y.n ? `${x.promo ? y.n + " promos" : "Ep " + esc(span(y.eps) || "?")}${y.sec ? " · " + fmtDur(y.sec) : ""}` : `<span class="text-slate-600">—</span>`;
        return `<tr class="border-t border-line"><td class="px-3 py-2 whitespace-nowrap">${esc(fmtDate(x.d))}</td><td class="px-3 py-2">${esc(x.person)}</td><td class="px-3 py-2">${esc(x.promo ? "Promos" : bookTitle(x.pid))}</td><td class="px-3 py-2 font-mono">${side(x.s)}</td><td class="px-3 py-2 font-mono">${side(x.a)}</td><td class="px-3 py-2">${tag(v[0], v[1])}</td></tr>`; }).join("") || `<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">Nothing to compare.</td></tr>`}</tbody></table></div>`;
  }
  window.mfRepOpenFor = function (rid) {
    const r = (state.stDailyReports || []).find(x => x.id === rid); if (!r) return;
    F.repDate = r.dateIso; F.repWho = currentUser && r.username === currentUser.username ? "" : r.username; F.repTab = "mine"; repDraft = null;
    switchWorkspaceTab("st_report");
  };

  // ----- My work (voice artist's own page) --------------------------------
  function renderMyWork() {
    const name = me();
    const mk = today().slice(0, 7);
    const eAll = earningsFor(name), eMonth = earningsFor(name, mk);
    const days = (state.stWorkLogs || []).filter(l => l.kind === "artist" && l.person === name).sort((a, b) => String(b.dateIso).localeCompare(String(a.dateIso)));
    const pays = payoutsFor(name);
    $("workspace_st_mywork").innerHTML = `
      <div class="mf-hero"><div class="flex flex-wrap items-start justify-between gap-4"><div>
        <div class="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-pink-200/80">${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</div>
        <h2 class="mf-hero-title mt-1">Hi ${esc(String(name).split(" ")[0])}</h2>
        <p class="mf-hero-sub">${fmtHours(eMonth.sec) || "No"} final audio credited this month · balance ${money(eAll.amount - paidTo(name))}</p></div></div>
        <div class="mf-quick"><button type="button" class="mf-btn mf-btn-primary" onclick="mfStRecording()">+ Log my recording</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfStStatementPdf(${jsArg(me())})">My statement (PDF)</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfEditPayDetails()">My payment details</button></div></div>
      <div class="mf-kpis">
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">This month</div><div class="mf-kpi-value">${fmtHours(eMonth.sec) || "0"}</div><div class="mf-kpi-foot">${money(eMonth.amount)} earned</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">All time</div><div class="mf-kpi-value">${fmtHours(eAll.sec) || "0"}</div><div class="mf-kpi-foot">${money(eAll.amount)} earned</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Paid to you</div><div class="mf-kpi-value">${money(paidTo(name))}</div><div class="mf-kpi-foot">${pays.length} payment${pays.length === 1 ? "" : "s"}</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Balance</div><div class="mf-kpi-value ${eAll.amount - paidTo(name) > 0 ? "!text-amber-300" : ""}">${money(eAll.amount - paidTo(name))}</div><div class="mf-kpi-foot">${eAll.pendingSec ? fmtHours(eAll.pendingSec) + " waiting for QC" : "Up to date"}</div></div>
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">This month: studio vs my entries</div><span class="mf-card-meta">You're paid on the studio's figure</span></div>
          ${(() => { const recs = (state.stWorkLogs || []).filter(l => l.kind === "recording" && l.person === name && !l.summaryRow && String(l.dateIso).startsWith(mk));
            const st = recs.filter(l => !l.selfLog && !l.noPay), mine = recs.filter(l => l.selfLog);
            const a = st.reduce((x, l) => x + (Number(l.durSec) || 0), 0), b = mine.reduce((x, l) => x + (Number(l.durSec) || 0), 0);
            return `<div class="px-4 py-3 grid grid-cols-2 gap-3 text-[13px]"><div><div class="text-slate-400 text-[11.5px] uppercase">Studio's record</div><div class="text-white font-mono text-lg">${fmtDur(a) || "0"}</div><div class="text-slate-500 text-[12px]">${st.length} entries</div></div><div><div class="text-slate-400 text-[11.5px] uppercase">My entries</div><div class="text-white font-mono text-lg">${fmtDur(b) || "0"}</div><div class="text-slate-500 text-[12px]">${mine.length} entries</div></div></div>
              ${a || b ? `<div class="px-4 pb-3">${tag(Math.abs(a - b) <= 60 ? "Matches the studio" : `Differs by ${fmtDur(Math.abs(a - b))}: tell the studio manager`, Math.abs(a - b) <= 60 ? "green" : "amber")}</div>` : ""}`; })()}
          <div class="px-4 py-2.5 border-t border-line text-[12.5px] font-bold text-slate-300">Recent entries</div>
          ${(() => { const rec = (state.stWorkLogs || []).filter(l => l.kind === "recording" && l.person === name && !l.summaryRow).sort((a, b) => String(b.dateIso).localeCompare(String(a.dateIso))).slice(0, 40); return rec.length ? rec.map(l => { const p = state.stProjects.find(x => x.id === l.projectId); return `<div class="mf-row"><span class="mf-tag ${l.selfLog ? "mf-tag-amber" : "mf-tag-purple"}">${l.selfLog ? "Mine" : "Studio"}</span><div class="mf-row-main" ${l.selfLog ? `onclick="mfStRecording('${l.id}')"` : ""}><div class="mf-row-title">${fmtDate(l.dateIso)} · ${esc(p ? p.title : (l.promo ? "Promos" : ""))}</div><div class="mf-row-sub">${esc(l.summary || "")}</div></div></div>`; }).join("") : `<div class="mf-empty">No recordings yet.</div>`; })()}</div>
        ${days.length ? `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">My studio days</div><span class="mf-card-meta">${days.length}</span></div>
          ${days.slice(0, 40).map(l => { const p = state.stProjects.find(x => x.id === l.projectId); return `<div class="mf-row"><div class="mf-row-main" onclick="mfStArtistDay('${l.id}')"><div class="mf-row-title">${fmtDate(l.dateIso)} · ${esc(p ? p.title : "")}</div><div class="mf-row-sub">${esc(l.summary || "")}</div></div></div>`; }).join("")}</div>` : ""}
        <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Credited by the engineers</div><span class="mf-card-meta">Final edited audio</span></div>
          ${eAll.rows.map(r => `<div class="px-4 py-3 border-t border-line first:border-t-0"><div class="flex justify-between gap-3"><b class="text-white text-[13.5px]">${esc(r.p.title)}</b><span class="text-[12.5px] text-slate-400">${fmtHours(r.sec)} × ${money(r.rate)}/h = <b class="text-white">${money(r.amount)}</b></span></div>
            <div class="mt-2 flex flex-wrap gap-1.5">${rowTags(r)}</div></div>`).join("") || `<div class="mf-empty">Nothing credited yet. Episodes appear here once the engineer logs their final edit.</div>`}
          ${pays.length ? `<div class="px-4 py-2.5 border-t border-line text-[12.5px] font-bold text-slate-300">Payments received</div>${pays.map(x => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${money(x.amount)} · ${fmtDate(x.dateIso)}</div><div class="mf-row-sub">${esc(x.mode)}${x.ref ? " · " + esc(x.ref) : ""}</div></div></div>`).join("")}` : ""}
        </div>
      </div>`;
  }

  // Today for engineers: their projects and what's left to edit
  function renderEngineerToday() {
    const t = today();
    const mine = (state.stProjects || []).filter(p => !["Delivered", "Closed"].includes(p.stage) && (p.engineer === me() || p.qcBy === me() || (p.units || []).some(u => u.editedBy === me())));
    const sess = (state.stBookings || []).filter(b => (b.dateIso === t || b.dateIso === addDays(t, 1)) && b.status !== "Cancelled" && b.engineer === me()).sort((a, b) => (a.dateIso + a.start).localeCompare(b.dateIso + b.start));
    const myToday = (state.stWorkLogs || []).filter(l => l.kind === "engineer" && l.person === me() && l.dateIso === t);
    $("workspace_st_today").innerHTML = `
      <div class="mf-hero"><div class="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-pink-200/80">${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · Studio</div>
        <h2 class="mf-hero-title mt-1">Hi ${esc(String(me()).split(" ")[0])}</h2>
        <p class="mf-hero-sub">${mine.length} project${mine.length === 1 ? "" : "s"} on your desk · ${sess.filter(b => b.dateIso === t).length} session${sess.filter(b => b.dateIso === t).length === 1 ? "" : "s"} today · ${myToday.length} log entr${myToday.length === 1 ? "y" : "ies"} today</p><div class="mf-quick"><button type="button" class="mf-btn mf-btn-primary" onclick="F_openReport()">Today's report</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfStSession()">+ Studio job</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfStNotifyOn()">Turn on reminders</button></div></div>
      ${window.mfStReportBanner ? window.mfStReportBanner() : ""}
      <div class="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start">
        <div class="xl:col-span-3 mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-purple-400"></span>Your projects</div></div>
          ${mine.length ? mine.map(p => { const n = (p.units || []).length, d = (p.units || []).filter(u => u.durSec > 0).length; const u = (p.units || []).find(u => !(u.durSec > 0)); return `<div class="mf-row"><div class="mf-row-main" onclick="mfStOpenProject('${p.id}')"><div class="flex items-center gap-2 flex-wrap"><span class="mf-row-title">${esc(p.title)}</span>${typeTag(p.workType)}${p.dueDate ? tag((p.dueDate < t ? "Late · " : "Due ") + fmtDate(p.dueDate), p.dueDate < t ? "red" : "slate") : ""}</div><div class="mf-row-sub">${d}/${n} with final edit${u ? " · next: " + esc(u.name) : ""}</div></div><button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="mfStEpisodeLog('${p.id}')">Log episodes</button></div>`; }).join("")
          : `<div class="mf-empty">No projects assigned to you right now.</div>`}</div>
        <div class="xl:col-span-2 mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-sky-400"></span>Your sessions</div></div>
          ${sess.length ? sess.map(b => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${b.dateIso === t ? "" : "Tomorrow · "}${esc(b.start)}–${esc(b.end)} · ${esc(b.room)}</div><div class="mf-row-sub">${esc(b.client || b.purpose || "")}</div></div></div>`).join("") : `<div class="mf-empty">No sessions booked for you.</div>`}</div>
      </div>`;
  }

  // =======================================================================
  // v5.4 — FROM THE STUDIO'S OWN SHEETS
  //   Call log (Song Enquiry Details) · Recording log (Artist Recording Log)
  //   Audiobook monthly report (PRATILIPI AUDIOBOOK DURATION) · Session log (Daily Log)
  //   One-click import of those sheets
  // =======================================================================

  // ----- Call log on enquiries (Aparna's "current status" column) ---------
  const CALL_OUTCOMES = [
    ["interested", "Spoke – interested", "Follow-Up", 2], ["will_call", "Spoke – they will contact us", "Follow-Up", 3],
    ["details", "Details / rates shared", "Follow-Up", 2], ["meeting", "Meeting / studio visit fixed", "Follow-Up", 0],
    ["converted", "Converted – work confirmed", "Confirmed", null], ["no_answer", "Not attended", "Follow-Up", 1],
    ["switched_off", "Switched off / not reachable", "Follow-Up", 1], ["busy", "Busy – call later", "Follow-Up", 1],
    ["budget", "Budget too high", "Lost", null], ["elsewhere", "Gave the work to someone else", "Lost", null],
    ["not_interested", "Not interested", "Lost", null]
  ];
  window.mfStCall = function (id) {
    const e = (state.stEnquiries || []).find(x => x.id === id); if (!e) return;
    const calls = (e.calls || []).slice(-6).reverse();
    modal(`Log a call · ${esc(e.client || e.phone || "")}`, `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${field(["outcome", "What happened", "select", CALL_OUTCOMES.map(o => [o[0], o[1]])], "interested")}
        ${field(["next", "Next follow-up", "date"], addDays(today(), 2))}
        <div class="sm:col-span-2">${field(["note", "Note", "text", "e.g. wants a romantic song, budget 15k, will send lyrics"], "")}</div>
      </div>
      ${calls.length ? `<div class="mt-4 mf-card"><div class="mf-card-head"><div class="mf-card-title">Earlier calls</div></div>${calls.map(c => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${esc(c.label || c.outcome)}</div><div class="mf-row-sub">${esc(new Date(c.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))} · ${esc(c.by || "")}${c.note ? " · " + esc(c.note) : ""}</div></div></div>`).join("")}</div>` : ""}`,
      (root) => {
        const v = readFields(root);
        const o = CALL_OUTCOMES.find(x => x[0] === v.outcome) || CALL_OUTCOMES[0];
        e.calls = (e.calls || []).concat([{ at: Date.now(), by: me(), outcome: o[0], label: o[1], note: v.note }]).slice(-30);
        e.lastCall = o[1] + (v.note ? " – " + v.note : "");
        if (o[2] === "Confirmed" || o[2] === "Lost") e.status = o[2];
        else if (e.status === "New" || e.status === "Closed" || e.status === "Lost") e.status = "Follow-Up";
        if (o[3] !== null) e.nextFollowUp = v.next || addDays(today(), o[3] || 1);
        e.notes = (e.notes ? e.notes + "\n" : "") + `[${fmtDate(today())} ${me()}] ${o[1]}${v.note ? " – " + v.note : ""}`;
        e.updatedAt = Date.now();
        saveAll(`Call logged: ${o[1]}`);
      }, { saveLabel: "Save call", after: (root) => {
        const sel = root.querySelector('[data-k="outcome"]'), nx = root.querySelector('[data-k="next"]');
        sel.addEventListener("change", () => { const o = CALL_OUTCOMES.find(x => x[0] === sel.value); nx.disabled = o[3] === null; if (o[3] !== null) nx.value = addDays(today(), o[3] || 1); });
      } });
  };
  window.mfStFollowed = (id) => mfStCall(id);

  // ----- Recording log (Artist Recording Log) -----------------------------
  const canRecord = () => ["admin", "manager", "engineer", "office"].includes(stRole());
  window.mfStRecording = function (id, preset) {
    const self = stRole() === "artist";   // v5.7: an artist's own entry, kept to cross-check
    if (!canRecord() && !self) return;
    const ex = id ? (state.stWorkLogs || []).find(x => x.id === id) : null;
    if (ex && self && !(ex.selfLog && ex.person === me())) return;
    if (ex && ex.fromReport && !self) { window.mfRepOpenFor(ex.fromReport); return; }
    const firstBook = (audioProjects().find(p => !["Delivered", "Closed"].includes(p.stage)) || {}).id || "";
    const v0 = ex || Object.assign({ dateIso: today(), person: self ? me() : (artistNames()[0] || ""), projectId: firstBook, unitsText: "", durSec: 0, promo: false, promoCount: "", note: "" }, preset || {});
    if (!ex && v0.projectId && !v0.unitsText) v0.unitsText = nextEpisodeText(v0.projectId, self ? me() : "").start;
    const books = audioProjects();
    modal(ex ? (self ? "Edit my recording entry" : "Edit recording") : (self ? "Log my recording" : "Log a recording"), `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${field(["entryType", "What was recorded", "select", [["book", "Audiobook episodes"], ["promo", "Promos"]]], v0.promo ? "promo" : "book")}
        ${field(["dateIso", "Date", "date"], v0.dateIso)}
        ${field(["person", "Voice artist", "select", self ? [me()] : [...new Set([...artistNames(), v0.person].filter(Boolean))]], v0.person)}
        ${field(["projectId", "Audiobook", "select", [["", "— choose —"], ...books.map(p => [p.id, `${p.title}${p.client ? " (" + p.client + ")" : ""}`]), ["__new", "+ New audiobook…"]]], v0.projectId)}
        <div id="mfStNewBook" class="sm:col-span-2 hidden grid grid-cols-1 sm:grid-cols-2 gap-3">${field(["newTitle", "New audiobook title", "text", "e.g. Kanalazhi"], "")}${field(["newClient", "Platform / client", "text"], "Pratilipi FM")}</div>
        <div data-for="book">${field(["unitsText", "Episodes", "text", "e.g. 144-149"], v0.unitsText)}<div id="mfStEpHint" class="text-[11.5px] text-purple-200/80 mt-1"></div></div>
        <div data-for="promo" class="hidden">${field(["promoCount", "Number of promos", "number"], v0.promoCount)}</div>
        ${field(["dur", "Output duration (h:mm:ss)", "text", "e.g. 0:38:06"], v0.durSec ? fmtDur(v0.durSec) : "")}
        ${field(["work", "Time in the studio (h:mm, optional)", "text", "e.g. 3:30"], v0.workSec ? fmtHM(v0.workSec) : "")}
        <div class="sm:col-span-2">${field(["note", "Note", "text", "Optional"], v0.note)}</div>
      </div>
      <p class="text-[12px] text-slate-500 mt-3">${self ? "Your own record of what you voiced. The studio's entry (from the engineer's daily report) is what you're paid on; this one is compared with it so mistakes are caught." : "Output duration is the final edited audio for those episodes. Engineers normally enter recordings in their daily report; at month end, <b>Pratilipi month-end › Fill from recording log</b> adds them up for the bill and artist pay."}</p>`,
      (root) => {
        const v = readFields(root);
        const isPromo = v.entryType === "promo";
        let projectId = v.projectId;
        if (projectId === "__new") {
          if (!v.newTitle) { showToast("Type the new audiobook's title.", "amber"); return false; }
          const p = { id: nid("stp"), code: nextProjectCode(), client: v.newClient || "", phone: "", workType: "audio_series", title: v.newTitle, stage: "In production", engineer: stRole() === "engineer" ? me() : "", qcBy: "", startDate: today(), dueDate: "", value: 0, revisions: 0, units: [], notes: "", payBasis: "recording", artistRate: Number(S().defaultArtistRate) || 500, createdBy: me(), updatedAt: Date.now() };
          state.stProjects.unshift(p); projectId = p.id;
        }
        if (!v.person) { showToast("Choose the voice artist.", "amber"); return false; }
        if (!isPromo && !projectId) { showToast("Choose the audiobook.", "amber"); return false; }
        const sec = parseDur(v.dur);
        if (!isPromo && !(sec > 0)) { showToast("Enter the output duration, like 0:38:06.", "amber"); return false; }
        if (isPromo && !(Number(v.promoCount) > 0)) { showToast("Enter how many promos.", "amber"); return false; }
        const p = state.stProjects.find(x => x.id === projectId);
        const workSec = parseHM(v.work);
        const rec = { kind: "recording", person: self ? me() : v.person, dateIso: v.dateIso, projectId: isPromo ? "" : (projectId || ""), unitsText: isPromo ? "" : cleanEps(v.unitsText), selfLog: self || undefined, noPay: self || (ex ? ex.noPay : undefined), durSec: sec || 0, workSec: workSec || 0, promo: isPromo, promoCount: isPromo ? Number(v.promoCount) : 0, note: v.note,
          summary: (isPromo ? `${v.promoCount} promo${Number(v.promoCount) === 1 ? "" : "s"}${sec ? " · " + fmtDur(sec) : ""}` : `Ep ${v.unitsText || "?"} · ${fmtDur(sec)} output${p ? " · " + p.title : ""}`) + (workSec ? ` · ${fmtHM(workSec)} h in studio` : "") };
        if (ex) Object.assign(ex, rec, { updatedAt: Date.now() }); else logEntry(rec);
        saveAll(ex ? "Recording updated" : `Logged ${fmtDur(sec || 0)} for ${v.person}`);
      }, {
        left: ex ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelLog('${ex.id}')">Delete</button>` : "",
        after: (root) => {
          const t = root.querySelector('[data-k="entryType"]'), pj = root.querySelector('[data-k="projectId"]');
          const sync = () => {
            const promo = t.value === "promo";
            root.querySelector('[data-for="book"]').classList.toggle("hidden", promo);
            root.querySelector('[data-for="promo"]').classList.toggle("hidden", !promo);
            root.querySelector("#mfStNewBook").classList.toggle("hidden", pj.value !== "__new");
            const n = pj.value && pj.value !== "__new" ? nextEpisodeText(pj.value, self ? me() : "") : { hint: "" };
            root.querySelector("#mfStEpHint").textContent = n.hint || "";
          };
          // a different book → its next episode (unless the person already typed their own)
          const ep = root.querySelector('[data-k="unitsText"]'); let auto = !ex;
          ep.addEventListener("input", () => { auto = false; });
          pj.addEventListener("change", () => { if (auto && pj.value && pj.value !== "__new") ep.value = nextEpisodeText(pj.value, self ? me() : "").start; });
          t.addEventListener("change", sync); pj.addEventListener("change", sync); sync();
        }
      });
  };

  // ----- Audiobook monthly report (the PRATILIPI sheet) ---------------------
  F.payView = "artist";
  function artistMonthStatus(name, mk) {
    const earned = earningsFor(name, mk).amount, paid = paidTo(name, mk);
    if (!earned) return paid ? ["Paid", "green"] : ["—", "slate"];
    if (paid >= earned - 1) return ["Paid", "green"];
    return paid > 0 ? [`Part paid (${money(paid)})`, "amber"] : ["Pending", "amber"];
  }
  function bookReport(mk) {
    const names = [...new Set([...artistNames(), ...(state.stWorkLogs || []).filter(l => l.kind === "recording").map(l => l.person)])];
    const rows = [], promos = [];
    names.forEach(n => {
      const e = earningsFor(n, mk);
      const st = artistMonthStatus(n, mk);
      e.rows.filter(r => !r.promo).forEach(r => rows.push({ book: r.p.title, client: r.p.client || "", artist: n, episodes: r.entries ? episodeSpan(r.entries) : rangesText(r.units.map(x => x.u.name)), sec: r.sec, amount: r.amount, status: st }));
      if (e.promoCount || e.promoSec) promos.push({ artist: n, count: e.promoCount, sec: e.promoSec, amount: (e.rows.find(r => r.promo) || {}).amount || 0, status: st });
    });
    rows.sort((a, b) => a.book.localeCompare(b.book) || a.artist.localeCompare(b.artist));
    return { rows, promos };
  }
  function monthTitle(mk) { return mk ? new Date(mk + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "All time"; }
  function renderBookReport() {
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    const { rows, promos } = bookReport(mk);
    const tot = rows.reduce((s, r) => ({ sec: s.sec + r.sec, amt: s.amt + r.amount }), { sec: 0, amt: 0 });
    return `
      <div class="mf-card overflow-x-auto"><div class="mf-card-head"><div class="mf-card-title">Audiobooks · ${esc(monthTitle(mk))}</div><span class="mf-card-meta">${rows.length} book × artist rows</span></div>
        ${rows.length ? `<table class="w-full text-[13px] min-w-[640px]"><thead><tr class="text-left text-[11px] uppercase tracking-wider text-slate-500"><th class="px-4 py-2">Audiobook</th><th class="px-2 py-2">Artist</th><th class="px-2 py-2">Episodes</th><th class="px-2 py-2 text-right">Duration</th><th class="px-2 py-2 text-right">Artist payment</th><th class="px-4 py-2">Status</th></tr></thead>
        <tbody>${rows.map(r => `<tr class="border-t border-line"><td class="px-4 py-2.5"><b class="text-white">${esc(r.book)}</b>${r.client ? `<div class="text-[11.5px] text-slate-500">${esc(r.client)}</div>` : ""}</td><td class="px-2">${esc(r.artist)}</td><td class="px-2 font-mono">${esc(r.episodes)}</td><td class="px-2 text-right font-mono">${fmtDur(r.sec)}</td><td class="px-2 text-right font-mono text-white">${money(r.amount)}</td><td class="px-4">${tag(r.status[0], r.status[1])}</td></tr>`).join("")}
          <tr class="border-t border-line bg-inset font-bold"><td class="px-4 py-2.5" colspan="3">Total</td><td class="px-2 text-right font-mono">${fmtDur(tot.sec)}</td><td class="px-2 text-right font-mono text-white">${money(tot.amt)}</td><td></td></tr></tbody></table>`
        : `<div class="mf-empty"><b>Nothing recorded ${mk ? "in " + esc(monthTitle(mk)) : "yet"}</b>Recordings come from the engineers' daily reports. Books whose artist pay comes from the recording log show up here.</div>`}</div>
      ${promos.length ? `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Promos</div><span class="mf-card-meta">${promos.reduce((s, x) => s + x.count, 0)} in total${Number(S().promoRate) ? ` · ${money(S().promoRate)} each` : " · not paid separately"}</span></div>
        ${promos.map(x => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${esc(x.artist)}</div><div class="mf-row-sub">${x.count} promo${x.count === 1 ? "" : "s"}${x.sec ? " · " + fmtDur(x.sec) : ""}${x.amount ? " · " + money(x.amount) : ""}</div></div>${tag(x.status[0], x.status[1])}</div>`).join("")}</div>` : ""}`;
  }
  window.mfStBookReportCsv = function () {
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    const { rows, promos } = bookReport(mk);
    const out = [["Month", "Audiobook", "Client", "Artist", "Episodes", "Duration (h:mm:ss)", "Artist payment", "Status"]];
    rows.forEach(r => out.push([monthTitle(mk), r.book, r.client, r.artist, r.episodes, fmtDur(r.sec), r.amount, r.status[0]]));
    promos.forEach(x => out.push([monthTitle(mk), "Promos", "", x.artist, x.count, fmtDur(x.sec), x.amount || "", x.status[0]]));
    const csv = out.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = `Audiobook_Report_${mk || "All"}.csv`; a.click();
  };
  window.mfStBookReportPdf = function () {
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    mfRunReportPdf(() => {
      const { rows, promos } = bookReport(mk);
      const tot = rows.reduce((s, r) => ({ sec: s.sec + r.sec, amt: s.amt + r.amount }), { sec: 0, amt: 0 });
      const promoAmt = promos.reduce((s, x) => s + (x.amount || 0), 0);
      const perArtist = [...new Set([...rows.map(r => r.artist), ...promos.map(x => x.artist)])].sort().map(n => {
        const b = rows.filter(r => r.artist === n).reduce((s, r) => s + r.amount, 0), pr = (promos.find(x => x.artist === n) || {}).amount || 0;
        const st = (rows.find(r => r.artist === n) || promos.find(x => x.artist === n)).status;
        return [{ t: n, bold: true }, money(b), pr ? money(pr) : "—", { t: money(b + pr), bold: true }, { t: st[0], tone: st[1] === "green" ? "green" : "amber" }];
      });
      return {
        business: S().business, title: "AUDIOBOOK REPORT", number: monthTitle(mk), subtitle: "Episodes, output duration and artist payment",
        kpis: [{ label: "Books", value: String(new Set(rows.map(r => r.book)).size), tone: "ink" }, { label: "Output", value: fmtDur(tot.sec), tone: "ink" }, { label: "Artist payment", value: money(tot.amt + promoAmt), tone: "brand" }, { label: "Promos voiced", value: String(promos.reduce((s, x) => s + x.count, 0)), tone: "ink" }],
        blocks: [
          { heading: "Audiobooks", table: { cols: [{ h: "Audiobook", w: 2.6 }, { h: "Artist", w: 1.4 }, { h: "Episodes", w: 1.2 }, { h: "Duration", w: 1.1, align: "right" }, { h: "Payment", w: 1.2, align: "right" }, { h: "Status", w: 1.2 }],
            rows: rows.map(r => [{ t: r.book, bold: true, sub: r.client }, r.artist, r.episodes, fmtDur(r.sec), { t: money(r.amount), bold: true }, { t: r.status[0], tone: r.status[1] === "green" ? "green" : "amber" }]),
            foot: ["Total", "", "", fmtDur(tot.sec), money(tot.amt), ""], empty: "Nothing recorded this month." } },
          promos.length ? { heading: "Promos", table: { cols: [{ h: "Artist", w: 2 }, { h: "Promos", w: 1, align: "right" }, { h: "Duration", w: 1.2, align: "right" }, { h: "Pay", w: 1.2, align: "right" }, { h: "Status", w: 1.4 }], rows: promos.map(x => [x.artist, String(x.count), x.sec ? fmtDur(x.sec) : "", x.amount ? money(x.amount) : "—", x.status[0]]), foot: ["Total", String(promos.reduce((s, x) => s + x.count, 0)), "", money(promoAmt), ""] } } : null,
          perArtist.length ? { heading: "Payment by artist", table: { cols: [{ h: "Artist", w: 2 }, { h: "Audiobooks", w: 1.2, align: "right" }, { h: "Promos", w: 1.1, align: "right" }, { h: "Total", w: 1.2, align: "right" }, { h: "Status", w: 1.4 }], rows: perArtist, foot: ["Total", money(tot.amt), money(promoAmt), money(tot.amt + promoAmt), ""] } } : null,
          { signatures: ["Prepared by", "Accounts"] }
        ].filter(Boolean),
        fileName: `Audiobook Report_${monthTitle(mk)}_${(S().quotePrefix || "MFS")}-${(mk || today()).slice(0, 4)}.pdf`
      };
    });
  };

  // ----- Session log (the Daily Log sheet) ---------------------------------
  const SESSION_WORK = ["Song recording", "Cover song", "Original song", "AI song", "Dubbing", "Voice-over", "Announcement", "Drama recording", "Karaoke recording", "Song edit", "Audio edit", "Mixing", "Sound design", "Video edit", "Other"];
  const SESS_STATUS = ["Paid", "Pending", "Part paid", "No charge"];
  const COMPANY = "Company account";
  F.sessMonth = today().slice(0, 7); F.sessFilter = "all";
  const canSessions = () => ["admin", "manager", "office", "engineer", "accounts"].includes(stRole());
  function hhmmToMin(t) {
    const m = String(t || "").trim().toLowerCase().match(/^(\d{1,2})[:.](\d{2})(?::\d{2})?\s*(am|pm)?$/);
    if (!m) return null;
    let h = +m[1]; const mi = +m[2];
    if (m[3] === "pm" && h < 12) h += 12; if (m[3] === "am" && h === 12) h = 0;
    return h * 60 + mi;
  }
  function sessionSec(s) {
    if (Number(s.durSec) > 0) return Number(s.durSec);
    const a = hhmmToMin(s.start), b = hhmmToMin(s.end);
    if (a === null || b === null) return 0;
    let d = b - a; if (d < 0) d += 12 * 60; if (d < 0) d += 12 * 60;
    return d * 60;
  }
  // Session times are hours:minutes ("1:30" = an hour and a half); "2.5" = 2½ hours.
  function parseHM(v) {
    v = String(v ?? "").trim(); if (!v) return 0;
    if (/^\d+(\.\d+)?$/.test(v)) return Math.round(parseFloat(v) * 3600);
    const p = v.split(/[:.]/).map(x => parseInt(x, 10) || 0);
    return p.length >= 2 ? p[0] * 3600 + p[1] * 60 + (p[2] || 0) : 0;
  }
  const fmtHM = (sec) => { sec = Math.round(Number(sec) || 0); if (!sec) return ""; const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return `${h}:${String(m).padStart(2, "0")}`; };
  const sessPaidAmt = (s) => s.payStatus === "Paid" ? (Number(s.amount) || 0) : s.payStatus === "Part paid" ? (Number(s.paidAmount) || 0) : 0;
  const withStaff = (s) => s.receivedBy && s.receivedBy !== COMPANY && !s.depositedOn && sessPaidAmt(s) > 0;
  const staffNames = () => [...new Set([...engineers(), ...getActiveUsersList().filter(u => mfUserPlatform(u) !== "systems").map(u => u.displayName), "Ashwin"].filter(Boolean))];
  window.mfStSession = function (id, preset) {
    if (!canSessions()) return;
    const ex = id ? (state.stSessions || []).find(x => x.id === id) : null;
    const v0 = ex || Object.assign({ dateIso: today(), job: "", work: "Song recording", client: "", phone: "", artists: "", engineers: stRole() === "engineer" ? me() : "", start: "", end: "", dur: "", amount: "", mode: "UPI", payStatus: "Paid", paidAmount: "", receivedBy: COMPANY, depositedOn: "", artistPay: "", artistPayTo: "", comments: "", projectId: "" }, preset || {});
    const money_ = canMoney() || stRole() === "engineer";
    modal(ex ? "Edit studio job" : "New studio job", `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${field(["dateIso", "Date", "date"], v0.dateIso)}
        ${field(["work", "Work", "select", [...new Set([...SESSION_WORK, v0.work].filter(Boolean))]], v0.work)}
        ${field(["job", "Job / folder name", "text", "e.g. Vidyakendra annual day"], v0.job)}
        ${field(["client", "Client", "text"], v0.client)}${field(["phone", "Contact", "tel"], v0.phone)}
        ${field(["artists", "Artist(s)", "text", "Who sang / voiced"], v0.artists)}
        ${field(["engineers", "Engineer / editor", "text", engineers().join(", ")], v0.engineers)}
        ${field(["start", "Start", "time"], /^\d{2}:\d{2}$/.test(v0.start || "") ? v0.start : "")}${field(["end", "End", "time"], /^\d{2}:\d{2}$/.test(v0.end || "") ? v0.end : "")}
        ${field(["dur", "Total time (h:mm)", "text", "Filled from start/end"], v0.durSec ? fmtHM(v0.durSec) : (v0.dur || ""))}
      </div>
      ${money_ ? `<div class="mt-4 rounded-2xl border border-line p-4"><div class="text-[13px] font-bold text-white mb-3">Payment</div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${field(["amount", "Amount (₹)", "number"], v0.amount)}${field(["payStatus", "Status", "select", SESS_STATUS], v0.payStatus)}${field(["mode", "Mode", "select", PAY_MODES], v0.mode)}
          <div data-show="part">${field(["paidAmount", "Paid so far (₹)", "number"], v0.paidAmount)}</div>
          ${field(["receivedBy", "Money received by", "select", [COMPANY, ...staffNames(), ...(v0.receivedBy && v0.receivedBy !== COMPANY && !staffNames().includes(v0.receivedBy) ? [v0.receivedBy] : [])]], v0.receivedBy || COMPANY)}
          ${field(["depositedOn", "Moved to company account on", "date"], v0.depositedOn)}
          ${field(["artistPay", "Artist payment (₹)", "number"], v0.artistPay)}${field(["artistPayTo", "Paid to (artist)", "text"], v0.artistPayTo)}
        </div></div>` : ""}
      <div class="mt-4">${field(["comments", "Comments", "text", "e.g. 2800 pending, Edakka recording to schedule"], v0.comments)}</div>`,
      (root) => {
        const v = readFields(root);
        if (!v.client && !v.job) { showToast("Enter the client or job name.", "amber"); return false; }
        let durSec = parseHM(v.dur);
        if (!(durSec > 0)) durSec = sessionSec({ start: v.start, end: v.end });
        const rec = { dateIso: v.dateIso, work: v.work, job: v.job, client: v.client, phone: v.phone, artists: v.artists, engineers: v.engineers, start: v.start || (ex && ex.start) || "", end: v.end || (ex && ex.end) || "", durSec: durSec || 0, comments: v.comments };
        if ("amount" in v) Object.assign(rec, { amount: Number(v.amount) || 0, payStatus: v.payStatus, mode: v.mode, paidAmount: Number(v.paidAmount) || 0, receivedBy: v.receivedBy, depositedOn: v.receivedBy === COMPANY ? "" : v.depositedOn, artistPay: Number(v.artistPay) || 0, artistPayTo: v.artistPayTo });
        state.stSessions = state.stSessions || [];
        if (ex) Object.assign(ex, rec, { updatedAt: Date.now() });
        else state.stSessions.unshift({ id: nid("sts"), createdBy: me(), createdAt: Date.now(), ...rec, updatedAt: Date.now() });
        saveAll(ex ? "Session updated" : "Session logged");
      }, {
        left: ex && (canMoney() || ex.createdBy === me()) ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm !text-red-300" onclick="closeModal('mfStModal'); mfStDelSession('${ex.id}')">Delete</button>` : "",
        after: (root) => {
          const st = root.querySelector('[data-k="payStatus"]'), part = root.querySelector('[data-show="part"]');
          const a = root.querySelector('[data-k="start"]'), b = root.querySelector('[data-k="end"]'), d = root.querySelector('[data-k="dur"]');
          const fill = () => { const s = sessionSec({ start: a.value, end: b.value }); if (s > 0) d.value = fmtHM(s); };
          if (a && b) { a.addEventListener("change", fill); b.addEventListener("change", fill); }
          if (st && part) { const sync = () => part.classList.toggle("hidden", st.value !== "Part paid"); st.addEventListener("change", sync); sync(); }
        }
      });
  };
  window.mfStDelSession = (id) => del("stSessions", id, "session");
  window.mfStDeposit = function (person) {
    if (!canMoney()) return;
    const list = (state.stSessions || []).filter(s => withStaff(s) && s.receivedBy === person);
    if (!list.length) return;
    const total = list.reduce((a, s) => a + sessPaidAmt(s), 0);
    modal(`Money with ${esc(person)}`, `<p class="text-[13px] text-slate-300 mb-3">${list.length} session${list.length === 1 ? "" : "s"}, ${money(total)} collected by ${esc(person)} and not yet in the company account.</p>
      <div class="mf-card mb-3">${list.map(s => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${money(sessPaidAmt(s))} · ${esc(s.client || s.job)}</div><div class="mf-row-sub">${esc(fmtDate(s.dateIso))} · ${esc(s.work || "")} · ${esc(s.mode || "")}</div></div></div>`).join("")}</div>
      ${field(["on", "Moved to the company account on", "date"], today())}`, (root) => {
        const v = readFields(root);
        list.forEach(s => { s.depositedOn = v.on || today(); s.updatedAt = Date.now(); });
        saveAll(`${money(total)} from ${person} marked as in the company account`);
      }, { saveLabel: "Mark as deposited" });
  };
  function renderSessions() {
    const mk = F.sessMonth === "all" ? "" : F.sessMonth;
    const mine = stRole() === "engineer";
    const all = (state.stSessions || []).filter(s => !mine || String(s.engineers || "").toLowerCase().includes(String(me()).toLowerCase()) || s.createdBy === me());
    const inMonth = all.filter(s => !mk || String(s.dateIso || "").startsWith(mk));
    const shown = inMonth.filter(s => F.sessFilter === "all" || (F.sessFilter === "pending" ? (s.payStatus === "Pending" || s.payStatus === "Part paid") : withStaff(s)))
      .sort((a, b) => String(b.dateIso).localeCompare(String(a.dateIso)) || (b.createdAt || 0) - (a.createdAt || 0));
    const sum = (arr, f) => arr.reduce((a, s) => a + (f(s) || 0), 0);
    const billed = sum(inMonth, s => s.payStatus === "No charge" ? 0 : Number(s.amount)), got = sum(inMonth, sessPaidAmt);
    const pendingAmt = sum(inMonth, s => (s.payStatus === "Pending" ? Number(s.amount) : s.payStatus === "Part paid" ? (Number(s.amount) || 0) - (Number(s.paidAmount) || 0) : 0));
    const staffHeld = {};
    (state.stSessions || []).filter(withStaff).forEach(s => { staffHeld[s.receivedBy] = (staffHeld[s.receivedBy] || 0) + sessPaidAmt(s); });
    const byDay = {};
    shown.forEach(s => { (byDay[s.dateIso] = byDay[s.dateIso] || []).push(s); });
    const showMoney = canMoney() || mine;
    $("workspace_st_sessions").innerHTML = `
      ${pageHead("Studio jobs", "Paid studio work through the year (apart from Pratilipi): who, what, how long, and what was charged", `<button type="button" class="mf-btn mf-btn-primary" onclick="mfStSession()">+ Studio job</button>${canMoney() ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStSessionsCsv()">Export CSV</button>` : ""}`)}
      <div class="flex flex-wrap gap-3">${chips("sessMonth", monthOptions(), F.sessMonth)}${chips("sessFilter", [["all", "All"], ["pending", "Payment pending"], ["staff", "Money with staff"]], F.sessFilter)}</div>
      <div class="mf-kpis">
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Sessions</div><div class="mf-kpi-value">${inMonth.length}</div><div class="mf-kpi-foot">${fmtHours(sum(inMonth, sessionSec)) || "0"} in studio</div></div>
        ${canMoney() ? `<div class="mf-kpi cursor-default"><div class="mf-kpi-label">Billed</div><div class="mf-kpi-value">${money(billed)}</div><div class="mf-kpi-foot">${money(got)} received</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Pending</div><div class="mf-kpi-value ${pendingAmt ? "!text-amber-300" : ""}">${money(pendingAmt)}</div><div class="mf-kpi-foot">${inMonth.filter(s => s.payStatus === "Pending" || s.payStatus === "Part paid").length} sessions</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">With staff</div><div class="mf-kpi-value ${Object.keys(staffHeld).length ? "!text-amber-300" : ""}">${money(Object.values(staffHeld).reduce((a, b) => a + b, 0))}</div><div class="mf-kpi-foot">Not yet in the company account</div></div>` : ""}
      </div>
      ${canMoney() && Object.keys(staffHeld).length ? `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Money with staff</div><span class="mf-card-meta">Collected personally, not yet moved to the company account</span></div>
        ${Object.entries(staffHeld).map(([p, amt]) => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${esc(p)}</div><div class="mf-row-sub">${(state.stSessions || []).filter(s => withStaff(s) && s.receivedBy === p).length} sessions</div></div><div class="font-mono font-bold text-amber-300 mr-2">${money(amt)}</div><div class="mf-acts"><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStDeposit(${jsArg(p)})">Mark deposited</button></div></div>`).join("")}</div>` : ""}
      ${Object.keys(byDay).length ? Object.entries(byDay).map(([d, ss]) => `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">${d ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "No date"}</div><span class="mf-card-meta">${ss.length} session${ss.length === 1 ? "" : "s"}${showMoney ? " · " + money(sum(ss, s => Number(s.amount))) : ""}</span></div>
        ${ss.map(s => { const pend = s.payStatus === "Pending" || s.payStatus === "Part paid"; return `<div class="mf-row"><div class="mf-row-main" onclick="mfStSession('${s.id}')">
          <div class="flex items-center gap-2 flex-wrap"><span class="mf-row-title">${esc(s.client || s.job || "Session")}</span>${s.work ? tag(s.work, "slate") : ""}${showMoney && s.payStatus ? tag(s.payStatus, pend ? "amber" : s.payStatus === "Paid" ? "green" : "slate") : ""}${withStaff(s) ? tag("With " + s.receivedBy, "amber") : ""}</div>
          <div class="mf-row-sub">${[s.job && s.client ? s.job : "", s.artists ? "Artist: " + s.artists : "", s.engineers ? "Engineer: " + s.engineers : "", sessionSec(s) ? fmtHM(sessionSec(s)) + " h" : "", s.comments].filter(Boolean).map(esc).join(" · ")}</div></div>
          ${showMoney ? `<div class="text-right shrink-0 mr-1"><div class="font-mono font-bold ${pend ? "text-amber-300" : "text-white"}">${s.amount ? money(s.amount) : "—"}</div><div class="text-[11px] text-slate-500">${esc(s.mode || "")}</div></div>` : ""}
          ${s.phone ? `<div class="mf-acts"><button type="button" class="mf-act mf-act-wa" title="WhatsApp" onclick="mfOpenWhatsApp(${jsArg(s.phone)}, '')">${ICON_WA}</button></div>` : ""}</div>`; }).join("")}</div>`).join("")
        : `<div class="mf-card"><div class="mf-empty"><b>No sessions ${mk ? "in " + esc(monthTitle(mk)) : "yet"}</b>Log each recording, dubbing or edit session here, like the Daily Log sheet.</div></div>`}`;
  }
  window.mfStSessionsCsv = function () {
    const mk = F.sessMonth === "all" ? "" : F.sessMonth;
    const out = [["Date", "Job", "Work", "Client", "Contact", "Artist", "Engineer", "Start", "End", "Total time", "Amount", "Mode", "Payment status", "Paid so far", "Received by", "Deposited on", "Artist payment", "Artist", "Comments"]];
    (state.stSessions || []).filter(s => !mk || String(s.dateIso || "").startsWith(mk)).sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso)))
      .forEach(s => out.push([s.dateIso, s.job, s.work, s.client, s.phone, s.artists, s.engineers, s.start, s.end, sessionSec(s) ? fmtHM(sessionSec(s)) : "", s.amount || "", s.mode, s.payStatus, s.paidAmount || "", s.receivedBy, s.depositedOn, s.artistPay || "", s.artistPayTo, s.comments]));
    const csv = out.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = `Session_Log_${mk || "All"}.csv`; a.click();
  };

  // ----- Import from the studio's Google Sheets -------------------------------
  let importData = null;
  window.mfStImportPick = function (input) {
    const f = input.files && input.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try { importData = JSON.parse(r.result); } catch { showToast("That file isn't an import file.", "amber"); return; }
      if (!importData || importData.kind !== "mf-studio-import") { importData = null; showToast("That file isn't a studio import file.", "amber"); return; }
      const c = importData.counts || {};
      const el = $("mfStImportInfo");
      if (el) el.innerHTML = `<div class="rounded-xl border border-line bg-inset p-3 text-[13px] text-slate-200">Ready to add: <b>${c.stEnquiries || 0}</b> enquiries, <b>${c.stSessions || 0}</b> daily log entries, <b>${c.stProjects || 0}</b> audiobooks, <b>${c.stWorkLogs || 0}</b> recording entries, <b>${c.stArtistPayouts || 0}</b> artist payments. Anything already imported is skipped.
        <div class="mt-2"><button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="mfStImportRun()">Import now</button></div></div>`;
    };
    r.readAsText(f);
  };
  window.mfStImportRun = function () {
    if (!canSettings() || !importData) return;
    const added = {}; let refreshed = 0;
    // v2 files refresh earlier imported records nobody has edited since (same id, unchanged timestamp)
    const untouched = Number(importData.refreshUntouched) || 0;
    ["stEnquiries", "stSessions", "stProjects", "stWorkLogs", "stArtistPayouts", "stMonthBills"].forEach(k => {
      state[k] = state[k] || [];
      const okId = (id) => /^[A-Za-z0-9_\-.:]{1,80}$/.test(String(id || ""));
      const incoming = (importData[k] || []).filter(x => x && x.id && okId(x.id));
      const byId = new Map(incoming.map(x => [x.id, x]));
      const deleted = new Set((state.deletedIds || []).map(String));
      if (untouched) {
        state[k] = state[k].map(x => {
          if (!x || !x.id || Number(x.updatedAt) !== untouched) return x;
          const nx = byId.get(x.id);
          if (nx) { refreshed++; return { ...nx }; }
          return x;
        });
      }
      const have = new Set(state[k].map(x => x.id));
      const fresh = incoming.filter(x => !have.has(x.id) && !deleted.has(String(x.id))).map(x => ({ ...x, updatedAt: x.updatedAt || Date.now() }));
      state[k] = fresh.concat(state[k]);
      added[k] = fresh.length;
    });
    const st = S();
    const dir = artistDirectory();
    const names = new Set(dir.map(a => a.name.toLowerCase()));
    const newArtists = (importData.artists || []).filter(n => !names.has(String(n).toLowerCase()));
    const engs = (importData.version || 1) >= 2 && (importData.engineers || []).length ? [...new Set([...(importData.engineers || []), ...(st.engineers || []).filter(e => (importData.engineers || []).includes(e))])] : [...new Set([...(st.engineers || []), ...(importData.engineers || [])])];
    state.stSettings = { ...state.stSettings, artistDirectory: dir.map(a => ({ name: a.name, phone: a.phone || "", upi: a.upi || "" })).concat(newArtists.map(n => ({ name: n, phone: "", upi: "" }))), engineers: engs, updatedAt: Date.now() };
    importData = null;
    const el = $("mfStImportInfo"); if (el) el.innerHTML = "";
    window.mfStMigrateRequirements();
    saveAll(`Imported ${added.stEnquiries} enquiries, ${added.stSessions} daily log entries, ${added.stProjects} audiobooks, ${added.stWorkLogs} recordings, ${added.stArtistPayouts} artist payments${refreshed ? ` · updated ${refreshed} earlier imported records` : ""}`);
  };
  function importCard() {
    return `<div class="mf-card p-4 sm:p-5 space-y-3 mt-5"><div class="mf-card-title">Import from your studio sheets</div>
      <p class="text-[12.5px] text-slate-400">Adds the data from Song Enquiry Details, Daily Log, Artist Recording Log and the Pratilipi audiobook sheet. Choose the import file (<span class="font-mono">studio-import-2026.json</span>). It's safe to run twice: anything already imported is skipped.</p>
      <input type="file" accept=".json,application/json" onchange="mfStImportPick(this)" class="block text-[13px] text-slate-300">
      <div id="mfStImportInfo"></div></div>`;
  }
  window.mfStudioImportCard = importCard;

  // Role-aware navigation
  // -----------------------------------------------------------------------
  // v5.6 PRATILIPI MONTH-END (the PRATILIPI AUDIOBOOK DURATION sheet)
  // At each month end: book × artist × episodes × output duration → artist pay
  // (whole minutes × rate ÷ 60) and the bill to Pratilipi. Promos are paid per promo.
  // These month-end rows are final: they replace the day-by-day recording log for
  // that artist, book and month when artist pay is worked out.
  // -----------------------------------------------------------------------
  const isPratilipi = (p) => /pratilipi/i.test(`${p && p.client} ${p && p.company}`);
  const monthEndIso = (mk) => { const [y, m] = mk.split("-").map(Number); const d = new Date(y, m, 0); return `${y}-${String(m).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  F.prMonth = (() => { const d = new Date(); if (d.getDate() <= 12) d.setMonth(d.getMonth() - 1, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; })();
  let prDraft = null;
  const canMonthEnd = () => ["admin", "manager", "accounts"].includes(stRole());
  const prBooks = () => (state.stProjects || []).filter(p => isPratilipi(p) && p.stage !== "Closed").sort((a, b) => String(a.title).localeCompare(String(b.title)));
  const prArtists = () => [...new Set([...artistNames(), ...(state.stWorkLogs || []).filter(l => l.kind === "recording").map(l => l.person)].filter(Boolean))];
  const billOf = (mk) => (state.stMonthBills || []).find(b => b.id === `bill_pratilipi_${mk}`);
  const monthRecs = (mk) => (state.stWorkLogs || []).filter(l => l.kind === "recording" && String(l.dateIso || "").startsWith(mk));
  function prAutoPay(row) {
    const p = (state.stProjects || []).find(x => x.id === row.projectId);
    return payForSec(parseDur(row.dur), p ? artistRate(p, row.person) : (Number(S().defaultArtistRate) || 500));
  }
  const prPromoAuto = (mk, row) => (S().promoPayFrom && mk < S().promoPayFrom) ? 0 : (Number(row.count) || 0) * (Number(S().promoRate) || 0);
  function prLoad(mk) {
    const recs = monthRecs(mk).filter(l => l.summaryRow);
    const rows = recs.filter(l => !l.promo).map(l => {
      const r = { id: l.id, projectId: l.projectId, person: l.person, eps: l.unitsText || "", dur: fmtDur(l.durSec), note: l.note || "", pay: "" };
      if (l.payAmount !== undefined && l.payAmount !== null && l.payAmount !== "" && Number(l.payAmount) !== prAutoPay(r)) r.pay = Number(l.payAmount);
      return r;
    }).sort((a, b) => String(bookTitle(a.projectId)).localeCompare(String(bookTitle(b.projectId))) || a.person.localeCompare(b.person));
    const promos = recs.filter(l => l.promo).map(l => {
      const r = { id: l.id, person: l.person, count: Number(l.promoCount) || 0, dur: l.durSec ? fmtDur(l.durSec) : "", pay: "" };
      if (l.payAmount !== undefined && l.payAmount !== null && l.payAmount !== "" && Number(l.payAmount) !== prPromoAuto(mk, r)) r.pay = Number(l.payAmount);
      return r;
    });
    const b = billOf(mk);
    return { mk, rows, promos, promoProduced: b && b.promoCount !== undefined ? b.promoCount : "", dirty: false, loadedIds: recs.map(l => l.id) };
  }
  const bookTitle = (id) => ((state.stProjects || []).find(p => p.id === id) || {}).title || "";
  function draft() {
    if (!prDraft || prDraft.mk !== F.prMonth) prDraft = prLoad(F.prMonth);
    return prDraft;
  }
  // Totals from the day-by-day recording log, to start the month-end sheet
  function prFromLog(mk) {
    const daily = monthRecs(mk).filter(l => !l.summaryRow && !l.selfLog && !l.noPay);
    const g = {};
    daily.filter(l => !l.promo && l.projectId).forEach(l => { const k = l.person + "|" + l.projectId; (g[k] = g[k] || []).push(l); });
    const rows = Object.values(g).map(ents => ({ projectId: ents[0].projectId, person: ents[0].person, eps: episodeSpan(ents), dur: fmtDur(ents.reduce((s, l) => s + (Number(l.durSec) || 0), 0)), note: "", pay: "" }));
    const pg = {};
    daily.filter(l => l.promo).forEach(l => { const x = pg[l.person] = pg[l.person] || { person: l.person, count: 0, sec: 0 }; x.count += Number(l.promoCount) || 0; x.sec += Number(l.durSec) || 0; });
    const promos = Object.values(pg).map(x => ({ person: x.person, count: x.count, dur: x.sec ? fmtDur(x.sec) : "", pay: "" }));
    return { rows, promos };
  }
  window.mfPrFill = function () {
    const d = draft();
    const f = prFromLog(d.mk);
    if (!f.rows.length && !f.promos.length) { showToast(`No recordings logged day by day in ${monthTitle(d.mk)}.`, "amber"); return; }
    if ((d.rows.length || d.promos.length) && !confirm(`Replace the rows below with the totals from the recording log for ${monthTitle(d.mk)}?`)) return;
    // keep ids so saving updates rather than duplicates
    const ids = d.rows.map(r => r.id).filter(Boolean), pids = d.promos.map(r => r.id).filter(Boolean);
    d.rows = f.rows.map((r, i) => ({ ...r, id: ids[i] })); d.promos = f.promos.map((r, i) => ({ ...r, id: pids[i] }));
    d.dirty = true; renderCurrent();
    showToast(`Filled ${f.rows.length} book rows and ${f.promos.length} promo rows from the recording log. Check them, then Save.`, "emerald");
  };
  window.mfPrEdit = function (kind, i, key, val) {
    const d = draft();
    const list = kind === "promo" ? d.promos : d.rows;
    if (kind === "produced") { d.promoProduced = val === "" ? "" : Number(val); d.dirty = true; renderCurrent(); return; }
    if (!list[i]) return;
    if (key === "projectId" && val === "__new") { mfPrNewBook(i); return; }
    list[i][key] = key === "count" ? (Number(val) || 0) : key === "pay" ? (val === "" ? "" : Number(val)) : val;
    if (key === "dur") { const s = parseDur(val); list[i].dur = s ? fmtDur(s) : val; }
    d.dirty = true; renderCurrent();
  };
  window.mfPrAdd = function (kind) {
    const d = draft();
    if (kind === "promo") d.promos.push({ person: "", count: 0, dur: "", pay: "" });
    else d.rows.push({ projectId: "", person: "", eps: "", dur: "", note: "", pay: "" });
    d.dirty = true; renderCurrent();
  };
  window.mfPrRemove = function (kind, i) {
    const d = draft(); (kind === "promo" ? d.promos : d.rows).splice(i, 1); d.dirty = true; renderCurrent();
  };
  window.mfPrMonth = function (mk) {
    if (prDraft && prDraft.dirty && !confirm("You have unsaved changes for " + monthTitle(prDraft.mk) + ". Discard them?")) return;
    prDraft = null; F.prMonth = mk; renderCurrent();
  };
  window.mfPrDiscard = function () { prDraft = null; renderCurrent(); };
  function mfPrNewBook(i) {
    modal("New audiobook", `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${field(["title", "Audiobook title", "text", "e.g. Kanalazhi"], "")}${field(["rate", "Artist rate (₹ per finished hour)", "number"], Number(S().defaultArtistRate) || 500)}</div>`, (root) => {
      const v = readFields(root);
      if (!v.title) { showToast("Type the audiobook's title.", "amber"); return false; }
      const ex = (state.stProjects || []).find(p => String(p.title).toLowerCase() === v.title.toLowerCase() && isPratilipi(p));
      const p = ex || { id: nid("stp"), code: nextProjectCode(), client: "Pratilipi FM", company: "Pratilipi FM", phone: "", workType: "audio_series", title: v.title, stage: "In production", engineer: "", qcBy: "", startDate: today(), dueDate: "", value: 0, revisions: 0, units: [], notes: "", payBasis: "recording", artistRate: Number(v.rate) || 500, createdBy: me(), updatedAt: Date.now() };
      if (!ex) state.stProjects.unshift(p);
      const d = draft(); if (d.rows[i]) d.rows[i].projectId = p.id; d.dirty = true;
      saveAll(ex ? "" : `Added ${p.title}`);
    }, { saveLabel: "Add audiobook" });
  }
  window.mfPrSave = function () {
    if (!canMonthEnd()) return;
    const d = draft(), mk = d.mk, end = monthEndIso(mk);
    const bad = d.rows.findIndex(r => !r.projectId || !r.person || !(parseDur(r.dur) > 0));
    if (bad >= 0) { showToast(`Row ${bad + 1}: choose the audiobook and artist, and enter the duration (h:mm:ss).`, "amber"); return; }
    const badP = d.promos.findIndex(r => !r.person || !(Number(r.count) > 0));
    if (badP >= 0) { showToast(`Promo row ${badP + 1}: choose the artist and enter how many promos.`, "amber"); return; }
    const keep = new Set();
    const put = (id, rec) => {
      const ex = id && state.stWorkLogs.find(l => l.id === id);
      if (ex) { Object.keys(ex).forEach(k => { if (!["id", "createdBy", "createdAt"].includes(k)) delete ex[k]; }); Object.assign(ex, rec, { updatedAt: Date.now() }); keep.add(ex.id); }
      else { const nidv = nid("stm"); state.stWorkLogs.unshift({ id: nidv, createdBy: me(), createdAt: Date.now(), updatedAt: Date.now(), ...rec }); keep.add(nidv); }
    };
    state.stWorkLogs = state.stWorkLogs || [];
    d.rows.forEach(r => {
      const sec = parseDur(r.dur), p = state.stProjects.find(x => x.id === r.projectId);
      const rec = { kind: "recording", summaryRow: true, monthEntry: true, person: r.person, dateIso: end, projectId: r.projectId, unitsText: r.eps, durSec: sec, promo: false, promoCount: 0, note: r.note || "",
        summary: `Ep ${r.eps || "?"} · ${fmtDur(sec)} output · ${p ? p.title : ""} (${monthTitle(mk)} total)` };
      if (r.pay !== "" && r.pay !== undefined) rec.payAmount = Number(r.pay);
      if (p && p.payBasis !== "recording") { p.payBasis = "recording"; p.updatedAt = Date.now(); }
      put(r.id, rec);
    });
    d.promos.forEach(r => {
      const sec = parseDur(r.dur);
      const rec = { kind: "recording", summaryRow: true, monthEntry: true, person: r.person, dateIso: end, projectId: "", unitsText: "", durSec: sec || 0, promo: true, promoCount: Number(r.count) || 0, note: "",
        summary: `${r.count} promo${Number(r.count) === 1 ? "" : "s"}${sec ? " · " + fmtDur(sec) : ""} (${monthTitle(mk)} total)` };
      if (r.pay !== "" && r.pay !== undefined) rec.payAmount = Number(r.pay);
      put(r.id, rec);
    });
    d.loadedIds.filter(id => !keep.has(id)).forEach(id => { state.stWorkLogs = state.stWorkLogs.filter(l => l.id !== id); recordDeletedId(id); });
    const b = upsertBill(mk);
    b.promoCount = d.promoProduced === "" ? "" : Number(d.promoProduced);
    prDraft = null;
    saveAll(`Saved ${monthTitle(mk)}: ${d.rows.length} book rows, ${d.promos.length} promo rows`);
  };
  function upsertBill(mk) {
    state.stMonthBills = state.stMonthBills || [];
    let b = billOf(mk);
    if (!b) { b = { id: `bill_pratilipi_${mk}`, month: mk, client: "Pratilipi FM", billNo: `${S().quotePrefix || "MFS"}-PR-${mk.replace("-", "")}`, billDate: "", status: "Not billed", receivedOn: "", amountReceived: "", promoCount: "", note: "", createdBy: me(), createdAt: Date.now() }; state.stMonthBills.push(b); }
    b.updatedAt = Date.now();
    return b;
  }
  // Bill figures from what's saved for the month
  function billFigures(mk) {
    const recs = monthRecs(mk).filter(l => l.summaryRow); // the bill comes from the saved month-end figures
    const books = recs.filter(l => !l.promo && isPratilipi((state.stProjects || []).find(p => p.id === l.projectId)));
    const sec = books.reduce((s, l) => s + (Number(l.durSec) || 0), 0);
    const st = S(), b = billOf(mk) || {};
    const promoArtists = recs.filter(l => l.promo).reduce((s, l) => s + (Number(l.promoCount) || 0), 0);
    const promoCount = b.promoCount !== undefined && b.promoCount !== "" ? Number(b.promoCount) : promoArtists;
    const rateHour = Number(st.pratilipiBillRate) || 0, ratePromo = Number(st.pratilipiPromoBillRate) || 0;
    const byBook = {};
    books.forEach(l => { const k = l.projectId; const x = byBook[k] = byBook[k] || { title: bookTitle(k), ents: [], sec: 0, artists: new Set() }; x.ents.push(l); x.sec += Number(l.durSec) || 0; x.artists.add(l.person); });
    const lines = Object.values(byBook).map(x => ({ title: x.title, artists: [...x.artists].join(", "), eps: episodeSpan(x.ents), sec: x.sec, amount: rateHour ? payForSec(x.sec, rateHour) : 0 })).sort((a, c) => a.title.localeCompare(c.title));
    const bookAmt = lines.reduce((s, x) => s + x.amount, 0);
    return { lines, sec, promoCount, promoArtists, rateHour, ratePromo, bookAmt, promoAmt: promoCount * ratePromo, total: bookAmt + promoCount * ratePromo };
  }
  window.mfPrBill = function (mk) {
    mk = mk || F.prMonth;
    const b = billOf(mk) || { billNo: `${S().quotePrefix || "MFS"}-PR-${mk.replace("-", "")}`, billDate: today(), status: "Not billed", receivedOn: "", amountReceived: "" };
    const st = S();
    modal(`Bill to Pratilipi FM · ${esc(monthTitle(mk))}`, `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${field(["billNo", "Bill number", "text"], b.billNo)}${field(["billDate", "Bill date", "date"], b.billDate || today())}
        ${field(["rateHour", "Rate to Pratilipi (₹ per finished hour)", "number"], Number(st.pratilipiBillRate) || "")}${field(["ratePromo", "Rate to Pratilipi (₹ per promo)", "number"], Number(st.pratilipiPromoBillRate) || "")}
        ${field(["status", "Status", "select", ["Not billed", "Billed", "Part received", "Received"]], b.status || "Not billed")}${field(["receivedOn", "Received on", "date"], b.receivedOn || "")}
        ${field(["amountReceived", "Amount received (₹)", "number"], b.amountReceived || "")}${field(["note", "Note", "text"], b.note || "")}
      </div>
      <p class="text-[12px] text-slate-500 mt-3">The rates are kept for every month. The bill is worked out like artist pay: whole minutes × (rate ÷ 60).</p>`, (root) => {
      const v = readFields(root);
      state.stSettings = { ...(state.stSettings || {}), pratilipiBillRate: Number(v.rateHour) || 0, pratilipiPromoBillRate: Number(v.ratePromo) || 0, updatedAt: Date.now() };
      const bb = upsertBill(mk);
      Object.assign(bb, { billNo: v.billNo, billDate: v.billDate, status: v.status, receivedOn: v.receivedOn, amountReceived: v.amountReceived === "" ? "" : Number(v.amountReceived), note: v.note });
      const f = billFigures(mk); bb.amount = f.total; bb.durSec = f.sec;
      saveAll("Bill details saved");
    }, { saveLabel: "Save bill details" });
  };
  window.mfPrBillPdf = function (mk) {
    mk = mk || F.prMonth;
    if (prDraft && prDraft.dirty) { showToast("Save the month first, then make the bill.", "amber"); return; }
    mfRunReportPdf(() => {
      const f = billFigures(mk), st = S(), B = st.business, b = billOf(mk) || {};
      if (!f.lines.length) { showToast(`Nothing saved for ${monthTitle(mk)} yet.`, "amber"); return null; }
      const bank = B.bank || {};
      return {
        business: B, title: "BILL", number: b.billNo || `${st.quotePrefix || "MFS"}-PR-${mk.replace("-", "")}`, subtitle: `Audiobook production · ${monthTitle(mk)}`,
        cards: [["Bill to", ["Pratilipi FM", "Audiobook production"]], ["Period", [monthTitle(mk), `Bill date ${fmtDate(b.billDate || today())}`]], ["Output", [fmtDur(f.sec) + " finished audio", `${f.lines.length} audiobooks · ${f.promoCount} promos`]]],
        blocks: [
          { heading: "Audiobooks", table: { cols: [{ h: "Audiobook", w: 2.4 }, { h: "Voice", w: 1.5 }, { h: "Episodes", w: 1.1 }, { h: "Duration", w: 1.1, align: "right" }, { h: "Amount", w: 1.2, align: "right" }],
            rows: f.lines.map(x => [{ t: x.title, bold: true }, x.artists, x.eps, fmtDur(x.sec), f.rateHour ? money(x.amount) : "—"]),
            foot: ["Audiobooks", "", "", fmtDur(f.sec), f.rateHour ? money(f.bookAmt) : "—"] } },
          f.promoCount ? { heading: "Promos", table: { cols: [{ h: "Item", w: 3 }, { h: "Count", w: 1, align: "right" }, { h: "Rate", w: 1.2, align: "right" }, { h: "Amount", w: 1.2, align: "right" }],
            rows: [["Promos", String(f.promoCount), f.ratePromo ? money(f.ratePromo) : "—", f.ratePromo ? money(f.promoAmt) : "—"]] } } : null,
          { kv: [["Total", f.total ? money(f.total) : "Rate not set — enter Pratilipi's rate in Bill details"], ["In words", f.total && typeof mfAmountInWords === "function" ? mfAmountInWords(f.total) : ""], ["Rate", f.rateHour ? `${money(f.rateHour)} per finished hour (whole minutes)` : ""]].filter(x => x[1]) },
          (bank.accNo || bank.upi) ? { heading: "Payment details", kv: [["Account name", bank.accName], ["Bank", [bank.bank, bank.branch].filter(Boolean).join(", ")], ["Account no.", bank.accNo], ["IFSC", bank.ifsc], ["UPI", bank.upi]].filter(x => x[1]) } : null,
          { signatures: ["For " + (B.name || "Media Faktory Studio")] }
        ].filter(Boolean),
        fileName: `Pratilipi Bill_${monthTitle(mk)}_${b.billNo || mk}.pdf`
      };
    });
  };
  window.mfPrArtistPdf = function () { const was = F.payMonth; F.payMonth = F.prMonth; try { mfStBookReportPdf(); } finally { F.payMonth = was; } };
  window.mfPrCsv = function () { const was = F.payMonth; F.payMonth = F.prMonth; try { mfStBookReportCsv(); } finally { F.payMonth = was; } };
  window.mfPrPay = function (name) { F.payMonth = F.prMonth; mfStPayout(name); };

  function renderMonthEnd() {
    const el = $("workspace_st_pratilipi"); if (!el) return;
    if (!canMonthEnd()) { el.innerHTML = `<div class="mf-empty"><b>Month-end is for the manager and accounts</b></div>`; return; }
    const d = draft(), mk = d.mk;
    const books = prBooks(), arts = prArtists();
    const sel = (opts, val, onch) => `<select onchange="${onch}" class="w-full bg-inset border border-line rounded-lg px-2 py-1.5 text-white outline-none text-[13px]">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const inp = (val, onch, cls = "", ph = "", type = "text") => `<input type="${type}" value="${esc(val ?? "")}" placeholder="${esc(ph)}" onchange="${onch}" class="w-full bg-inset border border-line rounded-lg px-2 py-1.5 text-white outline-none text-[13px] ${cls}">`;
    const bookOpts = (cur) => [["", "— audiobook —"], ...books.map(p => [p.id, p.title]), ...((cur && !books.some(p => p.id === cur)) ? [[cur, bookTitle(cur) || "(removed book)"]] : []), ["__new", "+ New audiobook…"]];
    const artOpts = (cur) => [["", "— artist —"], ...[...new Set([...arts, cur].filter(Boolean))].map(n => [n, n])];
    let totSec = 0, totPay = 0;
    const rowsHtml = d.rows.map((r, i) => {
      const auto = prAutoPay(r), pay = r.pay !== "" && r.pay !== undefined ? Number(r.pay) : auto; totSec += parseDur(r.dur); totPay += pay;
      return `<tr class="border-t border-line align-top">
        <td class="px-2 py-1.5 min-w-[170px]">${sel(bookOpts(r.projectId), r.projectId, `mfPrEdit('book',${i},'projectId',this.value)`)}</td>
        <td class="px-2 py-1.5 min-w-[120px]">${sel(artOpts(r.person), r.person, `mfPrEdit('book',${i},'person',this.value)`)}</td>
        <td class="px-2 py-1.5 w-[110px]">${inp(r.eps, `mfPrEdit('book',${i},'eps',this.value)`, "font-mono", "171 - 236")}</td>
        <td class="px-2 py-1.5 w-[110px]">${inp(r.dur, `mfPrEdit('book',${i},'dur',this.value)`, "font-mono text-right", "8:29:29")}</td>
        <td class="px-2 py-1.5 w-[120px]">${inp(r.pay, `mfPrEdit('book',${i},'pay',this.value)`, "font-mono text-right", String(auto), "number")}<div class="text-[10.5px] text-slate-500 text-right mt-0.5">${r.pay !== "" && r.pay !== undefined ? "typed · auto " + money(auto) : "auto"}</div></td>
        <td class="px-2 py-1.5 min-w-[140px]">${inp(r.note, `mfPrEdit('book',${i},'note',this.value)`, "", "Comment")}</td>
        <td class="px-1 py-1.5"><button type="button" class="mf-act" title="Remove row" onclick="mfPrRemove('book',${i})">✕</button></td></tr>`;
    }).join("");
    let promoCnt = 0, promoPay = 0;
    const promoHtml = d.promos.map((r, i) => {
      const auto = prPromoAuto(mk, r), pay = r.pay !== "" && r.pay !== undefined ? Number(r.pay) : auto; promoCnt += Number(r.count) || 0; promoPay += pay;
      return `<tr class="border-t border-line align-top">
        <td class="px-2 py-1.5 min-w-[140px]">${sel(artOpts(r.person), r.person, `mfPrEdit('promo',${i},'person',this.value)`)}</td>
        <td class="px-2 py-1.5 w-[90px]">${inp(r.count || "", `mfPrEdit('promo',${i},'count',this.value)`, "font-mono text-right", "4", "number")}</td>
        <td class="px-2 py-1.5 w-[110px]">${inp(r.dur, `mfPrEdit('promo',${i},'dur',this.value)`, "font-mono text-right", "0:05:29")}</td>
        <td class="px-2 py-1.5 w-[120px]">${inp(r.pay, `mfPrEdit('promo',${i},'pay',this.value)`, "font-mono text-right", String(auto), "number")}<div class="text-[10.5px] text-slate-500 text-right mt-0.5">${r.pay !== "" && r.pay !== undefined ? "typed" : "auto"}</div></td>
        <td class="px-1 py-1.5"><button type="button" class="mf-act" title="Remove row" onclick="mfPrRemove('promo',${i})">✕</button></td></tr>`;
    }).join("");
    const names = [...new Set([...d.rows.map(r => r.person), ...d.promos.map(r => r.person), ...monthRecs(mk).filter(l => l.summaryRow).map(l => l.person)].filter(Boolean))].sort();
    const pays = names.map(n => ({ n, owed: earningsFor(n, mk).amount, paid: paidTo(n, mk), st: artistMonthStatus(n, mk) }));
    const f = billFigures(mk), b = billOf(mk) || {};
    const dailyCount = monthRecs(mk).filter(l => !l.summaryRow && !l.selfLog && !l.noPay).length;
    const promoNote = S().promoPayFrom && mk < S().promoPayFrom ? "Promos before " + monthTitle(S().promoPayFrom) + " were not paid separately" : `${money(S().promoRate || 0)} per promo`;
    el.innerHTML = `
      ${pageHead("Pratilipi month-end", "Each month's audiobook figures: the bill to Pratilipi and every artist's payment", `
        <button type="button" class="mf-btn mf-btn-ghost" onclick="mfPrFill()" title="${dailyCount} recordings logged day by day this month">Fill from recording log${dailyCount ? ` (${dailyCount})` : ""}</button>
        <button type="button" class="mf-btn mf-btn-ghost" onclick="mfPrCsv()">CSV</button>
        <button type="button" class="mf-btn mf-btn-ghost" onclick="mfPrArtistPdf()">Artist report PDF</button>
        <button type="button" class="mf-btn mf-btn-primary" onclick="mfPrBillPdf()">Bill PDF</button>`)}
      <div class="flex flex-wrap gap-1.5">${monthList(12).map(([k, l]) => `<button type="button" onclick="mfPrMonth('${k}')" class="mf-chip" aria-pressed="${k === mk}">${esc(l)}</button>`).join("")}</div>
      <div class="mf-kpis">
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Output</div><div class="mf-kpi-value">${fmtDur(totSec) || "0"}</div><div class="mf-kpi-foot">${d.rows.length} book × artist rows</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Artist payment</div><div class="mf-kpi-value">${money(totPay + promoPay)}</div><div class="mf-kpi-foot">Books ${money(totPay)} · promos ${money(promoPay)}</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Promos</div><div class="mf-kpi-value">${d.promoProduced !== "" ? d.promoProduced : promoCnt}</div><div class="mf-kpi-foot">${promoCnt} voiced by artists</div></div>
        <div class="mf-kpi" onclick="mfPrBill()"><div class="mf-kpi-label">Bill to Pratilipi</div><div class="mf-kpi-value">${f.total ? money(f.total) : "—"}</div><div class="mf-kpi-foot">${esc(b.status || "Not billed")}${f.rateHour ? "" : " · set the rate"}</div></div>
      </div>
      ${d.dirty ? `<div class="mf-card p-3 flex flex-wrap items-center justify-between gap-2 border-amber-500/40"><span class="text-[13px] text-amber-200">Unsaved changes for ${esc(monthTitle(mk))}</span><span class="flex gap-2"><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfPrDiscard()">Discard</button><button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="mfPrSave()">Save month</button></span></div>` : ""}
      <div class="mf-card overflow-x-auto"><div class="mf-card-head"><div class="mf-card-title">Audiobooks · ${esc(monthTitle(mk))}</div><span class="mf-card-meta">Pay = whole minutes × (book's rate ÷ 60). Type an amount to override.</span></div>
        <table class="w-full text-[13px] min-w-[820px]"><thead><tr class="text-left text-[11px] uppercase tracking-wider text-slate-500"><th class="px-2 py-2">Audiobook</th><th class="px-2 py-2">Artist</th><th class="px-2 py-2">Episodes</th><th class="px-2 py-2 text-right">Duration</th><th class="px-2 py-2 text-right">Artist pay</th><th class="px-2 py-2">Comment</th><th></th></tr></thead>
        <tbody>${rowsHtml || `<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">No figures for ${esc(monthTitle(mk))} yet. Use <b>Fill from recording log</b> or add rows.</td></tr>`}
        ${d.rows.length ? `<tr class="border-t border-line bg-inset font-bold"><td class="px-2 py-2" colspan="3">Total</td><td class="px-2 text-right font-mono">${fmtDur(totSec)}</td><td class="px-2 text-right font-mono text-white">${money(totPay)}</td><td colspan="2"></td></tr>` : ""}</tbody></table>
        <div class="p-3"><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfPrAdd('book')">+ Add audiobook row</button></div></div>
      <div class="mf-card overflow-x-auto"><div class="mf-card-head"><div class="mf-card-title">Promos</div><span class="mf-card-meta">${esc(promoNote)}</span></div>
        <table class="w-full text-[13px] min-w-[520px]"><thead><tr class="text-left text-[11px] uppercase tracking-wider text-slate-500"><th class="px-2 py-2">Artist</th><th class="px-2 py-2 text-right">Promos</th><th class="px-2 py-2 text-right">Duration</th><th class="px-2 py-2 text-right">Pay</th><th></th></tr></thead>
        <tbody>${promoHtml || `<tr><td colspan="5" class="px-4 py-4 text-center text-slate-400">No promos entered.</td></tr>`}</tbody></table>
        <div class="p-3 flex flex-wrap items-center gap-3"><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfPrAdd('promo')">+ Add promo row</button>
          <label class="flex items-center gap-2 text-[13px] text-slate-300">Promos produced this month (for the bill) <input type="number" value="${esc(d.promoProduced)}" placeholder="${promoCnt}" onchange="mfPrEdit('produced',0,'',this.value)" class="w-20 bg-inset border border-line rounded-lg px-2 py-1 text-white outline-none font-mono text-right"></label></div></div>
      <div class="flex justify-end gap-2">${d.dirty ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfPrDiscard()">Discard changes</button>` : ""}<button type="button" class="mf-btn mf-btn-primary" onclick="mfPrSave()" ${d.dirty ? "" : "disabled"}>Save ${esc(monthTitle(mk))}</button></div>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Artist payments · ${esc(monthTitle(mk))}</div><span class="mf-card-meta">From saved figures</span></div>
          ${pays.length ? pays.map(x => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${esc(x.n)}</div><div class="mf-row-sub">Owed ${money(x.owed)} · paid ${money(x.paid)}</div></div>${tag(x.st[0], x.st[1])}
            <div class="mf-acts">${canArtistPay() && x.owed - x.paid > 0 ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfPrPay(${jsArg(x.n)})">Pay ${money(x.owed - x.paid)}</button>` : ""}</div></div>`).join("") : `<div class="mf-empty">Save the month's figures to see what each artist is owed.</div>`}</div>
        <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Bill to Pratilipi FM</div><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfPrBill()">Bill details</button></div>
          <div class="p-4 space-y-1.5 text-[13px]">
            <div class="flex justify-between"><span class="text-slate-400">Bill number</span><span class="font-mono text-white">${esc(b.billNo || "—")}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Finished audio</span><span class="font-mono text-white">${fmtDur(f.sec) || "0"}${f.rateHour ? " × " + money(f.rateHour) + "/h" : ""}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Promos</span><span class="font-mono text-white">${f.promoCount}${f.ratePromo ? " × " + money(f.ratePromo) : ""}</span></div>
            <div class="flex justify-between border-t border-line pt-1.5"><span class="text-slate-300 font-semibold">Total</span><span class="font-mono font-bold text-white">${f.total ? money(f.total) : "Set Pratilipi's rate in Bill details"}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Status</span>${tag(b.status || "Not billed", b.status === "Received" ? "green" : b.status === "Billed" || b.status === "Part received" ? "amber" : "slate")}</div>
            ${b.receivedOn ? `<div class="flex justify-between"><span class="text-slate-400">Received</span><span class="text-white">${esc(fmtDate(b.receivedOn))}${b.amountReceived ? " · " + money(b.amountReceived) : ""}</span></div>` : ""}
          </div></div>
      </div>`;
  }

  // -----------------------------------------------------------------------
  // v5.7 DAILY REPORT (engineers, Aparna, the manager)
  //  One report per person per day: task lines with time, type, what it was for and
  //  what came out of it. An engineer's recording line with an audiobook, artist and
  //  output becomes the recording entry used for artist pay and Pratilipi month-end.
  //  Artists' own entries are kept only to cross-check.
  // -----------------------------------------------------------------------
  const TASKS_ENG = ["Recording session", "Editing", "Mixing / mastering", "QC / checking", "Dubbing", "Music production", "Client meeting / call", "Studio upkeep", "Other"];
  const TASKS_OFFICE = ["Calls & follow-ups", "AI song", "Client meeting / visit", "Quotes & billing", "Social media / admin", "Other"];
  const AI_STAGES = ["Brief / lyrics", "Draft made", "Sent for approval", "Changes asked", "Delivered"];
  const TASK_STATUS = ["Done", "In progress", "Waiting"];
  const reportKind = (u) => { const r = u && (u.studioRole || ""); return r === "office" ? "office" : (r === "engineer" || r === "manager") ? "engineer" : ""; };
  const myKind = () => reportKind(getAllTeamUsersMap()[currentUser && currentUser.username] || {});
  const reporters = () => getActiveUsersList().filter(u => reportKind(u) && u.disabled !== true).sort((a, b) => String(a.displayName).localeCompare(String(b.displayName)));
  const repId = (username, d) => `dr_${username}_${d}`;
  const canSeeAllReports = () => ["admin", "manager", "accounts"].includes(stRole());
  const canReport = () => Boolean(myKind());
  const repOf = (username, d) => (state.stDailyReports || []).find(r => r.id === repId(username, d));
  const minsOf = (hm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || "").trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const taskMins = (t) => { const a = minsOf(t.from), b = minsOf(t.to); if (a === null || b === null) return 0; return b >= a ? b - a : b + 1440 - a; };
  const hrs = (mins) => mins ? `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m` : "0h";
  const epNumbers = (text) => (String(text || "").match(/\d+/g) || []).map(Number);

  // ---- Next episode for a series ---------------------------------------
  // Engineers' and the studio's entries count for engineers; an artist's own entries for the artist.
  function lastEpisode(projectId, selfLogFor) {
    let best = null;
    (state.stWorkLogs || []).forEach(l => {
      if (l.kind !== "recording" || l.promo || l.projectId !== projectId) return;
      if (selfLogFor ? !(l.selfLog && l.person === selfLogFor) && !l.summaryRow : l.selfLog) return;
      const n = epNumbers(l.unitsText); if (!n.length) return;
      const mx = Math.max(...n);
      if (!best || mx > best.max) best = { max: mx, l };
    });
    return best;
  }
  function nextEpisodeText(projectId, selfLogFor) {
    const b = lastEpisode(projectId, selfLogFor);
    return b ? { start: `${b.max + 1}-`, hint: `Last logged: Ep ${b.l.unitsText} · ${b.l.person}${b.l.summaryRow ? " (month total)" : ""} · ${fmtDate(b.l.dateIso)}` } : { start: "", hint: "" };
  }
  window.mfStNextEpisode = nextEpisodeText;
  const cleanEps = (t) => String(t || "").trim().replace(/\s*[-–]\s*$/, "").replace(/\s*[-–]\s*/, "-");

  // ---- Draft of the open report ----------------------------------------
  F.repDate = today(); F.repWho = ""; F.repTab = "mine";
  let repDraft = null;
  function blankTask(kind) { return { id: nid("t"), from: "", to: "", type: kind === "office" ? "Calls & follow-ups" : "Recording session", forId: "", client: "", artist: "", eps: "", out: "", desc: "", status: "Done" }; }
  function loadDraft(username, d) {
    const u = getAllTeamUsersMap()[username] || {};
    const ex = repOf(username, d);
    const kind = reportKind(u) || "engineer";
    const base = ex ? JSON.parse(JSON.stringify(ex)) : { id: repId(username, d), username, person: u.displayName || username, kind, dateIso: d, tasks: [blankTask(kind)], aiSongs: [], issues: "", tomorrow: "", submittedAt: 0 };
    base.tasks = base.tasks || []; base.aiSongs = base.aiSongs || [];
    return { rec: base, dirty: false, mine: currentUser && username === currentUser.username };
  }
  function draftFor() {
    const who = F.repWho || (currentUser && currentUser.username);
    if (!repDraft || repDraft.rec.id !== repId(who, F.repDate)) repDraft = loadDraft(who, F.repDate);
    return repDraft;
  }
  window.mfRepEdit = function (list, i, key, val) {
    const d = draftFor(); if (!d.mine) return;
    const r = d.rec;
    if (list === "rep") { r[key] = val; d.dirty = true; return; }       // textareas: no re-render while typing
    const arr = list === "ai" ? r.aiSongs : r.tasks; const t = arr[i]; if (!t) return;
    t[key] = val;
    if (list === "task" && (key === "forId" || key === "type") && t.type === "Recording session" && t.forId && !t.forId.includes(":") && !t.eps) {
      const n = nextEpisodeText(t.forId); if (n.start) t.eps = n.start;
    }
    if (key === "out") { const s = parseDur(val); t.out = s ? fmtDur(s) : val; }
    d.dirty = true; renderCurrent();
  };
  window.mfRepAdd = function (list) {
    const d = draftFor(); if (!d.mine) return;
    if (list === "ai") d.rec.aiSongs.push({ id: nid("ai"), title: "", client: "", stage: "Draft made", note: "" });
    else {
      const last = d.rec.tasks[d.rec.tasks.length - 1];
      const t = blankTask(d.rec.kind); if (last && last.to) t.from = last.to;
      d.rec.tasks.push(t);
    }
    d.dirty = true; renderCurrent();
  };
  window.mfRepRemove = function (list, i) { const d = draftFor(); if (!d.mine) return; (list === "ai" ? d.rec.aiSongs : d.rec.tasks).splice(i, 1); d.dirty = true; renderCurrent(); };
  window.mfRepDate = function (v) {
    if (repDraft && repDraft.dirty && !confirm("You have unsaved changes in this report. Discard them?")) return;
    repDraft = null; F.repDate = v || today(); renderCurrent();
  };
  window.mfRepWho = function (username) {
    if (repDraft && repDraft.dirty && !confirm("You have unsaved changes in this report. Discard them?")) return;
    repDraft = null; F.repWho = username; F.repTab = "mine"; renderCurrent();
  };
  window.mfRepTab = function (t) { F.repTab = t; if (t === "mine") F.repWho = ""; repDraft = null; renderCurrent(); };

  function forOptions(d) {
    const books = (state.stProjects || []).filter(p => !["Delivered", "Closed"].includes(p.stage));
    const jobs = (state.stSessions || []).filter(x => x.dateIso === d);
    return [["", "— what was it for? —"],
      ...books.map(p => [p.id, `${p.title}${p.client ? " · " + p.client : ""}`]),
      ...jobs.map(x => [`job:${x.id}`, `Studio job · ${x.work || ""} · ${x.client || x.job || ""}`]),
      ["other:", "Other client / general work"]];
  }
  const forLabel = (t) => {
    if (!t.forId) return t.client || "";
    if (t.forId.startsWith("job:")) { const j = (state.stSessions || []).find(x => x.id === t.forId.slice(4)); return j ? `${j.work || "Studio job"} · ${j.client || j.job || ""}` : "Studio job"; }
    if (t.forId.startsWith("other:")) return t.client || "Other";
    const p = (state.stProjects || []).find(x => x.id === t.forId); return p ? p.title : "";
  };
  const isBook = (t) => t.forId && !t.forId.includes(":") && ((state.stProjects || []).find(p => p.id === t.forId) || {}).workType === "audio_series";

  window.mfRepSave = function () {
    const d = draftFor(); if (!d.mine) return;
    const r = d.rec;
    r.tasks = r.tasks.filter(t => t.desc || t.forId || t.from || t.eps || t.out);
    for (let i = 0; i < r.tasks.length; i++) {
      const t = r.tasks[i];
      if (!t.from || !t.to || minsOf(t.from) === null || minsOf(t.to) === null) { showToast(`Line ${i + 1}: enter the time, from and to (like 10:00 and 12:30).`, "amber"); return; }
      if (!t.desc && !t.forId) { showToast(`Line ${i + 1}: say what it was for or what was done.`, "amber"); return; }
      if (t.type === "Recording session" && isBook(t)) {
        if (!t.artist) { showToast(`Line ${i + 1}: choose the voice artist recorded.`, "amber"); return; }
        if (!(parseDur(t.out) > 0)) { showToast(`Line ${i + 1}: enter the output duration (h:mm:ss) for the artist's pay.`, "amber"); return; }
        t.eps = cleanEps(t.eps);
      }
    }
    r.aiSongs = r.aiSongs.filter(a => a.title || a.client);
    const now = Date.now();
    state.stDailyReports = state.stDailyReports || [];
    const ex = state.stDailyReports.find(x => x.id === r.id);
    const rec = { ...r, minutes: r.tasks.reduce((s, t) => s + taskMins(t), 0), submittedAt: (ex && ex.submittedAt) || now, editedAt: ex ? now : 0, updatedAt: now };
    if (ex) Object.assign(ex, rec); else state.stDailyReports.unshift({ ...rec, createdAt: now });
    // Recording lines → the recording log (the figure used for pay)
    state.stWorkLogs = state.stWorkLogs || [];
    const keep = new Set();
    r.tasks.filter(t => t.type === "Recording session" && isBook(t)).forEach(t => {
      const id = `rec_${r.id}_${t.id}`; keep.add(id);
      const p = state.stProjects.find(x => x.id === t.forId), sec = parseDur(t.out);
      const lr = { kind: "recording", person: t.artist, dateIso: r.dateIso, projectId: t.forId, unitsText: t.eps, durSec: sec, workSec: taskMins(t) * 60, promo: false, promoCount: 0, note: t.desc || "", fromReport: r.id,
        summary: `Ep ${t.eps || "?"} · ${fmtDur(sec)} output${p ? " · " + p.title : ""} · ${t.from}–${t.to}` };
      const l = state.stWorkLogs.find(x => x.id === id);
      if (l) Object.assign(l, lr, { updatedAt: now }); else state.stWorkLogs.unshift({ id, createdBy: me(), createdAt: now, updatedAt: now, ...lr });
    });
    state.stWorkLogs.filter(l => l.fromReport === r.id && !keep.has(l.id)).map(l => l.id).forEach(id => { state.stWorkLogs = state.stWorkLogs.filter(l => l.id !== id); recordDeletedId(id); });
    repDraft = null;
    try { localStorage.setItem("mf_rep_nag_" + today(), "done"); } catch (e) {}
    saveAll(`Report for ${fmtDate(r.dateIso)} saved · ${hrs(rec.minutes)}`);
  };

  function callsOn(name, d) {
    const out = [];
    (state.stEnquiries || []).forEach(e => (e.calls || []).forEach(c => {
      const day = new Date(c.at); const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
      if (iso === d && c.by === name) out.push({ e, c });
    }));
    return out;
  }
  const newEnqOn = (name, d) => (state.stEnquiries || []).filter(e => e.dateIso === d && (e.createdBy === name || e.owner === name));

  function renderReportEditor(el) {
    const d = draftFor(), r = d.rec, ro = !d.mine;
    const arts = artistNames();
    const inp = (val, on, ph = "", cls = "", type = "text") => `<input type="${type}" ${ro ? "disabled" : ""} value="${esc(val ?? "")}" placeholder="${esc(ph)}" onchange="${on}" class="w-full bg-inset border border-line rounded-lg px-2 py-1.5 text-white outline-none text-[13px] ${cls}">`;
    const sel = (opts, val, on) => `<select ${ro ? "disabled" : ""} onchange="${on}" class="w-full bg-inset border border-line rounded-lg px-2 py-1.5 text-white outline-none text-[13px]">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
    const lab = (t) => `<div class="text-[10.5px] uppercase tracking-wider text-slate-500 mb-0.5">${t}</div>`;
    const types = r.kind === "office" ? TASKS_OFFICE : TASKS_ENG;
    const total = r.tasks.reduce((s, t) => s + taskMins(t), 0);
    const tasksHtml = r.tasks.map((t, i) => {
      const book = isBook(t), recLine = t.type === "Recording session" && book;
      const hint = recLine ? nextEpisodeText(t.forId).hint : "";
      return `<div class="mf-card p-3 space-y-2 ${recLine ? "border-purple-500/40" : ""}">
        <div class="flex items-center justify-between gap-2"><span class="text-[12px] font-bold text-slate-300">${i + 1}. ${esc(t.type)}${taskMins(t) ? ` · <span class="text-white">${hrs(taskMins(t))}</span>` : ""}</span>${ro ? "" : `<button type="button" class="mf-act" title="Remove line" onclick="mfRepRemove('task',${i})">✕</button>`}</div>
        <div class="grid grid-cols-2 sm:grid-cols-6 gap-2">
          <div>${lab("From")}${inp(t.from, `mfRepEdit('task',${i},'from',this.value)`, "10:00", "font-mono", "time")}</div>
          <div>${lab("To")}${inp(t.to, `mfRepEdit('task',${i},'to',this.value)`, "12:30", "font-mono", "time")}</div>
          <div class="col-span-2">${lab("Type of work")}${sel(types.map(x => [x, x]).concat(types.includes(t.type) ? [] : [[t.type, t.type]]), t.type, `mfRepEdit('task',${i},'type',this.value)`)}</div>
          <div class="col-span-2">${lab("For")}${sel(forOptions(r.dateIso).concat(t.forId && !forOptions(r.dateIso).some(o => o[0] === t.forId) ? [[t.forId, forLabel(t)]] : []), t.forId, `mfRepEdit('task',${i},'forId',this.value)`)}</div>
          ${t.forId === "other:" ? `<div class="col-span-2 sm:col-span-3">${lab("Client / what")}${inp(t.client, `mfRepEdit('task',${i},'client',this.value)`, "e.g. Walk-in, wedding song for Rahul")}</div>` : ""}
          ${book ? `<div class="col-span-2">${lab(t.type === "Recording session" ? "Voice artist" : "Artist (optional)")}${sel([["", "— artist —"], ...[...new Set([...arts, t.artist].filter(Boolean))].map(n => [n, n])], t.artist, `mfRepEdit('task',${i},'artist',this.value)`)}</div>
            <div>${lab("Episodes")}${inp(t.eps, `mfRepEdit('task',${i},'eps',this.value)`, "253-260", "font-mono")}</div>
            <div>${lab(t.type === "Recording session" ? "Output (h:mm:ss)" : "Output")}${inp(t.out, `mfRepEdit('task',${i},'out',this.value)`, "0:48:10", "font-mono")}</div>` : ""}
          <div class="col-span-2 sm:col-span-5">${lab("What was done")}${inp(t.desc, `mfRepEdit('task',${i},'desc',this.value)`, recLine ? "e.g. recorded with retakes, noise cleaned" : "e.g. mixed 2 songs, sent rough cut to client")}</div>
          <div>${lab("Status")}${sel(TASK_STATUS, t.status, `mfRepEdit('task',${i},'status',this.value)`)}</div>
        </div>
        ${hint ? `<div class="text-[11.5px] text-purple-200/80">${esc(hint)} · this line is the artist's recording entry for pay</div>` : ""}
      </div>`;
    }).join("");
    const calls = r.kind === "office" ? callsOn(r.person, r.dateIso) : [];
    const newEnq = r.kind === "office" ? newEnqOn(r.person, r.dateIso) : [];
    const conv = calls.filter(x => x.c.outcome === "converted").length;
    const aiHtml = r.aiSongs.map((a, i) => `<div class="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end border-t border-line pt-2 first:border-t-0 first:pt-0">
      <div class="col-span-2">${lab("Song")}${inp(a.title, `mfRepEdit('ai',${i},'title',this.value)`, "e.g. Birthday song for Anu")}</div>
      <div class="col-span-2 sm:col-span-1">${lab("Client")}${inp(a.client, `mfRepEdit('ai',${i},'client',this.value)`, "Name")}</div>
      <div>${lab("Stage")}${sel(AI_STAGES, a.stage, `mfRepEdit('ai',${i},'stage',this.value)`)}</div>
      <div class="col-span-2 sm:col-span-1">${lab("Note")}${inp(a.note, `mfRepEdit('ai',${i},'note',this.value)`, "")}</div>
      <div class="text-right">${ro ? "" : `<button type="button" class="mf-act" onclick="mfRepRemove('ai',${i})">✕</button>`}</div></div>`).join("");
    el.innerHTML += `
      <div class="flex flex-wrap items-center gap-2">
        <input type="date" value="${esc(F.repDate)}" max="${today()}" onchange="mfRepDate(this.value)" class="bg-inset border border-line rounded-lg px-2.5 py-1.5 text-white outline-none text-[13px] [color-scheme:dark]">
        <button type="button" class="mf-chip" aria-pressed="${F.repDate === today()}" onclick="mfRepDate('${today()}')">Today</button>
        <button type="button" class="mf-chip" aria-pressed="${F.repDate === addDays(today(), -1)}" onclick="mfRepDate('${addDays(today(), -1)}')">Yesterday</button>
        <span class="text-[13px] text-slate-400 ml-1">${esc(r.person)} · ${new Date(r.dateIso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</span>
        ${repOf(r.username, r.dateIso) ? tag("Filed " + new Date(repOf(r.username, r.dateIso).submittedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }), "green") : tag("Not filed yet", "amber")}
      </div>
      <div class="mf-kpis">
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Time logged</div><div class="mf-kpi-value">${hrs(total)}</div><div class="mf-kpi-foot">${r.tasks.length} line${r.tasks.length === 1 ? "" : "s"}</div></div>
        ${r.kind === "office" ? `<div class="mf-kpi cursor-default"><div class="mf-kpi-label">Calls logged</div><div class="mf-kpi-value">${calls.length}</div><div class="mf-kpi-foot">${conv} converted · ${newEnq.length} new enquiries</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">AI songs</div><div class="mf-kpi-value">${r.aiSongs.length}</div><div class="mf-kpi-foot">${r.aiSongs.filter(a => a.stage === "Delivered").length} delivered</div></div>`
        : `<div class="mf-kpi cursor-default"><div class="mf-kpi-label">Recorded output</div><div class="mf-kpi-value">${fmtDur(r.tasks.filter(t => t.type === "Recording session").reduce((s, t) => s + (parseDur(t.out) || 0), 0)) || "0"}</div><div class="mf-kpi-foot">${r.tasks.filter(t => t.type === "Recording session").length} recording line(s)</div></div>`}
      </div>
      <div class="space-y-3">${tasksHtml || `<div class="mf-card"><div class="mf-empty">No work lines yet.</div></div>`}</div>
      ${ro ? "" : `<div><button type="button" class="mf-btn mf-btn-ghost" onclick="mfRepAdd('task')">+ Add a line</button></div>`}
      ${r.kind === "office" ? `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Calls from the enquiry register</div><span class="mf-card-meta">Counted automatically</span></div>
        ${calls.length ? calls.map(x => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${esc(x.e.client || x.e.phone || "")}${x.e.requirement ? ` · <span class="font-normal text-slate-400">${esc(x.e.requirement)}</span>` : ""}</div><div class="mf-row-sub">${esc(x.c.label || x.c.outcome)}${x.c.note ? " · " + esc(x.c.note) : ""} · ${new Date(x.c.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</div></div></div>`).join("") : `<div class="mf-empty">No calls logged on ${esc(fmtDate(r.dateIso))}. Use <b>Log a call</b> in Enquiries and they appear here.</div>`}</div>` : ""}
      ${r.kind === "office" || r.aiSongs.length ? `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">AI songs worked on</div>${ro ? "" : `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfRepAdd('ai')">+ AI song</button>`}</div><div class="p-3 space-y-2">${aiHtml || `<div class="text-[13px] text-slate-500">None today.</div>`}</div></div>` : (ro ? "" : `<div><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfRepAdd('ai')">+ AI song</button></div>`)}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div class="mf-card p-3">${lab("Problems / issues today")}<textarea ${ro ? "disabled" : ""} rows="3" oninput="mfRepEdit('rep',0,'issues',this.value)" class="w-full bg-inset border border-line rounded-lg px-2.5 py-2 text-white outline-none text-[13px]" placeholder="e.g. mic stand broken, client didn't come">${esc(r.issues || "")}</textarea></div>
        <div class="mf-card p-3">${lab("Plan for tomorrow")}<textarea ${ro ? "disabled" : ""} rows="3" oninput="mfRepEdit('rep',0,'tomorrow',this.value)" class="w-full bg-inset border border-line rounded-lg px-2.5 py-2 text-white outline-none text-[13px]" placeholder="e.g. Mazhathullikal 261-270 with Sachna, mix Rahul's song">${esc(r.tomorrow || "")}</textarea></div>
      </div>
      ${ro ? "" : `<div class="flex justify-end gap-2"><button type="button" class="mf-btn mf-btn-primary" onclick="mfRepSave()">${repOf(r.username, r.dateIso) ? "Save changes" : "Submit report"}</button></div>`}`;
  }

  function renderTeamReports(el) {
    const d = F.repDate;
    const people = reporters();
    el.innerHTML += `
      <div class="flex flex-wrap items-center gap-2">
        <input type="date" value="${esc(d)}" max="${today()}" onchange="mfRepDate(this.value)" class="bg-inset border border-line rounded-lg px-2.5 py-1.5 text-white outline-none text-[13px] [color-scheme:dark]">
        <button type="button" class="mf-chip" aria-pressed="${d === today()}" onclick="mfRepDate('${today()}')">Today</button>
        <button type="button" class="mf-chip" aria-pressed="${d === addDays(today(), -1)}" onclick="mfRepDate('${addDays(today(), -1)}')">Yesterday</button>
      </div>
      <div class="mf-card">${people.map(u => { const r = repOf(u.username, d); const late = !r && d === today() && nowHM() >= dueTime(reportKind(u));
        return `<div class="mf-row"><div class="mf-row-main" onclick="mfRepWho(${jsArg(u.username)})"><div class="mf-row-title">${esc(u.displayName)} <span class="text-[12px] font-normal text-slate-500">${reportKind(u) === "office" ? "Enquiries & AI songs" : u.studioRole === "manager" ? "Studio manager" : "Audio engineer"}</span></div>
          <div class="mf-row-sub">${r ? `${hrs(r.minutes || 0)} · ${(r.tasks || []).length} lines${(r.aiSongs || []).length ? ` · ${(r.aiSongs || []).length} AI songs` : ""}${r.issues ? " · issue noted" : ""} · filed ${new Date(r.submittedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : `Due by ${fmt12(dueTime(reportKind(u)))}`}</div></div>
          ${r ? tag("Filed", "green") : tag(late ? "Missing" : "Not yet", late ? "red" : "slate")}</div>`; }).join("") || `<div class="mf-empty">No engineers or office staff set up for the studio.</div>`}</div>`;
  }

  function renderReports() {
    const el = $("workspace_st_report"); if (!el) return;
    const team = canSeeAllReports();
    if (!team && !canReport()) { el.innerHTML = `<div class="mf-empty"><b>Daily reports are for the engineers and the enquiry desk</b></div>`; return; }
    const tab = !canReport() ? (F.repWho ? "mine" : "team") : F.repTab;
    const viewing = F.repWho && (getAllTeamUsersMap()[F.repWho] || {}).displayName;
    el.innerHTML = pageHead("Daily report", team ? "What everyone did each day, with weekly and monthly reports" : `Fill in before ${fmt12(dueTime(myKind()))}: what you worked on today, line by line`, `
      <button type="button" class="mf-btn mf-btn-ghost" onclick="mfRepReport()">Weekly / monthly report</button>`) +
      (team ? `<div class="flex flex-wrap gap-1.5">${canReport() ? `<button type="button" class="mf-chip" aria-pressed="${tab === "mine" && !F.repWho}" onclick="mfRepTab('mine')">My report</button>` : ""}<button type="button" class="mf-chip" aria-pressed="${tab === "team"}" onclick="mfRepTab('team')">Team</button>${viewing ? `<button type="button" class="mf-chip" aria-pressed="true">${esc(viewing)}</button>` : ""}</div>` : "");
    if (tab === "team") renderTeamReports(el); else renderReportEditor(el);
  }

  // ---- Reminders: 6 PM for the enquiry desk, 7 PM for engineers ----------
  const nowHM = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const dueTime = (kind) => kind === "office" ? (S().reportTimeOffice || "18:00") : (S().reportTimeEngineer || "19:00");
  const fmt12 = (hm) => { const [h, m] = String(hm).split(":").map(Number); return `${((h + 11) % 12) + 1}${m ? ":" + String(m).padStart(2, "0") : ""} ${h >= 12 ? "PM" : "AM"}`; };
  function reportDueNow() {
    if (!currentUser || !canReport()) return false;
    return nowHM() >= dueTime(myKind()) && !repOf(currentUser.username, today());
  }
  window.mfStReportBanner = function () {
    if (!currentUser || !canReport()) return "";
    const filed = repOf(currentUser.username, today());
    if (filed) return `<div class="mf-card p-3 flex flex-wrap items-center justify-between gap-2 border-emerald-500/30"><span class="text-[13px] text-emerald-200">Today's report is filed · ${hrs(filed.minutes || 0)}</span><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="F_openReport()">Open</button></div>`;
    const due = reportDueNow();
    return `<div class="mf-card p-3 flex flex-wrap items-center justify-between gap-2 ${due ? "border-red-500/50 bg-red-500/5" : "border-amber-500/30"}"><span class="text-[13px] ${due ? "text-red-200 font-semibold" : "text-amber-200"}">${due ? `Your daily report is due (${fmt12(dueTime(myKind()))}). Fill it in before you leave.` : `Today's report is due by ${fmt12(dueTime(myKind()))}.`}</span><button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="F_openReport()">Fill today's report</button></div>`;
  };
  window.F_openReport = function () { F.repDate = today(); F.repWho = ""; F.repTab = "mine"; repDraft = null; switchWorkspaceTab("st_report"); };
  window.mfStReportsTodayCard = function () {
    if (!canSeeAllReports()) return "";
    const people = reporters(); if (!people.length) return "";
    const t = today();
    return `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-cyan-400"></span>Daily reports today</div><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfRepTab('team');switchWorkspaceTab('st_report')">Open</button></div>
      <div class="p-3 flex flex-wrap gap-2">${people.map(u => { const r = repOf(u.username, t); const late = !r && nowHM() >= dueTime(reportKind(u)); return `<button type="button" onclick="mfRepWho(${jsArg(u.username)});switchWorkspaceTab('st_report')" class="px-2.5 py-1 rounded-lg border text-[12.5px] cursor-pointer ${r ? "border-emerald-500/40 text-emerald-200 bg-emerald-500/10" : late ? "border-red-500/40 text-red-200 bg-red-500/10" : "border-line text-slate-400"}">${r ? "✓" : late ? "!" : "·"} ${esc(u.displayName)}${r ? " · " + hrs(r.minutes || 0) : ""}</button>`; }).join("")}</div></div>`;
  };
  function nag() {
    try {
      if (!reportDueNow()) return;
      const key = "mf_rep_nag_" + today();
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "shown");
      showToast("Your daily report is due. Open Studio › Daily report.", "amber");
      if (window.Notification && Notification.permission === "granted") new Notification("Media Faktory Studio", { body: "Your daily report is due. Fill it in before you leave." });
    } catch (e) {}
  }
  setInterval(nag, 120000); setTimeout(nag, 8000);
  window.mfStNotifyOn = function () { if (window.Notification) Notification.requestPermission().then(p => showToast(p === "granted" ? "Reminders will pop up on this device." : "Reminders stay inside the app on this device.", p === "granted" ? "emerald" : "amber")); };

  // ---- Weekly and monthly reports (PDF) ----------------------------------
  function weekStart(d) { const x = new Date(d + "T00:00:00"); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return isoOf(x); }
  const isoOf = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  function periodOf(p, from, to) {
    const t = today();
    if (p === "this_week") return [weekStart(t), t];
    if (p === "last_week") { const s = addDays(weekStart(t), -7); return [s, addDays(s, 6)]; }
    if (p === "this_month") return [t.slice(0, 8) + "01", t];
    if (p === "last_month") { const d = new Date(t.slice(0, 8) + "01T00:00:00"); d.setDate(0); return [isoOf(d).slice(0, 8) + "01", isoOf(d)]; }
    return [from || t, to || t];
  }
  window.mfRepReport = function () {
    const people = reporters();
    const mineOnly = !canSeeAllReports();
    const opts = mineOnly ? [[currentUser.username, me()]] : [["__all", "Whole team"], ...people.map(u => [u.username, u.displayName])];
    const SECTIONS = [["summary", "Summary"], ["types", "Time by type of work"], ["projects", "By project / client"], ["output", "Recordings and output"], ["office", "Calls and AI songs"], ["days", "Day by day"], ["issues", "Problems raised"], ["plans", "Plans noted"]];
    modal("Weekly / monthly report", `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${field(["who", "Who", "select", opts], mineOnly ? currentUser.username : "__all")}
        ${field(["period", "Period", "select", [["this_week", "This week"], ["last_week", "Last week"], ["this_month", "This month"], ["last_month", "Last month"], ["custom", "Choose dates"]]], "this_week")}
        ${field(["from", "From (for chosen dates)", "date"], addDays(today(), -6))}${field(["to", "To", "date"], today())}
      </div>
      <div class="mt-3 text-[12.5px] font-bold text-slate-300">Include</div>
      <div class="mt-1.5 flex flex-wrap gap-2">${SECTIONS.map(([k, l]) => `<label class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-inset border border-line cursor-pointer text-[13px] text-slate-200"><input type="checkbox" data-sec="${k}" checked class="w-4 h-4 accent-pink-600">${l}</label>`).join("")}</div>
      <div class="grid grid-cols-1 gap-3 mt-3">
        ${field(["highlights", "Highlights (optional)", "textarea", "e.g. finished Kanalazhi; new client from Kochi"], "")}
        ${mineOnly ? "" : field(["remarks", "Manager's remarks (optional)", "textarea", "Comments, targets for next week…"], "")}
      </div>`, (root) => {
      const v = readFields(root);
      const secs = new Set([...root.querySelectorAll("[data-sec]:checked")].map(b => b.dataset.sec));
      const [from, to] = periodOf(v.period, v.from, v.to);
      if (from > to) { showToast("The start date is after the end date.", "amber"); return false; }
      buildReportPdf(v.who, from, to, secs, v.highlights || "", v.remarks || "", v.period);
    }, { saveLabel: "Make PDF" });
  };
  function buildReportPdf(who, from, to, secs, highlights, remarks, period) {
    mfRunReportPdf(() => {
      const users = who === "__all" ? reporters() : [getAllTeamUsersMap()[who]].filter(Boolean);
      const reps = (state.stDailyReports || []).filter(r => r.dateIso >= from && r.dateIso <= to && users.some(u => u.username === r.username)).sort((a, b) => a.dateIso.localeCompare(b.dateIso) || String(a.person).localeCompare(String(b.person)));
      const tasks = reps.flatMap(r => (r.tasks || []).map(t => ({ ...t, r })));
      const mins = tasks.reduce((s, t) => s + taskMins(t), 0);
      const recLines = tasks.filter(t => t.type === "Recording session" && parseDur(t.out) > 0);
      const outSec = recLines.reduce((s, t) => s + parseDur(t.out), 0);
      const ai = reps.flatMap(r => (r.aiSongs || []).map(a => ({ ...a, r })));
      const office = users.filter(u => reportKind(u) === "office");
      let callN = 0, convN = 0, newN = 0;
      office.forEach(u => { for (let d = from; d <= to; d = addDays(d, 1)) { const c = callsOn(u.displayName, d); callN += c.length; convN += c.filter(x => x.c.outcome === "converted").length; newN += newEnqOn(u.displayName, d).length; } });
      let workDays = 0; for (let d = from; d <= to; d = addDays(d, 1)) if (new Date(d + "T00:00:00").getDay() !== 0) workDays++;
      const title = who === "__all" ? "Studio team" : users[0] ? users[0].displayName : "";
      const label = { this_week: "Weekly report", last_week: "Weekly report", this_month: "Monthly report", last_month: "Monthly report" }[period] || "Work report";
      const group = (keyFn) => { const g = {}; tasks.forEach(t => { const k = keyFn(t); const x = g[k] = g[k] || { mins: 0, n: 0, out: 0 }; x.mins += taskMins(t); x.n++; x.out += parseDur(t.out) || 0; }); return Object.entries(g).sort((a, b) => b[1].mins - a[1].mins); };
      const blocks = [];
      if (highlights) blocks.push({ heading: "Highlights", kv: [["", highlights]] });
      if (secs.has("types") && tasks.length) blocks.push({ heading: "Time by type of work", table: { cols: [{ h: "Type", w: 2.4 }, { h: "Lines", w: 0.8, align: "right" }, { h: "Time", w: 1.2, align: "right" }, { h: "Share", w: 0.9, align: "right" }], rows: group(t => t.type).map(([k, x]) => [{ t: k, bold: true }, String(x.n), hrs(x.mins), mins ? Math.round(x.mins * 100 / mins) + "%" : ""]), foot: ["Total", String(tasks.length), hrs(mins), ""] } });
      if (secs.has("projects") && tasks.length) blocks.push({ heading: "By project / client", table: { cols: [{ h: "Project / client", w: 2.6 }, { h: "Time", w: 1.1, align: "right" }, { h: "Output", w: 1.1, align: "right" }], rows: group(t => forLabel(t) || "General").map(([k, x]) => [k, hrs(x.mins), x.out ? fmtDur(x.out) : ""]) } });
      if (secs.has("output") && recLines.length) blocks.push({ heading: "Recordings (used for artist pay)", table: { cols: [{ h: "Date", w: 1 }, { h: "Audiobook", w: 1.8 }, { h: "Artist", w: 1.1 }, { h: "Episodes", w: 1 }, { h: "Output", w: 1, align: "right" }, { h: "Engineer", w: 1.1 }], rows: recLines.map(t => [fmtDate(t.r.dateIso), forLabel(t), t.artist, t.eps, fmtDur(parseDur(t.out)), t.r.person]), foot: ["", "", "", "", fmtDur(outSec), ""] } });
      if (secs.has("office") && (office.length || ai.length)) {
        if (office.length) blocks.push({ heading: "Enquiry desk", kv: [["Calls logged", String(callN)], ["Converted on a call", String(convN)], ["New enquiries", String(newN)]] });
        if (ai.length) blocks.push({ heading: "AI songs", table: { cols: [{ h: "Date", w: 1 }, { h: "Song", w: 2 }, { h: "Client", w: 1.4 }, { h: "Stage", w: 1.3 }, { h: "By", w: 1 }], rows: ai.map(a => [fmtDate(a.r.dateIso), a.title, a.client, a.stage, a.r.person]) } });
      }
      if (secs.has("days") && reps.length) blocks.push({ heading: "Day by day", table: { cols: [{ h: "Date", w: 1 }, { h: "Person", w: 1 }, { h: "Time", w: 0.8, align: "right" }, { h: "What was done", w: 4 }], rows: reps.map(r => [fmtDate(r.dateIso), r.person, hrs(r.minutes || 0), (r.tasks || []).map(t => `${t.from}–${t.to} ${t.type}${forLabel(t) ? " · " + forLabel(t) : ""}${t.eps ? " · Ep " + t.eps : ""}${t.desc ? ": " + t.desc : ""}${t.status && t.status !== "Done" ? " (" + t.status + ")" : ""}`).join("\n")]) } });
      const issues = reps.filter(r => r.issues);
      if (secs.has("issues") && issues.length) blocks.push({ heading: "Problems raised", table: { cols: [{ h: "Date", w: 1 }, { h: "Person", w: 1 }, { h: "Problem", w: 4 }], rows: issues.map(r => [fmtDate(r.dateIso), r.person, r.issues]) } });
      const plans = reps.filter(r => r.tomorrow);
      if (secs.has("plans") && plans.length) blocks.push({ heading: "Plans noted", table: { cols: [{ h: "Date", w: 1 }, { h: "Person", w: 1 }, { h: "Plan for the next day", w: 4 }], rows: plans.map(r => [fmtDate(r.dateIso), r.person, r.tomorrow]) } });
      if (remarks) blocks.push({ heading: "Manager's remarks", kv: [["", remarks]] });
      blocks.push({ signatures: who === "__all" ? ["Studio manager", "Owner"] : [title, "Studio manager"] });
      const filedDays = new Set(reps.map(r => r.username + r.dateIso)).size;
      return {
        business: S().business, title: label.toUpperCase(), number: `${fmtDate(from)} – ${fmtDate(to)}`, subtitle: title,
        kpis: secs.has("summary") ? [{ label: "Reports filed", value: `${filedDays}/${workDays * users.length}`, tone: "ink" }, { label: "Time logged", value: hrs(mins), tone: "brand" }, { label: "Recorded output", value: fmtDur(outSec) || "0", tone: "ink" }, office.length ? { label: "Calls", value: String(callN), tone: "ink" } : { label: "Lines of work", value: String(tasks.length), tone: "ink" }] : [],
        blocks, fileName: `${label} - ${title} - ${from} to ${to}.pdf`
      };
    });
  }

  function applyRoleNav() {
    const r = stRole();
    document.body.dataset.stRole = r;
    document.querySelectorAll("#mfNavStudio .workspace-tab-btn, #mobileBottomNavStudio .mob-nav-btn, #mobileMoreSheetStudio [data-tab]").forEach(el => {
      const tab = el.dataset.tab || (el.id || "").replace(/^(tabBtn_|mobTabBtn_)/, "");
      if (!tab || tab === "st_more" || tab.startsWith("overview")) return;
      el.classList.toggle("hidden", !canTab(tab));
    });
    document.querySelectorAll("#mfNavStudio .mf-nav-group").forEach(g => {
      let n = g.nextElementSibling, any = false;
      while (n && !n.classList.contains("mf-nav-group")) { if (!n.classList.contains("hidden")) any = true; n = n.nextElementSibling; }
      g.classList.toggle("hidden", !any);
    });
  }

  // -----------------------------------------------------------------------
  // ROUTING, COUNTS, SEARCH
  // -----------------------------------------------------------------------
  const RENDER = { st_report: renderReports, st_pratilipi: renderMonthEnd, st_sessions: renderSessions, st_worklog: renderWorkLog, st_artistpay: renderArtistPay, st_mywork: renderMyWork, st_today: () => (stRole() === "engineer" ? renderEngineerToday() : renderToday()), st_enquiries: renderEnquiries, st_quotes: renderQuotes, st_projects: renderProjects, st_bookings: renderBookings, st_payments: renderPayments, st_settings: renderSettings, overview: renderOverview };
  function renderCurrent() { const fn = RENDER[state.activeTab]; if (fn && currentUser) { try { fn(); } catch (e) { console.error("Studio render", e); } } }

  function updateCounts() {
    if (!currentUser) return;
    const set = (id, n) => { const el = $(id); if (el) { el.textContent = n; el.dataset.zero = n ? "0" : "1"; } };
    set("navStTodayCount", stTodayCount()); set("mobStTodayCount", stTodayCount());
    set("navStEnqCount", (state.stEnquiries || []).filter(OPEN_ENQ).length); set("mobStEnqCount", stFollowUps().length);
    set("navStQuoteCount", (state.stQuotes || []).filter(q => q.status === "Draft" || q.status === "Sent").length);
    set("navStProjCount", (state.stProjects || []).filter(p => !["Delivered", "Closed"].includes(p.stage)).length);
    set("navStBookCount", (state.stBookings || []).filter(b => b.dateIso === today() && b.status !== "Cancelled").length);
    set("navStSessCount", canMoney() ? (state.stSessions || []).filter(s => s.payStatus === "Pending" || s.payStatus === "Part paid").length : 0);
    set("navStDueCount", (state.stProjects || []).filter(p => (p.value || 0) - paidFor(p) > 0 && ["Delivered", "Closed"].includes(p.stage)).length);
  }

  const _onTab = window.mfOnTabChanged;
  window.mfOnTabChanged = function (tab) {
    _onTab(tab);
    const isStudio = String(tab).startsWith("st_");
    if (allowed() === "both" && (isStudio || ["today", "enquiries", "generator", "quotations", "prebuilts", "master", "service", "builds", "reports", "admin"].includes(tab))) {
      const want = isStudio ? "studio" : "systems";
      if (view() !== want) { try { localStorage.setItem(PLATFORM_KEY, want); } catch {} applyPlatform(); }
    }
    if (tab === "overview") { document.querySelectorAll('[id^="tabBtn_overview"]').forEach(b => b.setAttribute("aria-current", "page")); }
    if (RENDER[tab]) renderCurrent();
  };

  // Keep people inside the platform they're assigned to
  const _switch = window.switchWorkspaceTab;
  window.switchWorkspaceTab = function (tab) {
    const a = allowed();
    if (currentUser && a === "studio" && !String(tab).startsWith("st_") && tab !== "overview") tab = stHome();
    if (currentUser && a === "systems" && String(tab).startsWith("st_")) tab = "today";
    if (currentUser && String(tab).startsWith("st_") && !canTab(tab)) tab = stHome();
    if (tab === "overview" && !isAdminUser()) tab = a === "studio" ? stHome() : "today";
    return _switch.call(this, tab);
  };

  const _after = window.mfAfterLogin;
  // v5.6 one-time update of saved studio settings: current engineers, promo pay
  function migrateV56() {
    if (!currentUser || !["admin", "manager"].includes(stRole())) return;
    const st = state.stSettings || {};
    if (st.v56) return;
    state.stSettings = { ...st, v56: true,
      engineers: ["Jishnu", "Shamil", "Sreejith"],
      promoRate: Number(st.promoRate) || 150,
      promoPayFrom: st.promoPayFrom || "2026-10",
      defaultArtistRate: Number(st.defaultArtistRate) || 500,
      updatedAt: Date.now() };
    persistDatabaseToStorage();
  }
  window.mfStMigrateV56 = migrateV56;
  // v5.7: eight requirements; recordings an artist logged themselves become cross-check entries
  function artistUserNames() { return new Set(Object.values(getAllTeamUsersMap()).filter(u => u.studioRole === "artist").map(u => u.displayName)); }
  function markSelfLogs() {
    const arts = artistUserNames(); let n = 0;
    (state.stWorkLogs || []).forEach(l => {
      if (l.kind === "recording" && !l.summaryRow && !l.selfLog && !l.fromReport && arts.has(l.createdBy) && l.createdBy === l.person) { l.selfLog = true; l.noPay = true; l.updatedAt = Date.now(); n++; }
    });
    return n;
  }
  function migrateV57() {
    if (!currentUser || !["admin", "manager", "office"].includes(stRole())) return;
    const st = state.stSettings || {};
    if (st.v57) return;
    window.mfStMigrateRequirements(); markSelfLogs();
    state.stSettings = { ...(state.stSettings || {}), v57: true, reportTimeOffice: st.reportTimeOffice || "18:00", reportTimeEngineer: st.reportTimeEngineer || "19:00", updatedAt: Date.now() };
    persistDatabaseToStorage();
  }
  window.mfAfterLogin = function (u, p) {
    try { migrateV56(); migrateV57(); } catch (e) { console.warn(e); }
    _after(u, p);
    applyPlatform();
    applyRoleNav();
    if (view() === "studio") switchWorkspaceTab(stHome());
    updateCounts();
  };
  const _applySess = window.applySessionUiAndPermissions;
  window.applySessionUiAndPermissions = function () {
    const r = _applySess.apply(this, arguments);
    applyPlatform();
    document.querySelectorAll("[data-plat-only]").forEach(el => el.classList.toggle("hidden", allowed() !== el.dataset.platOnly));
    applyRoleNav();
    const badge = document.getElementById("currentUserRoleBadge");
    if (badge && currentUser && allowed() === "studio" && STUDIO_ROLE_LABEL[stRole()]) badge.textContent = STUDIO_ROLE_LABEL[stRole()];
    updateCounts();
    return r;
  };
  const _refresh = window.refreshAllViews;
  window.refreshAllViews = function () {
    const r = _refresh.apply(this, arguments);
    updateCounts();
    if (RENDER[state.activeTab]) renderCurrent();
    return r;
  };

  (window.MF_SEARCH_PROVIDERS = window.MF_SEARCH_PROVIDERS || []).push(function (push) {
    if (allowed() === "systems" || stRole() === "artist") return;
    if (canTab("st_enquiries")) (state.stEnquiries || []).forEach(e => push("Studio enquiries", "SE", "brand", e.client || e.phone || "Client", [e.company, TYPES[e.workType]?.short, e.status].filter(Boolean).join(" · "), `${e.client} ${e.company} ${e.phone} ${e.notes} ${JSON.stringify(e.details || {})}`, () => { switchWorkspaceTab("st_enquiries"); mfStNewEnquiry(e.id); }, e.updatedAt));
    (state.stProjects || []).forEach(p => push("Studio projects", "SP", "purple", `${p.code} · ${p.title}`, [p.client, p.stage, p.engineer].filter(Boolean).join(" · "), `${p.code} ${p.title} ${p.client} ${p.phone} ${p.company}`, () => { switchWorkspaceTab("st_projects"); mfStOpenProject(p.id); }, p.updatedAt));
    if (canTab("st_quotes")) (state.stQuotes || []).forEach(q => push("Studio quotes", "SQ", "emerald", `${q.refCode} · ${q.client}`, [q.title, money(q.total), q.status].filter(Boolean).join(" · "), `${q.refCode} ${q.client} ${q.phone} ${q.title}`, () => { switchWorkspaceTab("st_quotes"); mfStOpenQuote(q.id); }, q.updatedAt));
    if (canTab("st_bookings")) (state.stBookings || []).filter(b => b.dateIso >= addDays(today(), -7)).forEach(b => push("Bookings", "BK", "sky", `${fmtDate(b.dateIso)} ${b.start}–${b.end} · ${b.room}`, [b.client, b.engineer, b.purpose].filter(Boolean).join(" · "), `${b.client} ${b.purpose} ${b.engineer} ${b.room}`, () => { switchWorkspaceTab("st_bookings"); mfStNewBooking(b.id); }, b.updatedAt));
  });
  (window.MF_ACTION_PROVIDERS = window.MF_ACTION_PROVIDERS || []).push(function () {
    const a = allowed();
    const out = [];
    if (a !== "systems") {
      const acts = [["st_enquiries", "Studio: new enquiry", () => { switchWorkspaceTab("st_enquiries"); mfStNewEnquiry(); }], ["st_quotes", "Studio: new quotation", () => mfStOpenQuote()], ["st_bookings", "Studio: book a session", () => mfStNewBooking()],
        ["st_projects", "Go to Studio projects", () => switchWorkspaceTab("st_projects")], ["st_payments", "Go to Studio payments", () => switchWorkspaceTab("st_payments")],
        ["st_worklog", "Go to Recording log", () => switchWorkspaceTab("st_worklog")], ["st_sessions", "Studio: new studio job", () => { switchWorkspaceTab("st_sessions"); mfStSession(); }],
        ["st_worklog", "Studio: log a recording (audiobook)", () => mfStRecording()], ["st_artistpay", "Go to Artist pay", () => switchWorkspaceTab("st_artistpay")], ["st_pratilipi", "Pratilipi month-end", () => switchWorkspaceTab("st_pratilipi")], ["st_report", "Daily report", () => F_openReport()], ["st_mywork", "Log today's studio work", () => mfStArtistDay()]];
      acts.forEach(([tab, label, fn]) => { if (canTab(tab)) out.push([label, "", fn]); });
    }
    if (a === "both") out.push(["Switch to Studio", "", () => mfSetPlatform("studio")], ["Switch to Systems store", "", () => mfSetPlatform("systems")]);
    if (isAdminUser()) out.push(["Owner overview", "", () => switchWorkspaceTab("overview")]);
    return out;
  });

  // Make the shared quick actions follow the platform being viewed
  const _quick = window.mfQuickNew;
  window.mfQuickNew = function (kind) {
    if (view() === "studio") {
      if (stRole() === "artist") return mfStArtistDay();
      if (kind === "enquiry" && !canTab("st_enquiries")) return;
      if (kind === "enquiry") { switchWorkspaceTab("st_enquiries"); return mfStNewEnquiry(); }
      if (kind === "quote") return mfStOpenQuote();
    }
    return _quick(kind);
  };

  function boot() {
    injectShell();
    applyPlatform();
    if (currentUser) {
      document.querySelectorAll("[data-plat-only]").forEach(el => el.classList.toggle("hidden", allowed() !== el.dataset.platOnly));
      const a = allowed();
      applyRoleNav();
      if (a === "studio" && !String(state.activeTab).startsWith("st_")) switchWorkspaceTab(stHome());
      else if (RENDER[state.activeTab]) switchWorkspaceTab(state.activeTab);
      updateCounts();
    }
  }
  // Add the studio screens as soon as the page exists, before the core restores the last screen.
  function early() { injectShell(); applyPlatform(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => { early(); setTimeout(boot, 5); });
  else { early(); setTimeout(boot, 5); }
  // Shared with the studio Google Sheet module (js/14-studio-sheet.js)
  window.mfStudioApi = { TYPES, UNITS, quoteTotals, fmtDur, voicesOf, S, canSettings,
    // v5.6 for the studio sheet
    entryPay: (l) => { if (l.promo) return (l.payAmount !== undefined && l.payAmount !== null && l.payAmount !== "") ? Math.round(Number(l.payAmount) || 0) : (promoPaid(l) ? (Number(l.promoCount) || 0) * (Number(S().promoRate) || 0) : 0); const p = (state.stProjects || []).find(x => x.id === l.projectId); return entryAmount(l, p ? artistRate(p, l.person) : (Number(S().defaultArtistRate) || 500)); },
    monthStatus: (name, mk) => artistMonthStatus(name, mk)[0], billFigures, fmtHM, isPratilipi, parseDur };
})();
