import { useEffect } from 'react';
import changelog from '../../CHANGELOG.md?raw';
import { notesFor } from '../lib/changelog';

const SHORTCUTS: [keys: string, does: string][] = [
  ['N D', 'Notes, To-dos'],
  ['A', 'New note (Notes) or add a task (To-dos)'],
  ['/', 'Search notes and tasks (Esc clears)'],
  ['P', 'Pin or unpin the open note'],
  ['O', 'Sort notes: Newest, Oldest, A–Z'],
  ['^fri !! #tag @folder', 'Type these in a task: due date (^today, ^tomorrow, ^fri, ^+3, ^12/25), a time (^fri@3pm), priority (! to !!!), repeat (~daily, ~weekly), tag, folder'],
  ['⌘E', 'Preview or edit the open note'],
  ['Enter', 'In a list or checklist, starts the next item'],
  ['F', 'Focus: one task at a time (Space done, → skip)'],
  ['X', 'Trash: restore deleted notes and tasks'],
  [',', 'Style: themes, accent, sounds, backup, export'],
  ['T', 'Next theme'],
  ['M', 'Clicks on or off'],
  ['?', 'This panel'],
  ['Esc', 'Close a panel'],
];

export function HelpSheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose]);

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Help">
        <div className="sheet-head">
          <h2>Shortcuts</h2>
          <button className="pill" autoFocus onClick={onClose}>
            Done
          </button>
        </div>
        <dl className="shortcuts">
          {SHORTCUTS.map(([keys, does]) => (
            <div key={keys}>
              <dt>
                <kbd>{keys}</kbd>
              </dt>
              <dd>{does}</dd>
            </div>
          ))}
        </dl>
        <h2>What’s new in {__APP_VERSION__}</h2>
        {notesFor(changelog, __APP_VERSION__).map((group) => (
          <section key={group.heading}>
            <h3>{group.heading}</h3>
            <ul className="news">
              {group.items.map((item) => (
                <li key={item.title + item.text}>
                  <strong>{item.title}</strong> {/* Every other piece sits between ** marks. */}
                  {item.text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
