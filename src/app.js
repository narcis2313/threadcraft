import { EXAMPLE } from './core/example.js';
import { createDraft } from './core/state.js';
import { MAX_SOURCE_LENGTH, formatPost, validateConfig } from './core/thread.js';
import { createAnalyzer } from './services/analyzer.js';
import { createExport, downloadExport, plainThread } from './services/export.js';
import { openDraftStorage } from './services/storage.js';
import { bindEvents, confirmAction } from './ui/events.js';
import {
  PAGE_SIZE, applyTheme, focusPost, getElements, quantity, renderDraftInputs, renderMetrics,
  renderThread, updatePostUsage,
} from './ui/view.js';

const ui = getElements();
const saved = openDraftStorage(() => window.localStorage);
const storageConflict = 'Saved data changed in another tab. Copy any work you want to keep, then reload to resume saving.';
let draft = saved.draft;
let page = 0;
let saveTimer;
let analysisTimer;
let analysisId = 0;
let generationId;
let generationError = '';
let workerError = '';
let configError = '';
let stats;
let threadRevision = 0;
const analyze = createAnalyzer(receiveAnalysis, analysisFailed);

function announce(message) {
  ui.feedback.textContent = message;
}

function markSaved(message = 'Drafts are saved in this browser.') {
  const status = ui['storage-status'];
  if (status.textContent !== message) status.textContent = message;
}

function flushDraft() {
  if (saveTimer === undefined) return;
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const result = saved.save(draft);
  markSaved(result === 'conflict' ? storageConflict :
    result ? 'Draft changes could not be saved in this browser.' : undefined);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushDraft, 300);
}

function storageChanged(event) {
  if (saved.observeChange(event)) markSaved(storageConflict);
}

function readConfig() {
  const config = { limit: ui.limit.valueAsNumber, position: ui.position.value, format: ui.format.value };
  try {
    validateConfig(config);
    configError = '';
    ui.limit.removeAttribute('aria-invalid');
    return config;
  } catch (error) {
    configError = error.message;
    ui.limit.setAttribute('aria-invalid', 'true');
    return null;
  }
}

function updateGenerate() {
  const error = configError || generationError || workerError;
  const generating = generationId !== undefined;
  ui['source-error'].textContent = error;
  ui['source-error'].hidden = !error;
  ui.generate.disabled = Boolean(configError || generationError || !draft.source.trim());
  if (generating) ui.generate.setAttribute('aria-disabled', 'true');
  else ui.generate.removeAttribute('aria-disabled');
  ui.generate.textContent = generating ? 'Generating…' :
    draft.posts.length ? 'Regenerate thread' : 'Generate thread';
}

function scheduleAnalysis(generate = false) {
  clearTimeout(analysisTimer);
  const id = ++analysisId;
  const config = readConfig();
  generationError = '';
  workerError = '';
  generationId = generate ? id : undefined;
  const source = draft.source;
  updateGenerate();
  if (!source) {
    stats = { characters: 0, words: 0 };
    renderMetrics(ui, { stats, estimate: config ? 0 : 'Estimate unavailable' });
    return;
  }
  if (!generate) renderMetrics(ui, { stats, estimate: config ? 'Estimating posts…' : 'Estimate unavailable' });
  const request = () => analyze({ id, source, config, generate });
  if (generate) request();
  else analysisTimer = setTimeout(request, 160);
}

function receiveAnalysis({ id, stats: measured, estimate, posts, error }) {
  if (id !== analysisId) return;
  generationId = undefined;
  stats = measured;
  generationError = error;
  renderMetrics(ui, { stats, estimate: estimate ?? 'Estimate unavailable' });
  if (posts) {
    draft.posts = posts;
    draft.edited = false;
    threadRevision += 1;
    page = 0;
    renderThread(ui, draft, page);
    scheduleSave();
    if (document.activeElement === ui.generate) ui['output-title'].focus();
    announce(`Generated ${quantity(posts.length, 'post')}.`);
  }
  updateGenerate();
}

function analysisFailed(id) {
  if (id !== analysisId) return;
  generationId = undefined;
  workerError = 'Text processing failed. Try generating again or edit the source to retry the estimate.';
  renderMetrics(ui, { stats, estimate: 'Estimate unavailable', pending: false });
  updateGenerate();
}

function sourceChanged() {
  draft.source = ui.source.value;
  stats = undefined;
  scheduleSave();
  scheduleAnalysis();
}

function checkSourcePaste(event) {
  const pastedText = event.clipboardData?.getData('text/plain').replace(/\r\n?/gu, '\n');
  if (!pastedText) return;
  const selected = ui.source.selectionEnd - ui.source.selectionStart;
  if (ui.source.value.length - selected + pastedText.length > MAX_SOURCE_LENGTH) {
    event.preventDefault();
    announce('That paste is too long. Paste a smaller section of your draft.');
  }
}

function configChanged() {
  const config = readConfig();
  ui.format.disabled = ui.position.value === 'none';
  if (config) {
    draft.config = config;
    threadRevision += 1;
    for (const card of ui['post-list'].children) updatePostUsage(card, draft, Number(card.dataset.index));
    scheduleSave();
  }
  scheduleAnalysis();
}

async function generateThread() {
  if (generationId !== undefined) return;
  if (draft.edited && !await confirmAction(ui, {
    title: 'Replace this thread?',
    detail: 'Regenerating will replace the current posts, including your edits and their order.',
    action: 'Replace and regenerate',
  })) return;
  scheduleAnalysis(true);
}

async function useExample() {
  if (draft.source === EXAMPLE) {
    ui.source.focus();
    return;
  }
  if (draft.source && !await confirmAction(ui, {
    title: 'Replace the source text?',
    detail: 'Loading the example will replace the text in the source editor. Your current posts will stay in place.',
    action: 'Load example',
  })) return;
  ui.source.value = EXAMPLE;
  sourceChanged();
  ui.source.focus();
  ui.source.setSelectionRange(0, 0);
  ui.source.scrollTop = 0;
  announce('Example loaded.');
}

function markThreadEdited() {
  draft.edited = true;
  threadRevision += 1;
  if (generationId !== undefined) {
    scheduleAnalysis();
    announce('Generation cancelled to keep your edits.');
  }
  scheduleSave();
}

function addPost() {
  draft.posts.push('');
  markThreadEdited();
  const index = draft.posts.length - 1;
  page = Math.floor(index / PAGE_SIZE);
  renderThread(ui, draft, page);
  updateGenerate();
  focusPost(ui, index);
  announce(`Post ${index + 1} added.`);
}

function editPost(index, text, card) {
  const wasOverLimit = card.classList.contains('over-limit');
  draft.posts[index] = text;
  markThreadEdited();
  updatePostUsage(card, draft, index);
  if (wasOverLimit !== card.classList.contains('over-limit')) {
    announce(`Post ${index + 1}: ${card.querySelector('.post-usage').textContent}.`);
  }
}

async function copy(text, button) {
  if (!text.trim()) {
    announce('There is no post text to copy.');
    return;
  }
  const previousRevision = threadRevision;
  try {
    await navigator.clipboard.writeText(text);
    announce('Copied to clipboard.');
    const label = button.dataset.action === 'copy' ? 'Copy' : 'Copy all';
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = label; }, 1600);
  } catch {
    if (previousRevision !== threadRevision || ui['clipboard-dialog'].open || document.querySelector('dialog[open]')) {
      announce('Clipboard access was blocked. Try copying again.');
      return;
    }
    ui['clipboard-text'].value = text;
    ui['clipboard-dialog'].showModal();
    ui['clipboard-text'].focus();
    ui['clipboard-text'].select();
    announce('Automatic copying is unavailable.');
  }
}

function postAction(action, index, button) {
  const { posts, config } = draft;
  if (action === 'copy') {
    void copy(formatPost(posts[index], index, posts.length, config), button);
    return;
  }

  let target = index;
  if (action === 'remove') {
    posts.splice(index, 1);
    target = Math.min(index, posts.length - 1);
    announce(`Post ${index + 1} removed.`);
  } else {
    target += action === 'up' ? -1 : 1;
    if (target < 0 || target >= posts.length) return;
    [posts[index], posts[target]] = [posts[target], posts[index]];
    announce(`Post ${index + 1} moved to position ${target + 1}.`);
  }
  markThreadEdited();
  page = Math.floor(Math.max(0, target) / PAGE_SIZE);
  renderThread(ui, draft, page);
  updateGenerate();
  focusPost(ui, target, action === 'remove' ? undefined : action);
}

function changePage(direction) {
  page += direction;
  renderThread(ui, draft, page);
  const button = direction > 0 ? ui.next : ui.previous;
  if (button.disabled) (direction > 0 ? ui.previous : ui.next).focus();
  announce(`Showing posts ${ui.range.textContent}.`);
}

function changeTheme() {
  draft.theme = ui.theme.value;
  applyTheme(draft.theme);
  scheduleSave();
}

async function forgetDraft() {
  if (!await confirmAction(ui, {
    title: 'Clear saved data?',
    detail: 'Your source, posts, and settings will be removed from this browser.',
    action: 'Clear saved data',
  })) return;
  const result = saved.clear();
  if (result) {
    ui.settings.close();
    markSaved(result === 'conflict' ? storageConflict :
      'Draft storage could not be cleared. Check your browser settings.');
    return;
  }
  clearTimeout(saveTimer);
  saveTimer = undefined;
  draft = createDraft();
  threadRevision += 1;
  page = 0;
  ui.settings.close();
  renderDraftInputs(ui, draft);
  renderThread(ui, draft, page);
  scheduleAnalysis();
  markSaved();
  announce('Saved draft data cleared.');
}

function exportThread(type) {
  try {
    downloadExport(createExport(type, draft.posts, draft.config));
    announce(`${type.toUpperCase()} export prepared.`);
  } catch {
    announce('The download could not be started. Try exporting again.');
  }
}

renderDraftInputs(ui, draft);
renderThread(ui, draft, page);
if (saved.error) markSaved(saved.error);
scheduleAnalysis();
bindEvents(ui, {
  source: sourceChanged, paste: checkSourcePaste, config: configChanged, generate: generateThread, example: useExample,
  add: addPost, edit: editPost, post: postAction, page: changePage, theme: changeTheme,
  copyAll: () => copy(plainThread(draft.posts, draft.config), ui['copy-all']),
  clear: forgetDraft, export: exportThread, flush: flushDraft, storageChanged,
});
