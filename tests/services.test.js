import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraft } from '../src/core/state.js';
import { createExport } from '../src/services/export.js';
import { STORAGE_KEY, openDraftStorage } from '../src/services/storage.js';

const config = { limit: 24, position: 'prefix', format: 'parentheses' };

test('plain-text export follows the current post order and numbering', () => {
  const result = createExport('txt', ['Edited second', 'First'], config);
  assert.deepEqual(result, {
    body: '(1/2) Edited second\n\n(2/2) First', mime: 'text/plain', extension: 'txt',
  });
});

test('Markdown export fences user text including raw HTML and literal backticks', () => {
  const text = 'Four ticks: ````\n<script>alert(1)</script>';
  const { body } = createExport('md', [text], config);
  const fence = '`````';
  assert.equal(body, `# Thread\n\n## Post 1\n\n${fence}text\n(1/1) ${text}\n${fence}`);
});

test('JSON export preserves raw and numbered text, order, configuration, and grapheme counts', () => {
  const { body } = createExport('json', ['🌱', 'Edited'], config);
  assert.deepEqual(JSON.parse(body), {
    version: 1, config,
    posts: [
      { number: 1, content: '🌱', text: '(1/2) 🌱', characters: 7 },
      { number: 2, content: 'Edited', text: '(2/2) Edited', characters: 12 },
    ],
  });
  assert.throws(() => createExport('html', [], config), /Unsupported/u);
});

function createStorage() {
  const data = new Map();
  const backend = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
  return () => backend;
}

test('drafts round-trip and clearing removes only the ThreadCraft record', () => {
  const storage = createStorage();
  const draft = { source: 'Original', posts: ['Edited'], config, theme: 'dark', edited: true };
  storage().setItem('another-app', 'keep');
  const session = openDraftStorage(storage);
  assert.equal(session.save(draft), '');
  assert.deepEqual(openDraftStorage(storage).draft, draft);
  assert.equal(session.clear(), '');
  assert.deepEqual(openDraftStorage(storage).draft, createDraft());
  assert.equal(storage().getItem('another-app'), 'keep');
});

test('missing, corrupt, and invalid persisted drafts open safely', () => {
  const storage = createStorage();
  assert.deepEqual(openDraftStorage(storage).draft, createDraft());
  assert.equal(openDraftStorage(storage).error, '');
  for (const value of ['{broken', 'null', '{"version":1,"posts":[{"bad":true}]}']) {
    storage().setItem(STORAGE_KEY, value);
    const result = openDraftStorage(storage);
    assert.deepEqual(result.draft, createDraft());
    assert.match(result.error, /could not be read/u);
  }
});

test('storage permission and quota failures remain recoverable', () => {
  const blocked = () => { throw new Error('Storage disabled'); };
  const session = openDraftStorage(blocked);
  assert.match(session.error, /unavailable/u);
  assert.equal(session.clear(), 'unavailable');
  assert.equal(session.save(createDraft()), 'unavailable');
  const storage = createStorage();
  const setItem = storage().setItem;
  storage().setItem = () => { throw new Error('Quota exceeded'); };
  const limited = openDraftStorage(storage);
  assert.equal(limited.save(createDraft()), 'unavailable');
  storage().setItem = setItem;
  assert.equal(limited.save(createDraft()), '');
});

test('stale tabs preserve a changed draft and cannot restore a cleared draft', () => {
  const storage = createStorage();
  const owner = openDraftStorage(storage);
  const first = { ...createDraft(), source: 'First' };
  const second = { ...first, source: 'Second' };
  assert.equal(owner.save(first), '');
  const stale = openDraftStorage(storage);
  assert.equal(owner.save(second), '');
  assert.equal(stale.clear(), 'conflict');
  assert.deepEqual(openDraftStorage(storage).draft, second);
  const reader = openDraftStorage(storage);
  assert.equal(owner.clear(), '');
  assert.equal(reader.save(second), 'conflict');
  assert.equal(storage().getItem(STORAGE_KEY), null);
});

test('observed changes prevent stale writes even when the record returns to its original value', () => {
  const storage = createStorage();
  const owner = openDraftStorage(storage);
  const stale = openDraftStorage(storage);
  assert.equal(stale.observeChange({ key: 'another-app', storageArea: storage() }), false);
  assert.equal(stale.observeChange({ key: STORAGE_KEY, storageArea: createStorage()() }), false);
  assert.equal(owner.save(createDraft()), '');
  assert.equal(stale.observeChange({ key: STORAGE_KEY, storageArea: storage() }), true);
  assert.equal(owner.clear(), '');
  assert.equal(stale.save(createDraft()), 'conflict');
  assert.equal(storage().getItem(STORAGE_KEY), null);
});
