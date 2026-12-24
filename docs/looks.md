# The page's looks

**Aero** is the default. **Classic** is the plain look the page had before 2026-12-24, back as an
option: the "Classic look" switch in the options.

## How two looks work

Same HTML, same script. `web/index.html` has three `<style>` blocks:

1. The first, without an id, is for both looks: what has nothing to do with taste, and the song at
   the top of the route.
2. `#aero`
3. `#classic`

One of the last two is always off, with `media="not all"`. `setLook()`, in the `<head>` right after
them, does that before anything is drawn, so the wrong look never flashes. The choice is in
`localStorage` ("psf-look"). Switching only swaps the styles, so the song, position and hearts stay.

What to know before changing something:

- Anything new on screen has to be styled and checked in both looks. `test/layout_check.js` runs in
  both.
- Aero draws things that classic writes. The words ("song", "From", "back to") are in the HTML as
  `.sr`: Aero hides them from sight but not from screen readers, classic shows them. The signs in
  classic (">", "×", "or") are `::before` content.
- `theme-color` is only on for Aero. In classic the browser picks, to suit light and dark.
- Classic never uses the photo, but `web/sw.js` still downloads the phone one on install, so that
  switching to Aero works offline.

## The route, in both looks

- On top the song: title on the left, artist over BPM on the right, level with each other. It says
  whether you picked the right song. Long names wrap in their own half. If the title has a word too
  long for that, artist and BPM go under it.
- Then where the song is, then the steps. The last step repeats the title, not bold: it is what to
  look for when you stop pressing. If you are already on the song it says "You are here" instead.
- Tried and rejected: the whole song only on the last step (missed at the top), the title smaller
  than the place, "artist · BPM" on one line.

## Aero: what the owner settled on

A steel unit, like an old media player skin: title piece, textbox, one blue screen, a strip with
New credit / hearts / + over −, and a drawer that opens downwards out of the bottom.

- The screen is dark blue glass over the background photo (on a phone the unit covers the rest of
  the photo). `--tint` is multiplied with it, so text keeps a contrast of at least 4.5.
- Only the bar that says where the song is (`.target`) is bright and boxed. The steps below are icon and
  text with no box: with boxes they were "ridiculously heavy".
- Yellow octagon = press the centre. Tiles = back at that menu. CD = song position.
- What belongs to the screen looks like the screen (blue glass), what is on the unit like metal.
- All corner radii come from `--r`. Not fully round ends.
- Tried and rejected: bubbles, green or white-bordered hearts, brushed lines on the metal, lower
  case "channels", a dark top and bottom, text on the drawer (it has a gear).
- Animations are short, only CSS, and off with `prefers-reduced-motion`.

## Classic: what the owner settled on

Close to the old page (`git show 810b9f3:web/index.html`), not identical: white or black by
`prefers-color-scheme`, system font, square corners, thin borders, no decoration.

- The title is the largest text, then the place, then the steps, which are not bold.
- The lines in the yellow key are black in dark mode too.
- The options are behind a gear at the right end of the New credit / + / − line, and open under it.
- One column at every width.
