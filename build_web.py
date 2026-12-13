#!/usr/bin/env python3
"""Build web/songs.json, the file the page loads, from data/ (standard library only).

{"t": [title, ...],       one entry per song, index = song id
 "a": [artist, ...],      same index as "t"; "" if unknown
 "b": [bpm, ...],         same
 "r": first RISE song id, ids >= r are RISE Vol.1 songs
 "c": [[channel, trust, [song id, ...]], ...]}   list index + 1 = position on the cabinet

trust says how sure we are of a channel's order, lower is better:
  0 read off a cabinet or upstream
  1 song count checked on our cabinet, order computed
  2 computed, may be off by 1
  3 never seen (RISE VOL.1; the page also treats every RISE song as 3)
The page only uses it to rank routes; it is not shown.
"""
import gzip
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

# the `source` values in data/songs.json
TRUST = {
    "observed": 0,
    "observed on our cabinet": 0,
    "assumed same as PHOENIX 2 zone": 1,
    "computed": 1,
    "computed, may be off by 1": 2,
}
# RISE songs go after all the others in these channels, so no other position moves
RISE_CHANNELS = ["NEW TUNES", "SERIES ZONE > PHOENIX 2", "RISE VOL.1"]


def load(name):
    with open(os.path.join(HERE, "data", name), encoding="utf-8") as f:
        return json.load(f)


def main():
    songs = load("songs.json")
    rise = load("rise.json")

    channels = {}  # name -> {"total": n, "songs": {position: song id}, "trust": tier}
    for song_id, song in enumerate(songs):
        for where in song["where"]:
            name, position = where["channel"], where["position"]
            channel = channels.setdefault(name, {"total": where["of"], "songs": {}, "trust": 0})
            if channel["total"] != where["of"] or position in channel["songs"]:
                sys.exit(f"inconsistent {name} at {position}")
            if where["source"] not in TRUST:
                sys.exit(f"unknown source {where['source']!r} in {name}")
            channel["songs"][position] = song_id
            channel["trust"] = max(channel["trust"], TRUST[where["source"]])
    channels["RISE VOL.1"] = {"total": 0, "songs": {}, "trust": 3}

    rise_ids = list(range(len(songs), len(songs) + len(rise)))
    rows = []
    for name, channel in sorted(channels.items()):
        row = []
        for position in range(1, channel["total"] + 1):
            if position not in channel["songs"]:
                sys.exit(f"gap in {name} at {position}")
            row.append(channel["songs"][position])
        if name in RISE_CHANNELS:
            row += rise_ids
        rows.append([name, channel["trust"], row])

    every = songs + rise
    data = {
        "t": [s["title"] for s in every],
        "a": [s["artist"] for s in every],
        "b": [s["bpm"] for s in every],
        "r": len(songs),
        "c": rows,
    }
    blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    with open(os.path.join(HERE, "web", "songs.json"), "wb") as f:
        f.write(blob)

    with open(os.path.join(HERE, "web", "index.html"), "rb") as f:
        page = f.read()
    sizes = {"index.html": len(gzip.compress(page, 9)), "songs.json": len(gzip.compress(blob, 9))}
    print(", ".join(f"{name} {size} B" for name, size in sizes.items()), f"= {sum(sizes.values())} B gzipped")


if __name__ == "__main__":
    main()
