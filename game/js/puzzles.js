// WORD TWIST — the puzzles.
// Every puzzle is one twist on wordplay: start from START, reach TARGET, and
// every step must follow the puzzle's TWIST. `solution` is one shortest
// golden path (checked by the build verifier); `par` is the step count a
// good player should aim for. Twists:
//   CHANGE — change exactly one letter (same length)
//   ADD    — add exactly one letter anywhere (one letter longer)
//   DROP   — remove exactly one letter (one letter shorter)
//   SWAP   — swap any two letters (same letters, new word)
//   FLIP   — reverse the whole word (it must still be a word)

export const TWISTS = {
  CHANGE: {
    name: "CHANGE",
    rule: "Change exactly ONE letter. Same length, one letter different.",
    example: "CAT → COT",
    hint: "Only one letter may change.",
  },
  ADD: {
    name: "ADD",
    rule: "ADD exactly one letter anywhere. The word grows by one.",
    example: "EAR → BEAR",
    hint: "Add one letter — front, middle or end.",
  },
  DROP: {
    name: "DROP",
    rule: "DROP exactly one letter. The word shrinks by one.",
    example: "BEARD → BEAR",
    hint: "Drop one letter — any position.",
  },
  SWAP: {
    name: "SWAP",
    rule: "SWAP any two letters. Same letters, new word.",
    example: "CARE → RACE",
    hint: "Swap two letters and keep them all.",
  },
  FLIP: {
    name: "FLIP",
    rule: "FLIP the word backwards. It must still be a real word.",
    example: "LIVE → EVIL",
    hint: "Read it backwards — is it still a word?",
  },
};

export const TIERS = [
  { id: 1, name: "Warm-Up", tagline: "Easy twists, short words", timeLimit: 90 },
  { id: 2, name: "Twisty", tagline: "Words grow, shrink and swap", timeLimit: 120 },
  { id: 3, name: "Master", tagline: "Long words, sharp twists", timeLimit: 150 },
];

// start, target, twist, par, solution (one golden path, start → target)
export const PUZZLES = [
  // ---- Tier 1 · Warm-Up ----
  { tier: 1, start: "CAT", target: "DOG", twist: "CHANGE", par: 3, solution: ["CAT", "COT", "DOT", "DOG"] },
  { tier: 1, start: "COLD", target: "WARM", twist: "CHANGE", par: 4, solution: ["COLD", "CORD", "CARD", "WARD", "WARM"] },
  { tier: 1, start: "HEAD", target: "TAIL", twist: "CHANGE", par: 5, solution: ["HEAD", "HEAL", "TEAL", "TELL", "TALL", "TAIL"] },
  { tier: 1, start: "PIG", target: "COW", twist: "CHANGE", par: 4, solution: ["PIG", "DIG", "DOG", "COG", "COW"] },
  { tier: 1, start: "LOVE", target: "HATE", twist: "CHANGE", par: 3, solution: ["LOVE", "HOVE", "HAVE", "HATE"] },
  { tier: 1, start: "FIRE", target: "WIND", twist: "CHANGE", par: 3, solution: ["FIRE", "FINE", "FIND", "WIND"] },
  { tier: 1, start: "LIVE", target: "EVIL", twist: "FLIP", par: 1, solution: ["LIVE", "EVIL"] },
  { tier: 1, start: "STAR", target: "RATS", twist: "FLIP", par: 1, solution: ["STAR", "RATS"] },
  { tier: 1, start: "DRAW", target: "WARD", twist: "FLIP", par: 1, solution: ["DRAW", "WARD"] },
  { tier: 1, start: "TIME", target: "EMIT", twist: "FLIP", par: 1, solution: ["TIME", "EMIT"] },
  { tier: 1, start: "SAND", target: "LAND", twist: "CHANGE", par: 1, solution: ["SAND", "LAND"] },

  // ---- Tier 2 · Twisty ----
  { tier: 2, start: "EAR", target: "BEARD", twist: "ADD", par: 2, solution: ["EAR", "BEAR", "BEARD"] },
  { tier: 2, start: "AT", target: "BEAST", twist: "ADD", par: 3, solution: ["AT", "EAT", "BEAT", "BEAST"] },
  { tier: 2, start: "IN", target: "KIND", twist: "ADD", par: 2, solution: ["IN", "KIN", "KIND"] },
  { tier: 2, start: "OR", target: "FORD", twist: "ADD", par: 2, solution: ["OR", "FOR", "FORD"] },
  { tier: 2, start: "BEARD", target: "EAR", twist: "DROP", par: 2, solution: ["BEARD", "BEAR", "EAR"] },
  { tier: 2, start: "STONE", target: "ONE", twist: "DROP", par: 2, solution: ["STONE", "TONE", "ONE"] },
  { tier: 2, start: "PLANT", target: "PAN", twist: "DROP", par: 2, solution: ["PLANT", "PLAN", "PAN"] },
  { tier: 2, start: "START", target: "ART", twist: "DROP", par: 2, solution: ["START", "TART", "ART"] },
  { tier: 2, start: "LIST", target: "SLIT", twist: "SWAP", par: 2, solution: ["LIST", "SILT", "SLIT"] },
  { tier: 2, start: "DEMO", target: "MODE", twist: "SWAP", par: 2, solution: ["DEMO", "DOME", "MODE"] },
  { tier: 2, start: "CARE", target: "RACE", twist: "SWAP", par: 1, solution: ["CARE", "RACE"] },
  { tier: 2, start: "OLD", target: "GOLD", twist: "ADD", par: 1, solution: ["OLD", "GOLD"] },
  { tier: 2, start: "NOTE", target: "TONE", twist: "SWAP", par: 1, solution: ["NOTE", "TONE"] },

  // ---- Tier 3 · Master ----
  // CHANGE puzzles verified by BFS over the dictionary: each solution is a
  // shortest path, so par equals the true shortest length.
  { tier: 3, start: "GREEN", target: "DREAM", twist: "CHANGE", par: 5, solution: ["GREEN", "GREED", "BREED", "BREAD", "DREAD", "DREAM"] },
  { tier: 3, start: "SNAKE", target: "STORM", twist: "CHANGE", par: 4, solution: ["SNAKE", "SNARE", "SNORE", "STORE", "STORM"] },
  { tier: 3, start: "BRAIN", target: "BROWN", twist: "CHANGE", par: 4, solution: ["BRAIN", "DRAIN", "DRAWN", "DROWN", "BROWN"] },
  { tier: 3, start: "PLANT", target: "PEACH", twist: "CHANGE", par: 4, solution: ["PLANT", "PLANE", "PLACE", "PEACE", "PEACH"] },
  { tier: 3, start: "RIVER", target: "COMET", twist: "CHANGE", par: 4, solution: ["RIVER", "ROVER", "COVER", "COVET", "COMET"] },
  { tier: 3, start: "CARE", target: "SCARES", twist: "ADD", par: 2, solution: ["CARE", "SCARE", "SCARES"] },
  { tier: 3, start: "OLD", target: "SCOLD", twist: "ADD", par: 2, solution: ["OLD", "COLD", "SCOLD"] },
  { tier: 3, start: "SCARF", target: "CAR", twist: "DROP", par: 2, solution: ["SCARF", "SCAR", "CAR"] },
  { tier: 3, start: "PLANET", target: "PLAN", twist: "DROP", par: 2, solution: ["PLANET", "PLANE", "PLAN"] },
  { tier: 3, start: "SLATE", target: "STALE", twist: "SWAP", par: 1, solution: ["SLATE", "STALE"] },
  { tier: 3, start: "TRAIL", target: "TRIAL", twist: "SWAP", par: 1, solution: ["TRAIL", "TRIAL"] },
  { tier: 3, start: "MOOD", target: "DOOM", twist: "FLIP", par: 1, solution: ["MOOD", "DOOM"] },
  { tier: 3, start: "DEER", target: "REED", twist: "FLIP", par: 1, solution: ["DEER", "REED"] },
  { tier: 3, start: "WOLF", target: "FLOW", twist: "FLIP", par: 1, solution: ["WOLF", "FLOW"] },
  { tier: 3, start: "BOOK", target: "FISH", twist: "CHANGE", par: 6, solution: ["BOOK", "BOOT", "LOOT", "LOST", "LIST", "FIST", "FISH"] },
  { tier: 3, start: "MOON", target: "STAR", twist: "CHANGE", par: 6, solution: ["MOON", "BOON", "BOOT", "BOAT", "BOAR", "SOAR", "STAR"] },
];

/** Puzzles of one tier, in play order. */
export function puzzlesOfTier(tierId) {
  return PUZZLES.filter((p) => p.tier === tierId);
}
