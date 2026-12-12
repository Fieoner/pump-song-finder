This is AI slop. I just hate the pump it up UI.


# Pump Song Finder

Where is each song on a Pump It Up Phoenix 2 cabinet? Live at https://fieoner.github.io/pump-song-finder/

For contributors and new sessions: `CLAUDE.md`, `docs/controls.md` (how the game works),
`docs/architecture.md`, `docs/known-issues.md`.

## Data

`data/songs.json`: each song with its English and Korean title, artist, BPM (`""` if the database
has none) and every
`channel` / `position` / `of` where it appears. `source` says how sure we are: `observed on our cabinet`, `observed` (upstream data),
`upstream order, shifted for new songs`, `computed` (sort rule below) or
`computed, may be off by 1`.

`data/rise.json`: the 29 RISE Vol.1 songs and the channels they are appended to (see
Known gaps). Kept apart from `songs.json`, which describes an account without RISE.

Rebuild with `python3 build_data.py` (needs the database, see below).

## Sources and credits

| Input | From |
|---|---|
| `sources/nav_index.json` (positions, synced 2026-12-08) | [khal1234/pump-zone-order](https://github.com/khal1234/pump-zone-order), read from stream VODs and arcade checks. MIT licence, copy in `sources/pump-zone-order.LICENSE`. |
| `sources/pumpout-phoenix-2-1.03.db` (English titles, artists, BPM, RISE songs) | [aaaaaa2493/pumpout-db-updates](https://github.com/aaaaaa2493/pumpout-db-updates), release [Phoenix-2-1.03](https://github.com/aaaaaa2493/pumpout-db-updates/releases/download/Phoenix-2-1.03/pumpout-phoenix-2-1.03.db). That repository has no licence, so the file is **not** in this repository: download it into `sources/` before running `build_data.py`. |

`curl -L -o sources/pumpout-phoenix-2-1.03.db https://github.com/aaaaaa2493/pumpout-db-updates/releases/download/Phoenix-2-1.03/pumpout-phoenix-2-1.03.db`

Song titles and other game content belong to Andamiro. This is an unofficial fan tool, not
affiliated with Andamiro. Code is GPL-3.0-or-later (`LICENSE`). The licence covers the code
only, not the song data.

Upstream marks some positions as interpolated; "observed" here does not
separate those. See `out/arcade_series_zone_order.csv` upstream for grades.

## Sort rule

Difficulty and category channels are ordered by:

1. category: K-POP, ORIGINAL, WORLD MUSIC, XROSS
2. version, newest first (PHOENIX 2 down to 1st~ZERO)
3. position within that version's Series Zone

So the Series Zones are enough to compute those channels.

## Known gaps

- SERIES ZONE > PHOENIX 2 was filmed on our cabinet (38 songs, `sources/phoenix2_zone.txt`).
  Everything for those songs in the other channels is computed, not seen.
- Difficulty channels for older songs use the upstream order, shifted for the new
  songs. Not seen on our cabinet.
- ORIGINAL positions are computed and may be off by 1.
- NEW TUNES is assumed to mirror the PHOENIX 2 zone, as it did upstream.
- Channel counters checked on our cabinet 2026-12-12 and all match: K-POP 22, ORIGINAL 340,
  WORLD MUSIC 133, XROSS 45, NEW TUNES 38. That confirms membership, not order.
- Our cabinet is Phoenix 2 v1.03.0, same as the database.
- 29 songs the database lists for Phoenix 2 are RISE Vol.1 exclusives (category RISE).
  RISE depends on the player's account, not the cabinet. The account we filmed with has no RISE, so
  none of the following has been seen. The page has an
  "I have RISE Vol.1" switch, off by default. When on, the songs appear at the end of
  the RISE VOL.1 tile, NEW TUNES and SERIES ZONE > PHOENIX 2 (in `rise.json` also the difficulty
  channels they have charts in), in song-id order. This follows the sort rule (category RISE sorts after
  XROSS) but the order and which channels they join are an estimate, and they are shown as
  "unconfirmed". Their category is RISE, so they are not put in K-POP, ORIGINAL, WORLD MUSIC
  or XROSS. With the switch off the numbers are exactly `songs.json`.
- One song has no English title.

## Capturing from the cabinet

1. Free play on. Set up a session where every channel is unlocked and full songs
   and remixes are listed.
2. Open the channel. Film the screen, landscape, steady. Start on song #1 and step
   right one song at a time, pausing about 2 seconds, until it wraps to #1.
   1080p60 from a capture card was enough to read titles and counters.
3. Note the game version shown on the cabinet.

### Spot checks

| Channel | # | Expected |
|---|---|---|
| SERIES ZONE > 1st~ZERO | 62 | Beethoven Virus |
| SERIES ZONE > PRIME | 1 | Nemesis |
| SERIES ZONE > XX | 15 | District 1 |

## Web UI

`web/` is the whole site: `index.html`, `sw.js` (offline, 7 lines) and one versioned
data file `songs.<hash>.json`. No framework, build step or server code.

```
python3 build_web.py        # data/songs.json + data/rise.json -> web/songs.<hash>.json, patches the name in index.html and sw.js
python3 -m http.server -d web 8000
node test/router_test.js    # router unit tests (not shipped)
```

Serve `web/` from any static host. Cache `songs.*.json` as immutable for a year. Serve
`index.html` and `sw.js` with revalidation (a normal default is fine). The page and the data file
are cached by the service worker after the first visit, so it works offline.

Sizes (measured with `gzip -9`, 2026-12-13, including the RISE songs):

| File | Raw | Gzipped |
|---|---|---|
| index.html | 15.9 KB | 7.1 KB |
| songs.<hash>.json | 29.8 KB | 11.1 KB |
| sw.js | 0.6 KB | 0.4 KB |
| HTML + data | | 18.2 KB (budget 25 KB) |

The page needs two sequential requests (HTML, then the data file, started from the first
script in `<head>`).

How it works: `docs/controls.md` has the button model (confirmed and assumed). The data file
is one title list plus, per channel, a trust tier and the list of song indexes (position =
list index + 1). Routes are ranked by presses plus a trust penalty. **Difficulty channels are not
shipped** (the player would also have to pick a level, which makes the page tedious); they stay
in `data/songs.json`, and `SKIP` in `build_web.py` controls it. Hearts follow cost and refund per song type (`COST`). Only the last position, hearts
and "position wrong" flags are stored, in `localStorage`.

Open items (details in `docs/known-issues.md`):
- Unverified on a cabinet: ORIGINAL order, the hearts-visibility details, everything about RISE.
- Flagged positions: use the Copy button in the page, film the channel, rerun
  `build_data.py` then `build_web.py`.
