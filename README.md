# ThreadCraft

ThreadCraft is a browser-based editor for turning a long draft into a series of social media posts.

Splitting a draft by hand means finding sensible breaks, counting characters, and renumbering posts when their order changes. ThreadCraft handles the initial split and keeps the original draft available while you edit the individual posts.

**[Live demo](https://narcis2313.github.io/threadcraft/)** · [GitHub repository](https://github.com/narcis2313/threadcraft)

[![Tests](https://github.com/narcis2313/threadcraft/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/narcis2313/threadcraft/actions/workflows/test.yml)

![ThreadCraft desktop editor showing source text beside editable posts with character counts and end numbering](docs/screenshots/threadcraft-1440.jpg)

The screenshots show an earlier version of the interface with the same editing workflow. [Mobile editor in dark mode](docs/screenshots/threadcraft-390.jpg) · [More screenshots and browser checks](docs/TESTING.md#verification-results)

## Features

- Set a limit from 1 to 5,000 characters per post and preview the estimated post count.
- Add, edit, reorder, and remove posts. Per-post counts show how much room is left, including optional numbering at the beginning or end.
- Copy individual posts or the full thread, or export plain text, Markdown, or JSON.
- Resume a local draft in the same browser profile. Choose light, dark, or system appearance in Settings.

## Run locally

You need Node.js 22 or later and a browser with JavaScript modules, module workers, and `Intl.Segmenter`. Open a terminal in the directory containing `package.json`. There are no npm dependencies to install and no build step.

**Windows PowerShell**

```powershell
npm.cmd start
```

**macOS or Linux**

```sh
npm start
```

Open [ThreadCraft on localhost](http://127.0.0.1:4173/) after the server prints the address. Keep the terminal open while you work. Press `Ctrl+C` to stop the server. Reload the browser after changing source files.

## Usage example

1. Paste `alpha bravo` into **Source text**.
2. Set **Character limit** to `9`, **Numbering** to **Beginning**, and **Format** to `1/5`.
3. Select **Generate thread**. The two editable bodies are `alpha` and `bravo`. **Copy all** produces the text below.

```text
1/2 alpha

2/2 bravo
```

Use **Load example** for a longer draft. Before replacing an edited thread, **Regenerate thread** asks for confirmation. [Usage guide](docs/USAGE.md)

## Technology and structure

The frontend uses HTML, CSS, and browser-native JavaScript modules. `src/app.js` coordinates the editor and rendering in `src/ui/`. The Web Worker in `src/services/` runs the text processing in `src/core/` and returns counts or generated posts. The main thread keeps one active draft, saves it to localStorage, and formats copies and downloads from the current post order. Node provides the local HTTP server and test runner. [Architecture](docs/ARCHITECTURE.md)

## How splitting works

`Intl.Segmenter` counts grapheme clusters so a joined emoji or decomposed accent can count as one character. If the rest of the draft exceeds the limit, the splitter looks for a fitting paragraph break, then a sentence break, then a word break, and finally a grapheme boundary. It budgets for the numbering label and its separator. If the total post count needs more digits than reserved, it splits again with the wider allowance. [Segmentation algorithm](docs/ALGORITHM.md)

## Testing

From the project directory, run `npm.cmd test` on Windows or `npm test` on macOS and Linux. The Node test suite covers segmentation, exports, storage, and worker queue recovery. The GitHub Actions workflow is configured to run the tests on Node 22 and 24 on pushes and pull requests. [Test coverage and manual browser checks](docs/TESTING.md)

## GitHub Pages

1. When ready to publish, make the reviewed files available on the GitHub branch you intend to use as the publishing source. Keep `index.html`, `.nojekyll`, `assets/`, and `src/` in its root.
2. In the repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**. Choose the publishing branch and **/ (root)**, then save.
3. Open the site URL shown in **Settings → Pages** after deployment. Load the example, generate a thread, and verify the stylesheet, worker, and downloads on the hosted site.

`.nojekyll` lets Pages serve the static files directly. The app uses relative asset and module paths for hosting under a project subpath. [GitHub Pages publishing-source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Privacy and security

ThreadCraft processes drafts in the browser and has no draft upload, account, or analytics service. The page’s content security policy restricts resource loading to the app’s origin. Drafts and preferences are stored in unencrypted localStorage, which other scripts on the same origin or people with access to the browser profile may be able to read.

**Settings → Clear saved data** removes the stored record and resets the current workspace when successful. Clearing can fail if browser storage is unavailable or another tab has changed the saved record. Reload or close other tabs to discard copies they already loaded. Clipboard history and exported files are managed separately by the browser and operating system.

## Known limitations

- Social platforms can count links, scripts, and post variants differently. Verify posts in the destination composer before sharing. Publishing is done from the destination platform.
- The source editor accepts up to 250,000 UTF-16 code units. Very long threads can be cumbersome to page through or exceed the browser’s storage quota.
- The app keeps one draft per browser profile and site origin. Use one editing tab at a time. Nearly simultaneous writes can still race, and drafts stay with the browser profile that saved them.

## Contributing

See the [contribution guide](CONTRIBUTING.md) for local setup, useful bug reports, and pull request checks.

## Maintainer

Narcis Diaconu · [LinkedIn](https://www.linkedin.com/in/narcis-diaconu/)

## License

ThreadCraft is released under the [MIT License](LICENSE).
