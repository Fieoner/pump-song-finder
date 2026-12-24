// Optional browser check, not run in CI. Picks the last song of every channel at four widths in both
// looks and reports text that is cut off, overflows, touches or splits inside a word. Playwright is not in the repo:
//   mkdir /tmp/pw && cd /tmp/pw && npm i playwright && npx playwright install chromium
//   NODE_PATH=/tmp/pw/node_modules node test/layout_check.js [folder for screenshots]
// Known: at 320px one very long word (WONDERLAND) splits.
const { chromium } = require("playwright");
const fs = require("fs"), http = require("http"), path = require("path");

const WEB = path.join(__dirname, "../web");
const WIDTHS = [320, 360, 390, 1280], LOOKS = ["aero", "classic"];
const shots = process.argv[2];
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".avif": "image/avif" };
const server = http.createServer((request, response) => {
  const file = path.join(WEB, request.url === "/" ? "index.html" : path.basename(request.url));
  if (!fs.existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": types[path.extname(file)] }).end(fs.readFileSync(file));
});

// the last song of each channel that a search for its title finds alone
const data = JSON.parse(fs.readFileSync(path.join(WEB, "data.json")));
const fold = text => text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "");
const folded = data.titles.map(fold);
const alone = id => folded[id] && folded.filter(title => title.includes(folded[id])).length === 1;
const picks = data.channels.map(({ songs }) => [...songs].reverse().find(alone)).filter(id => id !== undefined);
picks.push(data.titles.findIndex(title => title.includes("<")));   // must not be read as HTML

// runs in the page
function problems() {
  const out = [], box = node => node.getBoundingClientRect(), $ = q => document.querySelector(q);
  if (document.documentElement.scrollWidth > innerWidth) out.push("the page scrolls sideways");
  const screen = box($("#screen")), key = box($("#different-song")), aero = $("#aero").media === "all";
  const right = screen.right - (aero ? 8 : 0);   // only Aero has a frame around the text
  for (const node of document.querySelectorAll(".song *, #route .target *, #route li *, #route .place *")) {
    if (node.closest(".classic-text") || node.tagName === "WBR") continue;
    if (box(node).right > right) out.push(`too wide: ${node.textContent}`);
    if (node.closest(".other-places") && box(node).right > key.left && box(node).bottom > key.top && box(node).top < key.bottom) out.push(`under the corner key: ${node.textContent}`);
  }
  if (aero) for (const part of document.querySelectorAll(".target > span")) {
    for (const child of part.children) if (box(child).right > box(part).right - 3) out.push(`tight in the bar: ${child.textContent}`);
  }
  if (aero && box($(".target b")).right > box($(".target")).right - 6) out.push("the bar's number is outside");
  const texts = document.createTreeWalker($("#route"), NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode;
    if (text.parentNode.closest(".classic-text")) continue;
    for (const word of text.data.matchAll(/[^\s~]+~?/g)) {
      const range = document.createRange();
      range.setStart(text, word.index);
      range.setEnd(text, word.index + word[0].length);
      if (new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size > 1) out.push(`split word: ${word[0]}`);
    }
  }
  return out;
}

async function check(browser, url, width, look) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => console.log(look, width, "page error:", error.message));
  await page.addInitScript(look => {
    localStorage.setItem("psf-rise", "true");
    localStorage.setItem("psf-look", JSON.stringify(look));
  }, look);
  await page.goto(url);
  await page.waitForSelector("#options-button");
  let found = 0;
  for (const id of picks) {
    await page.click("#new-credit");
    await page.fill("#search", data.titles[id]);
    await page.press("#search", "Enter");
    await page.waitForSelector("#route .target");
    const title = await page.textContent("#route h2");
    if (!title.startsWith(data.titles[id])) {
      found++;
      console.log(`${look} ${width}px, ${data.titles[id]}: the title reads "${title}"`);
    }
    for (const problem of new Set(await page.evaluate(problems))) {
      found++;
      console.log(`${look} ${width}px, ${data.titles[id]}: ${problem}`);
    }
  }
  if (shots) {
    await page.waitForTimeout(1500);   // the route's animation
    await page.screenshot({ path: path.join(shots, `route-${look}-${width}.png`), fullPage: true });
  }
  console.log(`${look} ${width}px: ${picks.length} routes, ${found} problems`);
}

server.listen(0, async () => {
  const browser = await chromium.launch();
  try {
    const url = `http://localhost:${server.address().port}/`;
    await Promise.all(LOOKS.flatMap(look => WIDTHS.map(width => check(browser, url, width, look))));
  } finally {
    await browser.close();
    server.close();
  }
});
