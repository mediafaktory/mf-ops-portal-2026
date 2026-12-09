# Media Faktory Ops v5.4: the studio's own sheets, built in

The four sheets the studio runs on now live inside the app.

| Your sheet | In the app |
|---|---|
| Song Enquiry Details (Aparna) | **Enquiries**: location field, song services, **Log a call** |
| Daily Log 2026 | **Session log** (new page) |
| Artist Recording Log 2026 | **Work log › + Recording** (pays the artists) |
| PRATILIPI AUDIOBOOK DURATION 2026 | **Artist pay › Audiobook report (monthly)** |

## Enquiries (Aparna's calls)
- Song services that match the sheet:
  - Original song (lyrics & tune ready, lyrics only, or tune only)
  - AI song
  - Cover song
  - Karaoke / mixing
  - Announcement / voice-over
  - Upload to Spotify / YouTube
  - …and so on.
- **Location** field.
- **Log a call** (✓ button on each enquiry) records what happened. The options are: interested, will contact us, details shared, meeting fixed, converted, not attended, switched off, busy, budget too high, gave the work to someone else, or not interested.
  - "Converted" confirms the enquiry. "Not interested", "gave the work to someone else" and "budget too high" mark it lost.
  - Every other outcome sets the next follow-up date (1 day after a missed call, 3 days after "they will contact us").
  - The last outcome shows on the list, and the full call history is kept.

## Session log (Daily Log)
- Each session records:
  - Date, work type and job / folder name
  - Client, contact, artist and engineer
  - Start and end time (the total is filled in automatically)
  - Amount, mode, and payment status (Paid, Pending, Part paid or No charge)
  - Artist payment and comments
- **Money with staff:** when someone collects money personally (for example Sreejith for AI songs), the page shows what each person is holding. **Mark deposited** records the date it reached the company account.
- Monthly totals: sessions, hours, billed, received, pending. CSV export.
- Engineers can log sessions and see their own. Admin, manager, office and accounts see everything.

## Recording log → artist pay (Artist Recording Log + Pratilipi sheet)
- **+ Recording** (Work log, Artist pay, engineer's Today): date, voice artist, audiobook (or a new one), episode range and output duration. Promos are logged as a count, with an optional duration.
- Pay = output hours × the book's rate per hour (₹500 by default). Promos are paid only if a **promo rate** is set (Services & settings).
- **Artist pay › Audiobook report (monthly)** is the Pratilipi sheet, built for you: book, artist, episode range, duration, payment and Paid/Pending, plus promo counts. It has CSV and PDF exports.
- Payouts now record **which month they're for**. Paying an artist for a month switches that month's rows to Paid, and the default amount is what's still owed for that month.
- Each project's artist pay comes from: **Automatic** (the recording log if used for that book, otherwise the episode log), Recording log, or Episode log.
- Artists see their own recordings on My work.

## Import (one time)
- In Services & settings › **Import from your studio sheets**, choose `import/studio-import-2026.json`:
  - 211 enquiries
  - 174 sessions (including the AI-song sales with who collected the money and when it was moved to the company account)
  - 15 Pratilipi audiobooks
  - The monthly totals and daily recordings
  - 20 "Paid" months as payouts
- It's safe to run twice: anything already imported is skipped.
- Up to November, pay comes from the Pratilipi sheet's monthly totals (its payment figures are used as they are). The daily recordings are kept as history. From December, the recording log drives pay.
- `import/build_import.py` is the converter, if the sheets need re-exporting.

## Studio Google Sheet
- There's a new **Sessions** tab. The Work log tab now shows output duration and promos, and Artist payouts shows "For month".
