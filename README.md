This is AI slop. I just hate the pump it up UI.


# Pump Song Finder

A phone page for a Pump It Up Phoenix 2 (v1.04.0) arcade cabinet: type part of a song title and it
lists the button presses from the song you last played to the one you want.
Live at https://fieoner.github.io/pump-song-finder/

## Run it

```
python3 build_web.py                  # data/ -> web/songs.json
node test/router_test.js
python3 -m http.server -d web 8000    # http://localhost:8000
```

Python 3 and Node, nothing to install. Pushing to `main` builds, tests and deploys to GitHub Pages
(`.github/workflows/pages.yml`).

## Files

| File | What it is |
|---|---|
| `web/index.html` | The whole page. The game rules are the block between `/*ROUTER*/` and `/*END*/`; the test loads that block, so no DOM code in it. |
| `web/bg.avif`, `web/bg-wide.avif` | The background on phones and on wide screens, cropped from [this wallpaper](https://frutigeraeroarchive.org/images/wallpapers/materialdictionary178/materialdictionary178_123.jpg) (Material Dictionary 178). Not covered by the code licence. |
| `web/sw.js` | Offline use. A phone shows the cached version first, so it gets a new deploy on the visit after. |
| `web/songs.json` | Built by `build_web.py` (format documented there). Not committed. |
| `data/songs.json` | Every song with its title, artist, BPM and where it is listed: `channel`, `position`, `of`, `source`. For an account without RISE. |
| `data/rise.json` | The RISE Vol.1 songs. |
| `build_data.py`, `sources/` | Rebuild `data/` (below). |
| `docs/controls.md` | How the cabinet behaves. |
| `docs/looks.md` | The two looks, Aero (default) and classic: how they are switched, what they share and why they look like that. |
| `test/layout_check.js` | Optional check of the layout, in both looks, in a real browser. Needs Playwright, so it is not part of the build. |

Going back to the search box counts the song on screen as played, which moves the position and
takes the hearts; "Choose a different song" undoes that. Searching with no hearts left starts a new
credit.

The page remembers the position, hearts, song on screen, RISE switch and look in `localStorage`. A
position older than 30 minutes counts as a new credit.

## Data

Only needed when positions change:

```
curl -L -o sources/pumpout-phoenix-2-1.04.db https://github.com/aaaaaa2493/pumpout-db-updates/releases/download/Phoenix-2-1.04/pumpout-phoenix-2-1.04.db
python3 build_data.py
```

| Input | From |
|---|---|
| `sources/nav_index.json` (positions, synced 2026-12-08) | [khal1234/pump-zone-order](https://github.com/khal1234/pump-zone-order), read from stream VODs and arcade checks. MIT licence, copy in `sources/pump-zone-order.LICENSE`. Some positions upstream are interpolated (see `out/arcade_series_zone_order.csv` there). |
| `sources/phoenix2_zone.txt` | SERIES ZONE > PHOENIX 2 as read off our cabinet. |
| `sources/pumpout-phoenix-2-1.04.db` (English titles, artists, BPM, RISE songs) | [aaaaaa2493/pumpout-db-updates](https://github.com/aaaaaa2493/pumpout-db-updates). It has no licence, so it is **not** in this repository. |

The category channels (K-POP, ORIGINAL, WORLD MUSIC, XROSS) are not read off a cabinet. They are
computed: songs of that category, newest version first, in Series Zone order.

Difficulty channels are left out on purpose: routing into one would also need the level you want.

## How sure we are

- The NEW TUNES count (48) matches our cabinet on v1.04.0. The counts of K-POP (24), ORIGINAL (342),
  WORLD MUSIC (135) and XROSS (49) are computed; the method matched our cabinet on v1.03.0. Their
  order is computed too; ORIGINAL may be off by 1.
- NEW TUNES is assumed to be in the same order as the PHOENIX 2 zone.
- The order of the songs in RISE VOL.1 is a guess.
- Parts of the hearts rules are assumptions: see `docs/controls.md`.
- One song has no English title.

To check a channel: on free play with everything unlocked and shown, film it from song 1,
pausing on each, until it wraps.

| Spot check | # | Expected |
|---|---|---|
| SERIES ZONE > 1st~ZERO | 62 | Beethoven Virus |
| SERIES ZONE > PRIME | 1 | Nemesis |
| SERIES ZONE > XX | 15 | District 1 |

## Not handled

- Search has no typo tolerance and only matches Latin letters and digits.
- One press is counted per song, although holding a button is probably quicker on long walks.
- Only premium mode (6 hearts).
- Not tested on a real iOS device.

## Licence

Code is GPL-3.0-or-later (`LICENSE`); that covers the code only, not the song data. Song titles and
other game content belong to Andamiro. Unofficial fan tool, not affiliated with Andamiro.
