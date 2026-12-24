# The page's looks

**Aero** is the default. **Classic** is the plain look the page had before 2026-12-24, back as an
option: the "Classic look" switch in the options.

## How two looks work

Same HTML, same script. The CSS is in three files:

1. `src/shared.css`: what has nothing to do with taste, and the song at the top of the route.
2. `src/aero.css`
3. `src/classic.css`

One of the last two is always off, with `media="not all"`. `setLook()`, in the `<head>` of
`src/index.html`, does that before anything is drawn, so the wrong look never flashes. The choice is in
`localStorage` ("psf-look"). Switching only swaps the styles, so the song, position and hearts
stay. The options are closed in the new look.

What to know before changing something:

- CSS and inline SVG only; Aero's photo is the only image. No `backdrop-filter`, it is slow on cheap
  phones. Only classic has a dark mode.
- Aero draws things that classic writes. The words ("song", "From", "back to") are in the page as
  `.classic-text`: classic shows them, Aero keeps them for screen readers only. The signs in classic
  (">", "×", "·") are `::before` content.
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

A steel panel, like an old media player skin: title bar, search box, one blue screen, a strip with
New credit / hearts / + over −, and the options in a drawer that opens downwards out of the bottom.

- The screen is dark blue glass over the background photo (on a phone the panel covers the rest of
  the photo). `--tint` is multiplied with it, so text keeps a contrast of at least 4.5.
- Only the bar that says where the song is (`.target`) is bright and boxed. The steps below are icon and
  text with no box: with boxes they were "ridiculously heavy".
- Yellow octagon = press the centre. Tiles = back at that menu. CD = song position.
- What belongs to the screen looks like the screen (blue glass), what is on the panel like metal.
- All corner radii come from `--radius`. Not fully round ends.
- Tried and rejected: bubbles, green or white-bordered hearts, brushed lines on the metal, lower
  case "channels", a dark top and bottom, text on the options button (it has a gear).
- Animations are short, only CSS, and off with `prefers-reduced-motion`.
- While typing nothing moves, that would get in the way. When a song is chosen, the screen goes from the
  height of the results to that of the route, and the rest of the panel moves along; it must not snap.
  Meanwhile what is on it comes in from top to bottom, each part in its own way: the title lights up,
  the bar is drawn from left to right, keys pop up, "or ..." only fades in, and "Choose a different
  song" slides out of the corner. All parts moving the same way was "a bit lame".
- The photo on the screen keeps its size while the screen changes.
- The spectrum on the empty screen keeps playing. All bars have the same width and everything on it moves
  by whole cells; it looked wrong when bars and lines were not all the same size.

## Classic: what the owner settled on

Close to the old page (`git show 810b9f3:web/index.html`), not identical: white or black by
`prefers-color-scheme`, system font, square corners, thin borders, no decoration.

- The title is the largest text, then the place, then the steps, which are not bold.
- The lines in the yellow key are black in dark mode too.
- The options are behind a gear at the right end of the New credit / + / − line, and open under it.
- One column at every width.
