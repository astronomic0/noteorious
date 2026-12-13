import { useEffect, useRef, useState } from 'react';
import { inScope, NO_SCOPE, normalizeFolder, tagsFromInput, type Scope } from '../lib/organize';
import { sounds } from '../lib/sound';
import { ScopeBar } from '../ui/ScopeBar';
import { Markdown } from './MarkdownView';
import { continueList, toggleItem } from './markdown';
import { ago, noteTitle, notePreview, searchNotes, sortNotes, wordCount, type Note, type Order } from './model';

interface Props {
  notes: Note[];
  query: string;
  scope: Scope;
  setScope: (scope: Scope) => void;
  organise: (id: string, change: Partial<Pick<Note, 'folder' | 'tags'>>) => void;
  order: Order;
  cycleOrder: () => void;
  pin: (id: string) => void;
  selected: string | null;
  select: (id: string | null) => void;
  edit: (id: string, change: Partial<Pick<Note, 'title' | 'body'>>) => void;
  add: () => void;
  remove: (id: string) => void;
}

export function NotesView({ notes, query, scope, setScope, organise, order, cycleOrder, pin, selected, select, edit, add, remove }: Props) {
  const sorted = sortNotes(searchNotes(notes, query).filter((n) => inScope(n, scope)), order);
  const note = notes.find((n) => n.id === selected) ?? null;
  return (
    <main className="notes-wrap">
      <ScopeBar items={notes} scope={scope} setScope={setScope} />
      <div className="notes">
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
      {note ? <Editor key={note.id} note={note} notes={notes} edit={edit} remove={remove} pin={pin} organise={organise} /> : (
        <section className="editor idle">
          <div className="big" style={{ '--length': 5 } as React.CSSProperties}>Notes</div>
          <p className="sub">{notes.length === 0 ? 'Press A to write your first note.' : 'Pick a note, or press A for a new one.'}</p>
        </section>
      )}
      </div>
    </main>
  );
}

function Editor({ note, notes, edit, remove, pin, organise }: { note: Note; notes: Note[]; edit: Props['edit']; remove: Props['remove']; pin: Props['pin']; organise: Props['organise'] }) {
  const title = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const [sure, setSure] = useState(false);
  const [preview, setPreview] = useState(false);
  const flip = () => {
    setPreview((p) => !p);
    sounds.tap();
  };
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
      <div className="meta">
        <label>
          Folder
          <input
            list="folders"
            defaultValue={note.folder}
            maxLength={40}
            placeholder="None"
            onBlur={(e) => organise(note.id, { folder: normalizeFolder(e.target.value) })}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </label>
        <datalist id="folders">
          {[...new Set(notes.map((n) => n.folder).filter(Boolean))].map((f) => <option key={f} value={f} />)}
        </datalist>
        <label>
          Tags
          <input
            defaultValue={note.tags.map((t) => `#${t}`).join(' ')}
            placeholder="#idea #work"
            onBlur={(e) => organise(note.id, { tags: tagsFromInput(e.target.value) })}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </label>
      </div>
      {preview ? (
        <div className="preview" tabIndex={0} onKeyDown={(e) => e.key === 'e' && !e.metaKey && flip()}>
          <Markdown text={note.body} toggle={(line) => edit(note.id, { body: toggleItem(note.body, line) })} />
        </div>
      ) : (
        <textarea
          ref={body}
          className="note-body"
          value={note.body}
          placeholder="Start writing. Use # for headings, - [ ] for a checklist, **bold**."
          aria-label="Note"
          spellCheck
          onChange={(e) => edit(note.id, { body: e.target.value })}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
              e.preventDefault();
              return flip();
            }
            const el = e.currentTarget;
            if (e.key !== 'Enter' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || el.selectionStart !== el.selectionEnd || e.nativeEvent.isComposing) return;
            const next = continueList(el.value, el.selectionStart);
            if (!next) return;
            e.preventDefault();
            edit(note.id, { body: next.text });
            requestAnimationFrame(() => el.setSelectionRange(next.caret, next.caret));
          }}
        />
      )}
      <div className="editor-foot">
        <span>
          Edited {ago(note.updated)} · {wordCount(note.body)} {wordCount(note.body) === 1 ? 'word' : 'words'}
        </span>
        <button className="text" title="Read it formatted, or go back to writing (⌘E)" onClick={flip}>
          {preview ? 'Edit' : 'Preview'}
        </button>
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
