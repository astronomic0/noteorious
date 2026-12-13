import { describe, expect, it } from 'vitest';
import { DEFAULTS, parseSettings } from '../src/lib/settings';

describe('parseSettings', () => {
  it('falls back to defaults for missing or damaged data', () => {
    expect(parseSettings(null)).toEqual(DEFAULTS);
    expect(parseSettings('{oops')).toEqual(DEFAULTS);
  });
  it('keeps valid fields and replaces bad ones one by one', () => {
    const s = parseSettings(JSON.stringify({ theme: 'dark', accent: 99, sound: false, pack: 'nope', order: 'sideways' }));
    expect(s).toEqual({ ...DEFAULTS, theme: 'dark', sound: false });
    expect(parseSettings(JSON.stringify({ menuBar: false })).menuBar).toBe(false);
  });
});
