/* sets.js — question sets for Flashcard Games.
   Every game on the site reads sets from window.FCG_SETS.
   A set is plain data so future games (and future sets) reuse the same shape:

   {
     id:    'times-tables',          // unique slug
     title: 'Times Tables',          // shown in the UI
     blurb: '2×2 up to 9×9',         // short description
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

  function buildTimesTables() {
    const qs = [];
    for (let a = 2; a <= 9; a++) {
      for (let b = 2; b <= 9; b++) {
        const correct = a * b;
        const pool = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b,
                      correct + a, correct - a, correct + 2, correct - 2,
                      correct + 10, (a + 1) * (b + 1), correct + b, correct - b]
          .filter(x => x > 1 && x !== correct);
        const uniq = [...new Set(pool)];
        const rand = mulberry(a * 1000 + b * 37 + 11);
        const distractors = shuffle(uniq, rand).slice(0, 3);
        const choices = shuffle([String(correct)].concat(distractors.map(String)), rand);
        qs.push({ q: a + ' × ' + b + ' = ?', choices: choices, a: choices.indexOf(String(correct)) });
      }
    }
    return qs;
  }

  window.FCG_SETS = [
    { id: 'times-tables', title: 'Times Tables', blurb: '2×2 up to 9×9', questions: buildTimesTables() }
  ];

  // helper every game can use: a race-long shuffled order for a set, seeded by the host
  window.FCG_setOrder = function (set, seed) {
    return shuffle(set.questions.map((_, i) => i), mulberry(seed >>> 0));
  };
})();
