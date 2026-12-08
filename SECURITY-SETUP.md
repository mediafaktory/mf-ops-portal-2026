# Locking down the team database (do this soon)

## Why

The app syncs through this Firebase Realtime Database:

`https://pc-quote-bb378-default-rtdb.firebaseio.com/mf_ops.json`

That address is written in `js/03-storage-sync.js`, which anyone can open at ops.mediafaktory.in. The app reads and writes it with no sign-in, so the database must be set to public read and write. In practice:

- anyone who opens that address in a browser can download every customer name, phone number, quote, service job and cash entry;
- anyone can replace or wipe the whole database with a single request;
- until v5.0, staff passwords were stored there in plain text too.

v5.0 stops storing passwords in plain text. Closing the database itself has to be done in the Firebase console. The app is ready for it: switch on **Secure cloud sign-in** and then lock the database rules. It takes about 15 minutes.

## Before you start

1. Put v5.0 live at ops.mediafaktory.in.
2. Rebuild the Android app. The APK carries its own copy of the code, so phones running the old APK stay on the old version until they install the new one.
3. Have each person sign in once on v5.0. Anyone still on a default password will be asked to set a new one.

## Step 1: Turn on email sign-in

Firebase console → your project → **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**.

## Step 2: Create one account per staff member

**Authentication → Users → Add user**, once per person:

| Field    | What to enter |
|----------|---------------|
| Email    | `username@mediafaktory.in` (for example `shaheer@mediafaktory.in`). This is only a login name; no real mailbox is needed. |
| Password | The password that person uses in the app. |

The usernames must match the app (ashwin, shaheer, athulya, adith, rinoj, rijil, plus any you added in Admin).

## Step 3: Stop strangers from creating accounts

**Authentication → Settings → User actions**: untick **Enable create (sign-up)** and save. After this, only the accounts you created in Step 2 can sign in.

## Step 4: Switch secure sign-in on, on every device

1. In Firebase: **Project settings (gear icon) → General → Web API key**. Copy it.
2. In the app, signed in as admin: **Backup & Sync** (database icon in the top bar) → **Secure cloud sign-in** → paste the key → tick **On** → **Save secure sign-in**.
3. Log out and sign in again. The sign-in screen now says "Secure cloud sign-in is on".
4. Repeat on every PC, laptop and phone the team uses.

## Step 5: Lock the database

Only do this once every device has secure sign-in switched on. Devices without it will stop syncing.

**Build → Realtime Database → Rules**. Replace everything with:

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "mf_ops": {
      ".read": "auth != null",
      ".write": "auth != null"
    }
  }
}
```

Click **Publish**. Then open the database address in a private browser window. It should now say `Permission denied`.

## Afterwards

- **New staff member:** add them in the app (Admin → Team Roster & Permissions) and in Firebase (Step 2) with the same username and password.
- **Someone leaves:** remove them in the app, and disable or delete their Firebase account.
- **Forgotten password:** in Firebase, Users → ⋮ → Reset password isn't useful here because the email is not real. Delete the user, add them again with a new password, then have them sign in and change it in the app.
- **No internet:** the app still signs people in using the copy of the team list on that device. Their changes upload when the connection returns.

## Google Sheet sync secret

The Apps Script secret `MF_SECRET_2026` is also written in the app's public code, so anyone could post to your Sheet script, including its delete action. To change it:

1. In the Apps Script project, change the secret it checks to a new long random value, then deploy a new version.
2. In the app (admin): Backup & Sync → Google Sheets Backend → Secret Token → enter the same value → **Save & Test**, on each device.
3. Optionally, replace `DEFAULT_SHEET_SECRET` in `js/03-storage-sync.js` with an empty string so the old value isn't shipped any more.

## Old passwords

Because the database was readable, assume the old passwords have been seen. v5.0 makes anyone on a default password set a new one. It's worth asking everyone else to change theirs too (account menu → Change password).
