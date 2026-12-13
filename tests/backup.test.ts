import { describe, expect, it } from 'vitest';
import { importEntries, makeBackup, mergeById, readBackup } from '../src/presets/backup';
import { toMarkdown } from '../src/notes/export';
import { newNote } from '../src/notes/model';
import { newTask } from '../src/tasks/model';

const store = (data: Record<string, unknown>) => (key: string) => (key in data ? JSON.stringify(data[key]) : null);

describe('backup', () => {
  const note = { ...newNote(5), id: 'n1', title: 'Hi', body: 'there' };
  const mine = store({ 'noteorious.notes': [note], 'noteorious.tasks': [], 'noteorious.settings': { theme: 'dark' }, 'noteorious.other': 1 });
  it('round-trips and leaves unrelated keys out', () => {
    const text = makeBackup(mine);
    expect(JSON.parse(text).data.other).toBeUndefined();
    expect(readBackup(text)).toMatchObject({ notes: [{ id: 'n1', title: 'Hi' }], settings: { theme: 'dark' } });
  });
  it('rejects files that are not backups', () => {
    expect(() => readBackup('nope')).toThrow('not readable');
    expect(() => readBackup('{"app":"weather-or-not","format":1,"data":{}}')).toThrow('not a Noteorious backup');
  });
  it('cleans what it reads', () => {
    const file = JSON.stringify({ app: 'noteorious', format: 1, data: { notes: [{ id: 'x', title: 5 }, { id: 'y', title: 'ok', body: '' }], settings: { sound: 'loud' } } });
    const out = readBackup(file) as { notes: unknown[]; settings: { sound: boolean } };
    expect(out.notes).toHaveLength(1);
    expect(out.settings.sound).toBe(true);
  });
  it('merges notes and tasks by id and replaces settings', () => {
    const incoming = { notes: [{ ...note, body: 'changed' }, { ...newNote(1), id: 'n2' }], settings: { theme: 'light' } };
    const entries = Object.fromEntries(importEntries(incoming, mine));
    expect(JSON.parse(entries['noteorious.notes']!).map((n: { id: string; body: string }) => [n.id, n.body])).toEqual([['n1', 'changed'], ['n2', '']]);
    expect(JSON.parse(entries['noteorious.settings']!)).toEqual({ theme: 'light' });
    expect(Object.keys(entries)).not.toContain('noteorious.tasks');
  });
  it('mergeById keeps order and adds new items last', () => {
    expect(mergeById([{ id: 'a' }, { id: 'b' }], [{ id: 'c' }, { id: 'a' }]).map((x) => x.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('toMarkdown', () => {
  it('writes notes and a task checklist', () => {
    const n = { ...newNote(1), title: 'Plan', body: 'one\ntwo', folder: 'home', tags: ['x'] };
    const t = { ...newTask('Pay', 1), done: true, due: '2026-12-20', tags: ['bills'] };
    const out = toMarkdown([n], [t, newTask('Walk', 2)]);
    expect(out).toContain('# Plan');
    expect(out).toContain('Folder: home · Tags: #x');
    expect(out).toContain('- [x] Pay (due 2026-12-20, #bills)\n- [ ] Walk');
    expect(out.endsWith('\n')).toBe(true);
  });
});
