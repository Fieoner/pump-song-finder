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

Python 3 and Node, nothing to install. Pushing to `main` builds, tests and deploys.

## Find your way

- `src/`: the page. `build_web.py` joins these files into `web/index.html`. The game rules are in
  `src/router.js`.
- `web/sw.js`: offline use. A phone gets a new deploy on the visit after.
- `test/layout_check.js`: optional check of the layout in a real browser.
- [docs/controls.md](docs/controls.md): how the cabinet behaves.
- [docs/looks.md](docs/looks.md): the two looks, Aero and classic.
- [docs/data.md](docs/data.md): where the songs and positions come from, how to rebuild them and how
  sure we are.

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
