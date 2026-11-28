export const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export const words = new Intl.Segmenter(undefined, { granularity: 'word' });

export function countCharacters(text) {
  let count = 0;
  for (const _part of graphemes.segment(text)) count += 1;
  return count;
}

export function measureText(text) {
  let wordCount = 0;
  for (const part of words.segment(text)) {
    if (part.isWordLike) wordCount += 1;
  }
  return { characters: countCharacters(text), words: wordCount };
}
