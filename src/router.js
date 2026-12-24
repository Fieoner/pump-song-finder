// The game rules and the way from one song to another: pure functions, no page. The rules are
// explained in docs/controls.md, the tests are in test/router_test.js.

const MAX_HEARTS = 6;
// What a song costs in hearts. The refund is only paid if hearts are not 0 after the cost. A song is
// of the type whose channel lists it, else normal.
const SONG_TYPES = {
  normal: { cost: 2, refund: 1 },
  short:  { cost: 1, refund: 0, channel: "SHORT CUT" },
  remix:  { cost: 3, refund: 1, channel: "REMIX" },
  full:   { cost: 4, refund: 2, channel: "FULL SONG" },
};

// the channel tiles, left to right; the row wraps
const TILES = [
  "ONLINE MATCHING", "ARCADE MIX", "NEW TUNES", "K-POP", "ORIGINAL", "WORLD MUSIC", "XROSS", "SHORT CUT",
  "REMIX", "FULL SONG", "CO-OP", "SERIES ZONE", "RISE VOL.1", "DIFFICULTY ZONE SINGLE", "DIFFICULTY ZONE DOUBLE",
];
// Tiles that stay when we list no songs in them (RISE VOL.1 is locked for a player without RISE).
// The page never goes into them then, but passing them costs a press.
const TILES_THAT_STAY = [
  "ONLINE MATCHING", "ARCADE MIX", "CO-OP", "RISE VOL.1", "DIFFICULTY ZONE SINGLE", "DIFFICULTY ZONE DOUBLE",
];
// sub-zones of SERIES ZONE, in cabinet order. Opening the tile selects the first one listed.
const SERIES_ZONES = ["1st~ZERO", "NX~NXA", "FIESTA~FIESTA 2", "PRIME", "PRIME 2", "XX", "PHOENIX", "PHOENIX 2"];
// a new credit starts here
const START = { channel: "NEW TUNES", position: 1 };

// hearts left after playing a song of this type (the caller checks it was affordable)
function heartsAfter(hearts, type) {
  const { cost, refund } = SONG_TYPES[type];
  const left = Math.max(0, hearts - cost);
  return left > 0 ? left + refund : 0;
}

// "SERIES ZONE > XX" -> tile "SERIES ZONE", zone "XX"; the other channels have no zone
function splitChannel(channel) {
  const [tile, zone] = channel.split(" > ");
  return { tile, zone };
}

// Shortest way round a row of `size` items that wraps, from index `from` to index `to`; a tie goes right.
function shortestWay(from, to, size) {
  const right = (to - from + size) % size, left = size - right;
  return right <= left ? { key: "right", presses: right } : { key: "left", presses: left };
}

// Button presses from one song to another. `from` and `to` are { channel, position }, `listing` comes
// from cabinetListing(). -> { to, cost: number of presses, steps }
// There is one step per cabinet menu: press `key` (left, right or back) `presses` times to get to
//   back: a menu,
//   open: a tile or sub-zone, opened with one more press of the centre, or
//   song: a position in the song list.
function route(from, to, listing) {
  const steps = [];
  const goBack = (presses, menu) => steps.push({ key: "back", presses, back: menu });
  const openFrom = (row, selected, wanted) =>
    steps.push({ ...shortestWay(row.indexOf(selected), row.indexOf(wanted), row.length), open: wanted });
  const walkSongs = (selected, wanted) => {
    const way = shortestWay(selected - 1, wanted - 1, listing.channels[to.channel].length);
    if (way.presses) steps.push({ ...way, song: wanted });
  };

  const here = splitChannel(from.channel), there = splitChannel(to.channel);
  if (from.channel === to.channel) {
    walkSongs(from.position, to.position);
  } else {
    if (here.zone && there.zone) {
      goBack(1, here.tile);
      openFrom(listing.zones, here.zone, there.zone);
    } else {
      goBack(here.zone ? 2 : 1, "CHANNELS");
      openFrom(listing.tiles, here.tile, there.tile);
      if (there.zone) openFrom(listing.zones, listing.zones[0], there.zone);
    }
    walkSongs(1, to.position);
  }
  const cost = steps.reduce((sum, step) => sum + step.presses + (step.open ? 1 : 0), 0);
  return { to, cost, steps };
}

// Every route to a song, best first. `places` is where it is listed: [{ channel, position, doubt }].
// Doubt about the channel's order counts as that many presses more (see build_web.py).
function routes(from, places, listing) {
  const score = ({ to, cost }) => cost + to.doubt;
  return places
    .map(place => route(from, place, listing))
    .sort((a, b) => score(a) - score(b) || a.cost - b.cost);
}

// only lower case letters and digits, so "eon", "e o n" and "E.O.N" are the same
function normalize(text) {
  return text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// ids of the songs matching the query, titles starting with it first. `titles` are normalized.
function search(titles, query, limit) {
  query = normalize(query);
  if (!query) return [];
  const starts = [], contains = [];
  titles.forEach((title, id) => {
    const at = title.indexOf(query);
    if (at === 0) starts.push(id);
    else if (at > 0) contains.push(id);
  });
  return starts.concat(contains).slice(0, limit);
}

// the type of every song. `data` is data.json (format in build_web.py).
function songTypes(data) {
  const types = data.titles.map(() => "normal");
  for (const [type, { channel }] of Object.entries(SONG_TYPES)) {
    const listed = data.channels.find(({ name }) => name === channel);
    if (listed) listed.songs.forEach(id => types[id] = type);
  }
  return types;
}

// What the cabinet lists for some hearts, for a player with or without RISE.
// - A song that costs more than the hearts left is not listed, and a channel or tile with nothing
//   left disappears. With 1 heart only SHORT CUT is left.
// - Positions are counted over what remains.
function cabinetListing(data, hasRise, hearts, types) {
  const channels = {};                        // name -> song ids, in cabinet order
  const places = data.titles.map(() => []);   // song id -> [{ channel, position, doubt }]
  const onlyShortCut = hearts < 2;
  const isListed = id => (hasRise || id < data.firstRiseId) && SONG_TYPES[types[id]].cost <= hearts;
  for (const { name, doubt, songs } of data.channels) {
    if (onlyShortCut && name !== "SHORT CUT") continue;
    const listed = songs.filter(isListed);
    if (!listed.length) continue;
    channels[name] = listed;
    listed.forEach((id, index) => places[id].push({ channel: name, position: index + 1, doubt }));
  }
  const zones = SERIES_ZONES.filter(zone => channels[`SERIES ZONE > ${zone}`]);
  const tiles = TILES.filter(tile => channels[tile] || (tile === "SERIES ZONE" && zones.length)
    || (TILES_THAT_STAY.includes(tile) && !onlyShortCut));
  return { channels, zones, tiles, places };
}
