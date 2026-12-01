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
      if (!isAdminUser()) {
        showToast("Only Admin (Ashwin) can delete submitted reports.", "amber");
        return;
      }
      recordDeletedId(repId);
      state.staffReports = state.staffReports.filter(r => r.id !== repId);
      persistDatabaseToStorage();
      refreshAllViews();
      showToast("Report deleted.", "amber");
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
    // V4.6 SUB-TAB PETTY CASH, STORE CASH LEDGER & FREELANCE PAYOUTS ENGINE
    // =========================================================================
    const PC_EXPENSE_CATS = ["Courier / Shipping", "Tea / Refreshments", "Local Transport / Fuel", "Office Supplies / Stationery", "Spares / Consumables", "Utilities / Internet / EB", "Staff Advance", "Misc / Other"];
    const PC_LOAD_CATS = ["Cash Float Top-Up (Admin)", "GPay Transfer to Athulya", "Store Cash Transfer", "Bank ATM Withdrawal", "Opening Balance", "Other Cash In"];

    function getPettyAccountLabel(code) {
      if (code === "ATHULYA_GPAY") return "📱 Athulya GPay Petty";
      if (code === "STAFF_POCKET") return "👤 Staff Pocket";
      return "💵 Counter Cash Box";
    }

    function generateNextVoucherNumber() {
      const prefix = `MF-VCH-${new Date().getFullYear()}-`;
      let maxSeq = 0;
      (state.pettyCash || []).forEach(e => { const v = String(e.voucher || "").toUpperCase(); if (v.startsWith(prefix)) { const n = parseInt(v.slice(prefix.length), 10); if (!isNaN(n) && n > maxSeq) maxSeq = n; } });
      return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
    }
    function refreshNextVoucherInput() { const el = document.getElementById("pcVoucherInput"); if (el) el.value = generateNextVoucherNumber(); }

    function switchReportsSubTab(subTab) {
      const tabs = ["work", "petty", "storecash", "freelance"];
      tabs.forEach(t => {
        const p = document.getElementById("repSubPanel_" + t);
        if (p) p.classList.toggle("hidden", t !== subTab);
        const b = document.getElementById("repSubTabBtn_" + t);
        if (!b) return;
        const activeMap = { work: "bg-rose-600 text-white", petty: "bg-amber-500 text-slate-950", storecash: "bg-emerald-600 text-white", freelance: "bg-cyan-600 text-white" };
        const idleMap = { work: "bg-[#0f172a] hover:bg-slate-800 text-slate-300 border border-[#334155]", petty: "bg-[#0f172a] hover:bg-slate-800 text-amber-300 border border-amber-500/40", storecash: "bg-[#0f172a] hover:bg-slate-800 text-emerald-300 border border-emerald-500/40", freelance: "bg-[#0f172a] hover:bg-slate-800 text-cyan-300 border border-cyan-500/40" };
        b.className = "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow transition cursor-pointer " + (t === subTab ? activeMap[t] : idleMap[t]);
      });
      if (subTab === "petty") { syncPettyCashRoleUI(); renderPettyCashLedger(); }
      if (subTab === "storecash") { syncStoreCashAndFreelanceUI(); renderStoreCashLedger(); }
      if (subTab === "freelance") { syncStoreCashAndFreelanceUI(); renderFreelanceLedger(); }
    }

    function syncPettyCashRoleUI() {
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      const btnLoad = document.getElementById("pcModeBtn_LOAD");
      if (btnLoad) btnLoad.classList.toggle("hidden", !isAcc);
      if (!isAcc && document.getElementById("pcEntryTypeInput")?.value === "LOAD") setPettyCashMode("EXPENSE");
      const pb = document.getElementById("pcPaidByInput"); if (pb && !pb.value && currentUser) pb.value = currentUser.displayName;
      const dt = document.getElementById("pcDateInput"); if (dt && !dt.value) dt.value = getTodayIsoLocal();
      refreshNextVoucherInput(); updatePettyCashUnpaidBadge();
    }
    function updatePettyCashUnpaidBadge() {
      const b = document.getElementById("pettyUnpaidCountBadge"); if (!b) return;
      const c = (state.pettyCash || []).filter(e => e.type === "EXPENSE" && e.paymentSource === "STAFF_POCKET" && !e.reimbursed).length;
      b.textContent = c > 0 ? `${c} Unpaid` : "OK";
    }
    function setPettyCashMode(mode) {
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      if (mode === "LOAD" && !isAcc) { showToast("Only Accounts & Admin can load petty cash.", "amber"); return; }
      const isLoad = mode === "LOAD";
      document.getElementById("pcEntryTypeInput").value = isLoad ? "LOAD" : "EXPENSE";
      document.getElementById("pcModeBtn_EXPENSE").className = !isLoad ? "py-2 rounded-lg text-xs font-bold bg-rose-600 text-white shadow cursor-pointer" : "py-2 rounded-lg text-xs font-semibold text-slate-300 cursor-pointer";
      document.getElementById("pcModeBtn_LOAD").className = isLoad ? "py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow cursor-pointer" : "py-2 rounded-lg text-xs font-semibold text-slate-300 cursor-pointer";
      document.getElementById("pcCategoryLabel").textContent = isLoad ? "Cash Load Source" : "Expense Category";
      document.getElementById("pcCategoryInput").innerHTML = (isLoad ? PC_LOAD_CATS : PC_EXPENSE_CATS).map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
      document.getElementById("pcLoadAccountRow").classList.toggle("hidden", !isLoad);
      document.getElementById("pcExpenseSourceRow").classList.toggle("hidden", isLoad);
      document.getElementById("pcDescLabel").textContent = isLoad ? "Loaded By / Reference Note *" : "Paid To / Expense Details *";
      document.getElementById("pcSubmitBtn").textContent = isLoad ? "➕ Load Petty Cash / Athulya GPay" : "➖ Submit Expense Voucher";
      document.getElementById("pcSubmitBtn").className = isLoad ? "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer" : "w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow cursor-pointer";
      refreshNextVoucherInput();
    }
    function savePettyCashEntry() {
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      let type = document.getElementById("pcEntryTypeInput")?.value || "EXPENSE"; if (type === "LOAD" && !isAcc) type = "EXPENSE";
      const dateIso = document.getElementById("pcDateInput")?.value || getTodayIsoLocal();
      const branch = document.getElementById("pcBranchInput")?.value || "Calicut";
      const amount = Math.round(parseFloat(document.getElementById("pcAmountInput")?.value) || 0);
      const category = document.getElementById("pcCategoryInput")?.value || "Misc / Other";
      const loadAcc = document.getElementById("pcLoadAccountInput")?.value || "ATHULYA_GPAY";
      const paymentSource = type === "LOAD" ? loadAcc : (document.getElementById("pcPaymentSourceInput")?.value || "STAFF_POCKET");
      const paidByStaff = type === "LOAD" ? (loadAcc === "ATHULYA_GPAY" ? "Athulya" : (currentUser?.displayName || "Accounts")) : (paymentSource === "ATHULYA_GPAY" ? "Athulya" : (document.getElementById("pcPaidByInput")?.value || currentUser?.displayName || "Staff").trim());
      const description = (document.getElementById("pcDescInput")?.value || "").trim();
      const voucher = generateNextVoucherNumber();
      if (amount <= 0 || !description) { showToast("Enter valid amount & details!", "amber"); return; }
      const nowTs = Date.now(); const isDirect = paymentSource === "COUNTER_CASH" || paymentSource === "ATHULYA_GPAY";
      const entry = { id: "pc_" + nowTs + "_" + Math.random().toString(36).slice(2, 6), type, dateIso, branch, amount, category, description, voucher, paidByStaff, paymentSource, reimbursed: type === "LOAD" ? true : isDirect, settledVia: type === "LOAD" ? (loadAcc === "ATHULYA_GPAY" ? "Athulya GPay Load" : "Counter Cash Load") : (paymentSource === "ATHULYA_GPAY" ? "Athulya GPay" : (paymentSource === "COUNTER_CASH" ? "Petty Cash" : "")), settledBy: isDirect ? (currentUser?.displayName || "Staff") : "", settledAt: isDirect ? getTodayIsoLocal() : "", enteredBy: currentUser?.displayName || "Staff", createdAt: nowTs, updatedAt: nowTs };
      if (!Array.isArray(state.pettyCash)) state.pettyCash = [];
      state.pettyCash.unshift(entry);
      document.getElementById("pcAmountInput").value = ""; document.getElementById("pcDescInput").value = "";
      refreshNextVoucherInput(); persistDatabaseToStorage(); renderPettyCashLedger(); syncPettyCashToGoogleSheet(entry);
      showToast(`Saved ${voucher} (₹${formatINR(amount)})!`, "emerald");
    }
    function markPettyCashReimbursed(id, via) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) { showToast("Accounts / Admin only.", "amber"); return; }
      const e = (state.pettyCash || []).find(x => x.id === id); if (!e) return;
      if (via === "UNPAID") { e.reimbursed = false; e.settledVia = ""; e.settledBy = ""; e.settledAt = ""; }
      else { e.reimbursed = true; e.settledVia = via; e.settledBy = currentUser?.displayName || "Accounts"; e.settledAt = getTodayIsoLocal(); }
      e.updatedAt = Date.now(); persistDatabaseToStorage(); renderPettyCashLedger(); syncPettyCashToGoogleSheet(e);
      showToast(via === "UNPAID" ? "Marked Unpaid." : `✅ Paid via ${via}!`, "emerald");
    }
    function deletePettyCashEntry(id) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) return;
      recordDeletedId(id); state.pettyCash = (state.pettyCash || []).filter(x => x.id !== id);
      persistDatabaseToStorage(); renderPettyCashLedger(); refreshNextVoucherInput(); showToast("Entry deleted.", "amber");
    }
    function getFilteredPettyCashSummary() {
      const bf = document.getElementById("pcFilterBranch")?.value || "ALL", tf = document.getElementById("pcFilterType")?.value || "ALL", af = document.getElementById("pcFilterAccount")?.value || "ALL", mf = document.getElementById("pcFilterMonth")?.value || "";
      const all = (state.pettyCash || []).filter(e => bf === "ALL" || e.branch === bf).slice().sort((a, b) => (a.dateIso || "").localeCompare(b.dateIso || "") || Number(a.createdAt || 0) - Number(b.createdAt || 0));
      let cashInHand = 0, gpayBalance = 0, pendingReimb = 0;
      all.forEach(e => { const amt = Number(e.amount) || 0; if (e.type === "LOAD") { if (e.paymentSource === "ATHULYA_GPAY") gpayBalance += amt; else cashInHand += amt; } else { if (e.paymentSource === "ATHULYA_GPAY") gpayBalance -= amt; else if (e.paymentSource === "COUNTER_CASH" || !e.paymentSource) cashInHand -= amt; else if (e.paymentSource === "STAFF_POCKET") { if (!e.reimbursed) pendingReimb += amt; else if (e.settledVia === "Petty Cash") cashInHand -= amt; else if (e.settledVia === "Athulya GPay") gpayBalance -= amt; } } });
      const entries = all.filter(e => { if (mf && String(e.dateIso || "").slice(0, 7) !== mf) return false; if (af !== "ALL" && (e.paymentSource || "COUNTER_CASH") !== af && !(af === "ATHULYA_GPAY" && e.settledVia === "Athulya GPay") && !(af === "COUNTER_CASH" && e.settledVia === "Petty Cash")) return false; if (tf === "LOAD" && e.type !== "LOAD") return false; if (tf === "EXPENSE" && e.type !== "EXPENSE") return false; if (tf === "UNPAID" && !(e.type === "EXPENSE" && e.paymentSource === "STAFF_POCKET" && !e.reimbursed)) return false; if (tf === "PAID" && !(e.type === "EXPENSE" && e.reimbursed)) return false; return true; });
      return { entries: entries.reverse(), cashInHand, gpayBalance, pendingReimb, totalLoaded: entries.filter(e => e.type === "LOAD").reduce((s, e) => s + (Number(e.amount) || 0), 0), totalSpent: entries.filter(e => e.type === "EXPENSE").reduce((s, e) => s + (Number(e.amount) || 0), 0) };
    }
    function renderPettyCashLedger() {
      updatePettyCashUnpaidBadge(); const tbody = document.getElementById("pettyCashTableBody"); if (!tbody) return;
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      const { entries, cashInHand, gpayBalance, pendingReimb, totalLoaded, totalSpent } = getFilteredPettyCashSummary();
      document.getElementById("pcKpiBalance").textContent = `₹${formatINR(cashInHand)}`;
      document.getElementById("pcKpiGpayBalance").textContent = `₹${formatINR(gpayBalance)}`;
      document.getElementById("pcKpiPendingReimb").textContent = `₹${formatINR(pendingReimb)}`;
      document.getElementById("pcKpiLoaded").textContent = `₹${formatINR(totalLoaded)}`;
      document.getElementById("pcKpiSpent").textContent = `₹${formatINR(totalSpent)}`;
      if (!entries.length) { tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">No entries match filter.</td></tr>`; return; }
      tbody.innerHTML = entries.map(e => {
        const isLoad = e.type === "LOAD", isPocket = e.paymentSource === "STAFF_POCKET", isGpay = e.paymentSource === "ATHULYA_GPAY";
        const st = isLoad ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold ${isGpay ? "bg-indigo-500/20 text-indigo-200" : "bg-emerald-500/20 text-emerald-300"}">${isGpay ? "📱 GPay Load" : "💵 Cash Load"}</span>` : (isGpay ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-200">📱 Athulya GPay</span>` : (!isPocket ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-300">💵 Counter Cash</span>` : (e.reimbursed ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">✅ Paid (${escapeHtml(e.settledVia || "")})</span>${isAcc ? ` <button onclick="markPettyCashReimbursed('${e.id}','UNPAID')" class="text-[9px] text-slate-400 underline cursor-pointer">Undo</button>` : ""}` : (isAcc ? `<div class="flex flex-wrap justify-center gap-1"><button onclick="markPettyCashReimbursed('${e.id}','Athulya GPay')" class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-600 text-white cursor-pointer">📱 GPay</button><button onclick="markPettyCashReimbursed('${e.id}','Petty Cash')" class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white cursor-pointer">💵 Cash</button><button onclick="markPettyCashReimbursed('${e.id}','Bank/UPI')" class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-cyan-600 text-white cursor-pointer">🏦 Bank</button></div>` : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">⏳ Unpaid</span>`))));
        return `<tr class="hover:bg-slate-800/40"><td class="py-2 px-2 font-mono text-[11px] whitespace-nowrap"><div class="font-bold text-emerald-300">${escapeHtml(e.voucher || "—")}</div><div class="text-[10px] text-slate-400">${escapeHtml(formatSheetDate(e.dateIso))}</div></td><td class="py-2 px-2"><span class="text-slate-200 font-semibold">${escapeHtml(e.category)}</span><div class="text-[10px] text-cyan-300">${getPettyAccountLabel(e.paymentSource)} • ${escapeHtml(e.paidByStaff || "Staff")}</div></td><td class="py-2 px-2 text-slate-200">${escapeHtml(e.description)}</td><td class="py-2 px-2 text-right font-mono font-bold ${isLoad ? "text-emerald-300" : "text-rose-300"}">${isLoad ? "+" : "-"}₹${formatINR(e.amount)}</td><td class="py-2 px-2 text-center">${st}</td><td class="py-2 px-2 text-right">${isAcc ? `<button onclick="deletePettyCashEntry('${e.id}')" class="p-1 text-slate-500 hover:text-red-400 cursor-pointer">✕</button>` : ""}</td></tr>`;
      }).join("");
    }
    async function syncPettyCashToGoogleSheet(entry) { if (!state.sheetSyncUrl || !entry) return; try { await fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertPettyCash", entry: { ...entry, paymentSource: getPettyAccountLabel(entry.paymentSource) } }) }); } catch {} }
    function copyPettyCashWhatsApp() { const { entries, cashInHand, gpayBalance, pendingReimb } = getFilteredPettyCashSummary(); copyTextToClipboard([`*Media Faktory — Petty Cash & Athulya GPay*`, `💵 Counter Cash: ₹${formatINR(cashInHand)}/- | 📱 Athulya GPay: ₹${formatINR(gpayBalance)}/- | ⏳ Unpaid: ₹${formatINR(pendingReimb)}/-`, ``, ...entries.slice(0, 10).map(e => `${e.type === "LOAD" ? "➕" : "➖"} *${e.voucher || ""}* (${formatSheetDate(e.dateIso)}): ${e.description} — ₹${formatINR(e.amount)}`)].join("\n"), "Petty Cash WA summary copied!"); }
    function exportPettyCashCSV() { const { entries } = getFilteredPettyCashSummary(); downloadCSVFile(`MF_Petty_Cash_${getTodayIsoLocal()}.csv`, ["Voucher #", "Date", "Branch", "Type", "Account", "Category", "Staff", "Description", "Amount", "Status", "Settled Via"], entries.map(e => [e.voucher || "", e.dateIso, e.branch, e.type, getPettyAccountLabel(e.paymentSource), e.category, e.paidByStaff || "", e.description, e.type === "LOAD" ? e.amount : -e.amount, e.reimbursed ? "Paid" : "Unpaid", e.settledVia || ""])); }
    function exportPettyCashPDF() { const { entries, cashInHand, gpayBalance, pendingReimb } = getFilteredPettyCashSummary(); printHtmlDocumentSafely(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>MF_Petty_Cash</title><style>body{font-family:Inter,sans-serif;padding:24px;}table{width:100%;border-collapse:collapse;font-size:11px;}th,td{border:1px solid #cbd5e1;padding:6px;text-align:center;}th{background:#f1f5f9;}</style></head><body><h2>Media Faktory — Petty Cash &amp; Athulya GPay Statement</h2><p>Counter Cash: <strong>₹${formatINR(cashInHand)}/-</strong> | Athulya GPay: <strong>₹${formatINR(gpayBalance)}/-</strong> | Unpaid to Staff: <strong>₹${formatINR(pendingReimb)}/-</strong></p><table><tr><th>Voucher #</th><th>Date</th><th>Account</th><th>Staff</th><th>Details</th><th>Amount</th><th>Status</th></tr>${entries.map(e => `<tr><td>${escapeHtml(e.voucher || "")}</td><td>${escapeHtml(formatSheetDate(e.dateIso))}</td><td>${escapeHtml(getPettyAccountLabel(e.paymentSource))}</td><td>${escapeHtml(e.paidByStaff || "")}</td><td style="text-align:left;">${escapeHtml(e.description)}</td><td>${e.type === "LOAD" ? "+" : "-"}₹${formatINR(e.amount)}</td><td>${e.reimbursed ? "Paid" : "UNPAID"}</td></tr>`).join("")}</table></body></html>`); }

    // -------------------------------------------------------------------------
    // STORE CASH & BANK DEPOSIT LEDGER (V4.6)
    // -------------------------------------------------------------------------
    function generateNextStoreCashRef() {
      const prefix = `MF-CSH-${new Date().getFullYear()}-`;
      let maxSeq = 0;
      (state.storeCash || []).forEach(e => { const r = String(e.refNo || "").toUpperCase(); if (r.startsWith(prefix)) { const n = parseInt(r.slice(prefix.length), 10); if (!isNaN(n) && n > maxSeq) maxSeq = n; } });
      return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
    }
    function setStoreCashMode(mode) {
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      if (mode !== "CASH_IN" && !isAcc) { showToast("Only Accounts & Admin can log Bank Deposits or Cash Out.", "amber"); return; }
      document.getElementById("scEntryTypeInput").value = mode;
      ["CASH_IN", "BANK_DEPOSIT", "CASH_OUT"].forEach(m => {
        const b = document.getElementById("scModeBtn_" + m); if (!b) return;
        const cols = { CASH_IN: "bg-emerald-600 text-white", BANK_DEPOSIT: "bg-indigo-600 text-white", CASH_OUT: "bg-amber-500 text-slate-950" };
        b.className = "py-2 rounded-lg text-[11px] font-bold cursor-pointer " + (m === mode ? cols[m] + " shadow" : "text-slate-300 hover:text-white");
      });
      document.getElementById("scPurposeRow").classList.toggle("hidden", mode !== "CASH_OUT");
      document.getElementById("scPartyLabel").textContent = mode === "CASH_IN" ? "Customer Name *" : (mode === "BANK_DEPOSIT" ? "Bank Account *" : "Paid To / Recipient *");
      document.getElementById("scPartyInput").value = mode === "BANK_DEPOSIT" ? "Canara Bank — Chalappuram" : "";
      document.getElementById("scBillRefLabel").textContent = mode === "BANK_DEPOSIT" ? "Deposit Slip / Ref #" : "Bill / Quote / Ticket #";
      document.getElementById("scSubmitBtn").textContent = mode === "CASH_IN" ? "📥 Record Customer Cash Received" : (mode === "BANK_DEPOSIT" ? "🏦 Record Bank Deposit" : "💸 Record Counter Cash Out");
      toggleStoreCashAutoPetty();
    }
    function toggleStoreCashAutoPetty() {
      const wrap = document.getElementById("scAutoPettyWrap");
      const p = document.getElementById("scPurposeInput")?.value || "";
      if (wrap) wrap.classList.toggle("hidden", p !== "Transfer to Counter Petty Cash");
    }
    function saveStoreCashEntry() {
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      let type = document.getElementById("scEntryTypeInput")?.value || "CASH_IN";
      if (type !== "CASH_IN" && !isAcc) type = "CASH_IN";
      const dateIso = document.getElementById("scDateInput")?.value || getTodayIsoLocal();
      const branch = document.getElementById("scBranchInput")?.value || "Calicut";
      const amount = Math.round(parseFloat(document.getElementById("scAmountInput")?.value) || 0);
      const party = (document.getElementById("scPartyInput")?.value || "").trim();
      const billRef = (document.getElementById("scBillRefInput")?.value || "").trim();
      const purpose = type === "CASH_OUT" ? (document.getElementById("scPurposeInput")?.value || "Direct Store Expense") : (type === "BANK_DEPOSIT" ? "Bank Deposit" : "Customer Cash Payment");
      const handledBy = (document.getElementById("scHandledByInput")?.value || currentUser?.displayName || "Staff").trim();
      const notes = (document.getElementById("scNotesInput")?.value || "").trim();
      const refNo = generateNextStoreCashRef();
      if (amount <= 0 || !party) { showToast("Enter valid amount and customer/bank name!", "amber"); return; }
      const nowTs = Date.now();
      const entry = { id: "sc_" + nowTs + "_" + Math.random().toString(36).slice(2, 6), refNo, type, dateIso, branch, amount, party, billRef, purpose, handledBy, notes, createdAt: nowTs, updatedAt: nowTs };
      if (!Array.isArray(state.storeCash)) state.storeCash = [];
      state.storeCash.unshift(entry);
      if (type === "CASH_OUT" && purpose === "Transfer to Counter Petty Cash" && document.getElementById("scAutoAddToPettyToggle")?.checked) {
        const pcVch = generateNextVoucherNumber();
        const pcEntry = { id: "pc_" + (nowTs + 1) + "_" + Math.random().toString(36).slice(2, 6), type: "LOAD", dateIso, branch, amount, category: "Store Cash Transfer", description: `Moved from Store Cash (${refNo}) — ${party}`, voucher: pcVch, paidByStaff: handledBy, paymentSource: "COUNTER_CASH", reimbursed: true, settledVia: "Counter Cash Load", settledBy: handledBy, settledAt: dateIso, enteredBy: handledBy, createdAt: nowTs + 1, updatedAt: nowTs + 1 };
        if (!Array.isArray(state.pettyCash)) state.pettyCash = [];
        state.pettyCash.unshift(pcEntry);
        syncPettyCashToGoogleSheet(pcEntry);
      }
      document.getElementById("scAmountInput").value = ""; document.getElementById("scBillRefInput").value = ""; document.getElementById("scNotesInput").value = "";
      if (type !== "BANK_DEPOSIT") document.getElementById("scPartyInput").value = "";
      persistDatabaseToStorage(); syncStoreCashAndFreelanceUI(); renderStoreCashLedger(); renderPettyCashLedger(); syncStoreCashToGoogleSheet(entry);
      showToast(`Recorded ${refNo} (₹${formatINR(amount)})!`, "emerald");
    }
    function deleteStoreCashEntry(id) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) return;
      recordDeletedId(id); state.storeCash = (state.storeCash || []).filter(x => x.id !== id);
      persistDatabaseToStorage(); syncStoreCashAndFreelanceUI(); renderStoreCashLedger(); showToast("Store cash entry removed.", "amber");
    }
    function getFilteredStoreCashSummary() {
      const bf = document.getElementById("scFilterBranch")?.value || "ALL", tf = document.getElementById("scFilterType")?.value || "ALL", mf = document.getElementById("scFilterMonth")?.value || "";
      const all = (state.storeCash || []).filter(e => bf === "ALL" || e.branch === bf);
      const drawerBal = all.reduce((s, e) => s + (e.type === "CASH_IN" ? (Number(e.amount) || 0) : -(Number(e.amount) || 0)), 0);
      const entries = all.filter(e => (!mf || String(e.dateIso || "").slice(0, 7) === mf) && (tf === "ALL" || e.type === tf));
      const cashIn = entries.filter(e => e.type === "CASH_IN").reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const deposited = entries.filter(e => e.type === "BANK_DEPOSIT").reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const cashOut = entries.filter(e => e.type === "CASH_OUT").reduce((s, e) => s + (Number(e.amount) || 0), 0);
      return { entries, drawerBal, cashIn, deposited, cashOut };
    }
    function renderStoreCashLedger() {
      const { entries, drawerBal, cashIn, deposited, cashOut } = getFilteredStoreCashSummary();
      const badge = document.getElementById("storeCashBalanceBadge"); if (badge) badge.textContent = `₹${formatINR(drawerBal)}`;
      const tbody = document.getElementById("storeCashTableBody"); if (!tbody) return;
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      document.getElementById("scKpiDrawer").textContent = `₹${formatINR(drawerBal)}`;
      document.getElementById("scKpiCashIn").textContent = `₹${formatINR(cashIn)}`;
      document.getElementById("scKpiDeposited").textContent = `₹${formatINR(deposited)}`;
      document.getElementById("scKpiCashOut").textContent = `₹${formatINR(cashOut)}`;
      if (!entries.length) { tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">No store cash entries recorded yet.</td></tr>`; return; }
      tbody.innerHTML = entries.map(e => {
        const badgeCls = e.type === "CASH_IN" ? "bg-emerald-500/20 text-emerald-300" : (e.type === "BANK_DEPOSIT" ? "bg-indigo-500/20 text-indigo-200" : "bg-amber-500/20 text-amber-300");
        const lbl = e.type === "CASH_IN" ? "📥 CASH IN" : (e.type === "BANK_DEPOSIT" ? "🏦 BANK DEP" : "💸 CASH OUT");
        return `<tr class="hover:bg-slate-800/40"><td class="py-2 px-2 font-mono text-[11px] whitespace-nowrap"><div class="font-bold text-emerald-300">${escapeHtml(e.refNo || "—")}</div><div class="text-[10px] text-slate-400">${escapeHtml(formatSheetDate(e.dateIso))}</div></td><td class="py-2 px-2 whitespace-nowrap"><span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${badgeCls}">${lbl}</span><div class="text-[10px] text-slate-400 mt-0.5">${escapeHtml(e.branch)} • ${escapeHtml(e.handledBy || "")}</div></td><td class="py-2 px-2"><div class="font-semibold text-white">${escapeHtml(e.party)} ${e.billRef ? `<span class="font-mono text-[10px] text-cyan-300">(${escapeHtml(e.billRef)})</span>` : ""}</div><div class="text-[10px] text-slate-400">${escapeHtml(e.purpose)}${e.notes ? " — " + escapeHtml(e.notes) : ""}</div></td><td class="py-2 px-2 text-right font-mono font-bold ${e.type === "CASH_IN" ? "text-emerald-300" : "text-amber-300"}">${e.type === "CASH_IN" ? "+" : "-"}₹${formatINR(e.amount)}</td><td class="py-2 px-2 text-right">${isAcc ? `<button onclick="deleteStoreCashEntry('${e.id}')" class="p-1 text-slate-500 hover:text-red-400 cursor-pointer">✕</button>` : ""}</td></tr>`;
      }).join("");
    }
    async function syncStoreCashToGoogleSheet(entry) { if (!state.sheetSyncUrl || !entry) return; try { await fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertStoreCash", entry }) }); } catch {} }
    function copyStoreCashWhatsApp() { const { drawerBal, cashIn, deposited, cashOut } = getFilteredStoreCashSummary(); copyTextToClipboard(`*Media Faktory — Store Cash Closing*\n💵 *Net Cash in Drawer:* ₹${formatINR(drawerBal)}/-\n📥 Customer Cash In: +₹${formatINR(cashIn)}\n🏦 Bank Deposits: -₹${formatINR(deposited)}\n💸 Moved to Petty/Exp: -₹${formatINR(cashOut)}`, "Store Cash closing copied!"); }
    function exportStoreCashCSV() { const { entries } = getFilteredStoreCashSummary(); downloadCSVFile(`MF_Store_Cash_Ledger_${getTodayIsoLocal()}.csv`, ["Ref #", "Date", "Branch", "Type", "Customer / Bank", "Bill / Slip #", "Purpose", "Handled By", "Notes", "Amount"], entries.map(e => [e.refNo, e.dateIso, e.branch, e.type, e.party, e.billRef || "", e.purpose || "", e.handledBy || "", e.notes || "", e.type === "CASH_IN" ? e.amount : -e.amount])); }
    function exportStoreCashPDF() { const { entries, drawerBal, cashIn, deposited, cashOut } = getFilteredStoreCashSummary(); printHtmlDocumentSafely(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>MF_Store_Cash</title><style>body{font-family:Inter,sans-serif;padding:24px;}table{width:100%;border-collapse:collapse;font-size:11px;}th,td{border:1px solid #cbd5e1;padding:6px;text-align:center;}th{background:#f1f5f9;}</style></head><body><h2>Media Faktory — Store Cash &amp; Bank Deposit Ledger</h2><p>Net Cash in Drawer: <strong>₹${formatINR(drawerBal)}/-</strong> | Cash In: +₹${formatINR(cashIn)} | Bank Deposits: -₹${formatINR(deposited)} | Petty/Exp: -₹${formatINR(cashOut)}</p><table><tr><th>Ref #</th><th>Date</th><th>Type</th><th>Party / Bank</th><th>Ref / Purpose</th><th>Amount</th></tr>${entries.map(e => `<tr><td>${escapeHtml(e.refNo)}</td><td>${escapeHtml(formatSheetDate(e.dateIso))}</td><td>${escapeHtml(e.type)}</td><td>${escapeHtml(e.party)}</td><td>${escapeHtml(e.billRef || e.purpose)}</td><td>${e.type === "CASH_IN" ? "+" : "-"}₹${formatINR(e.amount)}</td></tr>`).join("")}</table></body></html>`); }

    // -------------------------------------------------------------------------
    // TECHNICIAN FREELANCE WORK & WEEKLY PAYOUT TRACKER (RIJIL & RINOJ) (V4.6)
    // -------------------------------------------------------------------------
    function saveFreelanceWorkEntry() {
      const dateIso = document.getElementById("flDateInput")?.value || getTodayIsoLocal();
      const tech = document.getElementById("flTechInput")?.value || "Rijil";
      const workType = document.getElementById("flWorkTypeInput")?.value || "Custom PC Assembly";
      const branch = document.getElementById("flBranchInput")?.value || "Calicut";
      const customerRef = (document.getElementById("flCustomerRefInput")?.value || "").trim();
      const amount = Math.round(parseFloat(document.getElementById("flAmountInput")?.value) || 0);
      const details = (document.getElementById("flDetailsInput")?.value || "").trim();
      if (amount <= 0 || !details) { showToast("Enter valid payout amount and work details!", "amber"); return; }
      const nowTs = Date.now();
      const entry = { id: "fl_" + nowTs + "_" + Math.random().toString(36).slice(2, 6), dateIso, tech, workType, branch, customerRef, details, amount, status: "UNPAID", payoutBatchId: "", paymentMode: "", utrRef: "", paidDate: "", enteredBy: currentUser?.displayName || tech, createdAt: nowTs, updatedAt: nowTs };
      if (!Array.isArray(state.freelanceWork)) state.freelanceWork = [];
      state.freelanceWork.unshift(entry);
      document.getElementById("flCustomerRefInput").value = ""; document.getElementById("flAmountInput").value = ""; document.getElementById("flDetailsInput").value = "";
      persistDatabaseToStorage(); renderFreelanceLedger(); syncFreelanceToGoogleSheet(entry);
      showToast(`Logged ₹${formatINR(amount)} freelance work for ${tech}!`, "emerald");
    }
    function openFreelanceSettlePrompt(techName) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) { showToast("Only Accounts & Admin can settle freelance payouts.", "amber"); return; }
      const unpaid = (state.freelanceWork || []).filter(x => x.tech === techName && x.status !== "PAID");
      if (unpaid.length === 0) { showToast(`No unpaid freelance jobs pending for ${techName}.`, "amber"); return; }
      const totalAmt = unpaid.reduce((s, x) => s + (Number(x.amount) || 0), 0);
      const utr = window.prompt(`Settling ${unpaid.length} job(s) for ${techName} — Total: ₹${formatINR(totalAmt)}/-\nEnter Bank Transfer / UPI UTR Ref # (or type "Cash"):`, "Bank Transfer");
      if (utr === null) return;
      const batchPrefix = `MF-PAY-${new Date().getFullYear()}-`;
      let maxB = 0; (state.freelanceWork || []).forEach(x => { const b = String(x.payoutBatchId || ""); if (b.startsWith(batchPrefix)) { const n = parseInt(b.slice(batchPrefix.length), 10); if (!isNaN(n) && n > maxB) maxB = n; } });
      const batchId = `${batchPrefix}${String(maxB + 1).padStart(3, "0")}`;
      const today = getTodayIsoLocal(); const mode = utr.toLowerCase().includes("cash") ? "Store Cash" : "Bank / UPI";
      unpaid.forEach(x => { x.status = "PAID"; x.payoutBatchId = batchId; x.paymentMode = mode; x.utrRef = utr.trim(); x.paidDate = today; x.updatedAt = Date.now(); syncFreelanceToGoogleSheet(x); });
      persistDatabaseToStorage(); renderFreelanceLedger();
      const waLines = [`*Media Faktory — Freelance Payout Receipt (${batchId})*`, `*Technician:* ${techName}`, `*Jobs Settled:* ${unpaid.length} | *Total Paid:* ₹${formatINR(totalAmt)}/-`, `*Mode / Ref:* ${mode} (${utr.trim()}) • *Date:* ${formatSheetDate(today)}`, ``, ...unpaid.map(x => `• ${formatSheetDate(x.dateIso)}: ${x.workType} (${x.customerRef || x.details}) — ₹${formatINR(x.amount)}`)];
      copyTextToClipboard(waLines.join("\n"), `✅ Settled ₹${formatINR(totalAmt)} for ${techName} (${batchId}) & copied WA receipt!`);
    }
    function toggleFreelancePaidSingle(id) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) { showToast("Only Accounts & Admin can update payout status.", "amber"); return; }
      const x = (state.freelanceWork || []).find(e => e.id === id); if (!x) return;
      if (x.status === "PAID") { x.status = "UNPAID"; x.payoutBatchId = ""; x.paymentMode = ""; x.utrRef = ""; x.paidDate = ""; }
      else { x.status = "PAID"; x.paymentMode = "Bank / UPI"; x.paidDate = getTodayIsoLocal(); }
      x.updatedAt = Date.now(); persistDatabaseToStorage(); renderFreelanceLedger(); syncFreelanceToGoogleSheet(x);
    }
    function deleteFreelanceEntry(id) {
      if (!(typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser())) return;
      recordDeletedId(id); state.freelanceWork = (state.freelanceWork || []).filter(x => x.id !== id);
      persistDatabaseToStorage(); renderFreelanceLedger(); showToast("Freelance entry deleted.", "amber");
    }
    function renderFreelanceLedger() {
      const all = state.freelanceWork || [];
      const rijilUnpaid = all.filter(x => x.tech === "Rijil" && x.status !== "PAID");
      const rinojUnpaid = all.filter(x => x.tech === "Rinoj" && x.status !== "PAID");
      const rijilDue = rijilUnpaid.reduce((s, x) => s + (Number(x.amount) || 0), 0);
      const rinojDue = rinojUnpaid.reduce((s, x) => s + (Number(x.amount) || 0), 0);
      const totalDue = rijilDue + rinojDue;
      const badge = document.getElementById("freelanceUnpaidBadge"); if (badge) badge.textContent = `₹${formatINR(totalDue)} Due`;
      const tbody = document.getElementById("freelanceTableBody"); if (!tbody) return;
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      document.getElementById("flKpiRijilDue").textContent = `₹${formatINR(rijilDue)}`;
      document.getElementById("flKpiRijilCount").textContent = `${rijilUnpaid.length} unpaid job(s)`;
      document.getElementById("flKpiRinojDue").textContent = `₹${formatINR(rinojDue)}`;
      document.getElementById("flKpiRinojCount").textContent = `${rinojUnpaid.length} unpaid job(s)`;
      document.getElementById("flSettleRijilBtn").classList.toggle("hidden", !isAcc || rijilUnpaid.length === 0);
      document.getElementById("flSettleRinojBtn").classList.toggle("hidden", !isAcc || rinojUnpaid.length === 0);
      const tf = document.getElementById("flFilterTech")?.value || "ALL", sf = document.getElementById("flFilterStatus")?.value || "ALL", mf = document.getElementById("flFilterMonth")?.value || "";
      const entries = all.filter(x => (tf === "ALL" || x.tech === tf) && (sf === "ALL" || x.status === sf) && (!mf || String(x.dateIso || "").slice(0, 7) === mf));
      document.getElementById("flKpiPaidTotal").textContent = `₹${formatINR(entries.filter(x => x.status === "PAID").reduce((s, x) => s + (Number(x.amount) || 0), 0))}`;
      if (!entries.length) { tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">No freelance jobs logged for this filter.</td></tr>`; return; }
      tbody.innerHTML = entries.map(x => `<tr class="hover:bg-slate-800/40"><td class="py-2 px-2 whitespace-nowrap"><div class="font-bold text-cyan-300">${escapeHtml(x.tech)}</div><div class="text-[10px] font-mono text-slate-400">${escapeHtml(formatSheetDate(x.dateIso))}</div></td><td class="py-2 px-2"><div class="font-semibold text-white">${escapeHtml(x.workType)} ${x.customerRef ? `<span class="text-[10px] text-amber-300">(${escapeHtml(x.customerRef)})</span>` : ""}</div><div class="text-[10px] text-slate-400">${escapeHtml(x.details)}</div></td><td class="py-2 px-2 text-right font-mono font-bold text-amber-300">₹${formatINR(x.amount)}</td><td class="py-2 px-2 text-center">${x.status === "PAID" ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">✅ Paid ${x.payoutBatchId ? "(" + escapeHtml(x.payoutBatchId) + ")" : ""}</span>${isAcc ? ` <button onclick="toggleFreelancePaidSingle('${x.id}')" class="text-[9px] text-slate-400 underline cursor-pointer">Undo</button>` : ""}` : `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">⏳ Unpaid</span>${isAcc ? ` <button onclick="toggleFreelancePaidSingle('${x.id}')" class="ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white cursor-pointer">Mark Paid</button>` : ""}`}</td><td class="py-2 px-2 text-right">${isAcc ? `<button onclick="deleteFreelanceEntry('${x.id}')" class="p-1 text-slate-500 hover:text-red-400 cursor-pointer">✕</button>` : ""}</td></tr>`).join("");
    }
    async function syncFreelanceToGoogleSheet(entry) { if (!state.sheetSyncUrl || !entry) return; try { await fetch(state.sheetSyncUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: state.sheetSyncSecret, action: "upsertFreelanceWork", entry }) }); } catch {} }
    function exportFreelanceCSV() { const entries = state.freelanceWork || []; downloadCSVFile(`MF_Freelance_Payouts_${getTodayIsoLocal()}.csv`, ["Date", "Technician", "Branch", "Work Type", "Customer / Ref", "Details", "Amount", "Status", "Batch ID", "Mode", "UTR Ref", "Paid Date"], entries.map(x => [x.dateIso, x.tech, x.branch, x.workType, x.customerRef, x.details, x.amount, x.status, x.payoutBatchId || "", x.paymentMode || "", x.utrRef || "", x.paidDate || ""])); }
    function exportFreelancePDF() { const entries = state.freelanceWork || []; printHtmlDocumentSafely(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>MF_Freelance_Payouts</title><style>body{font-family:Inter,sans-serif;padding:24px;}table{width:100%;border-collapse:collapse;font-size:11px;}th,td{border:1px solid #cbd5e1;padding:6px;text-align:center;}th{background:#f1f5f9;}</style></head><body><h2>Media Faktory — Technician Freelance Work &amp; Payouts</h2><table><tr><th>Date</th><th>Tech</th><th>Work Type</th><th>Details</th><th>Amount</th><th>Status / Batch</th></tr>${entries.map(x => `<tr><td>${escapeHtml(formatSheetDate(x.dateIso))}</td><td>${escapeHtml(x.tech)}</td><td>${escapeHtml(x.workType)}</td><td style="text-align:left;">${escapeHtml(x.details)}</td><td>₹${formatINR(x.amount)}</td><td>${x.status === "PAID" ? "Paid " + escapeHtml(x.payoutBatchId || "") : "UNPAID"}</td></tr>`).join("")}</table></body></html>`); }
    function syncStoreCashAndFreelanceUI() {
      const isAcc = typeof canManagePettyCashAdmin === "function" ? canManagePettyCashAdmin() : isAdminUser();
      const depBtn = document.getElementById("scModeBtn_BANK_DEPOSIT"); const outBtn = document.getElementById("scModeBtn_CASH_OUT");
      if (depBtn) depBtn.classList.toggle("hidden", !isAcc); if (outBtn) outBtn.classList.toggle("hidden", !isAcc);
      const scDate = document.getElementById("scDateInput"); if (scDate && !scDate.value) scDate.value = getTodayIsoLocal();
      const scRef = document.getElementById("scRefInput"); if (scRef) scRef.value = generateNextStoreCashRef();
      const scH = document.getElementById("scHandledByInput"); if (scH && !scH.value && currentUser) scH.value = currentUser.displayName;
      const flDate = document.getElementById("flDateInput"); if (flDate && !flDate.value) flDate.value = getTodayIsoLocal();
      const flTech = document.getElementById("flTechInput");
      if (flTech && currentUser && (currentUser.displayName === "Rijil" || currentUser.displayName === "Rinoj")) flTech.value = currentUser.displayName;
    }
