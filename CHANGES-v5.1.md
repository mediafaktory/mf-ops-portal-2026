# Media Faktory Ops v5.1: what's new

v5.1 builds on v5.0 (see `CHANGES-v5.md`). Existing data carries over unchanged.

## 1. Build & QC: change parts and price at the last stage

On any build, **Change parts / price** opens a window where you can:

- **Swap any part.** Start typing and pick from the Price Sheet; the price fills in automatically. You can also type any part by hand.
- **See and edit the price of each part.** Prices start from the original quote.
- **Add or remove parts**, and change quantities and stock status.
- **Enter the agreed final price after negotiation.** It shows the discount against the parts total and the difference from the original quote.
- **Note a reason.** Every change is kept in a **history** with who changed it and when (for example "Graphics Card: RX 9060 XT → RTX 4070 Super · Price ₹1,41,788 → ₹1,59,062").
- **Optionally save the change as a new quote revision** (on by default). The customer's PDF and the Quotations list then match what you're building, and the discount shows as its own line.

The build card shows "Quoted ₹X → Agreed ₹Y" whenever the price changed.

## 2. One-click A4 PDF

- The **PDF** button now downloads the file directly. There's no print dialog, and everything fits on **one A4 page**.
- **File name:** `(3001)_Customer Name_MF-2026.pdf`. Revisions are named `(3001-R1)_…`. Studio quotes are named `(0001)_Client_MFS-2026.pdf`.
- **Layout:** letterhead, customer / prepared-by / build strip, parts table, CGST + SGST split, amount in words, highlights, bank details with a **UPI QR code that includes the amount**, terms, and signature.
- **Long quotes:** with many parts the layout tightens automatically. Only a very long quote (about 25+ parts) moves the payment block onto a second page. Payment details are never dropped.
- **Works offline:** the QR code is drawn inside the app. It used to come from a website.
- Saved quotes also have a **PDF (A4)** button in their detail window.
- **Android app:** the PDF saves to Documents and opens the share sheet. This uses the new `@capacitor/filesystem` dependency; `npm install` adds it.

## 3. Studio platform

A second workspace for **Media Faktory Studio**, sharing the login, sync, design and search:

| Screen | What it does |
|---|---|
| **Today** | Your follow-ups, sessions today and tomorrow, deadlines this week, episodes waiting for QC, and outstanding money. |
| **Enquiries** | Four work types, each with its own fields. **Audio series** (Pocket FM, KUKU FM, Pratilipi…): show, episodes, minutes, language, services. **Dubbing / VO**: kind, languages, runtime, voices. **Music**: service, songs, genre. **Podcast / video**: format, episodes, location, deliverables. Call, WhatsApp, snooze and done, like the store. |
| **Quotations** | Built from your **rate card** (per hour, episode, finished minute, song, project or day). Discount, GST included or added on top, scope, and terms per work type. One-click A4 PDF with the **studio's own GSTIN, bank and UPI**. WhatsApp text. |
| **Projects** | A board from Pre-production to Delivered. Each project tracks its **episodes, songs or parts** individually, with a pipeline per work type (audio series: Script → Recording → Editing → SFX & BGM → QC → Delivered). Move a range at once ("episodes 1–8 → Delivered"). Assign artists and engineers, set due dates, count client revisions, and send WhatsApp progress updates. |
| **Bookings** | A week calendar of rooms and engineers. Click an empty slot to book. Clashes (same room or same engineer) are flagged before saving. Tentative sessions show dashed. |
| **Payments** | Advances and balances per project, what's outstanding, received this month, and WhatsApp payment reminders. |
| **Rates & settings** | The rate card, plus the studio business details printed on PDFs (GSTIN, address, bank, UPI), rooms, engineers, voice artists and the quote prefix. |

**To set it up:** open **Rates & settings** and enter the studio GSTIN, bank account and UPI ID. Then add your standard rates. They start empty on purpose, so no made-up prices reach a customer.

## 4. Who sees what

- In **Admin → Team Roster**, each person has a **Works on** setting: *Systems store*, *Studio* or *Both*.
- Studio-only staff see only the studio, and Systems staff see only the store. Search follows the same rule.
- **Both** (you, by default) shows a Systems | Studio switch at the top of the sidebar.
- **Owner overview** (admins only): both businesses side by side. Leads, quotes, builds, service, store cash, studio projects, sessions, money received and outstanding, plus a team table with overdue follow-ups, quotes and open work per person.

## Notes

- Studio records sync through the same Firebase database. Update every device to v5.1. An older device that saves will briefly drop studio records from the cloud copy, and the next v5.1 device re-uploads them automatically.
- Google Sheet sync covers the store only. Studio data isn't sent to the Sheet yet.
