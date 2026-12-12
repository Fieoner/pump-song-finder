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
  Difficulty Double = D16. Confirmed
- Opening a tile shows the sub-zone list. Centre opens the chosen sub-zone.
  **Assumed**
- Going back from a song list in a sub-zone channel lands on the sub-zone list (one
  press), then one more to reach the tiles. When switching sub-zone inside the same
  tile, the cursor starts on the sub-zone you left. **Assumed**
- The data has S1..S26 and D5..D28 (S26 and D28 hold one and three songs).

## Songs

- Bottom-left/right moves one song and wraps at both ends. Confirmed
  Distance in a channel of N songs = min(d, N - d).
- No multi-song jump. Confirmed
- Opening a channel puts the cursor on slot 1. **Assumed**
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
If the song you are standing on costs more than the hearts you have, the cabinet goes to
NEW TUNES song 1. The song type comes from which of SHORT CUT / REMIX / FULL SONG the song
is listed in. Table: `COST` in `web/index.html`.

All "Assumed" items above were confirmed by the owner on 2026-12-12.

## RISE Vol.1

RISE Vol.1 is tied to the player's account, not the cabinet: the same cabinet shows it to an
account that has it. We have not seen it, so these are assumptions:
- On an account with RISE the RISE VOL.1 tile is unlocked (no extra press) and opens straight to
  a song list. On an account without it the tile is locked and costs the extra press.
- The RISE songs sit after all other songs in NEW TUNES, SERIES ZONE > PHOENIX 2 and each
  difficulty channel, so no other song's position changes. Order among them: song id.
