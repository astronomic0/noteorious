import { useEffect, useState } from 'react';
import { describeDue, formatTime } from '../lib/dates';
import { sounds } from '../lib/sound';
import { sortTasks, type Task } from './model';

interface Props {
  tasks: Task[];
  complete: (id: string) => void;
  onClose: () => void;
}

/** One task at a time, as large as it will go. */
export function FocusView({ tasks, complete, onClose }: Props) {
  const queue = sortTasks(tasks).filter((t) => !t.done);
  const [skipped, setSkipped] = useState(0);
  const task = queue.length ? queue[skipped % queue.length]! : null;

  const done = () => {
    if (!task) return;
    complete(task.id);
    sounds.press();
  };
  const skip = () => {
    setSkipped((n) => n + 1);
    sounds.tap();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape' || e.key.toLowerCase() === 'f') onClose();
      else if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement).tagName !== 'BUTTON') {
        e.preventDefault();
        done();
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 's') skip();
    };
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  });

  const due = task?.due ? describeDue(task.due) : null;
  return (
    <div className="focus" role="dialog" aria-label="Focus">
      {task ? (
        <>
          <p className="sub">{queue.length === 1 ? 'Last one' : `${queue.length} to go`}</p>
          <h1 key={task.id} className="focus-task">{task.text}</h1>
          {due && <p className={`focus-due ${due.state}`}>{due.label}{task.time ? ` ${formatTime(task.time)}` : ''}</p>}
          <div className="focus-actions">
            <button className="pill" onClick={done}>{task.repeat !== 'none' ? 'Done (comes back)' : 'Done'}</button>
            {queue.length > 1 && <button className="text" onClick={skip} title="Skip for now (→)">Skip</button>}
            <button className="text" onClick={onClose} title="Leave focus (Esc)">Leave</button>
          </div>
          <p className="sub">Space marks it done · → skips · Esc leaves</p>
        </>
      ) : (
        <>
          <h1 className="focus-task">All done</h1>
          <div className="focus-actions">
            <button className="pill" autoFocus onClick={onClose}>Leave</button>
          </div>
        </>
      )}
    </div>
  );
}
