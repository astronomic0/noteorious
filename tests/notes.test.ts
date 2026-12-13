import { describe, expect, it } from 'vitest';
import { searchNotes } from '../src/notes/model';
import { matches } from '../src/lib/search';
import { ago, newNote, noteTitle, notePreview, parseNotes, sortNotes, wordCount } from '../src/notes/model';

describe('parseNotes', () => {
  it('copes with anything', () => {
    expect(parseNotes(null)).toEqual([]);
    expect(parseNotes('x')).toEqual([]);
    expect(parseNotes([1, null, {}, { id: 'a', title: 1, body: '' }])).toEqual([]);
  });
  it('keeps good notes, fills missing times and drops duplicates', () => {
    const out = parseNotes([{ id: 'a', title: 't', body: 'b', created: 5 }, { id: 'a', title: 'dup', body: '' }]);
    expect(out).toEqual([{ id: 'a', title: 't', body: 'b', pinned: false, folder: '', tags: [], created: 5, updated: 5 }]);
  });
});

describe('titles and previews', () => {
  it('uses the title, then the first line, then Untitled', () => {
    expect(noteTitle({ title: ' Hi ', body: 'x' })).toBe('Hi');
    expect(noteTitle({ title: '', body: '\n  first\nsecond' })).toBe('first');
    expect(noteTitle({ title: '', body: '' })).toBe('Untitled');
  });
  it('previews the first line that is not the title', () => {
    expect(notePreview({ title: 'T', body: 'one\ntwo' })).toBe('one');
    expect(notePreview({ title: '', body: 'one\ntwo' })).toBe('two');
    expect(notePreview({ title: 'T', body: '- [ ] milk' })).toBe('milk');
    expect(notePreview({ title: 'T', body: '# Plan' })).toBe('Plan');
  });
});

describe('helpers', () => {
  it('sorts by latest edit', () => {
    const a = { ...newNote(1), id: 'a', updated: 1 };
    const b = { ...newNote(1), id: 'b', updated: 9 };
    expect(sortNotes([a, b]).map((n) => n.id)).toEqual(['b', 'a']);
  });
  it('counts words', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount(' a  b\nc ')).toBe(3);
  });
  it('says how long ago', () => {
    const now = 1_000_000_000_000;
    expect(ago(now - 5_000, now)).toBe('just now');
    expect(ago(now - 5 * 60_000, now)).toBe('5 min ago');
    expect(ago(now - 3 * 3_600_000, now)).toBe('3 hr ago');
    expect(ago(now - 24 * 3_600_000, now)).toBe('yesterday');
  });
});

describe('search and order', () => {
  const n = (id: string, title: string, body: string, updated: number, pinned = false) => ({ ...newNote(1), id, title, body, updated, pinned });
  const all = [n('a', 'Groceries', 'milk eggs', 5), n('b', 'Zebra', 'stripes', 9), n('c', 'Apple', 'fruit', 1, true)];
  it('matches every word in any order, ignoring case', () => {
    expect(matches('Milk and EGGS', 'eggs milk')).toBe(true);
    expect(matches('Milk', 'milk bread')).toBe(false);
    expect(matches('anything', '  ')).toBe(true);
  });
  it('searches titles and text', () => {
    expect(searchNotes(all, 'milk').map((x) => x.id)).toEqual(['a']);
    expect(searchNotes(all, 'zebra').map((x) => x.id)).toEqual(['b']);
  });
  it('puts pinned first, then orders', () => {
    expect(sortNotes(all).map((x) => x.id)).toEqual(['c', 'b', 'a']);
    expect(sortNotes(all, 'Oldest').map((x) => x.id)).toEqual(['c', 'a', 'b']);
    expect(sortNotes(all, 'A–Z').map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });
});
