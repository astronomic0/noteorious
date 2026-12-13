import { useEffect, useState } from 'react';
import { ACCENTS } from './lib/settings';
import { setSound, sounds } from './lib/sound';
import { useDark } from './lib/useDark';
import { usePersisted } from './lib/usePersisted';
import { useSettings } from './lib/useSettings';
import { BUILT_IN, isDark, parseThemes, resolveTheme, textOn } from './theme/themes';
import { HelpSheet } from './ui/HelpSheet';
import { useShortcuts } from './ui/useShortcuts';
import { UpdateButton } from './UpdateButton';
import { TodosView } from './tasks/TodosView';
import { extractTask, newTask, parseTasks, toggle } from './tasks/model';
import { NotesView } from './notes/NotesView';
import { NO_SCOPE, type Scope } from './lib/organize';
import { newNote, ORDERS, parseNotes } from './notes/model';

const MODES = ['Notes', 'To-dos'] as const;
type Mode = (typeof MODES)[number];

export function App() {
  const [settings, update] = useSettings();
  const systemDark = useDark();
  const [themes] = usePersisted('themes', parseThemes);
  const [mode, setMode] = useState<Mode>('Notes');
  const [from, setFrom] = useState(1);
  const [help, setHelp] = useState(false);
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
    setNotes((all) => all.filter((n) => n.id !== id));
    setSelected(null);
  };
  const addTask = (text: string) => {
    const { text: clean, tags, folder, due, priority } = extractTask(text);
    if (!clean) return;
    const task = newTask(clean);
    setTasks((all) => [...all, { ...task, due, priority, tags: tags.length ? tags : scope.tag ? [scope.tag] : [], folder: folder || (scope.folder ?? '') }]);
  };
  const organiseNote = (id: string, change: { folder?: string; tags?: string[] }) =>
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...change } : n)));
  const toggleTask = (id: string) => setTasks((all) => all.map((t) => (t.id === id ? toggle(t) : t)));
  const editTask = (id: string, change: { text: string; due: string; priority: 0 | 1 | 2 | 3 }) => {
    const { text: clean, tags, folder, due, priority } = extractTask(change.text);
    if (!clean) return;
    setTasks((all) =>
      all.map((t) =>
        t.id === id
          ? { ...t, text: clean.slice(0, 500), tags: [...new Set([...t.tags, ...tags])], folder: folder || t.folder, due: due || change.due, priority: priority || change.priority }
          : t,
      ),
    );
  };
  const removeTask = (id: string) => setTasks((all) => all.filter((t) => t.id !== id));
  const clearDone = () => setTasks((all) => all.filter((t) => !t.done));
  const focusTask = () => {
    showMode('To-dos');
    setTimeout(() => document.getElementById('task-input')?.focus(), 0);
  };
  const pinNote = (id: string) => setNotes((all) => all.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  const pinTask = (id: string) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t)));
  const cycleOrder = () => update((s) => ({ order: ORDERS[(ORDERS.indexOf(s.order) + 1) % ORDERS.length]! }));
  const toggleSound = () => update((s) => ({ sound: !s.sound }));

  useShortcuts({
    t: nextTheme,
    m: toggleSound,
    n: () => showMode('Notes'),
    d: () => showMode('To-dos'),
    a: () => (mode === 'Notes' ? addNote() : focusTask()),
    p: () => (mode === 'Notes' && selected ? pinNote(selected) : undefined),
    o: cycleOrder,
    '/': () => document.getElementById('search')?.focus(),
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
          {text('Theme', nextTheme, 'Next theme (T)')}
          {text(settings.sound ? 'Sound on' : 'Sound off', toggleSound, 'Clicks on or off (M)')}
          {text('?', () => setHelp(true), 'Help (?)')}
        </nav>
      </footer>
      {help && <HelpSheet onClose={() => setHelp(false)} />}
    </div>
  );
}
