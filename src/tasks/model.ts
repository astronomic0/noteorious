import { isIso, isoDate, parseDue } from '../lib/dates';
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
  created: number;
  /** When it was ticked off; 0 while open. */
  doneAt: number;
}

export const MAX_TASKS = 10000;
const MAX_TEXT = 500;

export function newTask(text: string, now = Date.now()): Task {
  return { id: newId(), text: text.trim().slice(0, MAX_TEXT), done: false, pinned: false, folder: '', tags: [], due: '', priority: 0, created: now, doneAt: 0 };
}

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function parseTask(raw: unknown): Task | null {
  const t = raw as Partial<Record<keyof Task, unknown>> | null;
  if (!t || typeof t.id !== 'string' || !t.id || typeof t.text !== 'string' || !t.text.trim()) return null;
  const done = t.done === true;
  const created = isTime(t.created) ? t.created : Date.now();
  return { id: t.id.slice(0, 64), text: t.text.trim().slice(0, MAX_TEXT), done, pinned: t.pinned === true, folder: normalizeFolder(t.folder), tags: parseTags(t.tags), due: isIso(t.due) ? t.due : '', priority: t.priority === 1 || t.priority === 2 || t.priority === 3 ? t.priority : 0, created, doneAt: done ? (isTime(t.doneAt) ? t.doneAt : created) : 0 };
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

/** Pulls #tags, @folder, ^due and ! priority out of what was typed: "Pay rent ^fri !! #home". */
export function extractTask(text: string, now: Date = new Date()) {
  let due = '';
  let priority: 0 | 1 | 2 | 3 = 0;
  const rest = text.replace(/(^|\s)(?:\^(\S+)|(!{1,3}))(?=\s|$)/g, (whole, space: string, when: string | undefined, bangs: string | undefined) => {
    if (bangs) {
      priority = bangs.length as 1 | 2 | 3;
      return space;
    }
    const iso = parseDue(when!, now);
    if (!iso) return whole;
    due = iso;
    return space;
  });
  return { ...extractTokens(rest), due, priority };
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
