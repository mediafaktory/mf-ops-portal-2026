// =========================================================================
// MEDIA FAKTORY OPS v5.6 — STUDIO GOOGLE SHEET (separate from the store sheet)
// Sends new or changed studio records to the studio's own Google Sheet.
// The receiving Apps Script is apps-script/studio-sheet/Code.gs (also shown in
// the app's setup guide with the secret key already filled in).
// =========================================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => escapeHtml(v);
  const CODE_GS = "/**\n * Media Faktory Studio: Google Sheet receiver (v5.7: one studio workbook, daily reports)\n * ------------------------------------------------------------\n * Paste this into Extensions > Apps Script of the NEW studio Google Sheet,\n * set SECRET below to the key shown in the app, then Deploy > New deployment >\n * Web app (Execute as: Me, Who has access: Anyone). Copy the /exec URL into the app.\n *\n * The app sends only new or changed studio records. Each tab is keyed by the ID\n * column; a newer record replaces the older row, an older one is ignored, and\n * deleted records are removed. This sheet is a copy for viewing and reports:\n * edits made here do not go back into the app.\n */\nvar SECRET = \"__SECRET__\";\n\nfunction doGet() {\n  return json_({ ok: true, app: \"Media Faktory Studio sheet\", sheet: SpreadsheetApp.getActive().getName() });\n}\n\nfunction doPost(e) {\n  var body;\n  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: \"Bad request\" }); }\n  if (!body || body.secret !== SECRET || SECRET === \"__SECRET__\" || !SECRET) return json_({ ok: false, error: \"Wrong secret key\" });\n  if (body.action === \"ping\") return json_({ ok: true, sheet: SpreadsheetApp.getActive().getName() });\n  if (body.action !== \"studioSync\") return json_({ ok: false, error: \"Unknown action\" });\n\n  var lock = LockService.getScriptLock();\n  if (!lock.tryLock(25000)) return json_({ ok: false, error: \"Sheet is busy, will retry\" });\n  try {\n    var ss = SpreadsheetApp.getActive();\n    var out = { ok: true, written: 0, skipped: 0, deleted: 0 };\n    var tabs = body.tabs || {};\n    var groups = body.replaceGroups || {};\n    Object.keys(tabs).forEach(function (name) {\n      var t = tabs[name];\n      var r = upsertTab_(ss, name, t.headers, t.rows || [], groups[name] || []);\n      out.written += r.written; out.skipped += r.skipped; out.deleted += r.deleted;\n    });\n    var dels = body.deletes || [];\n    if (dels.length) {\n      var set = {};\n      dels.forEach(function (id) { set[String(id)] = true; });\n      ss.getSheets().forEach(function (sh) { out.deleted += deleteRows_(sh, function (id) { return set[id] || set[id.split(\":\")[0]]; }); });\n    }\n    return json_(out);\n  } finally {\n    lock.releaseLock();\n  }\n}\n\n// Rows are arrays in header order. Column A is the ID, the last column is the\n// record's update time in ms (kept hidden) used to decide which copy is newer.\n// v5.7: tabs that were renamed keep their rows\nvar RENAMED_ = { \"Studio Jobs\": \"Daily Log\" };\nfunction upsertTab_(ss, name, headers, rows, replaceGroups) {\n  var sh = ss.getSheetByName(name);\n  if (!sh && RENAMED_[name] && ss.getSheetByName(RENAMED_[name])) { sh = ss.getSheetByName(RENAMED_[name]); try { sh.setName(name); } catch (e) {} }\n  sh = sh || ss.insertSheet(name);\n  var res = { written: 0, skipped: 0, deleted: 0 };\n  var width = headers.length;\n  if (sh.getLastRow() === 0) {\n    sh.getRange(1, 1, 1, width).setValues([headers]).setFontWeight(\"bold\").setBackground(\"#0f1b1e\").setFontColor(\"#ffffff\");\n    sh.setFrozenRows(1);\n    sh.hideColumns(width);   // _updatedAt (used to decide which copy is newer)\n    sh.hideColumns(1);       // ID (used to find the row again)\n  } else {\n    var cur = sh.getRange(1, 1, 1, Math.max(width, sh.getLastColumn())).getValues()[0];\n    if (cur.slice(0, width).join(\"\\u0001\") !== headers.join(\"\\u0001\")) {\n      sh.getRange(1, 1, 1, width).setValues([headers]).setFontWeight(\"bold\").setBackground(\"#0f1b1e\").setFontColor(\"#ffffff\");\n      try { sh.showColumns(1, Math.max(width, sh.getLastColumn())); sh.hideColumns(width); sh.hideColumns(1); } catch (e) {}   // columns moved: hide ID and _updatedAt again\n    }\n  }\n  var last = sh.getLastRow();\n  var index = {};\n  var stamps = [];\n  if (last > 1) {\n    var ids = sh.getRange(2, 1, last - 1, 1).getValues();\n    stamps = sh.getRange(2, width, last - 1, 1).getValues();\n    ids.forEach(function (r, i) { if (r[0] !== \"\") index[String(r[0])] = i + 2; });\n  }\n  // Groups (e.g. all episodes of a project): rows not in this push are removed.\n  if (replaceGroups.length) {\n    var keep = {};\n    rows.forEach(function (r) { keep[String(r[0])] = true; });\n    var g = {};\n    replaceGroups.forEach(function (k) { g[String(k)] = true; });\n    res.deleted += deleteRows_(sh, function (id) { return g[id.split(\":\")[0]] && !keep[id]; });\n    if (res.deleted) return upsertAfterDelete_(sh, headers, rows, res);\n  }\n  var appends = [];\n  rows.forEach(function (r) {\n    var id = String(r[0]);\n    var at = index[id];\n    if (at) {\n      var old = Number(stamps[at - 2] && stamps[at - 2][0]) || 0;\n      if (old > Number(r[width - 1] || 0)) { res.skipped++; return; }\n      sh.getRange(at, 1, 1, width).setValues([r]);\n    } else {\n      appends.push(r);\n    }\n    res.written++;\n  });\n  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, width).setValues(appends);\n  return res;\n}\n\nfunction upsertAfterDelete_(sh, headers, rows, res) {\n  var r2 = upsertTab_(sh.getParent(), sh.getName(), headers, rows, []);\n  res.written += r2.written; res.skipped += r2.skipped;\n  return res;\n}\n\nfunction deleteRows_(sh, match) {\n  var last = sh.getLastRow();\n  if (last < 2) return 0;\n  var ids = sh.getRange(2, 1, last - 1, 1).getValues();\n  var n = 0;\n  for (var i = ids.length - 1; i >= 0; i--) {\n    var id = String(ids[i][0]);\n    if (id && match(id)) { sh.deleteRow(i + 2); n++; }\n  }\n  return n;\n}\n\nfunction json_(o) {\n  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);\n}\n";
  const SENT_KEY = "mf_studio_sheet_sent_v3"; // v5.7 new columns and Daily Reports: everything is sent once more
  const STATUS_KEY = "mf_studio_sheet_status_v1";
  const API = () => window.mfStudioApi || {};
  const cfg = () => (API().S ? API().S() : (state.stSettings || {})).sheet || {};
  const ready = () => { const c = cfg(); return Boolean(c.url && c.secret); };
  const URL_RX = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;

  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  // ---- Rows -----------------------------------------------------------------
  const typeLabel = (k) => (API().TYPES && API().TYPES[k] && API().TYPES[k].label) || k || "";
  const unitLabel = (u) => ((API().UNITS || []).find(x => x[0] === u) || ["", u || ""])[1];
  const d = (iso) => iso ? String(iso).slice(0, 10) : "";
  const stamp = (ms) => ms ? new Date(ms).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "";
  const phone = (p) => p ? "'" + String(p) : "";
  const num = (n) => (n === "" || n == null || isNaN(Number(n))) ? "" : Number(n);
  const projById = (id) => (state.stProjects || []).find(p => p.id === id) || {};
  const paidFor = (pid) => (state.stPayments || []).filter(x => x.projectId === pid).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const durTxt = (s) => (API().fmtDur ? API().fmtDur(s) : String(s || ""));
  const voicesTxt = (u) => (API().voicesOf ? API().voicesOf(u) : []).map(v => v.sec ? `${v.name} ${durTxt(v.sec)}` : v.name).join(", ");

  // v5.6: one studio workbook, laid out like the studio's own sheets
  const txt = (v) => (v === "" || v == null) ? "" : "'" + String(v);   // keep "21-28" and "01 - 28" as text
  const hm = (sec) => (API().fmtHM ? API().fmtHM(sec) : "");
  const monthName = (mk) => mk ? "'" + new Date(mk + "-01T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "";   // text, not a date
  const hms = (sec) => { sec = Math.round(Number(sec) || 0); if (!sec) return ""; const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; };   // always h:mm:ss so Sheets reads it right
  const isMonthRow = (w) => w && w.kind === "recording" && w.summaryRow;
  const isDailyRec = (w) => w && w.kind === "recording" && !w.summaryRow;
  const TABS = [
    { name: "Enquiry Register", coll: "stEnquiries",
      headers: ["ID", "Date", "Name", "Phone", "Location", "Requirement", "Client has", "Work type", "Source", "Status", "Last call", "Next follow-up", "Handled by", "Budget", "Details", "Notes", "Last updated"],
      row: (e) => [e.id, d(e.dateIso), e.client || "", phone(e.phone), e.city || "", e.requirement || "", (e.songHas || []).map(k => ({ lyrics: "Lyrics", tune: "Tune", track: "Karaoke / track", reference: "Reference song" })[k] || k).join(", "), typeLabel(e.workType), e.source || "", e.status || "", e.lastCall || "", d(e.nextFollowUp), e.owner || "", e.budget || "", Object.entries(e.details || {}).filter(([k, v]) => v !== "" && v != null && k !== "service").map(([k, v]) => `${k}: ${v}`).join(" · "), e.notes || "", stamp(e.updatedAt)] },
    { name: "Daily Reports", coll: "stDailyReports", group: true,
      headers: ["ID", "Date", "Person", "Role", "From", "To", "Hours", "Type of work", "For", "Voice artist", "Episodes", "Output", "What was done", "Status", "Problems (day)", "Plan for next day (day)", "Filed at", "Last updated"],
      rows: (r) => {
        const role = r.kind === "office" ? "Enquiry desk" : "Engineer";
        const forOf = (t) => { if (!t.forId) return t.client || ""; if (t.forId.startsWith("job:")) { const j = (state.stSessions || []).find(x => x.id === t.forId.slice(4)); return j ? `Studio job · ${j.work || ""} · ${j.client || j.job || ""}` : "Studio job"; } if (t.forId.startsWith("other:")) return t.client || "Other"; return projById(t.forId).title || ""; };
        const mins = (t) => { const p = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x || "")); return m ? +m[1] * 60 + +m[2] : null; }; const a = p(t.from), b = p(t.to); return a === null || b === null ? 0 : (b >= a ? b - a : b + 1440 - a); };
        const filed = r.submittedAt ? stamp(r.submittedAt) : "";
        const out = (r.tasks || []).map((t, i) => [`${r.id}:${t.id}`, d(r.dateIso), r.person || "", role, t.from || "", t.to || "", mins(t) ? Math.round(mins(t) / 6) / 10 : "", t.type || "", forOf(t), t.artist || "", txt(t.eps), t.out ? hms(API().parseDur ? API().parseDur(t.out) : 0) || t.out : "", t.desc || "", t.status || "", i === 0 ? (r.issues || "") : "", i === 0 ? (r.tomorrow || "") : "", filed, stamp(r.updatedAt)]);
        (r.aiSongs || []).forEach(a => out.push([`${r.id}:${a.id}`, d(r.dateIso), r.person || "", role, "", "", "", "AI song", a.client || "", "", "", "", [a.title, a.note].filter(Boolean).join(" · "), a.stage || "", out.length ? "" : (r.issues || ""), out.length ? "" : (r.tomorrow || ""), filed, stamp(r.updatedAt)]));
        if (!out.length) out.push([`${r.id}:day`, d(r.dateIso), r.person || "", role, "", "", "", "", "", "", "", "", "", "", r.issues || "", r.tomorrow || "", filed, stamp(r.updatedAt)]);
        return out;
      } },
    { name: "Studio Jobs", coll: "stSessions",
      headers: ["ID", "Date", "Work", "Job / folder", "Client", "Contact", "Artist", "Engineer", "Start", "End", "Hours", "Amount", "Mode", "Payment status", "Paid so far", "Received by", "Deposited on", "Artist payment", "Artist paid", "Comments", "Last updated"],
      row: (x) => [x.id, d(x.dateIso), x.work || "", x.job || "", x.client || "", phone(x.phone), x.artists || "", x.engineers || "", x.start || "", x.end || "", x.durSec ? Math.round(Number(x.durSec) / 36) / 100 : "", num(x.amount), x.mode || "", x.payStatus || "", num(x.paidAmount), x.receivedBy || "", d(x.depositedOn), num(x.artistPay), x.artistPayTo || "", x.comments || "", stamp(x.updatedAt)] },
    { name: "Pratilipi Monthly", coll: "stWorkLogs", filter: isMonthRow,
      sig: (w) => `${w.updatedAt}|${API().monthStatus ? API().monthStatus(w.person, String(w.dateIso || "").slice(0, 7)) : ""}|${API().entryPay ? API().entryPay(w) : ""}`,
      headers: ["ID", "Month", "Audiobook", "Artist", "Episodes", "Duration (h:mm:ss)", "Promos", "Artist payment", "Status", "Comment", "Last updated"],
      row: (w) => { const mk = String(w.dateIso || "").slice(0, 7); return [w.id, monthName(mk), w.promo ? "Promos" : (projById(w.projectId).title || ""), w.person || "", txt(w.unitsText), w.durSec ? hms(w.durSec) : "", w.promo ? num(w.promoCount) : "", API().entryPay ? num(API().entryPay(w)) : "", API().monthStatus ? API().monthStatus(w.person, mk) : "", w.note || "", stamp(w.updatedAt)]; } },
    { name: "Pratilipi Bills", coll: "stMonthBills",
      sig: (b) => { const f = API().billFigures ? API().billFigures(b.month) : {}; return `${b.updatedAt}|${f.sec}|${f.total}|${f.promoCount}`; },
      headers: ["ID", "Month", "Bill no", "Bill date", "Finished audio", "Promos", "Rate per hour", "Rate per promo", "Amount", "Status", "Received on", "Amount received", "Note", "Last updated"],
      row: (b) => { const f = API().billFigures ? API().billFigures(b.month) : {}; return [b.id, monthName(b.month), b.billNo || "", d(b.billDate), f.sec ? hms(f.sec) : "", num(f.promoCount), num(f.rateHour || ""), num(f.ratePromo || ""), f.total ? num(f.total) : "", b.status || "", d(b.receivedOn), num(b.amountReceived), b.note || "", stamp(b.updatedAt)]; } },
    { name: "Artist Recording Log", coll: "stWorkLogs", filter: isDailyRec,
      headers: ["ID", "Date", "Artist", "Entry", "Audiobook / project", "Episodes", "Output duration", "Promos", "Time in studio (h:mm)", "Comments", "Logged by", "Last updated"],
      row: (w) => [w.id, d(w.dateIso), w.person || "", w.selfLog ? "Artist's own (cross-check)" : w.noPay ? "History (from the old sheet)" : "Studio (used for pay)", w.promo ? "Promos" : (projById(w.projectId).title || ""), txt(w.unitsText), w.durSec ? hms(w.durSec) : "", w.promo ? num(w.promoCount) : "", w.workSec ? hm(w.workSec) : "", w.note || "", w.createdBy || "", stamp(w.updatedAt)] },
    { name: "Artist Payments", coll: "stArtistPayouts",
      headers: ["ID", "Date paid", "Artist", "For month", "Amount", "Mode", "Reference", "Note", "Paid by", "Last updated"],
      row: (x) => [x.id, d(x.dateIso), x.artist || "", monthName(x.forMonth), num(x.amount), x.mode || "", x.ref || "", x.note || "", x.paidBy || x.by || "", stamp(x.updatedAt)] },
    { name: "Quotations", coll: "stQuotes",
      headers: ["ID", "Quote no", "Date", "Client", "Company", "Phone", "Work type", "Title", "Services", "Subtotal", "Discount", "Total", "GST", "Status", "Created by", "Last updated"],
      row: (q) => { const t = API().quoteTotals ? API().quoteTotals(q) : { sub: 0, grand: 0 }; return [q.id, q.refCode || "", d(q.dateIso), q.client || "", q.company || "", phone(q.phone), typeLabel(q.workType), q.title || "", (q.lines || []).map(l => `${l.name} (${l.qty} × ₹${l.rate} ${unitLabel(l.unit)})`).join("; "), num(t.sub), num(q.discount || 0), num(t.grand), q.gstIncluded === false ? "+18%" : "Included", q.status || "", q.createdBy || "", stamp(q.updatedAt)]; } },
    { name: "Projects", coll: "stProjects",
      headers: ["ID", "Project code", "Client", "Company", "Title", "Work type", "Stage", "Engineer", "QC by", "Start", "Due", "Value", "Received", "Balance", "Episodes / items", "Final edit done", "Artist rate per hour", "Count only after QC", "Notes", "Last updated"],
      row: (p) => { const u = p.units || [], rec = paidFor(p.id); return [p.id, p.code || "", p.client || "", p.company || "", p.title || "", typeLabel(p.workType), p.stage || "", p.engineer || "", p.qcBy || "", d(p.startDate), d(p.dueDate), num(p.value), rec, num((Number(p.value) || 0) - rec), u.length, u.filter(x => Number(x.durSec) > 0).length, num(p.artistRate), p.payAfterQC ? "Yes" : "No", p.notes || "", stamp(p.updatedAt)]; } },
    { name: "Episodes", coll: "stProjects", group: true,
      headers: ["ID", "Project code", "Project", "Episode", "Status", "Voice artists", "Final duration", "Final minutes", "Edited by", "Edited on", "QC passed", "Last updated"],
      rows: (p) => (p.units || []).map(u => [`${p.id}:${u.id}`, p.code || "", p.title || "", u.name || "", u.status || "", voicesTxt(u), Number(u.durSec) > 0 ? hms(u.durSec) : "", Number(u.durSec) > 0 ? Math.round(Number(u.durSec) / 6) / 10 : "", u.editedBy || "", d(u.editedOn), u.qcOk ? "Yes" : "", stamp(p.updatedAt)]) },
    { name: "Bookings", coll: "stBookings",
      headers: ["ID", "Date", "Start", "End", "Room", "Engineer", "Client", "Project code", "Purpose", "Status", "Created by", "Last updated"],
      row: (b) => [b.id, d(b.dateIso), b.start || "", b.end || "", b.room || "", b.engineer || "", b.client || "", projById(b.projectId).code || "", b.purpose || "", b.status || "", b.createdBy || "", stamp(b.updatedAt)] },
    { name: "Client Payments", coll: "stPayments",
      headers: ["ID", "Date", "Project code", "Project", "Client", "Kind", "Amount", "Mode", "Received by", "Note", "Last updated"],
      row: (x) => [x.id, d(x.dateIso), projById(x.projectId).code || "", projById(x.projectId).title || "", x.client || "", x.kind || "", num(x.amount), x.mode || "", x.receivedBy || "", x.note || "", stamp(x.updatedAt)] },
    { name: "Team Work Log", coll: "stWorkLogs", filter: (w) => w && w.kind !== "recording",
      headers: ["ID", "Date", "Kind", "Person", "Project code", "Project", "Episodes", "Output duration", "Hours in studio", "Summary / note", "Last updated"],
      row: (w) => [w.id, d(w.dateIso || (w.createdAt ? new Date(w.createdAt).toISOString() : "")), w.kind === "artist" ? "Voice artist day" : w.kind === "engineer" ? "Engineer" : (w.kind || ""), w.person || w.createdBy || "", projById(w.projectId).code || "", projById(w.projectId).title || "", txt(w.unitsText), w.durSec ? hms(w.durSec) : "", num(w.hours), [w.summary, w.note].filter(Boolean).join(" · "), stamp(w.updatedAt)] },
    { name: "Services", coll: "stRates",
      headers: ["ID", "Service", "Description", "Work type", "Charged", "Rate", "Staff note", "Last updated"],
      row: (r) => [r.id, r.name || "", r.desc || "", r.workType === "any" ? "Any" : typeLabel(r.workType), unitLabel(r.unit), num(r.rate), r.note || "", stamp(r.updatedAt)] }
  ];
  window.mfStudioSheetTabs = TABS;

  // ---- What to send --------------------------------------------------------
  function sentMap() {
    const m = lsGet(SENT_KEY, {});
    if (m.url !== cfg().url) return { url: cfg().url, sig: {} };
    m.sig = m.sig || {};
    return m;
  }
  const sigOf = (rec) => String(rec.updatedAt || 0);

  function buildPayload(full) {
    const m = sentMap();
    const tabs = {}, groups = {}, sigs = {};
    let count = 0;
    TABS.forEach(t => {
      const key = (r) => (t.group ? "ep:" : "") + r.id;
      const sg = (r) => t.sig ? t.sig(r) : sigOf(r);
      const recs = (state[t.coll] || []).filter(r => r && r.id && (!t.filter || t.filter(r)) && (full || m.sig[key(r)] !== sg(r)));
      if (!recs.length) return;
      const width = t.headers.length + 1;
      const rows = [];
      recs.forEach(r => {
        const made = t.group ? t.rows(r) : [t.row(r)];
        made.forEach(x => { const row = x.map(v => v == null ? "" : (typeof v === "string" && /^[=+@]/.test(v)) ? "'" + v : v); /* text, never a formula */ row.length = width - 1; row.push(Number(r.updatedAt) || 0); rows.push(row); });
        sigs[key(r)] = sg(r);
      });
      if (t.group) groups[t.name] = recs.map(r => r.id);
      tabs[t.name] = { headers: t.headers.concat(["_updatedAt"]), rows };
      count += rows.length;
    });
    const deletes = (state.deletedIds || []).map(String).filter(id => /^(st|imp_|bill_|dr_|rec_)/.test(id) && (full || m.sig["del:" + id] !== "1"));
    deletes.forEach(id => { sigs["del:" + id] = "1"; });
    return { body: { tabs, replaceGroups: groups, deletes }, sigs, count, empty: !count && !deletes.length };
  }

  // ---- Sending -------------------------------------------------------------
  let timer = null, busy = false, again = false;
  function status(s) { lsSet(STATUS_KEY, { ...s, at: Date.now() }); const el = $("mfStSheetStatus"); if (el) el.outerHTML = statusHtml(); }
  function canPush() {
    if (!ready() || cfg().auto === false) return false;
    if (typeof currentUser === "undefined" || !currentUser) return false;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    const plat = typeof mfUserPlatform === "function" ? mfUserPlatform(currentUser) : "both";
    return plat === "studio" || plat === "both";
  }
  async function post(body) {
    const res = await fetch(cfg().url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: cfg().secret, ...body }) });
    const txt = await res.text();
    let j; try { j = JSON.parse(txt); } catch { throw new Error("The sheet didn't answer properly. Check the web app URL and that it's deployed for 'Anyone'."); }
    if (!j.ok) throw new Error(j.error || "The sheet refused the data.");
    return j;
  }
  async function push(full, manual) {
    if (!ready()) { if (manual) showToast("Add the studio sheet's web app URL and secret key first.", "amber"); return; }
    if (busy) { again = true; return; }
    const p = buildPayload(full);
    if (p.empty) { if (manual) { status({ ok: true, msg: "Up to date" }); showToast("Studio sheet is already up to date.", "emerald"); } return; }
    busy = true;
    try {
      const r = await post({ action: "studioSync", ...p.body });
      const m = full ? { url: cfg().url, sig: {} } : sentMap();
      Object.assign(m.sig, p.sigs); m.url = cfg().url;
      lsSet(SENT_KEY, m);
      status({ ok: true, msg: `Sent ${p.count} row${p.count === 1 ? "" : "s"}${r.deleted ? `, removed ${r.deleted}` : ""}` });
      if (manual) showToast(`Studio sheet updated: ${p.count} row${p.count === 1 ? "" : "s"} sent.`, "emerald");
    } catch (e) {
      status({ ok: false, msg: String(e.message || e).slice(0, 160) });
      if (manual) showToast("Couldn't reach the studio sheet: " + (e.message || e), "amber");
    } finally {
      busy = false;
      if (again) { again = false; schedule(); }
    }
  }
  function schedule() { if (!canPush()) return; clearTimeout(timer); timer = setTimeout(() => push(false, false), 6000); }
  window.mfStudioSheetPush = (full) => push(Boolean(full), true);
  window.mfStudioSheetBuildPayload = buildPayload; // for checks

  // Every local save (including data pulled from the cloud) can carry studio changes.
  if (typeof window.persistDatabaseToStorage === "function") {
    const orig = window.persistDatabaseToStorage;
    window.persistDatabaseToStorage = function () { const r = orig.apply(this, arguments); schedule(); return r; };
  }
  window.addEventListener("online", schedule);

  // ---- Settings card -------------------------------------------------------
  function statusHtml() {
    const s = lsGet(STATUS_KEY, null);
    if (!ready()) return `<span id="mfStSheetStatus" class="mf-tag mf-tag-slate">Not set up</span>`;
    if (cfg().auto === false) return `<span id="mfStSheetStatus" class="mf-tag mf-tag-amber">Paused</span>`;
    if (!s) return `<span id="mfStSheetStatus" class="mf-tag mf-tag-sky">Waiting for first send</span>`;
    return `<span id="mfStSheetStatus" class="mf-tag ${s.ok ? "mf-tag-green" : "mf-tag-red"}" title="${esc(s.msg || "")}">${s.ok ? "Synced" : "Problem"} · ${esc(stamp(s.at))}</span>`;
  }
  window.mfStudioSheetCard = function () {
    const c = cfg(), s = lsGet(STATUS_KEY, null);
    return `<div class="mf-card p-4 sm:p-5 space-y-4 mt-5" id="mfStSheetCard">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div><div class="mf-card-title">Studio Google Sheet</div><p class="text-[12.5px] text-slate-400 mt-0.5">One studio workbook: Enquiry Register, Daily Reports, Studio Jobs, Pratilipi Monthly, Pratilipi Bills, Artist Recording Log and Artist Payments, plus quotations, projects, episodes, bookings, client payments, team work log and services. The store sheet isn't touched.</p></div>
        ${statusHtml()}
      </div>
      ${s && !s.ok ? `<div class="rounded-xl border border-red-500/40 bg-red-950/20 px-3 py-2 text-[12.5px] text-red-200">${esc(s.msg || "")}</div>` : ""}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1" for="mfStSheetUrl">Web app URL</label><input id="mfStSheetUrl" value="${esc(c.url || "")}" placeholder="https://script.google.com/macros/s/…/exec" class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white font-mono text-[12.5px] outline-none"></div>
        <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1" for="mfStSheetSecret">Secret key</label><div class="flex gap-2"><input id="mfStSheetSecret" value="${esc(c.secret || "")}" placeholder="Press Generate" class="flex-1 min-w-0 bg-inset border border-line rounded-xl px-3 py-2 text-white font-mono text-[12.5px] outline-none"><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm h-auto" onclick="mfStSheetGenerate()">Generate</button></div></div>
      </div>
      <label class="flex items-center gap-2.5 text-[13px] text-slate-200 cursor-pointer"><input id="mfStSheetAuto" type="checkbox" class="w-4 h-4 accent-pink-600" ${c.auto === false ? "" : "checked"}> Send changes automatically (a few seconds after each save)</label>
      <div class="flex flex-wrap gap-2 justify-end">
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStSheetGuide()">Setup guide &amp; script</button>
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStSheetTest()">Test connection</button>
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfStudioSheetPush(true)" ${ready() ? "" : "disabled"}>Send everything again</button>
        <button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="mfStSheetSave()">Save sheet settings</button>
      </div>
    </div>`;
  };
  const canEdit = () => (API().canSettings ? API().canSettings() : isAdminUser());
  function rerender() { if (state.activeTab === "st_settings" && typeof refreshAllViews === "function") refreshAllViews(); }
  window.mfStSheetGenerate = function () {
    const a = new Uint8Array(18); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 256); });
    $("mfStSheetSecret").value = "MFS-" + Array.from(a, b => "abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[b % 55]).join("");
    showToast("New key made. Press Setup guide to copy the script with this key, then save.", "emerald");
  };
  function readForm() { return { url: ($("mfStSheetUrl")?.value || "").trim(), secret: ($("mfStSheetSecret")?.value || "").trim(), auto: Boolean($("mfStSheetAuto")?.checked) }; }
  window.mfStSheetSave = function () {
    if (!canEdit()) { showToast("Only the admin or studio manager can change this.", "amber"); return; }
    const v = readForm();
    if (v.url && !URL_RX.test(v.url)) { showToast("That doesn't look like an Apps Script web app URL. It should end with /exec.", "amber"); return; }
    if (v.url && v.secret.length < 12) { showToast("Use a secret key of at least 12 characters (press Generate).", "amber"); return; }
    state.stSettings = { ...(state.stSettings || {}), sheet: { ...v, updatedAt: Date.now() }, updatedAt: Date.now() };
    persistDatabaseToStorage();
    showToast(v.url ? "Studio sheet settings saved" : "Studio sheet turned off", "emerald");
    rerender();
    if (v.url && v.auto) setTimeout(() => push(false, false), 400);
  };
  window.mfStSheetTest = async function () {
    const v = readForm();
    if (!URL_RX.test(v.url)) { showToast("Paste the web app URL (ending in /exec) first.", "amber"); return; }
    try {
      const res = await fetch(v.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: v.secret, action: "ping" }) });
      const j = JSON.parse(await res.text());
      if (j.ok) showToast(`Connected to "${j.sheet}". Press Save, then everything is sent.`, "emerald");
      else showToast("The sheet answered: " + (j.error || "not OK"), "amber");
    } catch (e) { showToast("Couldn't reach the sheet. Check the URL, and that the web app is deployed for 'Anyone'.", "amber"); }
  };
  window.mfStSheetGuide = function () {
    const secret = ($("mfStSheetSecret")?.value || cfg().secret || "").trim();
    if (secret.length < 12) { showToast("Press Generate to make a secret key first.", "amber"); return; }
    const code = CODE_GS.replace("__SECRET__", secret);
    let el = $("mfStSheetGuideModal");
    if (!el) { el = document.createElement("div"); el.id = "mfStSheetGuideModal"; el.className = "fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"; el.addEventListener("click", e => { if (e.target === el) closeModal(el.id); }); document.body.appendChild(el); }
    el.innerHTML = `<div class="bg-surface border border-line rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col">
      <div class="px-5 py-4 border-b border-line flex items-center justify-between"><h3 class="text-base font-bold text-white">Set up the studio Google Sheet</h3><button type="button" onclick="closeModal('mfStSheetGuideModal')" class="mf-icon-btn" aria-label="Close">✕</button></div>
      <div class="p-5 overflow-y-auto space-y-3 text-[13px] text-slate-200">
        <ol class="list-decimal pl-5 space-y-1.5">
          <li>Create a new Google Sheet (for example "Media Faktory Studio"), signed in with the studio's Google account.</li>
          <li>In the sheet, open <b>Extensions › Apps Script</b>, delete what's there and paste the script below. Your secret key is already in it.</li>
          <li>Press <b>Save</b>, then <b>Deploy › New deployment</b>. Pick type <b>Web app</b>, Execute as <b>Me</b>, Who has access <b>Anyone</b>, then <b>Deploy</b> and allow access.</li>
          <li>Copy the <b>Web app URL</b> (it ends in <span class="font-mono">/exec</span>) into this page, press <b>Test connection</b>, then <b>Save sheet settings</b>.</li>
        </ol>
        <p class="text-slate-400">The tabs are created by themselves on the first send. The sheet is a copy for viewing and reports; edits made in the sheet don't come back into the app. If you change the script later, use <b>Deploy › Manage deployments › Edit › New version</b> so the URL stays the same.</p>
        <textarea id="mfStSheetCode" readonly rows="14" class="w-full bg-inset border border-line rounded-xl p-3 font-mono text-[11.5px] text-slate-200">${esc(code)}</textarea>
      </div>
      <div class="px-5 py-3.5 border-t border-line flex justify-end gap-2"><button type="button" class="mf-btn mf-btn-ghost" onclick="closeModal('mfStSheetGuideModal')">Close</button><button type="button" class="mf-btn mf-btn-primary" onclick="copyTextToClipboard(document.getElementById('mfStSheetCode').value, 'Script copied. Paste it into Apps Script.')">Copy script</button></div></div>`;
    openModal("mfStSheetGuideModal");
  };
})();
