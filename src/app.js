// The page: reads the search box, keeps track of where the player is, draws the results and the route.
(async () => {
  const $ = id => document.getElementById(id);
  const searchBox = $("search"), results = $("results");

  const RESULT_LIMIT = 12;
  const IDLE_LIMIT = 30 * 60000;   // after this long without use a new credit starts
  const TYPE_LABEL = { normal: "", short: " (short cut)", remix: " (remix)", full: " (full song)" };
  const HEART = '<path d="M12 21 3 12C0 9 1 3 6.5 3c2.5 0 4.5 1.5 5.5 3.5C13 4.5 15 3 17.5 3 23 3 24 9 21 12z"/>';

  const newCredit = () => ({ ...START, hearts: MAX_HEARTS });

  let data, types, normalizedTitles;
  let listing;                                  // cabinetListing() for the current hearts and RISE switch
  let hasRise = load("psf-rise", false);
  // where the player is: { channel, position, song (id), hearts, time (when saved) }
  let cursor = load("psf", newCredit());
  // The song on screen: { song (id), from }. `from` is the cursor before playing it, and is only
  // there once the song counts as played.
  let trip = load("psf-trip", null);
  const isIdle = () => Date.now() - (cursor.time || 0) > IDLE_LIMIT;
  if (isIdle()) {
    cursor = newCredit();
    trip = null;
  }

  const playable = id => SONG_TYPES[types[id]].cost <= cursor.hearts;
  const songName = id => data.titles[id] + TYPE_LABEL[types[id]];
  const escapeHtml = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const songInfo = id => [data.artists[id], data.bpms[id] && data.bpms[id] + " BPM"].filter(Boolean).map(text => `<div>${escapeHtml(text)}</div>`).join("");

  // Keep a cursor on the same song when what is listed changes. If the song is gone the cabinet
  // starts over: NEW TUNES, else the first tile left.
  function follow(at, listing) {
    const row = listing.channels[at.channel];
    let index = -1;
    if (row) {
      if (at.song !== undefined) index = row.indexOf(at.song);
      else if (at.position <= row.length) index = at.position - 1;
    }
    if (index >= 0) return { ...at, position: index + 1 };
    const order = channel => listing.tiles.indexOf(splitChannel(channel).tile);
    const channel = listing.channels[START.channel] ? START.channel : Object.keys(listing.channels).sort((a, b) => order(a) - order(b))[0];
    return channel ? { channel, position: 1, hearts: at.hearts } : at;
  }

  // call after hearts or the RISE switch change
  function refresh() {
    listing = cabinetListing(data, hasRise, cursor.hearts, types);
    cursor = follow(cursor, listing);
    if (trip && trip.from) trip.from = follow(trip.from, cabinetListing(data, hasRise, trip.from.hearts, types));
  }

  // call after any change to cursor, trip or hasRise
  function update() {
    refresh();
    cursor.time = Date.now();
    cursor.song = (listing.channels[cursor.channel] || [])[cursor.position - 1];
    store("psf", cursor);
    store("psf-trip", trip);
    renderResults();
    renderRoute();
    renderStatus();
  }

  let heartsShown;   // to animate only the ones that change
  function renderStatus() {
    $("hearts").innerHTML = Array.from({ length: MAX_HEARTS }, (_, i) => {
      const used = i < MAX_HEARTS - cursor.hearts;
      const changed = heartsShown !== undefined && used !== (i < MAX_HEARTS - heartsShown);
      return `<svg class="heart${used ? " used" : ""}${changed ? " changed" : ""}" viewBox="0 0 24 24">${HEART}${used && changed ? HEART : ""}</svg>`;
    }).join(" ");
    $("hearts").setAttribute("aria-label", `${cursor.hearts} of ${MAX_HEARTS} hearts left`);
    heartsShown = cursor.hearts;
    $("status").hidden = $("drawer").hidden = false;
  }

  function renderResults() {
    const query = searchBox.value;
    document.body.className = query ? "searching" : "";
    if (!data) {
      results.innerHTML = query && '<li class="muted">Loading…</li>';
      return;
    }
    if (!cursor.hearts) {
      results.innerHTML = '<li class="warning">No hearts left. The next song starts a new credit.</li>';
      return;
    }
    const found = search(hasRise ? normalizedTitles : normalizedTitles.slice(0, data.firstRiseId), query, 60);
    // playable songs first
    const ids = found.filter(playable).concat(found.filter(id => !playable(id))).slice(0, RESULT_LIMIT);
    results.innerHTML = query && !ids.length ? '<li class="muted">No match</li>' : "";
    for (const id of ids) {
      const item = document.createElement("li"), button = document.createElement("button");
      button.type = "button";
      button.textContent = songName(id);
      if (playable(id)) {
        button.onclick = () => choose(id);
      } else {
        button.disabled = true;
        const note = document.createElement("span");
        note.className = "note";
        note.textContent = `can't play: needs ${SONG_TYPES[types[id]].cost} hearts, you have ${cursor.hearts}`;
        button.append(note);
      }
      item.append(button);
      results.append(item);
    }
  }

  // routes to the song on screen, best first, and what was listed when setting off
  function tripRoutes() {
    const from = trip.from || cursor;
    const listing = cabinetListing(data, hasRise, from.hearts, types);
    return { from, channels: listing.channels, options: routes(from, listing.places[trip.song], listing) };
  }

  const PANEL = '<polygon points="1.5,6 6,1.5 18,1.5 22.5,6 22.5,18 18,22.5 6,22.5 1.5,18"/><polygon points="5,7.5 7.5,5 16.5,5 19,7.5 19,16.5 16.5,19 7.5,19 5,16.5"/><circle cx="12" cy="12" r="3.5"/>';
  const arrow = points => `<polygon points="${points}"/>`;
  function keyIcon(color, shape, label) {
    return `<svg class="key ${color}" viewBox="0 0 24 24" role="img" aria-label="${label}">${shape}</svg>`;
  }
  const KEYS = {
    left: keyIcon("blue", arrow("2,22 16,22 11,17 22,6 18,2 7,13 2,8"), "bottom-left"),
    right: keyIcon("blue", arrow("22,22 8,22 13,17 2,6 6,2 17,13 22,8"), "bottom-right"),
    back: keyIcon("red", arrow("2,2 16,2 11,7 22,18 18,22 7,11 2,16"), "top-left or top-right, back"),
    open: keyIcon("yellow", PANEL, "centre"),
  };
  const TILES_ICON = '<svg class="tiles" viewBox="0 0 30 24" aria-hidden="true"><rect x="1" y="6" width="7" height="12" rx="1.5"/><rect x="10" y="2" width="10" height="20" rx="2"/><rect x="22" y="6" width="7" height="12" rx="1.5"/></svg>';
  const name = text => text.replace("~", "~<wbr>");
  const disc = position => `<span class="disc"></span><b><span class="sr">song </span>${position}</b>`;

  const songCard = () => `<div class="song"><h2>${escapeHtml(songName(trip.song))}</h2><div class="muted">${songInfo(trip.song)}</div></div>`;
  const HERE = '<svg class="done" viewBox="0 0 24 24" role="img" aria-label="You are here"><path d="M3 13l4-4 3.5 3.5L18 4l4 4-11.5 12z"/></svg>';
  // a step without a key is the end of a way that needs no walk in the list: song 1 is selected
  function drawStep({ key, presses, open, back, song }, i) {
    const press = presses ? `${KEYS[key]}<b>${presses}</b>` : open ? KEYS.open : i ? '<span class="dot"></span>' : HERE;
    const [icon, text] = open ? [KEYS.open, `<span>${name(open)}</span>`]
      : song ? ['<span class="disc"></span>', `<b><span class="sr">song </span>${song}</b>`]
      : [TILES_ICON, `<span><span class="sr">back to </span>${back}</span>`];
    const goal = `<span class="goal">${icon}${text}</span>`;
    if (!song) return `<li style="--i:${i}"><span class="press">${press}</span>${goal}</li>`;
    return `<li class="end" style="--i:${i}"><span class="press${presses ? "" : " mark"}">${press}</span>${presses ? goal : ""}${songCard()}</li>`;
  }

  function renderRoute() {
    $("route").hidden = $("another").hidden = !trip;
    $("route").className = "";
    searchBox.placeholder = trip ? "Next song" : "Song title";
    if (!trip) return;
    const { from, channels, options: [best, ...others] } = tripRoutes();
    const { channel, position } = best.to, steps = best.steps;
    if (!steps.length || !steps.at(-1).song) steps.push({ song: position });
    const { tile, zone } = splitChannel(channel);
    const spot = ({ channel, position }) => `<span class="spot">${splitChannel(channel).zone || channel} ${disc(position)}</span>`;
    $("route").innerHTML = `${songCard()}<div class="target bar"><span${zone ? "" : ' class="main"'}><span${zone ? ' class="split"' : ""}>${tile}</span></span>${zone ? `<span class="main"><span>${name(zone)}</span></span>` : ""}<span>${disc(position)}</span></div>
      <div class="seek" style="--at:${(position - 1) / Math.max(1, channels[channel].length - 1)}"></div>
      <ol>${best.cost ? `<li class="here"><span class="sr">From </span>${spot(from)}</li>` : ""}${steps.map(drawStep).join("")}</ol>
      <div class="also">${others.length ? "or " + others.map(({ to }) => spot(to)).join(" ") : ""}</div>`;
  }

  // Going back to the search box means the song on screen was played: move there and pay for it.
  function play() {
    if (!data || !trip || trip.from) return;
    const { channel, position } = tripRoutes().options[0].to;
    trip.from = cursor;
    cursor = { channel, position, song: trip.song, hearts: heartsAfter(cursor.hearts, types[trip.song]) };
    update();
  }

  // Searching with no hearts left can only be for a new credit. The trip stays, so it can be undone.
  function searchInput() {
    if (data && !cursor.hearts && searchBox.value) {
      cursor = newCredit();
      update();
    } else {
      renderResults();
    }
  }

  function choose(song) {
    trip = { song };
    searchBox.value = "";
    searchBox.blur();   // closes the phone keyboard, and the next focus counts as played
    update();
    $("route").className = "new";
    scrollTo(0, 0);
  }

  // hearts corrected by hand: what is listed changes, so positions and the route on screen do too
  function changeHearts(delta) {
    cursor.hearts = Math.max(0, Math.min(MAX_HEARTS, cursor.hearts + delta));
    if (trip && !trip.from && !playable(trip.song)) trip = null;
    update();
  }
  $("heart-less").onclick = () => changeHearts(-1);
  $("heart-more").onclick = () => changeHearts(1);

  // the song on screen was not played: undo it if it was counted
  $("another").onclick = () => {
    cursor = trip.from || cursor;
    trip = null;
    update();
    searchBox.focus();
  };

  function startNewCredit() {
    cursor = newCredit();
    trip = null;
    update();
  }
  $("new-credit").onclick = () => {
    startNewCredit();
    searchBox.focus();
  };

  // The page can stay open for hours: check when the player comes back to it, and while it is in view.
  const checkIdle = () => { if (data && !document.hidden && isIdle()) startNewCredit(); };
  document.onvisibilitychange = checkIdle;
  setInterval(checkIdle, 60000);

  function openDrawer(open) {
    $("drawer").className = open ? "open" : "";
    $("drawer-front").setAttribute("aria-expanded", open);
    if (open) $("drawer").scrollIntoView({ block: "nearest" });
  }
  $("drawer-front").onclick = () => openDrawer(!$("drawer").className);
  document.onpointerdown = event => { if (!$("drawer").contains(event.target)) openDrawer(false); };
  $("drawer").onkeydown = event => {
    if (event.key !== "Escape") return;
    openDrawer(false);
    $("drawer-front").focus();
  };

  $("rise").checked = hasRise;
  $("rise").onchange = event => {
    hasRise = event.target.checked;
    store("psf-rise", hasRise);
    if (trip && !hasRise && trip.song >= data.firstRiseId) trip = null;   // the song on screen is a RISE one
    update();
  };

  $("classic-look").checked = load("psf-look", "aero") === "classic";
  $("classic-look").onchange = event => {
    const look = event.target.checked ? "classic" : "aero";
    store("psf-look", look);
    setLook(look);
    openDrawer(true);   // the page got longer or shorter: keep the switch in view
  };

  searchBox.onfocus = play;
  searchBox.oninput = searchInput;

  // Keyboard: Enter picks the first result, Down goes into the results, Up from the first one
  // goes back to the box.
  const resultButtons = () => [...results.querySelectorAll("button:not(:disabled)")];
  results.onkeydown = event => {
    const all = resultButtons(), i = all.indexOf(document.activeElement);
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (event.key === "ArrowDown") all[Math.min(i + 1, all.length - 1)].focus();
    else (i ? all[i - 1] : searchBox).focus();
  };
  searchBox.onkeydown = event => {
    const first = resultButtons()[0];
    if (event.key === "Enter" && first) {
      event.preventDefault();
      first.click();
    } else if (event.key === "ArrowDown" && first) {
      event.preventDefault();
      first.focus();
    } else if (event.key === "Escape") {
      searchBox.value = "";
      renderResults();
    }
  };
  // typing anywhere else goes to the search box
  document.onkeydown = event => {
    if (event.key.length !== 1 || event.key === " " || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.tagName !== "INPUT") searchBox.focus();
  };

  if (!trip) searchBox.focus();
  try {
    data = await DATA;
    types = songTypes(data);
    normalizedTitles = data.titles.map(normalize);
    update();
    // tapped or typed while loading
    if (document.activeElement === searchBox) play();
    searchInput();
  } catch (error) {
    results.innerHTML = '<li class="warning">Could not load song data. Reload.</li>';
    console.error(error);
  }
  // Not on localhost: there it would show the page as it was before your last edit. To try it, open
  // http://127.0.0.1:8000 instead.
  if ("serviceWorker" in navigator && location.hostname !== "localhost") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
