// ... existing code ...
      if (existingRep) {
        document.getElementById("repEditId").value = existingRep.id;
        document.getElementById("repSalesEnquiriesReceived").value = existingRep.sales?.enquiriesReceived ?? existingRep.sales?.enquiries ?? 0;
        document.getElementById("repSalesEnquiries").value = existingRep.sales?.enquiries ?? 0;
        document.getElementById("repSalesFollowups").value = existingRep.sales?.followups ?? 0;
        document.getElementById("repSalesQuotesCount").value = existingRep.sales?.quotesCount ?? 0;
// ... existing code ...
      if (matchingDailyReports.length > 0) {
        const sumField = (section, key) => matchingDailyReports.reduce((s, r) => s + (Number(r[section]?.[key]) || 0), 0);
        document.getElementById("repSalesEnquiriesReceived").value = sumField("sales", "enquiriesReceived");
        document.getElementById("repSalesEnquiries").value = sumField("sales", "enquiries");
        document.getElementById("repSalesFollowups").value = sumField("sales", "followups");
        document.getElementById("repSalesQuotesCount").value = sumField("sales", "quotesCount");
// ... existing code ...
      document.getElementById("repSalesEnquiriesReceived").value = staffEnqs.length;
      document.getElementById("repSalesEnquiries").value = staffEnqs.length;
      document.getElementById("repSalesFollowups").value = staffEnqs.filter(e => e.status === "Follow-Up" || e.status === "Quotation Given").length;
      document.getElementById("repSalesQuotesCount").value = staffQuotes.length;
// ... existing code ...
        reportScope: scope,
        sales: {
          enquiriesReceived: Number(document.getElementById("repSalesEnquiriesReceived").value) || 0,
          enquiries: Number(document.getElementById("repSalesEnquiries").value) || 0,
          followups: Number(document.getElementById("repSalesFollowups").value) || 0,
          quotesCount: Number(document.getElementById("repSalesQuotesCount").value) || 0,
// ... existing code ...
      const sc = r.reportScope || "ALL";
      if (sc === "ALL" || sc === "SALES" || sc === "SALES_SERVICE") {
        const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
        lines.push(`*📈 SALES:* ${recCount} Enquiries Received | ${r.sales.enquiries} Attended | ${r.sales.followups} Follow-ups | ${r.sales.quotesCount} Quotes (₹${formatINR(r.sales.quotedVal)}) | ${r.sales.wonCount} Won (₹${formatINR(r.sales.wonVal)})`);
        if (r.sales.notes) lines.push(`_Sales Note:_ ${r.sales.notes}`);
      }
      if (sc === "ALL" || sc === "SERVICE" || sc === "SALES_SERVICE") {
// ... existing code ...
    function copySavedStaffReportWhatsApp(repId) {
      const r = state.staffReports.find(x => x.id === repId);
      if (!r) return;
      copyTextToClipboard(formatStaffReportWhatsAppText(r), `Copied ${r.staffName}'s ${r.frequency} report for WhatsApp!`);
    }

    function downloadCurrentDraftReportPDF() {
      const draft = buildReportObjectFromForm();
      exportStaffReportPDF(draft);
    }

    function downloadSavedStaffReportPDF(repId) {
      const r = state.staffReports.find(x => x.id === repId);
      if (!r) return;
      exportStaffReportPDF(r);
    }

    function exportStaffReportPDF(r) {
      const freqLabel = r.frequency === "daily"
        ? "Daily Operations Report"
        : (r.frequency === "weekly" ? "Weekly Summary Report" : "Monthly Performance Report");
      const sc = r.reportScope || "ALL";
      const showSales = sc === "ALL" || sc === "SALES" || sc === "SALES_SERVICE";
      const showService = sc === "ALL" || sc === "SERVICE" || sc === "SALES_SERVICE";
      const showAccounts = sc === "ALL" || sc === "ACCOUNTS";
      const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;

      const win = window.open("", "_blank");
      if (!win) {
        showToast("Allow pop-ups to save or print the Report PDF.", "amber");
        return;
      }

      win.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <title>Media_Faktory_${escapeHtml(r.staffName)}_${escapeHtml(r.frequency)}_${escapeHtml(r.periodKey)}_Report</title>
          <style>
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body { font-family: 'Inter', -apple-system, sans-serif; color: #0f172a; padding: 28px; margin: 0; background: #fff; }
            .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #e11d48; padding-bottom: 14px; margin-bottom: 18px; }
            .badge { background: #e11d48; color: #fff; font-family: monospace; font-weight: 800; padding: 6px 12px; border-radius: 6px; font-size: 13px; text-transform: uppercase; }
            .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; margin-bottom: 18px; font-size: 12px; }
            .meta-grid span { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 2px; }
            .sec-title { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; padding: 7px 12px; border-radius: 6px; margin: 16px 0 8px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 10px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: center; }
            th { background: #f1f5f9; font-weight: 700; color: #334155; font-size: 11px; }
            td.val { font-family: monospace; font-weight: 800; font-size: 13px; color: #0f172a; }
            .note-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; font-size: 11.5px; color: #334155; margin-bottom: 12px; }
            .signs { display: flex; justify-content: space-between; margin-top: 44px; font-size: 12px; color: #475569; }
          </style>
        </head>
        <body>
          <div class="hdr">
            <div>
              <h2 style="margin:0; font-size:20px;">Media Faktory — ${escapeHtml(freqLabel)}</h2>
              <p style="margin:4px 0 0; font-size:12px; color:#475569;">VV Building, Calicut | Kochi • 📞 9446242476 / 9446242404 • GSTIN: 32CWPPA4910C1Z3</p>
            </div>
            <div style="text-align:right;">
              <div class="badge">${escapeHtml(r.frequency)} REPORT</div>
              <p style="margin:6px 0 0; font-size:11.5px; color:#475569;">Generated: <strong>${escapeHtml(r.submittedAt || new Date().toLocaleString("en-IN"))}</strong></p>
            </div>
          </div>

          <div class="meta-grid">
            <div><span>Staff Member</span><strong>${escapeHtml(r.staffName)}</strong></div>
            <div><span>Branch</span><strong>${escapeHtml(r.branch)}</strong></div>
            <div><span>Report Period</span><strong style="font-family:monospace;">${escapeHtml(r.periodKey)}</strong></div>
            <div><span>Shift / Scope</span><strong>${escapeHtml(r.frequency === "daily" ? r.attendance : (REPORT_SCOPE_LABELS[sc] || sc))}</strong></div>
          </div>

          ${showSales ? `
            <div class="sec-title" style="background:#ecfdf5; color:#065f46; border-left:4px solid #10b981;">📈 Sales Activity Summary</div>
            <table>
              <thead>
                <tr>
                  <th>Enquiries Received</th>
                  <th>Enquiries Attended</th>
                  <th>Follow-Ups Done</th>
                  <th>Quotes / Revs Sent</th>
                  <th>Total Quoted Value</th>
                  <th>Deals Won</th>
                  <th>Won Sales Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="val" style="color:#b45309;">${recCount}</td>
                  <td class="val">${r.sales?.enquiries || 0}</td>
                  <td class="val">${r.sales?.followups || 0}</td>
                  <td class="val">${r.sales?.quotesCount || 0}</td>
                  <td class="val">₹${formatINR(r.sales?.quotedVal || 0)}</td>
                  <td class="val" style="color:#047857;">${r.sales?.wonCount || 0}</td>
                  <td class="val" style="color:#047857;">₹${formatINR(r.sales?.wonVal || 0)}</td>
                </tr>
              </tbody>
            </table>
            ${r.sales?.notes ? `<div class="note-box"><strong>Hot Leads / Lost-Lead Notes:</strong> ${escapeHtml(r.sales.notes)}</div>` : ""}
          ` : ""}

          ${showService ? `
            <div class="sec-title" style="background:#f3e8ff; color:#6b21a8; border-left:4px solid #9333ea;">🛠️ Service &amp; Technical Summary</div>
            <table>
              <thead>
                <tr>
                  <th>Repairs Completed</th>
                  <th>PC Builds / QC Done</th>
                  <th>On-Site Visits</th>
                  <th>Pending on Bench</th>
                  <th>Service Collected</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="val">${r.service?.completed || 0}</td>
                  <td class="val">${r.service?.buildsQc || 0}</td>
                  <td class="val">${r.service?.onsite || 0}</td>
                  <td class="val" style="color:#b45309;">${r.service?.pending || 0}</td>
                  <td class="val" style="color:#047857;">₹${formatINR(r.service?.collected || 0)}</td>
                </tr>
              </tbody>
            </table>
            ${r.service?.notes ? `<div class="note-box"><strong>On-Site Locations / Spares Needed:</strong> ${escapeHtml(r.service.notes)}</div>` : ""}
          ` : ""}

          ${showAccounts ? `
            <div class="sec-title" style="background:#fffbeb; color:#92400e; border-left:4px solid #f59e0b;">🧾 Accounts, Billing &amp; Ready-to-Sale Accessories</div>
            <table>
              <thead>
                <tr>
                  <th>Invoices (#)</th>
                  <th>Total Billed</th>
                  <th>Ready Accessories</th>
                  <th>UPI / QR</th>
                  <th>Cash</th>
                  <th>Bank / Card</th>
                  <th>Pending Due</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td class="val">${r.accounts?.invoicesCount || 0}</td>
                  <td class="val">₹${formatINR(r.accounts?.billedTotal || 0)}</td>
                  <td class="val" style="color:#0369a1;">₹${formatINR(r.accounts?.accessoriesSales || 0)}</td>
                  <td class="val">₹${formatINR(r.accounts?.upi || 0)}</td>
                  <td class="val">₹${formatINR(r.accounts?.cash || 0)}</td>
                  <td class="val">₹${formatINR(r.accounts?.bank || 0)}</td>
                  <td class="val" style="color:#b91c1c;">₹${formatINR(r.accounts?.pendingDue || 0)}</td>
                </tr>
              </tbody>
            </table>
            ${r.accounts?.notes ? `<div class="note-box"><strong>Expenses / Distributor Payments / RMA Updates:</strong> ${escapeHtml(r.accounts.notes)}</div>` : ""}
          ` : ""}

          ${(r.highlights || r.blockers) ? `
            <div class="sec-title" style="background:#f1f5f9; color:#0f172a; border-left:4px solid #334155;">📋 Highlights &amp; Action Plan</div>
            <div class="note-box">
              ${r.highlights ? `<div style="margin-bottom:6px;"><strong>Key Highlights &amp; Achievements:</strong> ${escapeHtml(r.highlights)}</div>` : ""}
              ${r.blockers ? `<div><strong>Stock Requests / Pending Blockers / Next Plan:</strong> ${escapeHtml(r.blockers)}</div>` : ""}
            </div>
          ` : ""}

          <div class="signs">
            <div>___________________________<br/>Submitted By (${escapeHtml(r.staffName)})</div>
            <div style="text-align:right;">___________________________<br/>Verified By Admin (Media Faktory)</div>
          </div>
          <script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };<\/script>
        </body>
        </html>
      `);
      win.document.close();
    }
// ... existing code ...
            ${showSales ? `
              <div class="bg-[#0f172a] border border-emerald-500/25 rounded-xl p-2.5">
                <div class="text-[10px] font-bold text-emerald-300 uppercase mb-1">📈 Sales</div>
                <div class="text-[11px] text-slate-200 font-mono">
                  Enquiries Received: <strong class="text-amber-300">${r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0}</strong> | Attended: <strong>${r.sales?.enquiries || 0}</strong> | Follow-ups: <strong>${r.sales?.followups || 0}</strong> | Quotes: <strong class="text-cyan-300">${r.sales?.quotesCount || 0} (₹${formatINR(r.sales?.quotedVal || 0)})</strong> | Won: <strong class="text-emerald-300">${r.sales?.wonCount || 0} (₹${formatINR(r.sales?.wonVal || 0)})</strong>
                </div>
                ${r.sales?.notes ? `<div class="text-[11px] text-slate-400 mt-1">${escapeHtml(r.sales.notes)}</div>` : ""}
              </div>
            ` : ""}
// ... existing code ...
            <div class="flex items-center justify-between pt-2 border-t border-[#334155]">
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="loadSavedReportIntoForm('${r.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#0f172a] hover:bg-slate-800 text-slate-200 border border-[#334155] cursor-pointer">
                  ✏️ Edit
                </button>
                <button type="button" onclick="downloadSavedStaffReportPDF('${r.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer" title="Save or Print Report as PDF">
                  📄 PDF
                </button>
                <button type="button" onclick="copySavedStaffReportWhatsApp('${r.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 cursor-pointer">
                  📲 Copy WA
                </button>
              </div>
              ${delBtn}
            </div>
// ... existing code ...