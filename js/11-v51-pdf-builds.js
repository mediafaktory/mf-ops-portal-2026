// =========================================================================
// MEDIA FAKTORY OPS v5.1
//   A. One-click single-page A4 PDF (store quotations; studio uses the same engine)
//   B. Build & QC: change any part, part prices, negotiated price, change history
// =========================================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (v) => escapeHtml(v);
  const money = (n) => { const v = Math.round(Number(n) || 0); return (v < 0 ? "-" : "") + "₹" + formatINR(Math.abs(v)); };

  // -----------------------------------------------------------------------
  // A. PDF ENGINE
  // -----------------------------------------------------------------------
  const BUSINESS_SYSTEMS = {
    key: "systems",
    name: "Media Faktory",
    tagline: "Custom PCs · Apple · Creator Gear",
    gstin: "32CWPPA4910C1Z3",
    address: ["VV Building, Makolath Lane, Opp Coronation Theatre", "Calicut, Kerala - 673004"],
    phone: "9446242476 / 9446242404",
    email: "mediafaktory.in@gmail.com",
    web: "mediafaktory.in",
    bank: { bank: "Canara Bank", branch: "Chalappuram", accName: "Media Faktory", accNo: "125006331023", ifsc: "CNRB0001144", upi: "mediafaktorytech@ybl" },
    placeOfSupply: "Kerala (32)"
  };
  window.MF_BUSINESS_SYSTEMS = BUSINESS_SYSTEMS;

  // Load the PDF tools only when someone first downloads a PDF (keeps start-up fast).
  let libsPromise = null;
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("Couldn't load " + src));
      document.head.appendChild(s);
    });
  }
  function loadPdfLibs() {
    if (window.jspdf && window.qrcode && window.MF_PDF_FONTS) return Promise.resolve();
    if (!libsPromise) {
      libsPromise = Promise.all([
        window.jspdf ? null : loadScript("js/vendor/jspdf.umd.min.js"),
        window.qrcode ? null : loadScript("js/vendor/qrcode.js"),
        window.MF_PDF_FONTS ? null : loadScript("js/vendor/mf-pdf-fonts.js")
      ]).catch(e => { libsPromise = null; throw e; });
    }
    return libsPromise;
  }

  function amountInWords(n) {
    n = Math.round(Number(n) || 0);
    if (n === 0) return "Zero";
    const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const two = (x) => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : "");
    const three = (x) => (x >= 100 ? a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " : "") : "") + (x % 100 ? two(x % 100) : "");
    const parts = [];
    const crore = Math.floor(n / 10000000); n %= 10000000;
    const lakh = Math.floor(n / 100000); n %= 100000;
    const thousand = Math.floor(n / 1000); n %= 1000;
    if (crore) parts.push(three(crore) + " Crore");
    if (lakh) parts.push(two(lakh) + " Lakh");
    if (thousand) parts.push(two(thousand) + " Thousand");
    if (n) parts.push(three(n));
    return parts.join(" ");
  }

  // File name: (3001)_Customer Name_MF-2026.pdf   ·   revisions: (3001-R1)_...
  function pdfFileName(refCode, customer, prefix = "MF") {
    const m = String(refCode || "").match(/^([A-Z]+(?:-[A-Z]+)?)-(\d{4})-(\d+)(?:-REV(\d+))?/i);
    const year = m ? m[2] : String(new Date().getFullYear());
    const num = m ? m[3] + (m[4] ? "-R" + m[4] : "") : String(refCode || "Quote").replace(/[^\w-]/g, "");
    const pre = m ? m[1].toUpperCase() : prefix;
    const cust = String(customer || "").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "Customer";
    return `(${num})_${cust}_${pre}-${year}.pdf`;
  }
  window.mfPdfFileName = pdfFileName;
  window.mfLoadPdfLibs = loadPdfLibs;
  window.mfAmountInWords = amountInWords;

  function validTill(dateIso, validity) {
    const m = String(validity || "").match(/(\d+)\s*day/i);
    const same = /same/i.test(String(validity || ""));
    if (!dateIso || (!m && !same)) return "";
    const d = new Date(dateIso + "T00:00:00");
    if (m) d.setDate(d.getDate() + Number(m[1]));
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  // Generic one-page document. spec = {
  //   business, docTitle, number, dateIso, validity, billTo:{name, phone, extra}, preparedBy, branch,
  //   heading, tag, columns:"prices"|"noprices", rows:[{cat,name,note,warranty,qty,unit,amount}],
  //   grand, discount?, highlights:[{title,desc}], terms:[...], fileName, accent }
  async function buildPdf(spec) {
    await loadPdfLibs();
    const { jsPDF } = window.jspdf;
    const B = spec.business || BUSINESS_SYSTEMS;
    const W = 210, H = 297, M = 13;
    const ACC = spec.accent || [190, 24, 93];        // brand magenta
    const INK = [15, 23, 26], MUTED = [92, 108, 112], SOFT = [244, 247, 247], LINE = [222, 229, 230];

    function make(scale, opt) {
      opt = opt || {};
      const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
      ["Regular", "SemiBold", "Bold"].forEach(w => {
        doc.addFileToVFS(`Inter-${w}.ttf`, window.MF_PDF_FONTS[w]);
        doc.addFont(`Inter-${w}.ttf`, "Inter", w.toLowerCase());
      });
      const pt = (p) => p * scale;
      const lh = (p) => p * scale * 0.3528 * 1.32;
      const font = (w, size, color) => { doc.setFont("Inter", w); doc.setFontSize(pt(size)); doc.setTextColor(...(color || INK)); };
      let y = M;

      // ---- Header ------------------------------------------------------
      const L = 17;
      doc.setFillColor(3, 22, 24); doc.roundedRect(M, y, L, L, 2.6, 2.6, "F");
      const lp = (pts, color) => {
        doc.setFillColor(...color);
        const P = pts.map(([px, py]) => [M + 1.8 + px * (L - 3.6) / 100, y + 1.4 + py * (L - 2.8) / 100]);
        const d = P.slice(1).map((p, i) => [p[0] - P[i][0], p[1] - P[i][1]]);
        doc.lines(d, P[0][0], P[0][1], [1, 1], "F", true);
      };
      lp([[14, 10], [14, 68], [27, 77], [27, 32], [52, 47], [89, 23], [89, 10], [52, 34]], [255, 255, 255]);
      lp([[53, 58], [89, 35], [89, 49], [53, 72]], [219, 39, 119]);
      lp([[53, 81], [64, 74], [64, 87], [53, 94]], [124, 58, 237]);

      const bx = M + L + 4;
      font("bold", 15); doc.text(B.name, bx, y + 5.2);
      font("semibold", 7.2, ACC); doc.text(`GSTIN ${B.gstin}`, bx, y + 9.4);
      font("regular", 7.4, MUTED);
      doc.text([...B.address, `${B.phone}  ·  ${B.email}  ·  ${B.web}`], bx, y + 13, { lineHeightFactor: 1.32 });

      const rx = W - M;
      font("bold", 17, INK); doc.text(spec.docTitle || "QUOTATION", rx, y + 5.6, { align: "right" });
      font("semibold", 9.5, ACC); doc.text(String(spec.number || ""), rx, y + 10.4, { align: "right" });
      font("regular", 7.6, MUTED);
      const meta = [`Date: ${spec.dateIso ? new Date(spec.dateIso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}`];
      const vt = validTill(spec.dateIso, spec.validity);
      if (spec.validity) meta.push(`Valid: ${spec.validity}${vt ? " (till " + vt + ")" : ""}`);
      meta.push(`Place of supply: ${B.placeOfSupply}`);
      doc.text(meta, rx, y + 14.6, { align: "right", lineHeightFactor: 1.32 });
      y += Math.max(L, 14.6 + lh(7.6) * meta.length) + 3;

      doc.setFillColor(...ACC); doc.rect(M, y, W - 2 * M, 0.8, "F");
      doc.setFillColor(124, 58, 237); doc.rect(W - M - 40, y, 40, 0.8, "F");
      y += 4;

      // ---- Party strip -------------------------------------------------
      const colW = (W - 2 * M) / 3;
      const cards = [
        ["BILLED TO", [spec.billTo?.name || "Valued Customer", spec.billTo?.phone || "", spec.billTo?.extra || ""].filter(Boolean)],
        ["PREPARED BY", [spec.preparedBy || "Media Faktory", spec.branch ? `${spec.branch} branch` : ""].filter(Boolean)],
        [spec.infoLabel || "FOR", [spec.heading || "", spec.tag || ""].filter(Boolean)]
      ];
      const cardH = 5 + lh(8.8) * 3 + 1;
      doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.setLineWidth(0.2);
      doc.roundedRect(M, y, W - 2 * M, cardH, 2, 2, "FD");
      cards.forEach(([lab, lines], i) => {
        const cx = M + 4 + i * colW;
        font("semibold", 6.6, MUTED); doc.setCharSpace(0.25); doc.text(lab, cx, y + 4.6); doc.setCharSpace(0);
        lines.slice(0, 3).forEach((t, k) => {
          font(k === 0 ? "semibold" : "regular", k === 0 ? 9.2 : 8, k === 0 ? INK : MUTED);
          doc.text(doc.splitTextToSize(String(t), colW - 7)[0], cx, y + 4.6 + lh(8.8) * (k + 1));
        });
      });
      y += cardH + 4;

      // ---- Table -------------------------------------------------------
      const withPrices = spec.columns !== "noprices";
      const cols = withPrices
        ? [["#", 7, "left"], ["ITEM", 0, "left"], ["WARRANTY", 21, "center"], ["QTY", 11, "center"], ["UNIT PRICE", 25, "right"], ["AMOUNT", 27, "right"]]
        : [["#", 7, "left"], ["ITEM", 0, "left"], ["WARRANTY", 26, "center"], ["QTY", 14, "center"]];
      if (spec.hideWarranty) cols.splice(2, 1);
      const fixed = cols.reduce((s, c) => s + c[1], 0);
      const tw = W - 2 * M;
      cols[1][1] = tw - fixed;
      const colX = []; let cx0 = M;
      cols.forEach(c => { colX.push(cx0); cx0 += c[1]; });
      const cellX = (i) => cols[i][2] === "right" ? colX[i] + cols[i][1] - 2.2 : cols[i][2] === "center" ? colX[i] + cols[i][1] / 2 : colX[i] + 2.2;

      const headH = 7;
      doc.setFillColor(15, 27, 30); doc.roundedRect(M, y, tw, headH, 1.6, 1.6, "F");
      font("semibold", 6.8, [255, 255, 255]); doc.setCharSpace(0.25);
      cols.forEach((c, i) => doc.text(c[0], cellX(i), y + 4.6, { align: cols[i][2] === "left" ? "left" : cols[i][2] }));
      doc.setCharSpace(0);
      y += headH;

      const padY = (opt.pad ?? 2.1) * scale + 0.4;
      spec.rows.forEach((r, i) => {
        const subTxt = String([r.cat, r.note].filter(Boolean).join("  ·  ")).toUpperCase();
        let inlineW = 0;
        if (opt.inline && subTxt) { font("semibold", 6.6); doc.setCharSpace(0.2); inlineW = Math.min(34, doc.getTextWidth(subTxt) + 3); doc.setCharSpace(0); }
        font("semibold", 8.6);
        const nameLines = doc.splitTextToSize(String(r.name || ""), cols[1][1] - 4.4 - inlineW).slice(0, opt.inline ? 2 : 3);
        const hasSub = Boolean(subTxt) && !opt.inline;
        font("regular", 7.3);
        const descLines = r.desc ? doc.splitTextToSize(String(r.desc), cols[1][1] - 4.4).slice(0, opt.inline ? 1 : 2) : [];
        const rowH = padY * 2 + lh(6.9) * (hasSub ? 1 : 0) + lh(8.6) * nameLines.length + lh(7.3) * descLines.length;
        if (i % 2 === 1) { doc.setFillColor(250, 251, 251); doc.rect(M, y, tw, rowH, "F"); }
        let ty = y + padY + lh(6.9) * 0.78;
        font("regular", 7.6, MUTED); doc.text(String(i + 1), cellX(0), hasSub ? y + padY + lh(6.9) * 0.78 : y + padY + lh(8.6) * 0.78);
        if (hasSub) { font("semibold", 6.6, ACC); doc.setCharSpace(0.2); doc.text(subTxt, cellX(1), ty); doc.setCharSpace(0); ty += lh(6.9); }
        else ty = y + padY + lh(8.6) * 0.78;
        if (opt.inline && subTxt) {
          font("semibold", 6.6, ACC); doc.setCharSpace(0.2);
          doc.text(doc.splitTextToSize(subTxt, 32)[0], cellX(1), ty - 0.15); doc.setCharSpace(0);
        }
        font("semibold", 8.6, INK); doc.text(nameLines, cellX(1) + inlineW, ty, { lineHeightFactor: 1.32 });
        if (descLines.length) { font("regular", 7.3, MUTED); doc.text(descLines, cellX(1), ty + lh(8.6) * (nameLines.length - 1) + lh(7.3) + 0.2, { lineHeightFactor: 1.32 }); }
        const midY = y + rowH / 2 + lh(8) * 0.3;
        let ci = 2;
        if (!spec.hideWarranty) { font("regular", 7.8, MUTED); doc.text(String(r.warranty || "—"), cellX(ci), midY, { align: "center" }); ci++; }
        font("semibold", 8.4, INK); doc.text(String(r.qty ?? 1), cellX(ci), midY, { align: "center" }); ci++;
        if (withPrices) {
          font("regular", 8.2, MUTED); doc.text(r.unit === "" ? "" : money(r.unit), cellX(ci), midY, { align: "right" }); ci++;
          font("bold", 8.6, Number(r.amount) < 0 ? [5, 150, 105] : INK); doc.text(money(r.amount), cellX(ci), midY, { align: "right" });
        }
        y += rowH;
        doc.setDrawColor(...LINE); doc.setLineWidth(0.15); doc.line(M, y, W - M, y);
      });
      y += 3.5;

      // ---- Totals ------------------------------------------------------
      const grand = Math.round(spec.grand || 0);
      const taxable = Math.round(grand / 1.18);
      const gst = grand - taxable;
      const tbW = 74, tbX = W - M - tbW;
      const tl = [["Taxable value", money(taxable)], ["CGST 9%", money(Math.floor(gst / 2))], ["SGST 9%", money(gst - Math.floor(gst / 2))]];
      if (spec.discount) tl.unshift(["Special price discount", money(-Math.abs(spec.discount))]);
      let ty2 = y + 1;
      tl.forEach(([k, v]) => {
        font("regular", 8, MUTED); doc.text(k, tbX + 3, ty2 + 3.4);
        font("semibold", 8.2, INK); doc.text(v, W - M - 3, ty2 + 3.4, { align: "right" });
        ty2 += lh(8) + 0.9;
      });
      ty2 += 1.2;
      const gH = 11;
      doc.setFillColor(...ACC); doc.roundedRect(tbX, ty2, tbW, gH, 2, 2, "F");
      font("semibold", 7, [255, 228, 240]); doc.text("TOTAL (INCL. 18% GST)", tbX + 3.5, ty2 + 4.3);
      font("bold", 13, [255, 255, 255]); doc.text(money(grand) + "/-", W - M - 3.5, ty2 + 8.2, { align: "right" });
      const totalsBottom = ty2 + gH;

      // left of totals: amount in words + highlights
      const lw = tbX - M - 6;
      let ly = y + 1;
      font("semibold", 6.6, MUTED); doc.setCharSpace(0.25); doc.text("AMOUNT IN WORDS", M, ly + 3); doc.setCharSpace(0);
      font("semibold", 8.4, INK);
      const words = doc.splitTextToSize(`Rupees ${amountInWords(grand)} Only`, lw);
      doc.text(words, M, ly + 3 + lh(8.4), { lineHeightFactor: 1.3 });
      ly += 3 + lh(8.4) * (words.length + 0.6);
      const hl = (spec.highlights || []).filter(h => h && (h.title || h.desc));
      const maxHl = opt.hl ?? spec.maxHighlights ?? 4;
      if (hl.length && maxHl !== 0) {
        font("semibold", 6.6, MUTED); doc.setCharSpace(0.25); doc.text(spec.highlightsLabel || "WHY THIS BUILD", M, ly + 2.5); doc.setCharSpace(0);
        ly += 2.5 + lh(7.6) * 0.4;
        hl.slice(0, maxHl).forEach(h => {
          font("semibold", 7.6, INK);
          const t = h.title ? `${h.title}: ` : "";
          let full = doc.splitTextToSize(t + (h.desc || ""), lw - 4);
          if (full.length > 3) { full = full.slice(0, 3); full[2] = full[2].replace(/\s+\S*$/, "") + "…"; }
          doc.setFillColor(...ACC); doc.circle(M + 0.9, ly + lh(7.6) * 0.62, 0.55, "F");
          font("regular", 7.4, [52, 66, 70]); doc.text(full, M + 3, ly + lh(7.6) * 0.8, { lineHeightFactor: 1.3 });
          ly += lh(7.6) * full.length + 0.8;
        });
      }
      y = Math.max(totalsBottom, ly) + 5;
      const contentBottom = y;

      // ---- Footer block (pinned to the bottom) -------------------------
      const bk = B.bank || {};
      const qrS = 25;
      const termLines = (spec.terms || []).slice(0, 4);
      font("regular", 7, MUTED);
      const termWrapped = termLines.map(t => doc.splitTextToSize("•  " + t, W - 2 * M - 8));
      const termsH = 7 + termWrapped.reduce((s, l) => s + l.length, 0) * lh(7) + 2;
      const bankH = qrS + 8;
      const sigH = 12;
      const footTop = H - M - sigH - termsH - 3 - bankH;

      const fits = contentBottom <= footTop - 2;
      if (!fits && !opt.newPage) return { doc, fits: false };
      if (!fits) {
        doc.addPage();
        font("regular", 7.4, MUTED);
        doc.text(`${spec.number || ""} · continued`, M, M + 3);
      }

      let fy = footTop;
      doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.roundedRect(M, fy, W - 2 * M, bankH, 2, 2, "FD");
      font("semibold", 6.6, MUTED); doc.setCharSpace(0.25); doc.text("PAYMENT DETAILS · NEFT / RTGS / UPI", M + 4, fy + 5.2); doc.setCharSpace(0);
      const kv = [["Bank", bk.bank], ["Branch", bk.branch], ["Account name", bk.accName], ["Account no.", bk.accNo], ["IFSC", bk.ifsc], ["UPI ID", bk.upi]].filter(x => x[1]);
      const half = Math.ceil(kv.length / 2);
      kv.forEach(([k, v], i) => {
        const col = i < half ? 0 : 1, row = i % half;
        const kx = M + 4 + col * 64, kyy = fy + 10.5 + row * 5.6;
        font("regular", 7.4, MUTED); doc.text(k, kx, kyy);
        font("semibold", 8.4, k === "UPI ID" ? ACC : INK); doc.text(String(v), kx + 21, kyy);
      });
      if (bk.upi && window.qrcode) {
        const qr = window.qrcode(0, "M");
        qr.addData(`upi://pay?pa=${bk.upi}&pn=${encodeURIComponent(B.name)}&am=${grand}&cu=INR&tn=${encodeURIComponent(String(spec.number || ""))}`);
        qr.make();
        const n = qr.getModuleCount(), qx = W - M - qrS - 4, qy = fy + 3.5, cs = qrS / n;
        doc.setFillColor(255, 255, 255); doc.roundedRect(qx - 1.2, qy - 1.2, qrS + 2.4, qrS + 2.4, 1.2, 1.2, "F");
        doc.setFillColor(...INK);
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) doc.rect(qx + c * cs, qy + r * cs, cs + 0.02, cs + 0.02, "F");
        font("semibold", 6.4, MUTED); doc.text(`Scan to pay ${money(grand)}`, qx + qrS / 2, qy + qrS + 3.4, { align: "center" });
      }
      fy += bankH + 3;

      font("semibold", 6.6, MUTED); doc.setCharSpace(0.25); doc.text("TERMS & CONDITIONS", M, fy + 3); doc.setCharSpace(0);
      let tyy = fy + 3 + lh(7) * 1.1;
      termWrapped.forEach(lines => { font("regular", 7, MUTED); doc.text(lines, M, tyy, { lineHeightFactor: 1.3 }); tyy += lh(7) * lines.length; });
      fy += termsH;

      doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, fy, W - M, fy);
      font("regular", 7, MUTED);
      doc.text(`${B.name} · ${B.web} · ${B.email}`, M, fy + 4.6);
      doc.text(`Ref ${spec.number || ""} · Computer-generated quotation`, M, fy + 8.4);
      font("semibold", 8, INK); doc.text(`For ${B.name}`, W - M, fy + 4.6, { align: "right" });
      font("regular", 7, MUTED); doc.text("Authorised signatory", W - M, fy + 8.4, { align: "right" });
      return { doc, fits: true };
    }

    // Tighten step by step until everything (including payment details) fits on one A4 page.
    // Only a very long quote spills the payment block onto a second page.
    const LEVELS = [
      { s: 1, pad: 2.1 }, { s: 0.96, pad: 1.6 }, { s: 0.94, pad: 1.4, inline: true },
      { s: 0.88, pad: 1.1, inline: true }, { s: 0.82, pad: 0.9, inline: true },
      { s: 0.8, pad: 0.8, inline: true, hl: 2 }, { s: 0.76, pad: 0.7, inline: true, hl: 0 }
    ];
    let out = null;
    for (const lv of LEVELS) { out = make(lv.s, lv); if (out.fits) break; }
    if (!out.fits) out = make(0.76, { pad: 0.7, inline: true, hl: 0, newPage: true });
    const doc = out.doc;
    doc.setProperties({ title: spec.fileName.replace(/\.pdf$/, ""), author: B.name, subject: spec.docTitle || "Quotation", creator: "Media Faktory Ops" });
    return doc;
  }

  async function savePdf(doc, fileName) {
    const Cap = window.Capacitor;
    const isNative = Boolean(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
    if (isNative && Cap.Plugins && Cap.Plugins.Filesystem) {
      // Android/iOS app: save to Documents and open the share sheet
      try {
        const data = doc.output("datauristring").split(",")[1];
        const res = await Cap.Plugins.Filesystem.writeFile({ path: fileName, data, directory: "DOCUMENTS", recursive: true });
        if (Cap.Plugins.Share) await Cap.Plugins.Share.share({ title: fileName, url: res.uri, dialogTitle: "Share quotation" });
        showToast(`Saved ${fileName} to Documents`, "emerald");
        return;
      } catch (e) { console.warn("Native PDF save failed, falling back", e); }
    }
    doc.save(fileName);
  }
  window.mfBuildPdf = buildPdf;
  window.mfSavePdf = savePdf;

  // Store quotation → spec
  function quoteToSpec(q) {
    const margin = Number(q.globalMargin ?? state.globalMargin ?? 26);
    const unitOf = (c) => {
      const base = parseFloat(c.basePrice) || 0;
      return (c.isNetPrice || margin === 0) ? Math.round(base) : Math.round(base * (1 + margin / 100));
    };
    const rows = (q.components || []).map(c => {
      const qty = Math.max(1, parseInt(c.qty) || 1);
      const unit = unitOf(c);
      return { cat: c.category, name: String(c.name || "").toUpperCase(), warranty: c.warranty || "", qty, unit, amount: unit * qty };
    });
    const grand = rows.reduce((s, r) => s + r.amount, 0);
    const useCaseLabel = (typeof USE_CASE_PRESETS !== "undefined" && USE_CASE_PRESETS[q.useCase]?.label) || "";
    return {
      business: BUSINESS_SYSTEMS,
      docTitle: "QUOTATION",
      number: q.refCode,
      dateIso: q.quoteDate,
      validity: q.quoteValidity || "5 Days",
      billTo: { name: q.customerName || "Valued Customer", phone: q.customerPhone || "" },
      preparedBy: q.createdBy || "Media Faktory",
      branch: q.branch || "Calicut",
      infoLabel: String(q.docType || "Custom PC Build Quotation").toUpperCase(),
      heading: q.title || "Custom PC Build",
      tag: useCaseLabel,
      columns: q.showItemPrices === false ? "noprices" : "prices",
      rows,
      grand: Number.isFinite(q.totalFinal) && q.totalFinal ? q.totalFinal : grand,
      highlights: (q.highlights || []).map(h => typeof h === "string" ? { title: "", desc: h } : h),
      terms: [
        "All prices include 18% GST. Full payment is required before delivery.",
        "Warranty is provided by the respective manufacturer; claims need the original invoice.",
        `This quotation is valid for ${q.quoteValidity || "5 Days"}. Prices and availability depend on distributor stock.`,
        "Fixed-price sales. Goods once sold are not taken back."
      ],
      fileName: pdfFileName(q.refCode, q.customerName, "MF")
    };
  }

  async function runWithBusy(label, fn) {
    showToast(label, "emerald");
    try { await fn(); }
    catch (e) {
      console.error(e);
      showToast("Couldn't create the PDF. Check your connection once so the PDF tools can load, then try again.", "amber");
    }
  }

  // Quote Builder "PDF" button: save the quote (as before), then download one A4 page.
  window.downloadOfficialPDF = function () {
    const res = saveQuoteAndSyncAll(true);
    const ref = res ? res.issuedRefCode : document.getElementById("refCodeInput").value.trim();
    const q = state.savedQuotes.find(x => x.refCode === ref);
    if (!q) { showToast("Add at least one component before creating a PDF.", "amber"); return; }
    runWithBusy("Preparing PDF…", async () => {
      const spec = quoteToSpec(q);
      const doc = await buildPdf(spec);
      await savePdf(doc, spec.fileName);
    });
  };

  window.mfDownloadSavedQuotePdf = function (id) {
    const q = state.savedQuotes.find(x => x.id === id);
    if (!q) return;
    runWithBusy("Preparing PDF…", async () => {
      const spec = quoteToSpec(q);
      const doc = await buildPdf(spec);
      await savePdf(doc, spec.fileName);
    });
  };

  // Add a PDF button to the saved-quote window
  const _openQV = window.openQuotationViewModal;
  if (typeof _openQV === "function") {
    window.openQuotationViewModal = function (id) {
      const r = _openQV.apply(this, arguments);
      const foot = $("qvFooterActions");
      if (foot && !foot.querySelector(".mf-qv-pdf")) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mf-qv-pdf mf-btn mf-btn-ghost mf-btn-sm";
        b.innerHTML = '<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/></svg>PDF (A4)';
        b.onclick = () => mfDownloadSavedQuotePdf(id);
        foot.insertBefore(b, foot.children[1] || null);
      }
      return r;
    };
  }

  // -----------------------------------------------------------------------
  // B. BUILD & QC: CHANGE PARTS AND PRICE
  // -----------------------------------------------------------------------
  let edit = null; // working copy

  const STATUS = [["In Stock", "In stock"], ["Arrived at Counter", "Arrived"], ["Ordered from Distributor", "Ordered"], ["Not Ordered / Out of Stock", "Not ordered"]];

  function quoteFor(b) { return (state.savedQuotes || []).find(q => q.refCode === b.refCode); }

  // Unit price for a part: saved on the part, else from the original quote, else from the price sheet.
  function priceFromQuote(b, part) {
    const q = quoteFor(b);
    if (!q) return 0;
    const margin = Number(q.globalMargin ?? 26);
    const norm = (s) => String(s || "").toUpperCase().replace(/\s+/g, " ").trim();
    const c = (q.components || []).find(x => norm(x.name) === norm(part.name)) || (q.components || []).find(x => x.category === part.category);
    if (!c) return 0;
    const base = parseFloat(c.basePrice) || 0;
    return c.isNetPrice ? Math.round(base) : Math.round(base * (1 + margin / 100));
  }
  function priceFromSheet(name) {
    const fp = typeof buildTokenFingerprint === "function" ? buildTokenFingerprint(name) : "";
    const m = (state.masterItems || []).find(x => x.normKey === fp || String(x.name).toUpperCase() === String(name).toUpperCase());
    if (!m) return null;
    const base = Number(m.gettingPrice) || 0;
    return m.isNetPrice ? Math.round(base) : Math.round(base * (1 + (Number(state.globalMargin) || 26) / 100));
  }

  window.mfBuildPartPrice = (b, p) => (Number.isFinite(Number(p.unitPrice)) && p.unitPrice !== "" && p.unitPrice != null) ? Math.round(Number(p.unitPrice)) : priceFromQuote(b, p);
  window.mfPriceFromSheet = priceFromSheet;
  window.mfQuoteForBuild = quoteFor;

  function ensureModal() {
    if ($("mfBuildChangeModal")) return;
    const el = document.createElement("div");
    el.id = "mfBuildChangeModal";
    el.className = "fixed inset-0 z-50 hidden items-center justify-center bg-black/75 backdrop-blur-sm p-4";
    el.innerHTML = `
      <div class="bg-surface border border-line rounded-2xl max-w-5xl w-full flex flex-col">
        <div class="px-5 py-4 border-b border-line flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap"><span id="mfbcRef" class="mf-tag mf-tag-sky font-mono"></span><h3 class="text-base font-bold text-white">Change parts &amp; price</h3></div>
            <p id="mfbcSub" class="text-[12.5px] text-slate-400 mt-0.5"></p>
          </div>
          <button type="button" onclick="closeModal('mfBuildChangeModal')" class="mf-icon-btn" aria-label="Close">✕</button>
        </div>
        <div class="p-5 space-y-4 overflow-y-auto">
          <datalist id="mfbcMasterList"></datalist>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Customer</label><input id="mfbcCustomer" class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white outline-none"></div>
            <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Phone</label><input id="mfbcPhone" class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white font-mono outline-none"></div>
            <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Build title</label><input id="mfbcTitle" class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white outline-none"></div>
          </div>

          <div class="rounded-2xl border border-line overflow-hidden">
            <div class="hidden md:grid grid-cols-12 gap-2 px-3 py-2 bg-inset text-[11.5px] font-semibold uppercase tracking-wide text-slate-400">
              <div class="col-span-2">Category</div><div class="col-span-4">Part</div><div class="col-span-1 text-center">Qty</div><div class="col-span-2 text-right">Unit price (₹)</div><div class="col-span-2">Status</div><div class="col-span-1"></div>
            </div>
            <div id="mfbcRows"></div>
            <div class="px-3 py-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2">
              <button type="button" onclick="mfbcAdd()" class="mf-btn mf-btn-ghost mf-btn-sm">+ Add part</button>
              <span class="text-[12.5px] text-slate-400">Type to pick from the Price Sheet; the price fills in automatically.</span>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-2xl border border-line p-4 space-y-2.5">
              <div class="flex items-center justify-between text-[13px]"><span class="text-slate-400">Originally quoted</span><span id="mfbcQuoted" class="font-mono text-slate-200"></span></div>
              <div class="flex items-center justify-between text-[13px]"><span class="text-slate-400">Parts total now</span><span id="mfbcParts" class="font-mono font-semibold text-white"></span></div>
              <div>
                <label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Agreed final price (₹, incl. GST)</label>
                <div class="flex gap-2">
                  <input id="mfbcFinal" type="number" min="0" step="1" class="flex-1 bg-inset border border-brand-500/50 rounded-xl px-3 py-2.5 text-lg text-white font-mono font-bold outline-none">
                  <button type="button" onclick="mfbcUsePartsTotal()" class="mf-btn mf-btn-ghost mf-btn-sm h-auto">= Parts total</button>
                </div>
                <div id="mfbcDiff" class="text-[12.5px] mt-1.5"></div>
              </div>
            </div>
            <div class="rounded-2xl border border-line p-4 space-y-2.5">
              <div><label class="block text-[12.5px] font-semibold text-slate-300 mb-1">Reason for change (goes in the history)</label>
                <input id="mfbcReason" placeholder="e.g. 4060 out of stock, customer agreed to 4060 Ti; negotiated ₹2,000 off" class="w-full bg-inset border border-line rounded-xl px-3 py-2 text-white outline-none"></div>
              <label class="flex items-start gap-2.5 text-[13px] text-slate-200 cursor-pointer"><input id="mfbcRevise" type="checkbox" class="w-4 h-4 mt-0.5 accent-pink-600" checked>
                <span>Also save as a new quote revision<br><span class="text-[12px] text-slate-400">So the customer's PDF and Quotations list match what you're building. Any discount shows as its own line.</span></span></label>
              <div><div class="text-[12.5px] font-semibold text-slate-300 mb-1">History</div><div id="mfbcHistory" class="max-h-28 overflow-y-auto space-y-1 text-[12px] text-slate-400"></div></div>
            </div>
          </div>
        </div>
        <div class="px-5 py-3.5 border-t border-line flex items-center justify-end gap-2">
          <button type="button" onclick="closeModal('mfBuildChangeModal')" class="mf-btn mf-btn-ghost">Cancel</button>
          <button type="button" onclick="mfbcSave()" class="mf-btn mf-btn-primary">Save changes</button>
        </div>
      </div>`;
    el.addEventListener("click", (ev) => { if (ev.target === el) closeModal("mfBuildChangeModal"); });
    document.body.appendChild(el);
    $("mfbcFinal").addEventListener("input", updateTotals);
  }

  function partsTotal() { return edit.parts.reduce((s, p) => s + (Number(p.unitPrice) || 0) * Math.max(1, parseInt(p.qty) || 1), 0); }
  function updateTotals() {
    const pt = partsTotal();
    $("mfbcParts").textContent = money(pt);
    const fin = Math.round(Number($("mfbcFinal").value) || 0);
    const d = $("mfbcDiff");
    const quoted = edit.quotedTotal;
    const vsQuote = fin - quoted;
    const off = pt - fin;
    const bits = [];
    if (off > 0) bits.push(`<span class="text-emerald-300">Discount ${money(off)} on parts total</span>`);
    else if (off < 0) bits.push(`<span class="text-amber-300">${money(-off)} above parts total</span>`);
    if (quoted && vsQuote) bits.push(`<span class="${vsQuote > 0 ? "text-amber-300" : "text-emerald-300"}">${vsQuote > 0 ? "+" : "−"}${money(Math.abs(vsQuote))} vs original quote</span>`);
    d.innerHTML = bits.join(" · ") || '<span class="text-slate-400">Same as parts total</span>';
  }

  function renderRows() {
    const cats = (typeof CATEGORIES !== "undefined" ? CATEGORIES : ["Processor", "Motherboard", "RAM", "Storage (SSD)", "Graphics Card", "CPU Cooler", "Power Supply", "Cabinet", "Other"]);
    $("mfbcRows").innerHTML = edit.parts.map((p, i) => `
      <div class="grid grid-cols-12 gap-2 items-center px-3 py-2.5 border-t border-line first:border-t-0 ${p._changed ? "bg-amber-500/5" : ""}">
        <select onchange="mfbcSet(${i},'category',this.value)" class="col-span-5 md:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12.5px] text-slate-200">${cats.map(c => `<option ${c === p.category ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
        <input list="mfbcMasterList" value="${esc(p.name)}" onchange="mfbcSet(${i},'name',this.value)" placeholder="Part name" class="col-span-12 md:col-span-4 order-first md:order-none bg-inset border border-line rounded-lg px-2.5 py-1.5 text-[12.5px] text-white uppercase">
        <input type="number" min="1" value="${p.qty || 1}" oninput="mfbcSet(${i},'qty',this.value)" class="col-span-2 md:col-span-1 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12.5px] text-white text-center font-mono">
        <input type="number" min="0" value="${Math.round(p.unitPrice || 0)}" oninput="mfbcSet(${i},'unitPrice',this.value)" class="col-span-5 md:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12.5px] text-white text-right font-mono">
        <select onchange="mfbcSet(${i},'status',this.value)" class="col-span-10 md:col-span-2 bg-inset border border-line rounded-lg px-2 py-1.5 text-[12px] font-semibold text-slate-200">${STATUS.map(s => `<option value="${esc(s[0])}" ${s[0] === p.status ? "selected" : ""}>${s[1]}</option>`).join("")}</select>
        <button type="button" onclick="mfbcRemove(${i})" title="Remove part" class="col-span-2 md:col-span-1 justify-self-end mf-act hover:!text-red-400">✕</button>
      </div>`).join("");
    updateTotals();
  }

  window.mfbcSet = function (i, field, value) {
    const p = edit.parts[i];
    if (!p) return;
    if (field === "qty") p.qty = Math.max(1, parseInt(value) || 1);
    else if (field === "unitPrice") p.unitPrice = Math.max(0, Math.round(Number(value) || 0));
    else if (field === "name") {
      const v = String(value || "").trim().toUpperCase();
      if (v !== p.name) {
        p._changed = true;
        p.name = v;
        const sheet = priceFromSheet(v);
        const m = (state.masterItems || []).find(x => String(x.name).toUpperCase() === v);
        if (m && m.category) p.category = m.category;
        if (sheet !== null) { p.unitPrice = sheet; showToast(`Price from Price Sheet: ${money(sheet)}`, "emerald"); }
        renderRows();
        return;
      }
    } else p[field] = value;
    if (field === "category" || field === "status") p._changed = p._changed || field === "category";
    updateTotals();
  };
  window.mfbcRemove = function (i) { edit.removed.push(edit.parts[i]); edit.parts.splice(i, 1); renderRows(); };
  window.mfbcAdd = function () { edit.parts.push({ id: uid(), category: "Other", name: "", qty: 1, status: "Not Ordered / Out of Stock", unitPrice: 0, _changed: true, _new: true }); renderRows(); };
  window.mfbcUsePartsTotal = function () { $("mfbcFinal").value = partsTotal(); updateTotals(); };

  window.openBuildOrderEditModal = function (buildId) {
    const b = state.buildOrders.find(x => x.id === buildId);
    if (!b) return;
    ensureModal();
    const parts = JSON.parse(JSON.stringify(b.parts || [])).map(p => ({ ...p, unitPrice: Number.isFinite(p.unitPrice) ? p.unitPrice : priceFromQuote(b, p) }));
    const quoted = Number(b.quotedTotal) || Number(quoteFor(b)?.totalFinal) || Number(b.totalFinal) || 0;
    edit = { id: b.id, parts, removed: [], original: JSON.parse(JSON.stringify(b.parts || [])), quotedTotal: quoted, origFinal: Number(b.totalFinal) || 0 };
    $("mfbcRef").textContent = b.refCode || "BUILD";
    $("mfbcSub").textContent = `${b.customerName || ""} · ${b.stage || ""} · Tech: ${b.assignedTech || "—"}`;
    $("mfbcCustomer").value = b.customerName || "";
    $("mfbcPhone").value = b.customerPhone || "";
    $("mfbcTitle").value = b.title || "";
    $("mfbcFinal").value = Math.round(Number(b.totalFinal) || partsTotal());
    $("mfbcReason").value = "";
    $("mfbcQuoted").textContent = quoted ? money(quoted) : "—";
    $("mfbcMasterList").innerHTML = (state.masterItems || []).slice(0, 2000).map(m => `<option value="${esc(String(m.name).toUpperCase())}">${esc(m.category)} · ${money(priceFromSheet(m.name) || 0)}</option>`).join("");
    $("mfbcHistory").innerHTML = (b.changeLog || []).slice().reverse().map(h => `<div><span class="text-slate-500">${esc(new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }))} · ${esc(h.by)}</span><br>${esc(h.text)}</div>`).join("") || '<div>No changes yet.</div>';
    renderRows();
    openModal("mfBuildChangeModal");
  };

  window.mfbcSave = function () {
    const b = state.buildOrders.find(x => x.id === edit.id);
    if (!b) return;
    const parts = edit.parts.map(p => ({ ...p, name: String(p.name || "").trim().toUpperCase(), qty: Math.max(1, parseInt(p.qty) || 1), unitPrice: Math.round(Number(p.unitPrice) || 0) })).filter(p => p.name);
    if (!parts.length) { showToast("A build needs at least one part.", "amber"); return; }
    const finalPrice = Math.max(0, Math.round(Number($("mfbcFinal").value) || 0));
    if (!finalPrice) { showToast("Enter the agreed final price.", "amber"); return; }

    // Build a readable history entry
    const by = (currentUser && currentUser.displayName) || "Staff";
    const lines = [];
    const origById = new Map(edit.original.map(p => [p.id, p]));
    parts.forEach(p => {
      const o = origById.get(p.id);
      if (!o) lines.push(`Added ${p.category}: ${p.name} (${money(p.unitPrice)})`);
      else if (o.name !== p.name) lines.push(`${p.category}: ${o.name} → ${p.name}`);
      else if ((o.qty || 1) !== p.qty) lines.push(`${p.name}: qty ${o.qty || 1} → ${p.qty}`);
    });
    edit.removed.forEach(p => { if (origById.has(p.id)) lines.push(`Removed ${p.category}: ${p.name}`); });
    if (finalPrice !== edit.origFinal) lines.push(`Price ${money(edit.origFinal)} → ${money(finalPrice)}`);
    const reason = $("mfbcReason").value.trim();
    if (reason) lines.push(`Reason: ${reason}`);

    if (!b.quotedTotal) b.quotedTotal = edit.quotedTotal || edit.origFinal;
    b.parts = parts.map(({ _changed, _new, ...rest }) => rest);
    b.totalFinal = finalPrice;
    b.partsTotal = partsTotal();
    b.customerName = $("mfbcCustomer").value.trim() || b.customerName;
    b.customerPhone = $("mfbcPhone").value.trim();
    b.title = $("mfbcTitle").value.trim() || b.title;
    if (lines.length) {
      b.changeLog = (b.changeLog || []).concat([{ at: Date.now(), by, text: lines.join(" · ") }]).slice(-50);
      b.notes = [b.notes, `[${typeof formatSheetDate === "function" ? formatSheetDate(getTodayIsoLocal()) : getTodayIsoLocal()} ${by}] ${lines.join("; ")}`].filter(Boolean).join("\n");
    }
    const allReady = b.parts.every(p => p.status === "In Stock" || p.status === "Arrived at Counter");
    if (!allReady && b.stage === "Assembly & Stress-Test QC") b.stage = "Awaiting Parts";
    else if (allReady && b.stage === "Awaiting Parts") b.stage = "Assembly & Stress-Test QC";
    b.updatedAt = Date.now();

    let revCode = "";
    if ($("mfbcRevise").checked && lines.length) revCode = saveBuildAsRevision(b);

    persistDatabaseToStorage();
    refreshAllViews();
    if (typeof syncBuildOrderToGoogleSheet === "function") syncBuildOrderToGoogleSheet(b);
    closeModal("mfBuildChangeModal");
    showToast(revCode ? `Build updated · saved as quote ${revCode}` : `Build ${b.refCode} updated`, "emerald");
  };

  // Creates a quote revision whose lines are the build's parts at their agreed prices.
  function saveBuildAsRevision(b) {
    const q = quoteFor(b);
    const base = q || { refCode: b.refCode, title: b.title, docType: "Custom PC Build Quotation", useCase: "gaming", branch: b.branch, quoteValidity: "5 Days", showItemPrices: true, highlights: [] };
    const baseCode = extractBaseQuoteCode(b.refCode);
    const newCode = getNextRevisionCodeForBase(baseCode);
    const comps = b.parts.map(p => {
      const orig = (q?.components || []).find(c => String(c.name).toUpperCase() === p.name) || {};
      const sheet = (state.masterItems || []).find(m => String(m.name).toUpperCase() === p.name) || {};
      return { id: uid(), category: p.category, name: p.name, qty: p.qty, warranty: orig.warranty || sheet.warranty || "", basePrice: p.unitPrice, isNetPrice: true, isExternal: Boolean(orig.isExternal) };
    });
    const partsSum = comps.reduce((s, c) => s + c.basePrice * c.qty, 0);
    const diff = b.totalFinal - partsSum;
    if (diff !== 0) comps.push({ id: uid(), category: "Other", name: diff < 0 ? "SPECIAL PRICE DISCOUNT (AGREED)" : "ADDITIONAL CHARGES (AGREED)", qty: 1, warranty: "", basePrice: diff, isNetPrice: true, isExternal: true });
    const now = Date.now();
    const today = getTodayIsoLocal();
    const wk = getISOWeekMeta(today);
    const rec = {
      ...JSON.parse(JSON.stringify(base)),
      id: "qt_" + now + "_" + Math.random().toString(36).slice(2, 6),
      refCode: newCode,
      title: b.title || base.title,
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      quoteDate: today, weekKey: wk.weekKey, weekLabel: wk.weekLabel,
      components: comps,
      totalFinal: b.totalFinal,
      createdBy: (currentUser && currentUser.displayName) || base.createdBy || "Team",
      savedAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
      revisedFromBuild: b.id,
      updatedAt: now
    };
    state.savedQuotes.unshift(rec);
    b.refCode = newCode;
    return newCode;
  }

  // Build card: show quoted → agreed, and rename the button
  const _renderBuilds = window.renderBuildOrders;
  window.renderBuildOrders = function () {
    const r = _renderBuilds.apply(this, arguments);
    document.querySelectorAll('#workspace_builds button[onclick^="openBuildOrderEditModal"]').forEach(btn => {
      if (!btn.dataset.v51) { btn.dataset.v51 = "1"; btn.innerHTML = "Change parts / price"; }
    });
    (state.buildOrders || []).forEach(b => {
      if (!b.quotedTotal || b.quotedTotal === b.totalFinal) return;
      const btn = document.querySelector(`#workspace_builds button[onclick="openBuildOrderEditModal('${b.id}')"]`);
      const card = btn && btn.closest(".rounded-2xl");
      const head = card && card.querySelector("h3");
      if (head && !card.querySelector(".mf-agreed")) {
        const tag = document.createElement("span");
        tag.className = "mf-agreed mf-tag " + (b.totalFinal < b.quotedTotal ? "mf-tag-green" : "mf-tag-amber");
        tag.textContent = `Quoted ${money(b.quotedTotal)} → Agreed ${money(b.totalFinal)}`;
        head.parentElement.appendChild(tag);
      }
    });
    return r;
  };
})();
