import type { Task } from '../tasks/model';
import { sortNotes, noteTitle, type Note } from './model';

/** Everything as one Markdown document: notes first, then tasks as a checklist. */
export function toMarkdown(notes: Note[], tasks: Task[]): string {
  const parts: string[] = [];
  for (const n of sortNotes(notes)) {
    const meta = [n.folder && `Folder: ${n.folder}`, n.tags.length && `Tags: ${n.tags.map((t) => `#${t}`).join(' ')}`].filter(Boolean).join(' · ');
    parts.push([`# ${noteTitle(n)}`, meta, n.title.trim() ? n.body : n.body.split('\n').slice(1).join('\n')].filter((x) => x !== '').join('\n\n').trim());
  }
  if (tasks.length) {
    const lines = tasks.map((t) => {
      const extra = [t.due && `due ${t.due}${t.time ? ` ${t.time}` : ''}`, t.repeat !== 'none' && `repeats ${t.repeat}`, t.folder && `@${t.folder}`, ...t.tags.map((x) => `#${x}`)].filter(Boolean).join(', ');
      return `- [${t.done ? 'x' : ' '}] ${t.text}${extra ? ` (${extra})` : ''}`;
    });
    parts.push(`# To-dos\n\n${lines.join('\n')}`);
  }
  return parts.join('\n\n---\n\n') + '\n';
}
