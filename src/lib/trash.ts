import { parseNote, type Note } from '../notes/model';
import { parseTask, type Task } from '../tasks/model';

export type Trashed = { kind: 'note'; deleted: number; note: Note } | { kind: 'task'; deleted: number; task: Task };

export const KEEP_DAYS = 30;
export const MAX_TRASH = 500;
const DAY = 24 * 60 * 60 * 1000;

export function parseTrash(raw: unknown): Trashed[] {
  if (!Array.isArray(raw)) return [];
  const out: Trashed[] = [];
  for (const r of raw) {
    const deleted = typeof r?.deleted === 'number' && Number.isFinite(r.deleted) ? r.deleted : 0;
    if (!deleted) continue;
    if (r.kind === 'note') {
      const note = parseNote(r.note);
      if (note) out.push({ kind: 'note', deleted, note });
    } else if (r.kind === 'task') {
      const task = parseTask(r.task);
      if (task) out.push({ kind: 'task', deleted, task });
    }
  }
  return out.slice(-MAX_TRASH);
}

/** Drops anything deleted more than 30 days ago. */
export const purge = (trash: Trashed[], now = Date.now()): Trashed[] => trash.filter((t) => now - t.deleted < KEEP_DAYS * DAY);

/** Adds items, newest last, dropping the oldest if the bin is full. */
export const toss = (trash: Trashed[], items: Trashed[]): Trashed[] => [...trash, ...items].slice(-MAX_TRASH);

export const idOf = (t: Trashed): string => (t.kind === 'note' ? t.note.id : t.task.id);
export const labelOf = (t: Trashed): string => (t.kind === 'note' ? t.note.title.trim() || t.note.body.trim().split('\n')[0]?.slice(0, 60) || 'Untitled' : t.task.text);
