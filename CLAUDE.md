# Pump Song Finder: notes for Claude

Read `README.md` (run, files) and `docs/controls.md` (game rules). Before touching how the page looks,
read `docs/looks.md`; before touching the data, `docs/data.md` (sources, what is unverified).
Live: https://fieoner.github.io/pump-song-finder/ · `main` deploys.

After any change: `python3 build_web.py && node test/router_test.js`.

## Owner's constraints

- Keep it simple: anyone should be able to work on this. No unnecessary complexity, code for
  cases that cannot happen, or the same fact written in two places.
- Light, for phones on a bad connection: one page with its CSS and JS inside, one data file, a
  tiny `sw.js`, one background photo per layout. `build_web.py` joins the files of `src/` into that page. No framework, library, bundler, web font,
  analytics or cookie. HTML + data is about 27 KB gzipped (`build_web.py` prints it) and each photo
  under 30 KB. No hard limit since 2026-12-24, but do not grow it without a reason.
- **Two looks**, Frutiger Aero (default) and classic, over the same HTML and script: see
  `docs/looks.md`. Style and check anything new in both. CSS and inline SVG only; Aero's photo is
  the only image. No `backdrop-filter` (slow on cheap phones). Only classic has a dark mode.
- **Useful information only.** No explanatory notes, trust blurbs or labels that do not change
  what the player does. No "about" or "unconfirmed" in front of a position.
- **No difficulty channels** (2026-12-12: the level the player wants is unknown and asking makes
  the app tedious). Their data was removed 2026-12-13.
- Responsive with as few media queries as possible. No horizontal scroll at 320px. Works offline. State only in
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
  (`npm i playwright && npx playwright install chromium`). After a change to the layout run
  `test/layout_check.js` (how to: its first lines) and look at its screenshots.
