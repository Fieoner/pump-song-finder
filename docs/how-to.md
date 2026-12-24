# How to change things

After any change: `python3 build_web.py && node test/router_test.js`, then reload the page.

On `localhost` the offline copy is off, so you always see your last build. To try offline use, open
`http://127.0.0.1:8000`: there a change shows on the second reload, as on a phone.

## Check the page

The router test does not look at the page. After a change to `src/app.js` or the CSS, look at both
looks (the switch is in the options), and at classic in dark mode too: a search, no match, a route, the
song you are already on, one heart, no hearts, the options open.

`test/layout_check.js` finds text that is cut off, overflows or splits, in both looks at four widths.
Its first lines say how to run it. The word WONDERLAND splits at 320px in Aero; that is known.

## A colour or a size

Classic: the variables at the top of `src/classic.css`. Aero: find the part in `src/aero.css`, it has a
heading for each. Colours that repeat are variables at the top; those of keys and hearts are the
gradients in `src/index.html`.

## The text of a route step

`drawStep()` and `drawSteps()` in `src/app.js`. Classic shows more words than Aero: those go through
`classicText()`. The signs in classic (">", "×", "·") are in `src/classic.css`.

## An option

1. `src/index.html`: a `<label>` in `#options-list`.
2. `src/app.js`, under "Options": set it with `load()`, save it with `store()`, like `rise`.
3. `src/aero.css`: count it in `--options-height`, or the new option hides behind the button.

## A hearts rule

1. `docs/controls.md`: write the rule down first.
2. `src/router.js`: the costs are in `SONG_TYPES`; what is listed for some hearts is in
   `cabinetListing()`.
3. `test/router_test.js`: the "hearts" parts.

## New songs or a new game version

New songs of normal length that the database knows only need steps 2 and 4. For a new version do all of it:

1. Download the new database (`docs/data.md` has the command) and set `DATABASE` and `VERSION` in
   `build_data.py`.
2. Read SERIES ZONE > PHOENIX 2 off a cabinet and write the titles in that order in
   `sources/phoenix2_zone.txt`. If `build_data.py` cannot match a title, add it to `MANUAL_ZONE_IDS`.
3. For new positions in the other channels, get a newer `sources/nav_index.json` (`docs/data.md` says
   where). This is the only way to add a short cut, a remix or a full song.
4. `python3 build_data.py`, then look at the diff of `data/songs.json`: `of` is the number of songs in
   a channel and must match the counter on the cabinet.
5. Change the version in `src/index.html`, `README.md` and `docs/data.md`. If the cabinet behaves
   differently, change `docs/controls.md` first and then `src/router.js`.
