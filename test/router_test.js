// python3 build_web.py && node test/router_test.js
// Loads the router out of web/index.html (the text between the ROUTER markers).
const fs = require("fs"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const source = read("web/index.html").split("/*ROUTER*/")[1].split("/*END*/")[0];
const R = new Function(source + "; return { route, routes, search, fold, ring, heartsAfter, view, songTypes }")();

const data = JSON.parse(read("web/songs.json"));
const songs = JSON.parse(read("data/songs.json"));
const rise = JSON.parse(read("data/rise.json"));
const types = R.songTypes(data);
// what the cabinet lists for some hearts, without and with RISE
const without = (hearts = 6) => R.view(data, false, hearts, types);
const withRise = (hearts = 6) => R.view(data, true, hearts, types);
const full = without(), fullRise = withRise();

const at = (channel, position) => ({ channel, position });
const start = at("NEW TUNES", 1);
const cost = (from, to, listing = full) => R.route(from, to, listing).cost;
// steps as plain text, key icons as [label]
const text = steps => steps.map(s => s.replace(/<svg[^>]*aria-label="([^"]*)"[\s\S]*?<\/svg>/g, "[$1]").replace(/<[^>]+>/g, "")).join("|");

// ring: shortest way round, a tie goes right
assert.deepStrictEqual(R.ring(0, 3, 10), { presses: 3, direction: "right" });
assert.deepStrictEqual(R.ring(0, 8, 10), { presses: 2, direction: "left" });
assert.strictEqual(R.ring(0, 5, 10).direction, "right");
assert.strictEqual(R.ring(4, 4, 10).presses, 0);
// a heavy item in the way makes the other direction win
assert.strictEqual(R.ring(0, 2, 6, i => i === 1 ? 2 : 1).presses, 3);   // right 2+1, left 4
assert.strictEqual(R.ring(0, 3, 6, i => i === 1 ? 5 : 1).direction, "left");

// same channel: min(d, N - d)
assert.strictEqual(cost(start, start), 0);
assert.strictEqual(cost(start, at("NEW TUNES", 38)), 1);
assert.strictEqual(cost(start, at("NEW TUNES", 20)), 19);
assert.strictEqual(cost(at("WORLD MUSIC", 104), at("WORLD MUSIC", 3)), 32);

// other tile: back (1) + tiles + open (1) + songs
assert.strictEqual(cost(start, at("K-POP", 1)), 1 + 1 + 1);
assert.strictEqual(cost(start, at("K-POP", 22)), 1 + 1 + 1 + 1);
assert.strictEqual(cost(start, at("SHORT CUT", 1)), 1 + 5 + 1);
// SERIES ZONE is 9 tiles right, 8 left (ARCADE MIX and RISE VOL.1 are locked, +1 each)
let found = R.route(start, at("SERIES ZONE > 1st~ZERO", 1), full);
assert.strictEqual(found.cost, 1 + 8 + 1 + 1);   // back, left, open tile, open default zone
assert.strictEqual(text(found.steps), "[top-left or top-right, back] back to channels|[bottom-left] ×8 [centre] SERIES ZONE|[centre] 1st~ZERO");
// zones: 1st~ZERO -> XX is 3 left (wraps), -> PHOENIX 2 is 1 left
found = R.route(start, at("SERIES ZONE > XX", 3), full);
assert.strictEqual(found.cost, 1 + 8 + 1 + 3 + 1 + 2);
assert.match(text(found.steps), /\[bottom-left\] ×3 \[centre\] XX\|.* ×2 song 3$/);
assert.match(text(R.route(start, at("SERIES ZONE > PHOENIX 2", 1), full).steps), /\[bottom-left\] ×1 \[centre\] PHOENIX 2/);
// leaving a zone channel takes two backs, changing zone inside a tile takes one
assert.match(text(R.route(at("SERIES ZONE > XX", 5), start, full).steps), /back\] ×2/);
assert.strictEqual(cost(at("SERIES ZONE > XX", 5), at("SERIES ZONE > PRIME", 1)), 1 + 2 + 1);
assert.strictEqual(cost(at("SERIES ZONE > XX", 5), at("SERIES ZONE > XX", 9)), 4);
console.log("router ok");

// ranking: presses plus a penalty for less trusted channels
const places = [{ ...at("NEW TUNES", 3), trust: 1 }, { ...at("SERIES ZONE > PHOENIX 2", 1), trust: 0 }];
assert.strictEqual(R.routes(start, places, full)[0].to.channel, "NEW TUNES");   // 2 presses vs about 8
const close = [{ ...at("ORIGINAL", 1), trust: 2 }, { ...at("K-POP", 1), trust: 1 }];
assert.strictEqual(R.routes(start, close, full)[0].to.channel, "K-POP");
// an unconfirmed one never beats a trusted one, however cheap
const unsure = [{ ...at("RISE VOL.1", 2), trust: 3 }, { ...at("SERIES ZONE > XX", 50), trust: 0 }];
assert.strictEqual(R.routes(start, unsure, fullRise)[0].to.channel, "SERIES ZONE > XX");
console.log("ranking ok");

// search: titles starting with the query first, case and punctuation ignored, limited
const folded = data.t.map(R.fold);
assert.ok(data.t[R.search(folded, "BAD apple", 12)[0]].startsWith("Bad Apple"));
assert.ok(R.search(folded, "ru", 5).length <= 5);
assert.deepStrictEqual(R.search(folded, "", 5), []);
assert.ok(R.search(folded, "†doof", 3).includes(folded.indexOf("doof senc")));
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
assert.strictEqual(data.r, songs.length);
assert.strictEqual(data.t.length, songs.length + rise.length);
const every = songs.concat(rise);
assert.deepStrictEqual(data.t, every.map(s => s.title));
assert.deepStrictEqual(data.a, every.map(s => s.artist));
assert.deepStrictEqual(data.b, every.map(s => s.bpm));
const key = p => `${p.channel}|${p.position}`;
songs.forEach((song, id) => {
  const want = song.where.map(key).sort();
  assert.deepStrictEqual(full.places[id].map(key).sort(), want, song.title);
  assert.deepStrictEqual(fullRise.places[id].map(key).sort(), want, song.title + " (RISE shown)");
  song.where.forEach(w => assert.strictEqual(full.rows[w.channel].length, w.of, w.channel));
});
// RISE songs: hidden without RISE, else in three channels, unconfirmed
assert.ok(!full.rows["RISE VOL.1"] && fullRise.rows["RISE VOL.1"].length === rise.length);
assert.strictEqual(fullRise.rows["NEW TUNES"].length, 38 + rise.length);
for (let id = data.r; id < data.t.length; id++) {
  assert.deepStrictEqual(full.places[id], []);
  assert.deepStrictEqual(fullRise.places[id].map(p => p.channel).sort(), ["NEW TUNES", "RISE VOL.1", "SERIES ZONE > PHOENIX 2"]);
  assert.ok(fullRise.places[id].every(p => p.trust === 3));
}
// the RISE tile is locked without RISE: one press more to pass it
assert.ok(full.locked("RISE VOL.1") && !fullRise.locked("RISE VOL.1") && fullRise.locked("ARCADE MIX"));
const zoneSong = at("SERIES ZONE > XX", 1);
assert.strictEqual(cost(zoneSong, start, full) - cost(zoneSong, start, fullRise), 1);
console.log("RISE ok");

// every song can be routed to
data.t.forEach((title, id) => {
  const listing = id < data.r ? full : fullRise;
  assert.ok(listing.places[id].length, title);
  R.routes(start, listing.places[id], listing).forEach(r => assert.ok(Number.isFinite(r.cost), title));
});
console.log("reachability ok");

// hearts decide what is listed; positions are recounted
const need = { normal: 2, short: 1, remix: 3, full: 4 };
const channels = listing => Object.keys(listing.rows);
assert.ok(channels(full).includes("REMIX") && channels(full).includes("FULL SONG"));
assert.ok(channels(without(3)).includes("REMIX") && !channels(without(3)).includes("FULL SONG"));
assert.ok(!channels(without(2)).includes("REMIX") && !channels(without(2)).includes("FULL SONG"));
assert.deepStrictEqual(channels(without(1)), ["SHORT CUT"]);
assert.deepStrictEqual(without(1).tiles, ["SHORT CUT"]);
assert.deepStrictEqual(channels(without(0)), []);
for (const hearts of [3, 2, 1]) {
  const listing = without(hearts);
  for (const [channel, , ids] of data.c) {
    if (!listing.rows[channel]) continue;
    assert.deepStrictEqual(listing.rows[channel], ids.filter(id => id < data.r && need[types[id]] <= hearts), `${channel} at ${hearts} hearts`);
  }
  for (let id = 0; id < data.r; id++)
    if (need[types[id]] > hearts) assert.deepStrictEqual(listing.places[id], [], `${data.t[id]} at ${hearts} hearts`);
}
// tiles without songs stay from 2 hearts up, emptied tiles go
const two = without(2);
assert.ok(["ARCADE MIX", "CO-OP", "SHORT CUT", "DIFFICULTY ZONE SINGLE", "DIFFICULTY ZONE DOUBLE"].every(t => two.tiles.includes(t)));
assert.ok(!two.tiles.includes("REMIX") && !two.tiles.includes("FULL SONG") && without(3).tiles.includes("REMIX"));
// so the walk along the tiles gets shorter
assert.strictEqual(cost(start, at("SERIES ZONE > 1st~ZERO", 1), full), 1 + 8 + 1 + 1);
assert.strictEqual(cost(start, at("SERIES ZONE > 1st~ZERO", 1), two), 1 + 7 + 1 + 1);
// if the default zone is gone the first one left is selected
const noDefault = without();
noDefault.zones["SERIES ZONE"].shift();
assert.strictEqual(noDefault.entry("SERIES ZONE"), "NX~NXA");
console.log("hearts visibility ok");
