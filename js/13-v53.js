// =========================================================================
// MEDIA FAKTORY OPS v5.3
//   A. Report PDF engine (statements, cash books, work reports, job cards)
//   B. Staff payment details (bank + UPI) for accounts
//   C. Freelance payouts: any freelancer, signed-in freelancer sees own page
//   D. Build & QC: edit parts and amounts right on the build card (billing)
// =========================================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => escapeHtml(v);
  const money = (n) => { const v = Math.round(Number(n) || 0); return (v < 0 ? "-" : "") + "₹" + formatINR(Math.abs(v)); };
  const todayIso = () => getTodayIsoLocal();
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthLabel = (mk) => { const m = String(mk || "").match(/^(\d{4})-(\d{2})/); return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : ""; };
  const fmtDate = (iso) => { if (!iso) return ""; const d = new Date(String(iso).slice(0, 10) + "T00:00:00"); return isNaN(d) ? String(iso) : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); };
  const safeName = (s) => String(s || "").replace(/[\\/:*?"<>|#&'%]+/g, " ").replace(/\s+/g, " ").trim();
  const canAccounts = () => (typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser());
  const me = () => (typeof currentUser !== "undefined" && currentUser) ? currentUser : null;

  // -----------------------------------------------------------------------
  // A. REPORT PDF ENGINE — multi-page A4, repeated table headers, page numbers
  // spec = { business, title, number, subtitle, dateLabel, landscape,
  //   cards:[[label, [lines]]], kpis:[{label, value, tone}],
  //   blocks:[ {heading, table:{cols:[{h,w,align}], rows:[[cell]], foot:[cell]}}
  //            {heading, kv:[[k, v]]} | {heading, text} | {signatures:[...]} ],
  //   fileName }
  // A cell is a string or {t, bold, tone:"green"|"red"|"amber"|"muted"}.
  // -----------------------------------------------------------------------
  const INK = [15, 23, 26], MUTED = [92, 108, 112], SOFT = [244, 247, 247], LINE = [222, 229, 230], ACC = [190, 24, 93];
  const TONES = { green: [5, 150, 105], red: [200, 30, 60], amber: [180, 110, 0], muted: MUTED, ink: INK, brand: ACC };

  async function reportPdf(spec) {
    await mfLoadPdfLibs();
    const { jsPDF } = window.jspdf;
    const B = spec.business || window.MF_BUSINESS_SYSTEMS;
    const doc = new jsPDF({ unit: "mm", format: "a4", orientation: spec.landscape ? "l" : "p", compress: true });
    ["Regular", "SemiBold", "Bold"].forEach(w => {
      doc.addFileToVFS(`Inter-${w}.ttf`, window.MF_PDF_FONTS[w]);
      doc.addFont(`Inter-${w}.ttf`, "Inter", w.toLowerCase());
    });
    const clean = (t) => Array.isArray(t) ? t.map(clean) : (typeof t === "string" ? t.replace(/\u2212/g, "-") : t);
    const _text = doc.text.bind(doc);
    doc.text = (t, ...rest) => _text(clean(t), ...rest);
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 13, CW = W - 2 * M;
    const lh = (p) => p * 0.3528 * 1.3;
    const font = (w, size, color) => { doc.setFont("Inter", w); doc.setFontSize(size); doc.setTextColor(...(color || INK)); };
    const BOTTOM = H - 15;
    let y = M;

    function logo(x, yy, L) {
      doc.setFillColor(3, 22, 24); doc.roundedRect(x, yy, L, L, L * 0.15, L * 0.15, "F");
      const lp = (pts, color) => {
        doc.setFillColor(...color);
        const P = pts.map(([px, py]) => [x + L * 0.106 + px * (L * 0.788) / 100, yy + L * 0.082 + py * (L * 0.835) / 100]);
        doc.lines(P.slice(1).map((p, i) => [p[0] - P[i][0], p[1] - P[i][1]]), P[0][0], P[0][1], [1, 1], "F", true);
      };
      lp([[14, 10], [14, 68], [27, 77], [27, 32], [52, 47], [89, 23], [89, 10], [52, 34]], [255, 255, 255]);
      lp([[53, 58], [89, 35], [89, 49], [53, 72]], [219, 39, 119]);
      lp([[53, 81], [64, 74], [64, 87], [53, 94]], [124, 58, 237]);
    }
    function fullHeader() {
      const L = 16;
      logo(M, y, L);
      const bx = M + L + 4;
      font("bold", 14); doc.text(B.name, bx, y + 5);
      font("semibold", 7, ACC); doc.text(B.gstin ? `GSTIN ${B.gstin}` : (B.tagline || ""), bx, y + 9);
      font("regular", 7.2, MUTED);
      doc.text([...(B.address || []), [B.phone, B.email, B.web].filter(Boolean).join("  ·  ")].slice(0, 3), bx, y + 12.4, { lineHeightFactor: 1.3 });
      font("bold", spec.title.length > 26 ? 13 : 15.5, INK); doc.text(spec.title, W - M, y + 5.4, { align: "right" });
      let ry = y + 10;
      if (spec.number) { font("semibold", 9, ACC); doc.text(String(spec.number), W - M, ry, { align: "right" }); ry += 4.2; }
      font("regular", 7.4, MUTED);
      const meta = [spec.subtitle, spec.dateLabel || `Generated ${fmtDate(todayIso())}`].filter(Boolean);
      doc.text(meta, W - M, ry, { align: "right", lineHeightFactor: 1.3 });
      y += Math.max(L, ry - y + lh(7.4) * meta.length) + 2.5;
      doc.setFillColor(...ACC); doc.rect(M, y, CW, 0.8, "F");
      doc.setFillColor(124, 58, 237); doc.rect(W - M - 40, y, 40, 0.8, "F");
      y += 4.5;
    }
    function contHeader() {
      logo(M, M - 1, 8);
      font("bold", 9.5); doc.text(B.name, M + 10.5, M + 3.4);
      font("regular", 7.5, MUTED); doc.text(`${spec.title}${spec.number ? " · " + spec.number : ""}`, W - M, M + 3.4, { align: "right" });
      doc.setDrawColor(...LINE); doc.setLineWidth(0.25); doc.line(M, M + 8.5, W - M, M + 8.5);
      y = M + 12;
    }
    function newPage() { doc.addPage(); contHeader(); }
    function ensure(h) { if (y + h > BOTTOM) { newPage(); return true; } return false; }

    fullHeader();

    // Info cards
    if (spec.cards && spec.cards.length) {
      const n = spec.cards.length, gap = 3, cw = (CW - gap * (n - 1)) / n;
      font("regular", 8);
      const wrapped = spec.cards.map(([, lines]) => (lines || []).filter(Boolean).flatMap((t, k) => { font(k === 0 ? "semibold" : "regular", k === 0 ? 9 : 7.8); return doc.splitTextToSize(String(t), cw - 7).slice(0, k === 0 ? 2 : 3).map(x => [x, k]); }).slice(0, 5));
      const ch = 7 + Math.max(...wrapped.map(w => w.reduce((s, [, k]) => s + lh(k === 0 ? 9 : 7.8), 0)), lh(9)) + 1.5;
      spec.cards.forEach(([label], i) => {
        const cx = M + i * (cw + gap);
        doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.roundedRect(cx, y, cw, ch, 2, 2, "FD");
        font("semibold", 6.4, MUTED); doc.setCharSpace(0.25); doc.text(String(label).toUpperCase(), cx + 3.5, y + 4.6); doc.setCharSpace(0);
        let ty = y + 4.6 + lh(9);
        wrapped[i].forEach(([t, k]) => { font(k === 0 ? "semibold" : "regular", k === 0 ? 9 : 7.8, k === 0 ? INK : MUTED); doc.text(t, cx + 3.5, ty); ty += lh(k === 0 ? 9 : 7.8); });
      });
      y += ch + 4;
    }

    // KPI tiles
    if (spec.kpis && spec.kpis.length) {
      const per = Math.min(spec.kpis.length, spec.landscape ? 6 : 4), gap = 3, kw = (CW - gap * (per - 1)) / per, kh = 14.5;
      spec.kpis.forEach((k, i) => {
        if (i % per === 0 && i) y += kh + gap;
        if (i % per === 0) ensure(kh + 2);
        const kx = M + (i % per) * (kw + gap);
        doc.setDrawColor(...LINE); doc.setLineWidth(0.25); doc.setFillColor(255, 255, 255); doc.roundedRect(kx, y, kw, kh, 2, 2, "FD");
        doc.setFillColor(...(TONES[k.tone] || ACC)); doc.rect(kx, y + 2.5, 0.9, kh - 5, "F");
        font("semibold", 6.3, MUTED); doc.setCharSpace(0.2); doc.text(String(k.label).toUpperCase(), kx + 3.6, y + 5); doc.setCharSpace(0);
        font("bold", 12, TONES[k.tone] || INK); doc.text(String(k.value), kx + 3.6, y + 11.2);
      });
      y += kh + 5;
    }

    function cellOf(c) { return (c && typeof c === "object") ? c : { t: c == null ? "" : String(c) }; }

    function table(t) {
      const total = t.cols.reduce((s, c) => s + (c.w || 1), 0);
      const widths = t.cols.map(c => (c.w || 1) / total * CW);
      const xs = []; let acc = M; widths.forEach(w => { xs.push(acc); acc += w; });
      const tx = (i, align) => align === "right" ? xs[i] + widths[i] - 2.2 : align === "center" ? xs[i] + widths[i] / 2 : xs[i] + 2.2;
      const FS = t.fontSize || 7.8;
      const head = () => {
        doc.setFillColor(15, 27, 30); doc.roundedRect(M, y, CW, 6.6, 1.4, 1.4, "F");
        font("semibold", 6.5, [255, 255, 255]); doc.setCharSpace(0.2);
        t.cols.forEach((c, i) => doc.text(String(c.h).toUpperCase(), tx(i, c.align), y + 4.3, { align: c.align === "right" ? "right" : c.align === "center" ? "center" : "left" }));
        doc.setCharSpace(0); y += 6.6;
      };
      ensure(6.6 + 9); head();
      if (!t.rows.length) { font("regular", 8, MUTED); doc.text(t.empty || "No entries for this period.", M + CW / 2, y + 6, { align: "center" }); y += 10; }
      t.rows.forEach((row, ri) => {
        const cells = row.map(cellOf);
        const lines = cells.map((c, i) => { font(c.bold ? "semibold" : "regular", FS); return doc.splitTextToSize(c.t, widths[i] - 4.4).slice(0, 6); });
        const subs = cells.map((c, i) => { if (!c.sub) return []; font("regular", FS - 1.2); return doc.splitTextToSize(String(c.sub), widths[i] - 4.4).slice(0, 3); });
        const rh = Math.max(...lines.map((l, i) => l.length * lh(FS) + subs[i].length * (lh(FS - 1.2) + 0.25))) + 3.8;
        if (ensure(rh)) head();
        if (ri % 2 === 1) { doc.setFillColor(250, 251, 251); doc.rect(M, y, CW, rh, "F"); }
        cells.forEach((c, i) => {
          const al = t.cols[i].align;
          font(c.bold ? "semibold" : "regular", FS, TONES[c.tone] || INK);
          doc.text(lines[i], tx(i, al), y + 1.7 + lh(FS) * 0.78, { align: al === "right" ? "right" : al === "center" ? "center" : "left", lineHeightFactor: 1.3 });
          if (subs[i].length) { font("regular", FS - 1.2, MUTED); doc.text(subs[i], tx(i, al), y + 2.3 + lh(FS) * (lines[i].length - 0.05) + lh(FS - 1.2) * 0.78, { align: al === "right" ? "right" : al === "center" ? "center" : "left", lineHeightFactor: 1.3 }); }
        });
        y += rh;
        doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(M, y, W - M, y);
      });
      if (t.foot) {
        ensure(8);
        doc.setFillColor(...SOFT); doc.rect(M, y, CW, 7.4, "F");
        t.foot.map(cellOf).forEach((c, i) => { const al = t.cols[i].align; font("bold", FS + 0.3, TONES[c.tone] || INK); doc.text(c.t, tx(i, al), y + 4.9, { align: al === "right" ? "right" : al === "center" ? "center" : "left" }); });
        y += 7.4;
      }
      y += 4;
    }

    function kv(rows) {
      const kw = Math.min(52, CW * 0.3);
      rows.forEach(([k, v], i) => {
        font("regular", 8.4); const vl = doc.splitTextToSize(String(v == null || v === "" ? "—" : v), CW - kw - 6).slice(0, 8);
        const rh = vl.length * lh(8.4) + 3.6;
        ensure(rh);
        doc.setFillColor(...(i % 2 ? [255, 255, 255] : SOFT)); doc.rect(M, y, CW, rh, "F");
        font("semibold", 7.6, MUTED); doc.text(String(k), M + 3, y + 2 + lh(8.4) * 0.78);
        font("regular", 8.4, INK); doc.text(vl, M + kw, y + 2 + lh(8.4) * 0.78, { lineHeightFactor: 1.3 });
        y += rh;
      });
      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, y, W - M, y);
      y += 4;
    }

    (spec.blocks || []).forEach(bk => {
      if (bk.heading) {
        ensure(12);
        font("bold", 9.6, INK); doc.text(bk.heading, M, y + 3.4);
        if (bk.headingNote) { font("regular", 7.4, MUTED); doc.text(bk.headingNote, W - M, y + 3.4, { align: "right" }); }
        y += 6.4;
      }
      if (bk.table) table(bk.table);
      if (bk.kv) kv(bk.kv);
      if (bk.text) {
        font("regular", 8.2, INK);
        doc.splitTextToSize(String(bk.text), CW).forEach(l => { ensure(lh(8.2) + 1); doc.text(l, M, y + lh(8.2) * 0.8); y += lh(8.2); });
        y += 4;
      }
      if (bk.signatures) {
        ensure(24); y += 12;
        const n = bk.signatures.length, sw = (CW - 10 * (n - 1)) / n;
        bk.signatures.forEach((s, i) => {
          const sx = M + i * (sw + 10);
          doc.setDrawColor(...MUTED); doc.setLineWidth(0.25); doc.line(sx, y, sx + sw, y);
          font("regular", 7.6, MUTED); doc.text(s, sx, y + 4);
        });
        y += 8;
      }
    });

    // Footer on every page
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, H - 10.5, W - M, H - 10.5);
      font("regular", 6.8, MUTED);
      doc.text(`${B.name}${B.web ? " · " + B.web : ""}${spec.footNote ? " · " + spec.footNote : ""}`, M, H - 6.8);
      doc.text(`Page ${p} of ${pages}`, W - M, H - 6.8, { align: "right" });
    }
    doc.setProperties({ title: spec.fileName.replace(/\.pdf$/, ""), author: B.name, subject: spec.title, creator: "Media Faktory Ops" });
    return doc;
  }
  window.mfReportPdf = reportPdf;

  async function runPdf(makeSpec) {
    showToast("Preparing PDF…", "emerald");
    try {
      const spec = makeSpec();
      if (!spec) return;
      const doc = await reportPdf(spec);
      await mfSavePdf(doc, spec.fileName);
    } catch (e) {
      console.error(e);
      showToast("Couldn't create the PDF. Check your connection once so the PDF tools can load, then try again.", "amber");
    }
  }
  window.mfRunReportPdf = runPdf;
  const yearOf = (mk) => String(mk || todayIso()).slice(0, 4);
  const periodOf = (mk) => mk ? monthLabel(mk) : "All dates";

  // ---- Petty cash ---------------------------------------------------------
  window.exportPettyCashPDF = function () {
    runPdf(() => {
      const accF = $("pcFilterAccount")?.value || "ALL", typeF = $("pcFilterType")?.value || "ALL", brF = $("pcFilterBranch")?.value || "ALL", moF = $("pcFilterMonth")?.value || "";
      const norm = (p) => (typeof normalizePettyAccountCode === "function" ? normalizePettyAccountCode(p.accountCode || p.paymentSource || p.category) : "");
      const list = (state.pettyCash || []).filter(p => {
        if (accF !== "ALL" && norm(p) !== accF) return false;
        if (brF !== "ALL" && p.branch !== brF) return false;
        if (moF && !String(p.dateIso || "").startsWith(moF)) return false;
        if (typeF === "UNPAID" && (p.type === "LOAD" || p.reimbursed)) return false;
        if (typeF === "PAID" && (p.type === "LOAD" || !p.reimbursed)) return false;
        if (typeF === "LOAD" && p.type !== "LOAD") return false;
        if (typeF === "EXPENSE" && p.type === "LOAD") return false;
        return true;
      }).slice().sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso)));
      const loaded = list.filter(p => p.type === "LOAD").reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const spent = list.filter(p => p.type !== "LOAD").reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const unpaid = list.filter(p => p.type !== "LOAD" && !p.reimbursed).reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const filters = [brF !== "ALL" ? brF : "", accF !== "ALL" ? accF : "", typeF !== "ALL" ? typeF.toLowerCase() : ""].filter(Boolean).join(" · ");
      return {
        title: "PETTY CASH STATEMENT", number: periodOf(moF), subtitle: filters || "All branches and accounts",
        kpis: [{ label: "Loaded", value: money(loaded), tone: "green" }, { label: "Spent", value: money(spent), tone: "red" }, { label: "Balance", value: money(loaded - spent), tone: loaded - spent < 0 ? "red" : "ink" }, { label: "Owed to staff", value: money(unpaid), tone: "amber" }],
        blocks: [{ heading: "Entries", headingNote: `${list.length} entr${list.length === 1 ? "y" : "ies"}`, table: {
          cols: [{ h: "Voucher", w: 1.25 }, { h: "Date", w: 1.05 }, { h: "Staff", w: 1.1 }, { h: "Details", w: 3.2 }, { h: "Amount", w: 1.2, align: "right" }, { h: "Status", w: 1, align: "center" }],
          rows: list.map(p => [{ t: p.voucher || "", bold: true }, fmtDate(p.dateIso), p.paidByStaff || "", { t: p.description || p.category || "", sub: [p.category, p.paymentSource, p.branch].filter(Boolean).join(" · ") },
            { t: (p.type === "LOAD" ? "+" : "-") + money(p.amount).replace("-", ""), bold: true, tone: p.type === "LOAD" ? "green" : "ink" },
            { t: p.type === "LOAD" ? "Loaded" : (p.reimbursed ? "Paid" : "Owed"), tone: p.type === "LOAD" ? "green" : (p.reimbursed ? "muted" : "amber") }]),
          foot: ["", "", "", "Net", { t: money(loaded - spent), tone: loaded - spent < 0 ? "red" : "ink" }, ""]
        } }, { signatures: ["Prepared by", "Checked by (Accounts)"] }],
        fileName: `Petty Cash_${safeName(periodOf(moF))}_MF-${yearOf(moF)}.pdf`
      };
    });
  };

  // ---- Store cash book ----------------------------------------------------
  const SC_LABEL = { CASH_IN: "Cash received", BANK_DEPOSIT: "Bank deposit", CASH_OUT: "Cash out" };
  window.exportStoreCashPDF = function () {
    runPdf(() => {
      const tF = $("scFilterType")?.value || "ALL", brF = $("scFilterBranch")?.value || "ALL", moF = $("scFilterMonth")?.value || "";
      const list = (state.storeCash || []).filter(c => (tF === "ALL" || c.type === tF) && (brF === "ALL" || c.branch === brF) && (!moF || String(c.dateIso || "").startsWith(moF)))
        .slice().sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso)));
      const sum = (t) => list.filter(c => c.type === t).reduce((s, c) => s + (Number(c.amount) || 0), 0);
      const cin = sum("CASH_IN"), dep = sum("BANK_DEPOSIT"), out = sum("CASH_OUT");
      return {
        title: "CASH BOOK", number: periodOf(moF), subtitle: [brF !== "ALL" ? brF + " branch" : "All branches", tF !== "ALL" ? SC_LABEL[tF] : ""].filter(Boolean).join(" · "),
        kpis: [{ label: "Cash received", value: money(cin), tone: "green" }, { label: "Bank deposits", value: money(dep), tone: "ink" }, { label: "Cash out", value: money(out), tone: "red" }, { label: "Cash in hand", value: money(cin - dep - out), tone: cin - dep - out < 0 ? "red" : "brand" }],
        blocks: [{ heading: "Entries", headingNote: `${list.length} entr${list.length === 1 ? "y" : "ies"}`, table: {
          cols: [{ h: "Ref", w: 1.3 }, { h: "Date", w: 1.05 }, { h: "Type", w: 1.15 }, { h: "Party / purpose", w: 3.1 }, { h: "Handled by", w: 1.1 }, { h: "Amount", w: 1.25, align: "right" }],
          rows: list.map(c => [{ t: c.refNo || "", bold: true }, fmtDate(c.dateIso), { t: SC_LABEL[c.type] || c.type || "", sub: c.branch }, { t: c.party || "", sub: [c.purpose, c.billRef ? "Bill " + c.billRef : "", c.notes].filter(Boolean).join(" · ") }, c.handledBy || "",
            { t: (c.type === "CASH_IN" ? "+" : "-") + money(c.amount).replace("-", ""), bold: true, tone: c.type === "CASH_IN" ? "green" : "ink" }]),
          foot: ["", "", "", "Cash in hand (received - deposits - out)", "", { t: money(cin - dep - out), tone: cin - dep - out < 0 ? "red" : "ink" }]
        } }, { signatures: ["Counter", "Accounts"] }],
        fileName: `Cash Book_${safeName(periodOf(moF))}_MF-${yearOf(moF)}.pdf`
      };
    });
  };

  // ---- Staff work report --------------------------------------------------
  window.exportStaffReportPDF = function (r) {
    if (!r) return;
    runPdf(() => {
      const s = r.sales || {}, v = r.service || {}, a = r.accounts || {};
      const metricTable = (pairs) => ({ cols: pairs.map(([h]) => ({ h, w: 1, align: "center" })), rows: [pairs.map(([, val]) => ({ t: String(val), bold: true }))] });
      return {
        title: `${String(r.frequency || "daily").toUpperCase()} WORK REPORT`, number: r.periodKey || "", subtitle: r.branch ? `${r.branch} branch` : "",
        cards: [["Staff", [r.staffName, r.attendance ? "Shift: " + r.attendance : ""]], ["Period", [r.periodKey || "", r.frequency ? String(r.frequency).replace(/^./, c => c.toUpperCase()) + " report" : ""]], ["Branch", [r.branch || "", r.submittedAt ? "Submitted " + r.submittedAt : ""]]],
        blocks: [
          { heading: "Sales", table: metricTable([["Enquiries in", s.enquiriesReceived ?? s.enquiries ?? 0], ["Attended", s.enquiries || 0], ["Follow-ups", s.followups || 0], ["Quotes", s.quotesCount || 0], ["Quoted value", money(s.quotedVal)], ["Deals won", s.wonCount || 0], ["Won value", money(s.wonVal)]]) },
          { heading: "Service", table: metricTable([["Repairs done", v.completed || 0], ["Builds / QC", v.buildsQc || 0], ["On-site", v.onsite || 0], ["Pending bench", v.pending || 0], ["Collected", money(v.collected)]]) },
          { heading: "Accounts", table: metricTable([["Invoices", a.invoicesCount || 0], ["Billed", money(a.billedTotal)], ["Accessories", money(a.accessoriesSales)], ["UPI", money(a.upi)], ["Cash", money(a.cash)], ["Bank", money(a.bank)], ["Pending due", money(a.pendingDue)]]) },
          { heading: "Highlights", text: r.highlights || "—" },
          { heading: "Stock / next plan", text: r.blockers || "—" },
          { signatures: ["Staff", "Reviewed by"] }
        ],
        fileName: `Work Report_${safeName(r.staffName)}_${safeName(r.periodKey)}_MF-${String(r.periodKey || todayIso()).slice(0, 4)}.pdf`
      };
    });
  };
  window.downloadCurrentDraftReportPDF = function () { exportStaffReportPDF(buildReportObjectFromForm()); };
  window.downloadSavedStaffReportPDF = function (repId) { const r = (state.staffReports || []).find(x => x.id === repId); if (r) exportStaffReportPDF(r); };

  // ---- Service job card ---------------------------------------------------
  window.printServiceJobCard = function (ticketId) {
    const t = (state.serviceTickets || []).find(x => x.id === ticketId);
    if (!t) return;
    runPdf(() => {
      const charge = Number(t.chargeAmount) || 0, adv = Number(t.advancePaid) || 0, bal = Math.max(0, charge - adv);
      const role = (typeof TECH_ROLE_LABELS !== "undefined" && TECH_ROLE_LABELS[t.assignedTo]) || "";
      return {
        title: "SERVICE JOB CARD", number: t.ticketCode, subtitle: `${t.branch || "Calicut"} branch`, dateLabel: `Received ${fmtDate(t.intakeDate)}`,
        cards: [["Customer", [t.customer || "Customer", t.phone || "", t.city || ""]], ["Technician", [t.assignedTo ? `${t.assignedTo}${role ? " (" + role + ")" : ""}` : "To be assigned", t.serviceType || ""]], ["Warranty", [t.warrantyStatus || "—", t.rmaDocket ? "RMA # " + t.rmaDocket : ""]]],
        kpis: [{ label: "Estimate / charge", value: money(charge), tone: "ink" }, { label: "Advance paid", value: money(adv), tone: "green" }, { label: "Balance due", value: money(bal), tone: bal ? "amber" : "green" }, { label: "Expected", value: t.dueDate ? fmtDate(t.dueDate) : "TBD", tone: "brand" }],
        blocks: [
          { heading: "Device", kv: [["Device / model", t.device], ["Serial number", t.serialNumber || "Not recorded"], ["Accessories received", t.accessories || "None"], ["Reported issue", t.issue], ["Diagnosis / action", t.diagnosis || "Pending technician inspection"], ["Status", t.status], ["Payment", t.paymentStatus || ""]] },
          { heading: "Service terms", text: "Media Faktory is not responsible for loss of data during hardware or OS diagnostics, so please keep a full backup before service. Brand warranty and RMA turnaround depend on the manufacturer's service centre. Please bring this job card when you collect the device." },
          { signatures: ["Customer signature", `Media Faktory counter (${t.loggedBy || "staff"})`] }
        ],
        fileName: `(${safeName(t.ticketCode)})_${safeName(t.customer || "Customer")}_Job Card.pdf`
      };
    });
  };

  // -----------------------------------------------------------------------
  // B. STAFF PAYMENT DETAILS
  // -----------------------------------------------------------------------
  const RX = { upi: /^[\w.\-]{2,}@[a-zA-Z][a-zA-Z0-9]{1,}$/, ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/, accNo: /^\d{6,18}$/ };
  function cleanPay(v) {
    const o = { upi: String(v.upi || "").trim(), accName: String(v.accName || "").trim(), bank: String(v.bank || "").trim(), accNo: String(v.accNo || "").replace(/\s+/g, ""), ifsc: String(v.ifsc || "").trim().toUpperCase() };
    return o;
  }
  function payProblem(o) {
    if (o.upi && !RX.upi.test(o.upi)) return "That UPI ID doesn't look right. It should look like name@okaxis.";
    if (o.accNo && !RX.accNo.test(o.accNo)) return "Account number should be 6 to 18 digits.";
    if (o.ifsc && !RX.ifsc.test(o.ifsc)) return "IFSC should be 11 characters, like CNRB0001144.";
    if ((o.accNo || o.ifsc) && !(o.accNo && o.ifsc)) return "For a bank transfer, fill in both the account number and the IFSC.";
    return "";
  }
  const hasPay = (o) => o && (o.upi || o.accNo);
  function readEditor() {
    const v = cleanPay({ upi: $("usrPayUpi")?.value, accName: $("usrPayAccName")?.value, bank: $("usrPayBank")?.value, accNo: $("usrPayAccNo")?.value, ifsc: $("usrPayIfsc")?.value });
    return v;
  }
  window.mfReadPayDetailsFromEditor = function (prev) {
    const v = readEditor();
    const empty = !Object.values(v).some(Boolean);
    if (empty) return prev && hasPay(prev) ? undefined : prev; // fields cleared → remove
    return { ...v, updatedAt: Date.now(), updatedBy: me()?.displayName || "" };
  };
  window.mfReadPayDetailsFromEditor.invalid = function () {
    const p = payProblem(readEditor());
    if (p) { showToast(p, "amber"); return true; }
    return false;
  };

  function payOf(username) { const u = getAllTeamUsersMap()[username]; return (u && u.payDetails) || null; }
  window.mfPayDetailsOf = payOf;
  window.mfPayDetailsByName = function (displayName) {
    const u = (getActiveUsersList ? getActiveUsersList() : []).find(x => x.displayName === displayName);
    return u ? (getAllTeamUsersMap()[u.username]?.payDetails || null) : null;
  };
  function payText(p) {
    if (!hasPay(p)) return "";
    return [p.upi ? `UPI: ${p.upi}` : "", p.accNo ? `A/c: ${p.accNo}${p.ifsc ? " · IFSC: " + p.ifsc : ""}${p.accName ? " · " + p.accName : ""}${p.bank ? " · " + p.bank : ""}` : ""].filter(Boolean).join("\n");
  }
  window.mfPayText = payText;
  window.mfCopyPay = function (username) {
    if (!canAccounts() && username !== me()?.username) return;
    const u = getAllTeamUsersMap()[username]; const t = payText(u && u.payDetails);
    if (t) copyTextToClipboard(`${u.displayName}\n${t}`, `Copied ${u.displayName}'s payment details`);
  };

  // Shared modal for this module
  function modal(title, bodyHtml, footHtml, wide) {
    let el = $("mfV53Modal");
    if (!el) {
      el = document.createElement("div");
      el.id = "mfV53Modal";
      el.className = "fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4";
      el.addEventListener("click", (e) => { if (e.target === el) closeModal("mfV53Modal"); });
      document.body.appendChild(el);
    }
    el.innerHTML = `<div class="bg-surface border border-line rounded-2xl ${wide ? "max-w-4xl" : "max-w-lg"} w-full max-h-[92vh] flex flex-col">
      <div class="px-5 py-4 border-b border-line flex items-center justify-between gap-3"><h3 class="text-base font-bold text-white">${title}</h3><button type="button" onclick="closeModal('mfV53Modal')" class="mf-icon-btn" aria-label="Close">✕</button></div>
      <div class="p-5 overflow-y-auto space-y-3 text-[13px]">${bodyHtml}</div>
      <div class="px-5 py-3.5 border-t border-line flex flex-wrap items-center justify-end gap-2">${footHtml || `<button type="button" class="mf-btn mf-btn-ghost" onclick="closeModal('mfV53Modal')">Close</button>`}</div></div>`;
    openModal("mfV53Modal");
    return el;
  }
  const inp = (id, label, val, ph, extra) => `<div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1" for="${id}">${label}</label><input id="${id}" value="${esc(val || "")}" placeholder="${esc(ph || "")}" ${extra || ""} class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white outline-none focus:border-brand-500"></div>`;

  window.mfEditPayDetails = function (username) {
    const self = me();
    if (!self) return;
    username = username || self.username;
    if (username !== self.username && !canAccounts()) { showToast("Only accounts or an admin can change someone else's payment details.", "amber"); return; }
    const u = getAllTeamUsersMap()[username];
    if (!u) return;
    const p = u.payDetails || {};
    modal(username === self.username ? "My payment details" : `Payment details · ${esc(u.displayName)}`, `
      <p class="text-slate-400">Accounts use this to pay ${username === self.username ? "you" : esc(u.displayName)}. Only accounts and the admin can see it.</p>
      ${inp("mfPdUpi", "UPI ID", p.upi, "name@okaxis", 'autocomplete="off" class="font-mono"')}
      <div class="text-[11.5px] font-bold uppercase tracking-wider text-slate-500 pt-1">Bank account</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${inp("mfPdAccName", "Account holder name", p.accName, "As in the bank")}
        ${inp("mfPdBank", "Bank & branch", p.bank, "e.g. Canara Bank, Chalappuram")}
        ${inp("mfPdAccNo", "Account number", p.accNo, "Digits only", 'inputmode="numeric" autocomplete="off"')}
        ${inp("mfPdAccNo2", "Re-enter account number", p.accNo, "To avoid typos", 'inputmode="numeric" autocomplete="off"')}
        ${inp("mfPdIfsc", "IFSC", p.ifsc, "e.g. CNRB0001144", 'autocomplete="off" style="text-transform:uppercase"')}
      </div>
      ${p.updatedAt ? `<p class="text-[11.5px] text-slate-500">Last updated ${esc(new Date(p.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))}${p.updatedBy ? " by " + esc(p.updatedBy) : ""}</p>` : ""}`,
      `<button type="button" class="mf-btn mf-btn-ghost" onclick="closeModal('mfV53Modal')">Cancel</button><button type="button" class="mf-btn mf-btn-primary" onclick="mfSavePayDetails(${jsArg(username)})">Save</button>`);
  };
  window.mfSavePayDetails = function (username) {
    const self = me();
    if (!self || (username !== self.username && !canAccounts())) return;
    const v = cleanPay({ upi: $("mfPdUpi").value, accName: $("mfPdAccName").value, bank: $("mfPdBank").value, accNo: $("mfPdAccNo").value, ifsc: $("mfPdIfsc").value });
    if (v.accNo !== String($("mfPdAccNo2").value || "").replace(/\s+/g, "")) { showToast("The two account numbers don't match.", "amber"); return; }
    const prob = payProblem(v);
    if (prob) { showToast(prob, "amber"); return; }
    const u = getAllTeamUsersMap()[username];
    const prev = state.customUsers[username] || { username, displayName: u.displayName };
    const empty = !Object.values(v).some(Boolean);
    state.customUsers[username] = { ...prev, payDetails: empty ? undefined : { ...v, updatedAt: Date.now(), updatedBy: self.displayName }, updatedAt: Date.now() };
    if (empty) delete state.customUsers[username].payDetails;
    persistDatabaseToStorage();
    closeModal("mfV53Modal");
    showToast(empty ? "Payment details removed" : "Payment details saved", "emerald");
    if ($("mfPayDirBody")) mfOpenTeamPayDetails();
    if (typeof renderFreelanceLedger === "function" && state.activeTab === "reports") renderFreelanceLedger();
  };

  window.mfOpenTeamPayDetails = function () {
    if (!canAccounts()) { mfEditPayDetails(); return; }
    const users = getActiveUsersList().slice().sort((a, b) => String(a.displayName).localeCompare(String(b.displayName)));
    const map = getAllTeamUsersMap();
    const rows = users.map(u => {
      const p = map[u.username]?.payDetails || {};
      const tags = [...new Set([map[u.username]?.freelance ? "Freelance" : "", u.studioRole && u.studioRole !== "none" ? ({ manager: "Studio manager", office: "Office admin", engineer: "Audio engineer", artist: "Voice artist", accounts: "Accounts" }[u.studioRole] || "") : "", u.reportScope === "ACCOUNTS" ? "Accounts" : ""])].filter(Boolean);
      const copy = payText(p);
      return `<div class="mf-row"><div class="mf-row-main">
          <div class="flex items-center gap-2 flex-wrap"><span class="mf-row-title">${esc(u.displayName)}</span>${tags.map(t => `<span class="mf-tag mf-tag-slate">${esc(t)}</span>`).join("")}</div>
          ${hasPay(p) ? `<div class="mf-row-sub font-mono">${p.upi ? "UPI " + esc(p.upi) : ""}${p.upi && p.accNo ? " · " : ""}${p.accNo ? "A/c " + esc(p.accNo) + " · " + esc(p.ifsc || "") : ""}</div>${p.accName || p.bank ? `<div class="mf-row-sub">${esc([p.accName, p.bank].filter(Boolean).join(" · "))}</div>` : ""}` : `<div class="mf-row-sub text-amber-300/90">No payment details yet</div>`}
        </div>
        <div class="mf-acts">${copy ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfCopyPay(${jsArg(u.username)})">Copy</button>` : ""}<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfEditPayDetails(${jsArg(u.username)})">Edit</button></div></div>`;
    }).join("");
    const missing = users.filter(u => !hasPay(map[u.username]?.payDetails)).length;
    modal("Team payment details", `<p class="text-slate-400">Bank and UPI details for paying staff and freelancers. ${missing ? `<span class="text-amber-300">${missing} ${missing === 1 ? "person hasn't" : "people haven't"} added theirs yet.</span> Each person can add their own from their account menu.` : "Everyone has added theirs."}</p>
      <div id="mfPayDirBody" class="mf-card overflow-hidden">${rows}</div>`, null, true);
  };

  // Account menu + Ctrl+K entries
  function addMenuItem() {
    const dd = $("userProfileDropdown");
    if (!dd || dd.querySelector(".mf-mypay")) return;
    const pwd = [...dd.querySelectorAll(".mf-menu-item")].find(b => /password/i.test(b.textContent));
    const b = document.createElement("button");
    b.type = "button"; b.className = "mf-menu-item mf-mypay";
    b.innerHTML = "<span>My payment details</span>";
    b.onclick = () => { closeUserProfileDropdown(); mfEditPayDetails(); };
    dd.insertBefore(b, pwd ? pwd.nextSibling : dd.firstChild);
    const t = document.createElement("button");
    t.type = "button"; t.className = "mf-menu-item mf-teampay hidden";
    t.innerHTML = "<span>Team payment details</span>";
    t.onclick = () => { closeUserProfileDropdown(); mfOpenTeamPayDetails(); };
    dd.insertBefore(t, b.nextSibling);
  }
  function refreshMenu() { const t = document.querySelector("#userProfileDropdown .mf-teampay"); if (t) t.classList.toggle("hidden", !canAccounts()); }
  window.MF_ACTION_PROVIDERS = window.MF_ACTION_PROVIDERS || [];
  window.MF_ACTION_PROVIDERS.push(() => [["My payment details (bank / UPI)", "", () => mfEditPayDetails()]].concat(canAccounts() ? [["Team payment details", "", () => mfOpenTeamPayDetails()]] : []));

  // -----------------------------------------------------------------------
  // C. FREELANCE PAYOUTS
  // -----------------------------------------------------------------------
  function freelancers() {
    const map = getAllTeamUsersMap();
    const names = [];
    const add = (n) => { n = String(n || "").trim(); if (n && !names.includes(n)) names.push(n); };
    getActiveUsersList().filter(u => map[u.username]?.freelance).forEach(u => add(u.displayName));
    (state.freelanceWork || []).forEach(f => add(f.tech));
    return names;
  }
  window.mfFreelancers = freelancers;
  function myFreelanceName() {
    const u = me();
    if (!u || canAccounts()) return null;
    const full = getAllTeamUsersMap()[u.username];
    return full && full.freelance ? u.displayName : null;
  }
  const userByName = (n) => getActiveUsersList().find(u => u.displayName === n);

  function fillSelects() {
    const names = freelancers(), mine = myFreelanceName();
    const tSel = $("flTechInput"), fSel = $("flFilterTech");
    if (tSel) {
      const cur = tSel.value;
      tSel.innerHTML = names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join("") + (mine ? "" : `<option value="__new">+ Someone new…</option>`);
      tSel.value = mine || (names.includes(cur) ? cur : (cur === "__new" ? "__new" : names[0] || "__new"));
      tSel.disabled = Boolean(mine);
      $("flTechNewInput")?.classList.toggle("hidden", tSel.value !== "__new");
    }
    if (fSel) {
      const cur = fSel.value;
      fSel.innerHTML = `<option value="ALL">All freelancers</option>` + names.map(n => `<option value="${esc(n)}">${esc(n)} only</option>`).join("");
      fSel.value = mine || (names.includes(cur) ? cur : "ALL");
      fSel.disabled = Boolean(mine);
    }
  }
  window.mfFlTechChanged = function () {
    const v = $("flTechInput")?.value;
    $("flTechNewInput")?.classList.toggle("hidden", v !== "__new");
    if (v === "__new") $("flTechNewInput")?.focus();
  };
  window.initFreelanceForm = (function (orig) {
    return function () { if (orig) orig.apply(this, arguments); fillSelects(); };
  })(window.initFreelanceForm);

  window.saveFreelanceWorkEntry = (function (orig) {
    return function () {
      const sel = $("flTechInput");
      const mine = myFreelanceName();
      if (mine && sel) sel.value = mine;
      if (sel && sel.value === "__new") {
        const name = String($("flTechNewInput")?.value || "").replace(/\s+/g, " ").trim();
        if (name.length < 2) { showToast("Type the new freelancer's name.", "amber"); $("flTechNewInput")?.focus(); return; }
        const existing = freelancers().find(n => n.toLowerCase() === name.toLowerCase());
        const finalName = existing || name.replace(/\b\w/g, c => c.toUpperCase());
        const o = document.createElement("option"); o.value = finalName; o.textContent = finalName; sel.appendChild(o);
        sel.value = finalName;
        if ($("flTechNewInput")) $("flTechNewInput").value = "";
      }
      return orig.apply(this, arguments);
    };
  })(window.saveFreelanceWorkEntry);
  window.saveFreelanceEntry = window.saveFreelanceWorkEntry;

  window.renderFreelanceLedger = (function (orig) {
    return function () {
      fillSelects();
      orig.apply(this, arguments);
      const grid = $("flKpiGrid");
      const list = state.freelanceWork || [];
      const mine = myFreelanceName();
      const manage = canAccounts();
      const names = mine ? [mine] : freelancers();
      const mo = $("flFilterMonth")?.value || "";
      let dueAll = 0;
      const cards = names.map(n => {
        const jobs = list.filter(f => f.tech === n);
        const unpaid = jobs.filter(f => f.status !== "PAID");
        const due = unpaid.reduce((s, f) => s + (Number(f.amount) || 0), 0);
        const paid = jobs.filter(f => f.status === "PAID" && (!mo || String(f.paidDate || f.dateIso || "").startsWith(mo))).reduce((s, f) => s + (Number(f.amount) || 0), 0);
        dueAll += due;
        const u = userByName(n);
        const role = (typeof TECH_ROLE_LABELS !== "undefined" && TECH_ROLE_LABELS[n]) || (u ? "Freelance technician" : "One-off freelancer");
        const pd = u ? payOf(u.username) : null;
        return `<div class="bg-inset border ${due > 0 ? "border-amber-500/40" : "border-line"} rounded-xl p-3.5 flex flex-col gap-2">
          <div class="flex items-start justify-between gap-2"><div class="min-w-0"><div class="font-bold text-white truncate">${esc(n)}</div><div class="text-[11.5px] text-slate-400">${esc(role)}${manage ? (hasPay(pd) ? ` · <span class="text-emerald-300">${pd.upi ? "UPI saved" : "Bank saved"}</span>` : ` · <span class="text-amber-300/90">no payment details</span>`) : ""}</div></div>
            <button type="button" class="mf-act" title="Statement PDF" onclick="mfFreelanceStatementPdf(${jsArg(n)})"><svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/></svg></button></div>
          <div class="flex items-end justify-between gap-2"><div><div class="text-[11px] font-bold uppercase text-slate-500">Due now</div><div class="text-xl font-extrabold font-mono ${due > 0 ? "text-amber-200" : "text-emerald-300"}">${money(due)}</div><div class="text-[11.5px] text-slate-400">${unpaid.length} unpaid job${unpaid.length === 1 ? "" : "s"} · paid ${money(paid)}${mo ? " in " + esc(monthLabel(mo)) : " in total"}</div></div>
            ${manage && due > 0 ? `<button type="button" onclick="openFreelanceSettlePrompt(${jsArg(n)})" class="mf-btn mf-btn-primary mf-btn-sm shrink-0">Settle</button>` : ""}</div></div>`;
      });
      if (grid) grid.innerHTML = cards.join("") || `<div class="sm:col-span-2 xl:col-span-4 bg-inset border border-dashed border-line rounded-xl p-5 text-center text-slate-400">No freelancers yet. Tick "Freelance technician" on a user in Admin, or log a job for someone new.</div>`;
      const badge = $("freelanceUnpaidBadge"); if (badge) badge.textContent = `₹${formatINR(dueAll)} Due`;
      const sub = $("flSubLine");
      if (sub) sub.innerHTML = mine ? `Signed in as <b class="text-white">${esc(mine)}</b>. These are your jobs, dues and payouts. <button type="button" class="underline text-cyan-300" onclick="mfEditPayDetails()">Your payment details</button>` : "Log each job, then settle what's due to the freelancer's UPI or bank account.";
      document.querySelectorAll(".mf-pay-dir-btn").forEach(b => { b.textContent = manage ? "🏦 Payment details" : "🏦 My payment details"; });
    };
  })(window.renderFreelanceLedger);

  window.openFreelanceSettlePrompt = function (name) {
    if (!canAccounts()) { showToast("Only admin or accounts can settle freelance payouts.", "amber"); return; }
    const unpaid = (state.freelanceWork || []).filter(f => f.tech === name && f.status !== "PAID");
    if (!unpaid.length) { showToast(`Nothing due for ${name}.`, "amber"); return; }
    const total = unpaid.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const u = userByName(name), pd = u ? payOf(u.username) : null;
    modal(`Settle · ${esc(name)}`, `
      <div class="mf-card overflow-hidden">${unpaid.map(f => `<div class="mf-row"><div class="mf-row-main"><div class="mf-row-title">${esc(f.workType || "Job")}${f.customerRef ? ` <span class="text-slate-400 font-normal">(${esc(f.customerRef)})</span>` : ""}</div><div class="mf-row-sub">${esc(fmtDate(f.dateIso))} · ${esc(f.details || "")}</div></div><div class="font-mono font-semibold text-white shrink-0">${money(f.amount)}</div></div>`).join("")}
        <div class="mf-row"><div class="mf-row-main font-bold text-white">Total</div><div class="font-mono font-extrabold text-amber-200 text-lg">${money(total)}</div></div></div>
      <div class="rounded-xl border ${hasPay(pd) ? "border-emerald-500/40 bg-emerald-950/20" : "border-amber-500/40 bg-amber-950/20"} p-3">
        <div class="text-[11.5px] font-bold uppercase tracking-wider ${hasPay(pd) ? "text-emerald-300" : "text-amber-300"} mb-1">Pay to</div>
        ${hasPay(pd) ? `<div class="font-mono text-white whitespace-pre-line">${esc(payText(pd))}</div><button type="button" class="mf-btn mf-btn-ghost mf-btn-sm mt-2" onclick="mfCopyPay(${jsArg(u.username)})">Copy details</button>`
        : `<div class="text-slate-300">No payment details saved for ${esc(name)}.${u ? ` <button type="button" class="underline text-cyan-300" onclick="mfEditPayDetails(${jsArg(u.username)})">Add them</button>` : ""}</div>`}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Paid by</label><select id="mfFlMode" class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white">${["UPI", "Bank transfer", "Cash"].map(m => `<option ${m === (pd && pd.upi ? "UPI" : pd && pd.accNo ? "Bank transfer" : "Cash") ? "selected" : ""}>${m}</option>`).join("")}</select></div>
        ${inp("mfFlRef", "Reference / UTR", "", "Optional")}
        <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Date</label><input id="mfFlDate" type="date" value="${todayIso()}" class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white font-mono [color-scheme:dark]"></div>
      </div>`,
      `<button type="button" class="mf-btn mf-btn-ghost" onclick="closeModal('mfV53Modal')">Cancel</button><button type="button" class="mf-btn mf-btn-primary" onclick="mfFlConfirmSettle(${jsArg(name)})">Mark ${money(total)} paid</button>`, true);
  };
  window.settleFreelanceTechAll = window.openFreelanceSettlePrompt;
  window.mfFlConfirmSettle = function (name) {
    if (!canAccounts()) return;
    const unpaid = (state.freelanceWork || []).filter(f => f.tech === name && f.status !== "PAID");
    if (!unpaid.length) { closeModal("mfV53Modal"); return; }
    const mode = $("mfFlMode").value, ref = $("mfFlRef").value.trim(), paidDate = $("mfFlDate").value || todayIso();
    const batchId = `MF-PAY-${paidDate.slice(0, 4)}-${String(Date.now()).slice(-5)}`;
    const total = unpaid.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    unpaid.forEach(f => {
      Object.assign(f, { status: "PAID", payoutBatchId: batchId, paymentMode: mode, utrRef: ref, paidDate, paidBy: me()?.displayName || "", updatedAt: Date.now() });
      if (state.sheetSyncUrl) fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertFreelanceWork", entry: f }) }).catch(() => {});
    });
    persistDatabaseToStorage();
    closeModal("mfV53Modal");
    renderFreelanceLedger();
    copyTextToClipboard(`*Media Faktory: freelance payout*\n*To:* ${name}\n*Amount:* ₹${formatINR(total)}/-\n*Jobs:* ${unpaid.length}\n*Paid by:* ${mode}${ref ? " (" + ref + ")" : ""}\n*Date:* ${fmtDate(paidDate)}\n*Batch:* ${batchId}`, `Paid ${money(total)} to ${name}. Receipt copied for WhatsApp.`);
  };

  function freelanceSpec(onlyName) {
    const mine = myFreelanceName();
    const tF = mine || onlyName || $("flFilterTech")?.value || "ALL", sF = $("flFilterStatus")?.value || "ALL", moF = $("flFilterMonth")?.value || "";
    const list = (state.freelanceWork || []).filter(f => (tF === "ALL" || f.tech === tF) && (sF !== "UNPAID" || f.status !== "PAID") && (sF !== "PAID" || f.status === "PAID") && (!moF || String(f.dateIso || "").startsWith(moF)))
      .slice().sort((a, b) => String(a.dateIso).localeCompare(String(b.dateIso)));
    const tot = list.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const paid = list.filter(f => f.status === "PAID").reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const single = tF !== "ALL";
    const u = single ? userByName(tF) : null, pd = u ? payOf(u.username) : null;
    const cols = [{ h: "Date", w: 1.05 }].concat(single ? [] : [{ h: "Freelancer", w: 1.1 }]).concat([{ h: "Work", w: 3.4 }, { h: "Amount", w: 1.15, align: "right" }, { h: "Status", w: 1.5 }]);
    const rows = list.map(f => [fmtDate(f.dateIso)].concat(single ? [] : [{ t: f.tech || "", bold: true }]).concat([
      { t: `${f.workType || ""}${f.customerRef ? " (" + f.customerRef + ")" : ""}`, bold: true, sub: f.details || "" },
      { t: money(f.amount), bold: true },
      f.status === "PAID" ? { t: "Paid " + fmtDate(f.paidDate), tone: "green", sub: [f.paymentMode, f.utrRef].filter(Boolean).join(" · ") } : { t: "Due", tone: "amber" }]));
    const foot = [""].concat(single ? [] : [""]).concat(["Total", money(tot), ""]);
    return {
      title: "FREELANCE STATEMENT", number: single ? tF : "All freelancers", subtitle: periodOf(moF) + (sF !== "ALL" ? (sF === "PAID" ? " · paid only" : " · due only") : ""),
      cards: single ? [["Freelancer", [tF, (typeof TECH_ROLE_LABELS !== "undefined" && TECH_ROLE_LABELS[tF]) || "Freelance technician"]], ["Pay to", hasPay(pd) ? payText(pd).split("\n") : ["No payment details saved"]]] : null,
      kpis: [{ label: "Jobs", value: String(list.length), tone: "ink" }, { label: "Total", value: money(tot), tone: "ink" }, { label: "Paid", value: money(paid), tone: "green" }, { label: "Due", value: money(tot - paid), tone: tot - paid ? "amber" : "green" }],
      blocks: [{ heading: "Jobs", table: { cols, rows, foot } }, { signatures: ["Freelancer", "Accounts"] }],
      fileName: `Freelance_${safeName(single ? tF : "All")}_${safeName(periodOf(moF))}_MF-${yearOf(moF)}.pdf`
    };
  }
  window.exportFreelancePDF = function () { runPdf(() => freelanceSpec()); };
  window.mfFreelanceStatementPdf = function (name) { runPdf(() => freelanceSpec(name)); };

  // Build card technician list follows the team
  function techList(cur) {
    const names = ["Rinoj", "Adith", "Rijil"];
    getActiveUsersList().filter(u => u.reportScope === "SERVICE" || getAllTeamUsersMap()[u.username]?.freelance).forEach(u => { if (!names.includes(u.displayName)) names.push(u.displayName); });
    freelancers().forEach(n => { if (!names.includes(n)) names.push(n); });
    if (cur && !names.includes(cur)) names.push(cur);
    return names;
  }

  // -----------------------------------------------------------------------
  // D. BUILD & QC — PARTS & BILLING ON THE CARD
  // -----------------------------------------------------------------------
  const STATUS = [["In Stock", "In stock"], ["Arrived at Counter", "Arrived"], ["Ordered from Distributor", "Ordered"], ["Not Ordered / Out of Stock", "Not ordered"]];
  const STATUS_TONE = { "In Stock": "text-emerald-300 border-emerald-500/40", "Arrived at Counter": "text-cyan-300 border-cyan-500/40", "Ordered from Distributor": "text-amber-300 border-amber-500/40", "Not Ordered / Out of Stock": "text-rose-300 border-rose-500/50" };
  const CATS = () => (typeof CATEGORIES !== "undefined" ? CATEGORIES : ["Processor", "Motherboard", "RAM", "Storage (SSD)", "Graphics Card", "CPU Cooler", "Power Supply", "Cabinet", "Other"]);
  const unitOf = (b, p) => mfBuildPartPrice(b, p) || 0;
  const qtyOf = (p) => Math.max(1, parseInt(p.qty) || 1);
  const partsTotal = (b) => (b.parts || []).reduce((s, p) => s + unitOf(b, p) * qtyOf(p), 0);

  function ensureMasterList() {
    let dl = $("mfBqMaster");
    if (!dl) { dl = document.createElement("datalist"); dl.id = "mfBqMaster"; document.body.appendChild(dl); }
    const n = (state.masterItems || []).length;
    if (dl.dataset.n === String(n)) return;
    dl.dataset.n = String(n);
    dl.innerHTML = (state.masterItems || []).slice(0, 3000).map(m => `<option value="${esc(String(m.name).toUpperCase())}">${esc(m.category || "")} · ${money(mfPriceFromSheet(m.name) || 0)}</option>`).join("");
  }

  function billHtml(b) {
    const parts = b.parts || [];
    const ready = parts.filter(p => p.status === "In Stock" || p.status === "Arrived at Counter").length;
    const pt = partsTotal(b), fin = Math.round(Number(b.totalFinal) || pt), quoted = Number(b.quotedTotal) || 0;
    const diff = fin - pt;
    const id = jsArg(b.id);
    const rows = parts.map(p => {
      const pid = jsArg(p.id), u = unitOf(b, p), q = qtyOf(p);
      return `<div class="mf-bq-row">
        <input list="mfBqMaster" value="${esc(p.name || "")}" placeholder="Type a part name…" onchange="mfBq(${id},${pid},'name',this.value)" data-bq-name="${esc(p.id)}" class="mf-bq-in mf-bq-name uppercase" aria-label="Part">
        <select onchange="mfBq(${id},${pid},'category',this.value)" class="mf-bq-in mf-bq-cat" aria-label="Category">${CATS().map(c => `<option ${c === p.category ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
        <input type="number" min="1" value="${q}" onchange="mfBq(${id},${pid},'qty',this.value)" class="mf-bq-in mf-bq-qty text-center font-mono" aria-label="Quantity">
        <input type="number" min="0" step="1" value="${u}" onchange="mfBq(${id},${pid},'unitPrice',this.value)" class="mf-bq-in mf-bq-price text-right font-mono" aria-label="Unit price">
        <div class="mf-bq-amt font-mono">${money(u * q)}</div>
        <select onchange="updateBuildOrderPartStatus(${id},${pid},this.value)" class="mf-bq-in mf-bq-status font-semibold ${STATUS_TONE[p.status] || ""}" aria-label="Status">${STATUS.map(([v, l]) => `<option value="${esc(v)}" ${v === p.status ? "selected" : ""}>${l}</option>`).join("")}</select>
        <button type="button" class="mf-act mf-bq-del hover:!text-red-400" title="Remove part" onclick="mfBqRemove(${id},${pid})">✕</button>
      </div>`;
    }).join("");
    const last = (b.changeLog || []).slice(-1)[0];
    return `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span class="text-[12.5px] font-bold uppercase tracking-wider text-slate-300">1. Parts &amp; billing</span>
        <span class="text-[12.5px] font-mono font-bold text-emerald-300">${ready} / ${parts.length} ready</span>
      </div>
      <div class="mf-bq-head"><span>Part</span><span>Category</span><span class="text-center">Qty</span><span class="text-right">Unit ₹</span><span class="text-right">Amount</span><span>Status</span><span></span></div>
      <div class="mf-bq-rows">${rows || `<div class="py-4 text-center text-slate-400 text-[12.5px]">No parts yet.</div>`}</div>
      <div class="flex flex-wrap items-center gap-2 pt-2.5">
        <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfBqAdd(${id})">+ Add part</button>
        <span class="text-[11.5px] text-slate-500">Type to pick from the Price Sheet; its price fills in. Every change is saved and logged.</span>
      </div>
      <div class="mf-bq-total">
        <div class="space-y-1 text-[12.5px] min-w-0">
          ${quoted ? `<div class="flex justify-between gap-6"><span class="text-slate-400">Originally quoted</span><span class="font-mono text-slate-300">${money(quoted)}</span></div>` : ""}
          <div class="flex justify-between gap-6"><span class="text-slate-400">Parts total</span><span class="font-mono font-semibold text-white">${money(pt)}</span></div>
          ${diff ? `<div class="flex justify-between gap-6"><span class="${diff < 0 ? "text-emerald-300" : "text-amber-300"}">${diff < 0 ? "Discount agreed" : "Extra agreed"}</span><span class="font-mono ${diff < 0 ? "text-emerald-300" : "text-amber-300"}">${diff < 0 ? "-" : "+"}${money(Math.abs(diff))}</span></div>` : ""}
          ${last ? `<div class="text-[11.5px] text-slate-500 truncate" title="${esc(last.text)}">Last change: ${esc(last.by)}, ${esc(new Date(last.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))}</div>` : ""}
        </div>
        <div class="flex flex-col gap-2 sm:items-end">
          <label class="text-[11.5px] font-bold uppercase tracking-wider text-slate-400">Final bill amount (incl. GST)</label>
          <div class="flex items-center gap-2">
            <input type="number" min="0" step="1" value="${fin}" onchange="mfBqFinal(${id},this.value)" class="mf-bq-final" aria-label="Final bill amount">
            ${diff ? `<button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" title="Bill at parts total" onclick="mfBqFinal(${id},${pt})">= Parts</button>` : ""}
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="mfBqCopyBill(${id})">Copy for billing</button>
            <button type="button" class="mf-btn mf-btn-primary mf-btn-sm" onclick="mfBqBillPdf(${id})">Bill PDF</button>
            <button type="button" class="mf-btn mf-btn-ghost mf-btn-sm" onclick="openBuildOrderEditModal(${id})" title="History, customer details and saving a quote revision">More…</button>
          </div>
        </div>
      </div>`;
  }

  window.renderBuildOrders = (function (orig) {
    return function () {
      const r = orig.apply(this, arguments);
      ensureMasterList();
      (state.buildOrders || []).forEach(b => {
        const btn = document.querySelector(`#workspace_builds button[onclick="openBuildOrderEditModal('${b.id}')"]`);
        const card = btn && btn.closest(".rounded-2xl");
        if (!card) return;
        const grid = card.querySelector(".grid.lg\\:grid-cols-12");
        const box = grid && grid.querySelector(".lg\\:col-span-7");
        if (box && !box.dataset.bq) {
          box.dataset.bq = "1";
          box.classList.remove("lg:col-span-7"); box.classList.add("lg:col-span-12", "mf-bq");
          const qc = grid.querySelector(".lg\\:col-span-5");
          if (qc) { qc.classList.remove("lg:col-span-5"); qc.classList.add("lg:col-span-12"); const list = qc.querySelector(".space-y-2"); if (list) list.className = "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2"; }
        }
        if (box) box.innerHTML = billHtml(b);
        const techSel = card.querySelector(`select[onchange^="updateBuildOrderField('${b.id}', 'assignedTech'"]`);
        if (techSel && !techSel.dataset.v53) {
          techSel.dataset.v53 = "1";
          techSel.innerHTML = techList(b.assignedTech).map(n => `<option value="${esc(n)}" ${n === b.assignedTech ? "selected" : ""}>Tech: ${esc(n)}${typeof TECH_ROLE_LABELS !== "undefined" && TECH_ROLE_LABELS[n] ? " (" + esc(TECH_ROLE_LABELS[n]) + ")" : ""}</option>`).join("");
        }
        btn.innerHTML = "History &amp; details";
      });
      return r;
    };
  })(window.renderBuildOrders);

  function logChange(b, text) {
    const by = me()?.displayName || "Staff";
    const log = b.changeLog || (b.changeLog = []);
    const last = log[log.length - 1];
    if (last && last.inline && last.by === by && Date.now() - last.at < 10 * 60 * 1000) { last.text += " · " + text; last.at = Date.now(); }
    else log.push({ at: Date.now(), by, text, inline: true });
    if (log.length > 60) log.splice(0, log.length - 60);
  }
  function freezePrices(b) { (b.parts || []).forEach(p => { p.unitPrice = unitOf(b, p); }); }
  function commit(b, beforeTotal) {
    const after = partsTotal(b);
    if (!b.quotedTotal) b.quotedTotal = Number(b.totalFinal) || beforeTotal;
    // The bill moves with the parts; an agreed discount or extra stays the same amount.
    const agreedDiff = Number(b.totalFinal) ? Math.round(Number(b.totalFinal)) - Math.round(beforeTotal) : 0;
    b.totalFinal = Math.max(0, after + agreedDiff);
    b.partsTotal = after;
    const allReady = (b.parts || []).filter(p => p.name).every(p => p.status === "In Stock" || p.status === "Arrived at Counter");
    if (!allReady && b.stage === "Assembly & Stress-Test QC") b.stage = "Awaiting Parts";
    b.updatedAt = Date.now();
    persistDatabaseToStorage();
    renderBuildOrders();
    if (typeof syncBuildOrderToGoogleSheet === "function") syncBuildOrderToGoogleSheet(b);
  }
  const findB = (id) => (state.buildOrders || []).find(x => x.id === id);

  window.mfBq = function (bid, pid, field, value) {
    const b = findB(bid); if (!b) return;
    const p = (b.parts || []).find(x => x.id === pid); if (!p) return;
    const before = partsTotal(b);
    freezePrices(b);
    if (field === "name") {
      const v = String(value || "").replace(/\s+/g, " ").trim().toUpperCase();
      if (!v || v === p.name) { renderBuildOrders(); return; }
      const m = (state.masterItems || []).find(x => String(x.name).toUpperCase() === v);
      if (m && m.category && !p.name) p.category = m.category;
      logChange(b, p.name ? `${p.category}: ${p.name} → ${v}` : `Added ${p.category}: ${v}`);
      if (m && m.category) p.category = m.category;
      p.name = v;
      const sheet = mfPriceFromSheet(v);
      if (sheet !== null && sheet !== undefined) { p.unitPrice = sheet; showToast(`Price from the Price Sheet: ${money(sheet)}`, "emerald"); }
    } else if (field === "qty") {
      const n = Math.max(1, parseInt(value) || 1); if (n === qtyOf(p)) return;
      logChange(b, `${p.name || p.category}: qty ${qtyOf(p)} → ${n}`); p.qty = n;
    } else if (field === "unitPrice") {
      const n = Math.max(0, Math.round(Number(value) || 0)); if (n === p.unitPrice) return;
      logChange(b, `${p.name || p.category}: ${money(p.unitPrice)} → ${money(n)}`); p.unitPrice = n;
    } else if (field === "category") {
      if (value === p.category) return;
      p.category = value;
    }
    commit(b, before);
  };
  window.mfBqAdd = function (bid) {
    const b = findB(bid); if (!b) return;
    freezePrices(b);
    const pid = uid();
    (b.parts = b.parts || []).push({ id: pid, category: "Other", name: "", qty: 1, unitPrice: 0, status: "Not Ordered / Out of Stock" });
    b.updatedAt = Date.now();
    persistDatabaseToStorage();
    renderBuildOrders();
    setTimeout(() => { const el = document.querySelector(`[data-bq-name="${pid}"]`); if (el) el.focus(); }, 30);
  };
  window.mfBqRemove = function (bid, pid) {
    const b = findB(bid); if (!b) return;
    const p = (b.parts || []).find(x => x.id === pid); if (!p) return;
    const before = partsTotal(b);
    freezePrices(b);
    b.parts = b.parts.filter(x => x.id !== pid);
    if (p.name) logChange(b, `Removed ${p.category}: ${p.name}`);
    commit(b, before);
    if (p.name) showToast(`Removed ${p.name}`, "amber");
  };
  window.mfBqFinal = function (bid, value) {
    const b = findB(bid); if (!b) return;
    const n = Math.max(0, Math.round(Number(value) || 0));
    if (!n) { showToast("Enter the final bill amount.", "amber"); renderBuildOrders(); return; }
    const old = Math.round(Number(b.totalFinal) || partsTotal(b));
    if (n === old) return;
    freezePrices(b);
    if (!b.quotedTotal) b.quotedTotal = old;
    logChange(b, `Final bill ${money(old)} → ${money(n)}`);
    b.totalFinal = n;
    b.partsTotal = partsTotal(b);
    b.updatedAt = Date.now();
    persistDatabaseToStorage();
    renderBuildOrders();
    if (typeof syncBuildOrderToGoogleSheet === "function") syncBuildOrderToGoogleSheet(b);
    showToast(`Final bill set to ${money(n)}`, "emerald");
  };
  window.mfBqCopyBill = function (bid) {
    const b = findB(bid); if (!b) return;
    const parts = (b.parts || []).filter(p => p.name);
    const pt = partsTotal(b), fin = Math.round(Number(b.totalFinal) || pt);
    const lines = parts.map((p, i) => `${i + 1}. ${p.name} | ${p.category} | ${qtyOf(p)} x ₹${formatINR(unitOf(b, p))} = ₹${formatINR(unitOf(b, p) * qtyOf(p))}`);
    const txt = [`${b.refCode} · ${b.customerName}${b.customerPhone ? " · " + b.customerPhone : ""}`, ...lines, `Parts total: ₹${formatINR(pt)}`, fin !== pt ? `${fin < pt ? "Discount" : "Extra"}: ₹${formatINR(Math.abs(fin - pt))}` : "", `FINAL (incl. GST): ₹${formatINR(fin)}`].filter(Boolean).join("\n");
    copyTextToClipboard(txt, "Bill lines copied. Paste them into your billing software.");
  };
  window.mfBqBillPdf = function (bid) {
    const b = findB(bid); if (!b) return;
    const q = mfQuoteForBuild(b);
    const parts = (b.parts || []).filter(p => p.name);
    if (!parts.length) { showToast("Add at least one part first.", "amber"); return; }
    const pt = partsTotal(b), fin = Math.round(Number(b.totalFinal) || pt);
    const warrantyOf = (p) => ((q?.components || []).find(c => String(c.name).toUpperCase() === p.name) || (state.masterItems || []).find(m => String(m.name).toUpperCase() === p.name) || {}).warranty || "";
    const rows = parts.map(p => ({ cat: p.category, name: p.name, warranty: warrantyOf(p), qty: qtyOf(p), unit: unitOf(b, p), amount: unitOf(b, p) * qtyOf(p) }));
    if (fin !== pt) rows.push({ cat: "Agreed", name: fin < pt ? "SPECIAL PRICE DISCOUNT" : "ADDITIONAL CHARGES", warranty: "", qty: 1, unit: "", amount: fin - pt });
    const name = mfPdfFileName(b.refCode, b.customerName, "MF").replace(/\.pdf$/, " Bill.pdf");
    showToast("Preparing PDF…", "emerald");
    (async () => {
      try {
        const doc = await mfBuildPdf({
          docTitle: "BILL SUMMARY", number: b.refCode, dateIso: todayIso(),
          billTo: { name: b.customerName || "Customer", phone: b.customerPhone || "" },
          preparedBy: me()?.displayName || "Media Faktory", branch: b.branch || "Calicut",
          infoLabel: "CUSTOM PC BUILD", heading: b.title || "Custom PC Build", tag: b.assignedTech ? "Built by " + b.assignedTech : "",
          columns: "prices", rows, grand: fin, highlights: [],
          terms: ["Final build as delivered, with the prices agreed with the customer. All prices include 18% GST.", "This summary is not a tax invoice; the GST invoice is issued separately.", "Warranty is provided by the respective manufacturer; claims need the original invoice."],
          fileName: name
        });
        await mfSavePdf(doc, name);
      } catch (e) { console.error(e); showToast("Couldn't create the PDF. Try again.", "amber"); }
    })();
  };

  // -----------------------------------------------------------------------
  // E. STORE SHEET DELETES — queued and re-sent until the sheet confirms
  // -----------------------------------------------------------------------
  const DQ_KEY = "mf_sheet_delete_queue_v1";
  const dqLoad = () => { try { return JSON.parse(localStorage.getItem(DQ_KEY) || "[]"); } catch { return []; } };
  const dqSave = (q) => { try { localStorage.setItem(DQ_KEY, JSON.stringify(q.slice(-500))); } catch {} };
  let dqBusy = false;
  async function dqSendOne(item) {
    const res = await fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret: state.sheetSyncSecret, action: "deleteRecord", sheetKey: item.k, id: String(item.id), ids: [String(item.id)] }) });
    const j = JSON.parse(await res.text());
    if (j && j.ok) return "done";
    // The sheet has no such tab / ID column: nothing to delete there, don't retry forever.
    if (j && !j.busy && /not found/i.test(String(j.error || ""))) return "drop";
    return "retry";
  }
  async function dqFlush() {
    if (dqBusy || !state.sheetSyncUrl) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    let q = dqLoad();
    if (!q.length) return;
    dqBusy = true;
    try {
      for (const item of q.slice()) {
        let r = "retry";
        try { r = await dqSendOne(item); } catch { r = "retry"; }
        q = dqLoad();
        const i = q.findIndex(x => x.k === item.k && String(x.id) === String(item.id));
        if (i < 0) continue;
        if (r === "retry") { q[i].tries = (q[i].tries || 0) + 1; if (q[i].tries > 40) q.splice(i, 1); }
        else q.splice(i, 1);
        dqSave(q);
        if (r === "retry") break; // offline or busy: try the rest later
      }
    } finally { dqBusy = false; }
  }
  window.deleteRecordFromGoogleSheet = async function (sheetKey, recordId) {
    if (!sheetKey || !recordId) return false;
    const q = dqLoad();
    if (!q.some(x => x.k === sheetKey && String(x.id) === String(recordId))) q.push({ k: sheetKey, id: String(recordId), at: Date.now(), tries: 0 });
    dqSave(q);
    await dqFlush();
    return !dqLoad().some(x => x.k === sheetKey && String(x.id) === String(recordId));
  };
  window.mfSheetDeleteQueue = () => dqLoad();
  window.mfFlushSheetDeletes = dqFlush;
  window.addEventListener("online", () => setTimeout(dqFlush, 1500));
  setInterval(() => { if (dqLoad().length) dqFlush(); }, 3 * 60 * 1000);
  setTimeout(dqFlush, 8000);

  // -----------------------------------------------------------------------
  // F. PRICE SHEET & PRE-BUILTS → GOOGLE SHEET stay in step with the cloud
  // The sheet tab is rewritten from one PC's whole list. A PC that sent before it had
  // received another PC's merge or edit could put old rows back. Now, whenever this PC's
  // list is fully in step with the cloud and differs from what it last sent, it sends again.
  // -----------------------------------------------------------------------
  const MS_KEY = "mf_master_sheet_hash_v1";
  function listHash() {
    const pick = (m) => [m.id, m.name, m.category, m.gettingPrice, m.isNetPrice ? 1 : 0, m.isExternal ? 1 : 0, m.stockQty, m.warranty, m.previousPrice, m.lastDelta, m.lastUpdated];
    const pb = (x) => [x.id, x.buildNumber, x.buildName || x.title, x.refCode, x.coreQuotePrice, (x.coreComponents || []).map(c => c.name).join("|")];
    const str = JSON.stringify([(state.masterItems || []).map(pick), (state.prebuiltSets || []).map(pb)]);
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36) + ":" + str.length;
  }
  if (typeof window.syncMasterAndPrebuiltsToGoogleSheet === "function") {
    const origMs = window.syncMasterAndPrebuiltsToGoogleSheet;
    window.syncMasterAndPrebuiltsToGoogleSheet = async function () {
      const h = listHash();
      const ok = await origMs.apply(this, arguments);
      if (ok) { try { localStorage.setItem(MS_KEY, h); } catch {} }
      return ok;
    };
  }
  let msBusy = false;
  async function masterSheetCheck() {
    if (msBusy || !state.sheetSyncUrl || !state.cloudSyncUrl) return;
    if (state.pendingCloudPush || state.isSyncing) return; // wait until this PC matches the cloud
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (!me() || typeof hasPermission !== "function" || !(hasPermission("canEditMasterPrices") || hasPermission("canDedupeMergeMaster") || isAdminUser())) return;
    let last = ""; try { last = localStorage.getItem(MS_KEY) || ""; } catch {}
    if (last === listHash()) return;
    msBusy = true;
    try { await window.syncMasterAndPrebuiltsToGoogleSheet(true); } finally { msBusy = false; }
  }
  window.mfMasterSheetCheck = masterSheetCheck;
  setInterval(masterSheetCheck, 25000);

  // -----------------------------------------------------------------------
  // G. PENDING ENQUIRIES → GOOGLE SHEET IN BATCHES
  // Before: one request per enquiry, one after another, with the list redrawn each time
  // (about 2–4 s each, so 170 pending took 6–10 minutes). Now 50 go in one request.
  // -----------------------------------------------------------------------
  const enqPayload = (e) => ({ id: e.id, dateDisplay: formatSheetDate(e.dateIso), customer: e.customer || "", phone: e.phone || "",
    requirement: e.requirement || "", budget: e.budget || "", status: e.status || "Open", nextFollowUpDisplay: formatSheetDate(e.nextFollowUp),
    notes: e.notes || "", owner: e.owner || "", city: e.city || "", leadSource: e.leadSource || "", leadTemp: e.leadTemp || "Not assessed",
    lostReason: e.status === "Lost" ? [e.lostReason, e.lostTo ? "bought from " + e.lostTo : ""].filter(Boolean).join(" · ") : "" });
  const SHEET_ERR_KEY = "mf_sheet_last_error_v1";
  function noteSheetError(msg) { try { localStorage.setItem(SHEET_ERR_KEY, JSON.stringify({ at: Date.now(), msg: String(msg).slice(0, 300) })); } catch {} }
  window.mfSheetLastError = () => { try { return JSON.parse(localStorage.getItem(SHEET_ERR_KEY) || "null"); } catch { return null; } };
  // Every sheet request gives up after 90 s, so one slow answer can't block the sends after it.
  async function sheetPost(body) {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 90000) : null;
    try {
      const res = await fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, ...body }), signal: ctl ? ctl.signal : undefined });
      const txt = await res.text();
      try { return JSON.parse(txt); }
      catch { const t = txt.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); throw new Error("The sheet answered with a page instead of data: " + t.slice(0, 140)); }
    } finally { if (timer) clearTimeout(timer); }
  }
  // Sending: ONE ENQUIRY PER REQUEST, one after another — the method the sheet has always
  // accepted ("upsertEnquiry", in both the old and the new store script). One click works
  // through the whole backlog in the background, with a progress count on the button. If the
  // sheet stops answering, it pauses and carries on by itself a few minutes later.
  let enqBusy = false, stopFlag = false;
  window.mfSheetQueueWaiting = () => 0;
  function setBtn(text) {
    const btn = $("retrySheetSyncBtn"), span = $("pendingSheetCount");
    if (!btn) return;
    if (text) { btn.dataset.busy = "1"; btn.disabled = true; btn.title = text; if (span) span.textContent = text; }
    else { delete btn.dataset.busy; btn.disabled = false; btn.title = ""; if (typeof updateSheetSyncBadges === "function") updateSheetSyncBadges(); }
  }
  async function sendOne(e) {
    const r = await sheetPost({ action: "upsertEnquiry", enquiry: enqPayload(e) });
    if (r && r.ok) return true;
    noteSheetError((r && r.error) || "The sheet refused the enquiry.");
    return false;
  }
  async function pushPendingEnquiries(manual) {
    if (!state.sheetSyncUrl) { if (manual && typeof openBackupModal === "function") openBackupModal(); return; }
    if (enqBusy) { if (manual) showToast("Already sending to the sheet. The count on the button shows the progress.", "emerald"); return; }
    const pending = (state.enquiries || []).filter(e => e && e.id && !e.sheetSynced)
      .sort((x, y) => Number(y.updatedAt || 0) - Number(x.updatedAt || 0)); // newest first
    if (!pending.length) {
      if (manual) { await syncMasterAndPrebuiltsToGoogleSheet(true); showToast("Nothing pending. The sheet is up to date.", "emerald"); }
      return;
    }
    enqBusy = true; stopFlag = false;
    let done = 0, fails = 0;
    const started = Date.now();
    if (manual) showToast(`Sending ${pending.length} enquiries to the sheet, one by one. You can keep working.`, "emerald");
    try {
      for (const e of pending) {
        if (stopFlag) break;
        if (e.sheetSynced) continue; // sent by a save in the meantime
        setBtn(`${done} / ${pending.length}`);
        let ok = false;
        try { ok = await sendOne(e); }
        catch (err) { noteSheetError(err.name === "AbortError" ? "The sheet took more than 90 seconds to answer." : (err.message || err)); }
        if (ok) {
          e.sheetSynced = true; done++; fails = 0;
          if (done % 10 === 0) saveLocalOnly();
        } else {
          fails++;
          if (fails >= 3) break; // the sheet isn't answering: stop for now, try again later
          await new Promise(r => setTimeout(r, 3000));
        }
      }
    } finally {
      enqBusy = false;
      setBtn(null);
      if (done) persistDatabaseToStorage(); // share the "in sheet" marks with the other PCs
      if (state.activeTab === "enquiries" && typeof renderEnquiriesList === "function") renderEnquiriesList();
      if (typeof updateSheetSyncBadges === "function") updateSheetSyncBadges();
    }
    const left = (state.enquiries || []).filter(e => e && e.id && !e.sheetSynced).length;
    if (manual || (left && !done)) {
      const secs = Math.max(1, Math.round((Date.now() - started) / 1000));
      const err = window.mfSheetLastError();
      if (!done && left) showToast(`Couldn't send to the sheet${err && Date.now() - err.at < 300000 ? ": " + err.msg : ". Check the internet connection."} It will try again in a few minutes.`, "amber");
      else if (manual) showToast(left ? `Sent ${done} in ${secs}s. ${left} still waiting; it will carry on by itself.` : `All ${done} enquiries are in the sheet (${secs}s).`, left ? "amber" : "emerald");
    }
    if (manual && !left) syncMasterAndPrebuiltsToGoogleSheet(true);
  }
  window.pushAllPendingToSheet = () => pushPendingEnquiries(true);
  window.mfPushPendingEnquiries = pushPendingEnquiries;
  window.mfStopSheetPush = () => { stopFlag = true; };
  // Background: carry on with anything still pending every 3 minutes.
  setInterval(() => {
    if (!state.sheetSyncUrl || (typeof navigator !== "undefined" && navigator.onLine === false) || !me()) return;
    if ((state.enquiries || []).some(e => e && e.id && !e.sheetSynced)) pushPendingEnquiries(false);
  }, 3 * 60 * 1000);

  // -----------------------------------------------------------------------
  // BOOT
  // -----------------------------------------------------------------------
  function boot() {
    addMenuItem();
    refreshMenu();
    const ul = $("currentUserDisplayName");
    if (ul && !ul.dataset.v53) { ul.dataset.v53 = "1"; new MutationObserver(refreshMenu).observe(ul, { childList: true, characterData: true, subtree: true }); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.addEventListener("load", boot);
})();
