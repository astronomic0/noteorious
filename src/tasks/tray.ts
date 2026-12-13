import { useEffect } from 'react';
import { isoDate } from '../lib/dates';
import { counts, dueCount, sortTasks, type Task } from './model';

/** What the Mac menu bar shows: the number of open tasks, and the next few in the menu. */
export function menuBarState(tasks: Task[], on: boolean, today: string = isoDate(new Date())) {
  if (!on) return { title: '', lines: [] as string[] };
  const { open } = counts(tasks);
  const late = dueCount(tasks, today);
  const next = sortTasks(tasks).filter((t) => !t.done).slice(0, 3);
  const summary = [late.overdue > 0 && `${late.overdue} overdue`, late.today > 0 && `${late.today} due today`].filter(Boolean).join(', ');
  return {
    title: open === 0 ? '' : open > 99 ? '99+' : String(open),
    lines: [open === 0 ? 'Nothing to do' : `${open} ${open === 1 ? 'task' : 'tasks'} to do`, ...(summary ? [summary] : []), ...next.map((t) => `• ${t.text.length > 40 ? `${t.text.slice(0, 39)}…` : t.text}`)],
  };
}

export function useMenuBar(tasks: Task[], on: boolean) {
  const { title, lines } = menuBarState(tasks, on);
  const key = title + '|' + lines.join('|');
  useEffect(() => {
    window.desktop?.setTray({ title, lines });
    // `key` stands for title and lines.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
