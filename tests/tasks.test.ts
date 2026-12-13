import { describe, expect, it } from 'vitest';
import { counts, filterTasks, newTask, parseTasks, sortTasks, toggle } from '../src/tasks/model';

describe('parseTasks', () => {
  it('copes with anything and drops empty or duplicate tasks', () => {
    expect(parseTasks(null)).toEqual([]);
    expect(parseTasks([7, { id: 'a', text: '  ' }, { id: 'b', text: 'x', done: true, created: 3 }, { id: 'b', text: 'dup' }])).toEqual([
      { id: 'b', text: 'x', done: true, pinned: false, folder: '', tags: [], created: 3, doneAt: 3 },
    ]);
  });
});

describe('tasks', () => {
  const a = { ...newTask('a', 1), id: 'a' };
  const b = { ...newTask('b', 2), id: 'b' };
  const c = toggle({ ...newTask('c', 3), id: 'c' }, 50);
  it('toggles and records when', () => {
    expect(c).toMatchObject({ done: true, doneAt: 50 });
    expect(toggle(c)).toMatchObject({ done: false, doneAt: 0 });
  });
  it('sorts open first in the order added, then done', () => {
    expect(sortTasks([c, b, a]).map((t) => t.id)).toEqual(['a', 'b', 'c']);
  });
  it('filters and counts', () => {
    expect(filterTasks([a, b, c], 'Done').map((t) => t.id)).toEqual(['c']);
    expect(filterTasks([a, b, c], 'Open')).toHaveLength(2);
    expect(counts([a, b, c])).toEqual({ open: 2, done: 1 });
  });
});

describe('pinned tasks', () => {
  it('sit above other open tasks but below nothing else', () => {
    const a = { ...newTask('a', 1), id: 'a' };
    const b = { ...newTask('b', 2), id: 'b', pinned: true };
    expect(sortTasks([a, b]).map((t) => t.id)).toEqual(['b', 'a']);
  });
});
