import { parseSettings } from '../lib/settings';
import { parseNotes } from '../notes/model';
import { parseTasks } from '../tasks/model';
import { parseThemes } from '../theme/themes';

const PREFIX = 'noteorious.';

/** What goes into a backup file. */
const SECTIONS: Record<string, (raw: unknown) => unknown> = {
  settings: (raw) => parseSettings(JSON.stringify(raw)),
  themes: parseThemes,
  notes: parseNotes,
  tasks: parseTasks,
};

export function makeBackup(read: (key: string) => string | null): string {
  const data: Record<string, unknown> = {};
  for (const name of Object.keys(SECTIONS)) {
    const raw = read(PREFIX + name);
    if (raw === null) continue;
    try {
      data[name] = JSON.parse(raw);
    } catch {
      // A damaged entry is skipped rather than blocking the export.
    }
  }
  return JSON.stringify({ app: 'noteorious', format: 1, data }, null, 2);
}

/** Checks the whole file before returning anything to write. Throws a readable message. */
export function readBackup(text: string): Record<string, unknown> {
  let file: { app?: unknown; format?: unknown; data?: Record<string, unknown> };
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('That file is not readable.');
  }
  if (file?.app !== 'noteorious' || file.format !== 1 || typeof file.data !== 'object' || !file.data) {
    throw new Error('That is not a Noteorious backup.');
  }
  const out: Record<string, unknown> = {};
  for (const [name, parse] of Object.entries(SECTIONS)) if (name in file.data) out[name] = parse(file.data[name]);
  return out;
}

/** Notes and tasks from a file are added to yours; one with the same id is replaced by the file's. */
export function mergeById<T extends { id: string }>(mine: T[], theirs: T[]): T[] {
  const incoming = new Map(theirs.map((x) => [x.id, x]));
  const kept = mine.map((x) => incoming.get(x.id) ?? x);
  const known = new Set(mine.map((x) => x.id));
  return [...kept, ...theirs.filter((x) => !known.has(x.id))];
}

/** The localStorage entries to write when importing, given what is stored now. */
export function importEntries(file: Record<string, unknown>, read: (key: string) => string | null): [key: string, value: string][] {
  const stored = (name: string): unknown => {
    try {
      return JSON.parse(read(PREFIX + name) ?? 'null');
    } catch {
      return null;
    }
  };
  const entries: [string, string][] = [];
  for (const [name, value] of Object.entries(file)) {
    let next = value;
    if (name === 'notes') next = mergeById(parseNotes(stored('notes')), value as ReturnType<typeof parseNotes>);
    if (name === 'tasks') next = mergeById(parseTasks(stored('tasks')), value as ReturnType<typeof parseTasks>);
    entries.push([PREFIX + name, JSON.stringify(next)]);
  }
  return entries;
}
