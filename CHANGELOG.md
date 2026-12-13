# Changelog

User-facing release notes for Noteorious. Brief summaries of what
changes in each release, written for people who use the app. For the
reasoning and technical detail behind each entry, see
`DETAILED_CHANGELOG.md`.

<!--
Newest release goes at the top, in this shape:

## X.Y.Z — YYYY-MM-DD

### Added

- **Short headline.** One or two plain sentences about what you can now do.

### Changed

### Fixed

Leave out any section that has nothing in it.
-->

## 1.9.0 — 2026-12-13

### Added

- **Menu bar count (Mac app).** The number of open tasks sits in the menu bar. Click it for how many are overdue or due today and your next three tasks. Turn it off in Style.
- **Focus.** Press F to see one task at a time, as large as it will go. Space marks it done, → skips, Esc leaves.
- **Trash.** Deleted notes and tasks (and Clear done) are kept for 30 days. Press X to restore them or delete them for good.

## 1.8.0 — 2026-12-13

### Added

- **Style panel.** Press , or click **Style** for themes, accent colours and sound packs in one place.
- **Your own themes.** Start from any theme, change its colours, name it, delete it. A warning shows if the text would be hard to read.
- **Accent colours.** Eight to choose from, or keep each theme's own.
- **Back up and restore.** Save your notes, tasks, themes and settings to a file and bring them back, on this Mac or another.
- **Export as Markdown.** One `.md` file with all your notes and a checklist of your tasks.

## 1.7.0 — 2026-12-13

### Added

- **Repeating tasks.** Add `~daily`, `~weekdays`, `~weekly`, `~monthly` or `~yearly`. Ticking one moves it to its next date instead of finishing it.
- **Reminders.** Add a time after the date, like `Call mum ^fri@3pm`, and you get a notification and a sound when it is time. The Mac app reminds you even with its window closed.
- **Time and Repeat when editing.** Double-click a task to set both.
- Tasks show their time and a ↻ badge when they repeat.

## 1.6.0 — 2026-12-13

### Added

- **Due dates.** Type `Pay rent ^fri` (or ^today, ^tomorrow, ^+3, ^12/25) when adding a task, or double-click a task to pick a date. Tasks show Today, Tomorrow, a weekday or a date, and overdue ones turn red.
- **Priorities.** `!`, `!!` or `!!!` for low, medium and high, or pick one when editing.
- **Today and Upcoming.** Two new filters: **Today** shows what is due today or overdue, **Upcoming** what is due later.
- **A heads-up under the big number.** It says how many tasks are overdue or due today.

### Changed

- Open tasks are now ordered pinned first, then by due date, then by priority, then by the order added.
- Editing a task now has its own row with a date, a priority, Save and Cancel.

## 1.5.0 — 2026-12-13

### Added

- **Markdown preview.** Click **Preview** (or press ⌘E) to read a note with headings, bold, italic, code, quotes, lists and links. Click **Edit** to go back to writing.
- **Checklists inside notes.** Write `- [ ] item`. In the preview, click a box to tick it off; the note's text is updated too.
- **Lists that continue.** Press Enter at the end of a list line to start the next item, or on an empty item to finish the list.
- Links open in your browser.

### Changed

- The list shows the words of a note's first line without Markdown marks like # and - [ ].
- The Notes and To-dos tabs are centred in the window.

## 1.4.0 — 2026-12-13

### Added

- **Folders and tags for notes.** Under a note's title, type a folder and tags like #idea #work.
- **Folders and tags for tasks.** Type `Buy milk #home @errands` and the task is added as "Buy milk", tagged home, in the errands folder.
- **Filter chips.** A row under the tabs lists every folder and tag with how many items use it. Click one to show only those; click again to clear.
- Search also finds folders and tags.

## 1.3.0 — 2026-12-13

### Added

- **Search.** Press / and type. It looks through note titles and text and through your tasks; every word you type has to match. Esc clears it.
- **Pins.** Press P to pin the open note, or hover a task and click ★. Pinned items stay at the top.
- **Sorting.** Press O to order notes Newest, Oldest or A–Z. It remembers your choice.

## 1.2.0 — 2026-12-13

### Added

- **To-dos.** Press A on the To-dos screen, type a task and press Enter. Click the box to tick it off (it clicks), double-click the text to edit, × to delete.
- **A giant count.** The number on top is how many tasks are still to do.
- **Filters and Clear done.** Show All, Open or Done, and clear everything you have finished in one click.

## 1.1.0 — 2026-12-13

### Added

- **Notes.** Press A (or click **New note**) to write. Give it a title or just start typing. Everything saves as you type, and your notes are listed newest first.
- **Word count and age.** Each note shows when it was last edited and how many words it has.
- **Delete.** Click Delete, then click again to confirm.

## 1.0.0 — 2026-12-13

### Added

- **The first Noteorious.** A minimal, tactile notes and to-do app for Mac and the web, with two empty screens, Notes and To-dos, ready for what comes next.
- **Themes and sounds.** Press T to change theme and M to turn the clicks on or off.
- **Update button.** The Mac app checks GitHub for new versions and installs them when you click.
