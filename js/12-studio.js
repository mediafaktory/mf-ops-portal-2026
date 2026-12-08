// =========================================================================
// MEDIA FAKTORY OPS v5.3 — STUDIO PLATFORM + TEAM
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
        ["service", "Service", "select", ["Recording", "Mixing", "Mastering", "Mix & Master", "Full production", "Jingle / ad music", "Cover song"]],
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
    engineers: ["Abhinav", "Jishnu", "Sreejith"],
    artists: [],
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
      <div class="mf-nav-group">Clients</div>
      ${navBtn("st_enquiries", "Enquiries", IC.chat, "navStEnqCount")}
      ${navBtn("st_quotes", "Quotations", IC.doc, "navStQuoteCount")}
      <div class="mf-nav-group">Production</div>
      ${navBtn("st_projects", "Projects", IC.wave, "navStProjCount")}
      ${navBtn("st_bookings", "Bookings", IC.cal, "navStBookCount")}
      <div class="mf-nav-group">Money</div>
      ${navBtn("st_payments", "Payments", IC.rupee, "navStDueCount")}
      ${navBtn("st_artistpay", "Artist pay", IC.rupee, "")}
      <div class="mf-nav-group">Team</div>
      ${navBtn("st_mywork", "My work", IC.sun, "")}
      ${navBtn("st_worklog", "Work log", IC.doc, "")}
      <div class="mf-nav-group">Setup</div>
      ${navBtn("st_settings", "Services & settings", IC.gear, "")}`;
    sysNav.parentNode.insertBefore(st, sysNav.nextSibling);
    $("navStTodayCount").classList.add("mf-count-hot");

    // sections
    const anchor = $("workspace_today");
    ["st_today", "st_enquiries", "st_quotes", "st_projects", "st_bookings", "st_payments", "st_settings", "st_worklog", "st_artistpay", "st_mywork", "overview"].forEach(t => {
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
      mb("st_mywork", "My work", IC.sun, "") +
      mb("st_quotes", "Quote", '<path stroke-linecap="round" d="M12 5v14M5 12h14"/>', "", true) + mb("st_projects", "Projects", IC.wave, "") + mb("st_worklog", "Log", IC.doc, "") + mb("st_artistpay", "Artist pay", IC.rupee, "") +
      mb("st_more", "More", '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', "");
    document.body.appendChild(mob);
    const sheet = document.createElement("div");
    sheet.id = "mobileMoreSheetStudio";
    sheet.className = "lg:hidden fixed inset-0 z-50 hidden items-end bg-black/60 backdrop-blur-sm";
    sheet.addEventListener("click", (e) => { if (e.target === sheet) mfToggleStudioSheet(false); });
    const si = (tab, label, icon, color) => `<button type="button" data-tab="${tab}" onclick="mfToggleStudioSheet(false); switchWorkspaceTab('${tab}')" class="mf-sheet-item"><span class="mf-sheet-ico bg-${color}-500/15 text-${color}-300"><svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${icon}</svg></span><span>${label}</span></button>`;
    sheet.innerHTML = `<div class="mf-sheet"><div class="mf-sheet-handle"></div><div class="mf-sheet-grid">
      ${si("st_bookings", "Bookings", IC.cal, "sky")}${si("st_payments", "Payments", IC.rupee, "emerald")}
      ${si("st_worklog", "Work log", IC.doc, "purple")}${si("st_artistpay", "Artist pay", IC.rupee, "amber")}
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
      st_enquiries: ["Studio enquiries", "Podcasts, music, dubbing and audio series leads"],
      st_quotes: ["Studio quotations", "Rate-card quotes with one-click A4 PDF"],
      st_projects: ["Projects", "Every project and episode, from script to delivery"],
      st_bookings: ["Bookings", "Rooms and engineers, by day and week"],
      st_payments: ["Payments", "Advances, balances and what's outstanding"],
      st_settings: ["Services & settings", "Services with descriptions and rates, rooms, team and studio business details"],
      st_worklog: ["Work log", "Engineers' episode progress and artists' studio days"],
      st_artistpay: ["Artist pay", "Voice artist earnings from final edited audio, payouts and balances"],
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
  function enquiryForm(e) {
    e = e || { workType: "audio_series", status: "New", source: "WhatsApp", nextFollowUp: addDays(today(), 1), owner: me(), details: {} };
    const t = TYPES[e.workType] || TYPES.audio_series;
    const base = [
      ["client", "Client / contact name", "text"], ["company", "Company / channel (optional)", "text"],
      ["phone", "Phone / WhatsApp", "tel"], ["email", "Email (optional)", "email"],
      ["workType", "Type of work", "select", TYPE_KEYS.map(k => [k, TYPES[k].label])], ["source", "Lead source", "select", SOURCES],
      ["budget", "Budget", "text", "e.g. 50k, ₹400/episode"], ["status", "Status", "select", ENQ_STATUS],
      ["nextFollowUp", "Next follow-up", "date"], ["owner", "Owner", "select", [...new Set([me(), ...getActiveUsersList().filter(u => mfUserPlatform(u) !== "systems").map(u => u.displayName)])]]
    ];
    return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${base.map(f => field(f, e[f[0]])).join("")}</div>
      <div class="mt-4 rounded-2xl border border-line p-4"><div id="mfStTypeTitle" class="text-[13px] font-bold text-white mb-3">${esc(t.label)} details</div>
      <div id="mfStTypeFields" class="grid grid-cols-1 sm:grid-cols-2 gap-3">${t.fields.map(f => field(["d_" + f[0], f[1], f[2], f[3]], (e.details || {})[f[0]])).join("")}</div></div>
      <div class="mt-4">${field(["notes", "Notes", "textarea", "What they need, references, deadlines…"], e.notes)}</div>`;
  }
  function wireTypeSwitch(root, e) {
    const sel = root.querySelector('[data-k="workType"]');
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
        <div class="mf-row-sub">${esc(detailSummary(e) || e.notes || "")}${e.budget ? " · " + esc(e.budget) : ""}${e.owner ? " · " + esc(e.owner) : ""}</div>
      </div>
      <div class="mf-acts">
        <button type="button" class="mf-act" title="Call" onclick="mfCall(${jsArg(e.phone)})">${ICON_CALL}</button>
        <button type="button" class="mf-act mf-act-wa" title="WhatsApp" onclick="mfOpenWhatsApp(${jsArg(e.phone)}, ${jsArg(waMsgEnquiry(e))})">${ICON_WA}</button>
        ${OPEN_ENQ(e) ? `<button type="button" class="mf-act" title="Snooze to tomorrow" onclick="mfStSnooze('${e.id}',1)">${ICON_SNZ}</button>
        <button type="button" class="mf-act" title="Mark followed up" onclick="mfStFollowed('${e.id}')">${ICON_OK}</button>` : ""}
        ${compact ? "" : `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm hidden sm:inline-flex" onclick="mfStQuoteFromEnquiry('${e.id}')">Quote</button>`}
      </div></div>`;
  }

  function renderEnquiries() {
    const q = F.enqQ.toLowerCase();
    const all = state.stEnquiries || [];
    const byType = (e) => F.enqType === "all" || e.workType === F.enqType;
    const bySt = (e) => F.enqStatus === "all" ? true : F.enqStatus === "open" ? OPEN_ENQ(e) : e.status === F.enqStatus;
    const list = all.filter(e => byType(e) && bySt(e) && (!q || `${e.client} ${e.company} ${e.phone} ${e.notes} ${JSON.stringify(e.details || {})}`.toLowerCase().includes(q)))
      .sort((a, b) => (OPEN_ENQ(b) - OPEN_ENQ(a)) || String(a.nextFollowUp || "9").localeCompare(String(b.nextFollowUp || "9")) || b.updatedAt - a.updatedAt);
    $("workspace_st_enquiries").innerHTML = `
      ${pageHead("Enquiries", `${all.filter(OPEN_ENQ).length} open · ${all.filter(e => e.status === "Confirmed").length} confirmed`, `<button type="button" class="mf-btn mf-btn-primary" onclick="mfStNewEnquiry()">+ New enquiry</button>`)}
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
        ${canArtistPay() ? field(["payAfterQC", "Count episodes for artist pay", "select", [["no", "When the engineer logs the final edit"], ["yes", "Only after QC passes"]]], pEdit.payAfterQC ? "yes" : "no") : ""}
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
      ${pageHead("Payments", `${money(totalDue)} outstanding · ${money(recvMonth)} received this month`, "")}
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
            ${f("engineers", "Engineers (comma separated)", st.engineers.join(", "))}${f("defaultArtistRate", "Default artist rate (₹ per edited hour)", st.defaultArtistRate || 500, "number")}
            <div class="sm:col-span-2">${field(["artistDirectory", "Voice artists — one per line: Name | phone | UPI ID", "textarea", "Arun | 9846000000 | arun@okaxis"], artistDirectory().map(a => [a.name, a.phone || "", a.upi || ""].join(" | ").replace(/( \| )+$/, "")).join("\n"))}</div>
            ${f("quotePrefix", "Quote number prefix", st.quotePrefix)}
          </div>
          <div class="flex justify-end"><button type="button" class="mf-btn mf-btn-primary" onclick="mfStSaveSettings()">Save settings</button></div>
        </div>
      </div>
      ${admin && typeof window.mfStudioSheetCard === "function" ? window.mfStudioSheetCard() : ""}`;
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
        </div>
      </div>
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
    return mfUserPlatform(u) !== "systems" ? "office" : "none";
  }
  window.mfStudioRole = stRole;
  const ROLE_TABS = {
    admin: "*", manager: "*",
    office: ["st_today", "st_enquiries", "st_quotes", "st_projects", "st_bookings", "st_payments", "st_worklog"],
    engineer: ["st_today", "st_projects", "st_bookings", "st_worklog"],
    artist: ["st_mywork"],
    accounts: ["st_artistpay", "st_worklog", "st_payments", "st_projects"],
    none: []
  };
  const ROLE_HOME = { artist: "st_mywork", accounts: "st_artistpay" };
  function canTab(t) { const r = ROLE_TABS[stRole()] || []; return r === "*" || r.includes(t); }
  const stHome = () => ROLE_HOME[stRole()] || "st_today";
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
  function earningsFor(name, monthKey) {
    const rows = []; let sec = 0, amount = 0, pendingSec = 0;
    (state.stProjects || []).forEach(p => {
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
    return { rows, sec, amount, pendingSec };
  }
  const payoutsFor = (name, monthKey) => (state.stArtistPayouts || []).filter(x => x.artist === name && (!monthKey || String(x.dateIso || "").startsWith(monthKey)));
  const paidTo = (name, monthKey) => payoutsFor(name, monthKey).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const balanceFor = (name) => earningsFor(name).amount - paidTo(name);

  function logEntry(entry) {
    state.stWorkLogs = state.stWorkLogs || [];
    state.stWorkLogs.unshift({ id: nid("stl"), createdBy: me(), createdAt: Date.now(), updatedAt: Date.now(), ...entry });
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
  window.mfStDelLog = (id) => del("stWorkLogs", id, "log entry");

  // ----- Artist payouts ---------------------------------------------------
  const PAYOUT_MODES = ["UPI", "Bank transfer", "Cash", "Cheque"];
  window.mfStPayout = function (artist, id) {
    if (!canArtistPay()) return;
    const ex = id ? state.stArtistPayouts.find(x => x.id === id) : null;
    const name = ex ? ex.artist : artist;
    const bal = balanceFor(name);
    const info = artistInfo(name);
    const v0 = ex || { amount: Math.max(0, bal), dateIso: today(), mode: info.upi ? "UPI" : "Bank transfer", ref: "", note: "" };
    modal(`Pay ${esc(name)}`, `<p class="text-[13px] text-slate-400 mb-3">Balance before this payment: <b class="text-white">${money(bal)}</b>${info.upi ? ` · UPI ${esc(info.upi)}` : ""}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${field(["amount", "Amount (₹)", "number"], v0.amount)}${field(["dateIso", "Date", "date"], v0.dateIso)}
      ${field(["mode", "Paid by", "select", PAYOUT_MODES], v0.mode)}${field(["ref", "Reference (UTR / cheque no.)", "text"], v0.ref)}
      <div class="sm:col-span-2">${field(["note", "Note", "text", "e.g. November settlement, Moonlight Detective"], v0.note)}</div></div>`, (root) => {
      const v = readFields(root);
      if (!(Number(v.amount) > 0)) { showToast("Enter an amount.", "amber"); return false; }
      const rec = { artist: name, amount: Number(v.amount), dateIso: v.dateIso, mode: v.mode, ref: v.ref, note: v.note, paidBy: me() };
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
      ${e.rows.map(r => `<div class="mf-card mt-4"><div class="mf-card-head"><div class="mf-card-title">${esc(r.p.title)}</div><span class="mf-card-meta">${fmtHours(r.sec)} × ${money(r.rate)}/hour = <b class="text-white">${money(r.amount)}</b></span></div>
        <div class="px-4 py-2 flex flex-wrap gap-1.5">${r.units.map(x => `<span class="mf-tag mf-tag-slate" title="${esc(x.u.editedBy || "")} · ${esc(x.u.editedOn || "")}">${esc(x.u.name)} · ${fmtDur(x.sec)}</span>`).join("")}</div></div>`).join("") || `<div class="mf-empty">No credited episodes${monthKey ? " in this period" : ""} yet.</div>`}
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
            rows: e.rows.map(r => [{ t: r.p.title, bold: true, sub: r.p.client || "" }, rangesText(r.units.map(x => x.u.name)), fmtHours(r.sec), money(r.rate), { t: money(r.amount), bold: true }]),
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
    artistNames().forEach(n => earningsFor(n, mk).rows.forEach(r => r.units.forEach(x => rows.push([n, r.p.title, x.u.name, (x.sec / 60).toFixed(2), r.rate, Math.round(x.sec / 3600 * r.rate), x.u.editedBy || "", x.u.editedOn || "", x.u.qcOk ? "Passed" : ""]))));
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = `Artist_Pay_${mk || "All"}.csv`;
    a.click();
  };

  F.payMonth = today().slice(0, 7);
  function monthOptions() {
    const out = [["all", "All time"]];
    for (let i = 0; i < 6; i++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; out.push([k, d.toLocaleDateString("en-IN", { month: "short", year: "numeric" })]); }
    return out;
  }

  function renderArtistPay() {
    const mk = F.payMonth === "all" ? "" : F.payMonth;
    const list = artistNames().map(n => { const e = earningsFor(n, mk); return { n, e, paid: paidTo(n, mk), bal: balanceFor(n) }; });
    const tot = list.reduce((s, x) => ({ sec: s.sec + x.e.sec, earned: s.earned + x.e.amount, paid: s.paid + x.paid, bal: s.bal + x.bal }), { sec: 0, earned: 0, paid: 0, bal: 0 });
    $("workspace_st_artistpay").innerHTML = `
      ${pageHead("Artist pay", "Worked out from the engineers' final edited durations × each project's rate per hour", `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStExportArtistCsv()">Export CSV</button>`)}
      ${chips("payMonth", monthOptions(), F.payMonth)}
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
        : `<div class="mf-empty"><b>No voice artists yet</b>Add artists in Services &amp; settings, or create a login with the "Voice artist" studio role.</div>`}</div>`;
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
    const all = visibleLogs();
    const people = [...new Set(all.map(l => l.person))].sort();
    const mk = F.logMonth === "all" ? "" : F.logMonth;
    const list = all.filter(l => (F.logPerson === "all" || l.person === F.logPerson) && (F.logKind === "all" || l.kind === F.logKind) && (!mk || String(l.dateIso).startsWith(mk)))
      .sort((a, b) => String(b.dateIso).localeCompare(String(a.dateIso)) || b.createdAt - a.createdAt);
    const byDay = {};
    list.forEach(l => { (byDay[l.dateIso] = byDay[l.dateIso] || []).push(l); });
    const active = audioProjects().filter(p => canAllLogs() || p.engineer === me() || p.qcBy === me() || stRole() === "engineer");
    $("workspace_st_worklog").innerHTML = `
      ${pageHead("Work log", "What engineers finished and which days artists came in", `
        ${canEpisodeLog() && active.length ? `<select onchange="if(this.value){mfStEpisodeLog(this.value); this.value='';}" class="mf-btn mf-btn-primary !pr-3 cursor-pointer"><option value="">Log episodes…</option>${active.map(p => `<option value="${p.id}">${esc(p.title)}</option>`).join("")}</select>` : ""}
        ${canAllLogs() ? `<button type="button" class="mf-btn mf-btn-ghost" onclick="mfStArtistDay()">+ Artist day</button>` : ""}`)}
      <div class="flex flex-wrap gap-3">
        ${chips("logKind", [["all", "Everything"], ["engineer", "Engineers' progress"], ["artist", "Artists' days"]], F.logKind)}
        ${chips("logMonth", monthOptions(), F.logMonth)}
      </div>
      ${people.length > 1 ? chips("logPerson", [["all", "Everyone"], ...people.map(p => [p, p])], F.logPerson) : ""}
      ${Object.keys(byDay).length ? Object.entries(byDay).map(([d, ls]) => `<div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">${new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</div><span class="mf-card-meta">${ls.length} entr${ls.length === 1 ? "y" : "ies"}</span></div>
        ${ls.map(l => { const p = state.stProjects.find(x => x.id === l.projectId); const mine = canAllLogs() || l.createdBy === me(); return `<div class="mf-row">
          <span class="mf-tag ${l.kind === "engineer" ? "mf-tag-sky" : "mf-tag-amber"}">${l.kind === "engineer" ? "Engineer" : "Artist"}</span>
          <div class="mf-row-main" ${l.kind === "artist" && mine ? `onclick="mfStArtistDay('${l.id}')"` : l.kind === "engineer" && p && canEpisodeLog() ? `onclick="mfStEpisodeLog('${p.id}','all')"` : ""}>
            <div class="mf-row-title">${esc(l.person)} · ${esc(p ? p.title : "Project")}</div>
            <div class="mf-row-sub">${esc(l.summary || "")}${l.createdBy && l.createdBy !== l.person ? ` · logged by ${esc(l.createdBy)}` : ""}</div></div></div>`; }).join("")}</div>`).join("")
        : `<div class="mf-card"><div class="mf-empty"><b>Nothing logged ${mk ? "this month" : "yet"}</b>Engineers log episodes from a project; artists log their studio days from "My work".</div></div>`}`;
  }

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
        <div class="mf-quick"><button type="button" class="mf-btn mf-btn-primary" onclick="mfStArtistDay()">+ Log today's work</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfStStatementPdf(${jsArg(me())})">My statement (PDF)</button><button type="button" class="mf-btn mf-btn-ghost" onclick="mfEditPayDetails()">My payment details</button></div></div>
      <div class="mf-kpis">
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">This month</div><div class="mf-kpi-value">${fmtHours(eMonth.sec) || "0"}</div><div class="mf-kpi-foot">${money(eMonth.amount)} earned</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">All time</div><div class="mf-kpi-value">${fmtHours(eAll.sec) || "0"}</div><div class="mf-kpi-foot">${money(eAll.amount)} earned</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Paid to you</div><div class="mf-kpi-value">${money(paidTo(name))}</div><div class="mf-kpi-foot">${pays.length} payment${pays.length === 1 ? "" : "s"}</div></div>
        <div class="mf-kpi cursor-default"><div class="mf-kpi-label">Balance</div><div class="mf-kpi-value ${eAll.amount - paidTo(name) > 0 ? "!text-amber-300" : ""}">${money(eAll.amount - paidTo(name))}</div><div class="mf-kpi-foot">${eAll.pendingSec ? fmtHours(eAll.pendingSec) + " waiting for QC" : "Up to date"}</div></div>
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">My studio days</div><span class="mf-card-meta">${days.length}</span></div>
          ${days.slice(0, 40).map(l => { const p = state.stProjects.find(x => x.id === l.projectId); return `<div class="mf-row"><div class="mf-row-main" onclick="mfStArtistDay('${l.id}')"><div class="mf-row-title">${fmtDate(l.dateIso)} · ${esc(p ? p.title : "")}</div><div class="mf-row-sub">${esc(l.summary || "")}</div></div></div>`; }).join("") || `<div class="mf-empty">Log each day you come in: date, project and the episodes you voiced.</div>`}</div>
        <div class="mf-card"><div class="mf-card-head"><div class="mf-card-title">Credited by the engineers</div><span class="mf-card-meta">Final edited audio</span></div>
          ${eAll.rows.map(r => `<div class="px-4 py-3 border-t border-line first:border-t-0"><div class="flex justify-between gap-3"><b class="text-white text-[13.5px]">${esc(r.p.title)}</b><span class="text-[12.5px] text-slate-400">${fmtHours(r.sec)} × ${money(r.rate)}/h = <b class="text-white">${money(r.amount)}</b></span></div>
            <div class="mt-2 flex flex-wrap gap-1.5">${r.units.map(x => `<span class="mf-tag mf-tag-slate">${esc(x.u.name)} · ${fmtDur(x.sec)}</span>`).join("")}</div></div>`).join("") || `<div class="mf-empty">Nothing credited yet. Episodes appear here once the engineer logs their final edit.</div>`}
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
        <p class="mf-hero-sub">${mine.length} project${mine.length === 1 ? "" : "s"} on your desk · ${sess.filter(b => b.dateIso === t).length} session${sess.filter(b => b.dateIso === t).length === 1 ? "" : "s"} today · ${myToday.length} log entr${myToday.length === 1 ? "y" : "ies"} today</p></div>
      <div class="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start">
        <div class="xl:col-span-3 mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-purple-400"></span>Your projects</div></div>
          ${mine.length ? mine.map(p => { const n = (p.units || []).length, d = (p.units || []).filter(u => u.durSec > 0).length; const u = (p.units || []).find(u => !(u.durSec > 0)); return `<div class="mf-row"><div class="mf-row-main" onclick="mfStOpenProject('${p.id}')"><div class="flex items-center gap-2 flex-wrap"><span class="mf-row-title">${esc(p.title)}</span>${typeTag(p.workType)}${p.dueDate ? tag((p.dueDate < t ? "Late · " : "Due ") + fmtDate(p.dueDate), p.dueDate < t ? "red" : "slate") : ""}</div><div class="mf-row-sub">${d}/${n} with final edit${u ? " · next: " + esc(u.name) : ""}</div></div><button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="mfStEpisodeLog('${p.id}')">Log episodes</button></div>`; }).join("")
          : `<div class="mf-empty">No projects assigned to you right now.</div>`}</div>
        <div class="xl:col-span-2 mf-card"><div class="mf-card-head"><div class="mf-card-title"><span class="w-2 h-2 rounded-full bg-sky-400"></span>Your sessions</div></div>
          ${sess.length ? sess.map(b => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${b.dateIso === t ? "" : "Tomorrow · "}${esc(b.start)}–${esc(b.end)} · ${esc(b.room)}</div><div class="mf-row-sub">${esc(b.client || b.purpose || "")}</div></div></div>`).join("") : `<div class="mf-empty">No sessions booked for you.</div>`}</div>
      </div>`;
  }

  // Role-aware navigation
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
  const RENDER = { st_worklog: renderWorkLog, st_artistpay: renderArtistPay, st_mywork: renderMyWork, st_today: () => (stRole() === "engineer" ? renderEngineerToday() : renderToday()), st_enquiries: renderEnquiries, st_quotes: renderQuotes, st_projects: renderProjects, st_bookings: renderBookings, st_payments: renderPayments, st_settings: renderSettings, overview: renderOverview };
  function renderCurrent() { const fn = RENDER[state.activeTab]; if (fn && currentUser) { try { fn(); } catch (e) { console.error("Studio render", e); } } }

  function updateCounts() {
    if (!currentUser) return;
    const set = (id, n) => { const el = $(id); if (el) { el.textContent = n; el.dataset.zero = n ? "0" : "1"; } };
    set("navStTodayCount", stTodayCount()); set("mobStTodayCount", stTodayCount());
    set("navStEnqCount", (state.stEnquiries || []).filter(OPEN_ENQ).length); set("mobStEnqCount", stFollowUps().length);
    set("navStQuoteCount", (state.stQuotes || []).filter(q => q.status === "Draft" || q.status === "Sent").length);
    set("navStProjCount", (state.stProjects || []).filter(p => !["Delivered", "Closed"].includes(p.stage)).length);
    set("navStBookCount", (state.stBookings || []).filter(b => b.dateIso === today() && b.status !== "Cancelled").length);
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
  window.mfAfterLogin = function (u, p) {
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
        ["st_worklog", "Go to Work log", () => switchWorkspaceTab("st_worklog")], ["st_artistpay", "Go to Artist pay", () => switchWorkspaceTab("st_artistpay")], ["st_mywork", "Log today's studio work", () => mfStArtistDay()]];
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
  window.mfStudioApi = { TYPES, UNITS, quoteTotals, fmtDur, voicesOf, S, canSettings };
})();
