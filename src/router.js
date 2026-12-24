// The game rules and the way from one song to another: pure functions, no page. The rules are
// explained in docs/controls.md, the tests are in test/router_test.js.

const HEARTS = 6;
// Hearts per song type. The refund is only paid if hearts are not 0 after the cost.
const COST = {
  normal: { cost: 2, refund: 1 },
  short:  { cost: 1, refund: 0 },
  remix:  { cost: 3, refund: 1 },
  full:   { cost: 4, refund: 2 },
};
// the channel tiles, left to right; the row wraps
const TILES = ["ONLINE MATCHING", "ARCADE MIX", "NEW TUNES", "K-POP", "ORIGINAL", "WORLD MUSIC", "XROSS", "SHORT CUT", "REMIX", "FULL SONG", "CO-OP", "SERIES ZONE", "RISE VOL.1", "DIFFICULTY ZONE SINGLE", "DIFFICULTY ZONE DOUBLE"];
// tiles we have no songs for. They are still on the cabinet, so passing them still costs a press.
const TILES_WITHOUT_SONGS = ["ONLINE MATCHING", "ARCADE MIX", "CO-OP", "RISE VOL.1", "DIFFICULTY ZONE SINGLE", "DIFFICULTY ZONE DOUBLE"];
// sub-zones of SERIES ZONE, in cabinet order. Opening the tile selects the first one listed.
const SERIES = ["1st~ZERO", "NX~NXA", "FIESTA~FIESTA 2", "PRIME", "PRIME 2", "XX", "PHOENIX", "PHOENIX 2"];
// a new credit starts here
const START = { channel: "NEW TUNES", position: 1 };

// hearts left after playing a song of this type (the caller checks it was affordable)
function heartsAfter(hearts, type) {
  const { cost, refund } = COST[type];
  const left = Math.max(0, hearts - cost);
  return left > 0 ? left + refund : left;
}

// "SERIES ZONE > XX" -> tile "SERIES ZONE", zone "XX"; other channels have no zone
function parse(channel) {
  const [tile, zone] = channel.split(" > ");
  return { tile, zone: zone || null };
}

// Shortest way round a ring of `size` items from index `from` to index `to`; a tie goes right.
function ring(from, to, size) {
  const distance = (to - from + size) % size;
  return distance <= size - distance
    ? { presses: distance, direction: "right" }
    : { presses: size - distance, direction: "left" };
}

// Button presses from one song to another. `from` and `to` are { channel, position };
// `listing` is what view() returns. -> { to, cost: number of presses, steps }, one step per cabinet
// menu: press `key` (left, right or back) `presses` times to get to `back` (a menu), `song` (a
// position) or `open` (a tile or sub-zone, opened with one more press of the centre)
function route(from, to, listing) {
  const steps = [];
  let cost = 0;
  const add = step => { steps.push(step); cost += step.presses + (step.open ? 1 : 0) };
  // walk the song list of the channel we are in
  const walkSongs = (start, end) => {
    const move = ring(start - 1, end - 1, listing.rows[to.channel].length);
    if (move.presses) add({ key: move.direction, presses: move.presses, song: end });
  };
  // walk a row of tiles or sub-zones and open the one we land on
  const open = (move, name) => add({ key: move.direction, presses: move.presses, open: name });
  const openZone = (start, end) => {
    const zones = listing.zones;
    open(ring(zones.indexOf(start), zones.indexOf(end), zones.length), end);
  };

  const source = parse(from.channel), target = parse(to.channel);
  if (from.channel === to.channel) {
    walkSongs(from.position, to.position);
    return { to, cost, steps };
  }
  if (source.tile === target.tile && source.zone) {
    add({ key: "back", presses: 1, back: source.tile });
    openZone(source.zone, target.zone);
  } else {
    // back out to the tiles (twice from inside a sub-zone), walk to the tile, open it
    add({ key: "back", presses: source.zone ? 2 : 1, back: "CHANNELS" });
    const tiles = listing.tiles;
    open(ring(tiles.indexOf(source.tile), tiles.indexOf(target.tile), tiles.length), target.tile);
    if (target.zone) openZone(listing.zones[0], target.zone);
  }
  walkSongs(1, to.position);
  return { to, cost, steps };
}

// Every route to a song, best first. `places` is where it is listed: [{ channel, position, doubt }].
// Doubt about the channel's order counts as that many presses more (see build_web.py).
function routes(from, places, listing) {
  return places
    .map(place => {
      const found = route(from, place, listing);
      return { ...found, score: found.cost + place.doubt };
    })
    .sort((a, b) => a.score - b.score || a.cost - b.cost);
}

// only lower case letters and digits, so "eon", "e o n" and "E.O.N" are the same
function fold(text) {
  return text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

// indexes of the folded titles matching the query: titles starting with it first
function search(folded, query, limit) {
  query = fold(query);
  if (!query) return [];
  const starts = [], contains = [];
  folded.forEach((title, id) => {
    const at = title.indexOf(query);
    if (at === 0) starts.push(id);
    else if (at > 0) contains.push(id);
  });
  return starts.concat(contains).slice(0, limit);
}

// song type of every song, from the channels it is listed in
function songTypes(data) {
  const types = data.titles.map(() => "normal");
  const channelType = { "SHORT CUT": "short", "REMIX": "remix", "FULL SONG": "full" };
  for (const { name, songs } of data.channels)
    if (channelType[name]) songs.forEach(id => types[id] = channelType[name]);
  return types;
}

// What the cabinet lists. `data` is songs.json (format in build_web.py).
// - RISE songs (ids from data.firstRiseId on) are only there with riseOn.
// - Songs costing more than the hearts left are not listed, and a channel or tile with nothing
//   left disappears. With 1 heart or less only SHORT CUT is left.
// - Positions are counted over what remains.
function view(data, riseOn, hearts, types) {
  const rows = {};                       // channel -> song ids, in cabinet order
  const places = data.titles.map(() => []);   // song id -> [{ channel, position, doubt }]
  const listed = id => (riseOn || id < data.firstRiseId) && COST[types[id]].cost <= hearts;
  for (const { name: channel, doubt, songs } of data.channels) {
    if (hearts <= 1 && channel !== "SHORT CUT") continue;
    const row = songs.filter(listed);
    if (!row.length) continue;
    rows[channel] = row;
    row.forEach((id, i) => places[id].push({ channel, position: i + 1, doubt }));
  }
  const zones = SERIES.filter(zone => rows[`SERIES ZONE > ${zone}`]);
  const tilesWithSongs = new Set(Object.keys(rows).map(channel => parse(channel).tile));
  const tiles = TILES.filter(tile => tilesWithSongs.has(tile) || (hearts >= 2 && TILES_WITHOUT_SONGS.includes(tile)));
  return { rows, zones, tiles, places };
}
