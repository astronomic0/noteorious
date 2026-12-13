import { useEffect, useRef, useState } from 'react';
import { ACCENTS } from './lib/settings';
import { setSound, sounds } from './lib/sound';
import { useDark } from './lib/useDark';
import { usePersisted } from './lib/usePersisted';
import { useSettings } from './lib/useSettings';
import { BUILT_IN, isDark, parseThemes, resolveTheme, textOn } from './theme/themes';
import { FocusView } from './tasks/FocusView';
import { useMenuBar } from './tasks/tray';
import { TrashSheet } from './ui/TrashSheet';
import { parseTrash, purge, toss, type Trashed } from './lib/trash';
import { StyleSheet } from './presets/StyleSheet';
import { HelpSheet } from './ui/HelpSheet';
import { useShortcuts } from './ui/useShortcuts';
import { UpdateButton } from './UpdateButton';
import { TodosView } from './tasks/TodosView';
import { complete, dueReminders, extractTask, markReminded, newTask, parseTasks, type TaskChange } from './tasks/model';
import { NotesView } from './notes/NotesView';
import { allowNotifications, notify } from './lib/notify';
import { NO_SCOPE, type Scope } from './lib/organize';
import { newNote, ORDERS, parseNotes } from './notes/model';

const MODES = ['Notes', 'To-dos'] as const;
type Mode = (typeof MODES)[number];

export function App() {
  const [settings, update] = useSettings();
  const systemDark = useDark();
  const [themes, setThemes] = usePersisted('themes', parseThemes);
  const [mode, setMode] = useState<Mode>('Notes');
  const [from, setFrom] = useState(1);
  const [help, setHelp] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [focus, setFocus] = useState(false);
  const [trash, setTrash] = usePersisted('trash', parseTrash);
  const [notes, setNotes] = usePersisted('notes', parseNotes);
  const [tasks, setTasks] = usePersisted('tasks', parseTasks);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>(NO_SCOPE);
  const [selected, setSelected] = useState<string | null>(null);

  const theme = resolveTheme(settings.theme, themes, systemDark);
  const color = settings.accent >= 0 ? ACCENTS[settings.accent]!.color : theme.accent;
  setSound(settings.sound, settings.pack);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = isDark(theme.bg) ? 'dark' : 'light';
    root.style.setProperty('--bg', theme.bg);
    root.style.setProperty('--ink', theme.ink);
    root.style.setProperty('--control', theme.control);
    root.style.setProperty('--accent', color);
    root.style.setProperty('--on-accent', textOn(color));
  }, [theme, color]);

  const showMode = (next: Mode) => {
    if (next === mode) return;
    setFrom(MODES.indexOf(next) > MODES.indexOf(mode) ? 1 : -1);
    setMode(next);
  };
  const goMode = (next: Mode) => {
    if (next === mode) return;
    showMode(next);
    sounds.tap();
  };
  const nextTheme = () =>
    update((s) => {
      const ids = ['system', ...BUILT_IN.map((t) => t.id), ...themes.map((t) => t.id)];
      return { theme: ids[(ids.indexOf(s.theme) + 1) % ids.length]!, accent: -1 };
    });
  const addNote = () => {
    const note = { ...newNote(), folder: scope.folder ?? '', tags: scope.tag ? [scope.tag] : [] };
    setNotes((all) => [note, ...all]);
    setSelected(note.id);
    setMode('Notes');
  };
  const editNote = (id: string, change: { title?: string; body?: string }) =>
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...change, updated: Date.now() } : n)));
  const removeNote = (id: string) => {
    const gone = notes.find((n) => n.id === id);
    if (gone) setTrash((t) => toss(t, [{ kind: 'note', deleted: Date.now(), note: gone }]));
    setNotes((all) => all.filter((n) => n.id !== id));
    setSelected(null);
  };
  const addTask = (text: string) => {
    const { text: clean, tags, folder, due, time, repeat, priority } = extractTask(text);
    if (!clean) return;
    const task = newTask(clean);
    if (time) allowNotifications();
    setTasks((all) => [...all, { ...task, due, time, repeat, priority, tags: tags.length ? tags : scope.tag ? [scope.tag] : [], folder: folder || (scope.folder ?? '') }]);
  };
  const organiseNote = (id: string, change: { folder?: string; tags?: string[] }) =>
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...change } : n)));
  const toggleTask = (id: string) => setTasks((all) => all.map((t) => (t.id === id ? complete(t).task : t)));
  const editTask = (id: string, change: TaskChange) => {
    const { text: clean, tags, folder, due, time, repeat, priority } = extractTask(change.text);
    if (!clean) return;
    if (time || change.time) allowNotifications();
    setTasks((all) =>
      all.map((t) => {
        if (t.id !== id) return t;
        const nextDue = due || change.due;
        const nextTime = due ? time : change.time;
        // A reminder is only re-armed when its date or time changed.
        const rearm = nextDue !== t.due || nextTime !== t.time;
        return {
          ...t,
          text: clean.slice(0, 500),
          tags: [...new Set([...t.tags, ...tags])],
          folder: folder || t.folder,
          due: nextDue,
          time: nextDue ? nextTime : '',
          repeat: nextDue ? (repeat !== 'none' ? repeat : change.repeat) : 'none',
          priority: priority || change.priority,
          reminded: rearm ? '' : t.reminded,
        };
      }),
    );
  };
  const removeTask = (id: string) => {
    const gone = tasks.find((t) => t.id === id);
    if (gone) setTrash((t) => toss(t, [{ kind: 'task', deleted: Date.now(), task: gone }]));
    setTasks((all) => all.filter((t) => t.id !== id));
  };
  const clearDone = () => {
    const now = Date.now();
    setTrash((t) => toss(t, tasks.filter((x) => x.done).map((task) => ({ kind: 'task' as const, deleted: now, task }))));
    setTasks((all) => all.filter((t) => !t.done));
  };
  const restore = (item: Trashed) => {
    if (item.kind === 'note') setNotes((all) => (all.some((n) => n.id === item.note.id) ? all : [item.note, ...all]));
    else setTasks((all) => (all.some((t) => t.id === item.task.id) ? all : [...all, item.task]));
    setTrash((t) => t.filter((x) => x !== item));
  };
  const forget = (item: Trashed) => setTrash((t) => t.filter((x) => x !== item));
  // Anything deleted more than 30 days ago is gone for good.
  useEffect(() => setTrash((t) => (purge(t).length === t.length ? t : purge(t))), [setTrash]);
  useMenuBar(tasks, settings.menuBar);
  const focusTask = () => {
    showMode('To-dos');
    setTimeout(() => document.getElementById('task-input')?.focus(), 0);
  };
  const pinNote = (id: string) => setNotes((all) => all.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  const pinTask = (id: string) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)));
  const cycleOrder = () => update((s) => ({ order: ORDERS[(ORDERS.indexOf(s.order) + 1) % ORDERS.length]! }));
  const toggleSound = () => update((s) => ({ sound: !s.sound }));

  // Check for reminders now and every 20 seconds. Each one fires once.
  const latest = useRef(tasks);
  latest.current = tasks;
  useEffect(() => {
    const check = () => {
      const due = dueReminders(latest.current);
      if (due.length === 0) return;
      due.forEach((t) => notify('Reminder', t.text));
      sounds.ring(settings.pack);
      const ids = new Set(due.map((t) => t.id));
      setTasks((all) => all.map((t) => (ids.has(t.id) ? markReminded(t) : t)));
    };
    check();
    const timer = setInterval(check, 20_000);
    return () => clearInterval(timer);
  }, [setTasks, settings.pack]);

  useShortcuts({
    t: nextTheme,
    m: toggleSound,
    n: () => showMode('Notes'),
    d: () => showMode('To-dos'),
    a: () => (mode === 'Notes' ? addNote() : focusTask()),
    p: () => (mode === 'Notes' && selected ? pinNote(selected) : undefined),
    o: cycleOrder,
    '/': () => document.getElementById('search')?.focus(),
    ',': () => setStyleOpen(true),
    f: () => setFocus(true),
    x: () => setTrashOpen(true),
    '?': () => setHelp(true),
  });

  const text = (label: string, action: () => void, title: string) => (
    <button
      className="text"
      title={title}
      onClick={() => {
        action();
        sounds.tap();
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="app">
      <header>
        <nav className="tabs chrome" aria-label="Screen">
          {MODES.map((name) => (
            <button key={name} className="text" aria-current={name === mode ? 'page' : undefined} title={`${name} (${name === 'Notes' ? 'N' : 'D'})`} onClick={() => goMode(name)}>
              {name}
            </button>
          ))}
        </nav>
        <input
          id="search"
          className="search"
          type="search"
          value={query}
          placeholder="Search (/)"
          aria-label="Search notes and tasks"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('');
              e.currentTarget.blur();
            }
          }}
        />
      </header>
      <div key={mode} className="screen" style={{ '--from': from } as React.CSSProperties}>
        {mode === 'Notes' ? (
          <NotesView scope={scope} setScope={setScope} organise={organiseNote} notes={notes} query={query} order={settings.order} cycleOrder={cycleOrder} pin={pinNote} selected={selected} select={setSelected} edit={editNote} add={addNote} remove={removeNote} />
        ) : (
          <TodosView scope={scope} setScope={setScope} openTag={(tag) => setScope({ ...scope, tag })} tasks={tasks} query={query} pin={pinTask} add={addTask} toggle={toggleTask} edit={editTask} remove={removeTask} clearDone={clearDone} />
        )}
      </div>
      <footer>
        <span className="version">v{__APP_VERSION__}</span>
        <UpdateButton />
        <nav className="chrome" aria-label="Settings">
          {text('Focus', () => setFocus(true), 'One task at a time (F)')}
          {text(trash.length ? `Trash (${trash.length})` : 'Trash', () => setTrashOpen(true), 'Deleted notes and tasks (X)')}
          {text('Style', () => setStyleOpen(true), 'Themes, accents, sounds, backup (,)')}
          {text('Theme', nextTheme, 'Next theme (T)')}
          {text(settings.sound ? 'Sound on' : 'Sound off', toggleSound, 'Clicks on or off (M)')}
          {text('?', () => setHelp(true), 'Help (?)')}
        </nav>
      </footer>
      {styleOpen && <StyleSheet settings={settings} update={update} theme={theme} themes={themes} setThemes={setThemes} notes={notes} tasks={tasks} onClose={() => setStyleOpen(false)} />}
      {trashOpen && <TrashSheet trash={trash} restore={restore} forget={forget} empty={() => setTrash([])} onClose={() => setTrashOpen(false)} />}
      {focus && <FocusView tasks={tasks} complete={toggleTask} onClose={() => setFocus(false)} />}
      {help && <HelpSheet onClose={() => setHelp(false)} />}
    </div>
  );
}
