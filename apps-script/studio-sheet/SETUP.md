# Studio Google Sheet: setup (about 5 minutes)

This sheet is separate from the store sheet. The app sends studio records to it, and each kind of record gets its own tab:
- Enquiries
- Quotations
- Projects
- Episodes
- Bookings
- Client payments
- Work log
- Artist payouts
- Services

The app creates the tabs by itself the first time it sends.

1. In the app, go to **Studio > Services & settings > Studio Google Sheet** and press **Generate** to make a secret key.
2. Create a new Google Sheet, for example "Media Faktory Studio".
3. In the sheet, open **Extensions > Apps Script**. Delete what's there and paste the script. To get it, press **Setup guide & script** in the app and then **Copy script**; it already contains your key. (`Code.gs` in this folder is the same script with a placeholder for the key.)
4. Press **Save**, then **Deploy > New deployment**. Choose **Web app**, set **Execute as: Me** and **Who has access: Anyone**, press **Deploy** and allow access.
5. Copy the Web app URL (it ends in `/exec`) into the app. Press **Test connection**, then **Save sheet settings**.

The app then sends all the studio data. After that, it sends only new or changed records, a few seconds after each save.

Good to know:
- The sheet is a copy for viewing, filtering and reports. Edits made in the sheet don't go back into the app.
- If two phones send the same record, the newer one wins, so an out-of-date phone can't overwrite newer rows.
- Deleted records are removed from the sheet too.
- If you edit the script later, use **Deploy > Manage deployments > Edit > New version**. That keeps the same URL.
- To refill the whole sheet (for example, after deleting a tab), press **Send everything again** in the app.
