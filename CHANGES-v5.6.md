# v5.6 — The studio on one workbook

## Pratilipi month-end (new page: Studio › Money › Pratilipi month-end)
- Pick the month; enter each audiobook × artist row: episodes, duration (h:mm:ss), comment.
- **Artist pay is worked out like the sheet:** whole minutes × (rate ÷ 60), rounded down (₹500 per finished hour by default, per book). Type an amount to override it; the page shows both.
- **Promos:** one row per artist with count and duration, paid ₹150 per promo from October 2026. Earlier months stay unpaid, as in the sheet. "Promos produced this month" is the count for the bill.
- **Fill from recording log:** adds up the day-by-day recordings of the month (per artist and book, with the episode span) to start the sheet.
- **Saving:** the month's figures become final. They replace the day-by-day log for that artist, book and month, so nothing is paid twice.
- **Artist payments:** each artist's amount owed, paid and status for the month, with a Pay button (payment is tagged with the month).
- **Bill to Pratilipi:** bill number, date, Pratilipi's rate per hour and per promo, status (Not billed / Billed / Part received / Received), date and amount received. Bill PDF with bank details.
- **Artist report PDF and CSV:** the sheet's monthly report, now with promo pay and a per-artist total.

## Studio pages renamed to match the sheets
- **Enquiries** is the Enquiry register. Each enquiry has a Requirement (original song, AI song, cover, announcement…) and a date. Choosing a requirement sets the work type.
- **Session log** is now the **Daily log** (studio work through the year apart from Pratilipi).
- **+ Recording** has an optional "Time in the studio" next to output duration.

## Studio team logins (built in)
- **Username = first name, first password = the same.** Each person must change it at first sign-in.
- Sreejith (studio manager)
- Aparna (office: enquiries, AI songs)
- Jishnu and Shamil (engineers)
- Sachna, Sreekala, Noha, Ardra (voice artists: own work and pay only)
- Engineers list is now Jishnu, Shamil, Sreejith. Older names stay on past entries.

## One studio Google Sheet
- **New tab layout:** Enquiry Register, Daily Log, Pratilipi Monthly, Pratilipi Bills, Artist Recording Log, Artist Payments, then Quotations, Projects, Episodes, Bookings, Client Payments, Team Work Log, Services.
- **`Media Faktory Studio 2026.xlsx`:** all of 2026 from the four sheets, cleaned, in exactly that layout. It adds Artist Summary and Monthly Summary tabs with formulas. Upload it, save as Google Sheets, attach the script (apps-script/studio-sheet/SETUP.md).
- **Sheet-safe values:** months and episode ranges are written as text and durations always as h:mm:ss, so Sheets doesn't turn them into dates. Text starting with = + @ is stored as text, never a formula.
- **Hidden columns:** the ID and update-time columns are hidden on new tabs.
- **Deletes:** deleted imported rows and bills are removed from the sheet too.

## Import file v2 (studio-import-2026.json)
- **Cleaner enquiries:** requirement, work type and source "Phone call". Call results like "not attended" are kept as the last call, not as a requirement.
- **Monthly bill records** with the sheet's promo counts.
- **Payments without an amount** use the app's formula, so balances are exact.
- **Safe re-import:** importing it again over v1 updates every imported record nobody has edited since; edited ones are left alone.
