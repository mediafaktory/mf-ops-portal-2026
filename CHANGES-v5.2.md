# Media Faktory Ops v5.2: Studio team

## Studio roles
Each user gets a studio role in Admin > Users ("Studio role"):

| Role | Who | What they see |
|---|---|---|
| Admin | Ashwin | Everything (both platforms) |
| Manager | Sreejith | Everything in Studio, QC sign-off, settings |
| Office admin | Aparna | Today, enquiries, quotes, projects, bookings, client payments, work log |
| Audio engineer | Engineers | Today, projects, bookings, work log, episode log (no money) |
| Voice artist | Freelancers | Only "My work": their own days, credited episodes and earnings |
| Accounts | Athulya | Artist pay, work log, client payments, projects |

Pages a role can't use are hidden from the menu, phone bar and search. Opening them by link sends the user back to their home page.

## Episode log (engineers)
On an audiobook project, use **Log episodes**. For each episode, enter:
- who voiced it: one name, or shares such as `Arun 12:30, Divya 9:40`;
- the final edited duration;
- the status.

Only the manager or admin can tick "QC ok". Every save adds a line to the work log.

## Artist days (voice artists)
From **My work > Log today's work**, an artist records the date, the project, the episodes and the hours in studio. These days are logged for attendance only. Pay comes from the engineers' final durations.

## Artist pay (accounts, manager, admin)
- **Pay** = final edited hours × the project's rate. The default is ₹500 per hour; set the rate on each project, because rates differ by project.
- An episode counts when the engineer logs its final edited duration. If a project has **Count only after QC** switched on, its episodes count only once QC passes or the episode is Delivered.
- Each month view shows, per artist, the time credited, earned, paid and balance. If more has been paid than earned, it shows **Advance**.
- The statement for each artist lists episodes and payments, and can be shared on WhatsApp. You can also export a CSV for any month.
- Payouts record the mode (UPI, bank transfer, cash or cheque) and a reference.

## Work log
One timeline of engineer and artist entries, filtered by kind, month and person. Admin, manager, accounts and office see everyone. Engineers see their own entries.

## Client payments
Payment modes now include Card. The payments page shows this month's totals by mode.

## Robustness
Studio pages tolerate older or hand-edited synced data, such as a text value where a list is expected.
