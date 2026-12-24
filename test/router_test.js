// python3 build_web.py && node test/router_test.js
const fs = require("fs"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
// src/router.js is a plain script for the page, so it exports nothing: run it and return its functions
const R = new Function(read("src/router.js") + "; return { route, routes, search, normalize, shortestWay, heartsAfter, cabinetListing, songTypes }")();

const data = JSON.parse(read("web/data.json"));
const songs = JSON.parse(read("data/songs.json"));
const rise = JSON.parse(read("data/rise.json"));
const types = R.songTypes(data);
// what the cabinet lists for some hearts, without and with RISE
const without = (hearts = 6) => R.cabinetListing(data, false, hearts, types);
const withRise = (hearts = 6) => R.cabinetListing(data, true, hearts, types);
const full = without(), fullRise = withRise();

const at = (channel, position) => ({ channel, position });
const start = at("NEW TUNES", 1);
const last = channel => full.channels[channel].length;
const cost = (from, to, listing = full) => R.route(from, to, listing).cost;
// steps as plain text, keys as [label]
const LABEL = { left: "[bottom-left]", right: "[bottom-right]", back: "[back]" };
const text = steps => steps.map(({ key, presses, open, back, song }) =>
  (presses ? `${LABEL[key]} ×${presses} ` : "") + (open ? `[centre] ${open}` : back ? `back to ${back}` : `song ${song}`)).join("|");

// shortest way round, a tie goes right
assert.deepStrictEqual(R.shortestWay(0, 3, 10), { key: "right", presses: 3 });
assert.deepStrictEqual(R.shortestWay(0, 8, 10), { key: "left", presses: 2 });
assert.strictEqual(R.shortestWay(0, 5, 10).key, "right");
assert.strictEqual(R.shortestWay(4, 4, 10).presses, 0);

// same channel: min(d, N - d)
assert.strictEqual(cost(start, start), 0);
assert.strictEqual(cost(start, at("NEW TUNES", last("NEW TUNES"))), 1);
assert.strictEqual(cost(start, at("NEW TUNES", 20)), 19);
assert.strictEqual(cost(at("WORLD MUSIC", last("WORLD MUSIC") - 30), at("WORLD MUSIC", 3)), 33);

// other tile: back (1) + tiles + open (1) + songs
assert.strictEqual(cost(start, at("K-POP", 1)), 1 + 1 + 1);
assert.strictEqual(cost(start, at("K-POP", last("K-POP"))), 1 + 1 + 1 + 1);
assert.strictEqual(cost(start, at("SHORT CUT", 1)), 1 + 5 + 1);
// SERIES ZONE is 9 tiles right, 6 left
let found = R.route(start, at("SERIES ZONE > 1st~ZERO", 1), full);
assert.strictEqual(found.cost, 1 + 6 + 1 + 1);   // back, left, open tile, open default zone
assert.strictEqual(text(found.steps), "[back] ×1 back to CHANNELS|[bottom-left] ×6 [centre] SERIES ZONE|[centre] 1st~ZERO");
// zones: 1st~ZERO -> XX is 3 left (wraps), -> PHOENIX 2 is 1 left
found = R.route(start, at("SERIES ZONE > XX", 3), full);
assert.strictEqual(found.cost, 1 + 6 + 1 + 3 + 1 + 2);
assert.match(text(found.steps), /\[bottom-left\] ×3 \[centre\] XX\|.* ×2 song 3$/);
assert.match(text(R.route(start, at("SERIES ZONE > PHOENIX 2", 1), full).steps), /\[bottom-left\] ×1 \[centre\] PHOENIX 2/);
// leaving a zone channel takes two backs, changing zone inside a tile takes one
assert.match(text(R.route(at("SERIES ZONE > XX", 5), start, full).steps), /\[back\] ×2/);
assert.strictEqual(cost(at("SERIES ZONE > XX", 5), at("SERIES ZONE > PRIME", 1)), 1 + 2 + 1);
assert.strictEqual(cost(at("SERIES ZONE > XX", 5), at("SERIES ZONE > XX", 9)), 4);
console.log("router ok");

// ranking: presses plus the doubt about the channel's order
const places = [{ ...at("NEW TUNES", 3), doubt: 1 }, { ...at("SERIES ZONE > PHOENIX 2", 1), doubt: 0 }];
assert.strictEqual(R.routes(start, places, full)[0].to.channel, "NEW TUNES");   // 2 presses vs about 8
const close = [{ ...at("ORIGINAL", 1), doubt: 2 }, { ...at("K-POP", 1), doubt: 1 }];
assert.strictEqual(R.routes(start, close, full)[0].to.channel, "K-POP");
console.log("ranking ok");

// search: titles starting with the query first, case, punctuation and spaces ignored, limited
const titles = data.titles.map(R.normalize);
assert.ok(data.titles[R.search(titles, "BAD apple", 12)[0]].startsWith("Bad Apple"));
assert.ok(R.search(titles, "ru", 5).length <= 5);
assert.deepStrictEqual(R.search(titles, "", 5), []);
for (const [query, title] of [["friend", "F(R)IEND"], ["f(r)iend", "F(R)IEND"], ["eon", "E.O.N"], ["e.o.n", "E.O.N"], ["x rave", "X-Rave"], ["xrave", "X-Rave"], ["†doof", "†DOOF†SENC†"]])
  assert.strictEqual(data.titles[R.search(titles, query, 12)[0]], title, query);
console.log("search ok");

// hearts: the refund is only paid if not at 0
assert.strictEqual(R.heartsAfter(6, "normal"), 5);
assert.strictEqual(R.heartsAfter(2, "normal"), 0);
assert.strictEqual(R.heartsAfter(3, "normal"), 2);
assert.strictEqual(R.heartsAfter(4, "full"), 0);
assert.strictEqual(R.heartsAfter(6, "full"), 4);
assert.strictEqual(R.heartsAfter(3, "remix"), 0);
assert.strictEqual(R.heartsAfter(5, "short"), 4);
console.log("hearts ok");

// without RISE every song is listed exactly where data/songs.json says, RISE shown or not
assert.strictEqual(data.firstRiseId, songs.length);
assert.strictEqual(data.titles.length, songs.length + rise.length);
const every = songs.concat(rise);
assert.deepStrictEqual(data.titles, every.map(s => s.title));
assert.deepStrictEqual(data.artists, every.map(s => s.artist));
assert.deepStrictEqual(data.bpms, every.map(s => s.bpm));
const key = p => `${p.channel}|${p.position}`;
songs.forEach((song, id) => {
  const want = song.where.map(key).sort();
  assert.deepStrictEqual(full.places[id].map(key).sort(), want, song.title);
  assert.deepStrictEqual(fullRise.places[id].map(key).sort(), want, song.title + " (RISE shown)");
  song.where.forEach(w => assert.strictEqual(full.channels[w.channel].length, w.of, w.channel));
});
// RISE songs: hidden without RISE, else only in RISE VOL.1
assert.ok(!full.channels["RISE VOL.1"] && fullRise.channels["RISE VOL.1"].length === rise.length);
for (let id = data.firstRiseId; id < data.titles.length; id++) {
  assert.deepStrictEqual(full.places[id], []);
  assert.deepStrictEqual(fullRise.places[id].map(p => p.channel), ["RISE VOL.1"]);
}
console.log("RISE ok");

// every song can be routed to
data.titles.forEach((title, id) => {
  const listing = id < data.firstRiseId ? full : fullRise;
  assert.ok(listing.places[id].length, title);
  R.routes(start, listing.places[id], listing).forEach(r => assert.ok(Number.isFinite(r.cost), title));
});
console.log("reachability ok");

// hearts decide what is listed; positions are recounted
const need = { normal: 2, short: 1, remix: 3, full: 4 };
const channels = listing => Object.keys(listing.channels);
assert.ok(channels(full).includes("REMIX") && channels(full).includes("FULL SONG"));
assert.ok(channels(without(3)).includes("REMIX") && !channels(without(3)).includes("FULL SONG"));
assert.ok(!channels(without(2)).includes("REMIX") && !channels(without(2)).includes("FULL SONG"));
assert.deepStrictEqual(channels(without(1)), ["SHORT CUT"]);
assert.deepStrictEqual(without(1).tiles, ["SHORT CUT"]);
assert.deepStrictEqual(channels(without(0)), []);
for (const hearts of [3, 2, 1]) {
  const listing = without(hearts);
  for (const { name: channel, songs: ids } of data.channels) {
    if (!listing.channels[channel]) continue;
    assert.deepStrictEqual(listing.channels[channel], ids.filter(id => id < data.firstRiseId && need[types[id]] <= hearts), `${channel} at ${hearts} hearts`);
  }
  for (let id = 0; id < data.firstRiseId; id++)
    if (need[types[id]] > hearts) assert.deepStrictEqual(listing.places[id], [], `${data.titles[id]} at ${hearts} hearts`);
}
// tiles without songs stay from 2 hearts up, emptied tiles go
const two = without(2);
assert.ok(["ARCADE MIX", "CO-OP", "SHORT CUT", "DIFFICULTY ZONE SINGLE", "DIFFICULTY ZONE DOUBLE"].every(t => two.tiles.includes(t)));
assert.ok(!two.tiles.includes("REMIX") && !two.tiles.includes("FULL SONG") && without(3).tiles.includes("REMIX"));
// so the walk along the tiles gets shorter
assert.strictEqual(cost(at("XROSS", 1), at("SERIES ZONE > 1st~ZERO", 1), full), 1 + 5 + 1 + 1);
assert.strictEqual(cost(at("XROSS", 1), at("SERIES ZONE > 1st~ZERO", 1), two), 1 + 3 + 1 + 1);
// if 1st~ZERO is gone, opening SERIES ZONE selects the first zone left
const noFirst = without();
noFirst.zones.shift();
assert.match(text(R.route(start, at("SERIES ZONE > NX~NXA", 1), noFirst).steps), /SERIES ZONE\|\[centre\] NX~NXA$/);
console.log("hearts visibility ok");
