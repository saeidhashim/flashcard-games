/* sets.js — question sets for Flashcard Games.
   Every game on the site reads sets from window.FCG_SETS.
   A set is plain data so future games (and future sets) reuse the same shape:

   {
     id:    'mixed-math',            // unique slug
     title: 'Mixed Math',            // shown in the UI
     blurb: 'add, subtract, multiply', // short description
     questions: [
       { q: '6 × 7 = ?', choices: ['36','42','48','34'], a: 1 },
       ...                            // a = index of the correct choice
     ]
   }
*/
(function () {
  // deterministic tiny PRNG so distractors/shuffles are stable across players
  function mulberry(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rand) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function makeQ(text, correct, seed) {
    const rand = mulberry(seed >>> 0);
    const near = [correct + 1, correct - 1, correct + 2, correct - 2, correct + 10, correct - 10,
                  correct + 3, correct - 3, correct + 5, correct - 5, correct + 11, correct + 12]
      .filter(x => x >= 0 && x !== correct);
    const uniq = [...new Set(near)];
    const distractors = shuffle(uniq, rand).slice(0, 3);
    const choices = shuffle([String(correct)].concat(distractors.map(String)), rand);
    return { q: text, choices: choices, a: choices.indexOf(String(correct)) };
  }

  // ~250 arithmetic questions, difficulty up to about age 12:
  // easy single-step adding/subtracting, small times tables, and gentle
  // two-step mixes like 5 + 10 - 2. Deterministic so every player sees
  // the same pool; the game draws from it randomly each lap.
  function buildMixedMath() {
    const seen = new Set();
    let seed = 1234;
    function q(text, answer) {
      if (answer < 0 || seen.has(text)) return null;
      seen.add(text);
      return makeQ(text, answer, seed += 7919);
    }
    const adds = [], subs = [], muls = [], mixes = [];
    // addition (sums up to 25)
    for (let a = 2; a <= 15; a++) for (let b = 2; b <= 15; b++) {
      if (a + b > 25) continue;
      const x = q(a + ' + ' + b + ' = ?', a + b); if (x) adds.push(x);
    }
    // subtraction (no negative answers, within 25)
    for (let a = 4; a <= 25; a++) for (let b = 2; b <= 15; b++) {
      if (a - b < 0 || a - b > 20) continue;
      const x = q(a + ' − ' + b + ' = ?', a - b); if (x) subs.push(x);
    }
    // small times tables (2..6 × 2..9)
    for (let a = 2; a <= 6; a++) for (let b = 2; b <= 9; b++) {
      const x = q(a + ' × ' + b + ' = ?', a * b); if (x) muls.push(x);
    }
    // two-step mixes like 5 + 10 − 2 (small numbers, answer 0..25)
    for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) for (let c = 1; c <= 9; c++) {
      if ((a + b + c) % 2 !== 0) continue; // thin the pool
      const r1 = a + b - c;
      if (r1 >= 0 && r1 <= 25) { const x = q(a + ' + ' + b + ' − ' + c + ' = ?', r1); if (x) mixes.push(x); }
      const r2 = a - b + c;
      if (a > b && r2 >= 0 && r2 <= 25 && (a + c) % 2 === 0) { const x = q(a + ' − ' + b + ' + ' + c + ' = ?', r2); if (x) mixes.push(x); }
    }
    // balance the 250: plenty of easy single-step, a solid share of mixes
    const rand = mulberry(424242);
    const pick = (arr, n) => shuffle(arr, rand).slice(0, n);
    const qs = pick(adds, 65).concat(pick(subs, 50), pick(muls, 40), pick(mixes, 95));
    return shuffle(qs, mulberry(777));
  }

  window.FCG_SETS = [
    { id: 'mixed-math', title: 'Mixed Math', blurb: 'add, subtract & multiply', questions: buildMixedMath() }
  ];

  // helper every game can use: a race-long shuffled order for a set, seeded by the host
  window.FCG_setOrder = function (set, seed) {
    return shuffle(set.questions.map((_, i) => i), mulberry(seed >>> 0));
  };
})();
