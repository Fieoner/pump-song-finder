# The song data

`data/songs.json` has every song with its title, artist, BPM and where it is listed (`channel`,
`position`, `of` = number of songs in the channel, `source` = how we know), for an account without RISE.
`korean` is the name upstream uses, or `null` for a song we added. `data/rise.json` has the RISE Vol.1
songs.
`build_web.py` turns both into `web/data.json`, which is not committed; its format is in that script.

## Rebuild it

Only needed when songs or positions change (step by step in `docs/how-to.md`):

```
curl -L -o sources/pumpout-phoenix-2-1.04.db https://github.com/aaaaaa2493/pumpout-db-updates/releases/download/Phoenix-2-1.04/pumpout-phoenix-2-1.04.db
python3 build_data.py
```

| Input | From |
|---|---|
| `sources/nav_index.json` (positions, synced 2026-12-08) | `out/nav_index.json` in [khal1234/pump-zone-order](https://github.com/khal1234/pump-zone-order), read from stream VODs and arcade checks. MIT licence, copy in `sources/pump-zone-order.LICENSE`. Some positions upstream are interpolated (see `out/arcade_series_zone_order.csv` there). |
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
