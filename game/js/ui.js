// WORD TWIST — the screen: turns game state into HTML and wires the buttons.
// It never decides a rule; it only draws what game.js says.
import { PUZZLES, TIERS, TWISTS, puzzlesOfTier } from "./puzzles.js";

const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

function esc(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Positions to light up in `word`, compared with the word before it.
function highlightPositions(prev, word, twist) {
  if (!prev) return new Set();
  const out = new Set();
  if (twist === "CHANGE" || twist === "SWAP") {
    for (let i = 0; i < word.length; i++) if (word[i] !== prev[i]) out.add(i);
  } else if (twist === "FLIP") {
    for (let i = 0; i < word.length; i++) out.add(i);
  } else if (twist === "ADD") {
    // The one letter the shorter word does not have, in order.
    let i = 0;
    let j = 0;
    while (i < prev.length && j < word.length) {
      if (prev[i] === word[j]) {
        i++;
        j++;
      } else {
        out.add(j);
        j++;
      }
    }
    if (j < word.length) out.add(j);
  }
  return out;
}

function wordTiles(word, highlight = new Set(), size = "") {
  const tiles = [...word]
    .map((ch, i) => `<span class="tile${highlight.has(i) ? " lit" : ""}${size ? ` ${size}` : ""}">${esc(ch)}</span>`)
    .join("");
  return `<span class="tiles">${tiles}</span>`;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function stars(n) {
  return [1, 2, 3].map((i) => `<span class="star${i <= n ? " on" : ""}">★</span>`).join("");
}

function twistCard(key) {
  const t = TWISTS[key];
  return `<div class="twist-card twist-${key.toLowerCase()}">
    <div class="twist-name">${esc(t.name)}</div>
    <div class="twist-rule">${esc(t.rule)}</div>
    <div class="twist-example">${esc(t.example)}</div>
  </div>`;
}

function startScreen(state, h) {
  const tiers = TIERS.map((tier) => {
    const count = puzzlesOfTier(tier.id).length;
    return `<button class="tier-card" data-tier="${tier.id}">
      <span class="tier-num">Tier ${tier.id}</span>
      <span class="tier-name">${esc(tier.name)}</span>
      <span class="tier-tag">${esc(tier.tagline)}</span>
      <span class="tier-count">${count} puzzles · ${formatTime(tier.timeLimit)} each</span>
    </button>`;
  }).join("");
  // A real ladder, played out on the cover: COLD becomes WARM in 4 twists,
  // one changed letter lit per step — the whole game in one glance.
  const demo = PUZZLES[1].solution;
  const ladder = demo
    .map((word, i) => {
      const prev = i > 0 ? demo[i - 1] : null;
      return wordTiles(word, highlightPositions(prev, word, "CHANGE"), "small");
    })
    .join(`<span class="ladder-arrow">→</span>`);
  return `<section class="screen start">
    <h1 class="title">WORD<span class="twist-word">TWIST</span></h1>
    <p class="tagline">Twist one word into another — one clever step at a time.</p>
    <div class="ladder-demo">${ladder}</div>
    <div class="twists">${Object.keys(TWISTS).map(twistCard).join("")}</div>
    <div class="howto">
      <ol>
        <li><b>Read the twist card.</b> It is the one rule for this puzzle.</li>
        <li><b>Type a word</b> that follows the twist from the word you are on, and press Enter.</li>
        <li><b>Reach the target</b> in par steps or fewer — beat the clock for bonus points.</li>
      </ol>
      <p class="controls">Controls: type letters · <b>Enter</b> to play a word · <b>Backspace</b> to fix it · <b>U</b> to undo a step (−20) · <b>H</b> for a hint (−25) · mouse or touch works too.</p>
    </div>
    <div class="tiers">${tiers}</div>
    <button class="big-btn" data-action="play">▶&nbsp; Play — start at Tier 1</button>
    <p class="best-line">Best score: <b>${state.best}</b> · ${PUZZLES.length} puzzles · works offline, no sign-up</p>
  </section>`;
}

function playScreen(state, h) {
  const s = state;
  const p = s.puzzle;
  const tier = TIERS[s.tierIndex];
  const twist = TWISTS[p.twist];
  const stepsUsed = s.chain.length - 1;
  const chainRows = s.chain
    .map((word, i) => {
      const prev = i > 0 ? s.chain[i - 1] : null;
      const hl = highlightPositions(prev, word, p.twist);
      const label = i === 0 ? `<span class="chain-label">START</span>` : `<span class="chain-label">${i}</span>`;
      return `<div class="chain-row">${label}${wordTiles(word, hl)}</div>`;
    })
    .join("");
  const inputTiles = s.input
    ? [...s.input].map((ch) => `<span class="tile input-tile">${esc(ch)}</span>`).join("")
    : `<span class="tile input-tile caret"></span>`;
  const keyboard = KEY_ROWS.map(
    (row) =>
      `<div class="kb-row">${[...row].map((ch) => `<button class="key" data-key="${ch}">${ch}</button>`).join("")}</div>`,
  ).join("");
  const lowTime = s.timeLeft <= 15 ? " low" : "";
  // Par pips: one dot per par step, filled as the player spends them.
  const pips = Array.from({ length: p.par }, (_, i) => `<span class="pip${i < stepsUsed ? " spent" : ""}">●</span>`).join("");
  // Tier progress: how far through this tier the player is.
  const tierTotal = puzzlesOfTier(tier.id).length;
  const tierPct = Math.round(((s.puzzleIndex + (s.solved ? 1 : 0)) / tierTotal) * 100);
  // FLIP mirror: the word you are on, written backwards, so the player can
  // see at a glance whether it is still a word.
  const mirror =
    p.twist === "FLIP"
      ? `<div class="mirror"><span class="mirror-label">↻ backwards:</span>${wordTiles([...s.chain[s.chain.length - 1]].reverse().join(""), new Set(), "small")}</div>`
      : "";
  return `<section class="screen play">
    <div class="play-top">
      <span class="pill">Tier ${tier.id} · ${esc(tier.name)} — puzzle ${s.puzzleIndex + 1} of ${puzzlesOfTier(tier.id).length}</span>
      <span class="pill timer${lowTime}">⏱ ${formatTime(s.timeLeft)}</span>
      <span class="pill">Score <b>${s.score}</b></span>
      <span class="pill">Streak <b>×${s.streak}</b></span>
    </div>
    <div class="progress" title="Tier progress"><span class="progress-fill" style="width:${tierPct}%"></span><span class="progress-label">Tier ${tier.id}: ${s.puzzleIndex + 1}/${tierTotal} puzzles</span></div>
    <div class="twist-banner twist-${p.twist.toLowerCase()}">
      <span class="twist-name big">${esc(twist.name)}</span>
      <span class="twist-rule">${esc(twist.rule)}</span>
      <span class="twist-example">${esc(twist.example)}</span>
    </div>
    <div class="journey">
      ${wordTiles(p.start, new Set(), "big")}
      <span class="journey-arrow">${p.twist === "FLIP" ? "↻" : "→"}</span>
      ${wordTiles(p.target, new Set(), "big")}
      <span class="journey-par">par ${p.par} · <span class="par-pips">${pips}</span> ${stepsUsed} step${stepsUsed === 1 ? "" : "s"} so far</span>
    </div>
    ${mirror}
    <div class="chain">${chainRows}</div>
    <div class="input-row" aria-label="Your word">${inputTiles}</div>
    <p class="feedback ${s.feedback.kind}" aria-live="polite">${esc(s.feedback.text)}</p>
    <div class="keyboard">${keyboard}
      <div class="kb-row">
        <button class="key wide" data-key="⌫">⌫ Delete</button>
        <button class="key wide enter" data-key="⏎">⏎ Play word</button>
      </div>
    </div>
    <div class="play-actions">
      <button class="btn" data-action="hint">💡 Hint (−25)</button>
      <button class="btn" data-action="undo" ${s.chain.length <= 1 ? "disabled" : ""}>↩ Undo (−20)</button>
      <button class="btn" data-action="skip">Skip puzzle</button>
      <button class="btn" data-action="quit">Quit to menu</button>
    </div>
  </section>`;
}

function winScreen(state, h) {
  const s = state;
  const p = s.puzzle;
  const v = s.solved;
  const chainRows = s.chain
    .map((word, i) => {
      const prev = i > 0 ? s.chain[i - 1] : null;
      return `<div class="chain-row"><span class="chain-label">${i === 0 ? "START" : i}</span>${wordTiles(word, highlightPositions(prev, word, p.twist))}</div>`;
    })
    .join("");
  return `<section class="screen win">
    <h1 class="win-title">PUZZLE SOLVED!</h1>
    <p class="win-sub">${esc(p.start)} → ${esc(p.target)} · ${esc(TWISTS[p.twist].name)} twist</p>
    <div class="stars">${stars(v.stars)}</div>
    <p class="golden-line">${v.golden ? "★ Golden path — you found the shortest route!" : `Golden path (${p.par} steps): ${esc(p.solution.join(" → "))} — you took ${v.steps}.`}</p>
    <div class="chain">${chainRows}</div>
    <table class="breakdown">
      <tr><td>Solved the puzzle</td><td>+${v.base}</td></tr>
      <tr><td>Par bonus (${v.steps} step${v.steps === 1 ? "" : "s"}, par ${p.par})</td><td>+${v.parBonus}</td></tr>
      <tr><td>Time bonus (${formatTime(s.timeLeft)} left)</td><td>+${v.timeBonus}</td></tr>
      <tr><td>Streak bonus</td><td>+${v.streakBonus}</td></tr>
      <tr class="total"><td>Puzzle total</td><td>+${v.total}</td></tr>
      <tr class="total"><td>Score</td><td>${s.score}</td></tr>
    </table>
    <div class="win-actions">
      <button class="big-btn" data-action="next">Next puzzle →</button>
      <button class="btn" data-action="replay">Replay this one</button>
      <button class="btn" data-action="quit">Menu</button>
    </div>
  </section>`;
}

function tierDoneScreen(state, h) {
  const s = state;
  const done = s.tierDone;
  const isFinal = done.final;
  return `<section class="screen win">
    <h1 class="win-title">${isFinal ? "YOU TWISTED THEM ALL!" : `${esc(done.tierName.toUpperCase())} COMPLETE!`}</h1>
    <p class="win-sub">${isFinal ? `All ${done.solvedCount} puzzles, start to finish.` : `${done.solvedCount} puzzles twisted. On to the next tier!`}</p>
    <div class="stars">${stars(3)}</div>
    <table class="breakdown">
      <tr><td>Score</td><td>${s.score}</td></tr>
      <tr><td>Best score</td><td>${s.best}</td></tr>
      <tr class="total"><td>Streak</td><td>×${s.streak}</td></tr>
    </table>
    <div class="win-actions">
      ${isFinal ? `<button class="big-btn" data-action="quit">Play again from Tier 1</button>` : `<button class="big-btn" data-action="next">Next tier →</button>`}
      <button class="btn" data-action="quit">Menu</button>
    </div>
  </section>`;
}

/** Draw the whole screen for this state, and update the header numbers. */
export function render(state, handlers) {
  const screen = document.getElementById("screen");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  if (scoreEl) scoreEl.textContent = String(state.score);
  if (bestEl) bestEl.textContent = String(state.best);
  const soundBtn = document.getElementById("sound-btn");
  if (soundBtn) soundBtn.textContent = state.soundOn ? "🔊 Sound on" : "🔇 Muted";
  let html = "";
  if (state.screen === "start") html = startScreen(state, handlers);
  else if (state.screen === "play") html = playScreen(state, handlers);
  else if (state.screen === "win") html = winScreen(state, handlers);
  else if (state.screen === "tierDone") html = tierDoneScreen(state, handlers);
  screen.innerHTML = html;
}
