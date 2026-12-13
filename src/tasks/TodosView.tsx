import { useState } from 'react';
import { inScope, type Scope } from '../lib/organize';
import { sounds } from '../lib/sound';
import { ScopeBar } from '../ui/ScopeBar';
import { counts, filterTasks, FILTERS, searchTasks, sortTasks, type Filter, type Task } from './model';

interface Props {
  tasks: Task[];
  query: string;
  scope: Scope;
  setScope: (scope: Scope) => void;
  openTag: (tag: string) => void;
  pin: (id: string) => void;
  add: (text: string) => void;
  toggle: (id: string) => void;
  edit: (id: string, text: string) => void;
  remove: (id: string) => void;
  clearDone: () => void;
}

export function TodosView({ tasks, query, scope, setScope, openTag, pin, add, toggle, edit, remove, clearDone }: Props) {
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [editing, setEditing] = useState<string | null>(null);
  const shown = sortTasks(filterTasks(searchTasks(tasks, query).filter((t) => inScope(t, scope)), filter));
  const { open, done } = counts(tasks.filter((t) => inScope(t, scope)));

  return (
    <main className="todos">
      <div className="todo-head">
        <div className="big" style={{ '--length': 3 } as React.CSSProperties}>{open}</div>
        <p className="sub">{open === 1 ? 'task to do' : 'tasks to do'}</p>
      </div>
      <form
        className="todo-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          add(text);
          setText('');
          sounds.press();
        }}
      >
        <input id="task-input" className="task-input" value={text} maxLength={500} placeholder="Add a task  (#tag  @folder)" aria-label="Add a task" onChange={(e) => setText(e.target.value)} />
        <button className="pill" type="submit" disabled={!text.trim()}>Add</button>
      </form>
      <ScopeBar items={tasks} scope={scope} setScope={setScope} />
      <div className="chips" role="group" aria-label="Show">
        {FILTERS.map((f) => (
          <button key={f} className={`chip${f === filter ? ' active' : ''}`} aria-pressed={f === filter} onClick={() => { setFilter(f); sounds.tap(); }}>
            {f}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="sub">{tasks.length === 0 ? 'Nothing to do. Press A to add a task.' : query.trim() ? 'No tasks match.' : `No ${filter.toLowerCase()} tasks.`}</p>
      ) : (
        <ul className="tasks">
          {shown.map((t) => (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <button className="check" role="checkbox" aria-checked={t.done} aria-label={`Mark “${t.text}” ${t.done ? 'not done' : 'done'}`} onClick={() => { toggle(t.id); t.done ? sounds.release() : sounds.press(); }}>
                {t.done ? '✓' : ''}
              </button>
              {editing === t.id ? (
                <input
                  className="task-edit"
                  autoFocus
                  defaultValue={t.text}
                  maxLength={500}
                  aria-label="Edit task"
                  onBlur={(e) => { if (e.target.value.trim()) edit(t.id, e.target.value); setEditing(null); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                    if (e.key === 'Escape') { e.currentTarget.value = t.text; e.currentTarget.blur(); }
                  }}
                />
              ) : (
                <span className="task-text" title="Double-click to edit" onDoubleClick={() => setEditing(t.id)}>
                  {t.text}
                  {t.folder && <button className="badge" onClick={() => setScope({ ...scope, folder: t.folder })}>{t.folder}</button>}
                  {t.tags.map((tag) => <button key={tag} className="badge" onClick={() => openTag(tag)}>#{tag}</button>)}
                </span>
              )}
              <button className={`pin${t.pinned ? ' on' : ''}`} title={t.pinned ? 'Unpin' : 'Pin to the top'} aria-pressed={t.pinned} aria-label={`${t.pinned ? 'Unpin' : 'Pin'} “${t.text}”`} onClick={() => { pin(t.id); sounds.tap(); }}>★</button>
              <button className="remove" title="Delete" aria-label={`Delete “${t.text}”`} onClick={() => { remove(t.id); sounds.release(); }}>×</button>
            </li>
          ))}
        </ul>
      )}
      <div className="todo-foot">
        <span>{done} done</span>
        <button className="text" disabled={done === 0} onClick={() => { clearDone(); sounds.release(); }}>Clear done</button>
      </div>
    </main>
  );
}
