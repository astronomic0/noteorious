import { useEffect } from 'react';
import { KEEP_DAYS, idOf, labelOf, type Trashed } from '../lib/trash';
import { sounds } from '../lib/sound';
import { ago } from '../notes/model';

interface Props {
  trash: Trashed[];
  restore: (item: Trashed) => void;
  forget: (item: Trashed) => void;
  empty: () => void;
  onClose: () => void;
}

export function TrashSheet({ trash, restore, forget, empty, onClose }: Props) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', down);
    return () => removeEventListener('keydown', down);
  }, [onClose]);
  const items = [...trash].reverse();
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Trash">
        <div className="sheet-head">
          <h2>Trash</h2>
          <button className="pill" autoFocus onClick={onClose}>
            Done
          </button>
        </div>
        <p className="sub left">Deleted notes and tasks are kept for {KEEP_DAYS} days.</p>
        {items.length === 0 ? (
          <p className="sub">Nothing in the trash.</p>
        ) : (
          <ul className="trash">
            {items.map((t) => (
              <li key={`${t.kind}-${idOf(t)}-${t.deleted}`}>
                <span>
                  <strong>{labelOf(t)}</strong>
                  <em>
                    {t.kind === 'note' ? 'Note' : 'Task'} · deleted {ago(t.deleted)}
                  </em>
                </span>
                <button className="chip" onClick={() => { restore(t); sounds.press(); }}>Restore</button>
                <button className="chip" onClick={() => { forget(t); sounds.release(); }} aria-label={`Delete “${labelOf(t)}” forever`}>Delete forever</button>
              </li>
            ))}
          </ul>
        )}
        {items.length > 0 && (
          <div className="chips left">
            <button className="chip" onClick={() => { if (confirm('Delete everything in the trash for good?')) empty(); }}>Empty trash</button>
          </div>
        )}
      </div>
    </div>
  );
}
