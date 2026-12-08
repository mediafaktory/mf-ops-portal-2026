# Store Google Sheet script: v5.3 update

This is your existing store script with four fixes. Everything else is unchanged: the same tabs, formulas and secret. The app works with both the old and the new version, but the new one fixes these problems:

1. **Busy sheet.** When two saves arrived at the same moment, the old script wrote anyway after waiting. Now it answers "busy" and the app tries again.
2. **Deletes.** `deleteRecord` accepts a list of IDs, and a row that's already gone counts as deleted. The app now keeps any delete that didn't get through (offline, sheet busy) and re-sends it until the sheet confirms.
3. **Enquiries typed straight into the sheet.** The old script gave these an ID based on the row number. When a row above was deleted, the next customer took over that number, and if the first one had been deleted in the app, the next customer was silently left out of the app. Now each such enquiry gets a fixed ID. If the tab has an "App Enquiry ID" column, the ID is written there; if not, it's made from the date, customer and phone.
4. **Batch enquiries.** There's a new `upsertEnquiries` action: the app sends pending enquiries 50 at a time. 170 pending used to mean about 170 slow requests (6–10 minutes); now it's about 4 requests. Formulas in the Enquiries tab are kept, and rows are still matched by App Enquiry ID or phone number.
5. The version shown by the test link is now V5.3.

## How to update (2 minutes, same URL)
1. Open the store Google Sheet, then **Extensions > Apps Script**.
2. Select everything in Code.gs, delete it, and paste the contents of `Code.gs` from this folder. Press **Save**.
3. **Deploy > Manage deployments**, then click the pencil (Edit) on the current deployment. Under Version, choose **New version**, then **Deploy**.

Use "Manage deployments", not "New deployment". That way the web app URL stays the same and nothing changes in the app.
