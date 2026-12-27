# Testing manual backups locally

Run `npm run dev`, open the displayed local URL, and go to **Settings → Backup
& restore**. Download your own backup first: restoring an example replaces the
current game and Continent Training progress. Close other game tabs before
restoring. Import your downloaded file to return to your original progress.

- `new-player.json`: an empty collection.
- `established-player.json`: France collected, Switzerland at Visitor, a found
  capital and an earned achievement.
- `in-progress.json`: a France encounter in progress and an existing Europe
  training session.
- `completed-player.json`: all playable cards collected, every currently
  supported capital found, all badges earned, every Daily Tour route completed
  perfectly, and a completed Europe training session. New daily tours remain
  available. This is fictional test data, not a record of a real player.
- `invalid.json` and `unsupported-version.json`: rejection examples; neither
  should change saved progress.

The examples are fictional. Pack timers and dated activities can change or
expire naturally after import. A downloaded file is separate from browser site
data; store it somewhere safe. The Android wrapper's file handling still needs
real-device verification.
