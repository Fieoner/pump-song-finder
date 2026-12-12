# Pump Song Finder: notes for Claude

Read `README.md` (run, files, data, what is unverified) and `docs/controls.md` (game rules).
Live: https://fieoner.github.io/pump-song-finder/ · `main` deploys.

After any change: `python3 build_web.py && node test/router_test.js`.

## Owner's constraints

- Keep it simple: anyone should be able to work on this. No unnecessary complexity, code for
  cases that cannot happen, or the same fact written in two places.
- Light as a plain web page: `web/index.html` with inline CSS and JS, one data file, a tiny
  `sw.js`. No framework, library, bundler, web font, image, analytics or cookie. Under 25 KB
  gzipped for HTML + data (`build_web.py` prints it).
- **Plain look.** No rounded corners, card boxes or "modern app" styling.
- **Useful information only.** No explanatory notes, trust blurbs or labels that do not change
  what the player does. Only "about" and "unconfirmed" remain in front of a position.
- **No difficulty channels** (2026-12-12: the level the player wants is unknown and asking makes
  the app tedious). Their data was removed 2026-12-13.
- Responsive with one media query. No horizontal scroll at 320px. Works offline. State only in
  `localStorage`. Real input/button/ol, no colour-only cues, usable by keyboard.
- Do not change `data/songs.json` or the sort rule in `build_data.py` unless asked.

## Working agreements

- Never include `Co-Authored-By` text anywhere.
- Commit with the repo-local noreply identity. Never put the owner's real name or personal email
  in commits, docs or the page.
- Do not commit `sources/*.db` (no licence). Keep crediting both upstream repos. Do not open
  issues or contact upstream projects.
- Do not guess game rules: ask, then record the answer in `docs/controls.md` as Confirmed.
- The owner can test on a real Phoenix 2 cabinet (operator menu, free play) and can film
  channels. They have no RISE Vol.1, so they cannot check RISE data.
- No browser is installed. For browser tests, install Playwright in a scratch directory
  (`npm i playwright && npx playwright install chromium`).
