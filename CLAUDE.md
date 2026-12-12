# Pump Song Finder: notes for Claude

A phone page used standing at a Pump It Up Phoenix 2 (v1.03.0) arcade cabinet. The player types
part of a song title and the page lists the button presses to get from the song they last
picked to the song they searched for, within one credit. Static site on GitHub Pages.

- Live: https://fieoner.github.io/pump-song-finder/
- Repo: https://github.com/Fieoner/pump-song-finder (public, `main` deploys)

## Read these first

| File | What is in it |
|---|---|
| `docs/controls.md` | **How the game works** (buttons, tiles, zones, hearts, what is listed). Each fact is marked Confirmed (owner said so) or Assumed. This is the source of truth for the router. |
| `docs/architecture.md` | Data pipeline, data file format, the page's code, state, build, tests, deploy. |
| `docs/known-issues.md` | Shortcomings, unverified data, open questions, ideas. Read before "fixing" data. |
| `README.md` | Data sources, credits, licence, build and size table. |
| `docs/webui-prompt.md` | The original brief (history). Its hard constraints still apply, see below. |

## Commands

```
python3 build_web.py            # data/songs.json + data/rise.json -> web/songs.<hash>.json, patches the name into web/index.html and web/sw.js, prints gzip sizes
node test/router_test.js        # unit tests (router, hearts rules, RISE toggle, search, data integrity). Run after every change.
python3 -m http.server -d web 8000
python3 build_data.py           # only when sources change; needs sources/pumpout-phoenix-2-1.03.db (see README, not in the repo)
```

**`web/` contains built files and they are committed.** The deploy workflow publishes `web/`
as is and does not build. After changing `data/*.json`, run `build_web.py` and commit the new
`web/songs.<hash>.json` (the old one is removed by the script) together with the patched
`index.html` and `sw.js`.

## Hard constraints (from the owner, still apply)

- Light as a plain web page: one `web/index.html` with inline CSS and JS, one versioned data
  file, one tiny `sw.js`. No framework, library, bundler, web font, image, analytics, cookie.
  System font stack. Budget: HTML + data under 25 KB gzipped together (now about 18 KB).
- **Plain look.** No rounded corners, no card boxes, no "modern app" styling. The owner
  objected to this explicitly. Square default-looking buttons, thin rules.
- **Useful information only.** No explanatory notes, trust blurbs or labels that do not
  change what the player does. The owner removed several. Only "about" (ORIGINAL) and
  "unconfirmed" (RISE) remain in front of a position.
- **No routes through the difficulty channels** (owner decision 2026-12-12: the level the player wants
  is unknown and asking for it makes the app tedious). They stay in `data/songs.json`; `build_web.py`
  drops them (`SKIP`). The two difficulty *tiles* still count in the tile row (a press each).
- Responsive with plain CSS (one media query at 700px, two columns). Phone and tablet.
- Works offline after first load (service worker), state only in `localStorage`.
- Keyboard use on a computer: Down from the box into results, arrows between buttons, typing
  anywhere returns to the box.
- Accessible: real input/button/ol, no colour-only cues, no horizontal scroll at 320px.
- Do not change `data/songs.json` or the sort-rule logic in `build_data.py` unless asked. It
  describes an account without RISE, verified on the owner's cabinet, and a test checks that
  the page reproduces it exactly.

## Working agreements

- Never include `Co-Authored-By` text anywhere (commits, PRs, docs, code).
- Commit with the repo-local noreply identity already configured. Do not use or print the
  owner's real name or personal email in commits, docs or the page.
- Do not commit `sources/*.db`: the upstream database has no licence (git-ignored). Credit both
  upstream repos (see README). Do not open issues or contact upstream projects.
- Licence is GPL-3.0-or-later for code only. Song titles belong to Andamiro.
- Heart costs and button flow came from the owner. Do not guess new game rules: ask, then
  record the answer in `docs/controls.md` as Confirmed.
- The owner can test on a real Phoenix 2 cabinet (operator menu, free play) and can film channels.
  They do not have RISE Vol.1 on their account, so RISE data cannot be checked by them.
- Browser testing: no browser is installed. Playwright with Chromium was installed in a
  scratch directory outside the repo (`npm i playwright && npx playwright install chromium`).
  Test at 360x640 mobile, 320 wide, 768 and 1024, and offline reload (service worker only
  works on https or localhost, not on a LAN IP over http).
