# Segmentation algorithm

## What a character means

The limit measures extended grapheme clusters using `Intl.Segmenter`. A cluster approximates one displayed character. For example, the decomposed accent in `é` uses two Unicode code points but forms one grapheme. The emoji `👩🏽‍💻` uses seven UTF-16 code units and four code points, but forms one grapheme.

JavaScript's `.length` counts UTF-16 code units. Iterating a string with `for…of` counts Unicode code points and still counts the components of a joined emoji separately. ThreadCraft uses graphemes for source character counts, post limits, and JSON export counts. The separate 250,000-unit source cap uses UTF-16 code units to match the textarea. A social platform can assign different costs to scripts, emoji, and URLs.

## Finding breaks

1. Normalize CRLF and CR line endings to LF.
2. Segment the normalized source into graphemes while retaining each UTF-16 offset. Trim leading and trailing whitespace at grapheme boundaries so clusters such as a space with a combining mark stay intact. Index blank-line paragraph ends, sentence ends from `Intl.Segmenter`, and word ends. Whitespace runs supply word boundaries, and adjacent word-like segments help for scripts that commonly omit spaces.
3. At each new post, reserve space for numbering. If the rest fits, use it in full. Otherwise use the last fitting paragraph break, then the last fitting sentence break, then the last fitting word break. When no boundary fits, cut at the last fitting grapheme.
4. Preserve whitespace and line breaks inside posts. At a split, remove whole trailing whitespace graphemes and skip leading whitespace graphemes before starting the next post. The original draft remains available in the source editor.

## Numbering

Numerators use each post's current position. The denominator is the final post count. Beginning numbering reserves one space after the label. End numbering reserves two line breaks before it. Parentheses add two graphemes.

The first pass assumes a one-digit total. If the actual count grows to a wider total, the engine repeats with that width. It stops when the reserved width covers the result. Each repeated pass strictly increases the reserved digit width, and each post advances through at least one grapheme. A configuration that leaves no room for content reports a validation error.

## Examples

| Input | Configuration | Post bodies |
| --- | --- | --- |
| `First.\n\nSecond. Third.` | Limit 17, unnumbered | `First.` and `Second. Third.` |
| `alpha bravo` | Limit 9, beginning, plain | `alpha` and `bravo`, copied as `1/2 alpha` and `2/2 bravo` |
| `abcdefghijklm` | Limit 5, unnumbered | `abcde`, `fghij`, and `klm` |
| `🌱👩🏽‍💻` | Limit 1, unnumbered | One emoji per post |

## Complexity and edge cases

For input length `N`, preprocessing uses linear scans and O(`N`) space, excluding the native segmenter's internal work. Each pass takes O(`N + P log N`) time for up to `P` posts, using binary search over the boundary indexes. A numbered thread uses at most the number of digits in its maximum possible post count in passes. Unnumbered threads use one pass.

Empty and whitespace-only input produce no posts. Natural boundary selection is greedy and favors keeping paragraphs intact. Sentence and word detection depend on the browser's Unicode data and locale. Very long words, code, and URLs can span posts. Generated posts omit separator whitespace where the draft was split, so their character counts can differ in total from the original source count.
