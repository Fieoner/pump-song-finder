// The page: reads the search box, keeps track of where the player is, draws the results and the route.
(async () => {
  const $ = id => document.getElementById(id);
  const searchBox = $("search"), results = $("results");

  const RESULT_LIMIT = 12;
  const IDLE_LIMIT = 30 * 60000;   // after this long without use a new credit starts

  // ---- Where the player is ----

  const newCredit = () => ({ ...START, hearts: MAX_HEARTS });

  let data, types, normalizedTitles;   // set once data.json is there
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
  function songName(id) {
    const { channel } = SONG_TYPES[types[id]];
    return data.titles[id] + (channel ? ` (${channel.toLowerCase()})` : "");
  }
  const escapeHtml = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  const listingFor = hearts => cabinetListing(data, hasRise, hearts, types);

  // The hearts or the RISE switch may have changed what is listed: find the cursor's song again. If it
  // is gone the cabinet goes to NEW TUNES, or to SHORT CUT if that is all there is.
  function relocate(old) {
    const { channels } = listingFor(old.hearts);
    const songs = channels[old.channel] || [];
    // a new credit has no song yet, only a position
    const song = old.song === undefined ? songs[old.position - 1] : old.song;
    if (songs.includes(song)) return { ...old, song, position: songs.indexOf(song) + 1 };
    const channel = [START.channel, "SHORT CUT"].find(name => channels[name]);
    return channel ? { channel, position: 1, song: channels[channel][0], hearts: old.hearts } : old;
  }

  // call after any change to cursor, trip or hasRise
  function update() {
    cursor = relocate(cursor);
    cursor.time = Date.now();
    if (trip && trip.from) trip.from = relocate(trip.from);
    store("psf", cursor);
    store("psf-trip", trip);
    renderResults();
    renderRoute();
    renderHearts();
  }

  // ---- Drawing the hearts and the search results ----

  const HEART = '<path d="M12 21 3 12C0 9 1 3 6.5 3c2.5 0 4.5 1.5 5.5 3.5C13 4.5 15 3 17.5 3 23 3 24 9 21 12z"/>';
  let heartsShown;   // to animate only the ones that change
  function renderHearts() {
    $("hearts").innerHTML = Array.from({ length: MAX_HEARTS }, (_, i) => {
      const used = i < MAX_HEARTS - cursor.hearts;
      const changed = heartsShown !== undefined && used !== (i < MAX_HEARTS - heartsShown);
      return `<svg class="heart${used ? " used" : ""}${changed ? " changed" : ""}" viewBox="0 0 24 24">${HEART}${used && changed ? HEART : ""}</svg>`;
    }).join(" ");
    $("hearts").setAttribute("aria-label", `${cursor.hearts} of ${MAX_HEARTS} hearts left`);
    heartsShown = cursor.hearts;
    $("hearts-bar").hidden = $("options").hidden = false;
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
    // songs that cost too many hearts go last, so find more than are shown
    const found = search(hasRise ? normalizedTitles : normalizedTitles.slice(0, data.firstRiseId), query, 60);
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

  // ---- Drawing the route ----

  // routes to the song on screen, best first, and what was listed when setting off
  function tripRoutes() {
    const from = trip.from || cursor;
    const listing = listingFor(from.hearts);
    return { from, listing, options: routes(from, listing.places[trip.song], listing) };
  }

  function icon(className, label, shapes) {
    return `<svg class="${className}" viewBox="0 0 24 24" role="img" aria-label="${label}">${shapes}</svg>`;
  }
  const arrow = points => `<polygon points="${points}"/>`;
  const CENTRE_PANEL = '<polygon points="1.5,6 6,1.5 18,1.5 22.5,6 22.5,18 18,22.5 6,22.5 1.5,18"/><polygon points="5,7.5 7.5,5 16.5,5 19,7.5 19,16.5 16.5,19 7.5,19 5,16.5"/><circle cx="12" cy="12" r="3.5"/>';
  const KEYS = {
    left: icon("key blue", "bottom-left", arrow("2,22 16,22 11,17 22,6 18,2 7,13 2,8")),
    right: icon("key blue", "bottom-right", arrow("22,22 8,22 13,17 2,6 6,2 17,13 22,8")),
    back: icon("key red", "top-left or top-right, back", arrow("2,2 16,2 11,7 22,18 18,22 7,11 2,16")),
    centre: icon("key yellow", "centre", CENTRE_PANEL),
  };
  const MENU_ICON = '<svg class="menu-icon" viewBox="0 0 30 24" aria-hidden="true"><rect x="1" y="6" width="7" height="12" rx="1.5"/><rect x="10" y="2" width="10" height="20" rx="2"/><rect x="22" y="6" width="7" height="12" rx="1.5"/></svg>';
  const SONG_ICON = '<span class="song-icon"></span>';
  const CHECK_ICON = '<svg class="check-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13l4-4 3.5 3.5L18 4l4 4-11.5 12z"/></svg>';

  // Aero draws what these words say, so there only screen readers get them. See docs/looks.md.
  const classicText = words => `<span class="classic-text">${words} </span>`;
  const breakable = zone => zone.replace("~", "~<wbr>");
  const songTitle = id => `<h2>${escapeHtml(songName(id))}</h2>`;
  const songNumber = position => `<b>${classicText("song")}${position}</b>`;

  // the song at the top: title, artist and BPM (either can be missing)
  function drawSong(id) {
    const info = [data.artists[id], data.bpms[id] && `${data.bpms[id]} BPM`].filter(Boolean);
    return `<div class="song">${songTitle(id)}<div class="muted">${info.map(line => `<div>${escapeHtml(line)}</div>`).join("")}</div></div>`;
  }

  // where the song is: SERIES ZONE > XX > 15. The part `main` gets the room that is left.
  function drawTarget({ channel, position }) {
    const { tile, zone } = splitChannel(channel);
    const parts = zone
      ? `<span class="two-lines"><span>${tile}</span></span><span class="main"><span>${breakable(zone)}</span></span>`
      : `<span class="main"><span>${tile}</span></span>`;
    return `<div class="target">${parts}<span>${SONG_ICON}${songNumber(position)}</span></div>`;
  }

  // a place in small: the start, or another channel that has the song
  function drawPlace({ channel, position }) {
    return `<span class="place">${splitChannel(channel).zone || channel} ${SONG_ICON}${songNumber(position)}</span>`;
  }

  // one step of route() in router.js: what to press, and where that gets you
  function drawStep({ key, presses, back, open, song }) {
    const press = `<span class="press">${presses ? `${KEYS[key]}<b>${presses}</b>` : KEYS.centre}</span>`;
    const goal = back ? `${MENU_ICON}<span>${classicText("back to")}${back}</span>`
      : open ? `${KEYS.centre}<span>${breakable(open)}</span>`
      : SONG_ICON + songNumber(song);
    return `${press}<span class="goal">${goal}</span>`;
  }

  function drawSteps(from, steps) {
    if (!steps.length) return `<li><span class="press arrived">${CHECK_ICON} You are here</span></li>`;
    const lines = steps.map(drawStep);
    // opening a channel selects song 1, so there may be no walk to the song
    if (!steps.at(-1).song) lines.push('<span class="press arrived"><span class="dot"></span></span>');
    lines[lines.length - 1] += songTitle(trip.song);
    // --line: Aero brings the lines in one after the other
    return `<li class="start">${classicText("From")}${drawPlace(from)}</li>`
      + lines.map((line, i) => `<li style="--line:${i + 1}">${line}</li>`).join("");
  }

  function renderRoute() {
    $("route").hidden = $("different-song").hidden = !trip;
    $("route").className = "";
    searchBox.placeholder = trip ? "Next song" : "Song title";
    if (!trip) return;
    const { from, listing, options: [best, ...others] } = tripRoutes();
    const { channel, position } = best.to;
    const wayDownTheList = (position - 1) / Math.max(1, listing.channels[channel].length - 1);
    $("route").innerHTML = `
      ${drawSong(trip.song)}
      ${drawTarget(best.to)}
      <div class="list-position" style="--position:${wayDownTheList}"></div>
      <ol>${drawSteps(from, best.steps)}</ol>
      <div class="other-places" style="--line:${best.steps.length + 2}">${others.length ? "or " + others.map(({ to }) => drawPlace(to)).join(` ${classicText("or")}`) : ""}</div>`;
  }

  // ---- What the player does ----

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

  searchBox.onfocus = play;
  searchBox.oninput = searchInput;

  function choose(song) {
    // For Aero's animation, from the height of the results to that of the route: CSS cannot know them,
    // nor how many lines there are to make room for.
    const screen = $("screen");
    screen.style.setProperty("--results-height", `${screen.offsetHeight}px`);
    trip = { song };
    searchBox.value = "";
    searchBox.blur();   // closes the phone keyboard, and the next focus counts as played
    update();
    screen.style.setProperty("--route-height", `${screen.offsetHeight}px`);
    screen.style.setProperty("--lines", $("route").querySelectorAll("li").length);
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
  $("different-song").onclick = () => {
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

  // ---- Options ----

  function showOptions(show) {
    $("options").className = show ? "open" : "";
    $("options-button").setAttribute("aria-expanded", show);
    if (show) $("options").scrollIntoView({ block: "nearest" });
  }
  $("options-button").onclick = () => showOptions(!$("options").className);
  document.onpointerdown = event => { if (!$("options").contains(event.target)) showOptions(false); };
  $("options").onkeydown = event => {
    if (event.key !== "Escape") return;
    showOptions(false);
    $("options-button").focus();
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
    // The new look is there at once, with the options closed: no route coming in, no drawer sliding shut.
    $("route").className = "";
    showOptions(false);
    setLook(look);
    for (const animation of $("options").getAnimations({ subtree: true })) animation.finish();
    $("options-button").focus();   // the switch is hidden now; this also keeps the button in view
  };

  // ---- Keyboard ----

  // Enter picks the first result, Down goes into the results, Up from the first one goes back to the box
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

  // ---- Start ----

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
