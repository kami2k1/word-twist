// WORD TWIST — the game itself: state, rules, scoring and the clock.
// The UI (ui.js) only draws this state; every rule lives here, so the game
// can be reasoned about and tested without a browser.
import { isWord, wordsOfLength } from "./words.js";
import { PUZZLES, TIERS, puzzlesOfTier } from "./puzzles.js";
import { setSoundOn, sfxBad, sfxClick, sfxGood, sfxTwist, sfxWin } from "./audio.js";

export const STEP_POINTS = 20;
export const SOLVE_BASE = 100;
export const PAR_BONUS = 50;
export const HINT_COST = 25;
export const BEST_KEY = "wordtwist.best";
export const TIER_KEY = "wordtwist.tier";

// ---- twist rules: does `to` follow from `from` under this twist? ----

function diffPositions(a, b) {
  const out = [];
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) out.push(i);
  return out;
}

// b is a with exactly one letter inserted (anywhere).
export function isOneAdd(a, b) {
  if (b.length !== a.length + 1) return false;
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else if (!skipped) {
      skipped = true;
      j++;
    } else {
      return false;
    }
  }
  return true;
}

export function followsTwist(from, to, twist) {
  switch (twist) {
    case "CHANGE":
      return from.length === to.length && diffPositions(from, to).length === 1;
    case "ADD":
      return isOneAdd(from, to);
    case "DROP":
      return isOneAdd(to, from);
    case "SWAP": {
      if (from.length !== to.length) return false;
      const d = diffPositions(from, to);
      return d.length === 2 && from[d[0]] === to[d[1]] && from[d[1]] === to[d[0]];
    }
    case "FLIP":
      return from.split("").reverse().join("") === to;
    default:
      return false;
  }
}

// Why a word was rejected, in plain words the player can act on.
export function twistComplaint(from, to, twist) {
  switch (twist) {
    case "CHANGE":
      if (from.length !== to.length) return `CHANGE keeps the length — ${from.length} letters, like ${from}.`;
      return "CHANGE needs exactly ONE different letter.";
    case "ADD":
      if (to.length !== from.length + 1) return `ADD grows the word by one — try ${from.length + 1} letters.`;
      return "ADD needs the same letters, plus one new one.";
    case "DROP":
      if (to.length !== from.length - 1) return `DROP shrinks the word by one — try ${from.length - 1} letters.`;
      return "DROP needs the same letters, minus one.";
    case "SWAP":
      if (from.length !== to.length) return `SWAP keeps the length — ${from.length} letters.`;
      return "SWAP needs the same letters, with two swapped.";
    case "FLIP":
      return "FLIP needs the word written backwards.";
    default:
      return "That does not follow the twist.";
  }
}

// ---- hint search: the shortest path from here to the target ----

function twistNeighbors(word, twist) {
  const out = [];
  if (twist === "CHANGE" || twist === "SWAP" || twist === "FLIP") {
    for (const w of wordsOfLength(word.length)) {
      if (w !== word && followsTwist(word, w, twist)) out.push(w);
    }
  } else if (twist === "ADD") {
    for (const w of wordsOfLength(word.length + 1)) {
      if (followsTwist(word, w, twist)) out.push(w);
    }
  } else if (twist === "DROP") {
    for (const w of wordsOfLength(word.length - 1)) {
      if (followsTwist(word, w, twist)) out.push(w);
    }
  }
  return out;
}

export function shortestPath(start, target, twist) {
  if (start === target) return [start];
  const prev = new Map([[start, null]]);
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const next of twistNeighbors(cur, twist)) {
      if (prev.has(next)) continue;
      prev.set(next, cur);
      if (next === target) {
        const path = [target];
        let p = cur;
        while (p) {
          path.unshift(p);
          p = prev.get(p);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

// ---- the game ----

export class WordTwist {
  constructor() {
    this.onChange = null; // set by main.js: called after every state change
    this.timerId = null;
    this.state = this.freshState();
  }

  freshState() {
    let best = 0;
    try {
      best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
    } catch {
      best = 0;
    }
    return {
      screen: "start",
      tierIndex: 0,
      puzzleIndex: 0,
      puzzle: null,
      chain: [],
      input: "",
      score: 0,
      best,
      streak: 0,
      hintsUsed: 0,
      failedAttempts: 0,
      timeLeft: 0,
      timeLimit: 90,
      timerRunning: false,
      feedback: { text: "Type a word, press Enter — twist it into the target.", kind: "info" },
      solved: null,
      tierDone: null,
      gameDone: false,
      soundOn: true,
      demo: false,
    };
  }

  emit() {
    if (this.onChange) this.onChange(this.state);
  }

  currentWord() {
    return this.state.chain[this.state.chain.length - 1];
  }

  // -- screens --

  startGame() {
    sfxClick();
    this.state.score = 0;
    this.state.streak = 0;
    this.state.tierIndex = 0;
    this.state.puzzleIndex = 0;
    this.loadPuzzle(0, 0);
  }

  quitToMenu() {
    sfxClick();
    this.stopTimer();
    this.state = this.freshState();
    this.state.score = 0;
    this.emit();
  }

  loadPuzzle(tierIndex, puzzleIndex) {
    const tier = TIERS[tierIndex];
    const list = puzzlesOfTier(tier.id);
    const puzzle = list[puzzleIndex];
    this.stopTimer();
    this.state.screen = "play";
    this.state.tierIndex = tierIndex;
    this.state.puzzleIndex = puzzleIndex;
    this.state.puzzle = puzzle;
    this.state.chain = [puzzle.start];
    this.state.input = "";
    this.state.hintsUsed = 0;
    this.state.failedAttempts = 0;
    this.state.timeLimit = tier.timeLimit;
    this.state.timeLeft = tier.timeLimit;
    this.state.solved = null;
    this.state.tierDone = null;
    this.state.gameDone = false;
    this.state.feedback = {
      text: `${puzzle.start} → ${puzzle.target} in ${puzzle.par} step${puzzle.par === 1 ? "" : "s"} or fewer.`,
      kind: "info",
    };
    if (!this.state.demo) this.startTimer();
    this.emit();
  }

  // -- the clock --

  startTimer() {
    this.stopTimer();
    this.state.timerRunning = true;
    this.timerId = window.setInterval(() => this.tick(), 1000);
  }

  stopTimer() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.state.timerRunning = false;
  }

  tick() {
    if (this.state.screen !== "play" || this.state.demo) return;
    this.state.timeLeft -= 1;
    if (this.state.timeLeft <= 0) {
      this.state.timeLeft = 0;
      this.stopTimer();
      this.state.streak = 0;
      this.state.feedback = { text: "Time's up! The puzzle resets — have another go.", kind: "bad" };
      sfxBad();
      // Reset the same puzzle so the player can try again.
      const { tierIndex, puzzleIndex } = this.state;
      this.loadPuzzle(tierIndex, puzzleIndex);
      this.state.feedback = { text: "Time's up! The puzzle resets — have another go.", kind: "bad" };
      this.emit();
      return;
    }
    this.emit();
  }

  // -- typing --

  typeLetter(letter) {
    if (this.state.screen !== "play") return;
    const ch = letter.toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return;
    if (this.state.input.length >= 8) return;
    this.state.input += ch;
    this.emit();
  }

  backspace() {
    if (this.state.screen !== "play") return;
    this.state.input = this.state.input.slice(0, -1);
    this.emit();
  }

  // -- the move --

  submit() {
    const s = this.state;
    if (s.screen !== "play") return;
    const word = s.input.trim().toUpperCase();
    const from = this.currentWord();
    const fail = (text) => {
      s.failedAttempts += 1;
      if (s.failedAttempts >= 2) text += " Stuck? Press H for a hint.";
      s.feedback = { text, kind: "bad" };
      sfxBad();
      this.emit();
    };
    if (word.length === 0) return fail("Type a word first — then press Enter.");
    if (word === from) return fail("That is the word you are on — twist it into something new!");
    if (s.chain.includes(word)) return fail(`${word} is already in your chain — find a fresh step.`);
    if (!isWord(word)) return fail(`${word} is not in the word list — try a common word.`);
    if (!followsTwist(from, word, s.puzzle.twist)) {
      return fail(twistComplaint(from, word, s.puzzle.twist));
    }
    // Accepted!
    s.chain.push(word);
    s.input = "";
    s.score += STEP_POINTS;
    if (s.puzzle.twist === "FLIP" || s.puzzle.twist === "SWAP") sfxTwist();
    else sfxGood();
    if (word === s.puzzle.target) {
      this.solvePuzzle();
      return;
    }
    s.feedback = { text: `${word} fits the twist! +${STEP_POINTS} — keep going.`, kind: "good" };
    this.emit();
  }

  solvePuzzle() {
    const s = this.state;
    this.stopTimer();
    const steps = s.chain.length - 1;
    const parBonus = steps <= s.puzzle.par ? PAR_BONUS : 0;
    const timeBonus = s.timeLeft;
    const streakBonus = 5 * s.streak;
    const total = SOLVE_BASE + parBonus + timeBonus + streakBonus;
    s.score += total;
    const stars = steps <= s.puzzle.par && s.hintsUsed === 0 ? 3 : steps <= s.puzzle.par + 1 ? 2 : 1;
    const golden = s.chain.join(" ") === s.puzzle.solution.join(" ");
    s.solved = { steps, stars, base: SOLVE_BASE, parBonus, timeBonus, streakBonus, total, golden };
    s.streak += 1;
    s.feedback = { text: `${s.puzzle.target}! Puzzle solved in ${steps} step${steps === 1 ? "" : "s"}.`, kind: "good" };
    sfxWin();
    // Best score: the running total is what counts.
    if (s.score > s.best) {
      s.best = s.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(s.best));
      } catch {
        // Private mode: the best score just lives for this visit.
      }
    }
    const list = puzzlesOfTier(TIERS[s.tierIndex].id);
    const lastInTier = s.puzzleIndex >= list.length - 1;
    const lastTier = s.tierIndex >= TIERS.length - 1;
    if (lastInTier && lastTier) {
      s.gameDone = true;
      s.screen = "tierDone";
      s.tierDone = { tierName: "Word Twister", solvedCount: PUZZLES.length, final: true };
    } else if (lastInTier) {
      s.screen = "tierDone";
      s.tierDone = { tierName: TIERS[s.tierIndex].name, solvedCount: list.length, final: false };
    } else {
      s.screen = "win";
    }
    this.emit();
  }

  nextPuzzle() {
    sfxClick();
    const s = this.state;
    const list = puzzlesOfTier(TIERS[s.tierIndex].id);
    if (s.puzzleIndex >= list.length - 1) {
      // Tier finished: move on, or wrap up.
      if (s.tierIndex >= TIERS.length - 1) {
        this.quitToMenu();
        return;
      }
      this.loadPuzzle(s.tierIndex + 1, 0);
      return;
    }
    this.loadPuzzle(s.tierIndex, s.puzzleIndex + 1);
  }

  replayPuzzle() {
    sfxClick();
    this.loadPuzzle(this.state.tierIndex, this.state.puzzleIndex);
  }

  skipPuzzle() {
    const s = this.state;
    if (s.screen !== "play") return;
    s.streak = 0;
    sfxClick();
    const list = puzzlesOfTier(TIERS[s.tierIndex].id);
    if (s.puzzleIndex >= list.length - 1) {
      this.nextPuzzle();
      return;
    }
    this.loadPuzzle(s.tierIndex, s.puzzleIndex + 1);
    this.state.feedback = { text: `Skipped ${s.puzzle.start} → ${s.puzzle.target}. No points, no shame.`, kind: "info" };
    this.emit();
  }

  // -- undo: step back one word in the chain, refunding its +20. A wrong
  // turn is a dead end, not a ruined puzzle: undo keeps the game moving
  // instead of forcing a skip or a restart.
  undoStep() {
    const s = this.state;
    if (s.screen !== "play" || s.chain.length <= 1) return;
    const undone = s.chain.pop();
    s.input = "";
    s.score = Math.max(0, s.score - STEP_POINTS);
    s.feedback = { text: `Undid ${undone} (−${STEP_POINTS}) — back to ${this.currentWord()}.`, kind: "info" };
    sfxClick();
    this.emit();
  }

  hint() {
    const s = this.state;
    if (s.screen !== "play") return;
    const path = shortestPath(this.currentWord(), s.puzzle.target, s.puzzle.twist);
    if (!path || path.length < 2) {
      s.feedback = { text: "No hint — you are already one twist from the target!", kind: "info" };
      this.emit();
      return;
    }
    const next = path[1];
    s.hintsUsed += 1;
    s.score = Math.max(0, s.score - HINT_COST);
    s.input = next;
    s.feedback = { text: `Hint (−${HINT_COST}): try ${next} — press Enter to play it.`, kind: "info" };
    sfxClick();
    this.emit();
  }

  toggleSound() {
    const s = this.state;
    s.soundOn = !s.soundOn;
    setSoundOn(s.soundOn);
    if (s.soundOn) sfxClick();
    this.emit();
  }

  // -- demo states for screenshots: real game states, frozen in time --

  loadDemo(kind) {
    const s = this.state;
    s.demo = true;
    if (kind === "play") {
      this.loadPuzzle(0, 1); // COLD → WARM
      s.chain = ["COLD", "CORD", "CARD"];
      s.input = "WARD";
      s.score = 140;
      s.streak = 2;
      s.timeLeft = 67;
      s.feedback = { text: "CARD fits the twist! +20 — keep going.", kind: "good" };
    } else if (kind === "flip") {
      this.loadPuzzle(0, 6); // LIVE → EVIL
      s.chain = ["LIVE"];
      s.input = "EVIL";
      s.score = 260;
      s.streak = 3;
      s.timeLeft = 83;
      s.feedback = { text: "FLIP it backwards — is it still a word?", kind: "info" };
    } else if (kind === "win") {
      this.loadPuzzle(0, 1); // COLD → WARM, solved
      s.chain = ["COLD", "CORD", "CARD", "WARD", "WARM"];
      s.score = 367;
      s.streak = 3;
      s.timeLeft = 67;
      s.solved = { steps: 4, stars: 3, base: 100, parBonus: 50, timeBonus: 67, streakBonus: 10, total: 227, golden: true };
      s.screen = "win";
      s.feedback = { text: "WARM! Puzzle solved in 4 steps.", kind: "good" };
    }
    // Demo states never run the clock.
    this.stopTimer();
    this.emit();
  }
}
