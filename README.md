# Noteorious

A minimal, tactile notes and to-do app for Mac and the web.

**Web:** <https://astronomic0.github.io/noteorious/>
**Mac:** [latest release](https://github.com/astronomic0/noteorious/releases/latest)

So far: notes with Markdown and checklists; to-dos with due dates, priorities, repeating tasks and reminders; search, pins, sorting, folders and tags; a focus view; a trash with restore; a menu bar task count; a Style panel with custom themes and accents; backup and Markdown export; click sounds and an update button. See [`PLAN.md`](./PLAN.md) for what is coming and
[`CHANGELOG.md`](./CHANGELOG.md) for what has changed.

## Install on Mac

1. Download `Noteorious-x.x.x-universal-mac.dmg` from the latest release.
2. Open it and drag **Noteorious** into **Applications**.
3. First launch only: macOS blocks apps without a paid Apple signature.
   Try to open it once, then go to **System Settings → Privacy & Security**
   and click **Open Anyway**.

## Run from source

```sh
npm install
npm run dev       # web version
npm run desktop   # Mac app
npm test
```

## Rights

No license is granted. All rights reserved.
