# The page's looks

**Aero** is the default and the only one so far. **Classic**, the plain page it replaced on
2026-12-24, is to come back as an option: the plan is below. Delete the plan once it is built.

## Aero: what the owner settled on

A steel unit, like an old media player skin: title piece, textbox, one blue screen, a strip with
New credit / hearts / + over −, and a drawer that opens downwards out of the bottom.

- The screen is dark blue glass over the background photo (on a phone the unit covers the rest of
  the photo). `--tint` is multiplied with it, so text keeps a contrast of at least 4.5.
- Only the bar that says where the song is (`.target`) is bright and boxed. The steps below are icon and
  text with no box: with boxes they were "ridiculously heavy".
- The last step has the song on its line: arrow, presses, CD, position, title, with artist and BPM
  under the title. If song 1 is already selected the song has the line to itself.
- Yellow octagon = press the centre. Tiles = back at that menu. CD = song position.
- What belongs to the screen looks like the screen (blue glass), what is on the unit like metal.
- All corner radii come from `--r`. Not fully round ends.
- Tried and rejected: bubbles, green or white-bordered hearts, brushed lines on the metal, lower
  case "channels", a dark top and bottom, text on the drawer (it has a gear).
- Animations are short, only CSS, and off with `prefers-reduced-motion`.

## Classic: the plan

Agreed with the owner: a second **style**, not a second page. Same HTML, same script, same routes.
It has to be close to the old page, not identical (the song stays on the last step).

The old page: `git show 810b9f3:web/index.html`. Its CSS is about 50 lines: white or black by
`prefers-color-scheme`, system font, square corners, thin borders, no decoration.

1. Give the Aero styles their own `<style id="aero">` and add `<style id="classic">` next to it. Rules both
   need (`[hidden]`, `.sr`, `box-sizing`, `.searching ...`) go in a shared `<style>` before them.
2. Turn one of them off by setting its `media` to `not all`. Do it in a small script in the `<head>`, right
   after the styles, from `localStorage` ("psf-look"), so that the wrong look never flashes.
   Aero when nothing is stored. Set `theme-color` too.
3. Add the choice to the drawer, under the RISE switch, as a real input with a label. `--tray` is the height of the
   drawer's inside and has to grow. Changing it must keep the song, position and hearts, like
   the RISE switch does.
4. In classic: hide `#lens`, `.seek`, `.disc`, `.tiles` and the idle spectrum. Show the drawer's inside as a
   normal row, always visible, without the gear button (`visibility`, `transform` and `clip-path` are what hide
   it). Separators such as "SERIES ZONE > XX" and "×6" can be `::before` content.
5. The keys and hearts are filled from the SVG gradients at the top of `<body>`; classic sets
   plain `fill` colours.
6. Make `test/layout_check.js` run every width in both looks.

Check in classic: no request for `bg.avif` or `bg-wide.avif` from the page (only the used style
loads its images). `web/sw.js` fetches `bg.avif` on install, for offline use: skip that or accept it,
but do not claim classic saves the photo before looking at it.

The price of two looks: anything new on screen has to be styled and checked in both.
