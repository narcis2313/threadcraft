import { createDraft, parseDraft } from '../core/state.js';

export const STORAGE_KEY = 'threadcraft.draft.v1';

export function openDraftStorage(storage) {
  let backend;
  let current;
  let draft = createDraft();
  let error = '';
  let conflicted = false;
  try {
    backend = storage();
    current = backend.getItem(STORAGE_KEY);
  } catch {
    error = 'Browser storage is unavailable. Draft changes may not be saved.';
  }
  if (typeof current === 'string') {
    try {
      draft = parseDraft(current);
    } catch {
      error = 'The saved draft could not be read. A new draft is open.';
    }
  }

  function write(nextDraft) {
    if (conflicted) return 'conflict';
    if (current === undefined) return 'unavailable';
    try {
      if (backend.getItem(STORAGE_KEY) !== current) {
        conflicted = true;
        return 'conflict';
      }
      const next = nextDraft === null ? null : JSON.stringify({ version: 1, ...nextDraft });
      if (next === null) backend.removeItem(STORAGE_KEY);
      else backend.setItem(STORAGE_KEY, next);
      current = next;
      return '';
    } catch {
      return 'unavailable';
    }
  }

  return {
    draft,
    error,
    save: write,
    clear: () => write(null),
    observeChange({ key, storageArea }) {
      if (storageArea !== backend || (key !== null && key !== STORAGE_KEY) || conflicted) return false;
      conflicted = true;
      return true;
    },
  };
}
