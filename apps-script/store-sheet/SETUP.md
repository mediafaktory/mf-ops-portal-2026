# Store Google Sheet script: v5.3

Paste `Code.gs` over the current script, then deploy and run the one-off setup steps (below). The same tabs, formulas, secret and web app link are kept.

## Note (8 Dec, 14:30)
The app now sends enquiries **one at a time** (the `upsertEnquiry` action), which works with both the old and this script, so updating the script is **optional** for sending. The script's other fixes (formula repair, stable IDs, delete handling) are still useful. The queue below is kept in the script but isn't used by the app; you can skip `setupAppQueue`.

## What's new
1. **Enquiries can go through a queue (not used by the app at the moment).** The app hands enquiries to a hidden `_AppQueue` tab in one quick request (about a second, even for 170). The sheet then writes them into Enquiries by itself in short steps: right away for a few seconds, then every minute by its trigger, and also when the app nudges it. The app never waits on slow sheet writes, and no save is turned away as "busy". New rows are written as one block, not row by row.
   - Anything that can't be written stays in `_AppQueue` with status "failed" and the reason. To look, right-click the tab bar › Show `_AppQueue`.
   - Only the app's own columns are written (A–H, J–L, N, X). Formula columns and whole rows are never rewritten. A value a dropdown refuses skips only that one cell.
2. **Formulas on new rows.** These are copied from the nearest row that still has them. Before, they were copied from the row just above, so since row 2660 new rows had none.
3. **Deletes** can take a list of IDs, and a missing row counts as already deleted. The app re-sends deletes until the sheet confirms.
4. **Busy sheet:** the script answers "busy" instead of writing at the same time as another request.
5. **Enquiries typed straight into the sheet** get a fixed ID (written into "App Enquiry ID"), so deleting a row can't shift IDs and hide a different customer from the app.

## How to update (about 3 minutes)
1. Open the store Google Sheet, then **Extensions › Apps Script**.
2. Select all of Code.gs, delete it, paste the new `Code.gs`, and press **Save**.
3. **Deploy › Manage deployments**, click the pencil (Edit), choose **Version › New version**, then **Deploy**. Use Manage deployments, not New deployment, so the web app link stays the same.
4. **One-off: turn on the queue's every-minute helper.** In the function drop-down at the top, pick **setupAppQueue**, press **Run**, and allow access when Google asks. The log should say "Queue trigger added". Without this the queue still empties whenever the app is open; with it, it also empties when nobody is using the app.
5. **One-off: fill the missing formulas.** Pick **repairEnquiryFormulas**, press **Run**. It copies the formulas from the last good row into the empty formula cells below, and never overwrites typed values.


## v5.7: "Lost" enquiries
Update the script (paste the new Code.gs, then Deploy › Manage deployments › Edit › New version) so lost enquiries reach the sheet properly. On the first save after that, the script:
- adds **Lost** to the Status dropdown (when the dropdown is a typed list), and
- adds a **Lost reason** column at the end of the header row, filled with the reason and where they bought.

If your Status dropdown takes its choices from a range of cells instead, add "Lost" to that range yourself.
