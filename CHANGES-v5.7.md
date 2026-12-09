# v5.7 — Lost leads, clear lead temperature, daily reports

## Store enquiries
- **Lost** status, alongside Won / Billed and Closed:
  - **Won / Billed:** they bought from us.
  - **Closed:** finished, or the talk is paused and they may come back.
  - **Lost:** they bought elsewhere because of something on our side.
- **Lost reason:** marking Lost (from the row button, the status list or the form) asks why:
  - our price was higher
  - delivery / build time too long
  - item not in stock with us
  - we were slow to reply or follow up
  - wanted a brand or model we don't sell
  - went to a known shop
  - other

  There's an optional "bought from" field.
- **Where Lost shows up:**
  - Lost enquiries leave the active list and have their own filter.
  - A line under the KPIs shows how many were lost this month and why.
  - The store sheet gets a Lost reason column (after the script update).
- **Lead temperature in plain words:**
  - **Hot** (red): buying this week. **Warm** (amber): interested, comparing. **Cold** (blue): just asking.
  - Shown as coloured labels with a coloured stripe on the row's left edge, and a "Hot leads only" filter.
  - The form uses three buttons with the meanings underneath.

## Studio
- **Requirement:** 8 services:
  - Original song
  - AI song
  - Cover / karaoke
  - Recording / mixing
  - Voice-over / dubbing
  - Audiobook / series
  - Podcast / video
  - Other

  For an original song, tick what the client already has: lyrics, tune, karaoke / track, reference song. Everything else goes in Notes. Existing enquiries are moved over automatically; details that don't fit go into Notes.
- **Daily report** (new page) for the engineers, the studio manager and the enquiry desk:
  - **Lines:** time from–to, type of work, what it was for (audiobook, studio job or other client), what was done, status.
  - **Recording lines:** a recording line for an audiobook takes the voice artist, episodes and output, and becomes the recording entry used for artist pay and the Pratilipi month-end.
  - **Enquiry desk:** calls logged in the enquiry register are counted automatically, and AI songs are listed with their stage.
  - **End of day:** problems and the plan for tomorrow.
  - **Reminders:** due 6 PM for the enquiry desk and 7 PM for engineers (changeable in settings). Shown on Today, as a pop-up while the app is open, and as a device notification once "Turn on reminders" is allowed.
  - **Manager view:** Sreejith and the owner see who has filed today, on Today and in the Team view.
  - **Weekly / monthly report PDF** for a person or the whole team: time by type, by project, recordings, calls and AI songs, day by day, problems and plans. Highlights and manager's remarks can be added.
- **Next episode fills itself in** when a series already has entries ("Last logged: Ep 245–252 · Sachna · 4 Dec"). The engineers' count and each artist's own count are kept separate.
- **Artists' own entries are only for cross-checking:**
  - "+ Log my recording" in My work. These entries are never paid.
  - **Recording log › Compare** shows the studio's entry against the artist's, per day and book, and flags differences.
  - An artist's My work page shows this month's studio figure against their own.
- **Menu:**
  - Work: Enquiries · Daily report · Recording log · Projects · Bookings
  - Money: Studio jobs (was Daily log) · Quotations · Payments · Pratilipi month-end · Artist pay
  - "Work log" is now Recording log.
- **Studio sheet:**
  - A new **Daily Reports** tab.
  - Enquiry Register gets a **Client has** column. Artist Recording Log gets an **Entry** column (studio / artist's own / history).
  - Daily Log becomes **Studio Jobs**; the script renames the tab itself.
