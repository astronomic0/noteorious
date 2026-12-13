import { isIso, isoDate, isTime as isClock, momentOf, nextDue, parseDue, parseTime, REPEATS, type Repeat } from '../lib/dates';
import { extractTokens, normalizeFolder, parseTags } from '../lib/organize';
import { matches } from '../lib/search';
import { newId } from '../notes/model';

export interface Task {
  id: string;
  text: string;
  done: boolean;
  pinned: boolean;
  folder: string;
  tags: string[];
  /** "YYYY-MM-DD", or "" for no due date. */
  due: string;
  /** 0 none, 1 low, 2 medium, 3 high. */
  priority: 0 | 1 | 2 | 3;
  /** How it comes back when ticked off. */
  repeat: Repeat;
  /** "HH:MM" to be reminded at on the due date, or "". */
  time: string;
  /** The due moment a reminder was last shown for, so it only fires once. */
  reminded: string;
  created: number;
  /** When it was ticked off; 0 while open. */
  doneAt: number;
}

export const MAX_TASKS = 10000;
const MAX_TEXT = 500;

export function newTask(text: string, now = Date.now()): Task {
  return { id: newId(), text: text.trim().slice(0, MAX_TEXT), done: false, pinned: false, folder: '', tags: [], due: '', priority: 0, repeat: 'none', time: '', reminded: '', created: now, doneAt: 0 };
}

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function parseTask(raw: unknown): Task | null {
  const t = raw as Partial<Record<keyof Task, unknown>> | null;
  if (!t || typeof t.id !== 'string' || !t.id || typeof t.text !== 'string' || !t.text.trim()) return null;
  const done = t.done === true;
  const created = isTime(t.created) ? t.created : Date.now();
  return { id: t.id.slice(0, 64), text: t.text.trim().slice(0, MAX_TEXT), done, pinned: t.pinned === true, folder: normalizeFolder(t.folder), tags: parseTags(t.tags), due: isIso(t.due) ? t.due : '', priority: t.priority === 1 || t.priority === 2 || t.priority === 3 ? t.priority : 0, repeat: REPEATS.find((r) => r === t.repeat) ?? 'none', time: isIso(t.due) && isClock(t.time) ? t.time : '', reminded: typeof t.reminded === 'string' ? t.reminded.slice(0, 20) : '', created, doneAt: done ? (isTime(t.doneAt) ? t.doneAt : created) : 0 };
}

/** Saved tasks can come from an imported file, so every field is checked and duplicates dropped. */
export function parseTasks(raw: unknown): Task[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const tasks: Task[] = [];
  for (const item of raw) {
    const task = parseTask(item);
    if (!task || seen.has(task.id)) continue;
    seen.add(task.id);
    tasks.push(task);
    if (tasks.length >= MAX_TASKS) break;
  }
  return tasks;
}

export interface TaskChange {
  text: string;
  due: string;
  time: string;
  priority: 0 | 1 | 2 | 3;
  repeat: Repeat;
}

export const FILTERS = ['All', 'Open', 'Today', 'Upcoming', 'Done'] as const;
export type Filter = (typeof FILTERS)[number];

/**
 * Open tasks first: pinned, then earliest due date (none last), then higher priority, then the order added.
 * Finished tasks sit below, latest first.
 */
export function sortTasks(tasks: Task[]): Task[] {
  const due = (t: Task) => t.due || '9999-99-99';
  return [...tasks].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      (a.done
        ? b.doneAt - a.doneAt
        : Number(b.pinned) - Number(a.pinned) || due(a).localeCompare(due(b)) || b.priority - a.priority || a.created - b.created),
  );
}

/** Today includes anything overdue. Upcoming is open tasks due after today. */
export function filterTasks(tasks: Task[], filter: Filter, today: string = isoDate(new Date())): Task[] {
  return tasks.filter((t) => {
    switch (filter) {
      case 'All': return true;
      case 'Open': return !t.done;
      case 'Done': return t.done;
      case 'Today': return !t.done && t.due !== '' && t.due <= today;
      case 'Upcoming': return !t.done && t.due > today;
    }
  });
}

const REPEAT_WORDS: Record<string, Repeat> = { daily: 'daily', d: 'daily', weekdays: 'weekdays', weekly: 'weekly', w: 'weekly', monthly: 'monthly', m: 'monthly', yearly: 'yearly', y: 'yearly' };

/** Pulls #tags, @folder, ^due and ! priority out of what was typed: "Pay rent ^fri !! #home". */
export function extractTask(text: string, now: Date = new Date()) {
  let due = '';
  let time = '';
  let repeat: Repeat = 'none';
  let priority: 0 | 1 | 2 | 3 = 0;
  const rest = text.replace(/(^|\s)(?:\^(\S+)|~(\w+)|(!{1,3}))(?=\s|$)/g, (whole, space: string, when: string | undefined, again: string | undefined, bangs: string | undefined) => {
    if (bangs) {
      priority = bangs.length as 1 | 2 | 3;
      return space;
    }
    if (again) {
      const found = REPEAT_WORDS[again.toLowerCase()];
      if (!found) return whole;
      repeat = found;
      return space;
    }
    // "^fri@3pm" is Friday at 3 pm; "^@3pm" is today at 3 pm.
    const [day = '', at = ''] = when!.split('@');
    const iso = day ? parseDue(day, now) : isoDate(now);
    const clock = at ? parseTime(at) : '';
    if (!iso || (at && !clock)) return whole;
    due = iso;
    time = clock;
    return space;
  });
  // A repeating task needs a date to repeat from.
  if (repeat !== 'none' && !due) due = isoDate(now);
  return { ...extractTokens(rest), due, time, repeat, priority };
}

/** How many open tasks are due today or earlier. */
export const dueCount = (tasks: Task[], today: string = isoDate(new Date())): { overdue: number; today: number } => ({
  overdue: tasks.filter((t) => !t.done && t.due && t.due < today).length,
  today: tasks.filter((t) => !t.done && t.due === today).length,
});

export const searchTasks = (tasks: Task[], query: string): Task[] => tasks.filter((t) => matches(`${t.text} ${t.folder} ${t.tags.map((x) => `#${x}`).join(' ')}`, query));

export const counts = (tasks: Task[]) => {
  const done = tasks.filter((t) => t.done).length;
  return { open: tasks.length - done, done };
};

export const toggle = (task: Task, now = Date.now()): Task => (task.done ? { ...task, done: false, doneAt: 0 } : { ...task, done: true, doneAt: now });

/**
 * Ticking a repeating task moves it to its next date instead of finishing it.
 * Returns the task and whether it came back for another round.
 */
export function complete(task: Task, now: Date = new Date()): { task: Task; again: boolean } {
  if (task.done || task.repeat === 'none') return { task: toggle(task, now.getTime()), again: false };
  return { task: { ...task, due: nextDue(task.due, task.repeat, isoDate(now)), reminded: '' }, again: true };
}

const stamp = (t: Task) => `${t.due}T${t.time}`;
/** Reminders are only for the last 12 hours, so opening the app after a week away does not fire a pile of old ones. */
const WINDOW = 12 * 60 * 60 * 1000;

/** Open tasks whose reminder time has come and not yet been shown. */
export function dueReminders(tasks: Task[], now: Date = new Date()): Task[] {
  return tasks.filter((t) => {
    if (t.done || !t.due || !t.time || t.reminded === stamp(t)) return false;
    const age = now.getTime() - momentOf(t.due, t.time).getTime();
    return age >= 0 && age <= WINDOW;
  });
}

export const markReminded = (task: Task): Task => ({ ...task, reminded: stamp(task) });
