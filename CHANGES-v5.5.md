# v5.5 — Module access per user

## Add a user and choose their modules
Admin › Team Roster › **+ Add New Team User** (or **Edit / Permissions** on someone already there).

1. Fill in **Login Username**, **Display Name** and **Password** (at least 6 characters).
2. Under **Module access**, choose:
   - **Everything for their role**: works exactly as before (report scope, workspace and studio role decide).
   - **Only selected modules**: tick the pages they may open.
     - Systems store: Today, Enquiries, Quote Builder, Quotations, Pre-built PCs, Price Sheet, Service & RMA, Build & QC, Reports & Cash.
     - Studio: Today, Enquiries, Quotations, Projects, Bookings, Session log, Payments, Artist pay, Work log, My work, Services & settings.
3. Save. Every PC and phone picks it up on the next sync.

## What a limited user sees
- **Pages:** the sidebar, phone bottom bar and phone "More" menu show only their pages. Their first module is their home page.
- **Workspace:** ticking only studio pages opens the Studio workspace; ticking both store and studio pages shows the Systems/Studio switch.
- **Opening other pages:** a link, shortcut or old bookmark to a page they don't have takes them to one of their own pages instead.
- **Search (Ctrl+K):** shows records and shortcuts from their modules only.
- **Today page:** shows only the cards for their modules.
- **Studio role:** someone given studio pages without a studio role gets full use of those pages. If a studio role is set (engineer, artist…), it still decides what they see inside a page (for example, an artist sees only their own pay).
- **Badge:** the top-right badge shows their modules.
- **Admins:** always see everything.

## Also fixed
- Adding a new user with a username that already exists used to overwrite that person silently. It is now refused with a message.
- The phone bottom bar spreads its buttons evenly whatever their number.
