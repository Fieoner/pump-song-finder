#!/usr/bin/env python3
"""Build data/songs.json: English-titled song positions on a PIU Phoenix 2 cabinet.

Positions: sources/nav_index.json (github.com/khal1234/pump-zone-order).
English titles: sources/pumpout-phoenix-2-1.03.db (github.com/aaaaaa2493/pumpout-db-updates).
"""
import collections
import json
import re
import sqlite3
import unicodedata

n = json.load(open("sources/nav_index.json", encoding="utf-8"))
c = sqlite3.connect("file:sources/pumpout-phoenix-2-1.03.db?mode=ro", uri=True)
CURRENT = 203  # Phoenix 2 v1.03.0

# Korean titles whose spelling differs from the database: name -> songId
MANUAL = {
    "Re : 엔드 오브 어 드림": 895, "김치 핑거즈": 743, "꺼림칙한": 654, "니알라토텝": 736,
    "더 레버리": 876, "데사파레세르": 744, "도나텔로": 671, "디 엔드 오브 더 월드 ft. Skizzo": 788,
    "디그니티": 76, "디그니티 - FULL SONG -": 75, "라 그랑드 루즈": 739, "라젠스키 캉캉": 763,
    "러브 이즈 어 데인저 존 2 - FULL SONG -": 111, "레미니센스": 463,
    "레이브 언틸 디 어스 엔드": 669, "리펜턴스": 884, "모페모페": 894, "반야-P 클래식 리믹스": 767,
    "브레이크 아웃": 685, "비메라": 110, "슈퍼 카프리시오": 657, "스타드림 (feat. Romelon)": 847,
    "시간의 회랑 라비린스": 888, "시그너스": 897, "실버 비트 feat. ChisaUezono": 676,
    "아이스 오브 데스": 771, "아이올라이트 스카이": 837, "어 사이트 데 라 루": 684,
    "언더월드 ft. Skizzo (PIU Edit.)": 996, "오버 더 호라이즌": 849, "오블리터레이션": 734,
    "우라늄": 819, "우츠시요 노 카제 feat. Kana": 636, "웨딩 크래셔": 733, "유 앤 아이": 779,
    "이미지네이션": 755, "이스케이프": 689, "익스트림 음악학원 1교시  feat. Nanahira": 1002,
    "익스트림 음악학원 2교시  feat. Nanahira": 1003, "일 더하기 일은 귀요미": 840,
    "진폐증 ft. Kagamine Len/GUMI": 919, "컨플릭트": 784, "크로스 레이 (feat. 月下Lia)": 896,
    "크로스 소울": 806, "크로싱 델타": 879, "클럽 나이트": 753, "킵 온!": 656, "텔링 포츈 플라워": 886,
    "팝 시퀀스": 891, "페이브 가든": 890, "포세이돈": 741, "폴른 엔젤": 494, "풀 문": 800,
    "할로윈 파티 ~Multiverse~": 935, "헬로우": 434, "휴먼 익스팅션 (PIU Edit.)": 1027,
    "히페리온 - SHORT CUT -": 666,
}

order = dict(c.execute("select versionId, sortOrder from version"))
ancestors = {a for a, in c.execute(
    "select ancestorId from _derived_versionAncestor where versionId=?", (CURRENT,))} | {CURRENT}


def latest(query):
    best = {}
    for key, version, value in c.execute(query):
        if version in ancestors and (key not in best or order[version] > best[key][0]):
            best[key] = (order[version], value)
    return {k: v for k, (_, v) in best.items()}


song_op = latest("select songId, versionId, operationId from songVersion")
chart_op = latest("select chartId, versionId, operationId from chartVersion")
rating = latest("select v.chartId, v.versionId, r.modeId || ':' || r.difficultyId "
                "from chartRatingVersion v join chartRating r using(chartRatingId)")
category = latest("select v.songId, v.versionId, k.internalTitle from songCategoryVersion v "
                  "join songCategory s using(songCategoryId) join category k using(categoryId)")
mode = dict(c.execute("select modeId, internalAbbreviation from mode"))
level = dict(c.execute("select difficultyId, value from difficulty"))
charts = collections.defaultdict(set)
for chart_id, song_id in c.execute("select chartId, songId from chart"):
    if chart_op.get(chart_id, 2) != 2 and chart_id in rating:
        m, d = map(int, rating[chart_id].split(":"))
        if mode[m] in ("S", "D") and level[d] is not None:
            charts[song_id].add(f"{mode[m]}{level[d]}")

cut = dict(c.execute("select songId, cutId from song"))
english = dict(c.execute("select songId, internalTitle from song"))
english.update(c.execute("select songId, title from songTitle where languageId=22"))
live = {s for s, op in song_op.items() if op != 2}

# artist and BPM, shown under the title on the page. Either may be "" (not in the database).
artist = {}
for song_id, prefix, name in c.execute("select songId, prefix, internalTitle from songArtist "
                                       "join artist using(artistId) order by songId, sortOrder, artistId"):
    joiner = f" {prefix.strip()} " if prefix.strip() else ", "
    artist[song_id] = artist[song_id] + joiner + name.strip() if song_id in artist else name.strip()
bpm_range = latest("select v.songId, v.versionId, b.songBpmId from songBpmVersion v join songBpm b using(songBpmId)")
bpm_values = {i: (lo, hi) for i, lo, hi in c.execute("select songBpmId, bpmMin, bpmMax from songBpm")}


def info(i):
    lo, hi = bpm_values.get(bpm_range.get(i), (None, None))
    bpm = "" if not lo or not hi else f"{lo:g}" if lo == hi else f"{lo:g}-{hi:g}"
    return {"artist": artist.get(i, ""), "bpm": bpm}


def norm(s):
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFKC", s).lower())


titles = collections.defaultdict(set)
for song_id, title in c.execute("select songId, title from songTitle"):
    titles[norm(title)].add(song_id)
for song_id, title in english.items():
    titles[norm(title)].add(song_id)

alias = n["alias"]


def canon(s):
    return alias.get(s, s)


series = {canon(k): v for k, v in n["series"].items()}
channel = {canon(k): v for k, v in n["channel"].items()}
cats = {canon(k): v for k, v in n["cats"].items()}
levels = collections.defaultdict(dict)
for key, pos in n["levels"].items():
    name, lv = key.rsplit("|", 1)
    levels[canon(name)][lv] = pos["all"]
chart_list = {canon(k): v for k, v in n["chartsOf"].items()}
names = sorted(set(series) | set(channel) | set(cats) | set(chart_list))


def split_cut(s):
    m = re.search(r"\s*-\s*(SHORT CUT|FULL SONG|REMIX)\s*-\s*$", s)
    if m:
        return s[:m.start()], {"SHORT CUT": 1, "REMIX": 3, "FULL SONG": 4}[m[1]]
    return s, 3 if channel.get(s, {}).get("kind") == "리믹스" else None


def fold(lv):  # the cabinet's top level folders are S25+ and D27+
    return lv[0] + str(min(int(lv[1:]), {"S": 25, "D": 27}[lv[0]]))


def their_charts(s):
    return {fold(x) for x in chart_list.get(s, []) if x[0] in "SD"}


ids = {k: v for k, v in MANUAL.items() if k in names}
for s in names:
    if s in ids:
        continue
    base, kind = split_cut(s)
    hits = (titles.get(norm(s)) or titles.get(norm(base)) or set()) & live
    hits = {i for i in hits if cut[i] == kind} if kind else ({i for i in hits if cut[i] == 2} or hits)
    if len(hits) == 1:
        ids[s] = hits.pop()

# Remaining names: match on an identical, unique set of difficulty levels.
used = set(ids.values())
exact = {}
for s in names:
    if s in ids or not their_charts(s):
        continue
    kind = split_cut(s)[1]
    found = [i for i in live - used
             if (not kind or cut[i] == kind) and {fold(x) for x in charts[i]} == their_charts(s)]
    if len(found) == 1:
        exact[s] = found[0]
claims = collections.Counter(exact.values())
ids.update({s: i for s, i in exact.items() if claims[i] == 1})

TILE = {"K-POP": "K-POP", "ORIGINAL": "ORIGINAL", "WORLD MUSIC": "WORLD MUSIC",
        "J-MUSIC": "WORLD MUSIC", "XROSS": "XROSS"}  # Phoenix 2 merged J-Music into World Music
ZONES = ["PHOENIX 2", "PHOENIX", "XX", "PRIME 2", "PRIME", "FIESTA~FIESTA 2", "NX~NXA", "1st~ZERO"]
KIND = {"숏컷": "SHORT CUT", "리믹스": "REMIX", "풀송": "FULL SONG"}

songs, unmatched = [], []
for s in names:
    if s not in series and s not in channel and s not in cats and s not in levels:
        continue  # not on the Phoenix 2 cabinet
    i = ids.get(s)
    if i is None:
        unmatched.append(s)
    song = {"title": english.get(i, s).strip(), "korean": s, "where": []}
    if s in series:
        z = series[s]["zone"]
        song["where"].append({"channel": f"SERIES ZONE > {z}", "position": series[s]["pos"]["all"],
                              "of": n["seriesTotals"][z]["all"], "source": "observed"})
    for e in cats.get(s, []):
        song["where"].append({"channel": e["tile"], "position": e["pos"], "of": e["total"],
                              "source": "observed"})
    if s in channel:
        e = channel[s]
        song["where"].append({"channel": KIND[e["kind"]], "position": e["pos"], "of": e["total"],
                              "source": "observed"})
    for lv, pos in levels.get(s, {}).items():
        side = "SINGLE" if lv[0] == "S" else "DOUBLE"
        song["where"].append({"channel": f"DIFFICULTY {side} > {lv}", "position": pos,
                              "of": n["levelTotals"][lv]["all"], "source": "observed"})
    song["_id"] = i
    song["_cut"] = cut.get(i)
    songs.append(song)

# ---- Phoenix 2 series zone as read off our own cabinet (sources/phoenix2_zone.txt) ----
ZONE_IDS = {"INFINITE ENERGY -Overdoze-": 1070}  # shown stylised on screen
by_id = {s["_id"]: s for s in songs if s["_id"] is not None}
zone = []
for line in open("sources/phoenix2_zone.txt", encoding="utf-8").read().splitlines():
    if not line.strip():
        continue
    found = ZONE_IDS.get(line) or next(iter(
        {i for i in titles.get(norm(line), ()) if cut[i] == 2}), None)
    assert found, f"no database match for {line!r}"
    zone.append(found)
assert len(zone) == len(set(zone)) == 38

old_zone = {s["_id"] for s in songs if any(w["channel"] == "SERIES ZONE > PHOENIX 2" for w in s["where"])}
for song in songs:
    song["where"] = [w for w in song["where"] if w["channel"] != "SERIES ZONE > PHOENIX 2"]
for i in zone:
    if i not in by_id:
        by_id[i] = {"title": english[i].strip(), "korean": None, "where": [], "_id": i, "_cut": cut[i]}
        songs.append(by_id[i])
    by_id[i]["where"].append({"channel": "SERIES ZONE > PHOENIX 2", "position": zone.index(i) + 1,
                              "of": len(zone), "source": "observed on our cabinet"})
removed = sorted(old_zone - set(zone))
print("in old PHOENIX 2 zone but not on our cabinet:", [by_id[i]["title"] for i in removed])
for i in removed:
    by_id[i]["where"] = []  # nothing known to put them anywhere else

zone_pos = {}  # songId -> (version index, position) in its series zone
for song in songs:
    for w in song["where"]:
        if w["channel"].startswith("SERIES ZONE > ") and song["_id"] is not None:
            zone_pos[song["_id"]] = (ZONES.index(w["channel"].split("> ")[1]), w["position"])


def tile_of(i):
    return TILE.get(category.get(i))


CATS = ["K-POP", "ORIGINAL", "WORLD MUSIC", "XROSS"]


def sort_key(i):
    return (CATS.index(tile_of(i)), *zone_pos[i])


# Category channels: series zones filtered by category, newest version first.
# Everything on screen so far agrees with this, except ORIGINAL (see README).
for tile in CATS:
    ids_in = sorted((i for i in zone_pos if cut[i] == 2 and tile_of(i) == tile),
                    key=sort_key)
    for pos, i in enumerate(ids_in, 1):
        song = by_id[i]
        song["where"] = [w for w in song["where"] if w["channel"] != tile]
        song["where"].append({"channel": tile, "position": pos, "of": len(ids_in),
                              "source": "computed" if tile != "ORIGINAL" else "computed, may be off by 1"})

# NEW TUNES had exactly the same songs in the same order as the PHOENIX 2 zone upstream.
for song in songs:
    song["where"] = [w for w in song["where"] if w["channel"] != "NEW TUNES"]
for pos, i in enumerate(zone, 1):
    by_id[i]["where"].append({"channel": "NEW TUNES", "position": pos, "of": len(zone),
                              "source": "assumed same as PHOENIX 2 zone"})

# Difficulty channels: keep the order read upstream, drop our removed songs, and slot
# the PHOENIX 2 songs in by the sort rule. Slot 1 of each is the RANDOM entry.
channels = collections.defaultdict(list)
for song in songs:
    for w in song["where"]:
        if w["channel"].startswith("DIFFICULTY") and song["_id"] not in zone:
            channels[w["channel"]].append((w["position"], song))
for song in songs:
    song["where"] = [w for w in song["where"] if not w["channel"].startswith("DIFFICULTY")]
for name, members in channels.items():
    lv = name.split("> ")[1]
    base = [s for _, s in sorted(members, key=lambda m: m[0]) if s["_id"] not in removed]
    new = sorted((by_id[i] for i in zone if lv in {fold(x) for x in charts[i]}), key=lambda s: sort_key(s["_id"]))
    out = list(base)
    for song in reversed(new):
        k = sort_key(song["_id"])
        at = next((n for n, s in enumerate(out)
                   if s["_id"] in zone_pos and cut[s["_id"]] == 2 and sort_key(s["_id"]) > k), len(out))
        out.insert(at, song)
    for pos, song in enumerate(out, 2):
        song["where"].append({"channel": name, "position": pos, "of": len(out) + 1,
                              "source": "upstream order, shifted for new songs" if song["_id"] not in zone else "computed"})
for song in songs:
    song.update(info(song["_id"]))
    del song["_id"], song["_cut"]
songs = [s for s in songs if s["where"]]
songs.sort(key=lambda x: x["title"].lower())
json.dump(songs, open("data/songs.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(songs)} songs written, {len(unmatched)} without English title: {unmatched}")

# ---- RISE Vol.1 overlay (data/rise.json) ----
# RISE Vol.1 belongs to the player's account, and the account we filmed with has none, so none of this has been seen. The 29 RISE songs are kept out of
# songs.json (which describes an account without RISE) and written as songs to *append* to
# channels: sorted by song id (an assumption), after every other song. The sort rule puts the
# RISE category after XROSS, so the end is where they land in difficulty channels; NEW TUNES
# and the PHOENIX 2 zone get them after the 38 filmed songs. Their database category is RISE,
# not K-POP/ORIGINAL/WORLD MUSIC/XROSS, so they are not placed in those four channels.
rise = sorted(i for i, k in category.items() if k == "RISE" and i in live)
assert all(cut[i] == 2 for i in rise)
append = {"RISE VOL.1": list(range(len(rise))),
          "NEW TUNES": list(range(len(rise))),
          "SERIES ZONE > PHOENIX 2": list(range(len(rise)))}
for k, i in enumerate(rise):
    for lv in sorted({fold(x) for x in charts[i]}, key=lambda x: (x[0], int(x[1:]))):
        side = "SINGLE" if lv[0] == "S" else "DOUBLE"
        append.setdefault(f"DIFFICULTY {side} > {lv}", []).append(k)
json.dump({"songs": [english[i].strip() for i in rise], "info": [info(i) for i in rise], "append": append},
          open("data/rise.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(rise)} RISE songs written to data/rise.json")
