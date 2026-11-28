import { countCharacters } from '../core/count.js';
import { formatPost, numberingOverhead, postLabel } from '../core/thread.js';

export const PAGE_SIZE = 30;
const number = new Intl.NumberFormat();

export function quantity(count, singular, plural = `${singular}s`) {
  return `${number.format(count)} ${count === 1 ? singular : plural}`;
}

export function getElements() {
  const ids = [
    'source', 'characters', 'words', 'estimate', 'limit', 'position', 'format', 'generate',
    'source-error', 'example', 'output-title', 'posts-count', 'post-list', 'post-template', 'copy-all',
    'export-open', 'add', 'empty', 'pagination', 'previous', 'range', 'next',
    'settings-open', 'settings', 'theme', 'clear-open', 'confirm', 'confirm-title',
    'confirm-detail', 'confirm-action', 'export-dialog', 'clipboard-dialog', 'clipboard-text',
    'feedback', 'storage-status',
  ];
  return Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));
}

export function applyTheme(theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

export function renderDraftInputs(ui, { source, config, theme }) {
  ui.source.value = source;
  ui.limit.value = config.limit;
  ui.position.value = config.position;
  ui.format.value = config.format;
  ui.format.disabled = config.position === 'none';
  ui.theme.value = theme;
  applyTheme(theme);
}

export function renderMetrics(ui, { stats, estimate, pending = true }) {
  ui.characters.textContent = stats ? quantity(stats.characters, 'character') :
    pending ? 'Counting characters…' : 'Character count unavailable';
  ui.words.textContent = stats ? quantity(stats.words, 'word') :
    pending ? 'Counting words…' : 'Word count unavailable';
  ui.estimate.textContent = typeof estimate === 'number' ? quantity(estimate, 'estimated post') : estimate;
}

export function updatePostUsage(card, draft, index) {
  const { config, posts } = draft;
  const text = posts[index];
  const length = text.trim() ? countCharacters(formatPost(text, index, posts.length, config)) :
    countCharacters(text) + numberingOverhead(index, posts.length, config);
  const remaining = config.limit - length;
  const usage = card.querySelector('.post-usage');
  const label = card.querySelector('.post-numbering');
  const editor = card.querySelector('textarea');
  usage.textContent = `${number.format(length)} / ${number.format(config.limit)} · ` +
    (remaining >= 0 ? `${number.format(remaining)} left` : `${number.format(-remaining)} over limit`);
  card.classList.toggle('over-limit', remaining < 0);
  if (remaining < 0) editor.setAttribute('aria-invalid', 'true');
  else editor.removeAttribute('aria-invalid');
  card.querySelector('progress').value = Math.min(100, 100 * length / config.limit);
  label.hidden = config.position === 'none';
  if (!label.hidden) {
    const position = config.position === 'prefix' ? 'Beginning' : 'End';
    label.textContent = `${position} numbering: ${postLabel(index, posts.length, config.format)}`;
    if (config.position === 'prefix' && label.nextElementSibling !== editor) editor.before(label);
    if (config.position === 'suffix' && label.previousElementSibling !== editor) editor.after(label);
  }
}

function renderPost(template, draft, index) {
  const card = template.content.firstElementChild.cloneNode(true);
  const postNumber = number.format(index + 1);
  const title = card.querySelector('.post-title');
  const usage = card.querySelector('.post-usage');
  const text = card.querySelector('.post-text');
  card.dataset.index = index;
  title.textContent = `Post ${postNumber}`;
  title.id = `post-title-${index}`;
  usage.id = `post-usage-${index}`;
  text.setAttribute('aria-labelledby', title.id);
  text.setAttribute('aria-describedby', usage.id);
  text.value = draft.posts[index];

  const actions = { copy: 'Copy', up: 'Move up', down: 'Move down', remove: 'Remove' };
  for (const button of card.querySelectorAll('button[data-action]')) {
    const action = button.dataset.action;
    button.setAttribute('aria-label', `${actions[action]} post ${postNumber}`);
    if (action === 'up') button.disabled = index === 0;
    if (action === 'down') button.disabled = index === draft.posts.length - 1;
  }
  updatePostUsage(card, draft, index);
  return card;
}

export function renderThread(ui, draft, page) {
  const total = draft.posts.length;
  const start = page * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, total);
  const list = document.createDocumentFragment();
  for (let index = start; index < end; index += 1) {
    list.append(renderPost(ui['post-template'], draft, index));
  }
  ui['post-list'].replaceChildren(list);
  ui['posts-count'].textContent = quantity(total, 'post');
  ui.empty.hidden = total > 0;
  ui['copy-all'].disabled = total === 0;
  ui['export-open'].disabled = total === 0;
  ui.pagination.hidden = total <= PAGE_SIZE;
  ui.previous.disabled = start === 0;
  ui.next.disabled = end >= total;
  ui.range.textContent = `${number.format(start + 1)}–${number.format(end)} of ${number.format(total)}`;
}

export function focusPost(ui, index, action) {
  const post = ui['post-list'].querySelector(`[data-index="${index}"]`);
  const button = action ? post?.querySelector(`[data-action="${action}"]`) : null;
  if (button && !button.disabled) button.focus();
  else if (post) post.querySelector('textarea').focus();
  else ui.add.focus();
}
