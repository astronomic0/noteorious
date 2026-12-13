# Detailed changelog

Reasoning and implementation notes behind each entry in `CHANGELOG.md`.

## 1.3.0 — 2026-12-13

- Search is one pure function (`matches` in `src/lib/search.ts`): lower-case the text, split the query on spaces, and require every word to appear as a substring. There is no index; with the caps on notes (5000) and tasks (10000) a scan on every keystroke is instant. The search box is shared, so it filters whichever screen is showing.
- `pinned` is a new boolean on notes and tasks. Older saved data has no such field, so `parseNote` and `parseTask` read it as false. Nothing needs migrating.
- Notes sort pinned first and then by the chosen order. The order lives in settings (`order`) and is validated like the other settings. A–Z ignores case and accents (`localeCompare` with base sensitivity) and sorts by the displayed title, so untitled notes sort by their first line.
- Pinned open tasks sort above unpinned open tasks; finished tasks always sink below, pinned or not.

## 1.2.0 — 2026-12-13

- Tasks live under `noteorious.tasks`. Each has an id, text, a done flag, the time it was added and the time it was ticked (`doneAt`, 0 while open). Ticking and unticking never reorders open tasks: open tasks stay in the order added, and finished ones sit below, most recently finished first.
- `parseTasks` drops empty text and duplicate ids, trims text to 500 characters and gives a ticked task without a time its creation time, so a hand-edited or imported file cannot break the list.
- The checkbox is a real button with `role="checkbox"` and `aria-checked`, so VoiceOver reads it properly; Space and Enter work on it. A is now "add" on both screens: a new note on Notes, focus the task box on To-dos.
- Editing a task commits on blur or Enter and cancels on Escape; an empty edit keeps the old text rather than deleting the task.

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
