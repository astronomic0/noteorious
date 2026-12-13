import { normalizeFolder, parseTags } from '../lib/organize';
import { matches } from '../lib/search';
import { newId } from '../notes/model';

export interface Task {
  id: string;
  text: string;
  done: boolean;
  pinned: boolean;
  folder: string;
  tags: string[];
  created: number;
  /** When it was ticked off; 0 while open. */
  doneAt: number;
}

export const MAX_TASKS = 10000;
const MAX_TEXT = 500;

export function newTask(text: string, now = Date.now()): Task {
  return { id: newId(), text: text.trim().slice(0, MAX_TEXT), done: false, pinned: false, folder: '', tags: [], created: now, doneAt: 0 };
}

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function parseTask(raw: unknown): Task | null {
  const t = raw as Partial<Record<keyof Task, unknown>> | null;
  if (!t || typeof t.id !== 'string' || !t.id || typeof t.text !== 'string' || !t.text.trim()) return null;
  const done = t.done === true;
  const created = isTime(t.created) ? t.created : Date.now();
  return { id: t.id.slice(0, 64), text: t.text.trim().slice(0, MAX_TEXT), done, pinned: t.pinned === true, folder: normalizeFolder(t.folder), tags: parseTags(t.tags), created, doneAt: done ? (isTime(t.doneAt) ? t.doneAt : created) : 0 };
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

export const FILTERS = ['All', 'Open', 'Done'] as const;
export type Filter = (typeof FILTERS)[number];

/** Open tasks first (pinned on top), in the order they were added; finished ones after, latest first. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || Number(b.pinned) - Number(a.pinned) || (a.done ? b.doneAt - a.doneAt : a.created - b.created));
}

export const filterTasks = (tasks: Task[], filter: Filter): Task[] =>
  tasks.filter((t) => (filter === 'All' ? true : filter === 'Open' ? !t.done : t.done));

export const searchTasks = (tasks: Task[], query: string): Task[] => tasks.filter((t) => matches(`${t.text} ${t.folder} ${t.tags.map((x) => `#${x}`).join(' ')}`, query));

export const counts = (tasks: Task[]) => {
  const done = tasks.filter((t) => t.done).length;
  return { open: tasks.length - done, done };
};

export const toggle = (task: Task, now = Date.now()): Task => (task.done ? { ...task, done: false, doneAt: 0 } : { ...task, done: true, doneAt: now });
