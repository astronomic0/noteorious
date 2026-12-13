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

const MODES = ['Notes', 'To-dos'] as const;
type Mode = (typeof MODES)[number];

export function App() {
  const [settings, update] = useSettings();
  const systemDark = useDark();
  const [themes] = usePersisted('themes', parseThemes);
  const [mode, setMode] = useState<Mode>('Notes');
  const [from, setFrom] = useState(1);
  const [help, setHelp] = useState(false);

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
  const toggleSound = () => update((s) => ({ sound: !s.sound }));

  useShortcuts({
    t: nextTheme,
    m: toggleSound,
    n: () => showMode('Notes'),
    d: () => showMode('To-dos'),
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
      </header>
      <div key={mode} className="screen" style={{ '--from': from } as React.CSSProperties}>
        <main>
          <div className="stage">
            <div className="big empty" style={{ '--length': 5 } as React.CSSProperties}>
              {mode === 'Notes' ? 'Notes' : 'To-dos'}
            </div>
            <p className="sub">Nothing here yet.</p>
          </div>
        </main>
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
