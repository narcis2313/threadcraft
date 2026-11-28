# Architecture

ThreadCraft is a static application. The included HTTP server and static hosts such as GitHub Pages can serve the same HTML, CSS, and JavaScript modules. Node runs the local server and the tests. The project has no npm package dependencies.

## Modules

| Module | Responsibility |
| --- | --- |
| `src/app.js` | Restores the draft, coordinates edits and analysis, manages confirmations, and schedules persistence |
| `src/core/count.js` | Counts Unicode graphemes and word-like segments |
| `src/core/thread.js` | Validates settings, detects segmentation boundaries, and computes numbering |
| `src/core/state.js` | Creates default drafts and validates stored records |
| `src/ui/view.js` | Updates counters and builds posts from the HTML template |
| `src/ui/events.js` | Binds browser events and opens confirmation dialogs |
| `src/services/analyzer.js`, `worker.js` | Queue analysis, count source text, and generate posts off the main thread |
| `src/services/storage.js` | Handles localStorage reads, writes, and removal |
| `src/services/export.js` | Formats and downloads the current thread |

## Data flow

1. Startup validates one versioned localStorage record. A missing record starts an empty draft. An unreadable record or blocked storage opens an empty draft with an explanatory status.
2. Source and configuration changes trigger a debounced worker request. Only one request is in flight, and the newest queued request replaces older queued work. The main thread ignores stale responses and failures by request ID. A worker failure resets the worker and preserves the latest queued request for a fresh worker.
3. The worker caches source metrics and the most recent split for that source and configuration. An estimate returns source metrics and the post count. Generation also returns post bodies. The app applies them after any required confirmation. A post edit during generation cancels the pending replacement.
4. Manual edits change the in-memory post array. The interface calculates labels from current positions and the total, so order, numbering, copied text, and exports use the same state. Typing updates the affected post without rebuilding the list. Threads longer than 30 posts are paginated.
5. Persistence batches changes and tries to flush pending writes when the document becomes hidden or exits. A successful clear removes the storage record, cancels an unsaved write, and resets the current workspace. When storage access fails or the record has changed, the workspace stays open with a status message.

## Design and security

The desktop layout pairs a source editor with an output pane. At 53 rem or narrower the panes stack. When the Generate button still has focus after generation, the app moves focus to the output heading. Pagination and reordering use buttons that work with the keyboard, including when a post moves across a page boundary.

The app inserts draft content through text properties and input values. The editors request that browsers disable spellchecking, autocomplete, and autocorrection. Downloads use local Blob URLs. Markdown exports fence post text so HTML and links remain literal in a Markdown renderer. The page’s content security policy limits scripts, styles, images, and workers to the same origin and blocks page network connections such as `fetch`. The app has no service that receives drafts.

localStorage is origin-scoped and unencrypted. Other scripts on the same origin and users with access to the browser profile can potentially read it. Each tab tracks the raw record it loaded or last wrote. It stops saving or clearing when it receives a storage change for that record or sees a different value before a write. The comparison and write are separate storage operations, so simultaneous writes can still race. Open tabs retain their in-memory drafts until reloaded or closed. Use a separate origin when isolation from other hosted scripts matters.
