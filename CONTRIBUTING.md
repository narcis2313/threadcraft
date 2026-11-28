# Contributing

## Local setup

Use Node.js 22 or later. Start the local server from the directory containing `package.json` and open the address it prints. [Local setup in the README](README.md#run-locally)

## Reporting issues

Include the browser and version, steps to reproduce, the expected behavior, and what happened. For splitting bugs, include the character limit, numbering configuration, and the smallest example that reproduces the issue. Replace private draft material with sample text before sharing it.

## Sending changes

1. Fork the repository and work on a focused branch.
2. Follow [AGENTS.md](AGENTS.md) and the conventions in the surrounding code. Keep text processing independent of browser APIs, and render user content as text.
3. Add coverage for behavior changes and run `npm.cmd test` on Windows or `npm test` on macOS or Linux. For interface changes, follow the relevant browser checks and record the browser and viewport you used. [Testing guide](docs/TESTING.md#manual-browser-checks)
4. Update the user and technical documentation where behavior changes.
5. Open a pull request describing the issue, the change, and the checks you ran. Use descriptive commit messages and include only material you have the right to contribute.
