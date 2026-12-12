# Cabinet controls (Phoenix 2 v1.03.0)

Answers from the cabinet owner, 2026-12-12. **Confirmed** = stated by the owner.
**Assumed** = was unconfirmed when written; all were confirmed 2026-12-12.
Cost = number of button presses. Holding a button scrolls faster, but the ramp-up
is slow, so every song or tile counts as one press.

## Buttons

| Name in the UI | Pad panel | Does |
|---|---|---|
| Bottom-left / Bottom-right | 1 / 3 | Move left / right in whatever menu is open. Confirmed |
| Top-left / Top-right | 7 / 9 | Both go back one menu (song list to channel tiles). Confirmed |
| Centre | 5 | Select / open. **Assumed** (never stated) |

## Channel tiles

- Order, left to right: ONLINE MATCHING, ARCADE MIX [locked], NEW TUNES, K-POP,
  ORIGINAL, WORLD MUSIC, XROSS, SHORT CUT, REMIX, FULL SONG, CO-OP, SERIES ZONE,
  RISE VOL.1 [locked], DIFFICULTY ZONE SINGLE, DIFFICULTY ZONE DOUBLE. Confirmed
- The row wraps. Confirmed
- A locked tile costs one extra press to pass. Confirmed. Modelled as: landing on a
  locked tile costs 2 presses instead of 1.
- New credit: NEW TUNES is selected and already open, cursor on song 1. Confirmed
- A channel without sub-zones opens straight to its song list. **Assumed**

## Sub-zones

- Series Zone: 1st~ZERO, NX~NXA, FIESTA~FIESTA 2, PRIME, PRIME 2, XX, PHOENIX,
  PHOENIX 2. Confirmed that the first is 1st~ZERO and that the list wraps.
  The order is chronological. **Assumed**
- The sub-zone list is moved with Bottom-left/right and wraps. Confirmed
- Selected on entry: Series Zone = 1st~ZERO, Difficulty Single = S13,
  Difficulty Double = D16. Confirmed. (The page never routes into the difficulty channels, see
  below, so S13/D16 are not used.)
- Opening a tile shows the sub-zone list. Centre opens the chosen sub-zone.
  **Assumed**
- Going back from a song list in a sub-zone channel lands on the sub-zone list (one
  press), then one more to reach the tiles. When switching sub-zone inside the same
  tile, the cursor starts on the sub-zone you left. **Assumed**
- The data has S1..S26 and D5..D28 (S26 and D28 hold one and three songs). Upstream says the
  top folders are S25+ and D27+, so S26/D28 probably should not exist: see docs/known-issues.md.

## Songs

- Bottom-left/right moves one song and wraps at both ends. Confirmed
  Distance in a channel of N songs = min(d, N - d).
- No multi-song jump. Confirmed
- Opening a channel puts the cursor on slot 1. **Assumed**
- **Decision 2026-12-12: the page does not route into the difficulty channels.** The level the
  player wants is unknown and choosing it too would make the app tedious. Their two tiles stay in
  the tile row and each costs a press when you walk past.
- Difficulty channels have a RANDOM entry at slot 1, so songs start at 2. The data
  already counts it (`of` includes it). **Not yet confirmed.**
  On screen the counter should read e.g. `2/101` for the first real song.

## After a song

- After playing, the menu is as it was before picking: same channel, same sub-zone, same
  song. Confirmed
- Exception: if that song costs more hearts than are left, the cabinet goes to NEW
  TUNES song 1. Confirmed
- The cabinet shows hearts left. Confirmed
- Full songs and remixes hidden: only those songs disappear from the channels. The data
  assumes they are shown, so the player must switch them on. Confirmed

## Hearts

Premium mode, 6 hearts is a full credit, no extra stage. Confirmed (2026-12-12)

| Song type | Cost | Refund |
|---|---|---|
| normal | 2 | 1 |
| SHORT CUT | 1 | 0 |
| REMIX | 3 | 1 |
| FULL SONG | 4 | 2 |

After a song the cost is paid, then the refund is added only if hearts are not 0 at that
point. A normal song from 6 hearts: 6, 5, 4, 3, 2, 0, so five normal songs per credit.
The song type comes from which of SHORT CUT / REMIX / FULL SONG the song is listed in.
Table: `COST` in `web/index.html`.

### What the cabinet lists depends on the hearts left

Confirmed by the owner (2026-12-12):
- A song that costs more than the hearts you have is **not listed**. Everything after it
  moves up, so positions and channel totals are recounted from what is left. Example: with
  2 hearts, remixes (3) and full songs (4) disappear from every channel.
- The REMIX and FULL SONG channels stop appearing when none of their songs is playable.
- With 1 heart you only have the SHORT CUT channel.

Derived or assumed (not stated, please verify at the cabinet):
- A normal song costs 2, so below 2 hearts normal songs are not listed either (that is why
  only SHORT CUT is left at 1 heart). The page hard-codes "1 heart or less: only SHORT CUT",
  even though short cut songs also sit in Series Zone and difficulty channels in our data.
- A tile with no listed songs leaves the tile row, which shortens the walk between tiles.
  Tiles with no songs of ours (ONLINE MATCHING, ARCADE MIX, CO-OP, the locked RISE VOL.1)
  are assumed to stay from 2 hearts up.
- The cursor stays on the song you played. If that song is no longer listed (it costs more
  than the hearts left) the cabinet starts over at NEW TUNES 1, or at the first tile that is
  left (SHORT CUT 1 at 1 heart). The page does the same.
- A sub-zone with nothing left would vanish too, and the default sub-zone (1st~ZERO for Series Zone) falls back
  to the first one left. Not seen.
- At 0 hearts the credit is over: nothing is listed.

All "Assumed" items above were confirmed by the owner on 2026-12-12.

## RISE Vol.1

RISE Vol.1 is tied to the player's account, not the cabinet: the same cabinet shows it to an
account that has it. We have not seen it, so these are assumptions:
- On an account with RISE the RISE VOL.1 tile is unlocked (no extra press) and opens straight to
  a song list. On an account without it the tile is locked and costs the extra press.
- The RISE songs sit after all other songs in NEW TUNES, SERIES ZONE > PHOENIX 2 and each
  difficulty channel, so no other song's position changes. Order among them: song id.
