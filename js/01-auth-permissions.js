// =========================================================================
    // 1. DYNAMIC TEAM AUTHENTICATION & GRANULAR PERMISSION ENGINE
    // =========================================================================
    const DEFAULT_TEAM_USERS = {
      ashwin: {
        username: "ashwin",
        displayName: "Ashwin",
        role: "admin",
        branch: "Calicut",
        reportScope: "ALL",
        platform: "both",
        defaultPwdHash: "54dd92058b706b3110d63e23f8e8464e71fad0e4e0c77d476024faad9bd72ddf", // must be changed at first sign-in
        permissions: {
          canEditMasterPrices: true,
          canDedupeMergeMaster: true,
          canManagePrebuilts: true,
          canDeleteQuotes: true,
          canDeleteEnquiriesService: true,
          canOverrideMinProfit: true,
          canExportBackup: true
        }
      },
      shaheer: {
        username: "shaheer",
        displayName: "Shaheer Ali",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        defaultPwdHash: "3747e279aefc19c0f6b481108c2c2f3f5b514763169c638c89769fc42884a62c", // must be changed at first sign-in
        permissions: {}
      },
      athulya: {
        username: "athulya",
        displayName: "Athulya",
        role: "user",
        branch: "Calicut",
        reportScope: "ACCOUNTS",
        studioRole: "accounts", // v5.2: sees studio work logs and artist payments
        defaultPwdHash: "bc83a4e3bdc2adac24d1c803a94bedc57262a404baafb3f70ca8d5caa13b8683", // must be changed at first sign-in
        permissions: {}
      },
      adith: {
        username: "adith",
        displayName: "Adith",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES_SERVICE",
        defaultPwdHash: "aff997e2b690ec2c447b0c671b9176b51fb4fcca202926381e3e89cbc5a666f6", // must be changed at first sign-in
        permissions: {}
      },
      sreejith: {
        username: "sreejith",
        displayName: "Sreejith",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "manager", // v5.6 studio team
        defaultPwdHash: "516eff87f1584f924564b6d4474ecfeeddb62750c2db70ea981b02a7cca50e4d", // must be changed at first sign-in
        permissions: {}
      },
      aparna: {
        username: "aparna",
        displayName: "Aparna",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "office", // v5.6 studio team
        defaultPwdHash: "ca6660d5948ada2001ea96aada383a52e3f7c5cc86987121ef08aff1ae19b2c1", // must be changed at first sign-in
        permissions: {}
      },
      jishnu: {
        username: "jishnu",
        displayName: "Jishnu",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "engineer", // v5.6 studio team
        defaultPwdHash: "322ee4a07bcdd25d90f38c5c3e2c475eff8af870bdc829f13f65aad70b4975f6", // must be changed at first sign-in
        permissions: {}
      },
      shamil: {
        username: "shamil",
        displayName: "Shamil",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "engineer", // v5.6 studio team
        defaultPwdHash: "48b7225017d7426ca416fb7ddf9db1324f54903e6ec5caf57ba48dab5ba05df1", // must be changed at first sign-in
        permissions: {}
      },
      sachna: {
        username: "sachna",
        displayName: "Sachna",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "artist", // v5.6 studio team
        defaultPwdHash: "5d7d4826a424698a885f65fa7bd3d80369db58bcac5600caa24bdfb3666a4847", // must be changed at first sign-in
        permissions: {}
      },
      sreekala: {
        username: "sreekala",
        displayName: "Sreekala",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "artist", // v5.6 studio team
        defaultPwdHash: "10641fd56dcab9f61d431f3992ac0e84a3a38810353ea6bdfcd57968fb73b9cb", // must be changed at first sign-in
        permissions: {}
      },
      noha: {
        username: "noha",
        displayName: "Noha",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "artist", // v5.6 studio team
        defaultPwdHash: "f475363b5a12ca959571422b3bcb4263e58a134bf4949153f46b2ce9e34c748b", // must be changed at first sign-in
        permissions: {}
      },
      ardra: {
        username: "ardra",
        displayName: "Ardra",
        role: "user",
        branch: "Calicut",
        reportScope: "SALES",
        platform: "studio",
        studioRole: "artist", // v5.6 studio team
        defaultPwdHash: "3a34d6152cf3f3bebd0bdbb5fc86bbf2f15a22a2cdb357a2a1fe1436b2e637a5", // must be changed at first sign-in
        permissions: {}
      },
      rinoj: {
        username: "rinoj",
        freelance: true,
        displayName: "Rinoj",
        role: "user",
        branch: "Calicut",
        reportScope: "SERVICE",
        defaultPwdHash: "61f3b846c3256ef08391c76c1bf49407608315952a8fc0fd3d87366b9c7805d2", // must be changed at first sign-in
        permissions: {}
      },
      rijil: {
        username: "rijil",
        freelance: true,
        displayName: "Rijil",
        role: "user",
        branch: "Calicut",
        reportScope: "SERVICE",
        defaultPwdHash: "ccfb95bb7c6688b950332b936fa986f2b9dde9c803409b34fa09d54c804d747f", // must be changed at first sign-in
        permissions: {}
      }
    };

    const REPORT_SCOPE_LABELS = {
      SALES: "Sales",
      SALES_SERVICE: "Sales + Service",
      SERVICE: "Service",
      ACCOUNTS: "Accounts & Accessories",
      ALL: "Sales + Service + Accounts"
    };

    const TECH_ROLE_LABELS = {
      Rinoj: "Chief Technician",
      Adith: "In-House Technician",
      Rijil: "Visiting Technician",
      Athulya: "Accounts & Warranty/RMA",
      Ashwin: "Admin"
    };

    const QC_CHECKLIST_ITEMS = [
      { key: "xmpEnabled", label: "XMP / EXPO Enabled" },
      { key: "osDriversInstalled", label: "Windows, Softwares & Drivers Installed" },
      { key: "stressTestPassed", label: "30-Min OCCT / FurMark Stress Test Passed" },
      { key: "cableMgmtChecked", label: "Cable Management Checked" }
    ];

    const AUTH_SESSION_KEY = "mf_ops_active_session_v1";
    const AUTH_CUSTOM_PWDS_KEY = "mf_ops_custom_pwds_v1";

    let currentUser = null;

    function getAllTeamUsersMap() {
      const merged = {};
      Object.entries(DEFAULT_TEAM_USERS).forEach(([k, u]) => {
        merged[k] = JSON.parse(JSON.stringify(u));
      });
      if (typeof state !== "undefined" && state && state.customUsers && typeof state.customUsers === "object") {
        Object.entries(state.customUsers).forEach(([k, u]) => {
          if (!u) return;
          if (u.deleted && k !== "ashwin") {
            delete merged[k];
          } else {
            merged[k] = {
              ...(merged[k] || {}),
              ...u,
              permissions: {
                ...((merged[k] && merged[k].permissions) || {}),
                ...(u.permissions || {})
              }
            };
          }
        });
      }
      return merged;
    }

    // v5.1: which workspace a person uses — "systems", "studio" or "both"
    function mfUserPlatform(u) {
      if (!u) return "systems";
      let p = (u.platform === "studio" || u.platform === "both" || u.platform === "systems") ? u.platform
        : ((u.role === "admin" || u.username === "ashwin") ? "both" : "systems");
      // v5.2: a studio role (e.g. accounts) gives studio access on top of the store
      if (p === "systems" && u.studioRole && u.studioRole !== "none") p = "both";
      return p;
    }

    function getActiveUsersList() {
      return Object.values(getAllTeamUsersMap());
    }
    const FIXED_STAFF_QUOTE_SERIES = {
      shaheer: 1000,
      "shaheer ali": 1000,
      adith: 2000,
      ashwin: 3000,
      athulya: 4000,
      rinoj: 5000,
      rijil: 6000
    };

    function getActiveUserSafe() {
      if (currentUser && currentUser.username) return currentUser;
      try {
        const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
        if (raw) return JSON.parse(raw);
      } catch {}
      return null;
    }

    function canManagePettyCashAdmin() {
      const u = getActiveUserSafe();
      if (!u) return false;
      return isAdminUser() || u.reportScope === "ACCOUNTS" || u.reportScope === "ALL";
    }

    function getStaffQuoteSeriesBase(userObj) {
      const u = userObj || getActiveUserSafe();
      const uname = String(u?.username || "").trim().toLowerCase();
      const dname = String(u?.displayName || "").trim().toLowerCase();
      if (uname && FIXED_STAFF_QUOTE_SERIES[uname]) return FIXED_STAFF_QUOTE_SERIES[uname];
      if (dname && FIXED_STAFF_QUOTE_SERIES[dname]) return FIXED_STAFF_QUOTE_SERIES[dname];
      if (u && Number(u.quoteSeriesBase) >= 1000) return Number(u.quoteSeriesBase);
      const allMap = getAllTeamUsersMap();
      if (uname && allMap[uname] && Number(allMap[uname].quoteSeriesBase) >= 1000) {
        return Number(allMap[uname].quoteSeriesBase);
      }
      const extraUsers = Object.keys(allMap).filter(k => !FIXED_STAFF_QUOTE_SERIES[k]).sort();
      const idx = extraUsers.indexOf(uname);
      if (idx >= 0) return 7000 + (idx * 1000);
      return 3000;
    }

    function getNextAvailableQuoteSeriesBase() {
      let maxBase = 6000;
      Object.values(getAllTeamUsersMap()).forEach(u => {
        const b = Number(u?.quoteSeriesBase || FIXED_STAFF_QUOTE_SERIES[String(u?.username || "").toLowerCase()] || 0);
        if (b > maxBase) maxBase = b;
      });
      return maxBase + 1000;
    }

    function enforceActiveUserQuoteSeriesOnInput() {
      try {
        const refEl = document.getElementById("refCodeInput");
        if (!refEl || state.editingQuoteBaseCode) return;
        const seriesBase = getStaffQuoteSeriesBase(getActiveUserSafe());
        const minNum = seriesBase + 1;
        const maxNum = seriesBase + 999;
        const curVal = String(refEl.value || "").trim();
        const m = curVal.match(/^MF-\d{4}-(\d+)/i);
        const curNum = m ? parseInt(m[1], 10) : 0;
        if (!curNum || curNum < minNum || curNum > maxNum) {
          const qDate = document.getElementById("quoteDateInput")?.value || (typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "");
          if (typeof generateNextRefCode === "function") {
            refEl.value = generateNextRefCode(qDate);
          }
        }
        const tag = document.getElementById("quoteModeTag");
        if (tag && !state.editingQuoteBaseCode) {
          tag.textContent = `(Series ${minNum}–${maxNum})`;
          tag.className = "text-amber-300 text-[11.5px] font-mono font-bold";
        }
        if (typeof renderPreview === "function") renderPreview();
      } catch {}
    }
    function isAdminUser() {
      return Boolean(currentUser && (currentUser.role === "admin" || currentUser.username === "ashwin"));
    }

    function hasPermission(permKey) {
      if (!currentUser) return false;
      if (isAdminUser()) return true;
      const latestRecord = getAllTeamUsersMap()[currentUser.username] || currentUser;
      return Boolean(latestRecord.permissions && latestRecord.permissions[permKey]);
    }

    function toggleUserProfileDropdown(event) {
      if (event) event.stopPropagation();
      const dd = document.getElementById("userProfileDropdown");
      if (dd) dd.classList.toggle("hidden");
    }

    function closeUserProfileDropdown() {
      const dd = document.getElementById("userProfileDropdown");
      if (dd) dd.classList.add("hidden");
    }

    document.addEventListener("click", (e) => {
      const container = document.getElementById("userMenuContainer");
      if (container && !container.contains(e.target)) {
        closeUserProfileDropdown();
      }
    });

    // Small synchronous SHA-256 (works on http, https, file:// and inside the Android app)
    function mfSha256Hex(ascii) {
      function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
      const bytes = new TextEncoder().encode(ascii);
      const K = mfSha256Hex.K || (mfSha256Hex.K = (() => { const k = []; let n = 2, c = 0; const isP = x => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; }; while (c < 64) { if (isP(n)) { k.push((Math.pow(n, 1 / 3) % 1) * 4294967296 | 0); c++; } n++; } return k; })());
      const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
      const l = bytes.length, withPad = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(withPad);
      m.set(bytes); m[l] = 0x80;
      const bits = l * 8; const dv = new DataView(m.buffer);
      dv.setUint32(withPad - 4, bits >>> 0); dv.setUint32(withPad - 8, Math.floor(bits / 4294967296));
      const w = new Array(64);
      for (let off = 0; off < withPad; off += 64) {
        for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
        for (let i = 16; i < 64; i++) {
          const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
          const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, h] = H;
        for (let i = 0; i < 64; i++) {
          const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
          const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
          h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
        H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
      }
      return H.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
    }
    const MF_PWD_ROUNDS = 3000;
    function mfHashPassword(pwd, salt) {
      let h = mfSha256Hex(String(salt) + ":" + String(pwd));
      for (let i = 0; i < MF_PWD_ROUNDS; i++) h = mfSha256Hex(h + ":" + salt);
      return h;
    }

    // ---------------------------------------------------------------------
    // FIX v5.0: PASSWORDS ARE NO LONGER STORED OR SYNCED IN PLAIN TEXT
    // Older versions kept every password readable in this file and in Firebase.
    // Now only a salted, slow hash is kept. Plain-text passwords written by older
    // versions are converted the first time this version sees them.
    // ---------------------------------------------------------------------
    function getCustomPasswords() {
      try { return JSON.parse(localStorage.getItem(AUTH_CUSTOM_PWDS_KEY) || "{}"); } catch { return {}; }
    }

    function mfNewSalt() {
      const a = new Uint8Array(12);
      (window.crypto || window.msCrypto).getRandomValues(a);
      return Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
    }

    function mfSetUserPasswordHash(username, newPwd) {
      const salt = mfNewSalt();
      const base = state.customUsers[username] || JSON.parse(JSON.stringify(getAllTeamUsersMap()[username] || { username }));
      delete base.customPwd;
      delete base.defaultPwd;
      delete base.defaultPwdHash;
      base.pwdSalt = salt;
      base.pwdHash = mfHashPassword(newPwd, salt);
      base.pwdChangedAt = Date.now();
      base.updatedAt = Date.now();
      state.customUsers[username] = base;
    }

    // Converts plain-text passwords left by older versions into hashes and deletes them.
    function migrateLegacyPasswords() {
      let changed = false;
      Object.values(state.customUsers || {}).forEach(rec => {
        if (!rec || typeof rec !== "object") return;
        const legacy = rec.customPwd || rec.defaultPwd;
        if (legacy) {
          // Plain text only exists if an older app set it after the last migration,
          // so it is the most recent password.
          const salt = mfNewSalt();
          rec.pwdSalt = salt;
          rec.pwdHash = mfHashPassword(legacy, salt);
          rec.pwdChangedAt = Number(rec.updatedAt || Date.now());
          delete rec.customPwd;
          delete rec.defaultPwd;
          rec.updatedAt = Date.now();
          changed = true;
        }
      });
      const localMap = getCustomPasswords();
      Object.entries(localMap).forEach(([uname, pwd]) => {
        const rec = state.customUsers[uname];
        if (pwd && (!rec || !rec.pwdHash)) {
          mfSetUserPasswordHash(uname, pwd);
          changed = true;
        }
      });
      if (Object.keys(localMap).length) {
        try { localStorage.removeItem(AUTH_CUSTOM_PWDS_KEY); } catch {}
      }
      return changed;
    }

    // Returns { ok, isDefault }
    function verifyUserPassword(username, pwd) {
      const u = getAllTeamUsersMap()[username];
      if (!u || !pwd) return { ok: false, isDefault: false };
      if (u.customPwd || u.defaultPwd) {
        return { ok: pwd === (u.customPwd || u.defaultPwd), isDefault: false }; // not migrated yet
      }
      if (u.pwdHash && u.pwdSalt) {
        return { ok: mfHashPassword(pwd, u.pwdSalt) === u.pwdHash, isDefault: false };
      }
      if (u.defaultPwdHash) {
        return { ok: mfHashPassword(pwd, "mf-default-" + username) === u.defaultPwdHash, isDefault: true };
      }
      return { ok: false, isDefault: false };
    }

    function handleTeamLogin(event) {
      if (event && event.preventDefault) event.preventDefault();
      const rawUser = (document.getElementById("loginUsernameInput").value || "").trim().toLowerCase();
      const rawPwd = document.getElementById("loginPasswordInput").value || "";
      const errBox = document.getElementById("loginErrorBox");

      const account = getAllTeamUsersMap()[rawUser];
      const check = account ? verifyUserPassword(rawUser, rawPwd) : { ok: false };
      if (!account || !check.ok) {
        errBox.classList.remove("hidden");
        return false;
      }
      document.getElementById("loginPasswordInput").value = "";

      errBox.classList.add("hidden");
      currentUser = JSON.parse(JSON.stringify(account));
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(currentUser));
      localStorage.setItem(DB_KEYS.OWNER_PREF, currentUser.displayName);
      applySessionUiAndPermissions();
      enforceActiveUserQuoteSeries();
      showToast(`Welcome, ${currentUser.displayName}!`, "emerald");
      if (typeof mfAfterLogin === "function") mfAfterLogin(rawUser, rawPwd);
      if (check.isDefault) {
        // Default passwords were readable in older versions of this app, so require a new one.
        setTimeout(() => openPasswordModal(true), 400);
      }
      return false;
    }

    function restoreTeamSession() {
      try {
        const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        const latestAccount = parsed ? getAllTeamUsersMap()[parsed.username] : null;
        if (latestAccount) {
          currentUser = JSON.parse(JSON.stringify(latestAccount));
          localStorage.setItem(DB_KEYS.OWNER_PREF, currentUser.displayName);
          return true;
        }
      } catch {
        // Ignore
      }
      return false;
    }

    function populateDynamicTeamDatalists() {
      const users = getActiveUsersList();
      const ownersList = document.getElementById("mfOwnersList");
      if (ownersList) {
        ownersList.innerHTML = users.map(u => `<option value="${escapeHtml(u.displayName)}"></option>`).join("");
      }
      const repStaffSel = document.getElementById("repStaffSelect");
      if (repStaffSel) {
        const prev = repStaffSel.value;
        repStaffSel.innerHTML = users.map(u =>
          `<option value="${escapeHtml(u.displayName)}">${escapeHtml(u.displayName)} (${escapeHtml(REPORT_SCOPE_LABELS[u.reportScope] || "Staff")})</option>`
        ).join("");
        if (prev && users.some(u => u.displayName === prev)) {
          repStaffSel.value = prev;
        } else if (currentUser) {
          repStaffSel.value = currentUser.displayName;
        }
      }
      const repFilterStaff = document.getElementById("repFilterStaff");
      if (repFilterStaff) {
        const prevF = repFilterStaff.value || "ALL";
        repFilterStaff.innerHTML = `<option value="ALL">All Staff Members</option>` +
          users.map(u => `<option value="${escapeHtml(u.displayName)}" ${prevF === u.displayName ? "selected" : ""}>${escapeHtml(u.displayName)}</option>`).join("");
      }
    }

    function applySessionUiAndPermissions() {
      const overlay = document.getElementById("loginOverlay");
      if (!currentUser) {
        if (overlay) overlay.classList.remove("hidden");
        return;
      }
      // Refresh currentUser permissions in case Admin updated them remotely
      const refreshed = getAllTeamUsersMap()[currentUser.username];
      if (refreshed) {
        currentUser = JSON.parse(JSON.stringify(refreshed));
      } else {
        logoutTeamUser();
        return;
      }

      if (overlay) overlay.classList.add("hidden");
      populateDynamicTeamDatalists();

      const nameEl = document.getElementById("currentUserDisplayName");
      const roleBadge = document.getElementById("currentUserRoleBadge");
      const roleDot = document.getElementById("currentUserRoleDot");

      if (nameEl) nameEl.textContent = currentUser.displayName;
      if (roleBadge) {
        roleBadge.textContent = isAdminUser() ? "Admin" : (REPORT_SCOPE_LABELS[currentUser.reportScope] || "Staff");
        roleBadge.className = "mf-user-role";
      }
      if (roleDot) {
        roleDot.className = isAdminUser() ? "w-1.5 h-1.5 rounded-full bg-amber-400" : "w-1.5 h-1.5 rounded-full bg-emerald-400";
      }
      const avatar = document.getElementById("mfUserAvatar");
      if (avatar) avatar.textContent = String(currentUser.displayName || "?").trim().charAt(0).toUpperCase();

      document.querySelectorAll(".admin-only-control").forEach(el => {
        if (isAdminUser()) el.classList.remove("hidden");
        else el.classList.add("hidden");
      });

      // Delegated permission controls
      const togglePermEl = (id, permKey) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (hasPermission(permKey)) el.classList.remove("hidden");
        else el.classList.add("hidden");
      };

      togglePermEl("masterBulkImportBtn", "canEditMasterPrices");
      togglePermEl("masterAddSingleBtn", "canEditMasterPrices");
      togglePermEl("masterDedupeBtn", "canDedupeMergeMaster");
      togglePermEl("exportMasterBtn", "canExportBackup");
      togglePermEl("exportPrebuiltsBtn", "canExportBackup");

      const profitInput = document.getElementById("targetProfitInput");
      const marginInput = document.getElementById("customMarginInput");
      const canOverride = hasPermission("canOverrideMinProfit");
      if (profitInput) profitInput.min = canOverride ? "0" : "5.0";
      if (marginInput) marginInput.min = canOverride ? "0" : "24";

      const ownerInput = document.getElementById("enqOwnerInput");
      if (ownerInput) {
        ownerInput.value = currentUser.displayName;
        ownerInput.readOnly = !isAdminUser();
      }

      // Initialize Staff Reporting form for the active user
      const repStaffSel = document.getElementById("repStaffSelect");
      if (repStaffSel) {
        repStaffSel.value = currentUser.displayName;
        repStaffSel.disabled = !isAdminUser();
      }
      const repBranchInp = document.getElementById("repBranchInput");
      if (repBranchInp && currentUser.branch) {
        repBranchInp.value = currentUser.branch;
      }
      const adminModWrap = document.getElementById("repAdminModuleSwitchWrap");
      if (adminModWrap) {
        if (isAdminUser()) adminModWrap.classList.remove("hidden");
        else adminModWrap.classList.add("hidden");
      }
      applyReportModuleVisibility();
      // V44_SESSION_HOOKS
      enforceActiveUserQuoteSeriesOnInput();
      if (typeof syncPettyCashRoleUI === "function") syncPettyCashRoleUI();
      // Ensure Quote Generator refCode matches logged-in staff series
      try {
        if (typeof generateNextRefCode === "function" && !state.editingQuoteBaseCode) {
          const refEl = document.getElementById("refCodeInput");
          const qDate = document.getElementById("quoteDateInput")?.value || (typeof getTodayIsoLocal === "function" ? getTodayIsoLocal() : "");
          if (refEl) refEl.value = generateNextRefCode(qDate);
          if (typeof renderPreview === "function") renderPreview();
        }
      } catch {} // syncActiveUserQuoteNumberOnLogin

      enforceActiveUserQuoteSeries();
      refreshAllViews();
    }

    function logoutTeamUser() {
      currentUser = null;
      sessionStorage.removeItem(AUTH_SESSION_KEY);
      if (state.activeTab === "admin") {
        switchWorkspaceTab("enquiries");
      }
      document.getElementById("loginUsernameInput").value = "";
      document.getElementById("loginPasswordInput").value = "";
      document.getElementById("loginErrorBox").classList.add("hidden");
      document.getElementById("loginOverlay").classList.remove("hidden");
    }

    function openPasswordModal(forced = false) {
      document.getElementById("oldPwdInput").value = "";
      document.getElementById("newPwdInput").value = "";
      const note = document.getElementById("pwdForcedNote");
      if (note) note.classList.toggle("hidden", !forced);
      openModal("passwordModal");
    }

    function mfChangeOwnPassword(oldPwd, newPwd) {
      if (!currentUser) return false;
      if (!verifyUserPassword(currentUser.username, oldPwd).ok) {
        showToast("Current password is incorrect.", "amber");
        return false;
      }
      if (newPwd.length < 6) {
        showToast("New password must be at least 6 characters.", "amber");
        return false;
      }
      if (newPwd === oldPwd || newPwd.toLowerCase() === currentUser.username) {
        showToast("Choose a password different from the old one and your username.", "amber");
        return false;
      }
      mfSetUserPasswordHash(currentUser.username, newPwd);
      persistDatabaseToStorage();
      if (typeof mfOnPasswordChanged === "function") mfOnPasswordChanged(oldPwd, newPwd);
      return true;
    }

    function saveNewPassword() {
      const oldPwd = document.getElementById("oldPwdInput").value;
      const newPwd = document.getElementById("newPwdInput").value.trim();
      if (!mfChangeOwnPassword(oldPwd, newPwd)) return;
      closeModal("passwordModal");
      showToast("Password updated on all devices", "emerald");
    }

    function saveAdminInlinePassword() {
      if (!isAdminUser()) return;
      const oldPwd = document.getElementById("adminInlineOldPwd").value;
      const newPwd = document.getElementById("adminInlineNewPwd").value.trim();
      if (!mfChangeOwnPassword(oldPwd, newPwd)) return;
      document.getElementById("adminInlineOldPwd").value = "";
      document.getElementById("adminInlineNewPwd").value = "";
      showToast("Admin password updated on all devices", "emerald");
    }

    // =========================================================================
    // 1B. ADMIN TEAM & GRANULAR PERMISSION MANAGEMENT FUNCTIONS
    // =========================================================================
    function renderAdminUsersPermissionsTable() {
      const tbody = document.getElementById("adminUsersPermissionsBody");
      if (!tbody || !isAdminUser()) return;

      const users = getActiveUsersList();
      const permLabels = {
        canEditMasterPrices: "Edit Master",
        canDedupeMergeMaster: "Merge Master",
        canManagePrebuilts: "Edit Pre-Builts",
        canDeleteQuotes: "Delete Quotes",
        canDeleteEnquiriesService: "Delete Jobs/Leads",
        canOverrideMinProfit: "Floor Override",
        canExportBackup: "Export CSV"
      };

      tbody.innerHTML = users.map(u => {
        const isMainAdmin = u.username === "ashwin" || u.role === "admin";
        const activePerms = isMainAdmin
          ? `<span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold text-[11.5px]">FULL ADMIN ACCESS</span>`
          : Object.entries(permLabels)
              .filter(([k]) => Boolean(u.permissions && u.permissions[k]))
              .map(([, label]) => `<span class="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/35 text-[11.5px] font-semibold">${escapeHtml(label)}</span>`)
              .join(" ") || `<span class="text-slate-500 text-[12.5px]">Standard User Access Only</span>`;

        const removeBtn = u.username !== "ashwin"
          ? `<button type="button" onclick="removeTeamUser(${jsArg(u.username)})" class="px-2.5 py-1 rounded-lg text-[12.5px] font-semibold bg-red-950/60 hover:bg-red-900/70 text-red-300 border border-red-500/35 cursor-pointer">Remove</button>`
          : "";

        return `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="py-3 px-3">
              <div class="font-bold text-white">${escapeHtml(u.displayName)}</div>
              <div class="text-[11.5px] font-mono text-slate-400">@${escapeHtml(u.username)} • <span class="text-amber-300">Quotes ${getStaffQuoteSeriesBase(u) + 1}–${getStaffQuoteSeriesBase(u) + 999}</span></div>
            </td>
            <td class="py-3 px-3 text-slate-300">${escapeHtml(u.branch || "Calicut")}</td>
            <td class="py-3 px-3">
              <span class="px-2 py-0.5 rounded bg-inset border border-line text-[11.5px] font-bold text-rose-300">
                ${escapeHtml(REPORT_SCOPE_LABELS[u.reportScope] || "Sales")}
              </span>
            </td>
            <td class="py-3 px-3">${typeof mfModulesCellHtml === "function" ? mfModulesCellHtml(u) : ""}</td>
            <td class="py-3 px-3">
              <div class="flex flex-wrap gap-1">${activePerms}</div>
            </td>
            <td class="py-3 px-3 text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-1.5">
                <button type="button" onclick="openUserEditorModal(${jsArg(u.username)})" class="px-2.5 py-1 rounded-lg text-[12.5px] font-bold bg-inset hover:bg-slate-700 text-cyan-300 border border-line cursor-pointer">
                  ✏️ Edit / Permissions
                </button>
                ${removeBtn}
              </div>
            </td>
          </tr>
        `;
      }).join("");
    }

    function openUserEditorModal(username = "") {
      if (!isAdminUser()) return;
      const existing = username ? getAllTeamUsersMap()[username] : null;

      document.getElementById("userEditorModalTitle").textContent = existing
        ? `Edit User: ${existing.displayName}`
        : "Add New Team Member & Permissions";
      document.getElementById("editUserOriginalUsername").value = existing ? existing.username : "";

      const uInp = document.getElementById("usrUsernameInput");
      uInp.value = existing ? existing.username : "";
      uInp.readOnly = Boolean(existing);

      document.getElementById("usrDisplayNameInput").value = existing ? existing.displayName : "";
      // Passwords are hashed and can't be shown. Leave blank to keep the current one.
      const pwdInp = document.getElementById("usrPasswordInput");
      pwdInp.value = "";
      pwdInp.placeholder = existing ? "Leave blank to keep current password" : "Set a password (min 6 characters)";
      document.getElementById("usrBranchInput").value = existing ? (existing.branch || "Calicut") : "Calicut";
      document.getElementById("usrRoleInput").value = existing ? (existing.role || "user") : "user";
      document.getElementById("usrReportScopeInput").value = existing ? (existing.reportScope || "SALES") : "SALES";
      const platInp = document.getElementById("usrPlatformInput");
      if (platInp) platInp.value = existing ? (existing.platform || mfUserPlatform(existing)) : "systems";
      const roleInp = document.getElementById("usrStudioRoleInput");
      if (roleInp) roleInp.value = existing ? (existing.studioRole || "none") : "none";
      const flInp = document.getElementById("usrFreelanceInput");
      if (flInp) flInp.checked = Boolean(existing && existing.freelance);
      const pd = (existing && existing.payDetails) || {};
      [["usrPayUpi", "upi"], ["usrPayAccName", "accName"], ["usrPayBank", "bank"], ["usrPayAccNo", "accNo"], ["usrPayIfsc", "ifsc"]].forEach(([id, k]) => { const el = document.getElementById(id); if (el) el.value = pd[k] || ""; });

      const perms = (existing && existing.permissions) || {};
      const permKeys = [
        "canEditMasterPrices",
        "canDedupeMergeMaster",
        "canManagePrebuilts",
        "canDeleteQuotes",
        "canDeleteEnquiriesService",
        "canOverrideMinProfit",
        "canExportBackup"
      ];
      permKeys.forEach(k => {
        const cb = document.getElementById(`perm_${k}`);
        if (cb) cb.checked = Boolean(perms[k]);
      });

      if (typeof mfUsrModFill === "function") mfUsrModFill(existing);
      openModal("userEditorModal");
    }

    function saveTeamUserFromModal() {
      if (!isAdminUser()) return;
      const origUser = document.getElementById("editUserOriginalUsername").value.trim().toLowerCase();
      const username = (origUser || document.getElementById("usrUsernameInput").value.trim().toLowerCase()).replace(/[^a-z0-9_]/g, "");
      const displayName = document.getElementById("usrDisplayNameInput").value.trim();
      const password = document.getElementById("usrPasswordInput").value.trim();
      const branch = document.getElementById("usrBranchInput").value;
      const role = username === "ashwin" ? "admin" : document.getElementById("usrRoleInput").value;
      const reportScope = document.getElementById("usrReportScopeInput").value;
      let platform = (document.getElementById("usrPlatformInput") || {}).value || "systems";
      const studioRole = (document.getElementById("usrStudioRoleInput") || {}).value || "none";
      if (["engineer", "artist", "office", "manager"].includes(studioRole) && platform === "systems") platform = "studio";

      const isExistingUser = Boolean(getAllTeamUsersMap()[username]) && Boolean(origUser);
      if (!origUser && username && getAllTeamUsersMap()[username]) {
        showToast(`The username "${username}" is already taken. Choose another one.`, "amber");
        return;
      }
      if (!origUser && /^\d/.test(username)) {
        showToast("Start the username with a letter, e.g. rahul or rahul2.", "amber");
        return;
      }
      if (!username || !displayName || (!isExistingUser && password.length < 6) || (password && password.length < 6)) {
        showToast(isExistingUser ? "Password must be at least 6 characters (or leave it blank)." : "Enter a username, display name and a password of at least 6 characters.", "amber");
        return;
      }

      const permissions = {
        canEditMasterPrices: document.getElementById("perm_canEditMasterPrices").checked,
        canDedupeMergeMaster: document.getElementById("perm_canDedupeMergeMaster").checked,
        canManagePrebuilts: document.getElementById("perm_canManagePrebuilts").checked,
        canDeleteQuotes: document.getElementById("perm_canDeleteQuotes").checked,
        canDeleteEnquiriesService: document.getElementById("perm_canDeleteEnquiriesService").checked,
        canOverrideMinProfit: document.getElementById("perm_canOverrideMinProfit").checked,
        canExportBackup: document.getElementById("perm_canExportBackup").checked
      };

      if (typeof mfReadPayDetailsFromEditor === "function" && mfReadPayDetailsFromEditor.invalid()) return;
      const modules = typeof mfUsrModRead === "function" ? mfUsrModRead() : undefined;
      if (modules === false) return; // "Only selected modules" with nothing ticked
      if (Array.isArray(modules) && role !== "admin") {
        const hasSt = modules.some(m => m.startsWith("st_")), hasSys = modules.some(m => !m.startsWith("st_"));
        platform = hasSt && hasSys ? "both" : hasSt ? "studio" : "systems";
      }
      const existingUserObj = getAllTeamUsersMap()[username];
      const existingSeriesBase = FIXED_STAFF_QUOTE_SERIES[username] || Number(existingUserObj?.quoteSeriesBase) || getNextAvailableQuoteSeriesBase();
      const prevRec = state.customUsers[username] || {};
      state.customUsers[username] = {
        quoteSeriesBase: existingSeriesBase,
        username,
        displayName,
        role,
        branch,
        reportScope,
        platform: username === "ashwin" ? "both" : platform,
        studioRole: username === "ashwin" ? "none" : studioRole,
        freelance: Boolean((document.getElementById("usrFreelanceInput") || {}).checked),
        payDetails: (typeof mfReadPayDetailsFromEditor === "function" ? mfReadPayDetailsFromEditor(prevRec.payDetails) : prevRec.payDetails),
        permissions,
        modules: (Array.isArray(modules) && role !== "admin" && username !== "ashwin") ? modules : null,
        pwdHash: prevRec.pwdHash,
        pwdSalt: prevRec.pwdSalt,
        pwdChangedAt: prevRec.pwdChangedAt,
        deleted: false,
        updatedAt: Date.now()
      };
      if (!state.customUsers[username].pwdHash) {
        delete state.customUsers[username].pwdHash;
        delete state.customUsers[username].pwdSalt;
        delete state.customUsers[username].pwdChangedAt;
      }
      if (password) mfSetUserPasswordHash(username, password);

      persistDatabaseToStorage();
      populateDynamicTeamDatalists();
      renderAdminUsersPermissionsTable();
      renderAdminDashboard();
      closeModal("userEditorModal");
      showToast(`Saved user "${displayName}" & updated permissions across all devices!`, "emerald");
    }

    function removeTeamUser(username) {
      if (!isAdminUser() || !username || username === "ashwin") return;
      state.customUsers[username] = {
        username,
        deleted: true,
        updatedAt: Date.now()
      };
      persistDatabaseToStorage();
      populateDynamicTeamDatalists();
      renderAdminUsersPermissionsTable();
      renderAdminDashboard();
      showToast(`User @${username} removed.`, "amber");
    }

    function getStaffQuoteSeriesStart(userObj) {
      return getStaffQuoteSeriesBase(userObj) + 1;
    }

    function enforceActiveUserQuoteSeries() {
      const refInp = document.getElementById("refCodeInput");
      if (!refInp || state.editingQuoteBaseCode) return;
      const todayIso = document.getElementById("quoteDateInput")?.value || getTodayIsoLocal();
      refInp.value = generateNextRefCode(todayIso);
    }
