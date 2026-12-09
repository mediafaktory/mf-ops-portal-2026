/**
 * Media Faktory Studio: Google Sheet receiver (v5.7: one studio workbook, daily reports)
 * ------------------------------------------------------------
 * Paste this into Extensions > Apps Script of the NEW studio Google Sheet,
 * set SECRET below to the key shown in the app, then Deploy > New deployment >
 * Web app (Execute as: Me, Who has access: Anyone). Copy the /exec URL into the app.
 *
 * The app sends only new or changed studio records. Each tab is keyed by the ID
 * column; a newer record replaces the older row, an older one is ignored, and
 * deleted records are removed. This sheet is a copy for viewing and reports:
 * edits made here do not go back into the app.
 */
var SECRET = "__SECRET__";

function doGet() {
  return json_({ ok: true, app: "Media Faktory Studio sheet", sheet: SpreadsheetApp.getActive().getName() });
}

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "Bad request" }); }
  if (!body || body.secret !== SECRET || SECRET === "__SECRET__" || !SECRET) return json_({ ok: false, error: "Wrong secret key" });
  if (body.action === "ping") return json_({ ok: true, sheet: SpreadsheetApp.getActive().getName() });
  if (body.action !== "studioSync") return json_({ ok: false, error: "Unknown action" });

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return json_({ ok: false, error: "Sheet is busy, will retry" });
  try {
    var ss = SpreadsheetApp.getActive();
    var out = { ok: true, written: 0, skipped: 0, deleted: 0 };
    var tabs = body.tabs || {};
    var groups = body.replaceGroups || {};
    Object.keys(tabs).forEach(function (name) {
      var t = tabs[name];
      var r = upsertTab_(ss, name, t.headers, t.rows || [], groups[name] || []);
      out.written += r.written; out.skipped += r.skipped; out.deleted += r.deleted;
    });
    var dels = body.deletes || [];
    if (dels.length) {
      var set = {};
      dels.forEach(function (id) { set[String(id)] = true; });
      ss.getSheets().forEach(function (sh) { out.deleted += deleteRows_(sh, function (id) { return set[id] || set[id.split(":")[0]]; }); });
    }
    return json_(out);
  } finally {
    lock.releaseLock();
  }
}

// Rows are arrays in header order. Column A is the ID, the last column is the
// record's update time in ms (kept hidden) used to decide which copy is newer.
// v5.7: tabs that were renamed keep their rows
var RENAMED_ = { "Studio Jobs": "Daily Log" };
function upsertTab_(ss, name, headers, rows, replaceGroups) {
  var sh = ss.getSheetByName(name);
  if (!sh && RENAMED_[name] && ss.getSheetByName(RENAMED_[name])) { sh = ss.getSheetByName(RENAMED_[name]); try { sh.setName(name); } catch (e) {} }
  sh = sh || ss.insertSheet(name);
  var res = { written: 0, skipped: 0, deleted: 0 };
  var width = headers.length;
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, width).setValues([headers]).setFontWeight("bold").setBackground("#0f1b1e").setFontColor("#ffffff");
    sh.setFrozenRows(1);
    sh.hideColumns(width);   // _updatedAt (used to decide which copy is newer)
    sh.hideColumns(1);       // ID (used to find the row again)
  } else {
    var cur = sh.getRange(1, 1, 1, Math.max(width, sh.getLastColumn())).getValues()[0];
    if (cur.slice(0, width).join("\u0001") !== headers.join("\u0001")) {
      sh.getRange(1, 1, 1, width).setValues([headers]).setFontWeight("bold").setBackground("#0f1b1e").setFontColor("#ffffff");
      try { sh.showColumns(1, Math.max(width, sh.getLastColumn())); sh.hideColumns(width); sh.hideColumns(1); } catch (e) {}   // columns moved: hide ID and _updatedAt again
    }
  }
  var last = sh.getLastRow();
  var index = {};
  var stamps = [];
  if (last > 1) {
    var ids = sh.getRange(2, 1, last - 1, 1).getValues();
    stamps = sh.getRange(2, width, last - 1, 1).getValues();
    ids.forEach(function (r, i) { if (r[0] !== "") index[String(r[0])] = i + 2; });
  }
  // Groups (e.g. all episodes of a project): rows not in this push are removed.
  if (replaceGroups.length) {
    var keep = {};
    rows.forEach(function (r) { keep[String(r[0])] = true; });
    var g = {};
    replaceGroups.forEach(function (k) { g[String(k)] = true; });
    res.deleted += deleteRows_(sh, function (id) { return g[id.split(":")[0]] && !keep[id]; });
    if (res.deleted) return upsertAfterDelete_(sh, headers, rows, res);
  }
  var appends = [];
  rows.forEach(function (r) {
    var id = String(r[0]);
    var at = index[id];
    if (at) {
      var old = Number(stamps[at - 2] && stamps[at - 2][0]) || 0;
      if (old > Number(r[width - 1] || 0)) { res.skipped++; return; }
      sh.getRange(at, 1, 1, width).setValues([r]);
    } else {
      appends.push(r);
    }
    res.written++;
  });
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, width).setValues(appends);
  return res;
}

function upsertAfterDelete_(sh, headers, rows, res) {
  var r2 = upsertTab_(sh.getParent(), sh.getName(), headers, rows, []);
  res.written += r2.written; res.skipped += r2.skipped;
  return res;
}

function deleteRows_(sh, match) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  var n = 0;
  for (var i = ids.length - 1; i >= 0; i--) {
    var id = String(ids[i][0]);
    if (id && match(id)) { sh.deleteRow(i + 2); n++; }
  }
  return n;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
