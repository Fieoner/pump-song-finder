# How the cabinet behaves (Phoenix 2 v1.03.0)

The source of truth for the router. **Confirmed** = stated by the cabinet owner (2026-12-12).
**Assumed** = not stated or never seen; check at the cabinet before relying on it. Ask, do not
guess new rules.

## Buttons (Confirmed)

| Name in the UI | Pad panel | Does |
|---|---|---|
| Bottom-left / Bottom-right | 1 / 3 | Move left / right in whatever menu is open |
| Top-left / Top-right | 7 / 9 | Both go back one menu |
| Centre | 5 | Select / open |

Every move is one press. Holding scrolls faster, but the ramp-up is slow.

## Channel tiles (Confirmed)

- Left to right, wrapping: ONLINE MATCHING, ARCADE MIX [locked], NEW TUNES, K-POP, ORIGINAL,
  WORLD MUSIC, XROSS, SHORT CUT, REMIX, FULL SONG, CO-OP, SERIES ZONE, RISE VOL.1 [locked],
  DIFFICULTY ZONE SINGLE, DIFFICULTY ZONE DOUBLE.
- A locked tile costs one extra press to pass.
- A new credit starts in NEW TUNES, already open, on song 1.
- A channel without sub-zones opens straight to its song list.
- The page never routes into the two difficulty tiles (owner decision), but walking past them
  still costs a press each.

## Series Zone sub-zones (Confirmed)

- 1st~ZERO, NX~NXA, FIESTA~FIESTA 2, PRIME, PRIME 2, XX, PHOENIX, PHOENIX 2. Wraps.
- Opening the tile shows this list with 1st~ZERO selected; Centre opens one.
- Going back from a song list lands on the sub-zone list, on the sub-zone you left; one more
  press reaches the tiles.

## Songs (Confirmed)

- Bottom-left/right moves one song and wraps, so the distance in N songs is min(d, N - d).
- There is no multi-song jump.
- Opening a channel puts the cursor on song 1.
- After playing, the menu is as before: same channel, sub-zone and song. If that song now costs
  more than the hearts left, the cabinet goes to NEW TUNES song 1.

## Hearts

Premium mode, 6 hearts is a full credit, no extra stage (Confirmed).

| Song type | Cost | Refund |
|---|---|---|
| normal | 2 | 1 |
| SHORT CUT | 1 | 0 |
| REMIX | 3 | 1 |
| FULL SONG | 4 | 2 |

The cost is paid, then the refund is added only if hearts are not 0 at that point: from 6 a
normal song goes 6, 5, 4, 3, 2, 0. The type comes from which of SHORT CUT / REMIX / FULL SONG
lists the song.

What is listed depends on the hearts left:

Confirmed:
- A song that costs more than you have is not listed. Later songs move up, so positions and
  totals are counted over what remains.
- REMIX and FULL SONG disappear when none of their songs is playable.
- With 1 heart you only have the SHORT CUT channel.
- The cabinet shows the hearts left.
- The operator or player setting that hides full songs and remixes is not modelled: the data
  assumes they are shown.

Assumed:
- A tile with nothing listed leaves the tile row, which shortens the walk. Tiles we have no
  songs for (ONLINE MATCHING, ARCADE MIX, CO-OP, locked RISE VOL.1, the difficulty tiles) stay
  from 2 hearts up.
- At 1 heart the Series Zones are gone, although they contain short cuts.
- If the song you played is hidden and NEW TUNES is gone too, the cursor goes to the first tile
  left (SHORT CUT 1 at 1 heart).
- An empty sub-zone disappears; if it was 1st~ZERO, the first remaining one is selected.
- At 0 hearts nothing is listed.

## RISE Vol.1 (Assumed, all of it)

RISE belongs to the player's account, not the cabinet, and we have no account with it.

- With RISE the RISE VOL.1 tile is unlocked and opens straight to its songs; without it the tile
  is locked.
- The RISE songs come after all other songs in NEW TUNES, SERIES ZONE > PHOENIX 2 and RISE VOL.1,
  so no other position changes. They are in no other channel the page uses.
- Their order is database id order.
