# Media Faktory Ops v5.0: what changed

All existing data, saved settings and the cloud format stay the same. v5.0 reads the same browser storage and the same Firebase data as v4.9, so staff keep everything when they update. Older devices can keep syncing alongside v5.0 while you roll it out.

---

## Problems found and fixed

### Serious

| # | Problem | What happened | Fix |
|---|---------|---------------|-----|
| 1 | **Saves could silently fail to reach the team** | The app checks the cloud every 15 seconds. A save made while that check was running was skipped and only uploaded when the same person saved something else. Reproduced in testing. | Unsent changes are now remembered (even across reloads) and uploaded as soon as the check finishes. |
| 2 | **Two devices saving together could drop a record** | Each device uploads the whole database. If two uploaded at the same moment, one person's new record disappeared from the cloud and stayed only on their device. | After every check the app compares its copy with the cloud, and re-uploads anything the cloud is missing. Tested. |
| 3 | **Every password was readable** | Default passwords (including the admin's) were in plain text in `js/01-auth-permissions.js`, which anyone can open on the website. Changed passwords were synced to Firebase in plain text, and the admin user editor showed each person's password. | Passwords are now stored only as salted hashes. Plain-text passwords left by older versions are converted and deleted automatically. Anyone on a default password must set a new one at sign-in. The admin editor no longer shows passwords: leave the field blank to keep a password, or type one to reset it. |
| 4 | **The team database is open to the internet** | Firebase is read and written with no sign-in, so anyone with the address (it's in the public code) can read or wipe it. | New optional **Secure cloud sign-in** (Firebase Authentication). See `SECURITY-SETUP.md` to switch it on and lock the database. |
| 5 | **Code could be injected through shared data** | A pre-built PC name, or a record ID, containing HTML ran as code on every staff device that viewed it. Combined with the open database, anyone could have done this. | That field is escaped, and records with unsafe IDs are ignored when syncing. Every text field was tested with injected code; nothing runs. |

### Other bugs

| # | Problem | Fix |
|---|---------|-----|
| 6 | The Android build workflow had lost all its indentation, so GitHub couldn't read it and the APK never built. | Rewritten and validated. |
| 7 | Styling came from the Tailwind development CDN. It was slow to start, showed a console warning, and **left the app unstyled with no internet**, including inside the Android app. | Styles are compiled into `css/app.css`, and fonts are bundled in `/fonts`. The app no longer needs any outside file to look right. |
| 8 | Saving a revision of a quote (REV1, REV2…) added another pre-built PC with identical parts. The Monday clean-up then deleted them again. | Pre-builts are matched by parts as well as quote number, so a revision updates the existing entry. |
| 9 | The Monday auto-clean deleted catalog entries from any device, even at the login screen. | It now runs only when an admin is signed in. |
| 10 | Names with an apostrophe (D'Souza, O'Brien) broke buttons such as copy phone and inspect staff. | Fixed with a safe way of passing text into buttons. |
| 11 | "Last updated" dates on the price sheet and export file names used UTC, so anything saved before 5:30 AM got yesterday's date. | They now use local (India) time. |
| 12 | Deleted-record markers were capped at 500, so very old deleted records could come back from an old device. | Raised to 5,000. |
| 13 | The offline cache also saved error pages and other sites' files. | Only the app's own successful files are cached. |
| 14 | The phone's toast messages covered the bottom navigation. | Toasts sit above the navigation on phones. |
| 15 | `allowMixedContent: true` in the Android config allowed insecure http content. | Turned off. |
| 16 | A block of quote-number code was duplicated. | Duplicate removed. |

---

## Redesign

- **Sidebar navigation** on desktop, grouped into Sales, Catalog, Workshop and Team, with live counts. It replaces the numbered row of tabs.
- **Top bar** with the page title, search, sync status, theme switch and account menu.
- **Media Faktory colours:** deep teal-black base, magenta for main actions (from the logo), teal-tinted greys.
- **Easier to read:** the smallest text went from 9–11 px to 10.5–12.5 px, with more space around cards and inputs.
- **Light mode** for bright counters and daylight (moon/sun icon, or account menu on phones). Your choice is remembered per device.
- **New sign-in screen.**
- **Phones:** new bottom bar (Today, Enquiries, Quote, Service, More), larger tap targets, and windows that slide up from the bottom.
- **Proper app icons**, so "Add to Home screen" and installing work on Android and iPhone.

## New features

- **Today** (the new home screen). Each person's follow-ups due today and overdue, with one-tap Call, WhatsApp (with a ready message), Snooze, and Mark followed up (logs a note and sets the next follow-up in 3 days). It also shows jobs ready for pickup (WhatsApp the customer or mark delivered) and builds in progress. Switch between **Mine** and **Everyone**.
- **Search everything:** press **Ctrl + K** or **/**, or tap Search. Finds customers, phone numbers (even partial), quote numbers, job numbers, builds, pre-builts and parts, and opens the record directly.
- **Keyboard shortcuts:** N new enquiry · Q quote builder · T today · Esc close · ? list.
- **Sync status pill:** shows Synced, Saving…, Offline or Sync problem, so staff can tell whether their work has reached the team.
- **Secure cloud sign-in** (optional; see `SECURITY-SETUP.md`).
- The app reopens on the screen you were last on after a reload.

---

## Rolling it out

1. Upload this folder to the server for ops.mediafaktory.in, replacing the old files. Staff get it next time they open the app (the offline cache updates itself).
2. Push to GitHub to build a new APK (the workflow works again), then install it on the phones.
3. Everyone on a default password will be asked to choose a new one when they first sign in.
4. Then follow `SECURITY-SETUP.md`.

## For developers

- The styles are built, not hand-written: after changing classes in `index.html` or `js/`, run `npm install` then `npm run build` (theme + CSS). Don't edit `css/app.css` by hand.
- Colours live in `scripts/build-theme.js` (neutrals, brand, surfaces) and become CSS variables, so the same classes work in dark and light mode.
- The new features are in `js/10-v5-core.js`. Earlier files were changed only where needed, and each change is marked `FIX v5.0` or `v5`.

## Not changed (worth doing later)

- **Sync sends the whole database.** Each save uploads everything, and each change downloads everything (about 3.5 MB at a few thousand records). That's fine on Wi-Fi but heavy on mobile data. Moving to per-record writes would fix it, but every device must be on the new version first.
- `js/09-v48-extensions.js` replaces about 30 functions from `js/04-reports-admin.js`. The older copies are unused. They were left in place to keep this release low-risk.
- Emoji in the older screens are still swapped for icons by a background watcher, which costs a little speed on very large lists.
