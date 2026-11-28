import assert from 'node:assert/strict';
import test from 'node:test';
import { countCharacters } from '../src/core/count.js';
import { DEFAULT_CONFIG, MAX_SOURCE_LENGTH, formatPost, numberingOverhead, splitThread } from '../src/core/thread.js';

const split = (source, config = {}) => splitThread(source, { ...DEFAULT_CONFIG, ...config });

test('handles empty, whitespace-only, short, and exact-limit input', () => {
  assert.deepEqual(split(''), []);
  assert.deepEqual(split('\t \n\r\n '), []);
  assert.deepEqual(split('Short post.'), ['Short post.']);
  assert.deepEqual(split('Ten digits', { limit: 10 }), ['Ten digits']);
});

test('prefers a paragraph boundary even when a later sentence fits', () => {
  assert.deepEqual(split('First.\n\nSecond. Third.', { limit: 17 }), ['First.', 'Second. Third.']);
});

test('uses the last fitting sentence and keeps closing punctuation with it', () => {
  const text = '“First!” Second? Third is longer.';
  assert.deepEqual(split(text, { limit: 19 }), ['“First!” Second?', 'Third is longer.']);
});

test('falls back to complete words in long sentences', () => {
  assert.deepEqual(split('One long sentence without a pause.', { limit: 12 }), [
    'One long', 'sentence', 'without a', 'pause.',
  ]);
  assert.deepEqual(split('A longerword', { limit: 6 }), ['A', 'longer', 'word']);
});

test('splits long unbroken text exactly at the available grapheme limit', () => {
  assert.deepEqual(split('abcdefghijklm', { limit: 5 }), ['abcde', 'fghij', 'klm']);
  assert.deepEqual(split('🌱👩🏽‍💻e\u0301🇲🇩', { limit: 1 }), ['🌱', '👩🏽‍💻', 'e\u0301', '🇲🇩']);
  assert.equal(split('こんにちは世界', { limit: 3 }).join(''), 'こんにちは世界');
});

test('retains internal whitespace and line breaks and normalizes CRLF and CR', () => {
  assert.deepEqual(split('  First\r\n  indented\rSecond\t \tline.  '), [
    'First\n  indented\nSecond\t \tline.',
  ]);
  assert.deepEqual(split('First\n \t\nSecond', { limit: 8 }), ['First', 'Second']);
});

test('trims separator graphemes without dropping whitespace inside a grapheme', () => {
  assert.deepEqual(split('\t \u0301x \n', { limit: 1 }), [' \u0301', 'x']);
  assert.deepEqual(split('ab\u0600 cd', { limit: 1 }), ['a', 'b', '\u0600 ', 'c', 'd']);
  assert.deepEqual(split(' \u0600  ', { limit: 1 }), ['\u0600 ']);
});

test('includes beginning and end numbering overhead, including parentheses and separators', () => {
  const prefix = { ...DEFAULT_CONFIG, limit: 9, position: 'prefix' };
  const suffix = { ...DEFAULT_CONFIG, limit: 12, position: 'suffix', format: 'parentheses' };
  assert.deepEqual(splitThread('alpha bravo', prefix), ['alpha', 'bravo']);
  assert.deepEqual(splitThread('alpha bravo', suffix), ['alpha', 'bravo']);
  assert.equal(formatPost('alpha', 0, 2, prefix), '1/2 alpha');
  assert.equal(formatPost('bravo', 1, 2, suffix), 'bravo\n\n(2/2)');
  assert.equal(numberingOverhead(0, 2, prefix), 4);
  assert.equal(numberingOverhead(1, 2, suffix), 7);
  assert.equal(numberingOverhead(0, 2, DEFAULT_CONFIG), 0);
});

test('recalculates when the post total and individual indices cross digit boundaries', () => {
  const config = { ...DEFAULT_CONFIG, limit: 11, position: 'prefix' };
  assert.equal(splitThread('x'.repeat(63), config).length, 9);
  const posts = splitThread('x'.repeat(64), config);
  assert.equal(posts.length, 11);
  assert.equal(posts[8].length, 6);
  assert.equal(posts[9].length, 5);

  const longer = splitThread('x'.repeat(600), config);
  assert.ok(longer.length >= 100);
  longer.forEach((text, index) => {
    assert.ok(countCharacters(formatPost(text, index, longer.length, config)) <= config.limit);
  });
});

test('rejects invalid limits, invalid numbering, oversize source, and numbering without room', () => {
  for (const limit of [0, -1, 1.5, '280', NaN, Infinity, 5001]) {
    assert.throws(() => split('text', { limit }), RangeError);
  }
  assert.throws(() => split('text', { format: 'invalid' }), /valid numbering/u);
  assert.throws(() => split('text', { position: 'invalid' }), /valid numbering/u);
  assert.throws(() => splitThread('text', null), RangeError);
  assert.throws(() => splitThread(null), TypeError);
  assert.throws(() => split('text', { limit: 5, position: 'suffix' }), /turn off numbering/u);
  assert.throws(() => split('x'.repeat(MAX_SOURCE_LENGTH + 1)), /Source text is limited/u);
});

test('handles the maximum accepted source length without dropping characters', () => {
  const source = 'x'.repeat(MAX_SOURCE_LENGTH);
  const posts = split(source, { limit: 5000 });
  assert.equal(posts.length, 50);
  assert.equal(posts.join(''), source);
});

test('generated posts preserve non-whitespace graphemes and respect the formatted limit', () => {
  const drafts = [
    'Hello, world!  This is a second sentence.\n  And a meaningful newline.\n\nAnother paragraph.  ',
    'The composer 👩🏽‍💻 keeps decomposed e\u0301, 🇲🇩, 日本語, and emoji together. No character disappears.',
    'ReallyLongWordWithoutSpaces'.repeat(15),
  ];
  for (const source of drafts) {
    for (const position of ['none', 'prefix', 'suffix']) {
      for (const format of ['plain', 'parentheses']) {
        for (const limit of [12, 20, 64, 280, 5000]) {
          const config = { limit, position, format };
          const posts = splitThread(source, config);
          assert.equal(posts.join('').replace(/\s+/gu, ''), source.replace(/\s+/gu, ''));
          posts.forEach((post, index) => {
            assert.ok(post.trim());
            assert.ok(countCharacters(formatPost(post, index, posts.length, config)) <= limit);
          });
        }
      }
    }
  }
});
