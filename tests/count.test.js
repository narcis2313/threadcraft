import assert from 'node:assert/strict';
import test from 'node:test';
import { countCharacters, measureText } from '../src/core/count.js';

test('counts extended graphemes including decomposed accents, flags and joined emojis', () => {
  assert.equal(countCharacters('e\u0301🇲🇩👩🏽‍💻'), 3);
  assert.equal(countCharacters('a\r\nb'), 3);
});

test('counts word-like segments including numbers and contractions', () => {
  assert.deepEqual(measureText("Don't skip 42! 🌱"), { characters: 16, words: 3 });
  assert.deepEqual(measureText('  \n'), { characters: 3, words: 0 });
});
