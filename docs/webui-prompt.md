> **Historical.** This is the original brief. It has been superseded: heart costs, the hearts
> rules, the RISE switch and the removal of difficulty channels came later. See `CLAUDE.md`,
> `docs/controls.md` and `docs/architecture.md` for the current state.

# Prompt for a new session: build the web UI

Paste everything below the line into a new Claude Code session started in
`~/projects/pump-song-finder`.

---

Build the web UI for this project. Read `README.md` first, then `data/songs.json`
and `build_data.py`. Do not change the song data or the sort-rule logic except to add
a compact export.

## What it is

A phone page used standing at a Pump It Up Phoenix 2 (v1.03.0) arcade cabinet. The
player types part of a song title and the page tells them exactly which button
presses get them from the song they last picked to the song they searched for,
within one credit.

## Hard constraints: as light as https://justinjackson.ca/words.html

- One `index.html` with inline CSS and inline JS, plus one small data file. No
  framework, no library, no bundler, no build step needed to serve it, no npm
  dependencies at runtime, no web fonts, no images, no icons font, no analytics, no
  cookies. System font stack, `<meta name="viewport">`, `prefers-color-scheme`, large
  tap targets, works with JS errors isolated and in a dark arcade.
- Budget: HTML + data under 25 KB gzipped together, aim for less. Time to interactive
  should be one round trip. Measure and report the byte counts.
- `data/songs.json` is 782 KB (48 KB gzipped), so it is NOT shipped. Write a small Python
  script (`build_web.py`, standard library only) that emits a compact file. Suggestion:
  one title list, then for each channel an ordered list of song indexes; positions are
  just list indexes, so `position` and `of` are not stored. Keep the per-channel
  uncertainty flag (see Data trust). Decide on lowercase ASCII titles for matching and
  display titles in one list. Korean titles are not needed.
- Server side: none beyond static files. Must work from any static host (nginx, Caddy,
  GitHub Pages, Cloudflare Pages) with gzip/brotli and long cache headers for the data
  file (version it in the name). No server code, no database, no API.
- Client: no work on load beyond parsing the data and attaching one input listener. Search
  must feel instant on a mid-range phone: substring match on a pre-lowercased string
  list is enough for 658 songs.
- Works offline after first load. Only add a service worker if it is tiny (a few lines);
  otherwise rely on HTTP caching.
- Keep state in `localStorage` only: last selected song, credit state, nothing else.
- Accessible: real `<input>`, `<button>`, `<ol>`, labels, contrast, no reliance on colour
  alone. No horizontal scrolling at 320 px wide.

## Behaviour

1. Page opens with a search box focused and the instructions "Where am I?" state: the
   user's current position, defaulting to the start of a new credit.
2. A new credit starts in the NEW TUNES channel. Confirm with the user which song the
   cursor starts on; assume #1 until told otherwise.
3. The user types a title. Show matching songs (limit the list, prefix matches first).
4. Choosing a result shows the route from the current position: channel switches (if any)
   then the number of steps left or right, as a short numbered list of button presses. Show
   the target's position and the channel total, for example "WORLD MUSIC 104/133", so the
   user can sanity check against the on-screen counter.
5. When the user picks that song on the cabinet, one tap on "Picked it" (or picking the
   next search) makes it the current position. After the credit ends, "New credit" (one
   big button) resets the position to NEW TUNES.
6. Assume premium mode with 6 hearts. Show a heart budget: each song costs hearts, so the
   page should show how many songs are left in this credit. Ask the user for the real
   heart costs (normal, short cut, remix, full song, and whether anything else changes
   them) and encode them as a small table in the JS. Do not guess.
7. Route choice: a song appears in several channels (its Series Zone, its category channel,
   several difficulty channels, sometimes short cut/remix/full song). Pick the route with
   the fewest presses from the current position, using the movement model below, and
   offer the next best alternative in one tap. Prefer channels with trustworthy order
   when costs are close.

## Movement model: ask the user, then write it down

Before coding the router, ask the user these in one message and put the answers in
`docs/controls.md`:

- How do you move between channels (which buttons), and does it step through tiles one at a
  time or show a menu? What is the tile order? Upstream data lists: ONLINE MATCHING, ARCADE
  MIX (both locked), NEW TUNES, K-POP, ORIGINAL, WORLD MUSIC, XROSS, SHORT CUT, REMIX, FULL
  SONG, CO-OP, SERIES ZONE, RISE VOL.1 (locked), DIFFICULTY ZONE SINGLE, DIFFICULTY ZONE
  DOUBLE.
- Inside SERIES ZONE and the difficulty zones, how do you move between sub-zones (1st~ZERO ...
  PHOENIX 2, S1..S25, D5..D27) and which one is selected when you enter?
- Does stepping left or right wrap around at the ends? Does holding the button scroll
  faster, and is there a jump button (for example 10 songs at a time)?
- After you pick a song and finish it, is the cursor back on that same song and channel?
- In the difficulty channels, slot 1 is a RANDOM entry, so songs start at 2. Confirm.
- Which songs appear in which channel when full songs and remixes are hidden or shown
  (the data has positions assuming everything is shown).

Model the cost of a route in button presses. Wrap-around means the distance between two
positions in a channel of N songs is `min(d, N - d)`. Verify the router with unit tests that
need no framework (a plain Node or Python script is fine, not shipped).

## Data trust

Sources of each position are in `data/songs.json` (`source` field):

- Observed on our cabinet or upstream: Series Zones, short cut, remix, full song. Trust.
- Counts verified on our cabinet (K-POP 22, ORIGINAL 340, WORLD MUSIC 133, XROSS 45, NEW
  TUNES 38), order computed from the sort rule: K-POP, WORLD MUSIC, XROSS, NEW TUNES.
- ORIGINAL order is computed and may be off by 1. Show "about" on its positions.
- Difficulty channels: upstream order shifted for new songs. Never confirmed on our
  cabinet. Show them as the fallback route only.
- Include a way for the user to report a wrong position from the page, stored in
  `localStorage` and exportable as text (a copy button). No network.

Because of this, add a way to fix the data cheaply: the user will film more channels and the
data will be rebuilt with `build_data.py`, then `build_web.py`.

## Deliverables

- `web/index.html`, `web/d.<hash>.txt` (or similar), `build_web.py`, `docs/controls.md`.
- A short README section on building and serving it, and the measured sizes.
- Test the page in a real mobile viewport (use the claude-in-chrome or browser tooling if
  available) at 360x640 and check search, route, new credit and offline reload.
- Do not commit. Do not add `Co-Authored-By` text anywhere.
