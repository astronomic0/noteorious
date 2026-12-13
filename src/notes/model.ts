import { normalizeFolder, parseTags } from '../lib/organize';
import { matches } from '../lib/search';

export interface Note {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  /** A folder name, or "" for none. */
  folder: string;
  tags: string[];
  /** Milliseconds since 1970. */
  created: number;
  updated: number;
}

export const MAX_NOTES = 5000;
const MAX_TITLE = 200;
const MAX_BODY = 200_000;

export const newId = () => crypto.randomUUID();

export function newNote(now = Date.now()): Note {
  return { id: newId(), title: '', body: '', pinned: false, folder: '', tags: [], created: now, updated: now };
}

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function parseNote(raw: unknown): Note | null {
  const n = raw as Partial<Record<keyof Note, unknown>> | null;
  if (!n || typeof n.id !== 'string' || !n.id || typeof n.title !== 'string' || typeof n.body !== 'string') return null;
  const created = isTime(n.created) ? n.created : Date.now();
  return {
    id: n.id.slice(0, 64),
    title: n.title.slice(0, MAX_TITLE),
    body: n.body.slice(0, MAX_BODY),
    pinned: n.pinned === true,
    folder: normalizeFolder(n.folder),
    tags: parseTags(n.tags),
    created,
    updated: isTime(n.updated) ? n.updated : created,
  };
}

/** Saved notes can come from an imported file, so every field is checked and duplicates dropped. */
export function parseNotes(raw: unknown): Note[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const notes: Note[] = [];
  for (const item of raw) {
    const note = parseNote(item);
    if (!note || seen.has(note.id)) continue;
    seen.add(note.id);
    notes.push(note);
    if (notes.length >= MAX_NOTES) break;
  }
  return notes;
}

export const ORDERS = ['Newest', 'Oldest', 'A–Z'] as const;
export type Order = (typeof ORDERS)[number];

/** Pinned notes first, then by the chosen order. */
export function sortNotes(notes: Note[], order: Order = 'Newest'): Note[] {
  const by = (a: Note, b: Note) =>
    order === 'Oldest' ? a.updated - b.updated : order === 'A–Z' ? noteTitle(a).localeCompare(noteTitle(b), undefined, { sensitivity: 'base' }) : b.updated - a.updated;
  return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || by(a, b));
}

export const searchNotes = (notes: Note[], query: string): Note[] => notes.filter((n) => matches(`${n.title}\n${n.body}\n${n.folder}\n${n.tags.map((t) => `#${t}`).join(' ')}`, query));

/** The title, or the first line of the text, or "Untitled". */
export function noteTitle(note: Pick<Note, 'title' | 'body'>): string {
  const title = note.title.trim();
  if (title) return title;
  const line = note.body.split('\n').find((l) => l.trim());
  return line ? line.trim().slice(0, 80) : 'Untitled';
}

/** The first line of text that is not the title, for the list. */
export function notePreview(note: Pick<Note, 'title' | 'body'>): string {
  const lines = note.body.split('\n').map((l) => l.trim()).filter(Boolean);
  const rest = note.title.trim() ? lines : lines.slice(1);
  // Show the words, not the Markdown marks.
  return (rest[0] ?? '').replace(/^(#{1,3}\s+|>\s*|[-*+]\s+(\[[ xX]\]\s+)?)/, '').slice(0, 100);
}

export const wordCount = (text: string): number => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** "just now", "5 min ago", "yesterday", or a date. */
export function ago(then: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(then).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: new Date(then).getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric' });
}
