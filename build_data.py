#!/usr/bin/env python3
"""Build data/songs.json and data/rise.json from sources/. When and how to run it: docs/data.md.

The positions come from upstream's list (nav_index.json), which has Korean song names. Titles, artists
and BPM come from the database (pumpout), which has its own song ids. So first every name gets its song
id, then every song its places, and then come the channels nobody has read off a cabinet.
"""
import collections
import json
import os
import re
import sqlite3
import unicodedata
from types import SimpleNamespace

HERE = os.path.dirname(os.path.abspath(__file__))
DATABASE = "pumpout-phoenix-2-1.04.db"
GAME, VERSION = "Phoenix 2", "v1.04.0"   # as the database calls them

# ids in the database
DELETED = 2                                        # operationId
ENGLISH = 22                                       # languageId
SHORT_CUT, ARCADE, REMIX, FULL_SONG = 1, 2, 3, 4   # cutId; ARCADE is a song of normal length

# Names in nav_index.json that differ too much from the database: name -> song id
MANUAL_IDS = {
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
    "사이먼 세이즈, 유로댄스!! (feat. Sara☆M)": 958,
}
# The database has two English titles for some songs, and the last one is used. These would get the
# wrong one, going by the Korean name read off a cabinet: song id -> title
MANUAL_TITLES = {
    24: "Another Truth",        # not "Cordiality"
    44: "Extra BanYa Remix",    # not "NON STOP REMIX: Mix 9-5"
    61: "BanYa HipHop Remix",   # not "NON STOP REMIX: Mix 3-3"
    158: "Exceed2 Opening",     # not "Raw"
}
# Lines of phoenix2_zone.txt that the cabinet shows stylised: line -> song id
MANUAL_ZONE_IDS = {"INFINITE ENERGY -Overdoze-": 1070}

SERIES_ZONES = ["PHOENIX 2", "PHOENIX", "XX", "PRIME 2", "PRIME", "FIESTA~FIESTA 2", "NX~NXA", "1st~ZERO"]
OUR_ZONE = "SERIES ZONE > PHOENIX 2"   # read off our own cabinet (sources/phoenix2_zone.txt)
# category in the database -> channel. Phoenix 2 merged J-MUSIC into WORLD MUSIC.
CATEGORY_CHANNELS = {"K-POP": "K-POP", "ORIGINAL": "ORIGINAL", "WORLD MUSIC": "WORLD MUSIC",
                     "J-MUSIC": "WORLD MUSIC", "XROSS": "XROSS"}
# what nav_index.json calls the channels of short cuts, remixes and full songs
UPSTREAM_CHANNELS = {"숏컷": "SHORT CUT", "리믹스": "REMIX", "풀송": "FULL SONG"}


def normalize(text):
    """Only letters and digits, lower case, so that spelling differences do not matter."""
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFKC", text).lower())


def read_json(name):
    with open(os.path.join(HERE, "sources", name), encoding="utf-8") as f:
        return json.load(f)


def write_json(name, value):
    with open(os.path.join(HERE, "data", name), "w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, indent=1)


# ---- The database ----

def read_database():
    """What the database says about this version of the game. All by song id, except ids_by_title."""
    path = os.path.join(HERE, "sources", DATABASE)
    query = sqlite3.connect(f"file:{path}?mode=ro", uri=True).execute

    (current,), = query("select versionId from version join mix using(mixId) "
                        "where mix.internalTitle = ? and version.internalTitle = ?", (GAME, VERSION))
    order = dict(query("select versionId, sortOrder from version"))
    versions = {current} | {version for version, in query(
        "select ancestorId from _derived_versionAncestor where versionId = ?", (current,))}

    def latest(sql):
        """The database keeps every change. From rows (id, version, value): id -> value today."""
        newest = {}
        for key, version, value in query(sql):
            if version in versions and (key not in newest or order[version] > newest[key][0]):
                newest[key] = (order[version], value)
        return {key: value for key, (_, value) in newest.items()}

    song_state = latest("select songId, versionId, operationId from songVersion")
    chart_state = latest("select chartId, versionId, operationId from chartVersion")
    chart_level = latest("select chartRatingVersion.chartId, versionId, "
                         "mode.internalAbbreviation || difficulty.value "
                         "from chartRatingVersion join chartRating using(chartRatingId) "
                         "join mode using(modeId) join difficulty using(difficultyId)")
    levels = collections.defaultdict(set)   # song id -> {"S12", "D20", ...}
    for chart, song in query("select chartId, songId from chart"):
        level = chart_level.get(chart)
        if chart_state.get(chart, DELETED) != DELETED and level and re.fullmatch(r"[SD]\d+", level):
            levels[song].add(level)

    title = dict(query("select songId, internalTitle from song"))
    title.update(query("select songId, title from songTitle where languageId = ?", (ENGLISH,)))
    title.update(MANUAL_TITLES)
    ids_by_title = collections.defaultdict(set)   # in every language
    for song, any_title in [*query("select songId, title from songTitle"), *title.items()]:
        ids_by_title[normalize(any_title)].add(song)

    artist = {}
    for song, prefix, name in query("select songId, prefix, internalTitle from songArtist "
                                    "join artist using(artistId) order by songId, sortOrder, artistId"):
        joiner = f" {prefix.strip()} " if prefix.strip() else ", "   # the prefix is "feat." and such
        artist[song] = artist[song] + joiner + name.strip() if song in artist else name.strip()

    bpm = {}
    lowest_and_highest = {row[0]: row[1:] for row in query("select songBpmId, bpmMin, bpmMax from songBpm")}
    bpm_ids = latest("select songBpmVersion.songId, versionId, songBpmId "
                     "from songBpmVersion join songBpm using(songBpmId)")
    for song, bpm_id in bpm_ids.items():
        low, high = lowest_and_highest[bpm_id]
        if low and high:
            bpm[song] = f"{low:g}" if low == high else f"{low:g}-{high:g}"

    return SimpleNamespace(
        existing={song for song, state in song_state.items() if state != DELETED},
        cut=dict(query("select songId, cutId from song")),
        category=latest("select songCategoryVersion.songId, versionId, internalTitle "
                        "from songCategoryVersion join songCategory using(songCategoryId) "
                        "join category using(categoryId)"),
        levels=levels, title=title, ids_by_title=ids_by_title, artist=artist, bpm=bpm)


# ---- Which song is it? ----

def match_names(names, db, upstream_channel, upstream_levels):
    """name in nav_index.json -> song id, for the names where that is certain."""

    def split_cut(name):
        """"X - SHORT CUT -" -> "X" and SHORT_CUT. The cut is None if the name does not tell."""
        ending = re.search(r"\s*-\s*(SHORT CUT|FULL SONG|REMIX)\s*-\s*$", name)
        if ending:
            cuts = {"SHORT CUT": SHORT_CUT, "REMIX": REMIX, "FULL SONG": FULL_SONG}
            return name[:ending.start()], cuts[ending[1]]
        in_remix = upstream_channel.get(name, {}).get("kind") == "리믹스"
        return name, REMIX if in_remix else None

    ids = {name: song for name, song in MANUAL_IDS.items() if name in names}

    # by title
    for name in names:
        if name in ids:
            continue
        base, cut = split_cut(name)
        found = db.ids_by_title.get(normalize(name)) or db.ids_by_title.get(normalize(base)) or set()
        found = found & db.existing
        if cut:
            found = {song for song in found if db.cut[song] == cut}
        else:
            found = {song for song in found if db.cut[song] == ARCADE} or found
        if len(found) == 1:
            ids[name] = found.pop()

    # the rest by difficulty levels, if exactly one song has the same ones
    def top_levels_as_one(level):
        """Upstream does not tell S25 and up apart, nor D27 and up."""
        return level[0] + str(min(int(level[1:]), {"S": 25, "D": 27}[level[0]]))

    def same_levels(name, song):
        theirs = {top_levels_as_one(level) for level in upstream_levels[name] if level[0] in "SD"}
        return theirs and theirs == {top_levels_as_one(level) for level in db.levels[song]}

    left = db.existing - set(ids.values())
    by_levels = {}
    for name in names:
        if name in ids or name not in upstream_levels:
            continue
        cut = split_cut(name)[1]
        found = [song for song in left if (not cut or db.cut[song] == cut) and same_levels(name, song)]
        if len(found) == 1:
            by_levels[name] = found[0]
    claims = collections.Counter(by_levels.values())
    ids.update({name: song for name, song in by_levels.items() if claims[song] == 1})
    return ids


def read_our_zone(db):
    """The song ids of sources/phoenix2_zone.txt, in cabinet order."""
    with open(os.path.join(HERE, "sources", "phoenix2_zone.txt"), encoding="utf-8") as f:
        lines = [line for line in f.read().splitlines() if line.strip()]
    zone = []
    for line in lines:
        found = {song for song in db.ids_by_title.get(normalize(line), ()) if db.cut[song] == ARCADE}
        if line in MANUAL_ZONE_IDS:
            found = {MANUAL_ZONE_IDS[line]}
        assert len(found) == 1, f"{line!r} matches {len(found)} songs, add it to MANUAL_ZONE_IDS"
        zone += found
    assert len(zone) == len(set(zone)), "a song is in phoenix2_zone.txt twice"
    return zone


# ---- Where is it? ----

def main():
    db = read_database()
    nav = read_json("nav_index.json")

    def by_current_name(table):
        return {nav["alias"].get(name, name): value for name, value in table.items()}

    in_series = by_current_name(nav["series"])      # its place in SERIES ZONE
    in_channel = by_current_name(nav["channel"])    # its place in SHORT CUT, REMIX or FULL SONG
    levels = by_current_name(nav["chartsOf"])
    names = sorted({*in_series, *in_channel, *levels})
    ids = match_names(names, db, in_channel, levels)

    songs = []   # what goes into songs.json
    by_id = {}   # song id -> the same entries

    def add_song(song_id, korean):
        song = {"title": db.title.get(song_id, korean).strip(), "korean": korean, "where": [],
                "artist": db.artist.get(song_id, ""), "bpm": db.bpm.get(song_id, "")}
        songs.append(song)
        if song_id is not None:
            by_id[song_id] = song

    def add_place(song, channel, position, total, source):
        song["where"].append({"channel": channel, "position": position, "of": total, "source": source})

    # SERIES ZONE, SHORT CUT, REMIX and FULL SONG: from upstream, except the zone we have read ourselves
    no_id = []
    for name in names:
        if name not in in_series and name not in in_channel:
            continue   # not on a Phoenix 2 cabinet
        add_song(ids.get(name), name)
        if name not in ids:
            no_id.append(name)
        if name in in_series:
            zone = in_series[name]["zone"]
            channel = f"SERIES ZONE > {zone}"
            if channel != OUR_ZONE:
                add_place(songs[-1], channel, in_series[name]["pos"]["all"], nav["seriesTotals"][zone]["all"],
                          "observed")
        if name in in_channel:
            place = in_channel[name]
            add_place(songs[-1], UPSTREAM_CHANNELS[place["kind"]], place["pos"], place["total"], "observed")

    our_zone = read_our_zone(db)
    for position, song_id in enumerate(our_zone, 1):
        if song_id not in by_id:
            add_song(song_id, None)
        add_place(by_id[song_id], OUR_ZONE, position, len(our_zone), "observed on our cabinet")

    # K-POP, ORIGINAL, WORLD MUSIC and XROSS: the songs of that category in the order of SERIES ZONE,
    # newest zone first. All we have seen agrees with this, except ORIGINAL (see docs/data.md).
    in_zone_order = sorted(
        (SERIES_ZONES.index(place["channel"].removeprefix("SERIES ZONE > ")), place["position"], song_id)
        for song_id, song in by_id.items() for place in song["where"]
        if place["channel"].startswith("SERIES ZONE > "))
    for channel in sorted(set(CATEGORY_CHANNELS.values())):
        listed = [song_id for _, _, song_id in in_zone_order
                  if db.cut[song_id] == ARCADE and CATEGORY_CHANNELS.get(db.category.get(song_id)) == channel]
        source = "computed, may be off by 1" if channel == "ORIGINAL" else "computed"
        for position, song_id in enumerate(listed, 1):
            add_place(by_id[song_id], channel, position, len(listed), source)

    # NEW TUNES: upstream it had the same songs in the same order as the PHOENIX 2 zone
    for position, song_id in enumerate(our_zone, 1):
        add_place(by_id[song_id], "NEW TUNES", position, len(our_zone), "assumed same as PHOENIX 2 zone")

    songs = sorted((song for song in songs if song["where"]), key=lambda song: song["title"].lower())
    write_json("songs.json", songs)
    print(f"{len(songs)} songs written, {len(no_id)} without English title: {no_id}")

    # RISE VOL.1 belongs to the player's account and we have not seen it, so these songs are not in
    # songs.json, which describes an account without RISE. The order by song id is a guess.
    rise = sorted(song for song in db.existing if db.category.get(song) == "RISE")
    assert all(db.cut[song] == ARCADE for song in rise)
    write_json("rise.json", [{"title": db.title[song].strip(), "artist": db.artist.get(song, ""),
                              "bpm": db.bpm.get(song, "")} for song in rise])
    print(f"{len(rise)} RISE songs written to data/rise.json")


if __name__ == "__main__":
    main()
