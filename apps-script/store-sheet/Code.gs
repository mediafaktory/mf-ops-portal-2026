/**
 * ============================================================================
 * MEDIA FAKTORY — LOCK-SAFE & FUTURE-PROOF GOOGLE SHEETS BACKEND
 * ============================================================================
 * - Deploy ONCE: Supports all current modules + automatic `upsertGeneric` for
 *   all future V4.8+ features without needing to edit or redeploy Code.gs!
 * - Uses LockService so simultaneous saves from Calicut, Kochi & Mobile never collide
 * - Preserves your existing Enquiries, Master Sheet, and Pre-Built Sets tabs & formulas
 *
 * v5.3 changes (everything else is unchanged):
 * - If the sheet is busy, requests now get a "busy" answer instead of writing anyway,
 *   so the app can try again.
 * - deleteRecord can take a list of IDs, and a missing row counts as already deleted.
 *   The app re-sends deletes that failed (offline, busy) until the sheet confirms.
 * - upsertEnquiries: many enquiries in one request (reads the tab once, writes
 *   whole rows at a time). Pushing 170 pending enquiries now takes seconds, not
 *   one slow request per enquiry.
 * - getOpen gives sheet-typed enquiries a stable ID (written into the ID column,
 *   or made from date + customer + phone). The old row-number IDs shifted when a
 *   row above was deleted, which could hide a different enquiry from the app.
 */

const SECRET_TOKEN = "MF_SECRET_2026";

const SHEET_CONFIGS = {
  ENQUIRIES: {
    name: "Enquiries",
    allowCreate: false,
    matchKeywords: ["enquir"],
    aliases: ["Enquiries", "Enquiry Register", "Enquiry Register- Sales", "Enquiry Register - Sales", "Sales Enquiries"]
  },
  MASTER: {
    name: "Master Sheet",
    allowCreate: false,
    matchKeywords: ["master"],
    aliases: ["Master Sheet", "Master Price Sheet", "Master_Price_Sheet", "Master"]
  },
  PREBUILTS: {
    name: "Pre-Built Sets",
    allowCreate: false,
    matchKeywords: ["pre", "buil"],
    aliases: ["Pre-Built Sets", "Pre-Build Sets", "Prebuild Sets", "Pre Build Sets", "Pre-Built PCs", "PreBuilt_PCs"]
  },
  SERVICE: {
    name: "Service_RMA",
    allowCreate: true,
    aliases: ["Service_RMA", "Service & RMA"],
    headers: ["ID", "Ticket #", "Intake Date", "Branch", "Service Type", "Warranty", "Assigned To", "Role", "RMA Docket #", "Customer", "Phone", "City", "Device", "Serial #", "Accessories", "Issue", "Diagnosis", "Status", "Due Date", "Charge (INR)", "Advance (INR)", "Payment Status", "Last Synced"]
  },
  BUILDS: {
    name: "Build_QC",
    allowCreate: true,
    aliases: ["Build_QC", "Build & QC"],
    headers: ["ID", "Quote Ref #", "Order Date", "Branch", "Customer", "Phone", "Build Title", "Assigned Tech", "Stage", "Parts Status", "QC Checklist", "Order Total (INR)", "Last Synced"]
  },
  REPORTS: {
    name: "Staff_Reports",
    allowCreate: true,
    aliases: ["Staff_Reports", "Staff Reports"],
    headers: ["ID", "Frequency", "Period", "Staff Name", "Branch", "Attendance", "Scope", "Enquiries Received", "Enquiries Attended", "Follow-Ups", "Quotes Sent", "Quoted Value (INR)", "Deals Won", "Won Value (INR)", "Sales Notes", "Repairs Done", "Builds/QC Done", "On-Site Visits", "Pending Bench", "Service Collected (INR)", "Service Notes", "Invoices (#)", "Total Billed (INR)", "Ready Accessories (INR)", "UPI (INR)", "Cash (INR)", "Bank/Card (INR)", "Pending Credit Due (INR)", "Accounts Notes", "Highlights", "Blockers/Plan", "Submitted At"]
  },
  PETTY_CASH: {
    name: "Petty_Cash_Vouchers",
    allowCreate: true,
    aliases: ["Petty_Cash_Vouchers", "Petty Cash"],
    headers: ["ID", "Date", "Branch", "Type", "Category", "Paid By Staff", "Payment Source", "Description", "Voucher #", "Amount (INR)", "Company Paid Status", "Settled Via", "Settled By", "Settled Date", "Entered By", "Last Synced"]
  },
  STORE_CASH: {
    name: "Store_Cash_Ledger",
    allowCreate: true,
    aliases: ["Store_Cash_Ledger", "Store Cash"],
    headers: ["ID", "Ref #", "Date", "Branch", "Type", "Customer / Bank", "Bill / Slip #", "Purpose", "Handled By", "Notes", "Amount (INR)", "Last Synced"]
  },
  FREELANCE: {
    name: "Freelance_Payouts",
    allowCreate: true,
    aliases: ["Freelance_Payouts", "Freelance Work"],
    headers: ["ID", "Date", "Technician", "Branch", "Work Type", "Customer / Ref", "Work Details", "Amount (INR)", "Status", "Payout Batch ID", "Payment Mode", "UTR / Ref", "Paid Date", "Entered By", "Last Synced"]
  }
};

const ENQUIRY_FIELD_ALIASES = {
  date: ["Date", "Enquiry Date"],
  customer: ["Customer", "Customer Name", "Name"],
  phone: ["Phone / WhatsApp", "Phone", "WhatsApp", "Mobile"],
  requirement: ["Requirement", "Product"],
  budget: ["Budget"],
  status: ["Status", "Lead Status"],
  nextFollowUp: ["Next follow-up", "Next Follow-Up", "Follow-Up"],
  notes: ["Notes / next action", "Notes", "Remarks"],
  owner: ["Owner", "Salesperson"],
  city: ["City", "Place"],
  leadSource: ["Lead source", "Lead Source", "Source"],
  leadTemp: ["Lead temperature", "Lead Temp"],
  lostReason: ["Lost reason", "Lost Reason", "Reason lost"],
  id: ["App Enquiry ID", "App ID", "ID"]
};

const MASTER_FIELD_ALIASES = {
  id: ["ID", "App ID"],
  category: ["Category"],
  name: ["Component Model & Specs", "Component Name (ALL-CAPS)", "Component Name", "Model", "Name"],
  type: ["Type"],
  warranty: ["Warranty"],
  stockQty: ["Stock Qty", "In Stock", "Qty", "Stock"],
  gettingPrice: ["Latest Getting Price", "Getting Price (INR)", "Getting Price", "Price"],
  priceMode: ["Price Mode", "Mode"],
  floor24: ["24% Floor", "24% Floor Price"],
  target28: ["28% Target", "28% Target Price"],
  previousPrice: ["Previous Price"],
  delta: ["Price Delta"],
  lastUpdated: ["Last Updated", "Updated"]
};

const PREBUILT_FIELD_ALIASES = {
  id: ["ID", "App ID"],
  buildNumber: ["Build #", "Build No"],
  buildName: ["Build Name", "Title"],
  refCode: ["Ref Code", "Quote #"],
  quoteDate: ["Quote Date", "Date"],
  useCase: ["Use Case"],
  baseCost: ["Base Cost", "Core Base Cost"],
  floor24: ["24% Floor"],
  target28: ["28% Target"],
  quotePrice: ["Quote Price", "Price"],
  components: ["Core Components", "Components"]
};

const VALID_ENQUIRY_REQUIREMENTS = [
  "Gaming PC", "Gaming & Editing PC", "Video Editing PC",
  "3D Rendering / Architecture PC", "Office / Business PC", "Monitor",
  "Laptop", "Mac mini / Apple Computer", "Accessories / Peripherals",
  "Components / Upgrade", "Other"
];

function normKey(str) { return String(str || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
function normPhoneDigits(phone) { const d = String(phone || "").replace(/\D/g, ""); return d.length > 10 ? d.slice(-10) : d; }

function getOrCreateSheet(configKey) {
  const cfg = SHEET_CONFIGS[configKey];
  if (!cfg) return null;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets();
  const aliasKeys = (cfg.aliases || [cfg.name]).map(normKey);
  for (let i = 0; i < aliasKeys.length; i++) {
    const match = sheets.find(s => normKey(s.getName()) === aliasKeys[i]);
    if (match) return match;
  }
  if (Array.isArray(cfg.matchKeywords) && cfg.matchKeywords.length > 0) {
    const kwMatch = sheets.find(s => cfg.matchKeywords.every(kw => normKey(s.getName()).includes(kw)));
    if (kwMatch) return kwMatch;
  }
  if (cfg.allowCreate === false) return null;
  const created = ss.insertSheet(cfg.name);
  created.getRange(1, 1, 1, cfg.headers.length).setValues([cfg.headers]).setFontWeight("bold");
  created.setFrozenRows(1);
  return created;
}

function detectHeaderRow(sheet, fieldAliases) {
  const maxScanRow = Math.min(10, Math.max(1, sheet.getLastRow()));
  const lastCol = Math.max(1, sheet.getLastColumn());
  const aliasSet = new Set();
  Object.keys(fieldAliases).forEach(f => fieldAliases[f].forEach(a => aliasSet.add(normKey(a))));
  let bestRow = 1, bestScore = -1;
  for (let r = 1; r <= maxScanRow; r++) {
    const vals = sheet.getRange(r, 1, 1, lastCol).getValues()[0];
    let score = 0;
    vals.forEach(v => { if (v && aliasSet.has(normKey(v))) score++; });
    if (score > bestScore) { bestScore = score; bestRow = r; }
  }
  return bestScore >= 2 ? bestRow : 1;
}

function buildHeaderColumnMap(sheet, fieldAliases) {
  const headerRow = detectHeaderRow(sheet, fieldAliases);
  const lastCol = Math.max(1, sheet.getLastColumn());
  const normHeaders = sheet.getRange(headerRow, 1, 1, lastCol).getValues()[0].map(normKey);
  const colMap = {};
  Object.keys(fieldAliases).forEach(field => {
    const aliases = fieldAliases[field].map(normKey);
    for (let c = 0; c < normHeaders.length; c++) {
      if (aliases.indexOf(normHeaders[c]) !== -1) { colMap[field] = c; break; }
    }
  });
  return { colMap, headerRow, totalCols: lastCol };
}

// v5.7: "Lost" status (bought elsewhere) and its reason. Adds "Lost" to the Status
// dropdown and a "Lost reason" column at the end of the header row, once.
function prepareEnquirySheet_(sh) {
  let meta = buildHeaderColumnMap(sh, ENQUIRY_FIELD_ALIASES);
  try {
    if (meta.colMap.lostReason === undefined) {
      const hdr = sh.getRange(meta.headerRow, 1, 1, meta.totalCols).getValues()[0];
      let last = hdr.length; while (last > 0 && String(hdr[last - 1]).trim() === "") last--;
      const cell = sh.getRange(meta.headerRow, last + 1);
      cell.setValue("Lost reason");
      try { cell.setFontWeight("bold"); } catch (e) {}
      meta = buildHeaderColumnMap(sh, ENQUIRY_FIELD_ALIASES);
    }
    if (meta.colMap.status !== undefined) {
      const probe = sh.getRange(meta.headerRow + 1, meta.colMap.status + 1);
      const rule = probe.getDataValidation && probe.getDataValidation();
      if (rule && rule.getCriteriaType && String(rule.getCriteriaType()) === "VALUE_IN_LIST") {
        const list = (rule.getCriteriaValues()[0] || []).map(String);
        if (list.indexOf("Lost") === -1) {
          const newRule = rule.copy().requireValueInList(list.concat(["Lost"]), true).build();
          sh.getRange(meta.headerRow + 1, meta.colMap.status + 1, Math.max(1, sh.getMaxRows() - meta.headerRow), 1).setDataValidation(newRule);
        }
      }
    }
  } catch (err) { Logger.log("prepareEnquirySheet_: " + err); }
  return meta;
}

function sanitizeRequirementForDropdown(rawReq) {
  const clean = String(rawReq || "").trim();
  if (!clean) return { req: "Other", extraNote: "" };
  const exact = VALID_ENQUIRY_REQUIREMENTS.find(v => v.toLowerCase() === clean.toLowerCase());
  if (exact) return { req: exact, extraNote: "" };
  const l = clean.toLowerCase();
  if (l.includes("gaming") && l.includes("edit")) return { req: "Gaming & Editing PC", extraNote: "" };
  if (l.includes("gaming")) return { req: "Gaming PC", extraNote: "" };
  if (l.includes("3d") || l.includes("render") || l.includes("vfx") || l.includes("cad")) return { req: "3D Rendering / Architecture PC", extraNote: "" };
  if (l.includes("video") || l.includes("edit")) return { req: "Video Editing PC", extraNote: "" };
  if (l.includes("office") || l.includes("business")) return { req: "Office / Business PC", extraNote: "" };
  if (l.includes("monitor")) return { req: "Monitor", extraNote: "" };
  if (l.includes("laptop")) return { req: "Laptop", extraNote: "" };
  if (l.includes("mac") || l.includes("apple")) return { req: "Mac mini / Apple Computer", extraNote: "" };
  return { req: "Other", extraNote: "Req: " + clean };
}

function upsertRowById(configKey, idValue, rowValues) {
  const sh = getOrCreateSheet(configKey);
  const lastRow = sh.getLastRow();
  if (lastRow >= 2) {
    const ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(idValue)) {
        sh.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
        return "updated";
      }
    }
  }
  sh.appendRow(rowValues);
  return "inserted";
}

function setCellValueSafe(range, value) {
  try { range.setValue(value); } catch (err) { Logger.log("Skipped cell: " + err); }
}

function copyEnquiryFormulasToRow(sheet, templateRow, targetRow) {
  if (!templateRow || templateRow < 2 || templateRow === targetRow) return;
  const maxCol = sheet.getLastColumn();
  [[9, 1], [15, 6], [22, 2]].forEach(([startCol, numCols]) => {
    if (startCol <= maxCol) {
      try {
        sheet.getRange(templateRow, startCol, 1, Math.min(numCols, maxCol - startCol + 1))
             .copyTo(sheet.getRange(targetRow, startCol, 1, Math.min(numCols, maxCol - startCol + 1)), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
      } catch (e) {}
    }
  });
}

function parseDateToIso(val) {
  if (!val) return "";
  if (val instanceof Date) return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const p = new Date(s);
  return !isNaN(p.getTime()) ? Utilities.formatDate(p, Session.getScriptTimeZone(), "yyyy-MM-dd") : "";
}

function shortHash_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8);
  return bytes.slice(0, 6).map(b => ((b + 256) % 256).toString(16).padStart(2, "0")).join("");
}

// The newest row (at or above fromRow) that still has the row formulas (Follow-up alert in column I).
function findFormulaTemplateRow_(sh, fromRow) {
  const look = Math.min(fromRow - 1, 800);
  if (look < 1) return 0;
  const probe = sh.getRange(fromRow - look + 1, 9, look, 1).getFormulas();
  for (let i = look - 1; i >= 0; i--) { if (probe[i][0]) return fromRow - look + 1 + i; }
  return 0;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function testBackendSetup() {
  const keys = Object.keys(SHEET_CONFIGS);
  const report = keys.map(k => {
    const sh = getOrCreateSheet(k);
    return k + ": " + (sh ? sh.getName() + " (OK)" : "NOT FOUND");
  });
  Logger.log(report.join(" | "));
  return report;
}

function findLastDataRowInEnquiries(sheet, headerRow, colMap) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= headerRow) return headerRow;
  const checkCols = ["date", "customer", "phone", "requirement", "id"]
    .map(k => colMap[k])
    .filter(c => c !== undefined);
  if (checkCols.length === 0) return lastRow;

  const totalCols = Math.max(1, sheet.getLastColumn());
  const values = sheet.getRange(headerRow + 1, 1, lastRow - headerRow, totalCols).getValues();
  for (let i = values.length - 1; i >= 0; i--) {
    const hasData = checkCols.some(c => String(values[i][c] || "").trim() !== "");
    if (hasData) return headerRow + 1 + i;
  }
  return headerRow;
}

function doGet(e) {
  try {
    if (!e || !e.parameter) {
      return jsonOut({ ok: true, version: "V5.3", message: "Web App is active. Use HTTP GET/POST with secret token." });
    }
    const params = e.parameter || {};
    if (params.secret !== SECRET_TOKEN) return jsonOut({ ok: false, error: "Invalid secret token" });
    const action = params.action || "ping";
    if (action === "ping") return jsonOut({ ok: true, version: "V5.3", message: "Media Faktory Zero-Touch Sheets Backend Ready" });

    if (action === "getOpen") {
      const sh = getOrCreateSheet("ENQUIRIES");
      if (!sh) return jsonOut({ ok: false, error: "Enquiries tab not found." });
      const { colMap, headerRow, totalCols } = buildHeaderColumnMap(sh, ENQUIRY_FIELD_ALIASES);
      if (colMap.date === undefined) colMap.date = 0;
      if (colMap.status === undefined) colMap.status = 5;
      if (colMap.nextFollowUp === undefined) colMap.nextFollowUp = 6;
      const lastDataRow = findLastDataRowInEnquiries(sh, headerRow, colMap);
      if (lastDataRow <= headerRow) return jsonOut({ ok: true, enquiries: [] });
      const data = sh.getRange(headerRow + 1, 1, lastDataRow - headerRow, totalCols).getValues();
      const getVal = (row, f) => (colMap[f] !== undefined ? row[colMap[f]] : "");
      const openEnquiries = [];
      const newIds = [];
      data.forEach((r, idx) => {
        const status = String(getVal(r, "status") || "Open").trim();
        const customer = String(getVal(r, "customer") || "").trim();
        const phone = String(getVal(r, "phone") || "").trim();
        const idVal = String(getVal(r, "id") || "").trim();
        if (status !== "Closed" && status !== "Won / Billed" && (idVal || customer || phone)) {
          let stableId = idVal;
          if (!stableId) {
            if (colMap.id !== undefined) {
              stableId = "enq_sh_" + Utilities.getUuid().replace(/-/g, "").slice(0, 12);
              newIds.push([headerRow + 1 + idx, stableId]);
            } else {
              stableId = "enq_sh_" + shortHash_([parseDateToIso(getVal(r, "date")), customer.toLowerCase(), normPhoneDigits(phone)].join("|"));
            }
          }
          openEnquiries.push({
            id: stableId,
            dateIso: parseDateToIso(getVal(r, "date")),
            customer, phone,
            requirement: String(getVal(r, "requirement") || ""),
            budget: String(getVal(r, "budget") || ""),
            status,
            nextFollowUp: parseDateToIso(getVal(r, "nextFollowUp")),
            notes: String(getVal(r, "notes") || ""),
            owner: String(getVal(r, "owner") || ""),
            city: String(getVal(r, "city") || ""),
            leadSource: String(getVal(r, "leadSource") || ""),
            leadTemp: String(getVal(r, "leadTemp") || "Warm")
          });
        }
      });
      if (newIds.length) {
        const lock = LockService.getScriptLock();
        if (lock.tryLock(10000)) {
          try { newIds.forEach(([row, id]) => setCellValueSafe(sh.getRange(row, colMap.id + 1), id)); }
          finally { lock.releaseLock(); }
        }
      }
      return jsonOut({ ok: true, enquiries: openEnquiries });
    }
    return jsonOut({ ok: false, error: "Unknown GET action" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut({ ok: false, error: "No POST payload received. Deploy as Web App and call via HTTP POST." });
    }
    const body = JSON.parse(e.postData.contents || "{}");
    if (body.secret !== SECRET_TOKEN) return jsonOut({ ok: false, error: "Invalid secret token" });

    // Queue simultaneous requests across Calicut, Kochi & mobile phones safely
    if (!lock.tryLock(15000)) return jsonOut({ ok: false, busy: true, error: "Sheet is busy. Try again in a moment." });

    const action = body.action;
    const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd MMM yyyy HH:mm");

    // Universal Future-Proof Handler (handles any new V4.8+ module automatically without redeploying Code.gs)
    if (action === "upsertGeneric" && body.sheetName && body.id && Array.isArray(body.row)) {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const cleanName = String(body.sheetName).trim();
      const protectedNorms = ["enquiries", "mastersheet", "prebuiltsets", "prebuildsets"];
      if (protectedNorms.includes(normKey(cleanName))) {
        return jsonOut({ ok: false, error: "Use dedicated handler for protected tab: " + cleanName });
      }
      let sh = ss.getSheets().find(s => normKey(s.getName()) === normKey(cleanName));
      const headers = Array.isArray(body.headers) ? body.headers : [];
      if (!sh) {
        sh = ss.insertSheet(cleanName);
        if (headers.length > 0) {
          sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
          sh.setFrozenRows(1);
        }
      } else if (headers.length > sh.getLastColumn()) {
        sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
      }
      const rowValues = body.row;
      const lastRow = sh.getLastRow();
      if (lastRow >= 2) {
        const ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]) === String(body.id)) {
            sh.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
            return jsonOut({ ok: true, mode: "updated", sheet: cleanName });
          }
        }
      }
      sh.appendRow(rowValues);
      return jsonOut({ ok: true, mode: "inserted", sheet: cleanName });
    }

    // v5.3 QUEUE: the app drops enquiries into the hidden "_AppQueue" tab (one quick append,
    // whatever the count) and gets an answer at once. The sheet then writes them into
    // Enquiries in short steps (here, on the next app request, and every minute by trigger).
    if (action === "queueEnquiries" && Array.isArray(body.enquiries)) {
      const added = enqueue_(body.enquiries);
      lock.releaseLock();
      const r = processQueue_(4000);          // write what fits in ~4 s right away
      return jsonOut({ ok: true, queued: added, processed: r.done, failed: r.failed, waiting: r.waiting });
    }
    if (action === "processQueue") {
      lock.releaseLock();
      const r = processQueue_(20000);
      return jsonOut({ ok: true, processed: r.done, failed: r.failed, waiting: r.waiting });
    }
    if (action === "queueStatus") {
      return jsonOut({ ok: true, waiting: queueWaiting_() });
    }

    // v5.3: many enquiries in one request. Writes only the app's own columns (never the formula
    // columns, never whole rows), stops after ~20 s and reports what it finished, so the sheet's
    // lock is never held long and other saves are not turned away as "busy".
    if (action === "upsertEnquiries" && Array.isArray(body.enquiries)) {
      const t0 = Date.now();
      const sh = getOrCreateSheet("ENQUIRIES");
      if (!sh) return jsonOut({ ok: false, error: "Enquiries tab not found." });
      const { colMap, headerRow, totalCols } = prepareEnquirySheet_(sh);
      if (colMap.date === undefined) colMap.date = 0;
      if (colMap.status === undefined) colMap.status = 5;
      if (colMap.nextFollowUp === undefined) colMap.nextFollowUp = 6;
      const lastDataRow = findLastDataRowInEnquiries(sh, headerRow, colMap);
      const nRows = Math.max(0, lastDataRow - headerRow);
      const idCol = colMap.id, phCol = colMap.phone;
      const ids = nRows && idCol !== undefined ? sh.getRange(headerRow + 1, idCol + 1, nRows, 1).getValues() : [];
      const phones = nRows && phCol !== undefined ? sh.getRange(headerRow + 1, phCol + 1, nRows, 1).getValues() : [];
      const byId = {}, byPhone = {};
      for (let i = 0; i < nRows; i++) {
        const rid = ids.length ? String(ids[i][0] || "").trim() : "";
        if (rid) byId[rid] = i;
        else if (phones.length) { const ph = normPhoneDigits(phones[i][0]); if (ph.length >= 10 && byPhone[ph] === undefined) byPhone[ph] = i; }
      }
      // The app's columns grouped into side-by-side runs, e.g. A–H, J–L, N, X.
      const fieldsByCol = {};
      Object.keys(colMap).forEach(f => { fieldsByCol[colMap[f]] = f; });
      const cols = Object.keys(fieldsByCol).map(Number).sort((a, b) => a - b);
      const runs = [];
      cols.forEach(c => { const r = runs[runs.length - 1]; if (r && c === r[r.length - 1] + 1) r.push(c); else runs.push([c]); });
      const writeFields = (rowNum, fields) => {
        runs.forEach(run => {
          const vals = run.map(c => fields[fieldsByCol[c]] !== undefined ? fields[fieldsByCol[c]] : "");
          try { sh.getRange(rowNum, run[0] + 1, 1, run.length).setValues([vals]); }
          catch (err) { run.forEach((c, k) => setCellValueSafe(sh.getRange(rowNum, c + 1), vals[k])); } // a dropdown refused one value
        });
      };
      // Formulas for new rows come from the nearest row above that still has them.
      let templateRow = 0;
      if (nRows) {
        const look = Math.min(nRows, 800);
        const probe = sh.getRange(lastDataRow - look + 1, 9, look, 1).getFormulas();
        for (let i = look - 1; i >= 0; i--) { if (probe[i][0]) { templateRow = lastDataRow - look + 1 + i; break; } }
      }
      const results = {};
      let nextRow = lastDataRow + 1, inserted = 0, more = false;
      for (const enq of body.enquiries) {
        if (Date.now() - t0 > 20000) { more = true; break; }
        if (!enq || !enq.id) continue;
        const safeReq = sanitizeRequirementForDropdown(enq.requirement);
        const notes = safeReq.extraNote && !String(enq.notes || "").includes(safeReq.extraNote)
          ? (enq.notes ? enq.notes + " | " + safeReq.extraNote : safeReq.extraNote) : (enq.notes || "");
        const fields = {
          date: enq.dateDisplay || "", customer: enq.customer || "", phone: enq.phone || "",
          requirement: safeReq.req, budget: enq.budget || "", status: enq.status || "Open",
          nextFollowUp: enq.nextFollowUpDisplay || "", notes: notes, owner: enq.owner || "",
          city: enq.city || "", leadSource: enq.leadSource || "", leadTemp: enq.leadTemp || "Warm", lostReason: enq.lostReason || "", id: enq.id
        };
        let idx = byId[String(enq.id)];
        if (idx === undefined) { const ph = normPhoneDigits(enq.phone); if (ph.length >= 10 && byPhone[ph] !== undefined) { idx = byPhone[ph]; delete byPhone[ph]; } }
        if (idx !== undefined) {
          writeFields(headerRow + 1 + idx, fields);
          results[enq.id] = "updated";
        } else {
          writeFields(nextRow, fields);
          if (templateRow) copyEnquiryFormulasToRow(sh, templateRow, nextRow);
          byId[String(enq.id)] = nextRow - headerRow - 1;
          nextRow++; inserted++;
          results[enq.id] = "inserted";
        }
      }
      return jsonOut({ ok: true, results: results, inserted: inserted, more: more, ms: Date.now() - t0 });
    }

    // One-off helper is at the bottom of this file: repairEnquiryFormulas().

    if (action === "upsertEnquiry" && body.enquiry) {
      const enq = body.enquiry;
      const sh = getOrCreateSheet("ENQUIRIES");
      if (!sh) return jsonOut({ ok: false, error: "Enquiries tab not found." });
      const { colMap, headerRow, totalCols } = prepareEnquirySheet_(sh);
      if (colMap.date === undefined) colMap.date = 0;
      if (colMap.status === undefined) colMap.status = 5;
      if (colMap.nextFollowUp === undefined) colMap.nextFollowUp = 6;

      const lastDataRow = findLastDataRowInEnquiries(sh, headerRow, colMap);
      let matchRowIdx = -1;
      const incomingPhone = normPhoneDigits(enq.phone);
      if (lastDataRow > headerRow) {
        const existingData = sh.getRange(headerRow + 1, 1, lastDataRow - headerRow, totalCols).getValues();
        for (let i = 0; i < existingData.length; i++) {
          const rowId = colMap.id !== undefined ? String(existingData[i][colMap.id] || "").trim() : "";
          if (enq.id && rowId === String(enq.id)) { matchRowIdx = headerRow + 1 + i; break; }
          if (!rowId && incomingPhone.length >= 10 && colMap.phone !== undefined) {
            if (normPhoneDigits(existingData[i][colMap.phone]) === incomingPhone) { matchRowIdx = headerRow + 1 + i; break; }
          }
        }
      }

      const isUpdate = matchRowIdx >= headerRow + 1;
      const targetRow = isUpdate ? matchRowIdx : (lastDataRow + 1);
      const safeReq = sanitizeRequirementForDropdown(enq.requirement);
      const combinedNotes = safeReq.extraNote && !String(enq.notes || "").includes(safeReq.extraNote)
        ? (enq.notes ? enq.notes + " | " + safeReq.extraNote : safeReq.extraNote) : (enq.notes || "");

      const fieldValues = {
        date: enq.dateDisplay || "", customer: enq.customer || "", phone: enq.phone || "",
        requirement: safeReq.req, budget: enq.budget || "", status: enq.status || "Open",
        nextFollowUp: enq.nextFollowUpDisplay || "", notes: combinedNotes, owner: enq.owner || "",
        city: enq.city || "", leadSource: enq.leadSource || "", leadTemp: enq.leadTemp || "Warm", lostReason: enq.lostReason || "", id: enq.id || ""
      };
      Object.keys(fieldValues).forEach(f => {
        if (colMap[f] !== undefined) setCellValueSafe(sh.getRange(targetRow, colMap[f] + 1), fieldValues[f]);
      });
      if (!isUpdate && lastDataRow > headerRow) copyEnquiryFormulasToRow(sh, findFormulaTemplateRow_(sh, lastDataRow), targetRow);
      return jsonOut({ ok: true, mode: isUpdate ? "updated" : "inserted", row: targetRow });
    }

    if (action === "syncMasterAndPrebuilts") {
      const masterItems = Array.isArray(body.masterItems) ? body.masterItems : [];
      const prebuiltSets = Array.isArray(body.prebuiltSets) ? body.prebuiltSets : [];
      const mSh = getOrCreateSheet("MASTER");
      let mSynced = 0;
      if (mSh) {
        const mMeta = buildHeaderColumnMap(mSh, MASTER_FIELD_ALIASES);
        if (Object.keys(mMeta.colMap).length >= 3) {
          const existingRowsCount = Math.max(0, mSh.getLastRow() - mMeta.headerRow);
          const existingFormulas = existingRowsCount > 0
            ? mSh.getRange(mMeta.headerRow + 1, 1, existingRowsCount, mMeta.totalCols).getFormulas()
            : [];
          const totalWriteRows = Math.max(existingRowsCount, masterItems.length);
          if (totalWriteRows > 0) {
            const mRows = [];
            for (let r = 0; r < totalWriteRows; r++) {
              const row = new Array(mMeta.totalCols).fill("");
              const fRow = existingFormulas[r] || [];
              if (r < masterItems.length) {
                const m = masterItems[r];
                const gp = Number(m.gettingPrice) || 0;
                const vals = {
                  id: m.id || "", category: m.category || "", name: m.name || "",
                  type: m.isExternal ? "External" : "Core PC", warranty: m.warranty || "",
                  stockQty: Number(m.stockQty) || 0, gettingPrice: gp,
                  priceMode: m.isNetPrice ? "Net" : "+GST",
                  floor24: m.isNetPrice ? gp : Math.round(gp * 1.24),
                  target28: m.isNetPrice ? gp : Math.round(gp * 1.28),
                  previousPrice: m.previousPrice || "", delta: m.lastDelta || "", lastUpdated: m.lastUpdated || ""
                };
                Object.keys(vals).forEach(k => { if (mMeta.colMap[k] !== undefined) row[mMeta.colMap[k]] = vals[k]; });
              }
              for (let c = 0; c < mMeta.totalCols; c++) {
                if (fRow[c]) row[c] = fRow[c];
              }
              mRows.push(row);
            }
            mSh.getRange(mMeta.headerRow + 1, 1, mRows.length, mMeta.totalCols).setValues(mRows);
            mSynced = masterItems.length;
          }
        }
      }

      const pSh = getOrCreateSheet("PREBUILTS");
      let pSynced = 0;
      if (pSh) {
        const pMeta = buildHeaderColumnMap(pSh, PREBUILT_FIELD_ALIASES);
        if (Object.keys(pMeta.colMap).length >= 3) {
          const existingRowsCount = Math.max(0, pSh.getLastRow() - pMeta.headerRow);
          const existingFormulas = existingRowsCount > 0
            ? pSh.getRange(pMeta.headerRow + 1, 1, existingRowsCount, pMeta.totalCols).getFormulas()
            : [];
          const totalWriteRows = Math.max(existingRowsCount, prebuiltSets.length);
          if (totalWriteRows > 0) {
            const pRows = [];
            for (let r = 0; r < totalWriteRows; r++) {
              const row = new Array(pMeta.totalCols).fill("");
              const fRow = existingFormulas[r] || [];
              if (r < prebuiltSets.length) {
                const s = prebuiltSets[r];
                const vals = {
                  id: s.id || "", buildNumber: s.buildNumber || "", buildName: s.buildName || s.title || "",
                  refCode: s.refCode || "", quoteDate: s.quoteDate || "", useCase: s.useCaseLabel || s.useCase || "",
                  baseCost: Number(s.coreBaseCost) || 0, floor24: Number(s.coreFloor24Price) || 0,
                  target28: Number(s.coreTarget28Price) || 0, quotePrice: Number(s.coreQuotePrice) || 0,
                  components: (s.coreComponents || []).map(c => c.category + ": " + c.name).join(" | ")
                };
                Object.keys(vals).forEach(k => { if (pMeta.colMap[k] !== undefined) row[pMeta.colMap[k]] = vals[k]; });
              }
              for (let c = 0; c < pMeta.totalCols; c++) {
                if (fRow[c]) row[c] = fRow[c];
              }
              pRows.push(row);
            }
            pSh.getRange(pMeta.headerRow + 1, 1, pRows.length, pMeta.totalCols).setValues(pRows);
            pSynced = prebuiltSets.length;
          }
        }
      }
      return jsonOut({ ok: true, masterSynced: mSynced, prebuiltsSynced: pSynced });
    }

    if (action === "upsertServiceTicket" && body.ticket) {
      const t = body.ticket;
      return jsonOut({ ok: true, mode: upsertRowById("SERVICE", t.id, [t.id, t.ticketCode || "", t.intakeDate || "", t.branch || "", t.serviceType || "", t.warrantyStatus || "", t.assignedTo || "", t.assignedRole || "", t.rmaDocket || "", t.customer || "", t.phone || "", t.city || "", t.device || "", t.serialNumber || "", t.accessories || "", t.issue || "", t.diagnosis || "", t.status || "", t.dueDate || "", Number(t.chargeAmount) || 0, Number(t.advancePaid) || 0, t.paymentStatus || "", nowStr]) });
    }

    if (action === "upsertBuildOrder" && body.build) {
      const b = body.build;
      return jsonOut({ ok: true, mode: upsertRowById("BUILDS", b.id, [b.id, b.refCode || "", b.orderDate || "", b.branch || "", b.customerName || "", b.customerPhone || "", b.title || "", b.assignedTech || "", b.stage || "", b.partsSummary || "", b.qcSummary || "", Number(b.totalFinal) || 0, nowStr]) });
    }

    if (action === "upsertStaffReport" && body.report) {
      const r = body.report, s = r.sales || {}, sv = r.service || {}, ac = r.accounts || {};
      return jsonOut({ ok: true, mode: upsertRowById("REPORTS", r.id, [r.id, r.frequency || "daily", r.periodKey || "", r.staffName || "", r.branch || "", r.attendance || "", r.reportScope || "", Number(s.enquiriesReceived ?? s.enquiries) || 0, Number(s.enquiries) || 0, Number(s.followups) || 0, Number(s.quotesCount) || 0, Number(s.quotedVal) || 0, Number(s.wonCount) || 0, Number(s.wonVal) || 0, s.notes || "", Number(sv.completed) || 0, Number(sv.buildsQc) || 0, Number(sv.onsite) || 0, Number(sv.pending) || 0, Number(sv.collected) || 0, sv.notes || "", Number(ac.invoicesCount) || 0, Number(ac.billedTotal) || 0, Number(ac.accessoriesSales) || 0, Number(ac.upi) || 0, Number(ac.cash) || 0, Number(ac.bank) || 0, Number(ac.pendingDue) || 0, ac.notes || "", r.highlights || "", r.blockers || "", r.submittedAt || nowStr]) });
    }

    if (action === "upsertPettyCash" && body.entry) {
      const p = body.entry;
      return jsonOut({ ok: true, mode: upsertRowById("PETTY_CASH", p.id, [p.id, p.dateIso || "", p.branch || "", p.type || "EXPENSE", p.category || "", p.paidByStaff || "", p.paymentSource || "", p.description || "", p.voucher || "", p.type === "LOAD" ? (Number(p.amount) || 0) : -(Number(p.amount) || 0), p.type === "LOAD" ? "Cash Load" : (p.reimbursed ? "Paid" : "Unpaid"), p.settledVia || "", p.settledBy || "", p.settledAt || "", p.enteredBy || "", nowStr]) });
    }

    if (action === "upsertStoreCash" && body.entry) {
      const c = body.entry;
      return jsonOut({ ok: true, mode: upsertRowById("STORE_CASH", c.id, [c.id, c.refNo || "", c.dateIso || "", c.branch || "", c.type || "CASH_IN", c.party || "", c.billRef || "", c.purpose || "", c.handledBy || "", c.notes || "", c.type === "CASH_IN" ? (Number(c.amount) || 0) : -(Number(c.amount) || 0), nowStr]) });
    }

    if (action === "upsertFreelanceWork" && body.entry) {
      const f = body.entry;
      return jsonOut({ ok: true, mode: upsertRowById("FREELANCE", f.id, [f.id, f.dateIso || "", f.tech || "", f.branch || "", f.workType || "", f.customerRef || "", f.details || "", Number(f.amount) || 0, f.status || "UNPAID", f.payoutBatchId || "", f.paymentMode || "", f.utrRef || "", f.paidDate || "", f.enteredBy || "", nowStr]) });
    }

    if (action === "deleteRecord" && (body.sheetKey || body.sheetName) && (body.id || Array.isArray(body.ids))) {
      const sheetKey = body.sheetKey ? String(body.sheetKey).toUpperCase() : "";
      const targetIds = (Array.isArray(body.ids) ? body.ids : [body.id]).map(x => String(x).trim()).filter(Boolean);
      const targetSet = {};
      targetIds.forEach(x => { targetSet[x] = true; });
      const targetId = targetIds[0] || "";
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sh = sheetKey
        ? getOrCreateSheet(sheetKey)
        : ss.getSheets().find(s => normKey(s.getName()) === normKey(body.sheetName));
      if (!sh) return jsonOut({ ok: false, error: "Target sheet not found" });

      let headerRow = 1;
      let idColIndex = 0;

      if (sheetKey === "ENQUIRIES") {
        const meta = buildHeaderColumnMap(sh, ENQUIRY_FIELD_ALIASES);
        headerRow = meta.headerRow;
        idColIndex = meta.colMap.id !== undefined ? meta.colMap.id : -1;
      } else if (sheetKey === "MASTER") {
        const meta = buildHeaderColumnMap(sh, MASTER_FIELD_ALIASES);
        headerRow = meta.headerRow;
        idColIndex = meta.colMap.id !== undefined ? meta.colMap.id : -1;
      } else if (sheetKey === "PREBUILTS") {
        const meta = buildHeaderColumnMap(sh, PREBUILT_FIELD_ALIASES);
        headerRow = meta.headerRow;
        idColIndex = meta.colMap.id !== undefined ? meta.colMap.id : -1;
      }

      if (idColIndex < 0) {
        return jsonOut({ ok: false, error: "ID column not found on sheet" });
      }

      const lastRow = sh.getLastRow();
      let deletedCount = 0;
      if (lastRow > headerRow) {
        const idValues = sh.getRange(headerRow + 1, idColIndex + 1, lastRow - headerRow, 1).getValues();
        for (let i = idValues.length - 1; i >= 0; i--) {
          if (targetSet[String(idValues[i][0] || "").trim()]) {
            sh.deleteRow(headerRow + 1 + i);
            deletedCount++;
          }
        }
      }
      return jsonOut({ ok: true, deletedCount: deletedCount, id: targetId, ids: targetIds });
    }

    return jsonOut({ ok: false, error: "Unknown POST action: " + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/**
 * ONE-OFF REPAIR — run from the Apps Script editor (choose repairEnquiryFormulas, press Run).
 * Rows added lately have empty formula columns (Follow-up alert, WhatsApp, Phone check,
 * Phone key, Month, Quarter, Financial year, Reporting date, Date check), because new rows
 * copied formulas from the row just above, which had none. This copies them from the last
 * row that still has them into every row below where those cells are empty.
 * Typed values are never overwritten.
 */
function repairEnquiryFormulas() {
  const sh = getOrCreateSheet("ENQUIRIES");
  const { colMap, headerRow } = buildHeaderColumnMap(sh, ENQUIRY_FIELD_ALIASES);
  const last = findLastDataRowInEnquiries(sh, headerRow, colMap);
  const tpl = findFormulaTemplateRow_(sh, last);
  if (!tpl) { Logger.log("No row with formulas found."); return "No row with formulas found."; }
  let fixed = 0;
  const groups = [[9, 1], [15, 6], [22, 2]];
  for (let r = tpl + 1; r <= last; r++) {
    groups.forEach(([c, n]) => {
      const vals = sh.getRange(r, c, 1, n).getValues()[0];
      const fs = sh.getRange(r, c, 1, n).getFormulas()[0];
      if (vals.every(v => v === "") && fs.every(f => !f)) {
        sh.getRange(tpl, c, 1, n).copyTo(sh.getRange(r, c, 1, n), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
        fixed++;
      }
    });
  }
  const msg = "Copied formulas from row " + tpl + " into " + fixed + " empty spots in rows " + (tpl + 1) + "–" + last + ".";
  Logger.log(msg);
  return msg;
}

// =====================================================================
// v5.3 APP QUEUE
// =====================================================================
const QUEUE_TAB = "_AppQueue";
const QUEUE_HEADERS = ["Queued at", "Kind", "Record ID", "Data (from the app)", "Status", "Tries", "Note"];

function queueSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let q = ss.getSheetByName(QUEUE_TAB);
  if (!q) {
    q = ss.insertSheet(QUEUE_TAB);
    q.getRange(1, 1, 1, QUEUE_HEADERS.length).setValues([QUEUE_HEADERS]).setFontWeight("bold");
    q.setFrozenRows(1);
    try { q.hideSheet(); } catch (e) {}
  }
  return q;
}

// Called inside doPost's lock: one write for the whole list.
function enqueue_(list) {
  const q = queueSheet_();
  const now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd MMM yyyy HH:mm:ss");
  const rows = list.filter(e => e && e.id).map(e => [now, "enquiry", String(e.id), JSON.stringify(e), "waiting", 0, ""]);
  if (rows.length) q.getRange(q.getLastRow() + 1, 1, rows.length, QUEUE_HEADERS.length).setValues(rows);
  return rows.length;
}

function queueWaiting_() {
  const q = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(QUEUE_TAB);
  if (!q || q.getLastRow() < 2) return 0;
  return q.getRange(2, 5, q.getLastRow() - 1, 1).getValues().filter(r => r[0] === "waiting").length;
}

// Works through the queue in slices of a few seconds, taking the lock only per slice,
// so the app's own requests are never kept waiting long.
function processQueue_(budgetMs) {
  const t0 = Date.now();
  let done = 0, failed = 0;
  while (Date.now() - t0 < budgetMs) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) break;
    let progressed = 0;
    try {
      const r = processSlice_(Math.min(6000, budgetMs - (Date.now() - t0)));
      done += r.done; failed += r.failed; progressed = r.done + r.failed;
    } finally {
      lock.releaseLock();
    }
    if (!progressed) break;
  }
  return { done: done, failed: failed, waiting: queueWaiting_() };
}

function processSlice_(sliceMs) {
  const t0 = Date.now();
  const q = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(QUEUE_TAB);
  if (!q || q.getLastRow() < 2) return { done: 0, failed: 0 };
  const n = q.getLastRow() - 1;
  const qrows = q.getRange(2, 1, n, QUEUE_HEADERS.length).getValues();
  const items = [];
  qrows.forEach((r, i) => { if (r[4] === "waiting") { try { items.push({ i: i, enq: JSON.parse(r[3]) }); } catch (e) { qrows[i][4] = "failed"; qrows[i][6] = "Unreadable data"; } } });
  if (!items.length) { cleanQueue_(q, qrows); return { done: 0, failed: 0 }; }

  const sh = getOrCreateSheet("ENQUIRIES");
  if (!sh) return { done: 0, failed: 0 };
  const { colMap, headerRow } = prepareEnquirySheet_(sh);
  if (colMap.date === undefined) colMap.date = 0;
  if (colMap.status === undefined) colMap.status = 5;
  if (colMap.nextFollowUp === undefined) colMap.nextFollowUp = 6;
  const lastDataRow = findLastDataRowInEnquiries(sh, headerRow, colMap);
  const nRows = Math.max(0, lastDataRow - headerRow);
  const ids = nRows && colMap.id !== undefined ? sh.getRange(headerRow + 1, colMap.id + 1, nRows, 1).getValues() : [];
  const phones = nRows && colMap.phone !== undefined ? sh.getRange(headerRow + 1, colMap.phone + 1, nRows, 1).getValues() : [];
  const byId = {}, byPhone = {};
  for (let i = 0; i < nRows; i++) {
    const rid = ids.length ? String(ids[i][0] || "").trim() : "";
    if (rid) byId[rid] = i;
    else if (phones.length) { const ph = normPhoneDigits(phones[i][0]); if (ph.length >= 10 && byPhone[ph] === undefined) byPhone[ph] = i; }
  }
  const fieldsByCol = {};
  Object.keys(colMap).forEach(f => { fieldsByCol[colMap[f]] = f; });
  const cols = Object.keys(fieldsByCol).map(Number).sort((a, b) => a - b);
  const runs = [];
  cols.forEach(c => { const r = runs[runs.length - 1]; if (r && c === r[r.length - 1] + 1) r.push(c); else runs.push([c]); });
  const rowVals = (fields, run) => run.map(c => fields[fieldsByCol[c]] !== undefined ? fields[fieldsByCol[c]] : "");
  const writeRow = (rowNum, fields) => {
    runs.forEach(run => {
      const vals = rowVals(fields, run);
      try { sh.getRange(rowNum, run[0] + 1, 1, run.length).setValues([vals]); }
      catch (err) { run.forEach((c, k) => setCellValueSafe(sh.getRange(rowNum, c + 1), vals[k])); }
    });
  };
  const fieldsOf = (enq) => {
    const safeReq = sanitizeRequirementForDropdown(enq.requirement);
    const notes = safeReq.extraNote && !String(enq.notes || "").includes(safeReq.extraNote)
      ? (enq.notes ? enq.notes + " | " + safeReq.extraNote : safeReq.extraNote) : (enq.notes || "");
    return { date: enq.dateDisplay || "", customer: enq.customer || "", phone: enq.phone || "", requirement: safeReq.req,
      budget: enq.budget || "", status: enq.status || "Open", nextFollowUp: enq.nextFollowUpDisplay || "", notes: notes,
      owner: enq.owner || "", city: enq.city || "", leadSource: enq.leadSource || "", leadTemp: enq.leadTemp || "Warm", lostReason: enq.lostReason || "", id: enq.id };
  };

  // Newest version of each enquiry wins within this slice.
  const latest = {};
  items.forEach(it => { latest[String(it.enq.id)] = it; });
  const appends = [];
  let done = 0, failed = 0;
  for (const it of items) {
    if (Date.now() - t0 > sliceMs) break;
    const key = String(it.enq.id);
    if (latest[key] !== it) { qrows[it.i][4] = "done"; qrows[it.i][6] = "replaced by a newer copy"; done++; continue; }
    try {
      const f = fieldsOf(it.enq);
      let idx = byId[key];
      if (idx === undefined) { const ph = normPhoneDigits(it.enq.phone); if (ph.length >= 10 && byPhone[ph] !== undefined) { idx = byPhone[ph]; delete byPhone[ph]; } }
      if (idx !== undefined) { writeRow(headerRow + 1 + idx, f); qrows[it.i][6] = "updated row " + (headerRow + 1 + idx); }
      else { appends.push({ it: it, f: f }); byId[key] = -1; }
      qrows[it.i][4] = "done"; done++;
    } catch (err) {
      qrows[it.i][5] = Number(qrows[it.i][5] || 0) + 1;
      qrows[it.i][6] = String(err).slice(0, 200);
      if (qrows[it.i][5] >= 3) { qrows[it.i][4] = "failed"; failed++; }
    }
  }
  // New enquiries: one write per column group for the whole block, formulas copied in one go.
  if (appends.length) {
    const start = lastDataRow + 1;
    runs.forEach(run => {
      const block = appends.map(a => rowVals(a.f, run));
      try { sh.getRange(start, run[0] + 1, block.length, run.length).setValues(block); }
      catch (err) { appends.forEach((a, k) => { const vals = block[k]; try { sh.getRange(start + k, run[0] + 1, 1, run.length).setValues([vals]); } catch (e2) { run.forEach((c, m) => setCellValueSafe(sh.getRange(start + k, c + 1), vals[m])); } }); }
    });
    const tpl = findFormulaTemplateRow_(sh, lastDataRow);
    if (tpl) [[9, 1], [15, 6], [22, 2]].forEach(([c, w]) => {
      try { sh.getRange(tpl, c, 1, w).copyTo(sh.getRange(start, c, appends.length, w), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false); } catch (e) {}
    });
    appends.forEach((a, k) => { qrows[a.it.i][6] = "added row " + (start + k); });
  }
  q.getRange(2, 1, n, QUEUE_HEADERS.length).setValues(qrows);
  cleanQueue_(q, qrows);
  return { done: done, failed: failed };
}

// Remove finished rows (failed ones stay, with the reason). Deletes runs bottom-up.
function cleanQueue_(q, qrows) {
  for (let i = qrows.length - 1; i >= 0; ) {
    if (qrows[i][4] !== "done") { i--; continue; }
    let j = i;
    while (j - 1 >= 0 && qrows[j - 1][4] === "done") j--;
    q.deleteRows(2 + j, i - j + 1);
    i = j - 1;
  }
}

// Every-minute helper so the queue empties even when nobody is using the app.
function queueTick() { processQueue_(240000); }

/**
 * ONE-OFF SETUP — run once from the Apps Script editor (choose setupAppQueue, press Run,
 * allow access). Adds the every-minute trigger that empties the queue. Safe to run again.
 */
function setupAppQueue() {
  queueSheet_();
  const has = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === "queueTick");
  if (!has) ScriptApp.newTrigger("queueTick").timeBased().everyMinutes(1).create();
  const msg = has ? "Queue trigger already set up." : "Queue trigger added: the sheet now empties the queue every minute.";
  Logger.log(msg);
  return msg;
}
