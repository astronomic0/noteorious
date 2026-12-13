import { sounds } from '../lib/sound';
import { collect, NO_SCOPE, type Scope } from '../lib/organize';

interface Props {
  items: { folder: string; tags: string[] }[];
  scope: Scope;
  setScope: (scope: Scope) => void;
}

/** Folder and tag filters for whatever is on screen. Hidden until something has a folder or tag. */
export function ScopeBar({ items, scope, setScope }: Props) {
  const { folders, tags } = collect(items);
  if (folders.length + tags.length === 0 && scope === NO_SCOPE) return null;
  const pick = (next: Scope) => {
    setScope(next);
    sounds.tap();
  };
  return (
    <div className="scope" role="group" aria-label="Folders and tags">
      <button className={`chip${scope.folder === null && scope.tag === null ? ' active' : ''}`} onClick={() => pick(NO_SCOPE)}>
        Everything
      </button>
      {folders.map(([name, n]) => (
        <button key={`f-${name}`} className={`chip${scope.folder === name ? ' active' : ''}`} aria-pressed={scope.folder === name} onClick={() => pick({ ...scope, folder: scope.folder === name ? null : name })}>
          {name} <small>{n}</small>
        </button>
      ))}
      {tags.map(([name, n]) => (
        <button key={`t-${name}`} className={`chip tag${scope.tag === name ? ' active' : ''}`} aria-pressed={scope.tag === name} onClick={() => pick({ ...scope, tag: scope.tag === name ? null : name })}>
          #{name} <small>{n}</small>
        </button>
      ))}
    </div>
  );
}
