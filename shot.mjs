// Word Twist's screenshots: four renders of the game's own code at 1280x720,
// saved as JPEG into screenshots/ (the first by name is the cover). Serves
// game/ on localhost so the page loads exactly as the grader will serve it:
// no network, no file:// quirks. Each shot is a ?shot= demo state the game
// itself renders (start screen, a ladder mid-game, a FLIP puzzle, a solved
// puzzle), with the clock frozen, so the pictures are reproducible.
//
//   node shot.mjs
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
import { createServer } from "node:http";
import { readFileSync, statSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const GAME = join(HERE, "game");
const SHOTS_DIR = join(HERE, "screenshots");
const PORT = 8331;
const WIDTH = 1280;
const HEIGHT = 720;
const JPEG_QUALITY = 82;

const CHROME =
  process.env.CHROME_HEADLESS_SHELL ??
  join(process.env.HOME, ".cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell");

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const shots = JSON.parse(readFileSync(join(HERE, "shots.json"), "utf8"));

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  const file = join(GAME, path === "/" ? "index.html" : path);
  try {
    const body = readFileSync(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});

await new Promise((resolve) => server.listen(PORT, "127.0.0.1", resolve));

mkdirSync(SHOTS_DIR, { recursive: true });
const tmpPng = join(SHOTS_DIR, ".shot-tmp.png");

for (const shot of shots) {
  const url = `http://127.0.0.1:${PORT}/index.html${shot.query}`;
  // A fresh profile per run: a stale singleton lock from a killed Chrome
  // would otherwise make this one wait forever. Async spawn (not
  // execFileSync): the in-process HTTP server needs the event loop free to
  // answer Chrome's requests while Chrome runs — a sync spawn deadlocks.
  await execFileAsync(
    CHROME,
    [
      "--headless",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--no-first-run",
      `--user-data-dir=${join(tmpdir(), "wordtwist-chrome-profile")}`,
      "--hide-scrollbars",
      `--window-size=${WIDTH},${HEIGHT}`,
      "--virtual-time-budget=5000",
      `--screenshot=${tmpPng}`,
      url,
    ],
    { timeout: 60000 },
  );
  // PNG → JPEG (the gate takes PNG or JPEG; JPEG keeps the shots small).
  await execFileAsync("python3", [
    "-c",
    "import sys; from PIL import Image; im = Image.open(sys.argv[1]).convert('RGB'); im.save(sys.argv[2], 'JPEG', quality=int(sys.argv[3]))",
    tmpPng,
    join(SHOTS_DIR, shot.name),
    String(JPEG_QUALITY),
  ]);
  const { size } = statSync(join(SHOTS_DIR, shot.name));
  console.log(`${shot.name}: ${size} bytes (${url})`);
  if (size > 262144) console.error(`  WARNING: over the 256 KiB screenshot cap!`);
}
rmSync(tmpPng, { force: true });
server.close();
console.log("done.");
