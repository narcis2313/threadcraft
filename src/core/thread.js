import { graphemes, words } from './count.js';

export const MIN_LIMIT = 1;
export const MAX_LIMIT = 5000;
export const MAX_SOURCE_LENGTH = 250_000;
export const DEFAULT_CONFIG = Object.freeze({ limit: 280, position: 'none', format: 'plain' });
const sentences = new Intl.Segmenter(undefined, { granularity: 'sentence' });
const whitespace = /^\s+$/u;
const paragraphBreak = /\n[^\S\n]*\n/u;

export function validateConfig(config) {
  const { limit, position, format } = config ?? {};
  if (!Number.isInteger(limit) || limit < MIN_LIMIT || limit > MAX_LIMIT) {
    throw new RangeError(`Enter a whole-number limit from ${MIN_LIMIT} to ${MAX_LIMIT.toLocaleString()}.`);
  }
  if (!['none', 'prefix', 'suffix'].includes(position) || !['plain', 'parentheses'].includes(format)) {
    throw new RangeError('Choose a valid numbering position and format.');
  }
}

export function postLabel(index, total, format) {
  const number = `${index + 1}/${total}`;
  return format === 'parentheses' ? `(${number})` : number;
}

export function numberingOverhead(index, total, { position, format }) {
  if (position === 'none') return 0;
  return postLabel(index, total, format).length + (position === 'prefix' ? 1 : 2);
}

export function formatPost(text, index, total, { position, format }) {
  if (position === 'none' || !text.trim()) return text;
  const label = postLabel(index, total, format);
  return position === 'prefix' ? `${label} ${text}` : `${text}\n\n${label}`;
}

function collectBoundaries(text, parts) {
  const paragraphEnds = new Set();
  const sentenceEnds = new Set();
  const wordEnds = new Set();
  for (const match of text.matchAll(/\s+/gu)) {
    if (paragraphBreak.test(match[0])) paragraphEnds.add(match.index);
    wordEnds.add(match.index);
  }
  for (const { segment, index } of sentences.segment(text)) {
    sentenceEnds.add(index + segment.trimEnd().length);
  }
  let previousIsWord = false;
  for (const { index, isWordLike } of words.segment(text)) {
    if (previousIsWord && isWordLike) wordEnds.add(index);
    previousIsWord = isWordLike;
  }
  const boundaries = [[], [], []];
  const offsets = [paragraphEnds, sentenceEnds, wordEnds];
  for (let index = 0; index < parts.length; index += 1) {
    for (let kind = 0; kind < offsets.length; kind += 1) {
      if (offsets[kind].has(parts[index].index)) boundaries[kind].push(index);
    }
  }
  return boundaries;
}

function latestBoundary(boundaries, start, end) {
  let low = 0;
  let high = boundaries.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (boundaries[middle] <= end) low = middle + 1;
    else high = middle;
  }
  const boundary = boundaries[low - 1];
  return boundary > start ? boundary : undefined;
}

function splitWithBudget(text, parts, boundaries, config, total) {
  const posts = [];
  let start = 0;
  while (parts[start]?.space) start += 1;
  while (start < parts.length) {
    const budget = config.limit - numberingOverhead(posts.length, total, config);
    if (budget < 1) throw new RangeError('Increase the character limit or turn off numbering.');

    const maximum = Math.min(parts.length, start + budget);
    let end = maximum;
    if (maximum < parts.length) {
      for (const candidates of boundaries) {
        const boundary = latestBoundary(candidates, start, maximum);
        if (boundary !== undefined) {
          end = boundary;
          break;
        }
      }
    }
    let contentEnd = end;
    while (parts[contentEnd - 1].space) contentEnd -= 1;
    posts.push(text.slice(parts[start].index, parts[contentEnd]?.index ?? text.length));
    start = end;
    while (parts[start]?.space) start += 1;
  }
  return posts;
}

export function splitThread(source, config = DEFAULT_CONFIG) {
  validateConfig(config);
  if (typeof source !== 'string') throw new TypeError('Source text must be a string.');
  if (source.length > MAX_SOURCE_LENGTH) {
    throw new RangeError(`Source text is limited to ${MAX_SOURCE_LENGTH.toLocaleString()} UTF-16 code units.`);
  }
  const normalized = source.replace(/\r\n?/gu, '\n');
  if (!normalized.trim()) return [];

  const parts = Array.from(graphemes.segment(normalized), ({ segment, index }) => ({
    index,
    space: whitespace.test(segment),
  }));
  // Strip whole whitespace graphemes without changing clusters that contain a space.
  let end = parts.length;
  while (parts[end - 1].space) end -= 1;
  const text = normalized.slice(0, parts[end]?.index ?? normalized.length);
  parts.length = end;
  const boundaries = collectBoundaries(text, parts);
  let total = 1;
  // Reserve at least the number of digits in the resulting total.
  while (true) {
    const posts = splitWithBudget(text, parts, boundaries, config, total);
    if (config.position === 'none' || String(posts.length).length <= String(total).length) return posts;
    total = posts.length;
  }
}
