# Known issues, unverified assumptions and ideas

Check here before "fixing" data or rules. Items marked **verify** need the owner at the
cabinet; **cannot verify** need an account with RISE Vol.1.

## Data

- **Difficulty channels are not used by the page** (owner decision: the level is unknown and asking
  for it makes the app tedious). `data/songs.json` still has them, never confirmed on the cabinet: upstream order shifted by
  hand-slotting the 38 new Phoenix 2 songs.
- **ORIGINAL order is computed and may be off by 1** ("about"). Only the count (340) is verified.
- **K-POP, WORLD MUSIC, XROSS, NEW TUNES:** counts verified, order computed from the sort rule
  or assumed. NEW TUNES is assumed to mirror the PHOENIX 2 zone.
- **S26 and D28 probably should not exist.** The data has `DIFFICULTY SINGLE > S26` (1 song) and
  `DIFFICULTY DOUBLE > D28` (3 songs) from upstream, but upstream's own `levelFold` says the top
  folders are S25+ and D27+ (`D28 -> D27`, `S26 -> S25`) and `build_data.py` folds charts the
  same way for the new songs. **verify** which zones exist on the cabinet; if they do not, fold
  these songs into S25/D27 (positions of the rest change).
- **Upstream default Double zone is D13**, the owner confirmed D16 on this cabinet (the page uses
  D16). Single default S13 matches.
- **Positions marked "observed" upstream include interpolated ones**, not distinguishable here
  (see upstream `out/arcade_series_zone_order.csv`).
- One song has no English title (`러브 이즈 어 데인저 존 2 (Try To B.P.M)`).
- The repo does not contain the pumpout `.db` (no licence). A fresh clone cannot run
  `build_data.py` until the file is downloaded (README has the command).

## RISE Vol.1 (cannot verify)

RISE is tied to the **player's account**, not the cabinet. The page has a per-browser checkbox,
off by default. Everything about RISE placement is an estimate:
- order among the 29 songs is song-id order (the database has no cabinet order, and the
  existing PHOENIX 2 zone is not in id order, so this is a guess);
- they are appended to NEW TUNES, SERIES ZONE > PHOENIX 2 and RISE VOL.1 (difficulty channels are
  skipped, like for every song); the owner said they are in "all the other channels and also NEW TUNES", but they have
  database category RISE so they are **not** in K-POP, ORIGINAL, WORLD MUSIC or XROSS;
- the RISE VOL.1 tile is assumed unlocked and a plain song list with RISE, locked without;
- appended = no existing song moves; if real RISE songs are interleaved, that is wrong.

## Game rules still assumed (see `docs/controls.md`, marked Assumed)

- Centre (5) opens a tile or sub-zone, and the sub-zone list comes before the song list. The owner
  said the assumptions in `docs/controls.md` are correct but never described them in detail.
- Hearts visibility beyond what the owner said (**verify**): at 1 heart the page keeps only the
  SHORT CUT tile although short cut songs also sit in Series Zone/difficulty channels; non-song tiles
  (ONLINE MATCHING, ARCADE MIX, CO-OP, locked RISE) stay from 2 hearts; empty sub-zones vanish;
  where the cursor goes when its song is hidden (NEW TUNES 1, else the first tile left).
- The cabinet's own operator setting that hides full songs/remixes is not modelled. The data
  assumes they are shown, and the hearts rules hide them anyway when you cannot afford them.
- Holding a button scrolls faster after a slow ramp-up; the page counts one press per song.
  Long walks (30+ presses) are probably quicker by holding. No multi-song jump exists.
- Premium mode with 6 hearts only. Other modes (free play, different hearts) are not modelled.

## Page

- **Two sequential requests** (HTML, then data, started from the head). The data cannot be
  inlined without losing the long-cache versioned data file.
- **Cache on GitHub Pages is a fixed 10 minutes**, and the service worker shows the cached version
  first, so a new deploy reaches a phone on the visit after next. `Cache-Control` headers cannot be set there.
- Service worker does not work over plain http on a LAN IP (only https/localhost), so offline mode
  cannot be tested that way. Old versioned data files accumulate in the cache (about 30 KB each).
- No way to set the current position other than searching and tapping "Picked it", or the
  "next search" shortcut: a route not confirmed is treated as played when you search again.
  There is no "I am actually at X" correction other than searching that song and tapping Picked it.
- The wrong-position flags are only stored in the browser and copied by hand. Nothing is sent anywhere.
- Hearts can be wrong if the player forgets a pick; there are − / + buttons to correct them.
- Search is ASCII only (Korean titles and non-Latin characters are dropped, titles with only such
  characters cannot be found). No fuzzy matching: a typo finds nothing.
- Glyphs on route steps are drawn with inline SVG; no icon fonts or images are used.
- Never tested on a real iOS device; tested only in headless Chromium (mobile viewport emulation).
- Keyboard: Enter on the first result from the box is not wired (use Down then Enter).

## Ideas not done

- A test of the DOM part in the repo (a small Playwright script).
- Fold or drop S26/D28 once verified; film ORIGINAL and the difficulty channels to remove "about"
  and "unconfirmed".
- Show the heart cost per song in the list.
- Use hold-to-scroll for long walks (needs the cabinet's speed ramp measured).
