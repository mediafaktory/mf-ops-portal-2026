# Media Faktory Ops v5.3

## Build & QC: parts and billing on the card
- Each build card shows a parts table you can edit in place: part (pick from the Price Sheet or type), category, quantity, unit price, amount and status. You can also add or remove parts.
- **Final bill amount**:
  - The bill moves with the parts.
  - Once you agree a discount or extra, that amount stays the same when parts change later.
- **Copy for billing** copies every line with its price, for your billing software.
- **Bill PDF** gives a one-page A4 bill summary, including the discount line.
- Every change is saved and logged with who made it and when. **More…** opens the history and the option to save a quote revision.
- The technician list now follows your team and freelancers.

## Staff payment details
- **My payment details** is in each person's account menu. It holds UPI, account holder, bank and branch, account number (typed twice) and IFSC, and the app checks the format.
- The admin can also fill these in from Admin > Users.
- **Team payment details** (accounts and admin only) lists everyone, with Copy and Edit buttons, and flags who hasn't added theirs.

## Freelance payouts
- Each freelancer gets a card showing what's due, what's been paid and a statement PDF.
- To add one, tick "Freelance technician" on a user. For someone who comes in once, choose **+ Someone new…** and type the name.
- When a freelancer signs in, the page is locked to their own name, jobs and dues.
- **Settle** shows the jobs, the freelancer's UPI or bank details, the payment mode, the UTR and the date, then copies a WhatsApp receipt.

## PDFs
Every PDF now downloads in one click as an A4 file in the same style as the quotation:
- Store quotation
- Studio quotation
- Bill summary
- Service job card
- Daily, weekly or monthly work report
- Petty cash statement
- Cash book
- Freelance statement (for everyone or one person)
- Artist statement

The statements follow the filters on screen (month, branch and so on). Long ones run to more pages, with page numbers.

## Studio
- Services have a client-facing description, which shows on quotes and the PDF. The Rates page is now "Services & settings".
- Voice artists can download their own statement PDF and add their UPI.

## Fixes
- The logo now shows in full colour on phones: the top bar and sign-in screen were missing the pink and purple bars.
- I removed "Send to Build & QC" from the Quote Builder. Use it from Quotations instead.

## Studio Google Sheet (separate from the store sheet)
- It's set up in Studio > Services & settings > Studio Google Sheet, which the admin and the studio manager can change.
- It has one tab for each studio record type:
  - Enquiries
  - Quotations
  - Projects (with amount received and balance)
  - Episodes (voice artists, final duration, edited by, QC)
  - Bookings
  - Client payments
  - Work log
  - Artist payouts
  - Services
- The app sends only new or changed records, a few seconds after saving, and removes deleted records from the sheet. If two phones send the same record, the newer one wins.
- **Setup guide & script** shows the Apps Script with the secret key already filled in. See `apps-script/studio-sheet/SETUP.md`.
- The settings card shows the sync status: last send, or the problem if a send failed.

## Store Google Sheet
- If a delete doesn't reach the store sheet (no internet, sheet busy), the app now keeps it and sends it again until the sheet confirms.
- There's an updated store Apps Script in `apps-script/store-sheet/`, with fixes for busy saves, batch deletes, and stable IDs for enquiries typed straight into the sheet. See SETUP.md in that folder.

## Cloud sync: merges and edits no longer lost between PCs
- **Saves no longer overwrite each other.** The app writes the whole database in one go. When two PCs saved at nearly the same moment, the later write wiped out the earlier one; that's how a Price Sheet merge could vanish. Each save now reads the cloud with a version tag and writes "only if nothing changed". If another PC saved in between, Firebase refuses, and the app re-reads, combines both sets of changes and saves again. Every delete and merge in the app goes through this path too; before, they wrote directly without checking.
- **No more missed updates.** PCs checked for news by asking "is the cloud's time later than mine?". A PC whose clock ran a little behind wrote "older" times, so other PCs skipped its changes. Now any change in the time counts as new.
- **Self-repair.** If the cloud still holds an item this PC deleted or merged away, the PC sends its version again, and the item is removed everywhere.
- **Failed saves are retried.** A save that failed (no internet) is kept as waiting and re-sent on the next check.
- **Price Sheet & Pre-Builts tab in Google Sheet.** It's re-sent only when this PC fully matches the cloud and its list differs from what it last sent, so a PC that hadn't yet received a merge can't put old rows back.
- If a browser can't use the version tags, the app falls back to the old way of saving, and the self-repair still fixes anything lost.

## Enquiries → Google Sheet: much faster, and an honest pending count
- Pending enquiries are sent 50 per request with the store script v5.3, instead of one slow request each, and the list is redrawn once at the end. With the old script the app still sends them one at a time, but without redrawing after each one.
- Pending enquiries are sent in the background every 4 minutes, so the list doesn't build up.
- The "in the sheet" mark now travels between PCs. Before, each PC kept its own mark, so enquiries sent from another PC stayed "pending" forever and the count kept growing.

## Fix (8 Dec): enquiries stopped reaching the sheet
- The first batch version rewrote whole rows. On the real sheet, older rows hold values the dropdowns refuse, so each batch fell back to slow cell-by-cell writing and kept the sheet locked for minutes; every other save was turned away as "busy".
- The batch now writes only the app's columns, stops after about 20 seconds per request, and never touches formula columns. Batches are 25. Each request gives up after 90 seconds. The button keeps going until everything is sent, and the sheet's actual error is shown if a send fails.
- New rows get their formulas from the nearest row that has them. `repairEnquiryFormulas()` in the store script fills the rows that missed them.

## Enquiries → sheet through a queue (replaces batches)
- Sending 50 at a time didn't work on the real sheet. Now the app drops enquiries into the sheet's hidden `_AppQueue` tab in one quick request (100 per request, about a second each), and the sheet writes them into Enquiries by itself in short steps. New rows are written as one block. Single saves use the queue too.
- In a test on a copy of the real Enquiries tab with deliberately slow writes, all 171 were handed over in about 12 seconds and written within one more step. With the old script the app still falls back to one at a time.
- One-off steps in the sheet: run `setupAppQueue` (the every-minute helper) and `repairEnquiryFormulas`. See apps-script/store-sheet/SETUP.md.

## Enquiries → sheet: one at a time (final)
- At your request, pending enquiries are sent **one per request**, one after another, using the `upsertEnquiry` action that both the old and new store scripts support. One click works through the whole backlog in the background, newest first; the Retry button shows how many are left. If the sheet stops answering, it pauses and carries on by itself every 3 minutes. The "in the sheet" marks are shared with the other PCs.
- The batch and queue actions remain in the store script but the app no longer uses them.
