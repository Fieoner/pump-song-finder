# Pump Song Finder: notes for Claude

Read `README.md` first: how to run it, the files, and the owner's rules for changes, which are binding.
Then `docs/how-to.md` for the change at hand, `docs/controls.md` before touching the router,
`docs/looks.md` before touching how the page looks, `docs/data.md` before touching the data.
Live: https://fieoner.github.io/pump-song-finder/ · `main` deploys.

After any change: `python3 build_web.py && node test/router_test.js`.

## Working agreements

- The reader of the code and the docs is an engineer who is new here and has no AI. Write for them.
- Never include `Co-Authored-By` text anywhere.
- Commit with the repo-local noreply identity. Never put the owner's real name or personal email
  in commits, docs or the page.
- Do not commit `sources/*.db` (no licence). Keep crediting both upstream repos. Do not open
  issues or contact upstream projects.
- Do not change `data/songs.json` or the order of the category channels in `build_data.py` unless asked.
- Do not guess game rules: ask, then record the answer in `docs/controls.md` as Confirmed.
- The owner can test on a real Phoenix 2 cabinet (operator menu, free play) and can film
  channels. They have no RISE Vol.1, so they cannot check RISE data.
- No browser is installed. For browser tests, install Playwright in a scratch directory. After a change
  to the layout run `test/layout_check.js` (how to: its first lines) and look at its screenshots.
