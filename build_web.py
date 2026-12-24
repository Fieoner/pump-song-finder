#!/usr/bin/env python3
"""Build the two files of web/ that are not in git (standard library only).

web/index.html: src/index.html with the CSS and JS files it names in {{ }} put in place, so that a
phone gets the whole page in one request.

web/data.json: the songs and channels, from data/. If you change its format, give the file a new name
too: for one visit a phone can have the old page with the new file, or the other way round.

{"titles": [...],     one per song, index = song id
 "artists": [...],    same order; "" if unknown
 "bpms": [...],       same
 "firstRiseId": n,    songs from this id on are RISE Vol.1 songs, listed only in RISE VOL.1
 "channels": [{"name", "doubt", "songs": [song id, ...]}, ...]}    in the order of the cabinet

doubt says how unsure we are of a channel's order:
  0 read off a cabinet or upstream
  1 song count checked on our cabinet, order computed
  2 computed and may be off by 1, or guessed (RISE VOL.1)
The page only uses it to choose between routes; it is not shown.
"""
import gzip
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

# the `source` values in data/songs.json
DOUBT = {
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


def build_data():
    songs = json.loads(read("data", "songs.json"))
    rise = json.loads(read("data", "rise.json"))

    channels = {}  # name -> {"total": n, "songs": {position: song id}, "doubt": n}
    for song_id, song in enumerate(songs):
        for where in song["where"]:
            name, position = where["channel"], where["position"]
            channel = channels.setdefault(name, {"total": where["of"], "songs": {}, "doubt": 0})
            if channel["total"] != where["of"] or position in channel["songs"]:
                sys.exit(f"inconsistent {name} at {position}")
            if where["source"] not in DOUBT:
                sys.exit(f"unknown source {where['source']!r} in {name}")
            channel["songs"][position] = song_id
            channel["doubt"] = max(channel["doubt"], DOUBT[where["source"]])
    listed = []
    for name, channel in sorted(channels.items()):
        for position in range(1, channel["total"] + 1):
            if position not in channel["songs"]:
                sys.exit(f"gap in {name} at {position}")
        in_order = [song_id for _, song_id in sorted(channel["songs"].items())]
        listed.append({"name": name, "doubt": channel["doubt"], "songs": in_order})
    every = songs + rise
    listed.append({"name": "RISE VOL.1", "doubt": 2, "songs": list(range(len(songs), len(every)))})

    data = {
        "titles": [song["title"] for song in every],
        "artists": [song["artist"] for song in every],
        "bpms": [song["bpm"] for song in every],
        "firstRiseId": len(songs),
        "channels": listed,
    }
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    total = write("index.html", build_page()) + write("data.json", build_data())
    print(f"together {total}")
