import { describe, expect, it } from 'vitest';
import { collect, extractTokens, inScope, normalizeTag, parseTags, tagsFromInput } from '../src/lib/organize';

describe('tags', () => {
  it('cleans them up', () => {
    expect(normalizeTag('#Home Office!')).toBe('home-office');
    expect(normalizeTag('###')).toBe('');
    expect(parseTags(['A', '#a', 5, '', 'b'])).toEqual(['a', 'b']);
    expect(parseTags('nope')).toEqual([]);
    expect(tagsFromInput('home, work #later')).toEqual(['home', 'work', 'later']);
  });
});

describe('extractTokens', () => {
  it('pulls tags and a folder out of the text', () => {
    expect(extractTokens('Buy milk #home @errands #food')).toEqual({ text: 'Buy milk', tags: ['home', 'food'], folder: 'errands' });
  });
  it('leaves other # and @ alone', () => {
    expect(extractTokens('email a@b.com about C#')).toEqual({ text: 'email a@b.com about C#', tags: [], folder: '' });
  });
});

describe('scope', () => {
  const items = [
    { folder: 'work', tags: ['a', 'b'] },
    { folder: 'work', tags: ['b'] },
    { folder: '', tags: ['b'] },
  ];
  it('filters by folder and tag together', () => {
    expect(items.filter((i) => inScope(i, { folder: 'work', tag: 'a' }))).toHaveLength(1);
    expect(items.filter((i) => inScope(i, { folder: null, tag: 'b' }))).toHaveLength(3);
    expect(items.filter((i) => inScope(i, { folder: 'work', tag: null }))).toHaveLength(2);
  });
  it('counts what is in use', () => {
    expect(collect(items)).toEqual({ folders: [['work', 2]], tags: [['b', 3], ['a', 1]] });
  });
});
