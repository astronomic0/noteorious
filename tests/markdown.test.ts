import { describe, expect, it } from 'vitest';
import { blocks, continueList, inline, toggleItem } from '../src/notes/markdown';

describe('inline', () => {
  it('reads bold, italic, code and links', () => {
    expect(inline('a **b** *c* `d` [e](https://x.com)')).toEqual([
      { t: 'text', v: 'a ' },
      { t: 'b', c: [{ t: 'text', v: 'b' }] },
      { t: 'text', v: ' ' },
      { t: 'i', c: [{ t: 'text', v: 'c' }] },
      { t: 'text', v: ' ' },
      { t: 'code', v: 'd' },
      { t: 'text', v: ' ' },
      { t: 'a', href: 'https://x.com', c: [{ t: 'text', v: 'e' }] },
    ]);
  });
  it('never links anything but web addresses', () => {
    expect(inline('[x](javascript:alert(1))')).toEqual([{ t: 'text', v: '[x](javascript:alert(1))' }]);
  });
  it('leaves snake_case and lone stars alone', () => {
    expect(inline('snake_case_name 2 * 3')).toEqual([{ t: 'text', v: 'snake_case_name 2 * 3' }]);
  });
  it('links bare addresses without their trailing full stop', () => {
    expect(inline('see https://a.com/x.')).toEqual([{ t: 'text', v: 'see ' }, { t: 'a', href: 'https://a.com/x', c: [{ t: 'text', v: 'https://a.com/x' }] }, { t: 'text', v: '.' }]);
  });
});

describe('blocks', () => {
  it('reads headings, paragraphs, lists and code', () => {
    const out = blocks('# Title\nline one\nline two\n\n- a\n- b\n\n1. x\n\n```\ncode\n```\n---');
    expect(out.map((b) => b.type)).toEqual(['h', 'p', 'ul', 'ol', 'code', 'hr']);
    expect(out[1]).toMatchObject({ type: 'p', inline: [{ t: 'text', v: 'line one line two' }] });
  });
  it('reads checklists and remembers their lines', () => {
    const out = blocks('intro\n- [ ] one\n- [x] two');
    expect(out[1]).toMatchObject({ type: 'ul', items: [{ line: 1, checked: false }, { line: 2, checked: true }] });
  });
});

describe('toggleItem', () => {
  it('ticks and unticks one line', () => {
    expect(toggleItem('- [ ] a\n- [ ] b', 1)).toBe('- [ ] a\n- [x] b');
    expect(toggleItem('- [x] a', 0)).toBe('- [ ] a');
    expect(toggleItem('plain', 0)).toBe('plain');
  });
});

describe('continueList', () => {
  it('starts the next item', () => {
    expect(continueList('- a', 3)).toEqual({ text: '- a\n- ', caret: 6 });
    expect(continueList('- [x] a', 7)).toEqual({ text: '- [x] a\n- [ ] ', caret: 14 });
    expect(continueList('1. a', 4)).toEqual({ text: '1. a\n2. ', caret: 8 });
  });
  it('ends the list on an empty item', () => {
    expect(continueList('- a\n- ', 6)).toEqual({ text: '- a\n', caret: 4 });
  });
  it('ignores other lines and mid-line carets', () => {
    expect(continueList('hello', 5)).toBeNull();
    expect(continueList('- abc', 3)).toBeNull();
  });
});
