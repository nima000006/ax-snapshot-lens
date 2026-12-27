# AX Snapshot Lens

A local React + TypeScript UI and Node/Playwright inspection lab. It runs **real Chromium** against six synthetic HTML fixtures and compares:

- The rendered DOM facts, including textContent, explicit ARIA attributes, whether a node is within an aria-hidden subtree and whether it has a rendered rectangle.
- Playwright's standard locator.ariaSnapshot() and its AI-oriented mode, without "fixing" or rewriting the returned strings.
- Exact getByRole() locator counts. Zero means no exact match, one means one match, and more means an ambiguous locator, not an accessibility audit.

## Why this exists

A diagnostic snapshot optimized for an automation agent can legitimately represent more visual information than the standard ARIA snapshot. [Playwright #42223](https://github.com/microsoft/playwright/issues/42223) discusses how a failure snapshot can contain accessibility-hidden content; maintainers distinguish its intended diagnostic function and implemented annotation improvements. [#43809](https://github.com/microsoft/playwright/issues/43809) discusses names from visible descendants in AI mode. These are historical motivating examples, not claims that the current version has unresolved defects. This lab samples its installed runtime directly. See the [Playwright ARIA snapshots guide](https://playwright.dev/docs/aria-snapshots).

## Run locally

Requires Node.js 24+ and a Playwright-compatible Chromium installation.

```bash
npm ci
npx playwright install chromium
npm run build
npm start
```

Open http://127.0.0.1:4173 and select a fixture. Click **Run inspection**, compare the sections, and optionally download the actual report as JSON. The preview uses the same fixture markup (with added presentation CSS) while the inspection browser loads the unstyled fixture. No external site is inspected. PORT can change the local port.

For a compatible existing Chromium executable:

```bash
CHROMIUM_EXECUTABLE=/absolute/path/to/chromium npm test
CHROMIUM_EXECUTABLE=/absolute/path/to/chromium npm start
```

On PowerShell, set the environment variable with `$env:CHROMIUM_EXECUTABLE = 'C:\path\to\chrome.exe'` before the command.

## Reproduce observations

| Scenario | What the local browser checks |
| --- | --- |
| Visible control | Native button has a unique exact role/name match. |
| ARIA-hidden wrapper | Visible Confirm order button remains in DOM but has zero exact accessibility locator matches; Cancel has one. Compare whether AI mode exposes the hidden text. |
| Labelled dialog | aria-labelledby references a visible heading; dialog and heading each match once. |
| Decorative button text | DOM includes a down arrow; accessible name is Download. |
| Repeated names | Two buttons are named Edit, so a locator based solely on role/name is ambiguous. |
| Captioned table | Native table matches Pending orders using its caption. |

### Verified example on Playwright 1.66.1, Chromium 158.0.8127.0

- Hidden wrapper: DOM button `Confirm order` has a rendered rectangle and is inside an aria-hidden subtree. The standard snapshot omits it, AI mode represents its text, and exact getByRole count is 0. Cancel remains 1.
- The decorative arrow stays in DOM and AI snapshot text, but the exact accessible name is Download, not ↓ Download.
- Labelled dialog and captioned table both retain names in the two observed snapshot modes. The old issues do not imply that these cases are still broken.
- Two Edit controls yield two matches.

The app never equates snapshot differences with a bug or compliance failure.

## Tests

```bash
npm test
```

The test command first type-checks and builds Vite, then runs the Node test suite. Tests include live Chromium fixture scans, API rejection for arbitrary URLs and non-GET methods, end-to-end UI interactions, a JSON download with parsed content, and 390/320 px responsive checks. The hidden-wrapper snapshot check is explicitly pinned to the observed behavior for this runtime; later Playwright versions may change formatting or semantics, so revisit that assertion when updating.

## Scope and limitations

- Local loopback-only server; only six built-in fixtures, no arbitrary URLs, private pages, browser profile, screenshots of user data, credentials, or telemetry. External requests in inspection pages are blocked. No network service is required after install.
- Chromium only. Does not test operating-system accessibility APIs or what NVDA/VoiceOver announces, cross-browser equivalence, actual accessibility compliance, focus management, user interaction, or contrast.
- DOM rect presence is not proof of on-screen visibility, actionability, or assistive technology output. DOM facts are a deliberately selected element subset, not a full DOM serialization or CSS visibility algorithm.
- AI snapshots, role mappings and reference syntax may evolve. The lab records exact runtime versions and preserves raw output.

Implementation and tests are AI-assisted. The code is an original standalone educational lab, not a patch to Playwright.
