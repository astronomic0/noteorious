import { useEffect, useRef, useState } from 'react';
import { sounds } from '../lib/sound';
import { ago, noteTitle, notePreview, searchNotes, sortNotes, wordCount, type Note, type Order } from './model';

interface Props {
  notes: Note[];
  query: string;
  order: Order;
  cycleOrder: () => void;
  pin: (id: string) => void;
  selected: string | null;
  select: (id: string | null) => void;
  edit: (id: string, change: Partial<Pick<Note, 'title' | 'body'>>) => void;
  add: () => void;
  remove: (id: string) => void;
}

export function NotesView({ notes, query, order, cycleOrder, pin, selected, select, edit, add, remove }: Props) {
  const sorted = sortNotes(searchNotes(notes, query), order);
  const note = notes.find((n) => n.id === selected) ?? null;
  return (
    <main className="notes">
      <aside className="note-list" aria-label="Notes">
        <button className="pill" onClick={() => { add(); sounds.press(); }} title="New note (A)">
          New note
        </button>
        <button className="text sort" onClick={() => { cycleOrder(); sounds.tap(); }} title="Change the order (O)">
          Sort: {order}
        </button>
        {sorted.length === 0 ? (
          <p className="sub">{notes.length === 0 ? 'No notes yet. Press A to write one.' : 'No notes match.'}</p>
        ) : (
          <ul>
            {sorted.map((n) => (
              <li key={n.id}>
                <button className="row" aria-current={n.id === selected ? 'true' : undefined} onClick={() => { select(n.id); sounds.tap(); }}>
                  <strong>{n.pinned ? '★ ' : ''}{noteTitle(n)}</strong>
                  <em>{ago(n.updated)}{notePreview(n) ? ` · ${notePreview(n)}` : ''}</em>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
      {note ? <Editor key={note.id} note={note} edit={edit} remove={remove} pin={pin} /> : (
        <section className="editor idle">
          <div className="big" style={{ '--length': 5 } as React.CSSProperties}>Notes</div>
          <p className="sub">{notes.length === 0 ? 'Press A to write your first note.' : 'Pick a note, or press A for a new one.'}</p>
        </section>
      )}
    </main>
  );
}

function Editor({ note, edit, remove, pin }: { note: Note; edit: Props['edit']; remove: Props['remove']; pin: Props['pin'] }) {
  const title = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const [sure, setSure] = useState(false);
  useEffect(() => {
    // A brand new note starts on its title; an existing one starts on its text.
    (note.title || note.body ? body : title).current?.focus();
    // Only when the note is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 3000);
    return () => clearTimeout(timer);
  }, [sure]);

  return (
    <section className="editor">
      <input
        ref={title}
        className="note-title"
        value={note.title}
        placeholder="Title"
        maxLength={200}
        aria-label="Title"
        onChange={(e) => edit(note.id, { title: e.target.value })}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), body.current?.focus())}
      />
      <textarea
        ref={body}
        className="note-body"
        value={note.body}
        placeholder="Start writing"
        aria-label="Note"
        spellCheck
        onChange={(e) => edit(note.id, { body: e.target.value })}
      />
      <div className="editor-foot">
        <span>
          Edited {ago(note.updated)} · {wordCount(note.body)} {wordCount(note.body) === 1 ? 'word' : 'words'}
        </span>
        <button className="text" title="Pin to the top of the list (P)" onClick={() => { pin(note.id); sounds.tap(); }}>
          {note.pinned ? 'Unpin' : 'Pin'}
        </button>
        <button
          className="text"
          title="Delete this note"
          onClick={() => {
            if (!sure) return setSure(true);
            remove(note.id);
            sounds.release();
          }}
        >
          {sure ? 'Click again to delete' : 'Delete'}
        </button>
      </div>
    </section>
  );
}
