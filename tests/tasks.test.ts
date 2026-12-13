import { describe, expect, it } from 'vitest';
import { counts, filterTasks, newTask, parseTasks, sortTasks, toggle } from '../src/tasks/model';

describe('parseTasks', () => {
  it('copes with anything and drops empty or duplicate tasks', () => {
    expect(parseTasks(null)).toEqual([]);
    expect(parseTasks([7, { id: 'a', text: '  ' }, { id: 'b', text: 'x', done: true, created: 3 }, { id: 'b', text: 'dup' }])).toEqual([
      { id: 'b', text: 'x', done: true, pinned: false, folder: '', tags: [], due: '', priority: 0, repeat: 'none', time: '', reminded: '', created: 3, doneAt: 3 },
    ]);
  });
});

describe('tasks', () => {
  const a = { ...newTask('a', 1), id: 'a' };
  const b = { ...newTask('b', 2), id: 'b' };
  const c = toggle({ ...newTask('c', 3), id: 'c' }, 50);
  it('toggles and records when', () => {
    expect(c).toMatchObject({ done: true, doneAt: 50 });
    expect(toggle(c)).toMatchObject({ done: false, doneAt: 0 });
  });
  it('sorts open first in the order added, then done', () => {
    expect(sortTasks([c, b, a]).map((t) => t.id)).toEqual(['a', 'b', 'c']);
  });
  it('filters and counts', () => {
    expect(filterTasks([a, b, c], 'Done').map((t) => t.id)).toEqual(['c']);
    expect(filterTasks([a, b, c], 'Open')).toHaveLength(2);
    expect(counts([a, b, c])).toEqual({ open: 2, done: 1 });
  });
});

describe('pinned tasks', () => {
  it('sit above other open tasks but below nothing else', () => {
    const a = { ...newTask('a', 1), id: 'a' };
    const b = { ...newTask('b', 2), id: 'b', pinned: true };
    expect(sortTasks([a, b]).map((t) => t.id)).toEqual(['b', 'a']);
  });
});

import { addDays, describeDue, isIso, parseDue } from '../src/lib/dates';
import { dueCount, extractTask } from '../src/tasks/model';

describe('dates', () => {
  const now = new Date(2026, 11, 13, 12); // Sunday 13 Dec 2026
  it('validates calendar dates', () => {
    expect(isIso('2026-02-29')).toBe(false);
    expect(isIso('2028-02-29')).toBe(true);
    expect(isIso('tomorrow')).toBe(false);
  });
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('reads typed due dates', () => {
    expect(parseDue('today', now)).toBe('2026-12-13');
    expect(parseDue('tomorrow', now)).toBe('2026-12-14');
    expect(parseDue('fri', now)).toBe('2026-12-18');
    expect(parseDue('sun', now)).toBe('2026-12-20');
    expect(parseDue('Friday', now)).toBe('2026-12-18');
    expect(parseDue('+3', now)).toBe('2026-12-16');
    expect(parseDue('12/25', now)).toBe('2026-12-25');
    expect(parseDue('1/5', now)).toBe('2027-01-05');
    expect(parseDue('2027-02-30', now)).toBe('');
    expect(parseDue('someday', now)).toBe('');
  });
  it('describes how urgent a date is', () => {
    expect(describeDue('2026-12-12', now).state).toBe('overdue');
    expect(describeDue('2026-12-13', now)).toEqual({ label: 'Today', state: 'today' });
    expect(describeDue('2026-12-14', now)).toEqual({ label: 'Tomorrow', state: 'soon' });
    expect(describeDue('2027-03-01', now).state).toBe('later');
  });
});

describe('typed tasks', () => {
  const now = new Date(2026, 11, 13, 12);
  it('pulls out due date, priority, tags and folder', () => {
    expect(extractTask('Pay rent ^fri !! #home @bills', now)).toEqual({ text: 'Pay rent', tags: ['home'], folder: 'bills', due: '2026-12-18', time: '', repeat: 'none', priority: 2 });
  });
  it('leaves unknown ^words and inline ! alone', () => {
    expect(extractTask('Wow! ^someday', now)).toMatchObject({ text: 'Wow! ^someday', due: '', priority: 0 });
  });
  it('sorts by pin, due date, priority', () => {
    const t = (id: string, due: string, priority: 0 | 1 | 2 | 3, created: number) => ({ ...newTask(id, created), id, due, priority });
    expect(sortTasks([t('none', '', 3, 1), t('late', '2026-12-20', 0, 2), t('soon', '2026-12-14', 1, 3), t('soon-hi', '2026-12-14', 3, 4)]).map((x) => x.id)).toEqual(['soon-hi', 'soon', 'late', 'none']);
  });
  it('filters Today and Upcoming and counts what is late', () => {
    const t = (id: string, due: string) => ({ ...newTask(id), id, due });
    const all = [t('old', '2026-12-01'), t('now', '2026-12-13'), t('next', '2026-12-20'), t('free', '')];
    expect(filterTasks(all, 'Today', '2026-12-13').map((x) => x.id)).toEqual(['old', 'now']);
    expect(filterTasks(all, 'Upcoming', '2026-12-13').map((x) => x.id)).toEqual(['next']);
    expect(dueCount(all, '2026-12-13')).toEqual({ overdue: 1, today: 1 });
  });
});

import { addMonths, nextDue, parseTime } from '../src/lib/dates';
import { complete, dueReminders, markReminded } from '../src/tasks/model';

describe('repeating', () => {
  it('moves to the next date after today', () => {
    expect(nextDue('2026-12-13', 'daily', '2026-12-13')).toBe('2026-12-14');
    expect(nextDue('2026-12-01', 'daily', '2026-12-13')).toBe('2026-12-14');
    expect(nextDue('2026-12-01', 'weekly', '2026-12-13')).toBe('2026-12-15');
    expect(nextDue('2026-12-18', 'weekly', '2026-12-13')).toBe('2026-12-25');
    expect(nextDue('2026-12-11', 'weekdays', '2026-12-11')).toBe('2026-12-14'); // Friday -> Monday
    expect(nextDue('2026-01-31', 'monthly', '2026-01-31')).toBe('2026-02-28');
    expect(nextDue('2028-02-29', 'yearly', '2028-02-29')).toBe('2029-02-28');
    expect(nextDue('', 'daily', '2026-12-13')).toBe('2026-12-14');
  });
  it('clamps month ends', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-12-15', 2)).toBe('2027-02-15');
  });
  it('comes back instead of finishing', () => {
    const t = { ...newTask('water plants', 1), due: '2026-12-13', repeat: 'weekly' as const, reminded: 'x' };
    const out = complete(t, new Date(2026, 11, 13, 9));
    expect(out.again).toBe(true);
    expect(out.task).toMatchObject({ done: false, due: '2026-12-20', reminded: '' });
    expect(complete(newTask('one-off', 1), new Date()).task.done).toBe(true);
  });
});

describe('times and reminders', () => {
  it('reads times', () => {
    expect(parseTime('3pm')).toBe('15:00');
    expect(parseTime('3:30pm')).toBe('15:30');
    expect(parseTime('12am')).toBe('00:00');
    expect(parseTime('12pm')).toBe('12:00');
    expect(parseTime('15:00')).toBe('15:00');
    expect(parseTime('9')).toBe('');
    expect(parseTime('13pm')).toBe('');
    expect(parseTime('25:00')).toBe('');
  });
  it('reads them from typed tasks, and a repeat gets a date', () => {
    const now = new Date(2026, 11, 13, 12);
    expect(extractTask('Call mum ^fri@3pm', now)).toMatchObject({ text: 'Call mum', due: '2026-12-18', time: '15:00' });
    expect(extractTask('Stretch ~daily', now)).toMatchObject({ text: 'Stretch', repeat: 'daily', due: '2026-12-13' });
    expect(extractTask('Bad ^fri@99', now)).toMatchObject({ text: 'Bad ^fri@99', due: '' });
  });
  it('fires once, only inside the window', () => {
    const t = { ...newTask('x', 1), due: '2026-12-13', time: '15:00' };
    expect(dueReminders([t], new Date(2026, 11, 13, 14, 59))).toHaveLength(0);
    expect(dueReminders([t], new Date(2026, 11, 13, 15, 0))).toHaveLength(1);
    expect(dueReminders([markReminded(t)], new Date(2026, 11, 13, 15, 5))).toHaveLength(0);
    expect(dueReminders([t], new Date(2026, 11, 14, 9, 0))).toHaveLength(0); // too old
    expect(dueReminders([{ ...t, done: true }], new Date(2026, 11, 13, 15, 5))).toHaveLength(0);
  });
});
