# Architecture

## Data pipeline

```
sources/nav_index.json  (khal1234/pump-zone-order, MIT, committed)
sources/pumpout-phoenix-2-1.03.db  (aaaaaa2493/pumpout-db-updates, NOT committed, download)
sources/phoenix2_zone.txt  (SERIES ZONE > PHOENIX 2 as filmed on the owner's cabinet, 38 titles in order)
        |  build_data.py
        v
data/songs.json   658 songs, every channel/position/of/source. Account WITHOUT RISE.
data/rise.json    29 RISE Vol.1 songs + channels they are appended to (estimates)
        |  build_web.py
        v
web/songs.<hash8>.json   compact file served to the page
web/index.html, web/sw.js   hand written; build_web.py only rewrites the data file name in them
```

`build_data.py` order of work: match upstream Korean names to database songs (title match,
`MANUAL` overrides, then identical chart-level sets), take positions from upstream, replace the
PHOENIX 2 zone with the filmed one, recompute category channels with the sort rule (README),
make NEW TUNES a copy of the PHOENIX 2 zone, slot the 38 new songs into the difficulty
channels, then (at the end) write `data/rise.json`. Rerun is deterministic: `songs.json` must
stay byte-identical unless sources changed (`git diff --stat data` after a run).

`source` values and their meaning are in the README. `build_web.py` maps them to trust tiers:

| Tier | Meaning | Channels | Page label |
|---|---|---|---|
| 0 | observed | Series Zones, SHORT CUT, REMIX, FULL SONG | none |
| 1 | count verified on the cabinet, order computed | K-POP, WORLD MUSIC, XROSS, NEW TUNES | none |
| 2 | computed, may be off by 1 | ORIGINAL | "about" |
| 3 | never confirmed | RISE VOL.1; any RISE song anywhere (difficulty channels were tier 3 too, but are not shipped) | "unconfirmed" |

## Web data file

```
{"t":[titles...], "a":[artists...], "b":[bpm...], "r":658, "c":[[channel, trust, [songId,...]], ...]}
```
- Song id = index in `t`. `a` (artist) and `b` (BPM, e.g. `150` or `40-240`) use the same index,
  `""` if unknown. Ids `>= r` are RISE songs (appended after the 658).
- Channel row: list index + 1 = position on the cabinet. `-1` = the RANDOM slot (slot 1 of a
  difficulty channel; only present if `SKIP` is emptied). No `of` is stored: it is the row length.
- **Difficulty channels are not in the file.** `build_web.py` `SKIP = ("DIFFICULTY",)` drops them
  (and the RISE rows for them): routing into one would also need the level the player wants. The
  `DIFFICULTY ZONE SINGLE/DOUBLE` tiles are still in the page's tile ring (`NOSONG`), because the
  walk along the tile row passes them. All 658 songs are still reachable through other channels.
- RISE songs are appended at the end of NEW TUNES, SERIES ZONE > PHOENIX 2 and their own RISE VOL.1
  channel (`rise.json` also lists difficulty channels by chart level; those are skipped). They are not in K-POP/ORIGINAL/
  WORLD MUSIC/XROSS (their database category is RISE).
- No cut type is stored: the song type (normal/short/remix/full) is derived from membership in the
  SHORT CUT, REMIX, FULL SONG channels (`kinds()`).
- 60 titles are duplicated (the full song or short cut variant has the same English title).
  The page appends "(full song)" etc.

## The page (`web/index.html`)

One inline script with two parts.

1. **`/*ROUTER*/ ... /*END*/` block: pure functions, no DOM.** The test loads this block by
   extracting the text between the markers, so keep it free of DOM access and keep the markers.
   - `route(from, to, S)`: steps and press count. `S` supplies `N(channel)` (song count),
     `opts(tile)` (sub-zone names), `tiles` (tile ring), `lock(tile)`, `entry(tile)`.
   - `routes(from, where, S)`: all routes to a song, sorted by presses + trust penalty
     (`PEN=[0,1,2,99]`, so tier 3 is only ever a fallback).
   - `view(D, rise, h, K)`: what the cabinet lists for `h` hearts and the RISE switch: filters
     rows, drops empty channels/tiles, recounts positions, builds the tile ring, per-song
     "where" lists. This is where the hearts rules live.
   - `kinds`, `after` (hearts after a song: pay, then refund only if not at 0), `left`,
     `ring`, `fold`, `search`, `parse`, constants (`COST`, `TILES`, `LOCKED`, `SERIES`, `ENTRY`).
2. **The DOM part (async IIFE).** Loads data (the fetch is started by a tiny script in `<head>`),
   `sync()` = `build()` (recompute view) + `place()` (put the cursor back on the same song id,
   or start over if it is no longer listed). Call `sync()` whenever hearts or the RISE switch
   change. `commit()` handles "Picked it". Results list shows unaffordable songs greyed and
   disabled with the reason. Wrong-position flags are stored locally and can be copied.

Route model (see `docs/controls.md` for sources): back from songs (1 press, 2 when the channel
has sub-zones) -> walk the tile ring (locked tile = 2 presses, wraps, shortest way) -> open (1)
-> sub-zone list walk from the default entry + open (1) -> walk the song ring from slot 1.
Same channel = only the song ring. Same tile, other sub-zone = back (1), walk, open (1).

### State (`localStorage`)

| Key | Value |
|---|---|
| `psf` | `{c: channel, p: position, s: song id, h: hearts, t: ms timestamp}`. `s` is what survives changes of what is listed; `p` is recomputed from it. A saved state older than 30 minutes (`IDLE`) is treated as a new credit on load. |
| `psf-rise` | boolean, the "I have RISE Vol.1" checkbox (account setting, per browser) |
| `psf-flags` | list of `{song, channel, position, of, date}` the player flagged as wrong |

### Service worker (`web/sw.js`)

Stale-while-revalidate for the page and the data file; precaches `./` and the data file.
Needs https or localhost. A new deploy reaches a phone on its second visit.

## Tests (`test/router_test.js`)

Plain Node, no dependencies. It extracts the router block from `index.html` and reads
`web/songs.*.json`, `data/songs.json`, `data/rise.json`. Covers: ring maths, press counts, locked
tiles, sub-zones, route ranking, fallback tier, search, hearts maths, hearts visibility,
RISE toggle (with RISE hidden the view must equal `songs.json` exactly), reachability of every
song. There is no browser test in the repo; see CLAUDE.md for how it was done by hand.

## Build and deploy

1. Change data or page. 2. `python3 build_web.py`. 3. `node test/router_test.js`.
4. Commit everything in `web/` plus the sources you changed. 5. Push to `main`.

`.github/workflows/pages.yml` uploads `web/` and deploys with GitHub Pages (build type:
GitHub Actions, already enabled on the repo). Takes about a minute. GitHub Pages sets
`Cache-Control: max-age=600` and cannot be changed. Check the deploy with
`gh run list --limit 1` and `curl https://fieoner.github.io/pump-song-finder/`.

Sizes at the time of writing: index.html 15.9 KB raw / 7.1 KB gzipped, data 29.8 KB raw /
11.1 KB gzipped, total about 18.2 KB gzipped (`build_web.py` prints the exact numbers).
