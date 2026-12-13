import { useState } from 'react';
import { inScope, type Scope } from '../lib/organize';
import { describeDue, formatTime, REPEATS, type Repeat } from '../lib/dates';
import { sounds } from '../lib/sound';
import { ScopeBar } from '../ui/ScopeBar';
import { counts, dueCount, filterTasks, FILTERS, searchTasks, sortTasks, type Filter, type Task, type TaskChange } from './model';

interface Props {
  tasks: Task[];
  query: string;
  scope: Scope;
  setScope: (scope: Scope) => void;
  openTag: (tag: string) => void;
  pin: (id: string) => void;
  add: (text: string) => void;
  toggle: (id: string) => void;
  edit: (id: string, change: TaskChange) => void;
  remove: (id: string) => void;
  clearDone: () => void;
}

export function TodosView({ tasks, query, scope, setScope, openTag, pin, add, toggle, edit, remove, clearDone }: Props) {
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [editing, setEditing] = useState<string | null>(null);
  const shown = sortTasks(filterTasks(searchTasks(tasks, query).filter((t) => inScope(t, scope)), filter));
  const { open, done } = counts(tasks.filter((t) => inScope(t, scope)));
  const late = dueCount(tasks.filter((t) => inScope(t, scope)));

  return (
    <main className="todos">
      <div className="todo-head">
        <div className="big" style={{ '--length': 3 } as React.CSSProperties}>{open}</div>
        <p className="sub">
          {open === 1 ? 'task to do' : 'tasks to do'}
          {late.overdue + late.today > 0 && (
            <>
              {' · '}
              {late.overdue > 0 && <span className="warn">{late.overdue} overdue</span>}
              {late.overdue > 0 && late.today > 0 && ', '}
              {late.today > 0 && `${late.today} due today`}
            </>
          )}
        </p>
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
        <input id="task-input" className="task-input" value={text} maxLength={500} placeholder="Add a task  (^fri  !!  #tag  @folder)" aria-label="Add a task" onChange={(e) => setText(e.target.value)} />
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
                <TaskEditor task={t} save={(change) => { edit(t.id, change); setEditing(null); }} cancel={() => setEditing(null)} />
              ) : (
                <span className="task-text" title="Double-click to edit" onDoubleClick={() => setEditing(t.id)}>
                  {t.priority > 0 && <b className={`prio p${t.priority}`} title={['', 'Low', 'Medium', 'High'][t.priority] + ' priority'}>{'!'.repeat(t.priority)}</b>}{' '}
                  {t.text}
                  {t.due && !t.done && <button className={`badge due ${describeDue(t.due).state}`} onClick={() => setEditing(t.id)}>{describeDue(t.due).label}{t.time ? ` ${formatTime(t.time)}` : ''}</button>}
                  {t.repeat !== 'none' && <button className="badge" title={`Repeats ${t.repeat}`} onClick={() => setEditing(t.id)}>↻ {t.repeat}</button>}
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

function TaskEditor({ task, save, cancel }: { task: Task; save: (change: TaskChange) => void; cancel: () => void }) {
  const [text, setText] = useState(task.text);
  const [due, setDue] = useState(task.due);
  const [priority, setPriority] = useState(task.priority);
  const [time, setTime] = useState(task.time);
  const [repeat, setRepeat] = useState<Repeat>(task.repeat);
  const commit = () => save({ text: text.trim() || task.text, due, time: due ? time : '', priority, repeat: due ? repeat : 'none' });
  return (
    <form
      className="task-editor"
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
      onKeyDown={(e) => e.key === 'Escape' && cancel()}
    >
      <input className="task-edit" autoFocus value={text} maxLength={500} aria-label="Task" onChange={(e) => setText(e.target.value)} />
      <label>
        Due
        <input type="date" value={due} aria-label="Due date" onChange={(e) => setDue(e.target.value)} />
        {due && <button type="button" className="text" onClick={() => setDue('')}>Clear</button>}
      </label>
      <label>
        At
        <input type="time" value={due ? time : ''} disabled={!due} aria-label="Reminder time" onChange={(e) => setTime(e.target.value)} />
      </label>
      <label>
        Repeat
        <select value={repeat} disabled={!due} aria-label="Repeat" onChange={(e) => setRepeat(e.target.value as Repeat)}>
          {REPEATS.map((r) => <option key={r} value={r}>{r === 'none' ? 'Never' : r[0]!.toUpperCase() + r.slice(1)}</option>)}
        </select>
      </label>
      <label>
        Priority
        <select value={priority} aria-label="Priority" onChange={(e) => setPriority(Number(e.target.value) as 0 | 1 | 2 | 3)}>
          <option value={0}>None</option>
          <option value={1}>Low</option>
          <option value={2}>Medium</option>
          <option value={3}>High</option>
        </select>
      </label>
      <span className="editor-actions">
        <button type="button" className="text" onClick={cancel}>Cancel</button>
        <button type="submit" className="pill">Save</button>
      </span>
    </form>
  );
}
