// =========================================================================
    // 17. TAB 1: ENQUIRIES & FOLLOW-UPS + GOOGLE SHEETS BACKEND SYNC
    // =========================================================================
    function normalizePhoneKey(phone) {
      const digits = String(phone || "").replace(/\D/g, "");
      if (!digits) return "";
      if (digits.length === 10) return "91" + digits;
      return digits;
    }

    function formatSheetDate(isoDate) {
      if (!isoDate) return "";
      const parts = isoDate.split("-");
      if (parts.length !== 3) return isoDate;
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
      return `${String(parts[2]).padStart(2, "0")} ${months[mIdx]} ${parts[0]}`;
    }

    function getTodayIsoLocal() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function addDaysIso(offsetDays) {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function setEnqFollowUpOffset(days) {
      document.getElementById("enqFollowUpInput").value = addDaysIso(days);
    }

    function savePreferredOwner(ownerName) {
      const clean = (ownerName || "").trim();
      if (clean) localStorage.setItem(DB_KEYS.OWNER_PREF, clean);
    }

    function checkRepeatEnquiryPhone(rawPhone) {
      const badge = document.getElementById("enqRepeatBadge");
      const key = normalizePhoneKey(rawPhone);
      const editId = document.getElementById("enqEditId").value;
      if (!key || key.length < 10) {
        badge.classList.add("hidden");
        return;
      }
      const prevMatches = state.enquiries.filter(e => e.id !== editId && normalizePhoneKey(e.phone) === key);
      if (prevMatches.length > 0) {
        badge.textContent = `Repeat Customer (${prevMatches.length} prev)`;
        badge.classList.remove("hidden");
      } else {
        badge.classList.add("hidden");
      }
    }

    function resetEnquiryForm() {
      document.getElementById("enqEditId").value = "";
      document.getElementById("enqFormTitle").innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span> Quick-Add Sales Enquiry`;
      document.getElementById("enqSaveBtn").textContent = "+ Save Enquiry";
      document.getElementById("enqCancelEditBtn").classList.add("hidden");
      document.getElementById("enqPhoneInput").value = "";
      document.getElementById("enqCustomerInput").value = "";
      document.getElementById("enqCityInput").value = "";
      document.getElementById("enqReqInput").value = "Gaming PC";
      document.getElementById("enqBudgetInput").value = "";
      document.getElementById("enqSourceInput").value = "Whatsapp";
      document.getElementById("enqStatusInput").value = "Open";
      document.getElementById("enqTempInput").value = "Warm";
      document.getElementById("enqFollowUpInput").value = addDaysIso(1);
      document.getElementById("enqNotesInput").value = "";
      document.getElementById("enqRepeatBadge").classList.add("hidden");
      const defaultOwner = currentUser ? currentUser.displayName : (localStorage.getItem(DB_KEYS.OWNER_PREF) || "");
      if (defaultOwner) document.getElementById("enqOwnerInput").value = defaultOwner;
    }

    function saveEnquiryForm(andBuildQuote = false) {
      const editId = document.getElementById("enqEditId").value;
      const phone = document.getElementById("enqPhoneInput").value.trim();
      const customer = document.getElementById("enqCustomerInput").value.trim();
      const city = document.getElementById("enqCityInput").value.trim();
      const requirement = document.getElementById("enqReqInput").value;
      const budget = document.getElementById("enqBudgetInput").value.trim();
      const owner = isAdminUser()
        ? (document.getElementById("enqOwnerInput").value.trim() || currentUser?.displayName || "")
        : (currentUser?.displayName || document.getElementById("enqOwnerInput").value.trim());
      const leadSource = document.getElementById("enqSourceInput").value;
      const status = document.getElementById("enqStatusInput").value;
      const leadTemp = document.getElementById("enqTempInput").value;
      const nextFollowUp = document.getElementById("enqFollowUpInput").value;
      const notes = document.getElementById("enqNotesInput").value.trim();

      if (!phone && !customer) {
        showToast("Enter at least a Customer Name or Phone Number!", "amber");
        return;
      }

      if (owner) savePreferredOwner(owner);
      const nowTs = Date.now();
      let savedRecord = null;

      if (editId) {
        const existing = state.enquiries.find(e => e.id === editId);
        if (existing) {
          existing.phone = phone;
          existing.phoneKey = normalizePhoneKey(phone);
          existing.customer = customer;
          existing.city = city;
          existing.requirement = requirement;
          existing.budget = budget;
          existing.owner = owner;
          existing.leadSource = leadSource;
          existing.status = status;
          existing.leadTemp = leadTemp;
          existing.nextFollowUp = nextFollowUp;
          existing.notes = notes;
          existing.updatedAt = nowTs;
          existing.sheetSynced = false;
          savedRecord = existing;
        }
      } else {
        savedRecord = {
          id: "enq_" + nowTs + "_" + Math.random().toString(36).slice(2, 6),
          dateIso: getTodayIsoLocal(),
          customer,
          phone,
          phoneKey: normalizePhoneKey(phone),
          requirement,
          budget,
          status,
          nextFollowUp,
          notes,
          owner,
          city,
          leadSource,
          leadTemp,
          updatedAt: nowTs,
          sheetSynced: false
        };
        state.enquiries.unshift(savedRecord);
      }

      persistDatabaseToStorage();
      refreshAllViews();
      resetEnquiryForm();

      if (savedRecord) {
        syncEnquiryToGoogleSheet(savedRecord);
        showToast(editId ? "Enquiry updated & synced!" : "Enquiry logged & synced!", "emerald");
        if (andBuildQuote) {
          launchQuoteFromEnquiry(savedRecord.id);
        }
      }
    }

    function openEnquiryViewModal(enqId) {
      const e = state.enquiries.find(x => x.id === enqId);
      if (!e) return;
      const quotes = findQuotesForEnquiry(e);
      const pKey = normalizePhoneKey(e.phone);
      const linkedServices = pKey.length >= 10 ? (state.serviceTickets || []).filter(t => normalizePhoneKey(t.phone) === pKey) : [];
      const linkedBuilds = pKey.length >= 10 ? (state.buildOrders || []).filter(b => normalizePhoneKey(b.customerPhone) === pKey) : [];

      document.getElementById("evStatusBadge").textContent = String(e.status || "OPEN").toUpperCase();
      document.getElementById("evCustomerTitle").textContent = e.customer || "Unnamed Customer Lead";
      document.getElementById("evSubMeta").textContent = [
        e.phone ? `📞 ${e.phone}` : "",
        e.city ? `📍 ${e.city}` : "",
        e.owner ? `Owner: ${e.owner}` : "",
        e.leadSource ? `Source: ${e.leadSource}` : "",
        e.dateIso ? `Logged: ${formatSheetDate(e.dateIso)}` : ""
      ].filter(Boolean).join(" • ");

      const quotesHtml = quotes.length === 0
        ? `<div class="p-4 rounded-xl bg-[#0f172a] border border-dashed border-[#334155] text-center text-slate-400">No quotations linked to this customer yet.</div>`
        : quotes.map(q => {
            const partsList = (q.components || []).map(c => `<div class="flex justify-between gap-2 text-[11px] py-0.5 border-b border-[#334155]/40 last:border-none"><span class="text-slate-400 shrink-0">${escapeHtml(c.category)}</span><span class="text-slate-100 truncate text-right">${(c.qty || 1) > 1 ? c.qty + "x " : ""}${escapeHtml(c.name)}</span></div>`).join("");
            return `<div class="bg-[#0f172a] border border-emerald-500/35 rounded-xl p-3 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2 py-0.5 rounded font-mono text-[11px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">${escapeHtml(q.refCode)}</span>
                  <span class="font-bold text-white">${escapeHtml(q.title || "Custom PC Build")}</span>
                  <span class="text-[10px] text-slate-400">${escapeHtml(q.savedAt || q.quoteDate || "")}</span>
                </div>
                <span class="font-mono text-sm font-extrabold text-emerald-300">₹${formatINR(q.totalFinal || 0)}/-</span>
              </div>
              <div class="bg-[#1e293b]/70 rounded-lg p-2">${partsList}</div>
              <div class="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                <button type="button" onclick="closeModal('enquiryViewModal'); openQuotationViewModal('${q.id}');" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-500/45 cursor-pointer">👁️ Full Quote Breakdown</button>
                <button type="button" onclick="copySavedQuoteWhatsApp('${q.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 cursor-pointer">📲 Copy WA</button>
                <button type="button" onclick="closeModal('enquiryViewModal'); loadSavedQuoteForRevision('${q.id}');" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer">✏️ Revise</button>
              </div>
            </div>`;
          }).join("");

      const extraOrdersHtml = (linkedBuilds.length > 0 || linkedServices.length > 0)
        ? `<div class="bg-[#0f172a] border border-sky-500/35 rounded-xl p-3 space-y-1.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-sky-300">🛠️ Linked Build &amp; Service History</div>
            ${linkedBuilds.map(b => `<div class="text-[11px] text-slate-200">• <strong>Build ${escapeHtml(b.refCode)}</strong> — ${escapeHtml(b.stage)} (Tech: ${escapeHtml(b.assignedTech)})</div>`).join("")}
            ${linkedServices.map(s => `<div class="text-[11px] text-slate-200">• <strong>Service ${escapeHtml(s.ticketCode)}</strong> (${escapeHtml(s.device)}) — ${escapeHtml(s.status)}</div>`).join("")}
          </div>`
        : "";

      document.getElementById("evBodyContainer").innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="bg-[#0f172a] border border-[#334155] rounded-xl p-2.5"><div class="text-[10px] text-slate-400 uppercase font-semibold">Requirement</div><div class="text-xs font-bold text-white mt-0.5">${escapeHtml(e.requirement || "General")}</div></div>
          <div class="bg-[#0f172a] border border-emerald-500/35 rounded-xl p-2.5"><div class="text-[10px] text-emerald-400 uppercase font-semibold">Budget</div><div class="text-xs font-mono font-bold text-emerald-300 mt-0.5">${escapeHtml(e.budget || "Not specified")}</div></div>
          <div class="bg-[#0f172a] border border-[#334155] rounded-xl p-2.5"><div class="text-[10px] text-slate-400 uppercase font-semibold">Temperature</div><div class="text-xs font-bold text-amber-300 mt-0.5">${escapeHtml(e.leadTemp || "Warm")}</div></div>
          <div class="bg-[#0f172a] border border-cyan-500/35 rounded-xl p-2.5"><div class="text-[10px] text-cyan-400 uppercase font-semibold">Next Follow-Up</div><div class="text-xs font-mono font-bold text-cyan-200 mt-0.5">${escapeHtml(e.nextFollowUp ? formatSheetDate(e.nextFollowUp) : "Not set")}</div></div>
        </div>
        <div class="bg-[#0f172a] border border-[#334155] rounded-xl p-3">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">📝 Notes &amp; Follow-Up History</div>
          <div class="text-xs text-slate-200 whitespace-pre-line leading-relaxed">${escapeHtml(e.notes || "No notes recorded yet.")}</div>
        </div>
        <div class="space-y-2">
          <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-300">🧾 Quotations Given (${quotes.length})</div>
          ${quotesHtml}
        </div>
        ${extraOrdersHtml}
      `;

      document.getElementById("evFooterActions").innerHTML = `
        <button type="button" onclick="closeModal('enquiryViewModal')" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1e293b] hover:bg-slate-700 text-slate-300 border border-[#334155] cursor-pointer">Close</button>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="closeModal('enquiryViewModal'); editEnquiry('${e.id}');" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1e293b] hover:bg-slate-700 text-white border border-[#334155] cursor-pointer">✏️ Edit Enquiry</button>
          <button type="button" onclick="closeModal('enquiryViewModal'); launchQuoteFromEnquiry('${e.id}');" class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer">🧾 ${quotes.length > 0 ? "Revise Quote" : "Build New Quote"}</button>
        </div>
      `;
      openModal("enquiryViewModal");
    }

    function editEnquiry(enqId) {
      const e = state.enquiries.find(x => x.id === enqId);
      if (!e) return;
      document.getElementById("enqEditId").value = e.id;
      document.getElementById("enqFormTitle").innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400"></span> Update Enquiry`;
      document.getElementById("enqSaveBtn").textContent = "Save Changes";
      document.getElementById("enqCancelEditBtn").classList.remove("hidden");
      document.getElementById("enqPhoneInput").value = e.phone || "";
      document.getElementById("enqCustomerInput").value = e.customer || "";
      document.getElementById("enqCityInput").value = e.city || "";
      document.getElementById("enqReqInput").value = e.requirement || "Gaming PC";
      document.getElementById("enqBudgetInput").value = e.budget || "";
      document.getElementById("enqOwnerInput").value = e.owner || (currentUser ? currentUser.displayName : "");
      document.getElementById("enqSourceInput").value = e.leadSource || "Whatsapp";
      document.getElementById("enqStatusInput").value = e.status || "Open";
      document.getElementById("enqTempInput").value = e.leadTemp || "Warm";
      document.getElementById("enqFollowUpInput").value = e.nextFollowUp || "";
      document.getElementById("enqNotesInput").value = e.notes || "";
      checkRepeatEnquiryPhone(e.phone);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function quickUpdateEnquiryStatus(enqId, newStatus) {
      const e = state.enquiries.find(x => x.id === enqId);
      if (!e) return;
      e.status = newStatus;
      e.updatedAt = Date.now();
      e.sheetSynced = false;
      persistDatabaseToStorage();
      refreshAllViews();
      syncEnquiryToGoogleSheet(e);
      showToast(`Status updated to "${newStatus}"`, "emerald");
    }

    function quickUpdateEnquiryFollowUp(enqId, newIsoDate) {
      const e = state.enquiries.find(x => x.id === enqId);
      if (!e) return;
      e.nextFollowUp = newIsoDate || "";
      e.updatedAt = Date.now();
      e.sheetSynced = false;
      persistDatabaseToStorage();
      refreshAllViews();
      syncEnquiryToGoogleSheet(e);
      showToast(newIsoDate ? `Next follow-up set to ${formatSheetDate(newIsoDate)}` : "Follow-up date cleared", "emerald");
    }

    let lastFollowUpReminderDateKey = "";
    function notifyFollowUpRemindersOnce(overdueCount, todayCount) {
      const totalDue = (overdueCount || 0) + (todayCount || 0);
      if (totalDue === 0) return;
      const todayKey = `${getTodayIsoLocal()}_${currentUser?.username || "guest"}`;
      if (lastFollowUpReminderDateKey === todayKey) return;
      lastFollowUpReminderDateKey = todayKey;

      const summaryMsg = `🔔 Follow-Up Alert: ${overdueCount} overdue & ${todayCount} due today!`;
      setTimeout(() => showToast(summaryMsg, "amber"), 700);

      if ("Notification" in window && Notification.permission === "granted") {
        try {
          new Notification("Media Faktory — Lead Follow-Ups", {
            body: `You have ${overdueCount} overdue follow-up(s) and ${todayCount} due today.`,
            tag: "mf-followup-reminder"
          });
        } catch {}
      } else if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }

    function appendQuickEnquiryCallNote(enqId) {
      const inputEl = document.getElementById(`enq_quick_note_${enqId}`);
      if (!inputEl) return;
      const noteText = inputEl.value.trim();
      if (!noteText) {
        showToast("Type a quick call note first.", "amber");
        return;
      }
      const e = state.enquiries.find(x => x.id === enqId);
      if (!e) return;

      const stamp = `${formatSheetDate(getTodayIsoLocal())} (${currentUser ? currentUser.displayName : "Staff"})`;
      const formattedLine = `[${stamp}] ${noteText}`;
      e.notes = e.notes ? `${e.notes}\n${formattedLine}` : formattedLine;
      e.updatedAt = Date.now();
      e.sheetSynced = false;
      inputEl.value = "";

      persistDatabaseToStorage();
      refreshAllViews();
      syncEnquiryToGoogleSheet(e);
      showToast("Call note logged & synced!", "emerald");
    }

    function deleteEnquiry(enqId) {
      if (!hasPermission("canDeleteEnquiriesService")) { showToast("You do not have permission to delete enquiries.", "amber"); return; }
      recordDeletedId(enqId);
      state.enquiries = state.enquiries.filter(x => x.id !== enqId);
      if (state.activeEnquiryId === enqId) unlinkActiveEnquiry();
      saveLocalOnly();
      refreshAllViews();
      if (state.cloudSyncUrl && typeof pushDirectSnapshotToCloud === "function") pushDirectSnapshotToCloud();
      if (typeof deleteRecordFromGoogleSheet === "function") deleteRecordFromGoogleSheet("ENQUIRIES", enqId);
      showToast("Enquiry deleted from App, Cloud & Sheet.", "amber");
    }

    function mapRequirementToUseCase(req) {
      const r = String(req || "").toLowerCase();
      if (r.includes("3d") || r.includes("render") || r.includes("arch")) return "vfx";
      if (r.includes("video") || r.includes("edit")) return "editing";
      if (r.includes("office") || r.includes("business")) return "office";
      return "gaming";
    }

    function launchQuoteFromEnquiry(enqId) {
      const e = state.enquiries.find(x => x.id === enqId);
      if (!e) return;
      state.activeEnquiryId = e.id;

      const existingQuotes = findQuotesForEnquiry(e);
      if (existingQuotes.length > 0) {
        loadSavedQuoteForRevision(existingQuotes[0].id);
        updateLinkedEnquiryBanner();
        return;
      }

      state.editingQuoteBaseCode = null;
      document.getElementById("refCodeInput").value = generateNextRefCode(getTodayIsoLocal());
      document.getElementById("customerNameInput").value = e.customer || "";
      document.getElementById("customerPhoneInput").value = e.phone || "";
      const mappedUseCase = mapRequirementToUseCase(e.requirement);
      document.getElementById("useCaseSelect").value = mappedUseCase;
      applyUseCasePreset(mappedUseCase);
      updateQuoteModeBadge();
      updateLinkedEnquiryBanner();
      switchWorkspaceTab("generator");
      showToast(`Building quote for ${e.customer || e.phone}`, "emerald");
    }

    function findQuotesForEnquiry(e) {
      if (!e) return [];
      const pKey = normalizePhoneKey(e.phone);
      const cName = String(e.customer || "").trim().toLowerCase();

      const matches = (state.savedQuotes || []).filter(q => {
        const qPhone = normalizePhoneKey(q.customerPhone);
        if (pKey && pKey.length >= 10 && qPhone === pKey) return true;
        const qName = String(q.customerName || "").trim().toLowerCase();
        if (cName && cName.length >= 3 && qName === cName) return true;
        return false;
      });

      return matches.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    }

    function unlinkActiveEnquiry() {
      state.activeEnquiryId = null;
      updateLinkedEnquiryBanner();
    }

    function updateLinkedEnquiryBanner() {
      const banner = document.getElementById("linkedEnquiryBanner");
      const textEl = document.getElementById("linkedEnquiryBannerText");
      if (!banner || !textEl) return;

      const e = state.enquiries.find(x => x.id === state.activeEnquiryId);
      if (!e) {
        banner.classList.add("hidden");
        return;
      }

      const currentQuoteTotal = state.components.reduce((sum, r) => sum + calculateFinalPrice(r), 0);
      const parts = [
        `${e.customer || "Customer"}${e.phone ? " (" + e.phone + ")" : ""}`,
        e.requirement || "",
        e.budget ? `Budget: ${e.budget}` : "",
        `Current Quote: ₹${formatINR(currentQuoteTotal)}/-`
      ].filter(Boolean);

      textEl.textContent = parts.join(" • ");
      banner.classList.remove("hidden");
    }

    function linkOrCreateEnquiryFromQuote(quoteRecord) {
      const cpu = quoteRecord.components.find(c => c.category === "Processor")?.name.split("|")[0].trim() || "";
      const gpu = quoteRecord.components.find(c => c.category === "Graphics Card")?.name.split("|")[0].trim() || "";
      const specSummary = [cpu, gpu].filter(Boolean).join(" / ") || quoteRecord.title;
      const quoteNoteLine = `[${quoteRecord.refCode}] Quoted ₹${formatINR(quoteRecord.totalFinal)}/- (${specSummary})`;
      const nowTs = Date.now();

      let target = state.activeEnquiryId
        ? state.enquiries.find(e => e.id === state.activeEnquiryId)
        : null;

      if (!target && quoteRecord.customerPhone) {
        const pKey = normalizePhoneKey(quoteRecord.customerPhone);
        if (pKey.length >= 10) {
          target = state.enquiries.find(e => normalizePhoneKey(e.phone) === pKey && e.status !== "Closed");
        }
      }

      if (target) {
        target.status = "Quotation Given";
        target.notes = target.notes ? `${target.notes}\n${quoteNoteLine}` : quoteNoteLine;
        if (!target.nextFollowUp) target.nextFollowUp = addDaysIso(1);
        target.updatedAt = nowTs;
        target.sheetSynced = false;
      } else {
        target = {
          id: "enq_" + nowTs + "_" + Math.random().toString(36).slice(2, 6),
          dateIso: quoteRecord.quoteDate || getTodayIsoLocal(),
          customer: quoteRecord.customerName || "",
          phone: quoteRecord.customerPhone || "",
          phoneKey: normalizePhoneKey(quoteRecord.customerPhone || ""),
          requirement: USE_CASE_PRESETS[quoteRecord.useCase]?.title || "Gaming PC",
          budget: `₹${formatINR(quoteRecord.totalFinal)}`,
          status: "Quotation Given",
          nextFollowUp: addDaysIso(1),
          notes: quoteNoteLine,
          owner: currentUser ? currentUser.displayName : (localStorage.getItem(DB_KEYS.OWNER_PREF) || quoteRecord.branch || ""),
          city: quoteRecord.branch === "Kochi" ? "Ernakulam" : "Kozhikode",
          leadSource: "Whatsapp",
          leadTemp: "Warm",
          updatedAt: nowTs,
          sheetSynced: false
        };
        state.enquiries.unshift(target);
      }

      syncEnquiryToGoogleSheet(target);
    }

    function setEnquiryQuickFilter(filterVal) {
      document.getElementById("enqStatusFilter").value = filterVal;
      renderEnquiriesList();
    }

    function renderEnquiriesList() {
      const container = document.getElementById("enquiriesFeedContainer");
      if (!container) return;

      const todayIso = getTodayIsoLocal();
      let overdueCount = 0;
      let todayCount = 0;
      let activeCount = 0;
      let quotedCount = 0;

      const ownerSet = new Set(getActiveUsersList().map(u => u.displayName));
      state.enquiries.forEach(e => {
        if (e.owner) ownerSet.add(e.owner);
        const isClosed = e.status === "Closed" || e.status === "Won / Billed";
        if (!isClosed) {
          activeCount++;
          if (e.nextFollowUp) {
            if (e.nextFollowUp < todayIso) overdueCount++;
            else if (e.nextFollowUp === todayIso) todayCount++;
          }
        }
        if (e.status === "Quotation Given") quotedCount++;
      });

      document.getElementById("kpiEnqOverdue").textContent = overdueCount;
      document.getElementById("kpiEnqToday").textContent = todayCount;
      document.getElementById("kpiEnqActive").textContent = activeCount;
      document.getElementById("kpiEnqQuoted").textContent = quotedCount;

      notifyFollowUpRemindersOnce(overdueCount, todayCount);

      const ownerFilter = document.getElementById("enqOwnerFilter");
      const currentOwnerVal = ownerFilter.value || "ALL";
      const myName = currentUser ? currentUser.displayName : (localStorage.getItem(DB_KEYS.OWNER_PREF) || "");
      ownerFilter.innerHTML = `<option value="ALL" ${currentOwnerVal === "ALL" ? "selected" : ""}>All Owners</option>` +
        (myName ? `<option value="${escapeHtml(myName)}" ${currentOwnerVal === myName ? "selected" : ""}>My Leads (${escapeHtml(myName)})</option>` : "") +
        Array.from(ownerSet).filter(o => o !== myName).sort().map(o =>
          `<option value="${escapeHtml(o)}" ${currentOwnerVal === o ? "selected" : ""}>${escapeHtml(o)}</option>`
        ).join("");

      const query = (document.getElementById("enqSearchInput").value || "").toLowerCase().trim();
      const selectedOwner = ownerFilter.value;
      const selectedStatus = document.getElementById("enqStatusFilter").value;

      const filtered = state.enquiries.filter(e => {
        const isClosed = e.status === "Closed" || e.status === "Won / Billed";
        if (selectedStatus === "ACTIVE" && isClosed) return false;
        else if (selectedStatus === "OVERDUE" && (isClosed || !e.nextFollowUp || e.nextFollowUp >= todayIso)) return false;
        else if (selectedStatus === "TODAY" && (isClosed || e.nextFollowUp !== todayIso)) return false;
        else if (!["ALL", "ACTIVE", "OVERDUE", "TODAY"].includes(selectedStatus) && e.status !== selectedStatus) return false;

        if (selectedOwner !== "ALL" && e.owner !== selectedOwner) return false;

        if (query) {
          const hay = `${e.customer} ${e.phone} ${e.city} ${e.requirement} ${e.notes} ${e.budget} ${e.owner}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="bg-[#1e293b] border border-dashed border-[#334155] rounded-2xl p-10 text-center">
            <p class="text-sm font-semibold text-slate-300 mb-1">No enquiries match this filter.</p>
            <p class="text-xs text-slate-400">Use the Quick-Add form on the left to log a call, WhatsApp, or walk-in enquiry.</p>
          </div>
        `;
        return;
      }

      const limit = state.visibleLimits.enquiries || 40;
      const visibleItems = filtered.slice(0, limit);
      const canDelEnq = hasPermission("canDeleteEnquiriesService");

      const cardsHtml = visibleItems.map(e => {
        const isClosed = e.status === "Closed" || e.status === "Won / Billed";
        const isOverdue = !isClosed && e.nextFollowUp && e.nextFollowUp < todayIso;
        const isDueToday = !isClosed && e.nextFollowUp && e.nextFollowUp === todayIso;
        const cardBorder = isOverdue
          ? "border-red-500/50"
          : (isDueToday ? "border-amber-500/50" : "border-[#334155]");

        const tempIcon = e.leadTemp === "Hot" ? "🔥" : (e.leadTemp === "Warm" ? "🌤️" : (e.leadTemp === "Cold" ? "❄️" : "•"));
        const statusColor = e.status === "Won / Billed"
          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
          : (e.status === "Quotation Given"
            ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40"
            : (e.status === "Closed"
              ? "bg-slate-800 text-slate-400 border-slate-700"
              : "bg-amber-500/15 text-amber-300 border-amber-500/35"));

        const followUpPill = e.nextFollowUp
          ? `<span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${isOverdue ? 'bg-red-500/20 text-red-300 border-red-500/40' : (isDueToday ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-[#0f172a] text-slate-300 border-[#334155]')}">
              ${isOverdue ? 'OVERDUE: ' : (isDueToday ? 'DUE TODAY: ' : 'Follow-up: ')}${escapeHtml(formatSheetDate(e.nextFollowUp))}
            </span>`
          : "";

        const sheetPill = state.sheetSyncUrl
          ? (e.sheetSynced
            ? `<span class="text-[10px] font-mono text-emerald-400" title="Written to Google Sheet">✓ Sheet</span>`
            : `<span class="text-[10px] font-mono text-amber-400" title="Pending sync to Google Sheet">⏳ Pending</span>`)
          : "";

        const deleteEnqBtn = canDelEnq
          ? `<button type="button" onclick="deleteEnquiry('${e.id}')" class="p-1.5 rounded-lg bg-[#0f172a] hover:bg-red-950/60 text-slate-400 hover:text-red-400 border border-[#334155] cursor-pointer" title="Delete from App">✕</button>`
          : "";

        const matchedQuotes = findQuotesForEnquiry(e);
        const hasExistingQuote = matchedQuotes.length > 0 || e.status === "Quotation Given";
        const quoteActionBtnHtml = hasExistingQuote
          ? `<button type="button" onclick="launchQuoteFromEnquiry('${e.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/45 cursor-pointer" title="${matchedQuotes[0] ? 'Revise ' + escapeHtml(matchedQuotes[0].refCode) : 'Create Revision Quote'}">
              ✏️ Revise Quote${matchedQuotes[0] ? ' (' + escapeHtml(matchedQuotes[0].refCode) + ')' : ''}
            </button>`
          : `<button type="button" onclick="launchQuoteFromEnquiry('${e.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer">
              🧾 Build Quote
            </button>`;

        return `
          <div class="perf-card bg-[#1e293b] border ${cardBorder} hover:border-slate-500 rounded-2xl p-3.5 shadow-lg transition">
            <div class="flex flex-wrap items-start justify-between gap-2 mb-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-sm font-bold text-white">${tempIcon} ${escapeHtml(e.customer || "Unnamed Lead")}</span>
                ${e.phone ? `<span class="text-xs font-mono text-emerald-300 bg-[#0f172a] px-2 py-0.5 rounded-md border border-[#334155]">${escapeHtml(e.phone)}</span>` : ""}
                ${e.city ? `<span class="text-[11px] text-slate-400">📍 ${escapeHtml(e.city)}</span>` : ""}
              </div>
              <div class="flex items-center gap-2">
                ${sheetPill}
                <select onchange="quickUpdateEnquiryStatus('${e.id}', this.value)" title="Change Enquiry Status directly"
                  class="px-2 py-1 rounded-md text-[11px] font-bold border outline-none cursor-pointer ${statusColor}">
                  <option value="Open" ${e.status === "Open" ? "selected" : ""}>Open</option>
                  <option value="Quotation Given" ${e.status === "Quotation Given" ? "selected" : ""}>Quotation Given</option>
                  <option value="Follow-Up" ${e.status === "Follow-Up" ? "selected" : ""}>Follow-Up</option>
                  <option value="Won / Billed" ${e.status === "Won / Billed" ? "selected" : ""}>✅ Won / Billed</option>
                  <option value="Closed" ${e.status === "Closed" ? "selected" : ""}>Closed</option>
                </select>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 mb-2 text-[11px]">
              <span class="px-2 py-0.5 rounded-md bg-[#0f172a] text-slate-200 font-semibold border border-[#334155]">${escapeHtml(e.requirement || "General")}</span>
              ${e.budget ? `<span class="px-2 py-0.5 rounded-md bg-emerald-950/60 text-emerald-300 font-mono font-semibold border border-emerald-500/30">Budget: ${escapeHtml(e.budget)}</span>` : ""}
              ${e.owner ? `<span class="px-2 py-0.5 rounded-md bg-[#0f172a] text-cyan-300 border border-[#334155]">Owner: ${escapeHtml(e.owner)}</span>` : ""}
              ${e.leadSource ? `<span class="px-2 py-0.5 rounded-md bg-[#0f172a] text-slate-400 border border-[#334155]">${escapeHtml(e.leadSource)}</span>` : ""}
              <span class="text-[10px] text-slate-500 font-mono">${escapeHtml(formatSheetDate(e.dateIso))}</span>
              ${followUpPill}
            </div>

            ${e.notes ? `<div class="bg-[#0f172a] border border-[#334155] rounded-xl px-2.5 py-2 text-xs text-slate-200 whitespace-pre-line mb-2">${escapeHtml(e.notes)}</div>` : ""}

            <div class="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-[#334155] text-[11px]">
              <div class="flex flex-wrap items-center gap-1.5">
                <div class="inline-flex items-center gap-1 bg-[#0f172a] border border-[#334155] rounded-lg px-1.5 py-0.5" title="Next Follow-Up Date">
                  <span class="text-[10px] text-slate-400 font-semibold">📅</span>
                  <input type="date" value="${escapeHtml(e.nextFollowUp || "")}"
                    onchange="quickUpdateEnquiryFollowUp('${e.id}', this.value)"
                    class="bg-transparent ${isOverdue ? 'text-red-300 font-bold' : (isDueToday ? 'text-amber-300 font-bold' : 'text-slate-200')} text-[11px] font-mono outline-none [color-scheme:dark] cursor-pointer w-[112px]" />
                  <button type="button" onclick="quickUpdateEnquiryFollowUp('${e.id}', addDaysIso(1))" class="px-1 py-0.2 rounded bg-[#1e293b] hover:bg-slate-700 text-[10px] text-amber-300 font-semibold cursor-pointer" title="Tomorrow">+1d</button>
                </div>

                <div class="inline-flex items-center gap-1 bg-[#0f172a] border border-[#334155] rounded-lg px-1.5 py-0.5">
                  <input type="text" id="enq_quick_note_${e.id}" placeholder="Quick note..."
                    onkeydown="if(event.key==='Enter'){ event.preventDefault(); appendQuickEnquiryCallNote('${e.id}'); }"
                    class="bg-transparent text-[11px] text-white placeholder-slate-500 outline-none w-24 sm:w-28 focus:w-40 transition-all" />
                  <button type="button" onclick="appendQuickEnquiryCallNote('${e.id}')" class="px-1.5 py-0.2 rounded bg-emerald-600/25 hover:bg-emerald-600/40 text-[10px] text-emerald-300 font-bold cursor-pointer" title="Save Call Note">
                    +Note
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" onclick="openEnquiryViewModal('${e.id}')" class="px-2 py-1 rounded-lg text-[11px] font-bold bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-500/45 cursor-pointer" title="View full enquiry details &amp; quoted PC specs">👁️ View</button>
                <button type="button" onclick="editEnquiry('${e.id}')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#0f172a] hover:bg-slate-800 text-slate-200 border border-[#334155] cursor-pointer" title="Full Edit">
                  ✏️ Edit
                </button>
                ${quoteActionBtnHtml}
                ${e.status !== "Won / Billed" ? `<button type="button" onclick="quickUpdateEnquiryStatus('${e.id}', 'Won / Billed')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-300 border border-emerald-500/35 cursor-pointer">✅ Won</button>` : ""}
                ${e.status !== "Closed" ? `<button type="button" onclick="quickUpdateEnquiryStatus('${e.id}', 'Closed')" class="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[#0f172a] hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-[#334155] cursor-pointer">Close</button>` : ""}
                ${deleteEnqBtn}
              </div>
            </div>
          </div>
        `;
      }).join("");

      const moreHtml = filtered.length > limit
        ? `<button type="button" onclick="showMoreListItems('enquiries', 40)" class="w-full py-2.5 rounded-xl text-xs font-bold bg-[#1e293b] hover:bg-slate-800 text-emerald-300 border border-[#334155] cursor-pointer">Show More Leads (${filtered.length - limit} remaining)</button>`
        : "";

      container.innerHTML = cardsHtml + moreHtml;
    }

    function updateSheetSyncBadges() {
      const badge = document.getElementById("sheetSyncBadge");
      const modalStatus = document.getElementById("sheetModalStatusText");
      const retryBtn = document.getElementById("retrySheetSyncBtn");
      const pendingSpan = document.getElementById("pendingSheetCount");
      const pendingCount = state.enquiries.filter(e => !e.sheetSynced).length;

      if (state.sheetSyncUrl) {
        if (badge) {
          badge.textContent = "Sheet Linked ✓";
          badge.className = "px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
        }
        if (modalStatus) modalStatus.textContent = "Connected ✓";
        if (retryBtn && pendingSpan) {
          pendingSpan.textContent = pendingCount;
          if (pendingCount > 0) retryBtn.classList.remove("hidden");
          else retryBtn.classList.add("hidden");
        }
      } else {
        if (badge) {
          badge.textContent = "Not Linked";
          badge.className = "px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-[#334155]";
        }
        if (modalStatus) modalStatus.textContent = "Not Connected";
        if (retryBtn) retryBtn.classList.add("hidden");
      }
    }

    async function syncEnquiryToGoogleSheet(enquiry) {
      if (!state.sheetSyncUrl || !enquiry) return false;
      try {
        const res = await fetch(state.sheetSyncUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            secret: state.sheetSyncSecret,
            action: "upsertEnquiry",
            enquiry: {
              id: enquiry.id,
              dateDisplay: formatSheetDate(enquiry.dateIso),
              customer: enquiry.customer || "",
              phone: enquiry.phone || "",
              requirement: enquiry.requirement || "",
              budget: enquiry.budget || "",
              status: enquiry.status || "Open",
              nextFollowUpDisplay: formatSheetDate(enquiry.nextFollowUp),
              notes: enquiry.notes || "",
              owner: enquiry.owner || "",
              city: enquiry.city || "",
              leadSource: enquiry.leadSource || "",
              leadTemp: enquiry.leadTemp || "Not assessed"
            }
          })
        });
        const data = await res.json();
        if (data && data.ok) {
          enquiry.sheetSynced = true;
          saveLocalOnly();
          if (state.activeTab === "enquiries") renderEnquiriesList();
          updateSheetSyncBadges();
          return true;
        }
      } catch {
        // Remains sheetSynced: false
      }
      updateSheetSyncBadges();
      return false;
    }

    async function pushAllPendingToSheet() {
      if (!state.sheetSyncUrl) {
        openBackupModal();
        return;
      }
      const pending = state.enquiries.filter(e => !e.sheetSynced);
      let okCount = 0;
      for (const enq of pending) {
        if (await syncEnquiryToGoogleSheet(enq)) okCount++;
      }
      await syncMasterAndPrebuiltsToGoogleSheet(true);
      showToast(`Synced ${okCount} pending enquiries + Master & Pre-Built tabs to Google Sheet!`, "emerald");
    }

    async function syncMasterAndPrebuiltsToGoogleSheet(silent = true) {
      if (!state.sheetSyncUrl) return false;
      try {
        const res = await fetch(state.sheetSyncUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            secret: state.sheetSyncSecret,
            action: "syncMasterAndPrebuilts",
            masterItems: state.masterItems,
            prebuiltSets: state.prebuiltSets
          })
        });
        const data = await res.json();
        if (data && data.ok) {
          if (!silent) {
            showToast(`Google Sheet synced: ${data.masterSynced} Master items & ${data.prebuiltsSynced} Pre-Built sets!`, "emerald");
          }
          return true;
        }
      } catch {
        if (!silent) showToast("Could not sync Master & Pre-Built tabs to Google Sheet.", "amber");
      }
      return false;
    }

    async function saveSheetSyncConfig() {
      if (!isAdminUser()) {
        showToast("Only Admin (Ashwin) can configure Google Sheet URL.", "amber");
        return;
      }
      const url = document.getElementById("sheetSyncUrlInput").value.trim();
      const secret = document.getElementById("sheetSyncSecretInput").value.trim() || DEFAULT_SHEET_SECRET;
      state.sheetSyncUrl = url;
      state.sheetSyncSecret = secret;
      localStorage.setItem(DB_KEYS.SHEET_URL, url);
      localStorage.setItem(DB_KEYS.SHEET_SECRET, secret);
      updateSheetSyncBadges();

      if (!url) {
        showToast("Google Sheet backend disconnected.", "amber");
        return;
      }

      try {
        const pingUrl = `${url}${url.includes("?") ? "&" : "?"}action=ping&secret=${encodeURIComponent(secret)}`;
        const res = await fetch(pingUrl);
        const data = await res.json();
        if (data && data.ok) {
          showToast("Connected to Google Sheets Backend!", "emerald");
          await pullOpenEnquiriesFromSheet(true);
          pushAllPendingToSheet();
        } else {
          showToast(data?.error || "Connection failed. Check Secret Token.", "amber");
        }
      } catch {
        showToast("Could not reach Apps Script URL. Ensure Deploy access is set to 'Anyone'.", "amber");
      }
    }

    async function pullOpenEnquiriesFromSheet(silent = false) {
      if (!state.sheetSyncUrl) {
        if (!silent) showToast("Paste and save your Apps Script Web App URL first.", "amber");
        return;
      }
      try {
        const getUrl = `${state.sheetSyncUrl}${state.sheetSyncUrl.includes("?") ? "&" : "?"}action=getOpen&secret=${encodeURIComponent(state.sheetSyncSecret)}`;
        const res = await fetch(getUrl);
        const data = await res.json();
        if (!data || !data.ok || !Array.isArray(data.enquiries)) {
          if (!silent) showToast(data?.error || "Failed to pull open leads from Sheet.", "amber");
          return;
        }
        const delSet = new Set((state.deletedIds || []).map(String));
        let added = 0;
        let updated = 0;
        data.enquiries.forEach(row => {
          if (!row || !row.id || delSet.has(String(row.id))) return;
          const pKey = normalizePhoneKey(row.phone);
          const existing = state.enquiries.find(e =>
            e.id === row.id ||
            (pKey && pKey.length >= 10 && normalizePhoneKey(e.phone) === pKey && e.dateIso === row.dateIso)
          );
          if (!existing) {
            state.enquiries.push({
              ...row,
              phoneKey: pKey,
              updatedAt: Date.now(),
              sheetSynced: true
            });
            added++;
          } else if (existing.sheetSynced) {
            existing.customer = row.customer || existing.customer;
            existing.phone = row.phone || existing.phone;
            existing.phoneKey = pKey || existing.phoneKey;
            existing.requirement = row.requirement || existing.requirement;
            existing.budget = row.budget || existing.budget;
            existing.status = row.status || existing.status;
            existing.nextFollowUp = row.nextFollowUp || existing.nextFollowUp;
            existing.notes = row.notes || existing.notes;
            existing.owner = row.owner || existing.owner;
            existing.city = row.city || existing.city;
            existing.leadSource = row.leadSource || existing.leadSource;
            existing.leadTemp = row.leadTemp || existing.leadTemp;
            updated++;
          }
        });
        if (added > 0 || updated > 0) {
          persistDatabaseToStorage();
          refreshAllViews();
        }
        if (!silent) {
          showToast(added > 0 ? `Pulled ${added} open lead(s) from Google Sheet!` : "All open leads from Google Sheet are already up to date!", "emerald");
        } else if (added > 0) {
          showToast(`📥 Loaded ${added} active lead(s) from Google Sheet!`, "emerald");
        }
      } catch {
        if (!silent) showToast("Error pulling leads from Google Sheet.", "amber");
      }
    }