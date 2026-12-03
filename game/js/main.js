// WORD TWIST — the wiring: keyboard, mouse and the demo states the
// screenshots show. All rules live in game.js; this file only connects
// the player's hands to the game and the game to the screen.
import { WordTwist } from "./game.js";
import { render } from "./ui.js";

const game = new WordTwist();

function draw() {
  render(game.state, null);
}

game.onChange = draw;

function act(action, el) {
  switch (action) {
    case "play":
      game.startGame();
      break;
    case "next":
      game.nextPuzzle();
      break;
    case "replay":
      game.replayPuzzle();
      break;
    case "hint":
      game.hint();
      break;
    case "undo":
      game.undoStep();
      break;
    case "skip":
      game.skipPuzzle();
      break;
    case "quit":
      game.quitToMenu();
      break;
    case "sound":
      game.toggleSound();
      break;
    default:
      break;
  }
  if (el && el.dataset && el.dataset.tier) {
    const tier = Number(el.dataset.tier);
    game.startGame();
    game.loadPuzzle(tier - 1, 0);
  }
}

// One delegated click handler for every button in the game.
document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action], [data-key], [data-tier]");
  if (!el) return;
  if (el.dataset.action) act(el.dataset.action, el);
  else if (el.dataset.key) pressKey(el.dataset.key);
  else if (el.dataset.tier) act(null, el);
});

function pressKey(key) {
  if (key === "⌫") game.backspace();
  else if (key === "⏎") game.submit();
  else game.typeLetter(key);
}

// The physical keyboard: letters, Enter, Backspace, H for a hint.
document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const s = game.state;
  if (s.screen === "play") {
    if (event.key === "Enter") {
      event.preventDefault();
      game.submit();
    } else if (event.key === "Backspace") {
      event.preventDefault();
      game.backspace();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      game.typeLetter(event.key);
    } else if (event.key === "h" || event.key === "H") {
      game.hint();
    } else if (event.key === "u" || event.key === "U") {
      game.undoStep();
    } else if (event.key === "Escape") {
      game.quitToMenu();
    }
  } else if (s.screen === "start" && event.key === "Enter") {
    game.startGame();
  } else if ((s.screen === "win" || s.screen === "tierDone") && event.key === "Enter") {
    game.nextPuzzle();
  }
});

// Demo states for the screenshots (?shot=start|play|flip|win): real game
// states, rendered by the game's own code, with the clock frozen.
const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
if (shot && shot !== "start") {
  game.loadDemo(shot);
}

draw();
