# Testing ThreadCraft

## Automated tests

From the project directory, run:

```powershell
npm.cmd test
```

On macOS and Linux use `npm test`. The command runs the Node.js built-in test runner. The GitHub Actions workflow is configured to use Node 22 and 24 on pushes and pull requests.

| File | Coverage |
| --- | --- |
| `tests/count.test.js` | Grapheme clusters, decomposed accents, emoji sequences, flags, and word-like segments |
| `tests/thread.test.js` | Blank and short source, exact limits, boundary priority, long tokens, whitespace inside graphemes, invalid input, numbering width, and the maximum source size |
| `tests/services.test.js` | Current-order exports, Markdown fencing, JSON counts, malformed or unavailable storage, and stale-tab conflicts |
| `tests/analyzer.test.js` | Failed worker recovery, request IDs, and preservation of the newest queued request |

The segmentation invariant test checks that each numbered post fits its configured limit and that the sequence of non-whitespace content survives splitting.

## Manual browser checks

Run `npm.cmd start` on Windows or `npm start` on macOS or Linux. Open `http://127.0.0.1:4173/` in a browser.

1. In a fresh profile, check the empty workspace and the disabled Generate, Copy all, and Export controls. Tab through the interface and confirm that focus is visible.
2. Load the example and choose **End** and **(1/5)**. Generate the thread. Check the estimated and actual post totals and compare labels, counts, and copied text.
3. Add and edit a post, move it with the keyboard, and remove it. Type more than the limit and confirm that a text warning states the amount over. Set the source limit to 0 and verify the validation message.
4. After editing or reordering, choose **Regenerate thread** and cancel. Check that edits remain, then repeat and confirm replacement.
5. Use **Copy** and **Copy all** and paste into a neutral editor to check the contents. In a browser configuration that blocks clipboard writes, check that the manual copy dialog opens and the text is selected.
6. Download all three formats and inspect their filenames, post order, numbering, and edited text. In JSON, also check the count and unnumbered content fields.
7. Reload and verify the source, posts, order, and settings. Use **Settings → Clear saved data** with a disposable draft, reload, and verify the reset.
8. At 1440, 1024, 768, 390, and 320 CSS pixels, check pane alignment, text clipping, focus, error states, and horizontal overflow. Verify light and dark themes. On a narrow viewport, generate using the keyboard and check that focus moves to the output heading. To test pagination, generate from `abcdefghijklmnopqrstuvwxyz0123456789` with a limit of 1 and numbering set to **None**. Verify the ranges **1–30 of 36** and **31–36 of 36** and move post 30 down across the page boundary.
9. Open the saved sample in a second tab. Clear the sample in the first tab, edit in the second tab, and reload the second tab. Verify the conflict message appeared before reload and the saved draft stayed clear.

## Verification results

On November 27, 2026, `npm.cmd test` passed all 23 tests on Windows with Node.js 24.14.0. All 16 JavaScript modules passed `node --check`. The repository serves its source directly and defines no lint or build script. A direct test of the development server's request handler used mock requests and real workspace files to check index and module responses, `HEAD`, missing and non-public files, invalid request targets, and unsupported HTTP methods.

The Chromium preview displayed two panes at 1440 and 1024 px viewport settings and stacked them at 768, 390, and 320 px. None showed horizontal document overflow. Checks exercised light and dark themes, generation and mobile output focus, keyboard pagination and cross-page reordering, adding and removing posts, over-limit and invalid-setting messages, regeneration cancel and confirm, literal HTML in post text, clipboard contents, and all three downloads. Downloaded contents included the edited post in its reordered position with suffix numbering. Reload restored edits, and a stale tab could not restore a cleared record in the scenario tested. The preview completed an estimate for 250,000 ASCII characters with a limit of one. The sampled Chromium console contained no warnings or errors.

The clipboard-denial path, assistive technology, other browser engines, the deployed site, and remote GitHub Actions remain outside this verification. Worker failure and unavailable storage were exercised through test doubles.

Screenshots of the deployed editor are available for [1440 px](screenshots/threadcraft-1440.jpg), [1024 px](screenshots/threadcraft-1024.jpg), [768 px](screenshots/threadcraft-768.jpg), [390 px](screenshots/threadcraft-390.jpg), and the [empty dark workspace](screenshots/threadcraft-empty.jpg).
