// A small Markdown reader that produces data, not HTML, so nothing a note says can run as code.

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'b' | 'i'; c: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'a'; href: string; c: Inline[] };

export interface Item {
  inline: Inline[];
  /** Index of the line in the note's text, so a checkbox can be ticked in the source. */
  line: number;
  /** Undefined for a plain list item. */
  checked?: boolean;
}

export type Block =
  | { type: 'h'; level: number; inline: Inline[] }
  | { type: 'p'; inline: Inline[] }
  | { type: 'quote'; inline: Inline[] }
  | { type: 'ul' | 'ol'; items: Item[] }
  | { type: 'code'; text: string }
  | { type: 'hr' };

/** Only web links are made clickable. javascript: and the like stay as plain text. */
export const safeUrl = (url: string): boolean => /^https?:\/\/[^\s]+$/i.test(url);

export function inline(text: string): Inline[] {
  const out: Inline[] = [];
  let plain = '';
  const flush = () => {
    if (plain) out.push({ t: 'text', v: plain });
    plain = '';
  };
  let i = 0;
  while (i < text.length) {
    const rest = text.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^`([^`\n]+)`/.exec(rest))) {
      flush();
      out.push({ t: 'code', v: m[1]! });
    } else if ((m = /^\*\*(?=\S)(.+?)(?<=\S)\*\*/.exec(rest))) {
      flush();
      out.push({ t: 'b', c: inline(m[1]!) });
    } else if ((m = /^(?:\*(?=[^\s*])(.+?)(?<=[^\s*])\*|_(?=[^\s_])(.+?)(?<=[^\s_])_(?![\p{L}\p{N}]))/u.exec(rest)) && (i === 0 || !/[\p{L}\p{N}]/u.test(text[i - 1]!) || rest[0] === '*')) {
      flush();
      out.push({ t: 'i', c: inline(m[1] ?? m[2]!) });
    } else if ((m = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(rest)) && safeUrl(m[2]!)) {
      flush();
      out.push({ t: 'a', href: m[2]!, c: inline(m[1]!) });
    } else if ((m = /^https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"]/.exec(rest))) {
      flush();
      out.push({ t: 'a', href: m[0], c: [{ t: 'text', v: m[0] }] });
    } else {
      plain += text[i];
      i++;
      continue;
    }
    i += m[0].length;
  }
  flush();
  return out;
}

const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBER = /^\s*\d+[.)]\s+(.*)$/;
const TASK = /^\[( |x|X)\]\s+(.*)$/;

export function blocks(source: string): Block[] {
  const lines = source.split('\n');
  const out: Block[] = [];
  let paragraph: string[] = [];
  const endParagraph = () => {
    if (paragraph.length) out.push({ type: 'p', inline: inline(paragraph.join(' ')) });
    paragraph = [];
  };
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n]!;
    let m: RegExpExecArray | null;
    if (/^```/.test(line)) {
      endParagraph();
      const code: string[] = [];
      for (n++; n < lines.length && !/^```/.test(lines[n]!); n++) code.push(lines[n]!);
      out.push({ type: 'code', text: code.join('\n') });
    } else if (!line.trim()) {
      endParagraph();
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      endParagraph();
      out.push({ type: 'hr' });
    } else if ((m = /^(#{1,3})\s+(.*?)\s*#*$/.exec(line))) {
      endParagraph();
      out.push({ type: 'h', level: m[1]!.length, inline: inline(m[2]!) });
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      endParagraph();
      const last = out.at(-1);
      if (last?.type === 'quote') last.inline.push({ t: 'text', v: ' ' }, ...inline(m[1]!));
      else out.push({ type: 'quote', inline: inline(m[1]!) });
    } else if ((m = BULLET.exec(line) ?? NUMBER.exec(line))) {
      endParagraph();
      const type = BULLET.test(line) ? 'ul' : 'ol';
      const task = TASK.exec(m[1]!);
      const item: Item = task ? { inline: inline(task[2]!), line: n, checked: task[1] !== ' ' } : { inline: inline(m[1]!), line: n };
      const last = out.at(-1);
      if (last && last.type === type) last.items.push(item);
      else out.push({ type, items: [item] });
    } else {
      paragraph.push(line.trim());
    }
  }
  endParagraph();
  return out;
}

/** Ticks or unticks the checklist item on one line of the note's text. */
export function toggleItem(source: string, line: number): string {
  const lines = source.split('\n');
  const text = lines[line];
  if (text === undefined) return source;
  lines[line] = text.replace(/^(\s*[-*+]\s+)\[( |x|X)\]/, (_, lead: string, mark: string) => `${lead}[${mark === ' ' ? 'x' : ' '}]`);
  return lines.join('\n');
}

/**
 * Enter at the end of a list line starts the next item (an empty item ends the list).
 * Returns the new text and caret, or null when the line is not a list item.
 */
export function continueList(source: string, caret: number): { text: string; caret: number } | null {
  const start = source.lastIndexOf('\n', caret - 1) + 1;
  const endOfLine = source.indexOf('\n', caret);
  const end = endOfLine === -1 ? source.length : endOfLine;
  if (caret !== end) return null;
  const line = source.slice(start, end);
  const m = /^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s+)?(.*)$/.exec(line);
  if (!m) return null;
  const [, indent, marker, gap, box, content] = m;
  if (!content!.trim() && !box?.trim()) {
    // An empty item: remove it and leave the list.
    return { text: source.slice(0, start) + source.slice(end), caret: start };
  }
  if (!content!.trim()) return { text: source.slice(0, start) + source.slice(end), caret: start };
  const number = /^\d+/.exec(marker!);
  const next = number ? `${Number(number[0]) + 1}${marker!.slice(number[0].length)}` : marker!;
  const insert = `\n${indent}${next}${gap}${box ? '[ ] ' : ''}`;
  return { text: source.slice(0, end) + insert + source.slice(end), caret: end + insert.length };
}
