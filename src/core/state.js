import { DEFAULT_CONFIG, MAX_SOURCE_LENGTH, validateConfig } from './thread.js';

export const THEMES = ['system', 'light', 'dark'];

export function createDraft() {
  return { source: '', posts: [], config: { ...DEFAULT_CONFIG }, theme: 'system', edited: false };
}

export function parseDraft(value) {
  const draft = JSON.parse(value);
  if (draft?.version !== 1 ||
    typeof draft.source !== 'string' || draft.source.length > MAX_SOURCE_LENGTH ||
    !Array.isArray(draft.posts) || !draft.posts.every((post) => typeof post === 'string') ||
    !THEMES.includes(draft.theme) || typeof draft.edited !== 'boolean' || !draft.config) {
    throw new TypeError('Invalid saved draft.');
  }
  validateConfig(draft.config);
  const { source, posts, config: { limit, position, format }, theme, edited } = draft;
  return { source, posts, config: { limit, position, format }, theme, edited };
}
