// node test/router_test.js  (not shipped). Loads the router block out of web/index.html.
const fs = require("fs"), assert = require("assert"), path = require("path");
const web = path.join(__dirname, "..", "web");
const html = fs.readFileSync(path.join(web, "index.html"), "utf8");
const src = html.split("/*ROUTER*/")[1].split("/*END*/")[0];
const R = new Function(src + ";return{route,routes,search,fold,ring,parse,SERIES,after,left,view,kinds}")();
const data = JSON.parse(fs.readFileSync(path.join(web, fs.readdirSync(web).find(f => /^songs\..*\.json$/.test(f)))));
const K = R.kinds(data);
const base = R.view(data, false, 6, K);   // a cabinet without RISE: the verified numbers
const S = { N: c => base.sz[c], opts: x => base.zo[x], lock: base.lock, tiles: base.tiles, entry: base.entry };
const at = (c, p) => ({ c, p });
const strip = s => s.replace(/<svg[^>]*aria-label="([^"]*)"[\s\S]*?<\/svg>/g, "[$1]").replace(/<[^>]+>/g, "");
const cost = (f, t) => R.route(f, t, S).cost;
const NT1 = at("NEW TUNES", 1);

// ring: shortest way round, tie goes right
assert.deepStrictEqual(R.ring(0, 3, 10), { n: 3, dir: "r", skip: 0 });
assert.deepStrictEqual(R.ring(0, 8, 10), { n: 2, dir: "l", skip: 0 });
assert.strictEqual(R.ring(0, 5, 10).dir, "r");
assert.strictEqual(R.ring(4, 4, 10).n, 0);
// weighted: a heavy tile in the way makes the other direction win
assert.strictEqual(R.ring(0, 2, 6, i => i === 1 ? 2 : 1).n, 3);   // right 2+1 = 3, left 4: right
assert.strictEqual(R.ring(0, 3, 6, i => i === 1 ? 5 : 1).dir, "l");

// same channel: min(d, N-d), wraps
assert.strictEqual(cost(NT1, NT1), 0);
assert.strictEqual(cost(NT1, at("NEW TUNES", 38)), 1);
assert.strictEqual(cost(NT1, at("NEW TUNES", 20)), 19);
assert.strictEqual(cost(at("WORLD MUSIC", 104), at("WORLD MUSIC", 3)), 32);

// other tile: back(1) + tiles + open(1) + songs
assert.strictEqual(cost(NT1, at("K-POP", 1)), 1 + 1 + 1 + 0);
assert.strictEqual(cost(NT1, at("K-POP", 22)), 1 + 1 + 1 + 1);
// SHORT CUT is tile 7, five tiles right of NEW TUNES (tile 2)
assert.strictEqual(cost(NT1, at("SHORT CUT", 1)), 1 + 5 + 1);
// SERIES ZONE is tile 11: right 9 tiles, left 8 (ARCADE MIX and RISE VOL.1 are locked, +1 each)
let r = R.route(NT1, at("SERIES ZONE > 1st~ZERO", 1), S);
assert.strictEqual(r.cost, 1 + 8 + 1 + 1);       // back, left, open tile, open default zone
assert.match(strip(r.steps[1]), /\[bottom-left\] ×8.*2 locked/);
// zone list: 1st~ZERO -> XX is 3 left (wraps), -> PRIME 2 is 4 either way (right wins)
r = R.route(NT1, at("SERIES ZONE > XX", 3), S);
assert.strictEqual(r.cost, 1 + 8 + 1 + 3 + 1 + 2);
assert.match(r.steps.map(strip).join("|"), /\[bottom-left\] ×3 XX/);
// series: 1st~ZERO -> PHOENIX 2 wraps left in 1
r = R.route(NT1, at("SERIES ZONE > PHOENIX 2", 1), S);
assert.match(r.steps.map(strip).join("|"), /\[bottom-left\] ×1 PHOENIX 2/);
// leaving a zone channel costs two backs; same tile, other zone costs one
r = R.route(at("SERIES ZONE > XX", 5), at("NEW TUNES", 1), S);
assert.match(r.steps[0], /×2/);
r = R.route(at("SERIES ZONE > XX", 5), at("SERIES ZONE > PRIME", 1), S);
assert.strictEqual(r.cost, 1 + 2 + 1);
assert.strictEqual(R.route(at("SERIES ZONE > XX", 5), at("SERIES ZONE > XX", 9), S).cost, 4);

// routes(): sorted by presses + trust penalty; trusted channel beats a slightly cheaper unsure one
const w = [{ c: "NEW TUNES", p: 3, tr: 1 }, { c: "SERIES ZONE > PHOENIX 2", p: 1, tr: 0 }];
const rr = R.routes(NT1, w, S);
assert.strictEqual(rr[0].t.c, "NEW TUNES"); // 2 presses vs ~8
const w2 = [{ c: "ORIGINAL", p: 1, tr: 2 }, { c: "K-POP", p: 1, tr: 1 }];
assert.strictEqual(R.routes(NT1, w2, S)[0].t.c, "K-POP");

// search: prefix first, then substring, punctuation/case insensitive, capped
const L = data.t.map(R.fold);
const hits = R.search(L, "BAD apple", 12);
assert.ok(hits.length && data.t[hits[0]].startsWith("Bad Apple"));
const s2 = R.search(L, "ru", 5);
assert.ok(s2.length <= 5);
assert.deepStrictEqual(R.search(L, "", 5), []);
const tt = L.findIndex(x => x === "doof senc");
assert.ok(tt >= 0 && R.search(L, "†doof", 3).includes(tt));
// every song is reachable and every route has finite cost (RISE songs only with RISE shown)
let n = 0;
const onv = R.view(data, true, 6, K), SON = { N: c => onv.sz[c], opts: x => onv.zo[x], lock: onv.lock, tiles: onv.tiles, entry: onv.entry };
for (let i = 0; i < data.t.length; i++) {
  const where = (i < data.r ? base : onv).W[i];
  assert.ok(where.length, data.t[i]);
  R.routes(NT1, where, i < data.r ? S : SON).forEach(x => { assert.ok(Number.isFinite(x.cost)); n++; });
}
console.log("router ok,", n, "routes checked");
// fallback (tier 3) routes never outrank a trusted one, however cheap
const w3 = [{ c: "RISE VOL.1", p: 2, tr: 3 }, { c: "SERIES ZONE > XX", p: 50, tr: 0 }];
assert.strictEqual(R.routes(NT1, w3, S)[0].t.c, "SERIES ZONE > XX");
console.log("fallback ranking ok");
// hearts: refund only if not 0 after paying
assert.strictEqual(R.after(6, "normal"), 5);
assert.strictEqual(R.after(2, "normal"), 0);   // hits 0, no refund
assert.strictEqual(R.after(3, "normal"), 2);
assert.strictEqual(R.after(4, "full"), 0);
assert.strictEqual(R.after(6, "full"), 4);
assert.strictEqual(R.after(3, "remix"), 0);
assert.strictEqual(R.after(5, "short"), 4);
// 6 -> 5 -> 4 -> 3 -> 2 -> 0: five normal songs, then 0 left
assert.strictEqual(R.left(6, "normal"), 5);
assert.strictEqual(R.left(6, "short"), 6);
assert.strictEqual(R.left(1, "normal"), 0);
console.log("hearts ok");

// RISE toggle: hidden = exactly the verified cabinet data, shown = the same plus appended songs
const truth = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "songs.json"), "utf8"));
const rise = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "rise.json"), "utf8"));
assert.strictEqual(data.t.length, truth.length + rise.songs.length);
// artist and BPM line up with the titles
const info = truth.concat(rise.info);
assert.deepStrictEqual(data.a, info.map(s => s.artist));
assert.deepStrictEqual(data.b, info.map(s => s.bpm));
assert.strictEqual(data.r, truth.length);
const off = R.view(data, false, 6, K), on = R.view(data, true, 6, K);
truth.forEach((s, i) => {
  assert.strictEqual(data.t[i], s.title);
  const shipped = s.where.filter(w => !w.channel.startsWith("DIFFICULTY"));   // difficulty channels are not shipped
  const key = w => `${w.c}|${w.p}`, want = shipped.map(w => `${w.channel}|${w.position}`).sort();
  assert.deepStrictEqual(off.W[i].map(key).sort(), want, s.title);
  shipped.forEach(w => assert.strictEqual(off.sz[w.channel], w.of, w.channel));
  // RISE songs only ever sit after the others, so no existing position moves
  assert.deepStrictEqual(on.W[i].map(key).sort(), want, s.title + " (RISE shown)");
});
assert.ok(!off.sz["RISE VOL.1"] && on.sz["RISE VOL.1"] === 29);
assert.strictEqual(on.sz["NEW TUNES"], 38 + 29);
assert.ok(!Object.keys(on.sz).some(n => n.startsWith("DIFFICULTY")));
for (let i = data.r; i < data.t.length; i++) {
  assert.deepStrictEqual(off.W[i], []);
  assert.deepStrictEqual(on.W[i].map(w => w.c).sort(), ["NEW TUNES", "RISE VOL.1", "SERIES ZONE > PHOENIX 2"], data.t[i]);
  assert.ok(on.W[i].every(w => w.tr === 3));
}
// the RISE tile is locked (one extra press to pass) only when RISE is off
assert.strictEqual(off.lock("RISE VOL.1"), true);
assert.strictEqual(on.lock("RISE VOL.1"), false);
assert.strictEqual(on.lock("ARCADE MIX"), true);
const S2 = { N: c => on.sz[c], opts: x => on.zo[x], lock: on.lock, tiles: on.tiles, entry: on.entry };
const S1 = { N: c => off.sz[c], opts: x => off.zo[x], lock: off.lock, tiles: off.tiles, entry: off.entry };
// SERIES ZONE -> NEW TUNES goes right through the RISE tile: one press more while it is locked
const fromSZ = { c: "SERIES ZONE > XX", p: 1 };
assert.strictEqual(R.route(fromSZ, NT1, S1).cost - R.route(fromSZ, NT1, S2).cost, 1);
console.log("rise toggle ok");

// hearts: songs that cost more than the hearts left are not listed, positions are recounted
const need = { normal: 2, short: 1, remix: 3, full: 4 };
const names = v => Object.keys(v.sz);
const h6 = base, h3 = R.view(data, false, 3, K), h2 = R.view(data, false, 2, K), h1 = R.view(data, false, 1, K), h0 = R.view(data, false, 0, K);
assert.ok(names(h6).includes("REMIX") && names(h6).includes("FULL SONG"));
assert.ok(names(h3).includes("REMIX") && !names(h3).includes("FULL SONG"));
assert.ok(!names(h2).includes("REMIX") && !names(h2).includes("FULL SONG"));
assert.deepStrictEqual(names(h1), ["SHORT CUT"]);
assert.deepStrictEqual(h1.tiles, ["SHORT CUT"]);
assert.deepStrictEqual(names(h0), []);
for (const [h, v] of [[3, h3], [2, h2], [1, h1]]) {
  data.c.forEach(([n, , row]) => {
    if (!v.rows[n]) return;
    const keep = row.filter(s => s < 0 || (s < data.r && need[K[s]] <= h));
    assert.deepStrictEqual(v.rows[n], keep, `${n} at ${h} hearts`);                // recounted, order kept
    assert.strictEqual(v.sz[n], keep.length);
  });
  data.t.forEach((_, i) => { if (i < data.r && need[K[i]] > h) assert.deepStrictEqual(v.W[i], [], `${data.t[i]} at ${h}`) });
}
// a song after a removed one moves up by the number removed before it
const nt6 = h6.rows["NEW TUNES"], nt2 = h2.rows["NEW TUNES"];
assert.ok(nt2.length <= nt6.length && nt2.every(s => need[K[s]] <= 2));
// non-song tiles (online matching, co-op, locked ones) stay from 2 hearts up, go at 1
assert.ok(h2.tiles.includes("ARCADE MIX") && h2.tiles.includes("CO-OP") && h2.tiles.includes("SHORT CUT"));
assert.ok(!h2.tiles.includes("REMIX") && !h2.tiles.includes("FULL SONG") && h3.tiles.includes("REMIX"));
// vanished tiles shorten the walk: SERIES ZONE from NEW TUNES is 8 tiles left with 6 hearts, 7 right with 2
const szTarget = { c: "SERIES ZONE > 1st~ZERO", p: 1 };
const mk = v => ({ N: c => v.sz[c], opts: x => v.zo[x], lock: v.lock, tiles: v.tiles, entry: v.entry });
assert.strictEqual(R.route(NT1, szTarget, mk(h6)).cost, 1 + 8 + 1 + 1);
assert.strictEqual(R.route(NT1, szTarget, mk(h2)).cost, 1 + 7 + 1 + 1);
// the default zone falls back to the first one left when 1st~ZERO is gone
const e = R.view(data, false, 6, K); e.zo["SERIES ZONE"].shift();
assert.strictEqual(e.entry("SERIES ZONE"), "NX~NXA");
// difficulty tiles are not shipped but still sit in the tile row (a press each)
assert.ok(h6.tiles.includes("DIFFICULTY ZONE SINGLE") && h6.tiles.includes("DIFFICULTY ZONE DOUBLE"));
assert.ok(!Object.keys(h6.sz).some(n => n.startsWith("DIFFICULTY")));
console.log("hearts visibility ok");
