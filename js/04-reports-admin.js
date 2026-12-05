// =========================================================================
    // 8B. STAFF DAILY, WEEKLY & MONTHLY REPORTING PLATFORM
    // =========================================================================
    function setReportFrequency(freq) {
      state.reportFreq = freq;
      document.querySelectorAll(".rep-freq-btn").forEach(btn => {
        btn.className = "rep-freq-btn px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer";
      });
      const activeBtn = document.getElementById(`repFreqBtn_${freq}`);
      if (activeBtn) {
        activeBtn.className = "rep-freq-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white shadow transition cursor-pointer";
      }

      const dateInp = document.getElementById("repDateInput");
      const monthInp = document.getElementById("repMonthInput");
      const dateLbl = document.getElementById("repDateFieldLabel");
      const attRow = document.getElementById("repAttendanceRow");
      const formTitle = document.getElementById("repFormHeaderTitle");
      const hlLbl = document.getElementById("repHighlightsLabel");
      const blkLbl = document.getElementById("repBlockersLabel");

      if (freq === "daily") {
        dateLbl.textContent = "Report Date";
        dateInp.classList.remove("hidden");
        monthInp.classList.add("hidden");
        if (!dateInp.value) dateInp.value = getTodayIsoLocal();
        formTitle.innerHTML = `<span class="w-2 h-2 rounded-full bg-rose-400"></span> Daily Operations Report`;
        hlLbl.textContent = "Key Highlights & Wins Today";
        blkLbl.textContent = "Stock Needed / Tomorrow's Priority Follow-Ups";
      } else if (freq === "weekly") {
        dateLbl.textContent = "Week Reference Date (Any day in week)";
        dateInp.classList.remove("hidden");
        monthInp.classList.add("hidden");
        if (!dateInp.value) dateInp.value = getTodayIsoLocal();
        formTitle.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400"></span> Weekly Summary Report (Auto-Aggregated)`;
        hlLbl.textContent = "Biggest Win & Highlight of This Week";
        blkLbl.textContent = "Fast-Moving / Out-of-Stock Items & Next Week Plan";
      } else {
        dateLbl.textContent = "Report Month";
        dateInp.classList.add("hidden");
        monthInp.classList.remove("hidden");
        if (!monthInp.value) monthInp.value = getTodayIsoLocal().slice(0, 7);
        formTitle.innerHTML = `<span class="w-2 h-2 rounded-full bg-cyan-400"></span> Monthly Performance Summary`;
        hlLbl.textContent = "Top Performing Category & Key Monthly Achievement";
        blkLbl.textContent = "Key Bottlenecks & Target Plan for Next Month";
      }

      updateReportPeriodBadge();
      autoFillReportFromSuite(true);
    }

    function getActiveReportPeriodKey() {
      if (state.reportFreq === "monthly") {
        return document.getElementById("repMonthInput").value || getTodayIsoLocal().slice(0, 7);
      }
      const d = document.getElementById("repDateInput").value || getTodayIsoLocal();
      if (state.reportFreq === "weekly") {
        return getISOWeekMeta(d).weekKey;
      }
      return d;
    }

    function updateReportPeriodBadge() {
      const badge = document.getElementById("repPeriodBadge");
      if (!badge) return;
      const key = getActiveReportPeriodKey();
      badge.textContent = state.reportFreq === "daily"
        ? formatSheetDate(key)
        : (state.reportFreq === "weekly" ? `${key} (Weekly)` : `${key} (Monthly)`);
    }

    function onReportStaffOrPeriodChanged() {
      updateReportPeriodBadge();
      applyReportModuleVisibility();
      autoFillReportFromSuite(true);
    }

    function applyReportModuleVisibility() {
      const selectedStaffName = document.getElementById("repStaffSelect")?.value || (currentUser ? currentUser.displayName : "");
      const matchedUser = getActiveUsersList().find(u => u.displayName === selectedStaffName);
      let scope = matchedUser ? (matchedUser.reportScope || "SALES") : "SALES";

      if (isAdminUser()) {
        const overrideVal = document.getElementById("repModuleOverrideSelect")?.value || "ALL";
        scope = overrideVal;
      }

      const subEl = document.getElementById("repRoleScopeSubtitle");
      if (subEl) {
        subEl.textContent = `Active Modules for ${selectedStaffName}: ${REPORT_SCOPE_LABELS[scope] || scope}`;
      }

      const salesBox = document.getElementById("repModule_sales");
      const serviceBox = document.getElementById("repModule_service");
      const accountsBox = document.getElementById("repModule_accounts");

      const showSales = scope === "ALL" || scope === "SALES" || scope === "SALES_SERVICE";
      const showService = scope === "ALL" || scope === "SERVICE" || scope === "SALES_SERVICE";
      const showAccounts = scope === "ALL" || scope === "ACCOUNTS";

      if (salesBox) salesBox.classList.toggle("hidden", !showSales);
      if (serviceBox) serviceBox.classList.toggle("hidden", !showService);
      if (accountsBox) accountsBox.classList.toggle("hidden", !showAccounts);
    }

    function autoFillReportFromSuite(silent = false) {
      const staffName = document.getElementById("repStaffSelect")?.value || (currentUser ? currentUser.displayName : "");
      const freq = state.reportFreq;
      const periodKey = getActiveReportPeriodKey();

      const matchesDatePeriod = (isoStr) => {
        if (!isoStr) return false;
        if (freq === "daily") return isoStr === periodKey;
        if (freq === "weekly") return getISOWeekMeta(isoStr).weekKey === periodKey;
        if (freq === "monthly") return isoStr.slice(0, 7) === periodKey;
        return false;
      };

      // Check if an existing report for this staff + freq + period exists
      const existingRep = state.staffReports.find(r =>
        r.staffName === staffName && r.frequency === freq && r.periodKey === periodKey
      );

      if (existingRep) {
        document.getElementById("repEditId").value = existingRep.id;
        if (document.getElementById("repSalesEnquiriesReceived")) document.getElementById("repSalesEnquiriesReceived").value = existingRep.sales?.enquiriesReceived ?? existingRep.sales?.enquiries ?? 0;
        document.getElementById("repSalesEnquiries").value = existingRep.sales?.enquiries ?? 0;
        document.getElementById("repSalesFollowups").value = existingRep.sales?.followups ?? 0;
        document.getElementById("repSalesQuotesCount").value = existingRep.sales?.quotesCount ?? 0;
        document.getElementById("repSalesWonCount").value = existingRep.sales?.wonCount ?? 0;
        document.getElementById("repSalesQuotedVal").value = existingRep.sales?.quotedVal ?? 0;
        document.getElementById("repSalesWonVal").value = existingRep.sales?.wonVal ?? 0;
        document.getElementById("repSalesNotes").value = existingRep.sales?.notes || "";

        document.getElementById("repSrvCompleted").value = existingRep.service?.completed ?? 0;
        document.getElementById("repSrvBuildsQc").value = existingRep.service?.buildsQc ?? 0;
        document.getElementById("repSrvOnsite").value = existingRep.service?.onsite ?? 0;
        document.getElementById("repSrvPending").value = existingRep.service?.pending ?? 0;
        document.getElementById("repSrvCollected").value = existingRep.service?.collected ?? 0;
        document.getElementById("repSrvNotes").value = existingRep.service?.notes || "";

        document.getElementById("repAccInvoicesCount").value = existingRep.accounts?.invoicesCount ?? 0;
        document.getElementById("repAccBilledTotal").value = existingRep.accounts?.billedTotal ?? 0;
        document.getElementById("repAccAccessoriesSales").value = existingRep.accounts?.accessoriesSales ?? 0;
        document.getElementById("repAccUpi").value = existingRep.accounts?.upi ?? 0;
        document.getElementById("repAccCash").value = existingRep.accounts?.cash ?? 0;
        document.getElementById("repAccBank").value = existingRep.accounts?.bank ?? 0;
        document.getElementById("repAccPendingDue").value = existingRep.accounts?.pendingDue ?? 0;
        document.getElementById("repAccNotes").value = existingRep.accounts?.notes || "";

        document.getElementById("repHighlightsInput").value = existingRep.highlights || "";
        document.getElementById("repBlockersInput").value = existingRep.blockers || "";
        if (!silent) showToast(`Loaded existing ${freq} report for ${staffName}!`, "emerald");
        return;
      }

      document.getElementById("repEditId").value = "";

      // For Weekly or Monthly, first aggregate submitted Daily Reports for that staff & period
      const matchingDailyReports = freq !== "daily"
        ? state.staffReports.filter(r => r.staffName === staffName && r.frequency === "daily" && matchesDatePeriod(r.periodKey))
        : [];

      if (matchingDailyReports.length > 0) {
        const sumField = (section, key) => matchingDailyReports.reduce((s, r) => s + (Number(r[section]?.[key]) || 0), 0);
        if (document.getElementById("repSalesEnquiriesReceived")) document.getElementById("repSalesEnquiriesReceived").value = sumField("sales", "enquiriesReceived");
        document.getElementById("repSalesEnquiries").value = sumField("sales", "enquiries");
        document.getElementById("repSalesFollowups").value = sumField("sales", "followups");
        document.getElementById("repSalesQuotesCount").value = sumField("sales", "quotesCount");
        document.getElementById("repSalesWonCount").value = sumField("sales", "wonCount");
        document.getElementById("repSalesQuotedVal").value = sumField("sales", "quotedVal");
        document.getElementById("repSalesWonVal").value = sumField("sales", "wonVal");

        document.getElementById("repSrvCompleted").value = sumField("service", "completed");
        document.getElementById("repSrvBuildsQc").value = sumField("service", "buildsQc");
        document.getElementById("repSrvOnsite").value = sumField("service", "onsite");
        document.getElementById("repSrvCollected").value = sumField("service", "collected");

        document.getElementById("repAccInvoicesCount").value = sumField("accounts", "invoicesCount");
        document.getElementById("repAccBilledTotal").value = sumField("accounts", "billedTotal");
        document.getElementById("repAccAccessoriesSales").value = sumField("accounts", "accessoriesSales");
        document.getElementById("repAccUpi").value = sumField("accounts", "upi");
        document.getElementById("repAccCash").value = sumField("accounts", "cash");
        document.getElementById("repAccBank").value = sumField("accounts", "bank");

        if (!silent) showToast(`Aggregated ${matchingDailyReports.length} daily report(s) into ${freq} summary!`, "emerald");
        return;
      }

      // Otherwise pull directly from live suite records
      const staffEnqs = state.enquiries.filter(e =>
        String(e.owner || "").toLowerCase() === staffName.toLowerCase() && matchesDatePeriod(e.dateIso)
      );
      const staffQuotes = state.savedQuotes.filter(q =>
        String(q.createdBy || "").toLowerCase() === staffName.toLowerCase() && matchesDatePeriod(q.quoteDate)
      );
      const wonEnqs = staffEnqs.filter(e => e.status === "Won / Billed");
      const quotedVal = staffQuotes.reduce((s, q) => s + (Number(q.totalFinal) || 0), 0);

      const staffSrvs = state.serviceTickets.filter(t =>
        String(t.assignedTo || "").toLowerCase() === staffName.toLowerCase() && matchesDatePeriod(t.intakeDate)
      );
      const completedSrvs = staffSrvs.filter(t => t.status === "Delivered / Closed" || t.status === "Ready for Pickup");
      const onsiteSrvs = staffSrvs.filter(t => t.serviceType === "On-Site / Visiting Service");
      const pendingSrvs = state.serviceTickets.filter(t =>
        String(t.assignedTo || "").toLowerCase() === staffName.toLowerCase() && t.status !== "Delivered / Closed"
      );
      const srvCollected = staffSrvs.reduce((s, t) => s + (t.paymentStatus?.startsWith("Paid") ? (Number(t.chargeAmount) || 0) : (Number(t.advancePaid) || 0)), 0);

      const completedBuilds = state.buildOrders.filter(b =>
        String(b.assignedTech || "").toLowerCase() === staffName.toLowerCase() &&
        matchesDatePeriod(b.orderDate) &&
        (b.stage === "Stress-Tested & Ready for Delivery" || b.stage === "Delivered")
      );

      if (document.getElementById("repSalesEnquiriesReceived")) document.getElementById("repSalesEnquiriesReceived").value = staffEnqs.length;
      document.getElementById("repSalesEnquiries").value = staffEnqs.length;
      document.getElementById("repSalesFollowups").value = staffEnqs.filter(e => e.status === "Follow-Up" || e.status === "Quotation Given").length;
      document.getElementById("repSalesQuotesCount").value = staffQuotes.length;
      document.getElementById("repSalesWonCount").value = wonEnqs.length;
      document.getElementById("repSalesQuotedVal").value = quotedVal;
      document.getElementById("repSalesWonVal").value = 0;
      document.getElementById("repSalesNotes").value = "";

      document.getElementById("repSrvCompleted").value = completedSrvs.length;
      document.getElementById("repSrvBuildsQc").value = completedBuilds.length;
      document.getElementById("repSrvOnsite").value = onsiteSrvs.length;
      document.getElementById("repSrvPending").value = pendingSrvs.length;
      document.getElementById("repSrvCollected").value = srvCollected;
      document.getElementById("repSrvNotes").value = "";

      document.getElementById("repAccInvoicesCount").value = wonEnqs.length;
      document.getElementById("repAccBilledTotal").value = 0;
      document.getElementById("repAccAccessoriesSales").value = 0;
      document.getElementById("repAccUpi").value = 0;
      document.getElementById("repAccCash").value = 0;
      document.getElementById("repAccBank").value = 0;
      document.getElementById("repAccPendingDue").value = 0;
      document.getElementById("repAccNotes").value = "";

      document.getElementById("repHighlightsInput").value = "";
      document.getElementById("repBlockersInput").value = "";

      if (!silent) showToast(`⚡ Auto-filled ${freq} numbers from live suite activity!`, "emerald");
    }

    function buildReportObjectFromForm() {
      const staffName = document.getElementById("repStaffSelect").value || (currentUser ? currentUser.displayName : "Staff");
      const matchedUser = getActiveUsersList().find(u => u.displayName === staffName);
      let scope = matchedUser ? (matchedUser.reportScope || "SALES") : "SALES";
      if (isAdminUser()) {
        scope = document.getElementById("repModuleOverrideSelect")?.value || "ALL";
      }

      const periodKey = getActiveReportPeriodKey();
      return {
        id: document.getElementById("repEditId").value || ("rep_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
        frequency: state.reportFreq,
        periodKey,
        staffName,
        branch: document.getElementById("repBranchInput").value || "Calicut",
        attendance: document.getElementById("repAttendanceInput").value || "Full Day",
        reportScope: scope,
        sales: {
          enquiriesReceived: Number((document.getElementById("repSalesEnquiriesReceived")?.value || 0)) || 0,
          enquiries: Number(document.getElementById("repSalesEnquiries").value) || 0,
          followups: Number(document.getElementById("repSalesFollowups").value) || 0,
          quotesCount: Number(document.getElementById("repSalesQuotesCount").value) || 0,
          wonCount: Number(document.getElementById("repSalesWonCount").value) || 0,
          quotedVal: Number(document.getElementById("repSalesQuotedVal").value) || 0,
          wonVal: Number(document.getElementById("repSalesWonVal").value) || 0,
          notes: document.getElementById("repSalesNotes").value.trim()
        },
        service: {
          completed: Number(document.getElementById("repSrvCompleted").value) || 0,
          buildsQc: Number(document.getElementById("repSrvBuildsQc").value) || 0,
          onsite: Number(document.getElementById("repSrvOnsite").value) || 0,
          pending: Number(document.getElementById("repSrvPending").value) || 0,
          collected: Number(document.getElementById("repSrvCollected").value) || 0,
          notes: document.getElementById("repSrvNotes").value.trim()
        },
        accounts: {
          invoicesCount: Number(document.getElementById("repAccInvoicesCount").value) || 0,
          billedTotal: Number(document.getElementById("repAccBilledTotal").value) || 0,
          accessoriesSales: Number(document.getElementById("repAccAccessoriesSales").value) || 0,
          upi: Number(document.getElementById("repAccUpi").value) || 0,
          cash: Number(document.getElementById("repAccCash").value) || 0,
          bank: Number(document.getElementById("repAccBank").value) || 0,
          pendingDue: Number(document.getElementById("repAccPendingDue").value) || 0,
          notes: document.getElementById("repAccNotes").value.trim()
        },
        highlights: document.getElementById("repHighlightsInput").value.trim(),
        blockers: document.getElementById("repBlockersInput").value.trim(),
        submittedAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
        updatedAt: Date.now()
      };
    }

    function submitStaffReport() {
      const report = buildReportObjectFromForm();
      const idx = state.staffReports.findIndex(r =>
        r.id === report.id ||
        (r.staffName === report.staffName && r.frequency === report.frequency && r.periodKey === report.periodKey)
      );

      if (idx >= 0) {
        report.id = state.staffReports[idx].id;
        state.staffReports[idx] = report;
      } else {
        state.staffReports.unshift(report);
      }

      document.getElementById("repEditId").value = report.id;
      persistDatabaseToStorage();
      refreshAllViews();
      syncStaffReportToGoogleSheet(report);
      showToast(`✅ ${report.frequency.toUpperCase()} report saved for ${report.staffName} (${report.periodKey})!`, "emerald");
    }

    function formatStaffReportWhatsAppText(r) {
      const freqLabel = r.frequency === "daily" ? "DAILY REPORT" : (r.frequency === "weekly" ? "WEEKLY SUMMARY" : "MONTHLY SUMMARY");
      const lines = [
        `*Media Faktory — ${freqLabel}*`,
        `*Staff:* ${r.staffName} (${r.branch}) • *Period:* ${r.periodKey}`,
        r.frequency === "daily" ? `*Attendance:* ${r.attendance}` : null,
        ``
      ].filter(x => x !== null);

      const sc = r.reportScope || "ALL";
      if (sc === "ALL" || sc === "SALES" || sc === "SALES_SERVICE") {
        const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
        lines.push(`*📈 SALES:* ${recCount} Enquiries Received | ${r.sales.enquiries} Attended | ${r.sales.followups} Follow-ups | ${r.sales.quotesCount} Quotes (₹${formatINR(r.sales.quotedVal)}) | ${r.sales.wonCount} Won (₹${formatINR(r.sales.wonVal)})`);
        if (r.sales.notes) lines.push(`_Sales Note:_ ${r.sales.notes}`);
      }
      if (sc === "ALL" || sc === "SERVICE" || sc === "SALES_SERVICE") {
        lines.push(`*🛠️ SERVICE:* ${r.service.completed} Repairs | ${r.service.buildsQc} PC Builds/QC | ${r.service.onsite} On-Site | ${r.service.pending} Pending | Collected: ₹${formatINR(r.service.collected)}`);
        if (r.service.notes) lines.push(`_Service Note:_ ${r.service.notes}`);
      }
      if (sc === "ALL" || sc === "ACCOUNTS") {
        lines.push(`*🧾 ACCOUNTS & ACCESSORIES:* ${r.accounts.invoicesCount} Bills (₹${formatINR(r.accounts.billedTotal)}) | Ready Accessories: ₹${formatINR(r.accounts.accessoriesSales)} | UPI: ₹${formatINR(r.accounts.upi)} | Cash: ₹${formatINR(r.accounts.cash)} | Bank: ₹${formatINR(r.accounts.bank)} | Pending Due: ₹${formatINR(r.accounts.pendingDue)}`);
        if (r.accounts.notes) lines.push(`_Accounts/RMA Note:_ ${r.accounts.notes}`);
      }
      if (r.highlights) {
        lines.push(``);
        lines.push(`*Highlights:* ${r.highlights}`);
      }
      if (r.blockers) {
        lines.push(`*Stock / Next Plan:* ${r.blockers}`);
      }
      return lines.join("\n");
    }

    function copyCurrentDraftReportWhatsApp() {
      const draft = buildReportObjectFromForm();
      copyTextToClipboard(formatStaffReportWhatsAppText(draft), "Draft report formatted & copied for WhatsApp!");
    }

    function copySavedStaffReportWhatsApp(repId) {
      const r = state.staffReports.find(x => x.id === repId);
      if (!r) return;
      copyTextToClipboard(formatStaffReportWhatsAppText(r), `Copied ${r.staffName}'s ${r.frequency} report for WhatsApp!`);
    }

    
    function openStaffReportViewModal(repId) {
      const r = state.staffReports.find(x => x.id === repId);
      if (!r) return;
      const sc = r.reportScope || "ALL";
      const showSales = sc === "ALL" || sc === "SALES" || sc === "SALES_SERVICE";
      const showService = sc === "ALL" || sc === "SERVICE" || sc === "SALES_SERVICE";
      const showAccounts = sc === "ALL" || sc === "ACCOUNTS";
      const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
      const freqLabel = r.frequency === "daily" ? "Daily Operations Report" : (r.frequency === "weekly" ? "Weekly Summary Report" : "Monthly Performance Report");

      document.getElementById("srvViewFreqBadge").textContent = String(r.frequency || "DAILY").toUpperCase();
      document.getElementById("srvViewTitle").textContent = `${r.staffName} — ${freqLabel}`;
      document.getElementById("srvViewSubMeta").textContent = [`Branch: ${r.branch || "Calicut"}`, `Period: ${r.periodKey}`, r.frequency === "daily" ? `Shift: ${r.attendance || "Full Day"}` : "", r.submittedAt ? `Submitted: ${r.submittedAt}` : ""].filter(Boolean).join(" • ");

      document.getElementById("srvViewBodyContainer").innerHTML = `
        ${showSales ? `
          <div class="bg-[#0f172a] border border-emerald-500/35 rounded-xl p-3.5 space-y-2.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-300">📈 Sales Activity Summary</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div class="bg-[#1e293b] rounded-lg p-2 border border-amber-500/35"><div class="text-[10px] text-amber-300">Enquiries Received</div><div class="text-sm font-mono font-extrabold text-amber-200">${recCount}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Enquiries Attended</div><div class="text-sm font-mono font-bold text-white">${r.sales?.enquiries || 0}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Follow-Ups Done</div><div class="text-sm font-mono font-bold text-white">${r.sales?.followups || 0}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Quotes Sent</div><div class="text-sm font-mono font-bold text-cyan-300">${r.sales?.quotesCount || 0}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155] sm:col-span-2"><div class="text-[10px] text-slate-400">Total Quoted Value</div><div class="text-sm font-mono font-bold text-white">₹${formatINR(r.sales?.quotedVal || 0)}</div></div>
              <div class="bg-emerald-950/50 rounded-lg p-2 border border-emerald-500/40 sm:col-span-2"><div class="text-[10px] text-emerald-300">Deals Won (${r.sales?.wonCount || 0})</div><div class="text-sm font-mono font-extrabold text-emerald-300">₹${formatINR(r.sales?.wonVal || 0)}</div></div>
            </div>
            ${r.sales?.notes ? `<div class="p-2 rounded-lg bg-[#1e293b] text-slate-300"><strong class="text-white">Notes:</strong> ${escapeHtml(r.sales.notes)}</div>` : ""}
          </div>
        ` : ""}
        ${showService ? `
          <div class="bg-[#0f172a] border border-purple-500/35 rounded-xl p-3.5 space-y-2.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-purple-300">🛠️ Service &amp; Technical Summary</div>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Repairs Done</div><div class="text-sm font-mono font-bold text-white">${r.service?.completed || 0}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">PC Builds / QC</div><div class="text-sm font-mono font-bold text-sky-300">${r.service?.buildsQc || 0}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">On-Site Visits</div><div class="text-sm font-mono font-bold text-indigo-300">${r.service?.onsite || 0}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Pending Bench</div><div class="text-sm font-mono font-bold text-amber-300">${r.service?.pending || 0}</div></div>
              <div class="bg-emerald-950/50 rounded-lg p-2 border border-emerald-500/40"><div class="text-[10px] text-emerald-300">Collected</div><div class="text-sm font-mono font-bold text-emerald-300">₹${formatINR(r.service?.collected || 0)}</div></div>
            </div>
            ${r.service?.notes ? `<div class="p-2 rounded-lg bg-[#1e293b] text-slate-300"><strong class="text-white">Notes:</strong> ${escapeHtml(r.service.notes)}</div>` : ""}
          </div>
        ` : ""}
        ${showAccounts ? `
          <div class="bg-[#0f172a] border border-amber-500/35 rounded-xl p-3.5 space-y-2.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-amber-300">🧾 Accounts, Billing &amp; Ready Accessories</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Invoices Raised</div><div class="text-sm font-mono font-bold text-white">${r.accounts?.invoicesCount || 0}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Total Billed</div><div class="text-sm font-mono font-bold text-amber-300">₹${formatINR(r.accounts?.billedTotal || 0)}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Ready Accessories</div><div class="text-sm font-mono font-bold text-cyan-300">₹${formatINR(r.accounts?.accessoriesSales || 0)}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-red-500/35"><div class="text-[10px] text-red-300">Pending Credit Due</div><div class="text-sm font-mono font-bold text-red-300">₹${formatINR(r.accounts?.pendingDue || 0)}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">UPI / QR</div><div class="text-sm font-mono font-bold text-emerald-300">₹${formatINR(r.accounts?.upi || 0)}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155]"><div class="text-[10px] text-slate-400">Cash</div><div class="text-sm font-mono font-bold text-emerald-300">₹${formatINR(r.accounts?.cash || 0)}</div></div>
              <div class="bg-[#1e293b] rounded-lg p-2 border border-[#334155] sm:col-span-2"><div class="text-[10px] text-slate-400">Bank / NEFT / Card</div><div class="text-sm font-mono font-bold text-emerald-300">₹${formatINR(r.accounts?.bank || 0)}</div></div>
            </div>
            ${r.accounts?.notes ? `<div class="p-2 rounded-lg bg-[#1e293b] text-slate-300"><strong class="text-white">Notes:</strong> ${escapeHtml(r.accounts.notes)}</div>` : ""}
          </div>
        ` : ""}
        ${(r.highlights || r.blockers) ? `
          <div class="bg-[#0f172a] border border-[#334155] rounded-xl p-3.5 space-y-1.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-300">📋 Highlights &amp; Action Plan</div>
            ${r.highlights ? `<div class="text-slate-200"><strong class="text-white">Highlights:</strong> ${escapeHtml(r.highlights)}</div>` : ""}
            ${r.blockers ? `<div class="text-slate-200"><strong class="text-amber-300">Stock / Blockers / Next Plan:</strong> ${escapeHtml(r.blockers)}</div>` : ""}
          </div>
        ` : ""}
      `;

      document.getElementById("srvViewFooterActions").innerHTML = `
        <button type="button" onclick="closeModal('staffReportViewModal')" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1e293b] hover:bg-slate-700 text-slate-300 border border-[#334155] cursor-pointer">Close</button>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="copySavedStaffReportWhatsApp('${r.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 cursor-pointer">📲 Copy WA</button>
          <button type="button" onclick="downloadSavedStaffReportPDF('${r.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer">📄 Save / Print PDF</button>
          <button type="button" onclick="closeModal('staffReportViewModal'); loadSavedReportIntoForm('${r.id}');" class="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer">✏️ Edit Report</button>
        </div>
      `;
      openModal("staffReportViewModal");
    }

    function downloadCurrentDraftReportPDF() {
      try {
        const draft = buildReportObjectFromForm();
        exportStaffReportPDF(draft);
      } catch (err) {
        console.error("Draft Report PDF Error:", err);
        showToast("Could not generate draft report PDF.", "amber");
      }
    }

    function downloadSavedStaffReportPDF(repId) {
      const r = state.staffReports.find(x => x.id === repId);
      if (!r) return;
      exportStaffReportPDF(r);
    }

    function buildStaffReportPrintableHtml(r) {
      const freqLabel = r.frequency === "daily"
        ? "Daily Operations Report"
        : (r.frequency === "weekly" ? "Weekly Summary Report" : "Monthly Performance Report");
      const sc = r.reportScope || "ALL";
      const showSales = sc === "ALL" || sc === "SALES" || sc === "SALES_SERVICE";
      const showService = sc === "ALL" || sc === "SERVICE" || sc === "SALES_SERVICE";
      const showAccounts = sc === "ALL" || sc === "ACCOUNTS";
      const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
      return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Media_Faktory_${escapeHtml(r.staffName)}_${escapeHtml(r.frequency)}_${escapeHtml(r.periodKey)}_Report</title><style>
        * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body { font-family: "Inter", -apple-system, sans-serif; color: #0f172a; padding: 24px; margin: 0; background: #fff; }
        .no-print { display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px dashed #cbd5e1; }
        .print-btn { background: #0284c7; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 13px; }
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
        @media print { .no-print { display: none !important; } body { padding: 8px; } }
      </style></head><body>
        <div class="no-print"><button class="print-btn" onclick="window.print()">🖨️ Print / Save as PDF</button></div>
        <div class="hdr">
          <div><h2 style="margin:0; font-size:20px;">Media Faktory — ${escapeHtml(freqLabel)}</h2><p style="margin:4px 0 0; font-size:12px; color:#475569;">VV Building, Calicut | Kochi • 📞 9446242476 / 9446242404 • GSTIN: 32CWPPA4910C1Z3</p></div>
          <div style="text-align:right;"><div class="badge">${escapeHtml(r.frequency)} REPORT</div><p style="margin:6px 0 0; font-size:11.5px; color:#475569;">Generated: <strong>${escapeHtml(r.submittedAt || new Date().toLocaleString("en-IN"))}</strong></p></div>
        </div>
        <div class="meta-grid">
          <div><span>Staff Member</span><strong>${escapeHtml(r.staffName)}</strong></div>
          <div><span>Branch</span><strong>${escapeHtml(r.branch)}</strong></div>
          <div><span>Report Period</span><strong style="font-family:monospace;">${escapeHtml(r.periodKey)}</strong></div>
          <div><span>Shift / Scope</span><strong>${escapeHtml(r.frequency === "daily" ? r.attendance : (REPORT_SCOPE_LABELS[sc] || sc))}</strong></div>
        </div>
        ${showSales ? `<div class="sec-title" style="background:#ecfdf5; color:#065f46; border-left:4px solid #10b981;">📈 Sales Activity Summary</div><table><thead><tr><th>Enquiries Received</th><th>Enquiries Attended</th><th>Follow-Ups Done</th><th>Quotes Sent</th><th>Quoted Value</th><th>Deals Won</th><th>Won Value</th></tr></thead><tbody><tr><td class="val" style="color:#b45309;">${recCount}</td><td class="val">${r.sales?.enquiries || 0}</td><td class="val">${r.sales?.followups || 0}</td><td class="val">${r.sales?.quotesCount || 0}</td><td class="val">₹${formatINR(r.sales?.quotedVal || 0)}</td><td class="val" style="color:#047857;">${r.sales?.wonCount || 0}</td><td class="val" style="color:#047857;">₹${formatINR(r.sales?.wonVal || 0)}</td></tr></tbody></table>${r.sales?.notes ? `<div class="note-box"><strong>Hot Leads / Lost-Lead Notes:</strong> ${escapeHtml(r.sales.notes)}</div>` : ""}` : ""}
        ${showService ? `<div class="sec-title" style="background:#f3e8ff; color:#6b21a8; border-left:4px solid #9333ea;">🛠️ Service &amp; Technical Summary</div><table><thead><tr><th>Repairs Completed</th><th>PC Builds / QC Done</th><th>On-Site Visits</th><th>Pending on Bench</th><th>Service Collected</th></tr></thead><tbody><tr><td class="val">${r.service?.completed || 0}</td><td class="val">${r.service?.buildsQc || 0}</td><td class="val">${r.service?.onsite || 0}</td><td class="val" style="color:#b45309;">${r.service?.pending || 0}</td><td class="val" style="color:#047857;">₹${formatINR(r.service?.collected || 0)}</td></tr></tbody></table>${r.service?.notes ? `<div class="note-box"><strong>On-Site Locations / Spares Needed:</strong> ${escapeHtml(r.service.notes)}</div>` : ""}` : ""}
        ${showAccounts ? `<div class="sec-title" style="background:#fffbeb; color:#92400e; border-left:4px solid #f59e0b;">🧾 Accounts, Billing &amp; Ready-to-Sale Accessories</div><table><thead><tr><th>Invoices (#)</th><th>Total Billed</th><th>Ready Accessories</th><th>UPI / QR</th><th>Cash</th><th>Bank / Card</th><th>Pending Due</th></tr></thead><tbody><tr><td class="val">${r.accounts?.invoicesCount || 0}</td><td class="val">₹${formatINR(r.accounts?.billedTotal || 0)}</td><td class="val" style="color:#0369a1;">₹${formatINR(r.accounts?.accessoriesSales || 0)}</td><td class="val">₹${formatINR(r.accounts?.upi || 0)}</td><td class="val">₹${formatINR(r.accounts?.cash || 0)}</td><td class="val">₹${formatINR(r.accounts?.bank || 0)}</td><td class="val" style="color:#b91c1c;">₹${formatINR(r.accounts?.pendingDue || 0)}</td></tr></tbody></table>${r.accounts?.notes ? `<div class="note-box"><strong>Expenses / Distributor Payments / RMA Updates:</strong> ${escapeHtml(r.accounts.notes)}</div>` : ""}` : ""}
        ${(r.highlights || r.blockers) ? `<div class="sec-title" style="background:#f1f5f9; color:#0f172a; border-left:4px solid #334155;">📋 Highlights &amp; Action Plan</div><div class="note-box">${r.highlights ? `<div style="margin-bottom:6px;"><strong>Key Highlights &amp; Achievements:</strong> ${escapeHtml(r.highlights)}</div>` : ""}${r.blockers ? `<div><strong>Stock Requests / Pending Blockers / Next Plan:</strong> ${escapeHtml(r.blockers)}</div>` : ""}</div>` : ""}
        <div class="signs"><div>___________________________<br/>Submitted By (${escapeHtml(r.staffName)})</div><div style="text-align:right;">___________________________<br/>Verified By Admin (Media Faktory)</div></div>
      </body></html>`;
    }

    function exportStaffReportPDF(r) {
      const htmlDoc = buildStaffReportPrintableHtml(r);
      const win = window.open("", "_blank");
      if (win) {
        win.document.open();
        win.document.write(htmlDoc);
        win.document.close();
        setTimeout(() => { try { win.focus(); win.print(); } catch {} }, 350);
        return;
      }
      // Fallback hidden iframe if pop-ups are blocked
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);
      iframe.contentDocument.open();
      iframe.contentDocument.write(htmlDoc);
      iframe.contentDocument.close();
      setTimeout(() => {
        try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch {}
        setTimeout(() => iframe.remove(), 2000);
      }, 350);
    }

    function loadSavedReportIntoForm(repId) {
      const r = state.staffReports.find(x => x.id === repId);
      if (!r) return;
      if (!isAdminUser() && currentUser && r.staffName !== currentUser.displayName) {
        showToast("You can only edit your own submitted reports.", "amber");
        return;
      }
      document.getElementById("repStaffSelect").value = r.staffName;
      document.getElementById("repBranchInput").value = r.branch || "Calicut";
      document.getElementById("repAttendanceInput").value = r.attendance || "Full Day";
      if (r.frequency === "monthly") {
        document.getElementById("repMonthInput").value = r.periodKey;
      } else if (r.frequency === "daily") {
        document.getElementById("repDateInput").value = r.periodKey;
      }
      setReportFrequency(r.frequency);
      showToast(`Loaded ${r.staffName}'s ${r.frequency} report for editing.`, "emerald");
    }

    function deleteStaffReport(repId) {
      // V471_DELETE_STAFF_REPORT_SYNC
      if (!isAdminUser()) { showToast("Only Admin (Ashwin) can delete submitted reports.", "amber"); return; }
      recordDeletedId(repId);
      state.staffReports = state.staffReports.filter(r => r.id !== repId);
      saveLocalOnly();
      refreshAllViews();
      if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud();
      if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("REPORTS", repId);
      showToast("Report deleted from App, Cloud & Sheet.", "amber");
    }

    function renderStaffReportsList() {
      const container = document.getElementById("staffReportsFeedContainer");
      if (!container) return;

      const freqFilter = document.getElementById("repFilterFreq")?.value || "ALL";
      const staffFilter = document.getElementById("repFilterStaff")?.value || "ALL";
      const branchFilter = document.getElementById("repFilterBranch")?.value || "ALL";

      const filtered = state.staffReports.filter(r => {
        if (freqFilter !== "ALL" && r.frequency !== freqFilter) return false;
        if (staffFilter !== "ALL" && r.staffName !== staffFilter) return false;
        if (branchFilter !== "ALL" && r.branch !== branchFilter) return false;
        return true;
      });

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="bg-[#1e293b] border border-dashed border-[#334155] rounded-2xl p-10 text-center">
            <p class="text-sm font-semibold text-slate-300 mb-1">No Staff Reports submitted for this filter yet.</p>
            <p class="text-xs text-slate-400">Click <strong class="text-cyan-300">⚡ Auto-Fill from Live Suite</strong> on the left and submit your Daily, Weekly, or Monthly report.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = filtered.slice(0, 40).map(r => {
        const freqBadge = r.frequency === "daily"
          ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
          : (r.frequency === "weekly" ? "bg-amber-500/20 text-amber-300 border-amber-500/40" : "bg-cyan-500/20 text-cyan-300 border-cyan-500/40");

        const sc = r.reportScope || "ALL";
        const showSales = sc === "ALL" || sc === "SALES" || sc === "SALES_SERVICE";
        const showService = sc === "ALL" || sc === "SERVICE" || sc === "SALES_SERVICE";
        const showAccounts = sc === "ALL" || sc === "ACCOUNTS";

        const delBtn = isAdminUser()
          ? `<button type="button" onclick="deleteStaffReport('${r.id}')" class="p-1.5 rounded-lg bg-[#0f172a] hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer" title="Delete Report (Admin)">✕</button>`
          : "";

        return `
          <div class="perf-card bg-[#1e293b] border border-[#334155] hover:border-rose-500/40 rounded-2xl p-4 shadow-lg transition space-y-2.5 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#334155]">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${freqBadge}">${escapeHtml(r.frequency)}</span>
                <span class="text-sm font-bold text-white">${escapeHtml(r.staffName)}</span>
                <span class="text-[11px] font-mono text-slate-300 bg-[#0f172a] px-2 py-0.5 rounded border border-[#334155]">${escapeHtml(r.periodKey)}</span>
                <span class="text-[11px] text-slate-400">• ${escapeHtml(r.branch)}</span>
              </div>
              <span class="text-[10px] text-slate-400">${escapeHtml(r.submittedAt || "")}</span>
            </div>

            ${showSales ? `
              <div class="bg-[#0f172a] border border-emerald-500/25 rounded-xl p-2.5">
                <div class="text-[10px] font-bold text-emerald-300 uppercase mb-1">📈 Sales</div>
                <div class="text-[11px] text-slate-200 font-mono">
                  Enquiries Received: <strong class="text-amber-300">${r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0}</strong> | Attended: <strong>${r.sales?.enquiries || 0}</strong> | Follow-ups: <strong>${r.sales?.followups || 0}</strong> | Quotes: <strong class="text-cyan-300">${r.sales?.quotesCount || 0} (₹${formatINR(r.sales?.quotedVal || 0)})</strong> | Won: <strong class="text-emerald-300">${r.sales?.wonCount || 0} (₹${formatINR(r.sales?.wonVal || 0)})</strong>
                </div>
                ${r.sales?.notes ? `<div class="text-[11px] text-slate-400 mt-1">${escapeHtml(r.sales.notes)}</div>` : ""}
              </div>
            ` : ""}

            ${showService ? `
              <div class="bg-[#0f172a] border border-purple-500/25 rounded-xl p-2.5">
                <div class="text-[10px] font-bold text-purple-300 uppercase mb-1">🛠️ Service &amp; Technical</div>
                <div class="text-[11px] text-slate-200 font-mono">
                  Repairs Done: <strong>${r.service?.completed || 0}</strong> | Builds/QC: <strong class="text-sky-300">${r.service?.buildsQc || 0}</strong> | On-Site: <strong>${r.service?.onsite || 0}</strong> | Pending: <strong class="text-amber-300">${r.service?.pending || 0}</strong> | Collected: <strong class="text-emerald-300">₹${formatINR(r.service?.collected || 0)}</strong>
                </div>
                ${r.service?.notes ? `<div class="text-[11px] text-slate-400 mt-1">${escapeHtml(r.service.notes)}</div>` : ""}
              </div>
            ` : ""}

            ${showAccounts ? `
              <div class="bg-[#0f172a] border border-amber-500/25 rounded-xl p-2.5">
                <div class="text-[10px] font-bold text-amber-300 uppercase mb-1">🧾 Accounts &amp; Ready Accessories</div>
                <div class="text-[11px] text-slate-200 font-mono">
                  Bills: <strong>${r.accounts?.invoicesCount || 0} (₹${formatINR(r.accounts?.billedTotal || 0)})</strong> | Ready Accessories: <strong class="text-cyan-300">₹${formatINR(r.accounts?.accessoriesSales || 0)}</strong> | UPI: ₹${formatINR(r.accounts?.upi || 0)} | Cash: ₹${formatINR(r.accounts?.cash || 0)} | Bank: ₹${formatINR(r.accounts?.bank || 0)} | Due: <strong class="text-red-300">₹${formatINR(r.accounts?.pendingDue || 0)}</strong>
                </div>
                ${r.accounts?.notes ? `<div class="text-[11px] text-slate-400 mt-1">${escapeHtml(r.accounts.notes)}</div>` : ""}
              </div>
            ` : ""}

            ${(r.highlights || r.blockers) ? `
              <div class="text-[11px] text-slate-300 space-y-0.5 px-1">
                ${r.highlights ? `<div><strong class="text-white">Highlights:</strong> ${escapeHtml(r.highlights)}</div>` : ""}
                ${r.blockers ? `<div><strong class="text-amber-300">Stock / Next Plan:</strong> ${escapeHtml(r.blockers)}</div>` : ""}
              </div>
            ` : ""}

            <div class="flex items-center justify-between pt-2 border-t border-[#334155]">
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="openStaffReportViewModal('${r.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-500/40 cursor-pointer" title="View full report details">👁️ View</button>
                <button type="button" onclick="downloadSavedStaffReportPDF('${r.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 border border-sky-500/45 cursor-pointer">📄 PDF</button>
                <button type="button" onclick="loadSavedReportIntoForm('${r.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#0f172a] hover:bg-slate-800 text-slate-200 border border-[#334155] cursor-pointer">
                  ✏️ Edit
                </button>
                <button type="button" onclick="copySavedStaffReportWhatsApp('${r.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 cursor-pointer">
                  📲 Copy WA
                </button>
              </div>
              ${delBtn}
            </div>
          </div>
        `;
      }).join("");
    }

    async function syncStaffReportToGoogleSheet(report) {
      if (!state.sheetSyncUrl || !report) return false;
      try {
        const res = await fetch(state.sheetSyncUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            secret: state.sheetSyncSecret,
            action: "upsertStaffReport",
            report
          })
        });
        const data = await res.json();
        return Boolean(data && data.ok);
      } catch {
        return false;
      }
    }

    // =========================================================================
    // 8C. ADMIN EXECUTIVE DASHBOARD ENGINE (ASHWIN ONLY)
    // =========================================================================
    function isDateInAdminPeriod(isoDateStr, period) {
      if (period === "ALL" || !isoDateStr) return true;
      const todayIso = getTodayIsoLocal();
      if (period === "TODAY") return isoDateStr === todayIso;
      if (period === "MONTH") return isoDateStr.slice(0, 7) === todayIso.slice(0, 7);
      if (period === "WEEK") {
        const weekAgoIso = addDaysIso(-7);
        return isoDateStr >= weekAgoIso;
      }
      return true;
    }

    function calculateQuoteEstProfit(q) {
      let baseSum = 0;
      let preGstSum = 0;
      const margin = Number(q.globalMargin ?? 26);
      (q.components || []).forEach(c => {
        const qty = Math.max(1, parseInt(c.qty, 10) || 1);
        const base = (parseFloat(c.basePrice) || 0) * qty;
        const finalVal = (c.isNetPrice || margin === 0) ? Math.round(parseFloat(c.basePrice) || 0) * qty : Math.round((parseFloat(c.basePrice) || 0) * (1 + margin / 100)) * qty;
        baseSum += base;
        preGstSum += (c.isNetPrice || margin === 0) ? base : (finalVal / 1.18);
      });
      return Math.max(0, Math.round(preGstSum - baseSum));
    }

    function inspectStaffMemberWork(staffName, category) {
      if (category === "leads") {
        switchWorkspaceTab("enquiries");
        const ownerSel = document.getElementById("enqOwnerFilter");
        if (ownerSel) ownerSel.value = staffName;
        const statusSel = document.getElementById("enqStatusFilter");
        if (statusSel) statusSel.value = "ACTIVE";
        renderEnquiriesList();
      } else if (category === "quotes") {
        switchWorkspaceTab("quotations");
        const qtStaff = document.getElementById("qtStaffFilter");
        if (qtStaff) qtStaff.value = staffName;
        renderQuotationsWorkspace();
      } else if (category === "service") {
        switchWorkspaceTab("service");
        const srvTech = document.getElementById("srvTechFilter");
        if (srvTech) srvTech.value = staffName;
        const srvStat = document.getElementById("srvStatusFilter");
        if (srvStat) srvStat.value = "ACTIVE";
        renderServiceTickets();
      } else if (category === "builds") {
        switchWorkspaceTab("builds");
        const bldTech = document.getElementById("bldTechFilter");
        if (bldTech) bldTech.value = staffName;
        const bldStat = document.getElementById("bldStatusFilter");
        if (bldStat) bldStat.value = "ACTIVE";
        renderBuildOrders();
      } else if (category === "reports") {
        switchWorkspaceTab("reports");
        const repStaff = document.getElementById("repFilterStaff");
        if (repStaff) repStaff.value = staffName;
        renderStaffReportsList();
      }
    }

    function renderAdminDashboard() {
      if (!isAdminUser()) return;

      renderAdminUsersPermissionsTable();

      const period = document.getElementById("adminPeriodFilter")?.value || "MONTH";
      const branch = document.getElementById("adminBranchFilter")?.value || "ALL";
      const todayIso = getTodayIsoLocal();

      const enqs = state.enquiries.filter(e => {
        if (!isDateInAdminPeriod(e.dateIso, period)) return false;
        if (branch !== "ALL") {
          const eBranch = String(e.city || "").toLowerCase().includes("ernakulam") || String(e.city || "").toLowerCase().includes("kochi") ? "Kochi" : "Calicut";
          if (eBranch !== branch) return false;
        }
        return true;
      });

      const latestQuoteByBase = new Map();
      state.savedQuotes.forEach(q => {
        if (!isDateInAdminPeriod(q.quoteDate, period)) return;
        if (branch !== "ALL" && (q.branch || "Calicut") !== branch) return;
        const base = extractBaseQuoteCode(q.refCode || q.id);
        const existing = latestQuoteByBase.get(base);
        if (!existing || extractRevisionNumber(q.refCode) >= extractRevisionNumber(existing.refCode)) {
          latestQuoteByBase.set(base, q);
        }
      });
      const uniqueQuotes = Array.from(latestQuoteByBase.values());

      const srvs = state.serviceTickets.filter(t => {
        if (!isDateInAdminPeriod(t.intakeDate, period)) return false;
        if (branch !== "ALL" && (t.branch || "Calicut") !== branch) return false;
        return true;
      });

      const blds = state.buildOrders.filter(b => {
        if (!isDateInAdminPeriod(b.orderDate, period)) return false;
        if (branch !== "ALL" && (b.branch || "Calicut") !== branch) return false;
        return true;
      });

      const totalQuotedValue = uniqueQuotes.reduce((s, q) => s + (Number(q.totalFinal) || 0), 0);
      const totalQuotedProfit = uniqueQuotes.reduce((s, q) => s + calculateQuoteEstProfit(q), 0);
      const wonEnqs = enqs.filter(e => e.status === "Won / Billed");
      const conversionRate = enqs.length > 0 ? ((wonEnqs.length / enqs.length) * 100).toFixed(1) : "0.0";
      const confirmedBuildRev = blds.reduce((s, b) => s + (Number(b.totalFinal) || 0), 0);
      const serviceCollected = srvs.reduce((s, t) => s + (t.paymentStatus?.startsWith("Paid") ? (Number(t.chargeAmount) || 0) : (Number(t.advancePaid) || 0)), 0);
      const openOverdueCount = state.enquiries.filter(e => e.status !== "Closed" && e.status !== "Won / Billed" && e.nextFollowUp && e.nextFollowUp < todayIso).length;

      const kpiContainer = document.getElementById("adminExecutiveKpis");
      if (kpiContainer) {
        kpiContainer.innerHTML = `
          <div class="bg-[#1e293b] border border-emerald-500/40 rounded-2xl p-3.5 shadow-lg">
            <div class="text-[10px] font-bold uppercase text-emerald-400">Quoted Pipeline (${uniqueQuotes.length})</div>
            <div class="text-lg sm:text-xl font-extrabold font-mono text-white mt-1">₹${formatINR(totalQuotedValue)}</div>
            <div class="text-[10px] text-slate-400 mt-0.5">Est. Profit: <span class="text-amber-300 font-mono font-bold">₹${formatINR(totalQuotedProfit)}</span></div>
          </div>
          <div class="bg-[#1e293b] border border-cyan-500/40 rounded-2xl p-3.5 shadow-lg">
            <div class="text-[10px] font-bold uppercase text-cyan-400">Confirmed PC Builds (${blds.length})</div>
            <div class="text-lg sm:text-xl font-extrabold font-mono text-white mt-1">₹${formatINR(confirmedBuildRev)}</div>
            <div class="text-[10px] text-slate-400 mt-0.5">${blds.filter(b => b.stage !== "Delivered").length} in assembly/QC</div>
          </div>
          <div class="bg-[#1e293b] border border-amber-500/40 rounded-2xl p-3.5 shadow-lg">
            <div class="text-[10px] font-bold uppercase text-amber-400">Lead Win Rate</div>
            <div class="text-lg sm:text-xl font-extrabold font-mono text-white mt-1">${conversionRate}%</div>
            <div class="text-[10px] text-slate-400 mt-0.5">${wonEnqs.length} Won of ${enqs.length} Leads</div>
          </div>
          <div class="bg-[#1e293b] border border-purple-500/40 rounded-2xl p-3.5 shadow-lg">
            <div class="text-[10px] font-bold uppercase text-purple-300">Service &amp; RMA (${srvs.length})</div>
            <div class="text-lg sm:text-xl font-extrabold font-mono text-white mt-1">₹${formatINR(serviceCollected)}</div>
            <div class="text-[10px] text-slate-400 mt-0.5">${srvs.filter(t => t.status !== "Delivered / Closed").length} open tickets</div>
          </div>
          <div class="bg-[#1e293b] border border-red-500/40 rounded-2xl p-3.5 shadow-lg">
            <div class="text-[10px] font-bold uppercase text-red-400">Overdue Follow-Ups</div>
            <div class="text-lg sm:text-xl font-extrabold font-mono text-white mt-1">${openOverdueCount}</div>
            <div class="text-[10px] text-slate-400 mt-0.5">Needs team follow-up</div>
          </div>
          <div class="bg-[#1e293b] border border-sky-500/40 rounded-2xl p-3.5 shadow-lg">
            <div class="text-[10px] font-bold uppercase text-sky-400">Catalog &amp; Master DB</div>
            <div class="text-lg sm:text-xl font-extrabold font-mono text-white mt-1">${state.masterItems.length} Parts</div>
            <div class="text-[10px] text-slate-400 mt-0.5">${state.prebuiltSets.length} Pre-Built PC sets</div>
          </div>
        `;
      }

      const alerts = [];
      state.enquiries.forEach(e => {
        if (e.status === "Closed" || e.status === "Won / Billed") return;
        if (e.nextFollowUp && e.nextFollowUp < todayIso) {
          alerts.push({
            level: "red",
            tag: "OVERDUE LEAD",
            text: `${e.customer || e.phone} (${e.requirement || "PC"}) — Due ${formatSheetDate(e.nextFollowUp)} • Owner: ${e.owner || "Unassigned"}`,
            action: `switchWorkspaceTab('enquiries')`
          });
        } else if (e.leadTemp === "Hot") {
          alerts.push({
            level: "amber",
            tag: "HOT LEAD",
            text: `${e.customer || e.phone} (${e.budget || "No budget"}) — Owner: ${e.owner || "Unassigned"} • Status: ${e.status}`,
            action: `switchWorkspaceTab('enquiries')`
          });
        }
      });

      state.buildOrders.forEach(b => {
        if (b.stage === "Awaiting Parts") {
          const pendingParts = (b.parts || []).filter(p => p.status === "Ordered from Distributor").map(p => p.name);
          alerts.push({
            level: "amber",
            tag: "BUILD PARTS",
            text: `${b.refCode} (${b.customerName}) awaiting ${pendingParts.length || "parts"} • Tech: ${b.assignedTech}`,
            action: `switchWorkspaceTab('builds')`
          });
        }
      });

      state.serviceTickets.forEach(t => {
        if (t.status === "Ready for Pickup") {
          alerts.push({
            level: "cyan",
            tag: "READY PICKUP",
            text: `${t.ticketCode} (${t.customer} — ${t.device}) ready for customer collection (${t.branch})`,
            action: `switchWorkspaceTab('service')`
          });
        }
      });

      const alertsContainer = document.getElementById("adminBottlenecksContainer");
      const alertsBadge = document.getElementById("adminAlertsSummaryBadge");
      if (alertsBadge) alertsBadge.textContent = `${alerts.length} active alert(s)`;
      if (alertsContainer) {
        if (alerts.length === 0) {
          alertsContainer.innerHTML = `<div class="p-6 text-center text-xs text-emerald-300 bg-[#0f172a] rounded-xl border border-emerald-500/30">✅ Zero overdue bottlenecks! All leads, builds, and service tickets are on schedule.</div>`;
        } else {
          alertsContainer.innerHTML = alerts.slice(0, 15).map(a => {
            const pillClass = a.level === "red"
              ? "bg-red-500/20 text-red-300 border-red-500/40"
              : (a.level === "cyan" ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" : "bg-amber-500/20 text-amber-300 border-amber-500/40");
            return `
              <div onclick="${a.action}" class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#0f172a] hover:bg-slate-800/80 border border-[#334155] cursor-pointer transition text-xs">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="px-2 py-0.5 rounded text-[9px] font-extrabold border shrink-0 ${pillClass}">${a.tag}</span>
                  <span class="text-slate-200 truncate">${escapeHtml(a.text)}</span>
                </div>
                <span class="text-[10px] text-slate-400 shrink-0">Open →</span>
              </div>
            `;
          }).join("");
        }
      }

      const branchContainer = document.getElementById("adminBranchSplitContainer");
      if (branchContainer) {
        const branches = ["Calicut", "Kochi"];
        branchContainer.innerHTML = branches.map(bName => {
          const bQuotes = uniqueQuotes.filter(q => (q.branch || "Calicut") === bName);
          const bBuilds = blds.filter(b => (b.branch || "Calicut") === bName && b.stage !== "Delivered");
          const bSrv = srvs.filter(t => (t.branch || "Calicut") === bName && t.status !== "Delivered / Closed");
          return `
            <div class="p-3 rounded-xl bg-[#0f172a] border border-[#334155] text-xs">
              <div class="flex items-center justify-between font-bold text-white mb-1.5">
                <span>📍 ${bName} Counter</span>
                <span class="text-emerald-300 font-mono">${bQuotes.length} Quotes</span>
              </div>
              <div class="flex items-center justify-between text-[11px] text-slate-400">
                <span>Active Builds: <strong class="text-sky-300">${bBuilds.length}</strong></span>
                <span>Open Service/RMA: <strong class="text-purple-300">${bSrv.length}</strong></span>
              </div>
            </div>
          `;
        }).join("");
      }

      const sourceContainer = document.getElementById("adminLeadSourcesContainer");
      if (sourceContainer) {
        const srcCounts = {};
        enqs.forEach(e => {
          const src = e.leadSource || "Other";
          srcCounts[src] = (srcCounts[src] || 0) + 1;
        });
        const entries = Object.entries(srcCounts).sort((a, b) => b[1] - a[1]);
        sourceContainer.innerHTML = entries.length > 0
          ? entries.map(([src, cnt]) => `<span class="px-2.5 py-1 rounded-lg bg-[#0f172a] border border-[#334155] text-[11px] text-slate-200">${escapeHtml(src)}: <strong class="text-emerald-300 font-mono">${cnt}</strong></span>`).join("")
          : `<span class="text-[11px] text-slate-500">No leads in selected period</span>`;
      }

      const staffTbody = document.getElementById("adminStaffTableBody");
      if (staffTbody) {
        const activeRoster = getActiveUsersList();
        staffTbody.innerHTML = activeRoster.map(u => {
          const stName = u.displayName;
          const periodLeads = enqs.filter(e => String(e.owner || "").toLowerCase() === stName.toLowerCase());
          const activeLeads = periodLeads.filter(e => e.status !== "Closed" && e.status !== "Won / Billed");
          const overdueLeads = activeLeads.filter(e => e.nextFollowUp && e.nextFollowUp < todayIso);
          const wonLeads = periodLeads.filter(e => e.status === "Won / Billed");
          const staffQuotes = uniqueQuotes.filter(q => String(q.createdBy || "").toLowerCase() === stName.toLowerCase());
          const staffQuotedSum = staffQuotes.reduce((s, q) => s + (Number(q.totalFinal) || 0), 0);
          const activeBuilds = blds.filter(b => b.assignedTech === stName && b.stage !== "Delivered");
          const openService = srvs.filter(t => t.assignedTo === stName && t.status !== "Delivered / Closed");

          return `
            <tr class="hover:bg-slate-800/40 transition">
              <td class="py-3 px-3 font-bold text-white whitespace-nowrap">${escapeHtml(stName)}</td>
              <td class="py-3 px-3 text-slate-400 text-[11px] whitespace-nowrap">${escapeHtml(REPORT_SCOPE_LABELS[u.reportScope] || "Staff")}</td>
              <td class="py-3 px-3 text-center font-mono font-bold text-emerald-300">${activeLeads.length}</td>
              <td class="py-3 px-3 text-center font-mono font-bold ${overdueLeads.length > 0 ? 'text-red-400' : 'text-slate-500'}">${overdueLeads.length}</td>
              <td class="py-3 px-3 text-center font-mono font-bold text-cyan-300">${staffQuotes.length}</td>
              <td class="py-3 px-3 text-right font-mono text-slate-200">₹${formatINR(staffQuotedSum)}</td>
              <td class="py-3 px-3 text-center font-mono font-bold text-amber-300">${wonLeads.length}</td>
              <td class="py-3 px-3 text-center font-mono font-bold text-sky-300">${activeBuilds.length}</td>
              <td class="py-3 px-3 text-center font-mono font-bold text-purple-300">${openService.length}</td>
              <td class="py-3 px-3 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <button type="button" onclick="inspectStaffMemberWork('${escapeHtml(stName)}', 'leads')" class="px-2 py-1 rounded bg-[#0f172a] hover:bg-slate-700 text-[10px] font-semibold text-emerald-300 border border-[#334155] cursor-pointer">Leads</button>
                  <button type="button" onclick="inspectStaffMemberWork('${escapeHtml(stName)}', 'service')" class="px-2 py-1 rounded bg-[#0f172a] hover:bg-slate-700 text-[10px] font-semibold text-purple-300 border border-[#334155] cursor-pointer">Jobs</button>
                  <button type="button" onclick="inspectStaffMemberWork('${escapeHtml(stName)}', 'reports')" class="px-2 py-1 rounded bg-[#0f172a] hover:bg-slate-700 text-[10px] font-semibold text-rose-300 border border-[#334155] cursor-pointer">Reports</button>
                </div>
              </td>
            </tr>
          `;
        }).join("");
      }

      const hwContainer = document.getElementById("adminTopHardwareContainer");
      if (hwContainer) {
        const partCounts = {};
        uniqueQuotes.forEach(q => {
          (q.components || []).forEach(c => {
            if (c.category === "Processor" || c.category === "Graphics Card") {
              const cleanLabel = String(c.name || "").split("|")[0].trim();
              if (cleanLabel) {
                partCounts[cleanLabel] = (partCounts[cleanLabel] || 0) + (Math.max(1, parseInt(c.qty, 10) || 1));
              }
            }
          });
        });
        const topParts = Object.entries(partCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
        hwContainer.innerHTML = topParts.length > 0
          ? topParts.map(([name, count], idx) => `
              <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#0f172a] border border-[#334155] text-xs">
                <div class="truncate">
                  <span class="text-purple-400 font-mono font-bold mr-1.5">#${idx + 1}</span>
                  <span class="text-white font-semibold">${escapeHtml(name)}</span>
                </div>
                <span class="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono text-[11px] font-bold shrink-0">${count}x quoted</span>
              </div>
            `).join("")
          : `<div class="text-xs text-slate-400 py-6 text-center bg-[#0f172a] rounded-xl border border-dashed border-[#334155]">Create quotations to see top CPU &amp; GPU demand analytics.</div>`;
      }

      const feedContainer = document.getElementById("adminRecentFeedContainer");
      if (feedContainer) {
        const feedEvents = [];
        state.savedQuotes.slice(0, 8).forEach(q => {
          feedEvents.push({
            ts: Number(q.updatedAt || 0),
            badge: "QUOTE",
            color: "text-emerald-300 bg-emerald-500/15 border-emerald-500/30",
            text: `${q.createdBy || "Staff"} issued ${q.refCode} for ${q.customerName || "Customer"} — ₹${formatINR(q.totalFinal)}/-`
          });
        });
        state.staffReports.slice(0, 8).forEach(r => {
          feedEvents.push({
            ts: Number(r.updatedAt || 0),
            badge: "REPORT",
            color: "text-rose-300 bg-rose-500/15 border-rose-500/30",
            text: `${r.staffName} submitted ${r.frequency} report (${r.periodKey})`
          });
        });
        state.enquiries.slice(0, 8).forEach(e => {
          feedEvents.push({
            ts: Number(e.updatedAt || 0),
            badge: "ENQUIRY",
            color: "text-cyan-300 bg-cyan-500/15 border-cyan-500/30",
            text: `${e.owner || "Sales"} updated lead ${e.customer || e.phone} (${e.status})`
          });
        });
        state.serviceTickets.slice(0, 8).forEach(t => {
          feedEvents.push({
            ts: Number(t.updatedAt || 0),
            badge: "SERVICE",
            color: "text-purple-300 bg-purple-500/15 border-purple-500/30",
            text: `${t.ticketCode} (${t.device}) → ${t.status} [Assigned: ${t.assignedTo}]`
          });
        });

        feedEvents.sort((a, b) => b.ts - a.ts);
        feedContainer.innerHTML = feedEvents.length > 0
          ? feedEvents.slice(0, 12).map(ev => `
              <div class="flex items-center gap-2 p-2 rounded-xl bg-[#0f172a] border border-[#334155] text-[11px]">
                <span class="px-1.5 py-0.2 rounded text-[9px] font-bold border shrink-0 ${ev.color}">${ev.badge}</span>
                <span class="text-slate-200 truncate">${escapeHtml(ev.text)}</span>
              </div>
            `).join("")
          : `<div class="text-xs text-slate-400 py-6 text-center bg-[#0f172a] rounded-xl">No recent activity logged yet.</div>`;
      }
    }

    function copyAdminExecutiveSummary() {
      if (!isAdminUser()) return;
      const period = document.getElementById("adminPeriodFilter")?.value || "MONTH";
      const periodLabel = period === "MONTH"
        ? new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })
        : (period === "WEEK" ? "Last 7 Days" : (period === "TODAY" ? "Today" : "All Time"));
      const todayIso = getTodayIsoLocal();

      const periodEnqs = state.enquiries.filter(e => isDateInAdminPeriod(e.dateIso, period));
      const openEnqs = periodEnqs.filter(e => e.status !== "Closed" && e.status !== "Won / Billed");
      const overdue = openEnqs.filter(e => e.nextFollowUp && e.nextFollowUp < todayIso);
      const periodQuotes = state.savedQuotes.filter(q => isDateInAdminPeriod(q.quoteDate, period));
      const periodQuoteVal = periodQuotes.reduce((s, q) => s + (Number(q.totalFinal) || 0), 0);
      const activeBuilds = state.buildOrders.filter(b => isDateInAdminPeriod(b.orderDate, period) && b.stage !== "Delivered");
      const openService = state.serviceTickets.filter(t => isDateInAdminPeriod(t.intakeDate, period) && t.status !== "Delivered / Closed");

      const lines = [
        `*Media Faktory — Executive Ops Report (${periodLabel})*`,
        ``,
        `• *Active Open Enquiries:* ${openEnqs.length} (${overdue.length} Overdue Follow-Ups)`,
        `• *Quotations Issued:* ${periodQuotes.length} quotes (₹${formatINR(periodQuoteVal)}/-)`,
        `• *Active PC Builds & QC:* ${activeBuilds.length} builds in progress`,
        `• *Open Service & RMA Tickets:* ${openService.length} jobs active`,
        `• *Master Price Sheet:* ${state.masterItems.length} verified parts`,
        ``,
        `_Generated from Media Faktory Admin HQ_`
      ];
      copyTextToClipboard(lines.join("\n"), `${periodLabel} Executive Summary copied for WhatsApp!`);
    }

    function loadPrebuiltIntoGenerator(setId) {
      const set = state.prebuiltSets.find(s => s.id === setId);
      if (!set) return;

      set.lastLoadedAt = Date.now();
      set.loadCount = (Number(set.loadCount) || 0) + 1;
      persistDatabaseToStorage();

      const todayIso = getTodayIsoLocal();
      state.editingQuoteBaseCode = null;
      document.getElementById("quoteDateInput").value = todayIso;
      document.getElementById("refCodeInput").value = generateNextRefCode(todayIso);
      document.getElementById("buildTitleInput").value = String(set.title || "Custom PC Build").replace(/^Build\s*#?\d+\s*[—\-:]\s*/i, "").trim();
      document.getElementById("useCaseSelect").value = set.useCase || "gaming";
      state.components = sortComponentsByStandardOrder(JSON.parse(JSON.stringify(set.coreComponents || []))).map(c => ({ ...c, id: uid() }));

      const preset = USE_CASE_PRESETS[set.useCase || "gaming"];
      if (preset) {
        state.highlights = JSON.parse(JSON.stringify(preset.highlights)).map(h => ({ id: uid(), ...h }));
      }

      updateQuoteModeBadge();
      renderHighlightsList();
      renderComponentRows();
      setGlobalMargin(set.marginUsed ?? 26, "pill");
      switchWorkspaceTab("generator");
      showToast(`Loaded "${set.buildName || set.title}" into Quote Generator!`, "emerald");
    }

    function deletePrebuiltSet(setId) {
      if (!hasPermission("canManagePrebuilts")) {
        showToast("You do not have permission to delete Pre-Built PC sets.", "amber");
        return;
      }
      recordDeletedId(setId);
      state.prebuiltSets = state.prebuiltSets.filter(s => s.id !== setId);
      persistDatabaseToStorage();
      refreshAllViews();
      showToast("Pre-Built PC set removed.", "amber");
    }

    function exportPrebuiltsCSV() {
      if (!hasPermission("canExportBackup")) {
        showToast("You do not have permission to export CSV sheets.", "amber");
        return;
      }
      const headers = [
        "Build #", "Build Name", "Ref Code", "Date", "Use Case",
        "Core Base Cost", "24% Floor Price", "28% Target Price", "Quote Price", "Core Components"
      ];
      const rows = state.prebuiltSets.map(s => [
        s.buildNumber || "",
        s.buildName || s.title || "",
        s.refCode || "",
        s.quoteDate || "",
        s.useCaseLabel || s.useCase || "",
        s.coreBaseCost || 0,
        s.coreFloor24Price || 0,
        s.coreTarget28Price || 0,
        s.coreQuotePrice || 0,
        sortComponentsByStandardOrder(s.coreComponents || []).map(c => `${c.category}: ${c.name}`).join(" | ")
      ]);
      downloadCSVFile(`Media_Faktory_PreBuilt_PCs_${getTodayIsoLocal()}.csv`, headers, rows);
    }

    function setQuoteValidityPreset(val) {
      const el = document.getElementById("quoteValidityInput");
      if (el) {
        el.value = val;
        renderPreview();
      }
    }

    // =========================================================================
    // V4.7.2 REPORT VIEWER/PDF + PETTY CASH + STORE CASH + FREELANCE PAYOUTS
    // =========================================================================
    function openSavedStaffReportViewModal(repId) {
      const r = state.staffReports.find(x => x.id === repId);
      if (!r) return;
      document.getElementById("rvFreqBadge").textContent = String(r.frequency || "DAILY").toUpperCase();
      document.getElementById("rvStaffTitle").textContent = `${r.staffName} — ${r.periodKey}`;
      document.getElementById("rvSubMeta").textContent = `${r.branch || "Calicut"} Branch • ${r.attendance || ""} • Submitted: ${r.submittedAt || ""}`;
      const sc = r.reportScope || "ALL";
      const showSales = sc === "ALL" || sc === "SALES" || sc === "SALES_SERVICE";
      const showService = sc === "ALL" || sc === "SERVICE" || sc === "SALES_SERVICE";
      const showAccounts = sc === "ALL" || sc === "ACCOUNTS";
      const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
      document.getElementById("rvBodyContainer").innerHTML = `
        ${showSales ? `<div class="bg-[#0f172a] border border-emerald-500/35 rounded-xl p-3 space-y-1.5"><div class="font-bold text-emerald-300 uppercase text-[11px]">📈 Sales Activity</div><div class="font-mono text-slate-200">Enquiries Received: <strong class="text-amber-300">${recCount}</strong> | Attended: <strong>${r.sales?.enquiries || 0}</strong> | Follow-Ups: <strong>${r.sales?.followups || 0}</strong> | Quotes: <strong class="text-cyan-300">${r.sales?.quotesCount || 0} (₹${formatINR(r.sales?.quotedVal || 0)})</strong> | Won: <strong class="text-emerald-300">${r.sales?.wonCount || 0} (₹${formatINR(r.sales?.wonVal || 0)})</strong></div>${r.sales?.notes ? `<div class="text-slate-400">${escapeHtml(r.sales.notes)}</div>` : ""}</div>` : ""}
        ${showService ? `<div class="bg-[#0f172a] border border-purple-500/35 rounded-xl p-3 space-y-1.5"><div class="font-bold text-purple-300 uppercase text-[11px]">🛠️ Service &amp; Technical</div><div class="font-mono text-slate-200">Repairs Done: <strong>${r.service?.completed || 0}</strong> | Builds/QC: <strong class="text-sky-300">${r.service?.buildsQc || 0}</strong> | On-Site: <strong>${r.service?.onsite || 0}</strong> | Pending: <strong class="text-amber-300">${r.service?.pending || 0}</strong> | Collected: <strong class="text-emerald-300">₹${formatINR(r.service?.collected || 0)}</strong></div>${r.service?.notes ? `<div class="text-slate-400">${escapeHtml(r.service.notes)}</div>` : ""}</div>` : ""}
        ${showAccounts ? `<div class="bg-[#0f172a] border border-amber-500/35 rounded-xl p-3 space-y-1.5"><div class="font-bold text-amber-300 uppercase text-[11px]">🧾 Accounts &amp; Accessories</div><div class="font-mono text-slate-200">Bills: <strong>${r.accounts?.invoicesCount || 0} (₹${formatINR(r.accounts?.billedTotal || 0)})</strong> | Accessories: <strong class="text-cyan-300">₹${formatINR(r.accounts?.accessoriesSales || 0)}</strong> | UPI: ₹${formatINR(r.accounts?.upi || 0)} | Cash: ₹${formatINR(r.accounts?.cash || 0)} | Bank: ₹${formatINR(r.accounts?.bank || 0)} | Due: <strong class="text-red-300">₹${formatINR(r.accounts?.pendingDue || 0)}</strong></div>${r.accounts?.notes ? `<div class="text-slate-400">${escapeHtml(r.accounts.notes)}</div>` : ""}</div>` : ""}
        ${(r.highlights || r.blockers) ? `<div class="bg-[#0f172a] border border-[#334155] rounded-xl p-3 space-y-1">${r.highlights ? `<div><strong class="text-white">Highlights:</strong> ${escapeHtml(r.highlights)}</div>` : ""}${r.blockers ? `<div><strong class="text-amber-300">Stock / Next Plan:</strong> ${escapeHtml(r.blockers)}</div>` : ""}</div>` : ""}
      `;
      document.getElementById("rvFooterActions").innerHTML = `
        <button type="button" onclick="closeModal('reportViewModal')" class="px-3.5 py-2 rounded-xl text-xs bg-[#1e293b] text-slate-300 border border-[#334155] cursor-pointer">Close</button>
        <div class="flex gap-2">
          <button type="button" onclick="copySavedStaffReportWhatsApp('${r.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#25D366] text-slate-950 cursor-pointer">📲 Copy WA</button>
          <button type="button" onclick="downloadSavedStaffReportPDF('${r.id}')" class="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white cursor-pointer">📄 Save / Print PDF</button>
        </div>
      `;
      openModal("reportViewModal");
    }
    function downloadCurrentDraftReportPDF() { exportStaffReportPDF(buildReportObjectFromForm()); }
    function downloadSavedStaffReportPDF(repId) { const r = state.staffReports.find(x => x.id === repId); if (r) exportStaffReportPDF(r); }
    function exportStaffReportPDF(r) {
      const recCount = r.sales?.enquiriesReceived ?? r.sales?.enquiries ?? 0;
      const htmlDoc = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>MF_Report_${escapeHtml(r.staffName)}_${escapeHtml(r.periodKey)}</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:center}th{background:#f1f5f9}.btn{background:#0284c7;color:#fff;border:none;padding:8px 14px;border-radius:6px;font-weight:700;cursor:pointer}@media print{.no-print{display:none}}</style></head><body><div class="no-print" style="text-align:right;margin-bottom:10px"><button class="btn" onclick="window.print()">🖨️ Save / Print PDF</button></div><h2>Media Faktory — ${escapeHtml(String(r.frequency || "daily").toUpperCase())} WORK REPORT</h2><p><strong>Staff:</strong> ${escapeHtml(r.staffName)} | <strong>Branch:</strong> ${escapeHtml(r.branch)} | <strong>Period:</strong> ${escapeHtml(r.periodKey)} | <strong>Shift:</strong> ${escapeHtml(r.attendance || "")}</p><table><tr><th>Enq Received</th><th>Enq Attended</th><th>Follow-Ups</th><th>Quotes</th><th>Quoted Value</th><th>Deals Won</th><th>Won Value</th></tr><tr><td>${recCount}</td><td>${r.sales?.enquiries || 0}</td><td>${r.sales?.followups || 0}</td><td>${r.sales?.quotesCount || 0}</td><td>₹${formatINR(r.sales?.quotedVal || 0)}</td><td>${r.sales?.wonCount || 0}</td><td>₹${formatINR(r.sales?.wonVal || 0)}</td></tr></table><table><tr><th>Repairs Done</th><th>Builds/QC</th><th>On-Site</th><th>Pending Bench</th><th>Service Collected</th></tr><tr><td>${r.service?.completed || 0}</td><td>${r.service?.buildsQc || 0}</td><td>${r.service?.onsite || 0}</td><td>${r.service?.pending || 0}</td><td>₹${formatINR(r.service?.collected || 0)}</td></tr></table><table><tr><th>Invoices</th><th>Billed Total</th><th>Ready Accessories</th><th>UPI</th><th>Cash</th><th>Bank</th><th>Pending Due</th></tr><tr><td>${r.accounts?.invoicesCount || 0}</td><td>₹${formatINR(r.accounts?.billedTotal || 0)}</td><td>₹${formatINR(r.accounts?.accessoriesSales || 0)}</td><td>₹${formatINR(r.accounts?.upi || 0)}</td><td>₹${formatINR(r.accounts?.cash || 0)}</td><td>₹${formatINR(r.accounts?.bank || 0)}</td><td>₹${formatINR(r.accounts?.pendingDue || 0)}</td></tr></table><p><strong>Highlights:</strong> ${escapeHtml(r.highlights || "—")}</p><p><strong>Stock / Next Plan:</strong> ${escapeHtml(r.blockers || "—")}</p><script>window.onload=function(){setTimeout(function(){window.print();},250);}<\/script></body></html>`;
      const win = window.open("", "_blank");
      if (win) { win.document.write(htmlDoc); win.document.close(); return; }
      let iframe = document.getElementById("mfHiddenPrintFrame");
      if (!iframe) { iframe = document.createElement("iframe"); iframe.id = "mfHiddenPrintFrame"; iframe.style.position = "fixed"; iframe.style.width = "0"; iframe.style.height = "0"; iframe.style.border = "0"; document.body.appendChild(iframe); }
      iframe.contentDocument.open(); iframe.contentDocument.write(htmlDoc); iframe.contentDocument.close();
    }

    const PC_EXPENSE_CATS = ["Courier / Shipping", "Tea / Refreshments", "Local Transport / Fuel", "Office Supplies / Stationery", "Spares / Consumables", "Utilities / Internet / EB", "Staff Advance", "Misc / Other"];
    const PC_LOAD_CATS = ["Cash Float Top-Up (Admin)", "GPay Transfer to Athulya", "Store Cash Transfer", "Bank ATM Withdrawal", "Opening Balance", "Other Cash In"];
    function normalizePettyAccountCode(rawVal) {
      const s = String(rawVal || "").trim().toUpperCase();
      if (s === "ATHULYA_GPAY" || s.includes("GPAY") || s.includes("GOOGLE PAY")) return "ATHULYA_GPAY";
      if (s === "COUNTER_CASH" || s.includes("COUNTER") || s.includes("CASH BOX")) return "COUNTER_CASH";
      if (s === "STAFF_POCKET" || s.includes("POCKET") || s.includes("REIMBURSE")) return "STAFF_POCKET";
      return "COUNTER_CASH";
    }
    function formatPettyAccountLabel(code) {
      const c = normalizePettyAccountCode(code);
      if (c === "ATHULYA_GPAY") return "Athulya GPay Petty";
      if (c === "STAFF_POCKET") return "Staff Own Pocket";
      return "Counter Petty Cash Box";
    }
    function syncPettyCashRoleUI() {
      const canLoad = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      const loadBtn = document.getElementById("pcModeBtn_LOAD");
      if (loadBtn) loadBtn.classList.toggle("opacity-50", !canLoad);
    }
    function generateNextVoucherNumber() {
      const yr = String(new Date().getFullYear());
      const prefix = `MF-VCH-${yr}-`;
      let maxSeq = 0;
      (state.pettyCash || []).forEach(p => { const v = String(p.voucher || ""); if (v.startsWith(prefix)) { const n = parseInt(v.slice(prefix.length), 10); if (!isNaN(n) && n > maxSeq) maxSeq = n; } });
      return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
    }
    function refreshNextVoucherInput() { const inp = document.getElementById("pcVoucherInput"); if (inp) inp.value = generateNextVoucherNumber(); }
    function setPettyCashMode(type) {
      const mode = type === "LOAD" ? "LOAD" : "EXPENSE";
      const canLoad = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      if (mode === "LOAD" && !canLoad) { showToast("Only Admin or Accounts (Athulya) can load petty cash.", "amber"); return; }
      const typeInp = document.getElementById("pcEntryTypeInput"); if (typeInp) typeInp.value = mode;
      const catSel = document.getElementById("pcCategoryInput");
      const catLbl = document.getElementById("pcCategoryLabel");
      const list = mode === "LOAD" ? PC_LOAD_CATS : PC_EXPENSE_CATS;
      if (catSel) catSel.innerHTML = list.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
      if (catLbl) catLbl.textContent = mode === "LOAD" ? "Load Source / Category" : "Expense Category";
      const loadRow = document.getElementById("pcLoadAccountRow");
      const expRow = document.getElementById("pcExpenseSourceRow");
      const descLbl = document.getElementById("pcDescLabel");
      const submitBtn = document.getElementById("pcSubmitBtn");
      if (loadRow) loadRow.classList.toggle("hidden", mode !== "LOAD");
      if (expRow) expRow.classList.toggle("hidden", mode === "LOAD");
      if (descLbl) descLbl.textContent = mode === "LOAD" ? "Load Reference / Notes *" : "Paid To / Expense Details *";
      if (submitBtn) {
        submitBtn.textContent = mode === "LOAD" ? "+ Record Petty / GPay Load" : "- Submit Expense Voucher";
        submitBtn.className = mode === "LOAD" ? "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition cursor-pointer" : "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow transition cursor-pointer";
      }
      const expBtn = document.getElementById("pcModeBtn_EXPENSE");
      const loadBtn = document.getElementById("pcModeBtn_LOAD");
      if (expBtn) expBtn.className = mode === "EXPENSE" ? "py-2 rounded-lg text-xs font-bold bg-rose-600 text-white shadow cursor-pointer transition" : "py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition";
      if (loadBtn) loadBtn.className = mode === "LOAD" ? "py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow cursor-pointer transition" : "py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition";
    }
    const setPettyCashEntryType = setPettyCashMode;
    function initPettyCashForm() {
      const dInp = document.getElementById("pcDateInput"); if (dInp && !dInp.value) dInp.value = getTodayIsoLocal();
      const pInp = document.getElementById("pcPaidByInput"); if (pInp && !pInp.value && currentUser) pInp.value = currentUser.displayName;
      syncPettyCashRoleUI(); setPettyCashMode(document.getElementById("pcEntryTypeInput")?.value || "EXPENSE"); refreshNextVoucherInput();
    }
    function savePettyCashEntry() {
      const type = document.getElementById("pcEntryTypeInput")?.value || "EXPENSE";
      const dateIso = document.getElementById("pcDateInput")?.value || getTodayIsoLocal();
      const branch = document.getElementById("pcBranchInput")?.value || "Calicut";
      const category = document.getElementById("pcCategoryInput")?.value || "Misc / Other";
      const amount = Math.max(0, parseFloat(document.getElementById("pcAmountInput")?.value) || 0);
      const description = (document.getElementById("pcDescInput")?.value || "").trim();
      if (amount <= 0 || !description) { showToast("Enter a valid amount and description!", "amber"); return; }
      let paidByStaff = (document.getElementById("pcPaidByInput")?.value || "").trim() || (currentUser ? currentUser.displayName : "Staff");
      let paymentSourceCode = type === "LOAD" ? (document.getElementById("pcLoadAccountInput")?.value || "COUNTER_CASH") : (document.getElementById("pcPaymentSourceInput")?.value || "STAFF_POCKET");
      if (type === "LOAD") paidByStaff = currentUser ? currentUser.displayName : "Admin";
      const voucher = generateNextVoucherNumber();
      const isOwnPocket = normalizePettyAccountCode(paymentSourceCode) === "STAFF_POCKET";
      const entry = { id: "pc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), type, dateIso, branch, category, amount, paidByStaff, paymentSource: formatPettyAccountLabel(paymentSourceCode), accountCode: normalizePettyAccountCode(paymentSourceCode), description, voucher, reimbursed: type === "LOAD" ? true : !isOwnPocket, settledVia: type === "LOAD" ? "" : (isOwnPocket ? "" : formatPettyAccountLabel(paymentSourceCode)), settledBy: "", settledAt: "", enteredBy: currentUser ? currentUser.displayName : "Staff", updatedAt: Date.now() };
      if (!Array.isArray(state.pettyCash)) state.pettyCash = [];
      state.pettyCash.unshift(entry); persistDatabaseToStorage();
      document.getElementById("pcAmountInput").value = ""; document.getElementById("pcDescInput").value = "";
      refreshNextVoucherInput(); renderPettyCashLedger();
      if (state.sheetSyncUrl) fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertPettyCash", entry }) }).catch(() => {});
      showToast(`Saved ${voucher} (₹${formatINR(amount)})!`, "emerald");
    }
    function togglePettyCashReimbursed(id, settleMode = "Counter Petty Cash Box") {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) { showToast("Only Admin or Accounts (Athulya) can mark vouchers paid.", "amber"); return; }
      const item = (state.pettyCash || []).find(x => x.id === id); if (!item) return;
      item.reimbursed = !item.reimbursed; item.settledVia = item.reimbursed ? settleMode : ""; item.settledBy = item.reimbursed ? (currentUser ? currentUser.displayName : "Accounts") : ""; item.settledAt = item.reimbursed ? getTodayIsoLocal() : ""; item.updatedAt = Date.now();
      persistDatabaseToStorage(); renderPettyCashLedger();
      if (state.sheetSyncUrl) fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertPettyCash", entry: item }) }).catch(() => {});
      showToast(item.reimbursed ? `Marked ${item.voucher} PAID!` : `Marked ${item.voucher} UNPAID.`, "emerald");
    }
    function deletePettyCashEntry(id) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) return;
      recordDeletedId(id); state.pettyCash = (state.pettyCash || []).filter(x => x.id !== id); saveLocalOnly(); renderPettyCashLedger(); refreshNextVoucherInput();
      if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud();
      if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("PETTY_CASH", id);
      showToast("Entry deleted from App, Cloud & Sheet.", "amber");
    }
    function renderPettyCashLedger() {
      const list = state.pettyCash || []; let boxBal = 0, gpayBal = 0, unpaidStaff = 0, totalLoaded = 0, totalSpent = 0, unpaidCount = 0;
      list.forEach(p => {
        const amt = Number(p.amount) || 0; const acc = normalizePettyAccountCode(p.accountCode || p.paymentSource || p.category); const settledAcc = p.settledVia ? normalizePettyAccountCode(p.settledVia) : acc;
        if (p.type === "LOAD") { totalLoaded += amt; if (acc === "ATHULYA_GPAY") gpayBal += amt; else boxBal += amt; }
        else { totalSpent += amt; if (!p.reimbursed) { unpaidStaff += amt; unpaidCount++; } else if (settledAcc === "ATHULYA_GPAY") gpayBal -= amt; else boxBal -= amt; }
      });
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt("pcKpiBalance", `₹${formatINR(boxBal)}`); setTxt("pcKpiGpayBalance", `₹${formatINR(gpayBal)}`); setTxt("pcKpiPendingReimb", `₹${formatINR(unpaidStaff)}`); setTxt("pcKpiLoaded", `₹${formatINR(totalLoaded)}`); setTxt("pcKpiSpent", `₹${formatINR(totalSpent)}`); setTxt("pettyUnpaidCountBadge", String(unpaidCount));
      const accF = document.getElementById("pcFilterAccount")?.value || "ALL"; const typeF = document.getElementById("pcFilterType")?.value || "ALL"; const brF = document.getElementById("pcFilterBranch")?.value || "ALL"; const moF = document.getElementById("pcFilterMonth")?.value || "";
      const filtered = list.filter(p => { const acc = normalizePettyAccountCode(p.accountCode || p.paymentSource || p.category); if (accF !== "ALL" && acc !== accF) return false; if (brF !== "ALL" && p.branch !== brF) return false; if (moF && !String(p.dateIso || "").startsWith(moF)) return false; if (typeF === "UNPAID" && (p.type === "LOAD" || p.reimbursed)) return false; if (typeF === "PAID" && (p.type === "LOAD" || !p.reimbursed)) return false; if (typeF === "LOAD" && p.type !== "LOAD") return false; if (typeF === "EXPENSE" && p.type === "LOAD") return false; return true; });
      const canManage = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      const tbody = document.getElementById("pettyCashTableBody"); if (!tbody) return;
      if (filtered.length === 0) { tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">No petty cash vouchers match this filter.</td></tr>`; return; }
      tbody.innerHTML = filtered.map(p => {
        const isLoad = p.type === "LOAD";
        const settleBtns = (!isLoad && canManage) ? (p.reimbursed ? `<button type="button" onclick="togglePettyCashReimbursed('${p.id}')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-pointer">Paid</button>` : `<div class="inline-flex items-center gap-1"><button type="button" onclick="togglePettyCashReimbursed('${p.id}', 'Counter Petty Cash Box')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 cursor-pointer">Pay Cash</button><button type="button" onclick="togglePettyCashReimbursed('${p.id}', 'Athulya GPay Petty Account')" class="px-2 py-1 rounded-lg text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 cursor-pointer">Pay GPay</button></div>`) : (!isLoad ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold ${p.reimbursed ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">${p.reimbursed ? "Paid" : "Unpaid"}</span>` : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">LOAD</span>`);
        const delBtn = canManage ? `<button type="button" onclick="deletePettyCashEntry('${p.id}')" class="p-1 rounded bg-[#1e293b] text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer">✕</button>` : "";
        return `<tr class="hover:bg-slate-800/40"><td class="py-2.5 px-2 whitespace-nowrap"><div class="font-mono font-bold text-amber-300">${escapeHtml(p.voucher || "")}</div><div class="text-[10px] text-slate-400 font-mono">${escapeHtml(p.dateIso || "")} • ${escapeHtml(p.branch || "")}</div></td><td class="py-2.5 px-2"><div class="font-semibold text-white">${escapeHtml(p.paidByStaff || "")}</div><div class="text-[10px] text-slate-400">${escapeHtml(formatPettyAccountLabel(p.accountCode || p.paymentSource))}</div></td><td class="py-2.5 px-2"><div class="text-white font-medium">${escapeHtml(p.description || "")}</div><div class="text-[10px] text-slate-400">${escapeHtml(p.category || "")}</div></td><td class="py-2.5 px-2 text-right font-mono font-extrabold whitespace-nowrap ${isLoad ? "text-emerald-300" : "text-rose-300"}">${isLoad ? "+" : "-"}₹${formatINR(p.amount)}</td><td class="py-2.5 px-2 text-center whitespace-nowrap">${settleBtns}</td><td class="py-2.5 px-2 text-right whitespace-nowrap">${delBtn}</td></tr>`;
      }).join("");
    }
    function exportPettyCashCSV() { downloadCSVFile(`Media_Faktory_Petty_Cash_${getTodayIsoLocal()}.csv`, ["Voucher #", "Date", "Branch", "Type", "Category", "Paid By", "Source", "Description", "Amount", "Status", "Settled Via"], (state.pettyCash || []).map(p => [p.voucher, p.dateIso, p.branch, p.type, p.category, p.paidByStaff, p.paymentSource, p.description, p.amount, p.reimbursed ? "Paid" : "Unpaid", p.settledVia || ""])); }
    function exportPettyCashPDF() { const win = window.open("", "_blank"); if (!win) return; const rows = (state.pettyCash || []).map(p => `<tr><td>${escapeHtml(p.voucher||"")}</td><td>${escapeHtml(p.dateIso||"")}</td><td>${escapeHtml(p.paidByStaff||"")}</td><td>${escapeHtml(p.description||"")}</td><td style="text-align:right">${p.type==="LOAD"?"+":"-"}₹${formatINR(p.amount)}</td></tr>`).join(""); win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Petty Cash</title><style>body{font-family:sans-serif;padding:24px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}</style></head><body><h2>Media Faktory — Petty Cash Statement</h2><table><tr><th>Voucher</th><th>Date</th><th>Staff</th><th>Details</th><th>Amount</th></tr>${rows}</table><script>window.onload=function(){setTimeout(function(){window.print();},250);}<\/script></body></html>`); win.document.close(); }
    function copyPettyCashWhatsApp() { const lines = ["*Media Faktory — Petty Cash Summary*", ""]; (state.pettyCash || []).slice(0, 15).forEach(p => lines.push(`• *${p.voucher}* (${p.dateIso}): ${p.description} — *${p.type === "LOAD" ? "+" : "-"}₹${formatINR(p.amount)}*`)); copyTextToClipboard(lines.join("\n"), "Petty Cash summary copied!"); }
    function syncStoreCashAndFreelanceUI() { initStoreCashForm(); initFreelanceForm(); }
    function toggleStoreCashAutoPetty() { const purp = document.getElementById("scPurposeInput")?.value || ""; const wrap = document.getElementById("scAutoPettyWrap"); if (wrap) wrap.classList.toggle("hidden", purp !== "Transfer to Counter Petty Cash"); }
    function setStoreCashMode(type) {
      const mode = ["CASH_IN", "BANK_DEPOSIT", "CASH_OUT"].includes(type) ? type : "CASH_IN";
      const typeInp = document.getElementById("scEntryTypeInput"); if (typeInp) typeInp.value = mode;
      const lbl = document.getElementById("scPartyLabel"); if (lbl) lbl.textContent = mode === "BANK_DEPOSIT" ? "Bank Name *" : (mode === "CASH_OUT" ? "Paid To / Recipient *" : "Customer Name *");
      const purpRow = document.getElementById("scPurposeRow"); if (purpRow) purpRow.classList.toggle("hidden", mode !== "CASH_OUT");
      const submitBtn = document.getElementById("scSubmitBtn");
      if (submitBtn) { submitBtn.textContent = mode === "CASH_IN" ? "Record Customer Cash Received" : (mode === "BANK_DEPOSIT" ? "Record Bank Cash Deposit" : "Record Counter Cash Out / Transfer"); }
      ["CASH_IN", "BANK_DEPOSIT", "CASH_OUT"].forEach(t => { const b = document.getElementById("scModeBtn_" + t); if (b) b.className = t === mode ? "py-2 rounded-lg text-[11px] font-bold bg-emerald-600 text-white shadow cursor-pointer" : "py-2 rounded-lg text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"; });
      toggleStoreCashAutoPetty();
    }
    const setStoreCashType = setStoreCashMode;
    function generateNextStoreCashRef() { const yr = String(new Date().getFullYear()); const prefix = `MF-CSH-${yr}-`; let maxSeq = 0; (state.storeCash || []).forEach(c => { const r = String(c.refNo || ""); if (r.startsWith(prefix)) { const n = parseInt(r.slice(prefix.length), 10); if (!isNaN(n) && n > maxSeq) maxSeq = n; } }); return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`; }
    function initStoreCashForm() { const dInp = document.getElementById("scDateInput"); if (dInp && !dInp.value) dInp.value = getTodayIsoLocal(); const refInp = document.getElementById("scRefInput"); if (refInp) refInp.value = generateNextStoreCashRef(); const hInp = document.getElementById("scHandledByInput"); if (hInp && !hInp.value && currentUser) hInp.value = currentUser.displayName; setStoreCashMode(document.getElementById("scEntryTypeInput")?.value || "CASH_IN"); }
    function saveStoreCashEntry() {
      const type = document.getElementById("scEntryTypeInput")?.value || "CASH_IN";
      const dateIso = document.getElementById("scDateInput")?.value || getTodayIsoLocal();
      const branch = document.getElementById("scBranchInput")?.value || "Calicut";
      const party = (document.getElementById("scPartyInput")?.value || "").trim();
      const amount = Math.max(0, parseFloat(document.getElementById("scAmountInput")?.value) || 0);
      const billRef = (document.getElementById("scBillRefInput")?.value || "").trim();
      const purpose = type === "CASH_IN" ? "Customer Cash Sale" : (type === "BANK_DEPOSIT" ? "Bank Deposit" : (document.getElementById("scPurposeInput")?.value || "Direct Store Expense"));
      const handledBy = (document.getElementById("scHandledByInput")?.value || "").trim() || (currentUser ? currentUser.displayName : "Staff");
      const notes = (document.getElementById("scNotesInput")?.value || "").trim();
      if (!party || amount <= 0) { showToast("Enter customer/bank name and a valid amount!", "amber"); return; }
      const refNo = generateNextStoreCashRef();
      const entry = { id: "sc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), refNo, dateIso, branch, type, party, billRef, purpose, handledBy, notes, amount, updatedAt: Date.now() };
      if (!Array.isArray(state.storeCash)) state.storeCash = [];
      state.storeCash.unshift(entry);
      let linkedPc = null;
      const autoAddPetty = document.getElementById("scAutoAddToPettyToggle")?.checked !== false;
      if (type === "CASH_OUT" && purpose === "Transfer to Counter Petty Cash" && autoAddPetty) {
        if (!Array.isArray(state.pettyCash)) state.pettyCash = [];
        linkedPc = { id: "pc_" + (Date.now() + 1) + "_" + Math.random().toString(36).slice(2, 6), type: "LOAD", dateIso, branch, category: "Store Cash Transfer", amount, paidByStaff: handledBy, paymentSource: "Counter Petty Cash Box", accountCode: "COUNTER_CASH", description: `Transferred from Store Cash (${refNo}) — ${party}`, voucher: generateNextVoucherNumber(), reimbursed: true, settledVia: "", settledBy: "", settledAt: "", enteredBy: handledBy, updatedAt: Date.now() };
        state.pettyCash.unshift(linkedPc);
      }
      persistDatabaseToStorage();
      document.getElementById("scPartyInput").value = ""; document.getElementById("scAmountInput").value = ""; document.getElementById("scBillRefInput").value = ""; document.getElementById("scNotesInput").value = "";
      initStoreCashForm(); renderStoreCashLedger(); if (linkedPc) renderPettyCashLedger();
      if (state.sheetSyncUrl) { fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertStoreCash", entry }) }).catch(() => {}); if (linkedPc) fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertPettyCash", entry: linkedPc }) }).catch(() => {}); }
      showToast(linkedPc ? `Saved ${refNo} & credited Counter Petty Cash!` : `Saved ${refNo} (₹${formatINR(amount)})!`, "emerald");
    }
    function deleteStoreCashEntry(id) { if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) return; recordDeletedId(id); state.storeCash = (state.storeCash || []).filter(x => x.id !== id); saveLocalOnly(); renderStoreCashLedger(); if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud(); if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("STORE_CASH", id); showToast("Store cash entry deleted.", "amber"); }
    function renderStoreCashLedger() {
      const list = state.storeCash || []; let cashIn = 0, bankDep = 0, cashOut = 0;
      list.forEach(c => { const a = Number(c.amount) || 0; if (c.type === "CASH_IN") cashIn += a; else if (c.type === "BANK_DEPOSIT") bankDep += a; else cashOut += a; });
      const netDrawer = cashIn - bankDep - cashOut;
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt("scKpiDrawer", `₹${formatINR(netDrawer)}`); setTxt("scKpiCashIn", `₹${formatINR(cashIn)}`); setTxt("scKpiDeposited", `₹${formatINR(bankDep)}`); setTxt("scKpiCashOut", `₹${formatINR(cashOut)}`); setTxt("storeCashBalanceBadge", `₹${formatINR(netDrawer)}`);
      const tF = document.getElementById("scFilterType")?.value || "ALL"; const brF = document.getElementById("scFilterBranch")?.value || "ALL"; const moF = document.getElementById("scFilterMonth")?.value || "";
      const filtered = list.filter(c => (tF === "ALL" || c.type === tF) && (brF === "ALL" || c.branch === brF) && (!moF || String(c.dateIso || "").startsWith(moF)));
      const canManage = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      const tbody = document.getElementById("storeCashTableBody"); if (!tbody) return;
      if (filtered.length === 0) { tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">No store cash entries recorded for this filter.</td></tr>`; return; }
      tbody.innerHTML = filtered.map(c => {
        const isIn = c.type === "CASH_IN";
        const delBtn = canManage ? `<button type="button" onclick="deleteStoreCashEntry('${c.id}')" class="p-1 rounded bg-[#1e293b] text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer">✕</button>` : "";
        return `<tr class="hover:bg-slate-800/40"><td class="py-2.5 px-2 whitespace-nowrap"><div class="font-mono font-bold text-cyan-300">${escapeHtml(c.refNo || "")}</div><div class="text-[10px] text-slate-400 font-mono">${escapeHtml(c.dateIso || "")}</div></td><td class="py-2.5 px-2 whitespace-nowrap"><span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${isIn ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">${escapeHtml(c.type || "")}</span><div class="text-[10px] text-slate-400 mt-0.5">${escapeHtml(c.branch || "")} • ${escapeHtml(c.handledBy || "")}</div></td><td class="py-2.5 px-2"><div class="font-semibold text-white">${escapeHtml(c.party || "")}</div><div class="text-[10px] text-slate-400">${escapeHtml(c.purpose || "")}${c.billRef ? " • Ref: " + escapeHtml(c.billRef) : ""}</div></td><td class="py-2.5 px-2 text-right font-mono font-extrabold whitespace-nowrap ${isIn ? "text-emerald-300" : "text-amber-300"}">${isIn ? "+" : "-"}₹${formatINR(c.amount)}</td><td class="py-2.5 px-2 text-right whitespace-nowrap">${delBtn}</td></tr>`;
      }).join("");
    }
    function exportStoreCashCSV() { downloadCSVFile(`Media_Faktory_Store_Cash_${getTodayIsoLocal()}.csv`, ["Ref #", "Date", "Branch", "Type", "Party", "Bill Ref", "Purpose", "Handled By", "Notes", "Amount"], (state.storeCash || []).map(c => [c.refNo, c.dateIso, c.branch, c.type, c.party, c.billRef, c.purpose, c.handledBy, c.notes, c.type === "CASH_IN" ? c.amount : -c.amount])); }
    function exportStoreCashPDF() { const win = window.open("", "_blank"); if (!win) return; const rows = (state.storeCash || []).map(c => `<tr><td>${escapeHtml(c.refNo||"")}</td><td>${escapeHtml(c.dateIso||"")}</td><td>${escapeHtml(c.type||"")}</td><td>${escapeHtml(c.party||"")}</td><td style="text-align:right">${c.type==="CASH_IN"?"+":"-"}₹${formatINR(c.amount)}</td></tr>`).join(""); win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Store Cash Book</title><style>body{font-family:sans-serif;padding:24px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}</style></head><body><h2>Media Faktory — Store Cash Book</h2><table><tr><th>Ref</th><th>Date</th><th>Type</th><th>Party</th><th>Amount</th></tr>${rows}</table><script>window.onload=function(){setTimeout(function(){window.print();},250);}<\/script></body></html>`); win.document.close(); }
    function copyStoreCashWhatsApp() { const lines = ["*Media Faktory — Store Cash Summary*", ""]; (state.storeCash || []).slice(0, 15).forEach(c => lines.push(`• *${c.refNo}* (${c.dateIso}): ${c.party} — *${c.type === "CASH_IN" ? "+" : "-"}₹${formatINR(c.amount)}*`)); copyTextToClipboard(lines.join("\n"), "Store Cash summary copied!"); }
    function initFreelanceForm() { const dInp = document.getElementById("flDateInput"); if (dInp && !dInp.value) dInp.value = getTodayIsoLocal(); const tInp = document.getElementById("flTechInput"); if (tInp && currentUser && (currentUser.displayName === "Rijil" || currentUser.displayName === "Rinoj")) tInp.value = currentUser.displayName; }
    function saveFreelanceWorkEntry() {
      const tech = document.getElementById("flTechInput")?.value || "Rijil";
      const dateIso = document.getElementById("flDateInput")?.value || getTodayIsoLocal();
      const workType = document.getElementById("flWorkTypeInput")?.value || "Custom PC Assembly";
      const amount = Math.max(0, parseFloat(document.getElementById("flAmountInput")?.value) || 0);
      const branch = document.getElementById("flBranchInput")?.value || "Calicut";
      const customerRef = (document.getElementById("flCustomerRefInput")?.value || "").trim();
      const details = (document.getElementById("flDetailsInput")?.value || "").trim();
      if (amount <= 0 || !details) { showToast("Enter a valid payout amount and work details!", "amber"); return; }
      const entry = { id: "fl_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6), dateIso, tech, branch, workType, customerRef, details, amount, status: "UNPAID", payoutBatchId: "", paymentMode: "", utrRef: "", paidDate: "", enteredBy: currentUser ? currentUser.displayName : tech, updatedAt: Date.now() };
      if (!Array.isArray(state.freelanceWork)) state.freelanceWork = [];
      state.freelanceWork.unshift(entry); persistDatabaseToStorage();
      document.getElementById("flAmountInput").value = ""; document.getElementById("flCustomerRefInput").value = ""; document.getElementById("flDetailsInput").value = "";
      renderFreelanceLedger();
      if (state.sheetSyncUrl) fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertFreelanceWork", entry }) }).catch(() => {});
      showToast(`Logged ₹${formatINR(amount)} freelance job for ${tech}!`, "emerald");
    }
    const saveFreelanceEntry = saveFreelanceWorkEntry;
    function openFreelanceSettlePrompt(techName) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) { showToast("Only Admin or Accounts (Athulya) can settle payouts.", "amber"); return; }
      const unpaid = (state.freelanceWork || []).filter(f => f.tech === techName && f.status !== "PAID");
      if (unpaid.length === 0) { showToast(`No unpaid jobs pending for ${techName}.`, "amber"); return; }
      const batchId = `MF-PAY-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`; const paidDate = getTodayIsoLocal(); let totalPaid = 0;
      unpaid.forEach(f => { f.status = "PAID"; f.payoutBatchId = batchId; f.paymentMode = "Bank Transfer / UPI"; f.paidDate = paidDate; f.updatedAt = Date.now(); totalPaid += Number(f.amount) || 0; if (state.sheetSyncUrl) fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertFreelanceWork", entry: f }) }).catch(() => {}); });
      persistDatabaseToStorage(); renderFreelanceLedger();
      copyTextToClipboard(`*Media Faktory — Freelance Payout Receipt*\n*Technician:* ${techName}\n*Batch ID:* ${batchId}\n*Jobs Settled:* ${unpaid.length}\n*Total Paid:* ₹${formatINR(totalPaid)}/-\n*Date:* ${paidDate}`, `Settled ₹${formatINR(totalPaid)} for ${techName} & copied WhatsApp receipt!`);
    }
    const settleFreelanceTechAll = openFreelanceSettlePrompt;
    function deleteFreelanceEntry(id) { if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) return; recordDeletedId(id); state.freelanceWork = (state.freelanceWork || []).filter(x => x.id !== id); saveLocalOnly(); renderFreelanceLedger(); if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud(); if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("FREELANCE", id); showToast("Freelance entry deleted.", "amber"); }
    function renderFreelanceLedger() {
      const list = state.freelanceWork || []; let rijilDue = 0, rijilCnt = 0, rinojDue = 0, rinojCnt = 0, paidTotal = 0;
      list.forEach(f => { const a = Number(f.amount) || 0; if (f.status === "PAID") paidTotal += a; else if (f.tech === "Rijil") { rijilDue += a; rijilCnt++; } else if (f.tech === "Rinoj") { rinojDue += a; rinojCnt++; } });
      const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      setTxt("flKpiRijilDue", `₹${formatINR(rijilDue)}`); setTxt("flKpiRijilCount", `${rijilCnt} unpaid jobs`); setTxt("flKpiRinojDue", `₹${formatINR(rinojDue)}`); setTxt("flKpiRinojCount", `${rinojCnt} unpaid jobs`); setTxt("flKpiPaidTotal", `₹${formatINR(paidTotal)}`); setTxt("freelanceUnpaidBadge", `₹${formatINR(rijilDue + rinojDue)} Due`);
      const canManage = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      const rjBtn = document.getElementById("flSettleRijilBtn"); const rnBtn = document.getElementById("flSettleRinojBtn");
      if (rjBtn) rjBtn.classList.toggle("hidden", !canManage || rijilDue <= 0); if (rnBtn) rnBtn.classList.toggle("hidden", !canManage || rinojDue <= 0);
      const tF = document.getElementById("flFilterTech")?.value || "ALL"; const sF = document.getElementById("flFilterStatus")?.value || "ALL"; const moF = document.getElementById("flFilterMonth")?.value || "";
      const filtered = list.filter(f => (tF === "ALL" || f.tech === tF) && (sF === "ALL" || (sF === "PAID" ? f.status === "PAID" : f.status !== "PAID")) && (!moF || String(f.dateIso || "").startsWith(moF)));
      const tbody = document.getElementById("freelanceTableBody"); if (!tbody) return;
      if (filtered.length === 0) { tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">No freelance jobs match this filter.</td></tr>`; return; }
      tbody.innerHTML = filtered.map(f => { const isPaid = f.status === "PAID"; const delBtn = canManage ? `<button type="button" onclick="deleteFreelanceEntry('${f.id}')" class="p-1 rounded bg-[#1e293b] text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer">✕</button>` : ""; return `<tr class="hover:bg-slate-800/40"><td class="py-2.5 px-2 whitespace-nowrap"><div class="font-bold text-cyan-300">${escapeHtml(f.tech || "")}</div><div class="text-[10px] text-slate-400 font-mono">${escapeHtml(f.dateIso || "")} • ${escapeHtml(f.branch || "")}</div></td><td class="py-2.5 px-2"><div class="font-semibold text-white">${escapeHtml(f.workType || "")}${f.customerRef ? ` (${escapeHtml(f.customerRef)})` : ""}</div><div class="text-[10px] text-slate-400">${escapeHtml(f.details || "")}</div></td><td class="py-2.5 px-2 text-right font-mono font-extrabold text-emerald-300 whitespace-nowrap">₹${formatINR(f.amount)}</td><td class="py-2.5 px-2 text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${isPaid ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}">${isPaid ? "Paid (" + escapeHtml(f.payoutBatchId || "") + ")" : "Unpaid"}</span></td><td class="py-2.5 px-2 text-right whitespace-nowrap">${delBtn}</td></tr>`; }).join("");
    }
    function exportFreelanceCSV() { downloadCSVFile(`Media_Faktory_Freelance_Payouts_${getTodayIsoLocal()}.csv`, ["Date", "Technician", "Branch", "Work Type", "Customer Ref", "Details", "Amount", "Status", "Batch ID", "Paid Date"], (state.freelanceWork || []).map(f => [f.dateIso, f.tech, f.branch, f.workType, f.customerRef, f.details, f.amount, f.status, f.payoutBatchId || "", f.paidDate || ""])); }
    function exportFreelancePDF() { const win = window.open("", "_blank"); if (!win) return; const rows = (state.freelanceWork || []).map(f => `<tr><td>${escapeHtml(f.dateIso||"")}</td><td>${escapeHtml(f.tech||"")}</td><td>${escapeHtml(f.workType||"")} — ${escapeHtml(f.details||"")}</td><td style="text-align:right">₹${formatINR(f.amount)}</td><td>${escapeHtml(f.status||"")}</td></tr>`).join(""); win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Freelance Statement</title><style>body{font-family:sans-serif;padding:24px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}</style></head><body><h2>Media Faktory — Freelance Payout Statement</h2><table><tr><th>Date</th><th>Tech</th><th>Details</th><th>Amount</th><th>Status</th></tr>${rows}</table><script>window.onload=function(){setTimeout(function(){window.print();},250);}<\/script></body></html>`); win.document.close(); }
