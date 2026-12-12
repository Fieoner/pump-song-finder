#!/usr/bin/env python3
"""Build the compact web data file from data/songs.json (standard library only).

Output: web/songs.<hash>.json
  {"t": [title, ...],                       one entry per song, index = song id
   "a": [artist, ...], "b": [bpm, ...],     same index as "t"; "" if unknown
   "r": first RISE song id,                 ids >= r are RISE Vol.1 songs (data/rise.json),
                                            appended after the others in each channel
   "c": [[channel, trust, [id, ...]], ...]} list index + 1 = position on the cabinet;
                                            -1 = the RANDOM slot (difficulty channels, slot 1)
Trust tiers (lower is better), derived from the `source` field:
  0 observed on a cabinet or upstream (Series Zones, SHORT CUT, REMIX, FULL SONG)
  1 counter verified on our cabinet, order computed (K-POP, WORLD MUSIC, XROSS, NEW TUNES)
  2 order computed, may be off by 1 (ORIGINAL)
  3 never confirmed: RISE VOL.1 (and the difficulty channels, if SKIP is emptied)
RISE songs are always treated as tier 3 by the page, whatever channel they are in.

Then rewrites the data filename in web/index.html and web/sw.js and removes stale
songs.*.json files. Prints byte counts.
"""
import glob
import gzip
import hashlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(HERE, "web")

TRUST = {
    "observed": 0,
    "observed on our cabinet": 0,
    "assumed same as PHOENIX 2 zone": 1,
    "computed": 1,
    "computed, may be off by 1": 2,
    "upstream order, shifted for new songs": 3,
}
# difficulty channels mix "computed" and "upstream..." rows; they are tier 3 as a whole
RANDOM_SLOT = -1
# Difficulty channels are not shipped: a route into one also needs the level the player wants
# (S1..S26, D5..D28), which we cannot know. data/songs.json keeps them. Set to () to ship them.
SKIP = ("DIFFICULTY",)


def trust_of(channel, sources):
    if channel.startswith("DIFFICULTY") or channel == "RISE VOL.1":
        return 3
    unknown = sources - TRUST.keys()
    if unknown:
        sys.exit(f"unknown source {unknown} in {channel}")
    return max(TRUST[s] for s in sources)


def main():
    songs = json.load(open(os.path.join(HERE, "data", "songs.json"), encoding="utf-8"))
    rise = json.load(open(os.path.join(HERE, "data", "rise.json"), encoding="utf-8"))
    titles = [s["title"] for s in songs]
    first_rise = len(titles)
    titles += rise["songs"]
    info = songs + rise["info"]
    chans = {}
    for i, s in enumerate(songs):
        for w in s["where"]:
            if w["channel"].startswith(SKIP):
                continue
            c = chans.setdefault(w["channel"], {"of": w["of"], "pos": {}, "src": set()})
            if c["of"] != w["of"] or w["position"] in c["pos"]:
                sys.exit(f"inconsistent {w['channel']} at {w['position']}")
            c["pos"][w["position"]] = i
            c["src"].add(w["source"])

    out = []
    for name in sorted(set(chans) | {n for n in rise["append"] if not n.startswith(SKIP)}):
        c = chans.setdefault(name, {"of": 0, "pos": {}, "src": {"computed"}})  # RISE VOL.1 only
        row = []
        for p in range(1, c["of"] + 1):
            if p in c["pos"]:
                row.append(c["pos"][p])
            elif name.startswith("DIFFICULTY") and p == 1:
                row.append(RANDOM_SLOT)
            else:
                sys.exit(f"gap in {name} at {p}")
        row += [first_rise + k for k in rise["append"].get(name, [])]
        out.append([name, trust_of(name, c["src"]), row])

    blob = json.dumps({"t": titles, "a": [s["artist"] for s in info], "b": [s["bpm"] for s in info], "r": first_rise, "c": out}, ensure_ascii=False, separators=(",", ":")).encode()
    h = hashlib.sha256(blob).hexdigest()[:8]
    fname = f"songs.{h}.json"
    os.makedirs(WEB, exist_ok=True)
    for old in glob.glob(os.path.join(WEB, "songs.*.json")):
        os.remove(old)
    open(os.path.join(WEB, fname), "wb").write(blob)

    gz = len(gzip.compress(blob, 9))
    total = gz
    for name in ("index.html", "sw.js"):
        path = os.path.join(WEB, name)
        if not os.path.exists(path):
            continue
        t = open(path, encoding="utf-8").read()
        t, n = re.subn(r"songs\.(?:[0-9a-f]{8}|XXXXXXXX)\.json", fname, t)
        open(path, "w", encoding="utf-8").write(t)
        g = len(gzip.compress(t.encode(), 9))
        print(f"{name} {len(t.encode())} B, {g} B gzipped ({n} data name refs)")
        if name == "index.html":
            total += g
    print(f"{fname} {len(blob)} B, {gz} B gzipped")
    print(f"index.html + data gzipped: {total} B")


if __name__ == "__main__":
    main()
