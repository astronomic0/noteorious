export const MAX_TAGS = 20;
const MAX_TAG = 30;
const MAX_FOLDER = 40;

/** "#Home Office" -> "home-office". Empty if nothing usable is left. */
export function normalizeTag(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^#+/, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_-]/gu, '')
    .slice(0, MAX_TAG);
}

export const normalizeFolder = (raw: unknown): string => (typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ').slice(0, MAX_FOLDER) : '');

/** Reads a saved list of tags: unique, cleaned, and limited. */
export function parseTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const tags: string[] = [];
  for (const item of raw) {
    const tag = typeof item === 'string' ? normalizeTag(item) : '';
    if (tag && !tags.includes(tag)) tags.push(tag);
    if (tags.length >= MAX_TAGS) break;
  }
  return tags;
}

/** "home, work #later" -> ["home", "work", "later"]. */
export const tagsFromInput = (input: string): string[] => parseTags(input.split(/[,\s]+/));

/** Pulls #tags and one @folder out of a line of text: "Buy milk #home @errands". */
export function extractTokens(text: string): { text: string; tags: string[]; folder: string } {
  const tags: string[] = [];
  let folder = '';
  const rest = text.replace(/(^|\s)([#@])([\p{L}\p{N}_-]+)(?=\s|$)/gu, (_, space: string, mark: string, word: string) => {
    if (mark === '#') tags.push(word);
    else folder = word;
    return space;
  });
  return { text: rest.replace(/\s+/g, ' ').trim(), tags: parseTags(tags), folder: normalizeFolder(folder) };
}

export interface Scope {
  folder: string | null;
  tag: string | null;
}
export const NO_SCOPE: Scope = { folder: null, tag: null };

interface Organised {
  folder: string;
  tags: string[];
}

export const inScope = (item: Organised, scope: Scope): boolean =>
  (scope.folder === null || item.folder === scope.folder) && (scope.tag === null || item.tags.includes(scope.tag));

/** Every folder and tag in use, with how many items use each, most used first. */
export function collect(items: Organised[]): { folders: [string, number][]; tags: [string, number][] } {
  const folders = new Map<string, number>();
  const tags = new Map<string, number>();
  for (const item of items) {
    if (item.folder) folders.set(item.folder, (folders.get(item.folder) ?? 0) + 1);
    for (const tag of item.tags) tags.set(tag, (tags.get(tag) ?? 0) + 1);
  }
  const rank = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { folders: rank(folders), tags: rank(tags) };
}
