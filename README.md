This is AI slop. I just hate the pump it up UI.


# Pump Song Finder

A phone page for a Pump It Up Phoenix 2 (v1.04.0) arcade cabinet: type part of a song title and it
lists the button presses from the song you last played to the one you want.

**https://fieoner.github.io/pump-song-finder/**

## Run it

```
python3 build_web.py                  # src/ and data/ -> web/, after every change
node test/router_test.js
python3 -m http.server -d web 8000    # http://localhost:8000
```

Python 3.9 or newer and a current Node, nothing to install. Pushing to `main` builds, tests and deploys.

## Find your way

| File | What |
|---|---|
| `src/index.html` | The markup. Names the files below; `build_web.py` puts them inside it |
| `src/router.js` | The game rules, the search and the way from song to song. No page code, so it can be tested |
| `src/app.js` | The page: where the player is, drawing, buttons and keys |
| `src/shared.css`, `aero.css`, `classic.css` | What both looks share, and each look |
| `web/` | What is deployed. `index.html` and `data.json` are built, do not edit them |
| `web/sw.js` | Offline use. A phone gets a new deploy on the visit after |
| `data/` | The songs. Written by `build_data.py`, only needed when songs or positions change |

- [docs/how-to.md](docs/how-to.md): common changes step by step, and what to check.
- [docs/controls.md](docs/controls.md): how the cabinet behaves. `src/router.js` follows it.
- [docs/looks.md](docs/looks.md): the two looks, and what was tried and rejected.
- [docs/data.md](docs/data.md): where the songs and positions come from, and how sure we are.

## Rules for changes

- **Simple.** Anyone should be able to work on this. No code for cases that cannot happen, and no
  fact written in two places.
- **Light**, for phones on a bad connection: one page with its CSS and JS inside, one data file, one
  background photo. No framework, library, bundler, web font, analytics or cookie. The page and the
  data are about 28 KB gzipped (`build_web.py` prints it) and each photo is under 30 KB. There is no
  hard limit, but have a reason to grow it.
- **Only useful information on screen.** No explanations or labels that do not change what the player
  does, and no "about" or "unconfirmed" in front of a position.
- **No routes through the difficulty channels.** They need the level the player wants, and asking
  makes the page tedious.
- It fits a screen of 320px without scrolling sideways, with as few media queries as possible. It works
  offline, with a keyboard and with a screen reader: real inputs, buttons and lists, and nothing told by
  colour alone. What it remembers is only in `localStorage`.
- Anything new on screen is styled and checked in both looks.
- Do not guess how the cabinet behaves: check it there, then write it in `docs/controls.md`.

## Good to know

- Going back to the search box counts the song on screen as played: it moves your position and takes
  the hearts. "Choose a different song" undoes that.
- After 30 minutes without use the page starts a new credit.
- Only premium mode (6 hearts). Search only matches Latin letters and digits, without typos.
- One press is counted per song, although holding a button is probably quicker on long walks.
- Not tested on a real iOS device.

## Credits and licence

- Code: GPL-3.0-or-later (`LICENSE`). It does not cover the song data or the background picture.
- Positions: [khal1234/pump-zone-order](https://github.com/khal1234/pump-zone-order). Titles, artists
  and BPM: [aaaaaa2493/pumpout-db-updates](https://github.com/aaaaaa2493/pumpout-db-updates).
- Background picture: Datacraft Co., Ltd., who hold the rights: image HJ123 of
  [Sozaijiten Vol. 178](https://archive.org/details/MaterialDictionary178EcoImagesGreeneryWaterAir)
  (2006). The disc does not name the artist.
- Song titles and other game content belong to Andamiro. Unofficial fan tool, not affiliated.
