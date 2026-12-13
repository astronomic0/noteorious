import { describe, expect, it } from 'vitest';
import { labelOf, MAX_TRASH, parseTrash, purge, toss, type Trashed } from '../src/lib/trash';
import { newNote } from '../src/notes/model';
import { menuBarState } from '../src/tasks/tray';
import { newTask } from '../src/tasks/model';

const DAY = 86_400_000;

describe('trash', () => {
  const note: Trashed = { kind: 'note', deleted: 1_000_000, note: { ...newNote(1), id: 'n', title: 'Hi' } };
  const task: Trashed = { kind: 'task', deleted: 2_000_000, task: { ...newTask('Milk', 1), id: 't' } };
  it('reads saved trash and ignores junk', () => {
    expect(parseTrash(null)).toEqual([]);
    expect(parseTrash([note, task, { kind: 'note', deleted: 5 }, { kind: 'wat', deleted: 5 }, 7])).toHaveLength(2);
  });
  it('purges after thirty days', () => {
    expect(purge([note, task], 1_000_000 + 31 * DAY)).toEqual([]);
    expect(purge([note, task], 1_000_000 + 29 * DAY)).toHaveLength(2);
  });
  it('keeps the newest when full', () => {
    const many = Array.from({ length: MAX_TRASH }, () => note);
    expect(toss(many, [task]).at(-1)).toBe(task);
    expect(toss(many, [task])).toHaveLength(MAX_TRASH);
  });
  it('labels items', () => {
    expect(labelOf(note)).toBe('Hi');
    expect(labelOf(task)).toBe('Milk');
  });
});

describe('menuBarState', () => {
  const t = (text: string, due = '', done = false) => ({ ...newTask(text, 1), due, done, doneAt: done ? 2 : 0 });
  it('counts open tasks and lists the next few', () => {
    const out = menuBarState([t('a', '2026-12-01'), t('b', '2026-12-13'), t('c'), t('d'), t('gone', '', true)], true, '2026-12-13');
    expect(out.title).toBe('4');
    expect(out.lines).toEqual(['4 tasks to do', '1 overdue, 1 due today', '• a', '• b', '• c']);
  });
  it('is empty when off and quiet when nothing is left', () => {
    expect(menuBarState([t('a')], false)).toEqual({ title: '', lines: [] });
    expect(menuBarState([], true)).toEqual({ title: '', lines: ['Nothing to do'] });
  });
});
