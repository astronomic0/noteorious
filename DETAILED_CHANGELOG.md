# Detailed changelog

Reasoning and implementation notes behind each entry in `CHANGELOG.md`.

## 1.9.0 — 2026-12-13

- The menu bar item is an Electron `Tray` with a template page icon (drawn by `scripts/make-icons.mjs`, copied next to the main script at build, as in Right on Time and Weather or Not). The page works out the text (`menuBarState`: the open count, an overdue/due-today line, and the next three tasks) and sends it over one IPC channel; the main process checks the payload (a string up to 12 characters and up to five short strings) before using it and only rebuilds the menu when the content changes. It updates whenever a task changes, including with the window closed, but not after ⌘Q. Showing it is a setting (`menuBar`, on by default) and the toggle appears only in the Mac app. Turned off, it shows the icon alone, as in the earlier apps.
- Focus (`FocusView`) takes the open tasks in their normal order (pinned, due date, priority) and shows the first. Skip only moves a pointer through that list and is not saved, so tomorrow's first task is still the most pressing one, not the one you skipped. Ticking uses the same `complete` as the list, so a repeating task rolls forward.
- Trash stores whole notes and tasks with the time they were deleted, kept for 30 days (checked when the app opens) and capped at 500, dropping the oldest first. Restoring puts the item back unless one with the same id exists. It is not included in backups. A note or task deleted by importing a backup is not trashed, because an import only adds or replaces.
- Shortcuts are now ignored while the focus view or a panel is open (the earlier apps also listed alarm and screensaver classes that do not exist here).
- Roadmap complete: v1.0.0 to v1.9.0.

## 1.8.0 — 2026-12-13

- Backup is a JSON file `{ app: "noteorious", format: 1, data: { settings, themes, notes, tasks } }`. Every section is run back through the same parser that reads saved data (`parseSettings`, `parseThemes`, `parseNotes`, `parseTasks`), so a hand-edited or damaged file cannot put bad values into the app. The whole file is checked before anything is written, and a file from another Noteorious-style app (wrong `app`) is refused with a plain message.
- Restoring merges rather than replaces notes and tasks (`mergeById`): items with the same id take the file's version, others stay, and new ones are added at the end. Losing a day's notes to an old backup would be worse than a duplicate. Settings and themes do replace, since there is only one set. The page reloads after a restore so every part of the app reads the new data.
- Only the four sections above are saved; the shared filter, search text and selected note are session state.
- The Markdown export (`src/notes/export.ts`) writes each note as a `#` heading with a folder and tags line, then its text, separated by `---`, then a task checklist with due date, repeat, folder and tags in brackets. Notes with no title use their first line as the heading and drop it from the body so it is not repeated.
- Looks (saved bundles of theme, sound and units) from Weather or Not are not here: Noteorious has too few settings to be worth bundling.
- The Style panel is the Weather or Not one with the weather, screensaver and menu bar parts removed.

## 1.7.0 — 2026-12-13

- Repeating is decided by `complete` in `src/tasks/model.ts`. A repeating task is never marked done: its due date moves to the first occurrence after today (and after its old date), so a daily task you ignore for a week comes back tomorrow rather than as seven overdue copies. Weekly and daily steps are date arithmetic; monthly and yearly step from the original date and clamp to the end of the month, so 31 January becomes 28 February and then 31 March, not the 28th forever.
- Why a tick does not log history: a finished-tasks list for repeating tasks would need a second record per completion. It is simpler, and matches how most people use these, to let the task roll forward. A history could be added later.
- Reminders are a time of day (`HH:MM`) on the due date, valid only when there is a due date. `reminded` stores the due moment last notified, so a reminder fires once, and changing the date or time (or ticking a repeating task) re-arms it, while editing only the text does not.
- The page checks every 20 seconds. The Mac window is created with `backgroundThrottling: false` and closing only hides it, so timers keep running; this is how the earlier apps fire alarms and alerts. Only reminders from the last 12 hours fire, so launching after a long absence does not produce a burst of old notifications; those tasks just show as overdue.
- Notifications go through the main process in the Mac app (the page may not ask for the permission itself) and through `Notification` on the web, which asks once when a time is first set.
- Typed syntax: `^fri@3pm` (date and time together, so `@` is not mistaken for a folder), `~weekly`. An unknown `~word` is left in the text. `^bad@99` is left whole too.

## 1.6.0 — 2026-12-13

- Due dates are stored as local "YYYY-MM-DD" text (`src/lib/dates.ts`), not timestamps, so "due Friday" is Friday wherever the Mac is and whatever the time zone. Comparisons are plain string comparisons, which sort correctly in this format. `isIso` rejects impossible dates such as 29 February in a non-leap year.
- `parseDue` is a pure function of the typed word and a given "now", so every case (weekday names, `+3`, `12/25` rolling to next year, invalid input) is tested with a fixed date. A weekday always means the next one: on a Sunday, `sun` is a week away, because a task you type today for today would say `today`.
- Unknown `^words` are left in the text rather than dropped, so nothing typed is silently lost. A `!` inside a word ("Wow!") is not a priority; only a standalone `!`, `!!` or `!!!`.
- Priority is 0 to 3 and read strictly (anything else becomes 0). Both new fields default for tasks saved by 1.5.0.
- Sorting: finished tasks sink; among open ones, pinned first, then due date (none last), then priority, then creation order. Due date outranks priority on purpose: a dated task is a commitment, priority only breaks ties.
- Today includes overdue tasks, as in most task apps, so nothing falls through the gap between Today and Upcoming. "Today" and "Overdue" counts use the date when the screen draws; a screen left open past midnight updates on the next change.
- Not done: reminders and repeating tasks (1.7.0), times of day.

## 1.5.0 — 2026-12-13

- The Markdown reader (`src/notes/markdown.ts`) is about 100 lines and has no dependencies. It produces data (blocks and inline spans), which `MarkdownView.tsx` turns into React elements. Nothing is ever put into the page as raw HTML, so a note cannot run script. A bigger library would cover more of the spec, but it would also be the largest thing in the app and a new surface to audit.
- Links are only made clickable for `http://` and `https://`; `[x](javascript:...)` stays as plain text (there is a test). In the Mac app, the window's open handler sends web links to the default browser with `shell.openExternal` and denies everything else; before this the handler denied all.
- Each checklist item remembers its line number in the source, so ticking in the preview is a one-line text change (`toggleItem`) rather than a re-render of the whole text. Edge case: a list inside a fenced code block is not parsed as a list, so it cannot be ticked, which is intended.
- Underscore emphasis only counts at a word edge, so `snake_case_names` are untouched. Italic with `*` needs a non-space just inside each star, so `2 * 3` is left alone.
- `continueList` only acts when the caret is at the end of a list line with nothing selected. Everything else is left to the browser. The caret is set after the next frame because React re-renders the textarea with the new text.
- Not done: tables, images, nested lists beyond plain indentation, and footnotes.

## 1.4.0 — 2026-12-13

- Notes and tasks gain `folder` (one name, "" for none) and `tags` (up to 20). Both are read leniently, so data from 1.3.0 loads unchanged. Folders are flat on purpose: one level covers most uses, and a tag covers the rest.
- Tags are normalised (`#Home Office` becomes `home-office`): lower case, spaces to dashes, letters (any language), digits, `_` and `-` only, 30 characters. This keeps filters from splitting into near-duplicates.
- Task tokens are only recognised when a `#` or `@` word stands alone (start of text or after a space, and ends at a space or the end), so `a@b.com` and `C#` stay as typed. Editing a task adds any new tags and replaces the folder if one is given; it never removes tags, since removal by editing text would be easy to do by accident.
- The filter row is one component (`ScopeBar`) used by both screens. The filter (`Scope`) is shared in memory only and resets on launch. New notes and tasks inherit the active folder or tag so they do not vanish from the view they were made in.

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
