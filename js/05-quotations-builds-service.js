// ... existing code ...
              <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                <button type="button" onclick="openQuotationViewModal('${v.id}')" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 border border-cyan-500/45 transition cursor-pointer" title="Inspect all component specs & prices">
                  👁️ View
                </button>
                <button type="button" onclick="loadSavedQuoteForRevision('${v.id}')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer" title="Open in Quote Generator to edit and save as next REV">
                  ✏️ Edit / Revise
                </button>
                <button type="button" onclick="copySavedQuoteWhatsApp('${v.id}')" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 transition cursor-pointer" title="Copy WhatsApp Quote directly">
                  📲 Copy WA
                </button>
                <button type="button" onclick="createBuildOrderFromSavedId('${v.id}')" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 border border-sky-500/40 transition cursor-pointer" title="Confirm PC Order & Track Assembly QC">
                  🛠️ Build &amp; QC
                </button>
                ${delBtn}
              </div>
            </div>
          `;
        }).join("");
// ... existing code ...
    function startBrandNewQuoteFromArchive() {
      const todayIso = getTodayIsoLocal();
      state.editingQuoteBaseCode = null;
      document.getElementById("quoteDateInput").value = todayIso;
      document.getElementById("refCodeInput").value = generateNextRefCode(todayIso);
      document.getElementById("customerNameInput").value = "";
      document.getElementById("customerPhoneInput").value = "";
      updateQuoteModeBadge();
      switchWorkspaceTab("generator");
      showToast("Ready for new quotation!", "emerald");
    }

    function openQuotationViewModal(id) {
      const q = state.savedQuotes.find(item => item.id === id);
      if (!q) return;

      const margin = Number(q.globalMargin ?? 26);
      const showPrices = q.showItemPrices !== false;
      let totalBase = 0;
      let totalPreGst = 0;
      let totalFinal = 0;

      const rowsHtml = (q.components || []).map((row, idx) => {
        const qty = Math.max(1, parseInt(row.qty, 10) || 1);
        const unitBase = parseFloat(row.basePrice) || 0;
        const unitFinal = (row.isNetPrice || margin === 0)
          ? Math.round(unitBase)
          : Math.round(unitBase * (1 + margin / 100));
        const lineFinal = unitFinal * qty;
        const lineBase = unitBase * qty;

        totalBase += lineBase;
        totalFinal += lineFinal;
        totalPreGst += (row.isNetPrice || margin === 0) ? lineBase : (lineFinal / 1.18);

        return `
          <tr class="hover:bg-slate-800/40">
            <td class="py-2 px-2.5 text-center text-slate-400 font-mono">${idx + 1}</td>
            <td class="py-2 px-2.5 font-semibold text-slate-300 whitespace-nowrap">${escapeHtml(row.category)}</td>
            <td class="py-2 px-2.5 text-white font-medium">${escapeHtml(standardizeAllCapsComponentName(row.name, row.category, false))}</td>
            <td class="py-2 px-2.5 text-center text-slate-300 whitespace-nowrap">${escapeHtml(row.warranty || "3 Years")}</td>
            <td class="py-2 px-2.5 text-center font-mono font-bold text-white">${qty}</td>
            <td class="py-2 px-2.5 text-right font-mono text-slate-300 whitespace-nowrap">₹${formatINR(unitFinal)}</td>
            <td class="py-2 px-2.5 text-right font-mono font-bold text-emerald-300 whitespace-nowrap">₹${formatINR(lineFinal)}/-</td>
          </tr>
        `;
      }).join("");

      const netProfit = Math.max(0, Math.round(totalPreGst - totalBase));
      const gstAmt = Math.max(0, Math.round(totalFinal - totalPreGst));

      document.getElementById("qvRefBadge").textContent = q.refCode || "QUOTE";
      document.getElementById("qvTitle").textContent = q.title || "Custom PC Build";
      document.getElementById("qvSubMeta").textContent = [
        q.customerName || "Walk-In / Unnamed Customer",
        q.customerPhone || "",
        `${q.branch || "Calicut"} Branch`,
        `Date: ${formatReadableDate(q.quoteDate)}`,
        q.createdBy ? `By ${q.createdBy}` : ""
      ].filter(Boolean).join(" • ");

      document.getElementById("qvBodyContainer").innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="bg-[#0f172a] border border-[#334155] rounded-xl p-2.5">
            <div class="text-[10px] text-slate-400 uppercase font-semibold">Base Cost (Staff)</div>
            <div class="text-sm font-mono font-bold text-slate-200 mt-0.5">₹${formatINR(totalBase)}</div>
          </div>
          <div class="bg-[#0f172a] border border-amber-500/35 rounded-xl p-2.5">
            <div class="text-[10px] text-amber-400 uppercase font-semibold">Est. Net Profit</div>
            <div class="text-sm font-mono font-bold text-amber-300 mt-0.5">₹${formatINR(netProfit)}</div>
          </div>
          <div class="bg-[#0f172a] border border-sky-500/35 rounded-xl p-2.5">
            <div class="text-[10px] text-sky-400 uppercase font-semibold">18% GST Component</div>
            <div class="text-sm font-mono font-bold text-sky-300 mt-0.5">₹${formatINR(gstAmt)}</div>
          </div>
          <div class="bg-emerald-950/50 border border-emerald-500/45 rounded-xl p-2.5">
            <div class="text-[10px] text-emerald-300 uppercase font-semibold">Customer Grand Total</div>
            <div class="text-sm sm:text-base font-mono font-extrabold text-emerald-300 mt-0.5">₹${formatINR(q.totalFinal || totalFinal)}/-</div>
          </div>
        </div>

        <div class="bg-[#0f172a] border border-[#334155] rounded-xl overflow-hidden">
          <div class="px-3 py-2 bg-slate-900/80 border-b border-[#334155] flex items-center justify-between text-[11px] text-slate-300">
            <span class="font-bold uppercase tracking-wider">Component Breakdown (${(q.components || []).length} Items)</span>
            <span>Markup: <strong class="text-amber-300">${margin}%</strong> • Item Prices on Quote: <strong>${showPrices ? "Shown" : "Hidden (Total Only)"}</strong></span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="border-b border-[#334155] text-[10px] font-bold uppercase text-slate-400 bg-[#1e293b]/60">
                  <th class="py-2 px-2.5 text-center w-8">#</th>
                  <th class="py-2 px-2.5">Category</th>
                  <th class="py-2 px-2.5">Component Specification</th>
                  <th class="py-2 px-2.5 text-center">Warranty</th>
                  <th class="py-2 px-2.5 text-center">Qty</th>
                  <th class="py-2 px-2.5 text-right">Unit Rate</th>
                  <th class="py-2 px-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#334155]/70">
                ${rowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById("qvFooterActions").innerHTML = `
        <button type="button" onclick="closeModal('quotationViewModal')" class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1e293b] hover:bg-slate-700 text-slate-300 border border-[#334155] cursor-pointer">
          Close
        </button>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="copySavedQuoteWhatsApp('${q.id}')" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 cursor-pointer">
            📲 Copy WhatsApp
          </button>
          <button type="button" onclick="closeModal('quotationViewModal'); createBuildOrderFromSavedId('${q.id}');" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600/30 hover:bg-sky-600/50 text-sky-200 border border-sky-500/45 cursor-pointer">
            🛠️ Send to Build &amp; QC
          </button>
          <button type="button" onclick="closeModal('quotationViewModal'); loadSavedQuoteForRevision('${q.id}');" class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer">
            ✏️ Edit / Create Next Revision
          </button>
        </div>
      `;

      openModal("quotationViewModal");
    }
// ... existing code ...