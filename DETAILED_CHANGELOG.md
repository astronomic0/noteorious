# Detailed changelog

Reasoning and implementation notes behind each entry in `CHANGELOG.md`.

## 1.1.0 — 2026-12-13

- Notes are stored in the page's local storage under `noteorious.notes` through the same `usePersisted` helper the other apps use, so there is no save button: every change writes straight away. `parseNotes` checks every field (length limits, finite times, duplicate ids, a cap of 5000 notes) because the same function will read imported backups later.
- A note's title falls back to its first line of text, then to "Untitled", so a note written without a title is still findable in the list.
- Shortcuts are ignored while typing in a textarea as well as an input (the earlier apps only had inputs). A is a shortcut only on the Notes screen.
- Delete uses a two-click confirmation that resets after 3 seconds instead of a dialog, which keeps the keyboard flow.
- Relative times ("5 min ago") are worked out when the screen draws; they refresh on the next edit or screen change, not on a timer.

## 1.0.0 — 2026-12-13

- Built the same way as Right on Time and Weather or Not: React 19 and Vite for the interface, Electron for the Mac app, a service worker for the web version, and the same self-updater (it downloads the release zip, checks its SHA-256 digest, bundle id and version, then swaps the app after quitting, because the app has no Apple Developer ID).
- The interface has no Node access; it reaches the Mac shell only through the bridge in `apps/desktop/preload.ts`.
- Settings (`theme`, `accent`, `sound`, `pack`) are read field by field so damaged saved data falls back to defaults one value at a time.
- Closing the window only hides it (⌘Q quits), so reminders added later can still fire.
- The `release` workflow runs on a `vX.Y.Z` tag, checks the tag matches `package.json`, runs typecheck and tests, builds a universal Mac app, and publishes the dmg and zip as a release whose notes are that version's CHANGELOG entry.
