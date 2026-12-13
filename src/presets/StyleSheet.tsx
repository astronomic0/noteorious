import { useEffect, useRef, useState } from 'react';
import { toMarkdown } from '../notes/export';
import type { Note } from '../notes/model';
import type { Task } from '../tasks/model';
import { ACCENTS, PACKS, type Settings } from '../lib/settings';
import { sounds } from '../lib/sound';
import { BUILT_IN, COLOR_NAMES, contrast, type Theme } from '../theme/themes';
import { importEntries, makeBackup, readBackup } from './backup';

const TITLE = { mechanical: 'Mechanical', arcade: 'Arcade', soft: 'Soft' };

interface Props {
  settings: Settings;
  update: (change: (s: Settings) => Partial<Settings>) => void;
  theme: Theme;
  themes: Theme[];
  setThemes: (change: (list: Theme[]) => Theme[]) => void;
  notes: Note[];
  tasks: Task[];
  onClose: () => void;
}

function save(name: string, type: string, text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function StyleSheet({ settings, update, theme, themes, setThemes, notes, tasks, onClose }: Props) {
  const [message, setMessage] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const editing = themes.find((t) => t.id === settings.theme);

  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose]);

  const chip = (active: boolean, label: string, action: () => void, key = label) => (
    <button
      key={key}
      className={active ? 'chip active' : 'chip'}
      aria-pressed={active}
      onClick={() => {
        action();
        sounds.tap();
      }}
    >
      {label}
    </button>
  );

  const choose = (id: string) => {
    update(() => ({ theme: id, accent: -1 }));
    sounds.press();
  };
  const swatch = (t: Theme) => (
    <button key={t.id} className="swatch" aria-pressed={settings.theme === t.id} onClick={() => choose(t.id)} style={{ background: t.bg, color: t.ink }}>
      <span style={{ background: t.accent }} />
      {t.name}
    </button>
  );
  const makeCustom = () => {
    const id = `custom-${Date.now().toString(36)}`;
    setThemes((list) => [...list, { ...theme, id, name: `My theme ${list.length + 1}` }]);
    update(() => ({ theme: id, accent: -1 }));
  };
  const editTheme = (change: Partial<Theme>) => setThemes((list) => list.map((t) => (t.id === editing!.id ? { ...t, ...change } : t)));

  const upload = async (chosen: File) => {
    try {
      if (chosen.size > 20_000_000) throw new Error('That file is too big to be a backup.');
      const entries = importEntries(readBackup(await chosen.text()), (k) => localStorage.getItem(k));
      if (!confirm('Add the notes and tasks in this file to yours, and replace your settings and themes with the ones in it? Items with the same id are replaced by the file’s.')) return;
      for (const [key, value] of entries) localStorage.setItem(key, value);
      location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not import that file.');
    }
  };

  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Style">
        <div className="sheet-head">
          <h2>Style</h2>
          <button className="pill" autoFocus onClick={onClose}>
            Done
          </button>
        </div>

        <h3>Theme</h3>
        <div className="swatches">
          <button className="swatch auto" aria-pressed={settings.theme === 'system'} onClick={() => choose('system')}>
            <span />
            Auto
          </button>
          {[...BUILT_IN, ...themes].map(swatch)}
        </div>
        <div className="chips left">{chip(false, '+ Make my own from this', makeCustom)}</div>

        {editing && (
          <div className="colors">
            <input className="name" aria-label="Theme name" maxLength={24} value={editing.name} onChange={(e) => editTheme({ name: e.target.value })} />
            {COLOR_NAMES.map(({ key, label }) => (
              <label key={key}>
                <input type="color" value={editing[key]} onChange={(e) => editTheme({ [key]: e.target.value })} />
                {label}
              </label>
            ))}
            {contrast(editing.ink, editing.bg) < 3 && <p className="warn">The text will be hard to read on this background.</p>}
            <div className="chips left">
              {chip(false, 'Delete theme', () => {
                setThemes((list) => list.filter((t) => t.id !== editing.id));
                update(() => ({ theme: 'system' }));
              })}
            </div>
          </div>
        )}

        <h3>Accent</h3>
        <div className="chips left">
          {chip(settings.accent === -1, 'Theme’s own', () => update(() => ({ accent: -1 })))}
          {ACCENTS.map((a, i) => (
            <button
              key={a.name}
              className={settings.accent === i ? 'chip active' : 'chip'}
              aria-pressed={settings.accent === i}
              onClick={() => {
                update(() => ({ accent: i }));
                sounds.tap();
              }}
            >
              <i className="dot-color" style={{ background: a.color }} /> {a.name}
            </button>
          ))}
        </div>

        <h3>Sounds</h3>
        <div className="chips left">
          {PACKS.map((p) =>
            chip(settings.pack === p, TITLE[p], () => {
              update(() => ({ pack: p }));
              sounds.ring(p);
            }),
          )}
          {chip(settings.sound, 'Clicks', () => update((s) => ({ sound: !s.sound })))}
        </div>

        {window.desktop && (
          <>
            <h3>Menu bar</h3>
            <div className="chips left">{chip(settings.menuBar, 'Open task count in the menu bar', () => update((s) => ({ menuBar: !s.menuBar })))}</div>
          </>
        )}

        <h3>Backup and export</h3>
        <p className="sub left">Your notes and tasks live only on this device. A backup file holds your notes, tasks, themes and settings.</p>
        <div className="chips left">
          {chip(false, 'Back up to a file', () => save('noteorious-backup.json', 'application/json', makeBackup((k) => localStorage.getItem(k))))}
          {chip(false, 'Restore from a file', () => file.current!.click())}
          {chip(false, 'Export as Markdown', () => save('noteorious.md', 'text/markdown', toMarkdown(notes, tasks)))}
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              if (chosen) void upload(chosen);
            }}
          />
        </div>
        {message && (
          <p className="warn" role="alert">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
