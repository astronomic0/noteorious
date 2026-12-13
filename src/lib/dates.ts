// Dates are kept as "YYYY-MM-DD" text in local time, so a due date never shifts with the time zone.

const pad = (n: number) => String(n).padStart(2, '0');

export const isoDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** True for a real calendar date in "YYYY-MM-DD" form. */
export function isIso(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = fromIso(value);
  return isoDate(d) === value;
}

export const fromIso = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};

export function addDays(iso: string, days: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/**
 * Reads a due date typed after ^: today, tomorrow, a weekday (the next one),
 * +3 (days from now), 2026-12-25, or 12/25 (the next 25 December). Empty if it is none of those.
 */
export function parseDue(word: string, now: Date = new Date()): string {
  const w = word.toLowerCase();
  const today = isoDate(now);
  if (w === 'today' || w === 'tod') return today;
  if (w === 'tomorrow' || w === 'tom') return addDays(today, 1);
  let m: RegExpExecArray | null;
  if ((m = /^\+(\d{1,3})d?$/.exec(w))) return addDays(today, Number(m[1]));
  const day = WEEKDAYS.findIndex((d) => w.length >= 3 && (w === d || (w.startsWith(d) && 'sunday monday tuesday wednesday thursday friday saturday'.includes(w))));
  if (day >= 0) {
    const ahead = ((day - now.getDay() + 7) % 7) || 7;
    return addDays(today, ahead);
  }
  if (isIso(w)) return w;
  if ((m = /^(\d{1,2})\/(\d{1,2})$/.exec(w))) {
    const month = Number(m[1]);
    const date = Number(m[2]);
    for (const year of [now.getFullYear(), now.getFullYear() + 1]) {
      const iso = `${year}-${pad(month)}-${pad(date)}`;
      if (isIso(iso) && iso >= today) return iso;
    }
  }
  return '';
}

export function addMonths(iso: string, months: number): string {
  const d = fromIso(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  // 31 January plus a month is the end of February, not March.
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return isoDate(d);
}

export const REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as const;
export type Repeat = (typeof REPEATS)[number];

const isWeekend = (iso: string) => [0, 6].includes(fromIso(iso).getDay());

/** The first occurrence after both the old due date and today, so a task left for weeks does not pile up. */
export function nextDue(due: string, repeat: Repeat, today: string): string {
  if (repeat === 'none') return due;
  const from = due && due > today ? due : due || today;
  let next = from;
  for (let step = 1; step <= 4000; step++) {
    if (repeat === 'daily') next = addDays(from, step);
    else if (repeat === 'weekly') next = addDays(from, 7 * step);
    else if (repeat === 'monthly') next = addMonths(from, step);
    else if (repeat === 'yearly') next = addMonths(from, 12 * step);
    else {
      next = addDays(next, 1);
      while (isWeekend(next)) next = addDays(next, 1);
    }
    if (next > today) return next;
  }
  return next;
}

/** Reads "3pm", "3:30pm", "15:00" or "9am" as "HH:MM". Empty if it is not a time. */
export function parseTime(word: string): string {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(word.trim());
  if (!m) return '';
  let hours = Number(m[1]);
  const minutes = Number(m[2] ?? 0);
  const suffix = m[3]?.toLowerCase();
  if (minutes > 59) return '';
  if (suffix) {
    if (hours < 1 || hours > 12) return '';
    hours = (hours % 12) + (suffix === 'pm' ? 12 : 0);
  } else if (hours > 23 || (!m[2] && !suffix)) {
    return '';
  }
  return `${pad(hours)}:${pad(minutes)}`;
}

export const isTime = (value: unknown): value is string => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** The moment a due date and time fall on, in local time. */
export const momentOf = (due: string, time: string): Date => {
  const d = fromIso(due);
  const [h, m] = time.split(':').map(Number) as [number, number];
  d.setHours(h, m, 0, 0);
  return d;
};

export const formatTime = (time: string): string => momentOf('2000-01-01', time).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export type DueState = 'overdue' | 'today' | 'soon' | 'later';

/** A short label for a due date and how urgent it is. */
export function describeDue(iso: string, now: Date = new Date()): { label: string; state: DueState } {
  const today = isoDate(now);
  const d = fromIso(iso);
  const short = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
  if (iso < today) return { label: `Overdue · ${short}`, state: 'overdue' };
  if (iso === today) return { label: 'Today', state: 'today' };
  if (iso === addDays(today, 1)) return { label: 'Tomorrow', state: 'soon' };
  if (iso <= addDays(today, 6)) return { label: d.toLocaleDateString(undefined, { weekday: 'short' }), state: 'soon' };
  return { label: short, state: 'later' };
}
