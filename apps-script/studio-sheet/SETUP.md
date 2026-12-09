# Studio Google Sheet: setup (about 5 minutes)

One workbook for the whole studio, separate from the store sheet. It replaces the four sheets used so far:

| Tab | Was | Kept up to date by |
|---|---|---|
| Enquiry Register | Song Enquiry Details (Aparna) | Studio › Enquiries |
| Daily Reports | (new) one row per line of each person's daily report | Studio › Daily report |
| Studio Jobs | Daily Log 2026 | Studio › Studio jobs |
| Pratilipi Monthly | PRATILIPI AUDIOBOOK DURATION 2026 | Studio › Pratilipi month-end |
| Pratilipi Bills | (new) bill per month to Pratilipi | Pratilipi month-end › Bill details |
| Artist Recording Log | Artist Recording Log 2026 (one tab per artist) | Engineers' daily reports (used for pay) and artists' own entries (marked, for cross-checking) |
| Artist Payments | the "Paid" status in the Pratilipi sheet | Artist pay › Pay |
| Artist Summary, Monthly Summary | (new) totals worked out with formulas | nothing to type, they follow the tabs above |

Further tabs follow the rest of the studio: Quotations, Projects, Episodes, Bookings, Client Payments, Team Work Log and Services.

## Start from the ready-made workbook (recommended)
`Media Faktory Studio 2026.xlsx` already holds all of 2026 from the four sheets, cleaned up, in exactly the layout the app writes.

1. In Google Drive: **New › File upload**, choose `Media Faktory Studio 2026.xlsx`, then open it and choose **File › Save as Google Sheets**. Use that Google Sheet from now on.
2. In the app: **Studio › Services & settings › Studio Google Sheet**, press **Generate** to make a secret key.
3. In the Google Sheet: **Extensions › Apps Script**. Delete what's there and paste the script (in the app press **Setup guide & script**, then **Copy script**; your key is already in it).
4. **Save**, then **Deploy › New deployment**: type **Web app**, **Execute as: Me**, **Who has access: Anyone**, then **Deploy** and allow access.
5. Copy the web app URL (ends in `/exec`) into the app, press **Test connection**, then **Save sheet settings**.

The app then sends everything once more (the rows land on the same lines, matched by the hidden ID column) and after that only what changes, a few seconds after each save.

## Good to know
- The sheet is a copy for viewing, filtering and reports. Edits made in the sheet don't go back into the app; make changes in the app.
- Column A (ID) and the last column (_updatedAt) are hidden on purpose: the app uses them to find and update rows. Don't delete them.
- The newer copy of a record always wins, so an out-of-date phone can't overwrite newer rows. Deleted records are removed from the sheet too.
- If you set up yesterday's workbook (v5.6), just update the script (step 3 and a new deployment version): the "Daily Log" tab is renamed to "Studio Jobs" by itself, new columns are added, and the app sends everything once more.
- If you used an earlier studio sheet, its old tabs (Enquiries, Sessions, Work log, Artist payouts…) are no longer written to. Start with the new workbook instead.
- If you edit the script later, use **Deploy › Manage deployments › Edit › New version** to keep the same URL.
- **Send everything again** in the app refills the whole sheet (for example after deleting a tab).
