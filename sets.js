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
    const adds = [], subs = [], muls = [], mixes = [], divs = [], sqs = [], fracs = [];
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
    // times tables (2..12 × 2..12)
    for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) {
      const x = q(a + ' × ' + b + ' = ?', a * b); if (x) muls.push(x);
    }
    // exact division facts (from the same tables)
    for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) {
      const x = q((a * b) + ' ÷ ' + a + ' = ?', b); if (x) divs.push(x);
    }
    // squares up to 12^2
    for (let a = 2; a <= 12; a++) {
      const x = q(a + '² = ?', a * a); if (x) sqs.push(x);
    }
    // simple fractions and percents of whole numbers
    [2, 4, 5, 10].forEach(den => {
      for (let n = den * 2; n <= 120; n += den) {
        if (den === 2 && n % 4 !== 0) continue; // thin halves
        const x = q('1/' + den + ' of ' + n + ' = ?', n / den); if (x) fracs.push(x);
      }
    });
    [10, 25, 50].forEach(pc => {
      for (let n = 20; n <= 200; n += 20) {
        const x = q(pc + '% of ' + n + ' = ?', pc * n / 100); if (x) fracs.push(x);
      }
    });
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
    const qs = pick(adds, 55).concat(pick(subs, 45), pick(muls, 75), pick(mixes, 90), pick(divs, 45), pick(sqs, 12), pick(fracs, 38));
    return shuffle(qs, mulberry(777));
  }


  // one-line author helper: qa('question', 'correct', 'wrong1', 'wrong2', 'wrong3')
  // choices are shuffled deterministically from the question text, so every
  // player sees the same layout for a given question.
  function qa(q, correct) {
    const wrong = Array.prototype.slice.call(arguments, 2);
    const rand = mulberry((q.length * 131 + q.charCodeAt(0) * 17 + correct.length) >>> 0);
    const choices = shuffle([correct].concat(wrong), rand);
    return { q: q, choices: choices, a: choices.indexOf(correct) };
  }

  // ---------- Science (~100, age <= 12) ----------
  const SCIENCE = [
    ['Which planet is known as the Red Planet?', 'Mars', 'Venus', 'Jupiter', 'Mercury'],
    ['What do plants need to make their own food?', 'Sunlight', 'Moonlight', 'Soil only', 'Wind'],
    ['What is the largest planet in our solar system?', 'Jupiter', 'Saturn', 'Earth', 'Neptune'],
    ['How many legs does an insect have?', '6', '4', '8', '10'],
    ['What do we call a baby frog?', 'Tadpole', 'Froglet', 'Puppy', 'Cub'],
    ['Which part of the plant makes food?', 'Leaf', 'Root', 'Stem', 'Flower'],
    ['What is water made of?', 'Hydrogen and oxygen', 'Oxygen and carbon', 'Helium and oxygen', 'Nitrogen and hydrogen'],
    ['Which animal is the tallest in the world?', 'Giraffe', 'Elephant', 'Horse', 'Ostrich'],
    ['What force pulls everything down to the ground?', 'Gravity', 'Magnetism', 'Friction', 'Wind'],
    ['Which planet is closest to the Sun?', 'Mercury', 'Venus', 'Mars', 'Earth'],
    ['What do bees collect from flowers?', 'Nectar', 'Pollen only', 'Water', 'Leaves'],
    ['How many bones does an adult human body have?', '206', '150', '306', '98'],
    ['Which gas do humans need to breathe to stay alive?', 'Oxygen', 'Carbon dioxide', 'Nitrogen', 'Helium'],
    ['What is the boiling point of water?', '100 degrees C', '50 degrees C', '90 degrees C', '120 degrees C'],
    ['Which of these is a mammal?', 'Dolphin', 'Shark', 'Octopus', 'Crab'],
    ['What do you call an animal that eats only plants?', 'Herbivore', 'Carnivore', 'Omnivore', 'Insectivore'],
    ['Which organ pumps blood around your body?', 'Heart', 'Brain', 'Lungs', 'Stomach'],
    ['What is the closest star to Earth?', 'The Sun', 'Proxima Centauri', 'Sirius', 'Polaris'],
    ['Which of these is NOT a state of matter?', 'Energy', 'Solid', 'Liquid', 'Gas'],
    ['What do caterpillars turn into?', 'Butterflies', 'Beetles', 'Moths only', 'Spiders'],
    ['How long does Earth take to go around the Sun once?', 'One year', 'One month', 'One week', 'One day'],
    ['Which part of your body helps you smell?', 'Nose', 'Tongue', 'Ears', 'Skin'],
    ['What is the largest animal on Earth?', 'Blue whale', 'African elephant', 'Great white shark', 'Giant squid'],
    ['Which of these materials is attracted by a magnet?', 'Iron nail', 'Wooden ruler', 'Rubber ball', 'Paper clip made of plastic'],
    ['What do we call water when it freezes?', 'Ice', 'Steam', 'Rain', 'Mist'],
    ['Which planet has beautiful rings around it?', 'Saturn', 'Mars', 'Venus', 'Mercury'],
    ['What is the main source of energy for life on Earth?', 'The Sun', 'The Moon', 'Volcanoes', 'Lightning'],
    ['Which of these animals lays eggs?', 'Ostrich', 'Dog', 'Cow', 'Whale'],
    ['What part of the body do you use to taste food?', 'Tongue', 'Teeth', 'Lips', 'Nose'],
    ['What is the name of the galaxy we live in?', 'Milky Way', 'Andromeda', 'Whirlpool', 'Sombrero'],
    ['Which of these is a good conductor of electricity?', 'Copper wire', 'Rubber glove', 'Wooden spoon', 'Glass rod'],
    ['What do you call a scientist who studies rocks?', 'Geologist', 'Biologist', 'Chemist', 'Astronomer'],
    ['Which gas do plants breathe in?', 'Carbon dioxide', 'Oxygen', 'Helium', 'Hydrogen'],
    ['How many wings does a bee have?', '4', '2', '6', '8'],
    ['What is the hardest natural material on Earth?', 'Diamond', 'Gold', 'Iron', 'Granite'],
    ['Which animal can change the color of its skin?', 'Chameleon', 'Lion', 'Penguin', 'Zebra'],
    ['What do we call the path a planet takes around the Sun?', 'Orbit', 'Circle', 'Route', 'Track'],
    ['Which of these is a renewable source of energy?', 'Wind', 'Coal', 'Oil', 'Petrol'],
    ['What is the freezing point of water?', '0 degrees C', '10 degrees C', '5 degrees C', 'Minus 10 degrees C'],
    ['Which blood cells fight germs in your body?', 'White blood cells', 'Red blood cells', 'Platelets', 'Skin cells'],
    ['What is the biggest desert in the world?', 'Sahara', 'Gobi', 'Arabian', 'Kalahari'],
    ['Which of these birds cannot fly?', 'Penguin', 'Eagle', 'Sparrow', 'Crow'],
    ['What does a thermometer measure?', 'Temperature', 'Weight', 'Speed', 'Rainfall'],
    ['Which of these is a carnivore?', 'Lion', 'Deer', 'Rabbit', 'Sheep'],
    ['What is the centre of the Sun system called?', 'The Sun', 'The Moon', 'Earth', 'The North Star'],
    ['How many teeth does an adult human usually have?', '32', '24', '28', '40'],
    ['Which part of the plant holds it in the ground?', 'Roots', 'Leaves', 'Petals', 'Fruit'],
    ['What is steam?', 'Water in gas form', 'Water in solid form', 'Smoke', 'Fog only'],
    ['Which of these animals is a reptile?', 'Snake', 'Frog', 'Salmon', 'Butterfly'],
    ['What does the Moon do every month?', 'It circles the Earth', 'It circles the Sun', 'It gets closer', 'It disappears'],
    ['Which sense organ lets you see?', 'Eyes', 'Ears', 'Skin', 'Tongue'],
    ['What is the name of the big river in Egypt?', 'Nile', 'Amazon', 'Thames', 'Danube'],
    ['Which of these things will float on water?', 'Wooden block', 'Iron nail', 'Coin', 'Stone'],
    ['What do spiders use to catch their food?', 'Webs', 'Claws', 'Nets', 'Teeth'],
    ['How many planets are in our solar system?', '8', '7', '9', '10'],
    ['Which planet is called the morning star?', 'Venus', 'Mars', 'Jupiter', 'Uranus'],
    ['What is the skin of the Earth called?', 'Crust', 'Core', 'Mantle', 'Shell'],
    ['Which of these grows from a seed?', 'Apple tree', 'Mushroom', 'Moss', 'Seaweed'],
    ['What is a baby cow called?', 'Calf', 'Foal', 'Puppy', 'Kitten'],
    ['Which metal is liquid at room temperature?', 'Mercury', 'Iron', 'Gold', 'Aluminium'],
    ['What does a barometer measure?', 'Air pressure', 'Wind speed', 'Temperature', 'Humidity'],
    ['Which animal has black and white stripes?', 'Zebra', 'Tiger', 'Panda', 'Cheetah'],
    ['What do we call animals that sleep during the day and hunt at night?', 'Nocturnal', 'Diurnal', 'Migratory', 'Domestic'],
    ['Which is the smallest planet in our solar system?', 'Mercury', 'Mars', 'Pluto', 'Neptune'],
    ['What vitamin do we get from sunlight?', 'Vitamin D', 'Vitamin A', 'Vitamin C', 'Vitamin B12'],
    ['Which of these is an insect?', 'Butterfly', 'Spider', 'Worm', 'Snail'],
    ['What do fish use to breathe underwater?', 'Gills', 'Lungs', 'Fins', 'Skin'],
    ['What is the largest ocean on Earth?', 'Pacific Ocean', 'Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'],
    ['Which of these is NOT a fruit?', 'Carrot', 'Apple', 'Mango', 'Banana'],
    ['What happens to water at 100 degrees C?', 'It boils', 'It freezes', 'It melts', 'It disappears'],
    ['Which bone protects your brain?', 'Skull', 'Ribs', 'Spine', 'Jaw'],
    ['What do you call a group of stars that form a picture?', 'Constellation', 'Galaxy', 'Solar system', 'Nebula'],
    ['Which animal is known for carrying its home on its back?', 'Snail', 'Crab', 'Tortoise only', 'Lizard'],
    ['What color do you get when you mix blue and yellow paint?', 'Green', 'Purple', 'Orange', 'Brown'],
    ['Which of these travels the fastest?', 'Light', 'Sound', 'A rocket', 'A car'],
    ['What do we call the molten rock that comes out of a volcano?', 'Lava', 'Magma only', 'Ash', 'Smoke'],
    ['How many chambers does the human heart have?', '4', '2', '3', '5'],
    ['Which of these plants can trap and eat insects?', 'Venus flytrap', 'Sunflower', 'Rose', 'Cactus'],
    ['What is the name of the force that slows a rolling ball?', 'Friction', 'Gravity', 'Magnetism', 'Push'],
    ['Which big cat cannot roar?', 'Cheetah', 'Lion', 'Tiger', 'Leopard'],
    ['What is the study of weather called?', 'Meteorology', 'Geology', 'Biology', 'Astronomy'],
    ['Which of these is the heaviest?', 'A ton of bricks', 'A kilo of feathers', 'A litre of water', 'A bag of apples'],
    ['What part of the eye controls how much light comes in?', 'Pupil', 'Retina', 'Eyelid', 'Cornea'],
    ['Which of these animals lives in the Arctic?', 'Polar bear', 'Camel', 'Kangaroo', 'Giraffe'],
    ['What does a rainbow have 7 of?', 'Colors', 'Stripes of gold', 'Arcs', 'Clouds'],
    ['Which of these is a fossil fuel?', 'Coal', 'Solar', 'Wind', 'Water'],
    ['What do we call a scientist who studies the stars and space?', 'Astronomer', 'Geologist', 'Biologist', 'Physicist'],
    ['Which planet spins on its side?', 'Uranus', 'Jupiter', 'Mars', 'Venus'],
    ['What is the biggest organ of the human body?', 'Skin', 'Liver', 'Heart', 'Brain'],
    ['Which of these is a marsupial?', 'Kangaroo', 'Panda', 'Elephant', 'Horse'],
    ['What do you call the change from a liquid to a gas?', 'Evaporation', 'Condensation', 'Freezing', 'Melting'],
    ['How many moons does Mars have?', '2', '1', '0', '4'],
    ['Which of these is used to see tiny things like cells?', 'Microscope', 'Telescope', 'Periscope', 'Stethoscope'],
    ['What is a drought?', 'A long time with no rain', 'A big flood', 'A strong wind', 'A heavy snowfall'],
    ['Which of these metals is magnetic?', 'Nickel', 'Copper', 'Aluminium', 'Gold'],
    ['What do bees make?', 'Honey', 'Milk', 'Silk', 'Wax paper'],
    ['What is the outer layer of the Sun called?', 'Corona', 'Core', 'Crust', 'Crown'],
    ['Which of these animals has a pouch?', 'Koala', 'Wolf', 'Bear', 'Deer'],
    ['What does your skeleton do?', 'Supports and protects your body', 'Makes blood only', 'Helps you breathe', 'Digests food'],
    ['Which cloud type brings thunderstorms?', 'Cumulonimbus', 'Cirrus', 'Stratus', 'Fog'],
    ['What gas do plants release during photosynthesis?', 'Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen'],
    ['What is the chemical symbol for gold?', 'Au', 'Ag', 'Gd', 'Go'],
    ['Which planet has the shortest day?', 'Jupiter', 'Earth', 'Mercury', 'Neptune'],
    ['What is the powerhouse of the cell?', 'Mitochondria', 'Nucleus', 'Ribosome', 'Membrane'],
    ['At what temperature does water boil on top of a high mountain?', 'Below 100 degrees C', 'Exactly 100 degrees C', 'Above 100 degrees C', 'It never boils'],
    ['Which blood type is called the universal donor?', 'O negative', 'AB positive', 'A positive', 'B negative'],
    ['What is the approximate speed of light?', '300,000 km per second', '300 km per second', '30,000 km per second', '3 million km per second'],
    ['Which layer of Earth do we live on?', 'Crust', 'Mantle', 'Outer core', 'Inner core'],
    ['What particle carries a negative charge?', 'Electron', 'Proton', 'Neutron', 'Photon'],
    ['Which organ in the human body makes insulin?', 'Pancreas', 'Liver', 'Kidney', 'Spleen'],
    ['What is the longest river in South America?', 'Amazon', 'Nile', 'Parana', 'Orinoco'],
    ['Which gas makes up about 78% of Earth air?', 'Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon'],
    ['What is the term for animals active at night?', 'Nocturnal', 'Diurnal', 'Crepuscular only', 'Hibernating'],
    ['Which metal is the best conductor of electricity?', 'Silver', 'Copper', 'Gold', 'Aluminium'],
    ['What is the largest internal organ of the human body?', 'Liver', 'Heart', 'Brain', 'Lung'],
    ['Which vitamin is made in the skin with sunlight?', 'Vitamin D', 'Vitamin C', 'Vitamin A', 'Vitamin K'],
    ['What is the closest galaxy to the Milky Way?', 'Andromeda', 'Triangulum', 'Whirlpool', 'Sombrero'],
    ['Which scientist proposed the theory of evolution?', 'Charles Darwin', 'Isaac Newton', 'Gregor Mendel', 'Louis Pasteur'],
    ['What does DNA stand for?', 'Deoxyribonucleic acid', 'Dinucleic acid', 'Deoxyribose nucleic atom', 'Dual nucleic acid'],
    ['What is the hardest mineral on the Mohs scale?', 'Diamond', 'Quartz', 'Topaz', 'Corundum']
  ];

  // ---------- General knowledge (~80, age <= 12) ----------
  const GK = [
    ['How many days are there in a week?', '7', '5', '6', '10'],
    ['Which is the largest continent?', 'Asia', 'Africa', 'Europe', 'Australia'],
    ['What is the capital of France?', 'Paris', 'London', 'Rome', 'Madrid'],
    ['How many months have 31 days?', '7', '5', '6', '4'],
    ['Which is the longest river in the world?', 'The Nile', 'The Amazon', 'The Thames', 'The Seine'],
    ['What is the capital of Japan?', 'Tokyo', 'Kyoto', 'Osaka', 'Seoul'],
    ['How many colors are in a rainbow?', '7', '5', '6', '8'],
    ['Which country is home to the kangaroo?', 'Australia', 'India', 'Brazil', 'Canada'],
    ['What is the tallest mountain in the world?', 'Mount Everest', 'K2', 'Mount Fuji', 'Mont Blanc'],
    ['How many minutes are in one hour?', '60', '100', '30', '90'],
    ['Which is the biggest country in the world?', 'Russia', 'China', 'USA', 'Canada'],
    ['What is the capital of India?', 'New Delhi', 'Mumbai', 'Kolkata', 'Chennai'],
    ['How many players are in a football (soccer) team on the pitch?', '11', '9', '10', '12'],
    ['Which ocean is between Africa and Australia?', 'Indian Ocean', 'Pacific Ocean', 'Atlantic Ocean', 'Arctic Ocean'],
    ['What is the capital of the United Kingdom?', 'London', 'Manchester', 'Dublin', 'Cardiff'],
    ['How many seconds are in a minute?', '60', '100', '30', '24'],
    ['Which country has the Great Wall?', 'China', 'Japan', 'India', 'Egypt'],
    ['What is the currency of Japan?', 'Yen', 'Won', 'Dollar', 'Rupee'],
    ['How many continents are there?', '7', '5', '6', '8'],
    ['Which is the smallest continent?', 'Australia', 'Europe', 'Antarctica', 'South America'],
    ['What is the capital of the United States?', 'Washington, D.C.', 'New York', 'Los Angeles', 'Chicago'],
    ['Which animal is called the King of the Jungle?', 'Lion', 'Tiger', 'Elephant', 'Leopard'],
    ['How many hours are in a day?', '24', '12', '48', '20'],
    ['In which country are the pyramids of Giza?', 'Egypt', 'Mexico', 'Peru', 'India'],
    ['What is the capital of Qatar?', 'Doha', 'Dubai', 'Riyadh', 'Muscat'],
    ['Which festival is known as the festival of lights?', 'Diwali', 'Eid', 'Christmas', 'Holi'],
    ['How many letters are in the English alphabet?', '26', '24', '25', '28'],
    ['Which is the largest island in the world?', 'Greenland', 'Iceland', 'Madagascar', 'Borneo'],
    ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
    ['Which sport is played at Wimbledon?', 'Tennis', 'Cricket', 'Golf', 'Football'],
    ['How many sides does a hexagon have?', '6', '5', '7', '8'],
    ['What is the capital of Egypt?', 'Cairo', 'Alexandria', 'Giza', 'Luxor'],
    ['Which is the hottest planet in our solar system?', 'Venus', 'Mercury', 'Mars', 'Jupiter'],
    ['How many wheels does a tricycle have?', '3', '2', '4', '5'],
    ['Which country is shaped like a boot?', 'Italy', 'Spain', 'Greece', 'Portugal'],
    ['What is the capital of Canada?', 'Ottawa', 'Toronto', 'Vancouver', 'Montreal'],
    ['Which bird is the symbol of peace?', 'Dove', 'Eagle', 'Owl', 'Swan'],
    ['How many grand slams are there in tennis each year?', '4', '3', '5', '6'],
    ['What is the capital of Germany?', 'Berlin', 'Munich', 'Hamburg', 'Frankfurt'],
    ['Which sea creature has eight arms?', 'Octopus', 'Squid', 'Jellyfish', 'Starfish'],
    ['What do you call a word that means the same as another word?', 'Synonym', 'Antonym', 'Homonym', 'Acronym'],
    ['How many days are in a leap year?', '366', '365', '364', '360'],
    ['What is the capital of Brazil?', 'Brasilia', 'Rio de Janeiro', 'Sao Paulo', 'Salvador'],
    ['Which is the fastest land animal?', 'Cheetah', 'Lion', 'Horse', 'Ostrich'],
    ['How many vowels are in the English alphabet?', '5', '6', '4', '7'],
    ['What is the capital of Russia?', 'Moscow', 'Saint Petersburg', 'Kiev', 'Minsk'],
    ['Which country invented pizza?', 'Italy', 'France', 'Greece', 'USA'],
    ['How many players are on a basketball team on the court?', '5', '6', '7', '4'],
    ['What is the capital of Spain?', 'Madrid', 'Barcelona', 'Seville', 'Valencia'],
    ['Which of these is a prime number?', '7', '9', '15', '21'],
    ['How many zeros are in one thousand?', '3', '2', '4', '6'],
    ['What is the capital of Kenya?', 'Nairobi', 'Mombasa', 'Kampala', 'Lagos'],
    ['Which planet do we live on?', 'Earth', 'Mars', 'Venus', 'Jupiter'],
    ['How many weeks are in a year?', '52', '48', '50', '54'],
    ['What is the capital of China?', 'Beijing', 'Shanghai', 'Hong Kong', 'Guangzhou'],
    ['Which of these is the largest bird?', 'Ostrich', 'Eagle', 'Emu', 'Albatross'],
    ['How many teeth does a child usually have?', '20', '24', '28', '32'],
    ['What is the capital of Turkey?', 'Ankara', 'Istanbul', 'Izmir', 'Antalya'],
    ['Which instrument has 88 keys?', 'Piano', 'Guitar', 'Violin', 'Flute'],
    ['How many cents are in one dollar?', '100', '10', '50', '1000'],
    ['What is the capital of South Korea?', 'Seoul', 'Busan', 'Tokyo', 'Beijing'],
    ['Which of these countries is in South America?', 'Argentina', 'Spain', 'Egypt', 'Thailand'],
    ['How many players are in a cricket team?', '11', '10', '12', '9'],
    ['What is the capital of Saudi Arabia?', 'Riyadh', 'Jeddah', 'Doha', 'Dubai'],
    ['Which shape has four equal sides and four corners?', 'Square', 'Rectangle', 'Triangle', 'Circle'],
    ['How many months are in a year?', '12', '10', '11', '13'],
    ['What is the capital of Thailand?', 'Bangkok', 'Phuket', 'Chiang Mai', 'Hanoi'],
    ['Which is the tallest animal in the world?', 'Giraffe', 'Elephant', 'Camel', 'Horse'],
    ['How many legs does a spider have?', '8', '6', '10', '12'],
    ['What is the capital of Mexico?', 'Mexico City', 'Cancun', 'Guadalajara', 'Monterrey'],
    ['Which of these is NOT a color of the Olympic rings?', 'Pink', 'Blue', 'Red', 'Green'],
    ['How many toes do most people have?', '10', '8', '12', '5'],
    ['What is the capital of Italy?', 'Rome', 'Milan', 'Venice', 'Naples'],
    ['Which gas makes up most of the air we breathe?', 'Nitrogen', 'Oxygen', 'Carbon dioxide', 'Hydrogen'],
    ['How many days are in February in a leap year?', '29', '28', '30', '27'],
    ['What is the capital of Indonesia?', 'Jakarta', 'Bali', 'Surabaya', 'Bandung'],
    ['Which of these sports uses a shuttlecock?', 'Badminton', 'Tennis', 'Squash', 'Table tennis'],
    ['How many zeros are in one lakh?', '5', '4', '6', '7'],
    ['What is the capital of Argentina?', 'Buenos Aires', 'Santiago', 'Lima', 'Bogota'],
    ['Which desert covers much of northern Africa?', 'Sahara', 'Gobi', 'Atacama', 'Thar'],
    ['What is the capital of Canada?', 'Ottawa', 'Toronto', 'Vancouver', 'Montreal'],
    ['Which country has the most people in the world?', 'India', 'China', 'USA', 'Indonesia'],
    ['What is the smallest country in the world?', 'Vatican City', 'Monaco', 'Malta', 'San Marino'],
    ['Which ocean is the deepest?', 'Pacific', 'Atlantic', 'Indian', 'Arctic'],
    ['What is the currency of the United Kingdom?', 'Pound sterling', 'Euro', 'Dollar', 'Franc'],
    ['Which language has the most native speakers?', 'Mandarin Chinese', 'English', 'Spanish', 'Hindi'],
    ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
    ['Which country is both an island and a continent?', 'Australia', 'Greenland', 'Madagascar', 'Japan'],
    ['In which country would you find Machu Picchu?', 'Peru', 'Mexico', 'Chile', 'Brazil'],
    ['What is the longest wall ever built?', 'Great Wall of China', 'Berlin Wall', 'Hadrians Wall', 'Wall of Babylon'],
    ['Which African country was never colonized by Europe?', 'Ethiopia', 'Kenya', 'Nigeria', 'Ghana'],
    ['What is the capital of New Zealand?', 'Wellington', 'Auckland', 'Christchurch', 'Queenstown'],
    ['Which sea is the saltiest in the world?', 'Dead Sea', 'Red Sea', 'Black Sea', 'Caspian Sea'],
    ['What is the largest desert in the world?', 'Antarctic Desert', 'Sahara', 'Arabian', 'Gobi'],
    ['Which country invented paper?', 'China', 'Egypt', 'Greece', 'India'],
    ['What is the capital of South Africa (judicial)?', 'Bloemfontein', 'Cape Town', 'Pretoria', 'Johannesburg'],
    ['Which mountain range separates Europe and Asia?', 'Ural', 'Alps', 'Andes', 'Rockies'],
    ['What is the most spoken language in South America?', 'Spanish', 'Portuguese', 'English', 'French'],
    ['Which country gifted the Statue of Liberty to the USA?', 'France', 'England', 'Italy', 'Spain'],
    ['What is the capital of Switzerland?', 'Bern', 'Zurich', 'Geneva', 'Basel']
  ];

  // ---------- Story problems (~70, age <= 12, built deterministically) ----------
  function buildStory() {
    const seen = new Set();
    let seed = 9091;
    const rand = mulberry(31337);
    const names = ['Mia', 'Leo', 'Zara', 'Aarav', 'Lily', 'Omar', 'Nina', 'Sam', 'Riya', 'Tom'];
    const things = ['stickers', 'marbles', 'cupcakes', 'crayons', 'seashells', 'cards', 'balloons', 'candies', 'books', 'cookies'];
    const out = [];
    function add(text, answer) {
      if (seen.has(text) || answer <= 0) return;
      seen.add(text);
      out.push(makeQ(text, answer, seed += 7919));
    }
    let guard = 0;
    while (out.length < 90 && guard++ < 5000) {
      const n1 = names[(rand() * names.length) | 0];
      let n2 = names[(rand() * names.length) | 0];
      if (n2 === n1) n2 = names[(names.indexOf(n2) + 1) % names.length];
      const th = things[(rand() * things.length) | 0];
      const kind = (rand() * 8) | 0;
      if (kind === 0) {
        const a = 3 + ((rand() * 18) | 0), b = 2 + ((rand() * 12) | 0);
        add(n1 + ' has ' + a + ' ' + th + ' and buys ' + b + ' more. How many ' + th + ' does ' + n1 + ' have now?', a + b);
      } else if (kind === 1) {
        const a = 8 + ((rand() * 18) | 0), b = 2 + ((rand() * 7) | 0);
        add(n1 + ' has ' + a + ' ' + th + ' and gives ' + b + ' to ' + n2 + '. How many ' + th + ' are left with ' + n1 + '?', a - b);
      } else if (kind === 2) {
        const a = 2 + ((rand() * 5) | 0), b = 3 + ((rand() * 7) | 0);
        add(n1 + ' packs ' + a + ' boxes with ' + b + ' ' + th + ' in each box. How many ' + th + ' is that in all?', a * b);
      } else if (kind === 3) {
        const a = 5 + ((rand() * 15) | 0), b = 4 + ((rand() * 12) | 0), c = 2 + ((rand() * 6) | 0);
        add(n1 + ' scored ' + a + ' points, then ' + b + ' more, then lost ' + c + '. How many points does ' + n1 + ' have now?', a + b - c);
      } else if (kind === 4) {
        const b = 2 + ((rand() * 4) | 0), each = 2 + ((rand() * 6) | 0), a = b * each;
        add(n1 + ' shares ' + a + ' ' + th + ' equally among ' + b + ' friends. How many ' + th + ' does each friend get?', each);
      } else if (kind === 6) {
        const packs = 2 + ((rand() * 5) | 0), each = 3 + ((rand() * 9) | 0);
        add(n1 + ' buys ' + packs + ' packs of ' + th + ' for ' + (packs * each) + ' coins in total. How many coins is one pack?', each);
      } else if (kind === 7) {
        const a = 3 + ((rand() * 5) | 0), b = 4 + ((rand() * 8) | 0), c = 2 + ((rand() * 6) | 0);
        add(n1 + ' has ' + a + ' boxes with ' + b + ' ' + th + ' each, then gives away ' + c + ' ' + th + '. How many ' + th + ' are left?', a * b - c);
      } else {
        const a = 10 + ((rand() * 20) | 0), b = 3 + ((rand() * 8) | 0);
        add('A basket holds ' + a + ' ' + th + '. ' + n1 + ' takes out ' + b + '. How many ' + th + ' are still in the basket?', a - b);
      }
    }
    return out;
  }

  window.FCG_SETS = [
    { id: 'mixed-math', title: 'Mixed Math', blurb: 'add, subtract & multiply', questions: buildMixedMath() },
    { id: 'science', title: 'Science', blurb: 'space, body, animals & more', questions: SCIENCE.map(e => qa.apply(null, e)) },
    { id: 'gk', title: 'General Knowledge', blurb: 'world, places & facts', questions: GK.map(e => qa.apply(null, e)) },
    { id: 'story', title: 'Story Problems', blurb: 'everyday math stories', questions: buildStory() }
  ];

  // the race pool: every set mixed together (science carries the most questions)
  window.FCG_raceSet = function () {
    return { id: 'mega-mix', title: 'Mega Mix', questions: window.FCG_SETS.flatMap(s => s.questions) };
  };

  // helper every game can use: a race-long shuffled order for a set, seeded by the host
  window.FCG_setOrder = function (set, seed) {
    return shuffle(set.questions.map((_, i) => i), mulberry(seed >>> 0));
  };
})();
