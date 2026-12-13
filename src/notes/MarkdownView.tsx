import type { ReactNode } from 'react';
import { sounds } from '../lib/sound';
import { blocks, type Inline } from './markdown';

function render(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return n.v;
      case 'b':
        return <strong key={i}>{render(n.c)}</strong>;
      case 'i':
        return <em key={i}>{render(n.c)}</em>;
      case 'code':
        return <code key={i}>{n.v}</code>;
      case 'a':
        return (
          <a key={i} href={n.href} target="_blank" rel="noreferrer noopener">
            {render(n.c)}
          </a>
        );
    }
  });
}

/** A note's text as formatted reading. Ticking a checkbox here ticks it in the text. */
export function Markdown({ text, toggle }: { text: string; toggle: (line: number) => void }) {
  const parts = blocks(text);
  if (parts.length === 0) return <p className="sub">Nothing to show yet.</p>;
  return (
    <div className="md">
      {parts.map((b, i) => {
        switch (b.type) {
          case 'h': {
            const Tag = (`h${b.level}`) as 'h1' | 'h2' | 'h3';
            return <Tag key={i}>{render(b.inline)}</Tag>;
          }
          case 'p':
            return <p key={i}>{render(b.inline)}</p>;
          case 'quote':
            return <blockquote key={i}>{render(b.inline)}</blockquote>;
          case 'hr':
            return <hr key={i} />;
          case 'code':
            return <pre key={i}><code>{b.text}</code></pre>;
          case 'ul':
          case 'ol': {
            const List = b.type;
            return (
              <List key={i} className={b.items.some((x) => x.checked !== undefined) ? 'checks' : undefined}>
                {b.items.map((item) => (
                  <li key={item.line} className={item.checked ? 'done' : ''}>
                    {item.checked !== undefined && (
                      <button className="check small" role="checkbox" aria-checked={item.checked} aria-label="Tick" onClick={() => { toggle(item.line); item.checked ? sounds.release() : sounds.press(); }}>
                        {item.checked ? '✓' : ''}
                      </button>
                    )}
                    <span>{render(item.inline)}</span>
                  </li>
                ))}
              </List>
            );
          }
        }
      })}
    </div>
  );
}
