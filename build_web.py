#!/usr/bin/env python3
"""Build the two files of web/ that are not in git (standard library only).

web/index.html: src/index.html with the CSS and JS files it names in {{ }} put in place, so that a
phone gets the whole page in one request.

web/songs.json: the songs and channels, from data/:

{"t": [title, ...],       one entry per song, index = song id
 "a": [artist, ...],      same index as "t"; "" if unknown
 "b": [bpm, ...],         same
 "r": first RISE song id, ids >= r are RISE Vol.1 songs, listed only in RISE VOL.1
 "c": [[channel, trust, [song id, ...]], ...]}   list index + 1 = position on the cabinet

trust says how sure we are of a channel's order, lower is better:
  0 read off a cabinet or upstream
  1 song count checked on our cabinet, order computed
  2 computed and may be off by 1, or guessed (RISE VOL.1)
The page only uses it to rank routes; it is not shown.
"""
import gzip
import json
import os
import re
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


def read(*path):
    with open(os.path.join(HERE, *path), encoding="utf-8") as f:
        return f.read()


def write(name, text):
    """Write a file of web/ and print its size as phones download it."""
    with open(os.path.join(HERE, "web", name), "w", encoding="utf-8") as f:
        f.write(text)
    size = len(gzip.compress(text.encode(), 9))
    print(f"web/{name}: {size} bytes gzipped")
    return size


def build_page():
    return re.sub(r"\{\{ (\S+) \}\}\n", lambda match: read("src", match[1]), read("src", "index.html"))


def build_songs():
    songs = json.loads(read("data", "songs.json"))
    rise = json.loads(read("data", "rise.json"))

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
    rows = []
    for name, channel in sorted(channels.items()):
        row = []
        for position in range(1, channel["total"] + 1):
            if position not in channel["songs"]:
                sys.exit(f"gap in {name} at {position}")
            row.append(channel["songs"][position])
        rows.append([name, channel["trust"], row])
    rows.append(["RISE VOL.1", 2, list(range(len(songs), len(songs) + len(rise)))])

    every = songs + rise
    data = {
        "t": [s["title"] for s in every],
        "a": [s["artist"] for s in every],
        "b": [s["bpm"] for s in every],
        "r": len(songs),
        "c": rows,
    }
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    total = write("index.html", build_page()) + write("songs.json", build_songs())
    print(f"together {total}")
