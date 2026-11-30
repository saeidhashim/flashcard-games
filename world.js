/* world.js — track, sky and scenery for Flashcard GP.
   buildWorld(scene) returns { curve, TRACK_W, tracker, tick }.
   The look matches the approved mock: dark asphalt, painted lines, kerbs,
   pine forest, white fences, purple mountains, ferris wheel, balloons, confetti. */
(function () {
  const R = 60;
  let NARROW_T = null; // PIRATE SHIP: road merges 3 lanes -> 1 lane through the ship, then back
  function hwAt(t) {
    const H = TRACK_W / 2;
    if (NARROW_T == null) return H;
    let d = Math.abs(t - NARROW_T); d = Math.min(d, 1 - d);
    const A = 0.026, B = 0.085, nrw = TRACK_W / 6 + 0.15;
    const k = Math.max(0, Math.min(1, (d - A) / (B - A)));
    return nrw + (H - nrw) * k * k * (3 - 2 * k);
  }
  let TRACK_W = 16; // per-track road width: three lanes everywhere except Cone Alley

  // ---------- the five circuits ----------
  // ctrl points: [x, z] in units of R, y absolute elevation.
  // mountains: [x, z, radius, height] in world units (skipped if on the road).
  // obstacles: [t, lateralFraction] tire stacks parked ON the road.
  // ---------- STARFALL SPEEDWAY geometry (world units): planet + circuit ----------
  const STAR = { cx: -110, cz: 55, cy: 14, pr: 44, rr: 80 }; // gas giant: centre, radius, road radius around it
  function starfallCtrl() {
    const pts = [
      [-30, -100, 6], [10, -102, 6], [50, -100, 6.5],                    // STARPORT 7: start straight
      [85, -92, 8], [115, -70, 10.5], [125, -35, 12.5], [110, -5, 14.5], [80, 10, 16.5], // NEON CITY: wide turn round the big tower, bridge out
      [52, -4, 17.5], [22, 12, 18.5], [12, 40, 19.5], [28, 68, 20], [62, 86, 20],        // ASTEROID PLAYGROUND: sweep round the Crystal Asteroid
      [20, 101, 19.5], [-15, 108, 19], [-50, 112, 18.5]                  // COSMIC WORMHOLE: straight through the gateway
    ];
    // SATURN RING RUN: a broad arc round the gas giant, road rolling gently
    [[75, 18], [100, 17.2], [125, 16.4], [150, 15.2], [175, 14], [200, 13], [225, 12.4], [245, 11.8]].forEach(a => {
      const r = a[0] * Math.PI / 180;
      pts.push([STAR.cx + Math.cos(r) * STAR.rr, STAR.cz + Math.sin(r) * STAR.rr, a[1]]);
    });
    pts.push([-138, -52, 11], [-120, -84, 10.5], [-92, -110, 9], [-62, -106, 7.5]); // ZERO-G STATION portal, FINAL STARFALL RUN home
    return pts.map(p => [p[0] / R, p[1] / R, p[2]]);
  }
  const TRACKS = {
    canyon: {
      id: 'canyon', name: 'CANDY CANYON', blurb: 'the sweetest climb', theme: 'candy',
      fog: 0xFFE0F0, ground: 0xFF9CCE,
      ctrl: [
        [0.00, -1.30, 0], [0.90, -1.20, 0.4], [1.50, -0.70, 2.5], [1.55, 0.05, 5.5],
        [1.10, 0.80, 9], [0.30, 1.20, 12], [-0.55, 1.00, 13], [-1.15, 0.45, 10],
        [-1.30, -0.25, 6.5], [-0.95, -0.85, 3.5], [-0.45, -1.15, 1]],
      mountains: [] // CANDY CANYON: no plain pyramids - giant soft-serve peaks instead (candy block)
    },
    twist: {
      id: 'twist', name: 'GLACIER PASS', blurb: 'icy hairpins, high pass', theme: 'ice',
      fog: 0xD9ECFB, ground: 0xEDF5FF,
      ctrl: [
        [0, -1.15, 0], [0.251, -1.124, 0.6], [0.496, -1.054, 1.6], [0.76, -0.979, 3],
        [1.11, -0.918, 4.4], [1.485, -0.756, 6], [1.601, -0.41, 7.7], [1.417, -0.044, 9.3],
        [1.212, 0.232, 10.8], [1.112, 0.482, 12.2], [1.094, 0.796, 13.5], [1.056, 1.201, 14.5],
        [0.815, 1.486, 15.3], [0.42, 1.451, 15.8], [0.079, 1.278, 16], [-0.186, 1.164, 15.9],
        [-0.437, 1.1, 15.6], [-0.73, 1.071, 14.9], [-1.12, 1.048, 14.1], [-1.464, 0.862, 12.9],
        [-1.502, 0.485, 11.6], [-1.327, 0.123, 10.2], [-1.183, -0.152, 8.6], [-1.086, -0.394, 7],
        [-0.97, -0.618, 5.3], [-0.811, -0.815, 3.8], [-0.614, -0.972, 2.3], [-0.387, -1.083, 1.1],
        [-0.141, -1.141, 0.2]],
      mountains: [] // GLACIER PASS: no pyramids - the horizon is a giant snow-pine forest (his call)
    },
    gauntlet: {
      id: 'gauntlet', name: 'JUNGLE GAUNTLET', blurb: 'long & wild', theme: 'forest',
      fog: 0xC9E8C2, ground: 0x2A9248,
      ctrl: [
        [0, -1.25, 0], [0.249, -1.228, 0.3], [0.499, -1.179, 0.7], [0.788, -1.152, 1.3],
        [1.124, -1.092, 1.9], [1.319, -0.847, 2.7], [1.303, -0.507, 3.4], [1.292, -0.223, 4.1],
        [1.398, 0.041, 4.9], [1.527, 0.356, 5.5], [1.425, 0.652, 6.2], [1.13, 0.823, 6.7],
        [0.885, 0.967, 7.2], [0.721, 1.198, 7.6], [0.525, 1.477, 7.8], [0.221, 1.552, 8],
        [-0.081, 1.394, 8], [-0.33, 1.248, 7.9], [-0.587, 1.189, 7.7], [-0.91, 1.176, 7.4],
        [-1.211, 1.046, 6.9], [-1.296, 0.729, 6.4], [-1.262, 0.408, 5.8], [-1.283, 0.145, 5.2],
        [-1.391, -0.122, 4.4], [-1.503, -0.445, 3.7], [-1.385, -0.734, 3], [-1.078, -0.886, 2.2],
        [-0.808, -0.993, 1.6], [-0.582, -1.109, 0.9], [-0.349, -1.2, 0.4]],
      mountains: [[-8, -60, 30, 20], [-60, 55, 26, 17], [65, 65, 24, 15]]
    },
    coaster: {
      id: 'coaster', name: 'VOLCANO RIDGE', blurb: 'big ups & lava downs', theme: 'volcano',
      fog: 0xE8B49A, ground: 0x55464A,
      ctrl: [
        [0.00, -1.20, 0], [0.75, -1.15, 3], [1.35, -0.85, 7], [1.55, -0.30, 11],
        [1.35, 0.30, 14], [0.85, 0.75, 15], [0.25, 1.05, 12], [-0.35, 1.15, 8],
        [-0.90, 0.95, 4], [-1.25, 0.55, 1], [-1.30, -0.05, 0], [-1.05, -0.65, 1],
        [-0.60, -1.05, 0]],
      mountains: [[5, 5, 40, 26], [-52, -40, 24, 15], [58, 52, 22, 14]]
    },
    kingdom: {
      id: 'kingdom', name: "CASTLE", blurb: 'castle, village & windmills', theme: 'kingdom',
      fog: 0xCFE8F4, ground: 0x6CC04A,
      ctrl: [
        [-0.55, -1.25, 0], [0.00, -1.28, 0], [0.60, -1.25, 0],
        [1.10, -1.10, 0.3], [1.45, -0.70, 0.8], [1.50, -0.25, 1.4],
        [1.35, 0.20, 2.2], [1.30, 0.55, 2.6],
        [1.15, 0.95, 2.2], [0.80, 1.22, 1.5], [0.30, 1.30, 1.0],
        [-0.30, 1.30, 1.0], [-0.90, 1.30, 1.0], [-1.40, 1.22, 0.9],
        [-1.62, 0.80, 0.6], [-1.58, 0.25, 0.3], [-1.35, -0.25, 0],
        [-1.45, -0.75, 0], [-1.15, -1.05, 0], [-0.85, -1.22, 0]],
      mountains: []
    },
    pirate: {
      id: 'pirate', name: 'PIRATE SHIP', blurb: 'ships, islands & pier roads', theme: 'pirate',
      fog: 0xC4ECF6, ground: 0x35B6DE,
      ctrl: [
        [-0.55, -1.25, 1.4], [0.00, -1.28, 1.4], [0.60, -1.25, 1.4],
        [1.10, -1.10, 1.4], [1.45, -0.70, 1.4], [1.50, -0.25, 1.4],
        [1.35, 0.20, 1.4], [1.30, 0.55, 1.4],
        [1.15, 0.95, 1.4], [0.667, 0.983, 1.40],
        [-0.082, 1.017, 1.40],
        [-0.514, 0.962, 2.40],
        [-0.925, 1.134, 4.00],
        [-1.200, 1.497, 5.80],
        [-1.258, 1.957, 7.60],
        [-1.074, 2.393, 9.00],
        [-0.689, 2.684, 9.50],
        [-0.200, 2.744, 9.50],
        [0.261, 2.548, 9.50],
        [0.568, 2.140, 9.50],
        [0.631, 1.624, 9.50],
        [0.423, 1.137, 9.50],
        [-0.008, 0.815, 9.00],
        [-0.552, 0.750, 8.00],
        [-1.083, 0.733, 4.50],
        [-1.62, 0.80, 1.4], [-1.58, 0.25, 1.4], [-1.35, -0.25, 1.4],
        [-1.45, -0.75, 1.4], [-1.15, -1.05, 1.4], [-0.85, -1.22, 1.4]],
      mountains: []
    },
    desert: {
      id: 'desert', name: 'DESERT DASH', blurb: 'red rocks & rolling dunes',
      fog: 0xF0C48C, ground: 0xE9C67F,
      ctrl: [
        [0.00, -1.30, 0], [0.55, -1.32, 0], [1.02, -1.24, 0.5],
        [1.36, -0.98, 1], [1.54, -0.62, 1.5],           // T1 fast right
        [1.44, -0.28, 2], [1.12, -0.40, 2.5],           // T2 hairpin left
        [0.90, -0.12, 3], [1.06, 0.26, 4],              // T3 right back out
        [1.32, 0.56, 5],                                 // T4 sweeping right
        [1.12, 0.92, 6], [0.62, 1.12, 7],               // T5 left onto back straight
        [0.08, 1.16, 8], [-0.44, 1.06, 7],              // back straight
        [-0.84, 0.82, 6], [-0.70, 0.46, 5],             // T6-T7 chicane
        [-1.06, 0.30, 4], [-1.36, 0.02, 3],             // T8 long left
        [-1.40, -0.38, 2], [-1.18, -0.72, 1],           // T9
        [-0.84, -0.96, 0.5], [-0.44, -1.16, 0]],        // T10 onto straight
      mesas: [[46, -40, 30, 22], [-52, -30, 22, 15], [58, 38, 26, 18], [-40, 55, 20, 13], [6, 66, 16, 10]]
    },
    night: {
      id: 'night', name: 'SINGAPORE', blurb: 'night street circuit',
      fog: 0x0A0E2A, ground: 0x14503C,
      // Singapore-style night street circuit: flat, walled, 12 real corner types.
      // start/finish straight at the bottom; T1 90L, T2 90R, T3 hairpin,
      // kink + 90R, long back straight, 90L, sling chicane, 90L, 90R,
      // Merlion hairpin, 90R, 90L, final 90L home.
      ctrl: [
        [-0.85, -1.32, 0], [-0.30, -1.32, 0], [0.30, -1.30, 0],
        [0.58, -1.26, 0], [0.62, -1.22, 0], [0.70, -1.00, 0],
        [0.74, -0.72, 0], [0.80, -0.50, 0], [1.02, -0.42, 0],
        [1.30, -0.40, 0], [1.50, -0.34, 0], [1.54, -0.10, 0],
        [1.36, 0.04, 0], [1.02, 0.08, 0], [0.78, 0.16, 0],
        [0.66, 0.34, 0], [0.60, 0.70, 0], [0.60, 1.10, 0],
        [0.56, 1.42, 0], [0.34, 1.56, 0], [0.05, 1.60, 0],
        [-0.18, 1.50, 0], [-0.34, 1.62, 0], [-0.52, 1.56, 0],
        [-0.75, 1.50, 0], [-0.92, 1.34, 0], [-0.96, 1.10, 0],
        [-0.98, 0.85, 0], [-1.02, 0.66, 0], [-1.24, 0.58, 0],
        [-1.44, 0.52, 0], [-1.50, 0.30, 0], [-1.34, 0.16, 0],
        [-1.05, 0.14, 0], [-0.80, 0.08, 0], [-0.66, -0.10, 0],
        [-0.60, -0.45, 0], [-0.62, -0.70, 0], [-0.85, -0.80, 0],
        [-1.10, -0.86, 0], [-1.28, -0.94, 0], [-1.34, -1.14, 0],
        [-1.30, -1.30, 0]],
      mountains: []
    },
    park: {
      id: 'park', name: 'BEACH BOARDWALK', blurb: 'coaster climbs & drops', theme: 'beach',
      fog: 0xACDDEA, ground: 0xE9CF8E,
      ctrl: [
        [0.00, -1.28, 0], [0.55, -1.30, 0.5], [1.05, -1.18, 2],
        [1.42, -0.88, 4.5], [1.58, -0.45, 8], [1.52, 0.02, 11],   // T1 fast right, steep climb
        [1.30, 0.42, 13], [0.95, 0.68, 14],                       // crest left
        [0.55, 0.80, 14], [0.25, 0.70, 13],                       // summit run
        [0.10, 0.42, 11], [0.28, 0.15, 9],                        // S-chicane down the hill
        [0.02, -0.05, 7], [-0.40, 0.02, 5],
        [-0.80, 0.25, 3], [-1.15, 0.55, 1.5],                     // west sweeper
        [-1.42, 0.25, 0.5], [-1.42, -0.20, 0],                    // tight west hairpin
        [-1.20, -0.62, 0], [-0.75, -0.95, 0], [-0.35, -1.15, 0]],
      mountains: []
    },
    dubai: {
      id: 'dubai', name: 'DUBAI GP', blurb: 'city of gold', theme: 'dubai',
      fog: 0xF2CE9E, ground: 0xCFB384,
      ctrl: [
        [0.00, -1.30, 0], [0.58, -1.31, 0], [1.05, -1.27, 0],     // main straight
        [1.36, -1.10, 0], [1.52, -0.80, 0.5],                     // T1 90R
        [1.54, -0.45, 1],                                          // short straight
        [1.42, -0.12, 1.5], [1.14, 0.04, 2],                      // T2 90L
        [0.84, 0.00, 2.5], [0.70, 0.24, 3],                       // T3 90R
        [0.80, 0.56, 3.5], [1.04, 0.80, 4],                       // T4 90L onto back straight
        [0.66, 1.06, 4.5], [0.18, 1.13, 5],                       // back straight
        [-0.32, 1.10, 4.5],
        [-0.78, 0.98, 4], [-1.12, 0.78, 3],                       // T7 90L
        [-1.27, 0.48, 2.5],
        [-1.31, 0.08, 2],                                          // left straight
        [-1.27, -0.32, 1.5], [-1.12, -0.64, 1],                   // T9 90R
        [-0.88, -0.84, 0.5], [-0.58, -0.78, 0],                   // T10 chicane right
        [-0.48, -1.06, 0], [-0.34, -1.22, 0]],                    // T11 left onto main straight
      mountains: []
    },
    rainbow: {
      id: 'rainbow', name: 'RAINBOW ROAD', blurb: 'over the clouds', theme: 'sky',
      fog: 0xBFE4FF, ground: 0xF4FAFF,
      ctrl: [
        [0.00, -1.30, 6], [0.60, -1.30, 6], [1.10, -1.12, 7],
        [1.42, -0.80, 8.5], [1.55, -0.40, 10], [1.45, 0.05, 11.5], // right climb
        [1.15, 0.40, 13], [0.78, 0.62, 14],                       // crest left
        [0.40, 0.72, 14], [0.10, 0.58, 13],                       // summit run
        [-0.05, 0.28, 11.5], [0.15, 0.02, 10],                    // switchback right
        [-0.20, -0.20, 8.5], [-0.65, -0.18, 7],                   // S left, descend
        [-1.10, -0.05, 6], [-1.38, -0.30, 5.5],                   // west sweep down
        [-1.35, -0.70, 5], [-1.00, -1.00, 5], [-0.55, -1.18, 5.5]],
      mountains: []
    },
    space: {
      id: 'space', name: 'STARFALL SPEEDWAY', blurb: 'a lap round a toy solar system', theme: 'space',
      fog: 0x120E2C, ground: 0x120E2C,
      ctrl: starfallCtrl(),
      mountains: []
    }
  };
  window.FCG_TRACKS = Object.keys(TRACKS).map(k => ({ id: k, name: TRACKS[k].name, blurb: TRACKS[k].blurb }));

  function buildWorld(scene, trackId) {
    const def = TRACKS[trackId] || TRACKS.canyon;
    NARROW_T = null; TRACK_W = def.id === 'worldcup' ? 18 : 16; // WORLD CUP is the widest track in the game
    const NIGHT = def.id === 'night';
    const DESERT = def.id === 'desert';
    const SKY = def.id === 'rainbow' || def.id === 'space'; // no ground clutter: they float over clouds / through space
    // re-theme palettes: the classic look stays the default; Singapore (night) and
    // desert keep their own dedicated styles below
    const THEMES = {
      ice: { id: 'ice', tree: 'pine', pineSnow: true,
        mtnA: 0xA9C6E6, mtnB: 0xC2D9F0, snow: 0xFFFFFF, rockA: 0x9FB9D8, rockB: 0x8EAAD0,
        embank: 0xAABFD6, pineT: 0x5E4A3A, pine1: 0x2E7D6E, pine2: 0x3E9A84, rockProp: 0xBCD2E8,
        hill1A: 0xE0EDFA, hill1B: 0xF2F9FF, hill2A: 0xD6E7F8, hill2B: 0xEAF4FF,
        patch: [0xDBEAF9, 0xE9F3FF, 0xD0E3F6], flower: [0xFFFFFF, 0xCFE8FF, 0xA9D6F8, 0xEAF7FF],
        bushA: 0xCBE0F2, bushB: 0xDDEEF9, fence: 0xFFFFFF, tire: [0x5AA7E8, 0xFFFFFF, 0x2F6FB8] },
      candy: { id: 'candy', tree: 'lolly',
        mtnA: 0xFF9FCB, mtnB: 0xFFB8D9, snow: 0xFFF6FB, rockA: 0xE88AB0, rockB: 0xD97BA2,
        embank: 0xB08A6A, pineT: 0x6B4A32, pine1: 0x1E7A4C, pine2: 0x2E9E60, rockProp: 0xFFB8D9,
        hill1A: 0xFF9CCE, hill1B: 0xFFB8DC, hill2A: 0xFF8FC4, hill2B: 0xFFC4E2,
        patch: [0xFFB3D9, 0xFFC9E6, 0xFF9FCB], flower: [0xFFFFFF, 0xFFD23F, 0x7BE0C3, 0xFF8A66],
        bushA: 0x9FE8CF, bushB: 0xB8F2DD, fence: 0xFFFFFF, tire: [0xFF6FA5, 0xFFFFFF, 0x7BE0C3],
        water: { tex: '#FFC2E4', falls: 0xFFD9F0, pool: 0xFFB8E2 } },
      pirate: { id: 'pirate', tree: 'kit',
        mtnA: 0x7FA66E, mtnB: 0x8FB87C, snow: 0xFFFFFF, rockA: 0xC9A66B, rockB: 0xB8955A,
        embank: 0x8B5A33, pineT: 0x6B4A32, pine1: 0x2E8A4A, pine2: 0x3E9E58, rockProp: 0xC9A66B,
        hill1A: 0xF3D58E, hill1B: 0xF8E0A0, hill2A: 0xE8C77C, hill2B: 0xF3D58E,
        patch: [0xF3D58E, 0xE8C77C, 0xF8E0A0], flower: [0xFFE08A, 0xFF8A66, 0xFFFFFF, 0xFF6FA5],
        bushA: 0x3E9E58, bushB: 0x4EB068, fence: 0xB98A5A, tire: [0x1B2A3A, 0xFFFFFF, 0xE23B3B] },
      kingdom: { id: 'kingdom', tree: 'kit',
        mtnA: 0x7FA66E, mtnB: 0x8FB87C, snow: 0xFFFFFF, rockA: 0x9AA0A8, rockB: 0x8A9098,
        embank: 0x7A5A3A, pineT: 0x6B4A32, pine1: 0x2E8A4A, pine2: 0x3E9E58, rockProp: 0x9AA0A8,
        hill1A: 0x6CC04A, hill1B: 0x7FD05A, hill2A: 0x62B642, hill2B: 0x74C650,
        patch: [0x62B642, 0x74C650, 0x58AA3C], flower: [0xFFE08A, 0xFF8A66, 0xFFFFFF, 0xFF6FA5],
        bushA: 0x3E9E58, bushB: 0x4EB068, fence: 0xB08A5A, tire: [0xE23B3B, 0xFFFFFF, 0x3E6FE2] },
      forest: { id: 'forest', tree: 'broadleaf',
        mtnA: 0x3E7A50, mtnB: 0x4E8A5E, snow: 0x9ED8A9, rockA: 0x5E7A5E, rockB: 0x506E52,
        embank: 0x6E5A44, pineT: 0x4A3626, pine1: 0x1E6A3C, pine2: 0x2A7A46, rockProp: 0x6E8A66,
        hill1A: 0x2F9E52, hill1B: 0x3CAE60, hill2A: 0x279048, hill2B: 0x46B868,
        patch: [0x279A4C, 0x33A858, 0x2FA050], flower: [0xFFE08A, 0xFF8A66, 0xFFFFFF, 0xFF6FA5],
        bushA: 0x1F8A44, bushB: 0x2A9E50, fence: 0x8A6A44, tire: [0x2FA050, 0xFFFFFF, 0x1E6A3C] },
      volcano: { id: 'volcano', tree: 'pine',
        mtnA: 0x4A3A44, mtnB: 0x5A4650, snow: 0xFF7A2A, rockA: 0x4A3A44, rockB: 0x3E3038,
        embank: 0x3A3038, pineT: 0x2A2226, pine1: 0x3E3440, pine2: 0x4A3E46, rockProp: 0x5A4A50,
        hill1A: 0x7A4A38, hill1B: 0x8A563E, hill2A: 0x6E4234, hill2B: 0x7E4E3C,
        patch: [0x5E463C, 0x6A4E40, 0x553E36], flower: [0xFF7A2A, 0xFFB84A, 0xE84A2A, 0xFFD23F],
        bushA: 0x4A3A36, bushB: 0x5A463E, fence: 0x3A3038, tire: [0xFF7A2A, 0x3A3038, 0xFFB84A] },
      space: { id: 'space', tree: 'crystal',
        mtnA: 0x5A4A9E, mtnB: 0x6E5AB8, snow: 0xE8E0FF, rockA: 0x5E4E9E, rockB: 0x4E4088,
        embank: 0x3E3670, pineT: 0x6B4A32, pine1: 0x1E7A4C, pine2: 0x2E9E60, rockProp: 0x7A6FB8,
        hill1A: 0x5A4EA8, hill1B: 0x6E60C0, hill2A: 0x51479E, hill2B: 0x7868C8,
        patch: [0x5A4EA8, 0x685ABA, 0x4E4494], flower: [0x7FE8FF, 0xC98FFF, 0xFFE08A, 0xFFFFFF],
        bushA: 0x6A5AB0, bushB: 0x7A6AC0, fence: 0xC9BFFF, tire: [0xC98FFF, 0xFFFFFF, 0x7FE8FF] },
      beach: { id: 'beach', tree: 'palm',
        mtnA: 0xE0B87A, mtnB: 0xEEC98E, snow: 0xFFF6E0, rockA: 0xD8B47E, rockB: 0xC9A76E,
        embank: 0xC9A76E, pineT: 0x6B4A32, pine1: 0x1E7A4C, pine2: 0x2E9E60, rockProp: 0xD8C09A,
        hill1A: 0xE8CE94, hill1B: 0xF0DCAC, hill2A: 0xDEC288, hill2B: 0xEAD4A0,
        patch: [0xE6CE9C, 0xEFDCB2, 0xDDC48A], flower: [0xFF8A66, 0xFFD23F, 0xFFFFFF, 0xFF6FA5],
        bushA: 0x7BC46E, bushB: 0x8FD47E, fence: 0xFFFFFF, tire: [0xFF8A66, 0xFFFFFF, 0x4FC8E8] },
      dubai: { id: 'dubai', tree: 'palm',
        mtnA: 0xD9B47E, mtnB: 0xE5C48C, snow: 0xFFE9C4, rockA: 0xC9A76E, rockB: 0xBC9860,
        embank: 0xB09A7A, pineT: 0x6B4A32, pine1: 0x1E7A4C, pine2: 0x2E9E60, rockProp: 0xC9B08A,
        hill1A: 0xE0CD9E, hill1B: 0xEBD9AE, hill2A: 0xD9C48F, hill2B: 0xE5D2A2,
        patch: [0xD9C89E, 0xE2D2AA, 0xCFC090], flower: [0xFF8A66, 0xFFD23F, 0xFFFFFF, 0xFF6FA5],
        bushA: 0x8FBE6E, bushB: 0x9FCC7E, fence: 0xFFFFFF, tire: [0xE8B84A, 0xFFFFFF, 0x4FC8E8] },
      sky: { id: 'sky', tree: 'broadleaf',
        mtnA: 0xD8ECFF, mtnB: 0xE8F4FF, snow: 0xFFFFFF, rockA: 0xC9D8EE, rockB: 0xB8CBE4,
        embank: 0xD8E8F8, pineT: 0x8A6A44, pine1: 0x3E9E60, pine2: 0x4EB86E, rockProp: 0xD8E8F8,
        hill1A: 0xEAF6FF, hill1B: 0xF4FAFF, hill2A: 0xDFF0FF, hill2B: 0xEDF8FF,
        patch: [0xE2F1FF, 0xEDF8FF, 0xD8ECFF], flower: [0xFF8AB8, 0xFFD23F, 0x7BE0C3, 0xFFFFFF],
        bushA: 0xE4F2FF, bushB: 0xF0F8FF, fence: 0xFFFFFF, tire: [0xFF8AB8, 0xFFFFFF, 0x7C83FD] },
      worldcup: { id: 'worldcup', tree: 'broadleaf',
        mtnA: 0x7BA3D9, mtnB: 0x8FB8E8, snow: 0xFFFFFF, rockA: 0x8F7A9E, rockB: 0x7B6A94,
        embank: 0x8F7A66, pineT: 0x6B4A32, pine1: 0x1E7A4C, pine2: 0x2E9E60, rockProp: 0xB9A9C9,
        hill1A: 0x35bd66, hill1B: 0x49d77c, hill2A: 0x3ecf6e, hill2B: 0x57dc86,
        patch: [0x35bd66, 0x49d77c, 0x3ecf6e], flower: [0xFF9DB8, 0xFFE08A, 0xffffff, 0x9BD8FF],
        bushA: 0x2FD67B, bushB: 0x3bbf6e, fence: 0xFFFFFF, tire: [0xFF5A6E, 0xFFFFFF, 0x9BD8FF] }
    };
    const THEME = (NIGHT || DESERT) ? null : (THEMES[def.theme] || null);
    const root = new THREE.Group(); scene.add(root);
    scene.fog = new THREE.Fog(def.fog, NIGHT ? 85 : (SKY ? 210 : 110), NIGHT ? 300 : (SKY ? 520 : 380));
    if (NIGHT) {
      root.add(new THREE.HemisphereLight(0x3A4C96, 0x0C1028, 0.8));
      root.add(new THREE.AmbientLight(0x35406E, 0.5));
      const moon = new THREE.DirectionalLight(0x9DB4FF, 0.45);
      moon.position.set(-50, 70, 40); root.add(moon);
    } else {
      root.add(new THREE.HemisphereLight(0xcfe6ff, 0x8a6fae, 0.9));
      root.add(new THREE.AmbientLight(0xffffff, 0.3));
      const sun = new THREE.DirectionalLight(0xfff0d0, 0.8);
      sun.position.set(40, 55, -55); root.add(sun);
    }

    const anim = []; // fns(dt, t)
    const startLamps = []; // gantry start-light lamp materials (world.startLights drives them)
    let worldSlowZones = null; // [{t0,t1,latC,latHW}] patches that slow the car (GLACIER PASS snow)
    const lavaDrops = []; // VOLCANO RIDGE falling lava drops (game.js reads positions for car hits)

    function circleTexture(draw) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      draw(cv.getContext('2d'));
      return new THREE.CanvasTexture(cv);
    }

    // ---------- sky ----------
    const PIRATE_PARTS = 6, PIRATE = THEME && THEME.id === 'pirate';
    const SPACE_SKY = THEME && THEME.id === 'space'; // COSMO ALLEY gets a starfield dome instead of a sunny sky
    if (!NIGHT && !SPACE_SKY) {
    const sunTex = circleTexture(ctx => {
      ctx.fillStyle = '#FFE9C4'; ctx.beginPath(); ctx.arc(128, 128, 120, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(90,60,110,.22)';
      for (let y = 16; y < 256; y += 18) for (let x = 16; x < 256; x += 18) {
        const dx = x - 128, dy = y - 128;
        if (dx * dx + dy * dy < 110 * 110) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
      }
    });
    const sunSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, fog: false }));
    sunSp.position.set(125, 48, -175); sunSp.scale.set(27, 27, 1); root.add(sunSp);
    }

    (function stars() {
      const n = NIGHT ? 750 : 500, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = 240 + Math.random() * 160, th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.42;
        pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        pos[i * 3 + 1] = 40 + r * Math.cos(ph) * 0.7;
        pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      root.add(new THREE.Points(g, new THREE.PointsMaterial(Object.assign({ color: 0xffffff, size: NIGHT ? 2.2 : 1.9, sizeAttenuation: true, transparent: true, opacity: NIGHT ? 0.95 : 0.75, fog: false }, SPACE_SKY ? { size: 2.4, alphaTest: 0.05, depthWrite: false, map: (function () { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'); const g = c.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })() } : {}))));
    })();

    const glowTex = circleTexture(ctx => {
      const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,240,210,.65)'); g.addColorStop(1, 'rgba(255,240,210,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    });
    if (!NIGHT && !SPACE_SKY) {
    const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, fog: false, depthWrite: false }));
    sunGlow.position.set(125, 48, -175); sunGlow.scale.set(140, 140, 1); root.add(sunGlow);
    }

    if (!NIGHT) {
    // mountain ring, snow on the tall peaks (flat-top mesas on desert); none on RAINBOW ROAD: horizon is clouds + balloons
    // none on GLACIER PASS either (his call: no white pyramids) - giant snow pines ring the horizon instead (ice block below)
    for (let i = 0; !SKY && !(THEME && (THEME.id === 'ice' || THEME.id === 'candy' || THEME.id === 'dubai' || THEME.id === 'beach' || THEME.id === 'pirate')) && i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + 0.2;
      const r = 215 + ((i * 37) % 60);
      const h = 26 + ((i * 53) % 38);
      const m = new THREE.Mesh(
        DESERT ? new THREE.CylinderGeometry(h * 0.52, h * 0.8, h, 8) : new THREE.ConeGeometry(h * 0.95, h, 5),
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xB45A3C : 0xC96F4A) : (THEME ? (i % 2 ? THEME.mtnA : THEME.mtnB) : (i % 2 ? 0x7B61B8 : 0x8F6FD1)), flatShading: true, roughness: 1 }));
      m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
      m.rotation.y = i; root.add(m);
      if (h > 36 && !DESERT) {
        const snow = new THREE.Mesh(new THREE.ConeGeometry(h * 0.30, h * 0.32, 5),
          new THREE.MeshStandardMaterial({ color: THEME ? THEME.snow : 0xFFF3FA, flatShading: true, roughness: 1 }));
        snow.position.set(Math.cos(a) * r, h - h * 0.16 - 2, Math.sin(a) * r);
        snow.rotation.y = i; root.add(snow);
      }
    }
    }

    function lowCloud(x, y, z, s) {
      const g = new THREE.Group();
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 });
      [[0, 0, 0, 3.2], [2.8, -0.4, 0.4, 2.2], [-2.7, -0.5, 0.2, 2.0], [0.8, 0.9, -0.4, 1.8]].forEach(p => {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(p[3], 0), m);
        b.position.set(p[0], p[1], p[2]); b.scale.y = 0.55; g.add(b);
      });
      g.position.set(x, y, z); g.scale.setScalar(s); root.add(g);
      const x0 = x, speed = 1.6 + (Math.abs(x0) % 3);
      anim.push((dt, t) => { g.position.x = ((x0 + t * speed + 220) % 440) - 220; });
    }
    if (!NIGHT && !SPACE_SKY) {
    lowCloud(-70, 34, -145, 1.6); lowCloud(40, 44, -170, 2.1); lowCloud(-20, 52, -120, 1.1); lowCloud(110, 27, -105, 1.3);
    lowCloud(-140, 40, -60, 1.8); lowCloud(90, 56, -140, 1.4); lowCloud(160, 38, -30, 1.7); lowCloud(-110, 48, 90, 1.5);
    lowCloud(30, 42, 130, 1.9); lowCloud(140, 50, 100, 1.2);
    }

    // ---------- ground ----------
    if (!SKY) {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 48),
      new THREE.MeshStandardMaterial({ color: def.ground, flatShading: true, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; root.add(ground);
    }

    // ---------- track spline from the selected circuit ----------
    const ctrl = def.ctrl.map(p => new THREE.Vector3(p[0] * R, p[2], p[1] * R));
    const curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.6);
    const TRACK_LEN = curve.getLength();
    // horizontal normal + slope for a curve sample
    function frameAt(t) {
      const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const hl2 = Math.hypot(tan.x, tan.z) || 1e-6;
      const nx = -tan.z / hl2, nz = tan.x / hl2;
      return { p: p, tan: tan, nx: nx, nz: nz, yaw: Math.atan2(tan.x, tan.z), pitch: Math.atan2(tan.y, hl2) };
    }

    // ---------- mountains the track twists around (per circuit) ----------
    (function () {
      const rockCols = DESERT ? [0xC96F4A, 0xB45A3C] : (THEME ? [THEME.rockA, THEME.rockB] : [0x8F7A9E, 0x7B6A94]);
      const snowM = new THREE.MeshStandardMaterial({ color: THEME ? THEME.snow : 0xFFF3FA, flatShading: true, roughness: 1 });
      // dense road samples: clearance is measured against the real ribbon, not just ctrl points
      const roadPts = [];
      for (let i = 0; i < 160; i++) roadPts.push(curve.getPointAt(i / 160));
      (def.mesas || []).forEach((m, mi) => {
        // flat-top red-rock butte
        const clear = roadPts.every(p => Math.hypot(p.x - m[0], p.z - m[1]) > m[2] + 14);
        if (!clear) return;
        const butte = new THREE.Mesh(new THREE.CylinderGeometry(m[2] * 0.62, m[2], m[3], 9),
          new THREE.MeshStandardMaterial({ color: rockCols[mi % 2], flatShading: true, roughness: 1 }));
        butte.position.set(m[0], m[3] / 2 - 1.5, m[1]); butte.rotation.y = mi * 0.9; root.add(butte);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(m[2] * 0.66, m[2] * 0.62, m[3] * 0.12, 9),
          new THREE.MeshStandardMaterial({ color: 0xD98A5B, flatShading: true, roughness: 1 }));
        cap.position.set(m[0], m[3] - m[3] * 0.06 - 1.5, m[1]); cap.rotation.y = mi * 0.9; root.add(cap);
      });
      (def.mountains || []).forEach((m, mi) => {
        const mx = m[0], mz = m[1], mr = m[2], mh = m[3];
        // never drop a mountain on the road (full base radius + margin)
        const clear = roadPts.every(p => Math.hypot(p.x - mx, p.z - mz) > mr + 14);
        if (!clear) return;
        const rock = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7),
          new THREE.MeshStandardMaterial({ color: rockCols[mi % 2], flatShading: true, roughness: 1 }));
        rock.position.set(mx, mh / 2 - 2, mz); rock.rotation.y = 0.7 + mi * 1.2; root.add(rock);
        // snowy peak
        const snow = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.30, mh * 0.34, 7), snowM);
        snow.position.set(mx, mh - mh * 0.17 - 2, mz); snow.rotation.y = 0.7 + mi * 1.2; root.add(snow);
      });
    })();

    // road ribbon + rocky embankment down to the ground
    (function buildRoad() {
      const N = 420, pos = [], idx = [], epos = [], eidx = [], uvs = [];
      let shipCut = -1; // PIRATE SHIP: no embankment where the road crosses the ship deck - the hull floats in the sea
      if (THEME && THEME.id === 'pirate') { let bd = 1e9; for (let q = 0; q <= 900; q++) { const pt = curve.getPointAt(q / 900), d = 1e9; if (d < bd) { bd = d; } } }
      for (let i = 0; i <= N; i++) {
        const f = frameAt(i / N), p = f.p, nx = f.nx, nz = f.nz;
        const hl = hwAt(i / N), eh = hl + 2.6;
        pos.push(p.x + nx * hl, p.y + 0.02, p.z + nz * hl, p.x - nx * hl, p.y + 0.02, p.z - nz * hl);
        const v = (i / N) * TRACK_LEN / 7;
        uvs.push(1, v, 0, v);
        // embankment: wider shelf under the road + skirts to the ground
        const ey = p.y - 0.55;
        epos.push(p.x + nx * eh, ey, p.z + nz * eh, p.x - nx * eh, ey, p.z - nz * eh,
                  p.x + nx * eh, -0.4, p.z + nz * eh, p.x - nx * eh, -0.4, p.z - nz * eh);
        if (i < N) {
          const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          const b = i * 4;
          if (!(THEME && THEME.id === 'pirate' && p.y > 2.0)) {
            // shelf top
            eidx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
            // skirts: left wall (v0->v2), right wall (v1->v3)
            if (!(THEME && THEME.id === 'pirate' && p.y > 2.0)) { // elevated pirate road: bridge deck on wooden piers, no solid wall
              eidx.push(b + 2, b + 6, b, b + 6, b + 4, b);
              eidx.push(b + 1, b + 7, b + 3, b + 1, b + 5, b + 7);
            }
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      let roadMat = new THREE.MeshStandardMaterial({ color: 0x3E4257, flatShading: true, roughness: 1, side: THREE.DoubleSide });
      if (NIGHT) {
        // Singapore street asphalt: speckle, patch repairs, tire wear on the racing line
        const at = circleTexture(ctx => {
          ctx.fillStyle = '#444963'; ctx.fillRect(0, 0, 256, 256);
          const rr = (function (s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(5150);
          for (let i = 0; i < 900; i++) {
            const g2 = 58 + Math.floor(rr() * 34);
            ctx.fillStyle = 'rgba(' + g2 + ',' + (g2 + 3) + ',' + (g2 + 16) + ',' + (0.25 + rr() * 0.4) + ')';
            ctx.fillRect(rr() * 256, rr() * 256, 1 + rr() * 2, 1 + rr() * 2);
          }
          // patch repairs
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = 'rgba(30,33,48,' + (0.12 + rr() * 0.15) + ')';
            ctx.fillRect(rr() * 220, rr() * 200, 20 + rr() * 36, 30 + rr() * 60);
          }
          // tire wear bands on the racing line
          [[70, 26], [186, 26]].forEach(b => {
            const grad = ctx.createLinearGradient(b[0] - b[1], 0, b[0] + b[1], 0);
            grad.addColorStop(0, 'rgba(22,25,38,0)');
            grad.addColorStop(0.5, 'rgba(22,25,38,0.34)');
            grad.addColorStop(1, 'rgba(22,25,38,0)');
            ctx.fillStyle = grad; ctx.fillRect(b[0] - b[1], 0, b[1] * 2, 256);
          });
        });
        at.wrapT = THREE.RepeatWrapping;
        at.wrapS = THREE.ClampToEdgeWrapping;
        roadMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, map: at, flatShading: true, roughness: 0.96, side: THREE.DoubleSide });
      }
      if (def.id === 'rainbow') {
        // the road IS the rainbow: soft longitudinal stripes with star sparkles
        const rt = circleTexture(ctx => {
          const cols = ['#FF4D5E', '#FFA62B', '#FFD60A', '#3ED97E', '#3E9BFF', '#5A5BF0', '#B96CFF'];
          const w = 256 / cols.length;
          cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(i * w), 0, Math.ceil(w) + 1, 256); });
          const rr = (function (s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(777);
          for (let i = 0; i < 60; i++) {
            ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + rr() * 0.4) + ')';
            const x = rr() * 256, y = rr() * 256, s = 1 + rr() * 2;
            ctx.fillRect(x, y, s, s);
          }
        });
        rt.wrapT = THREE.RepeatWrapping; rt.wrapS = THREE.ClampToEdgeWrapping;
        roadMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, map: rt, emissive: 0xFFFFFF, emissiveIntensity: 0.3, emissiveMap: rt, flatShading: true, roughness: 0.55, side: THREE.DoubleSide });
      }
      root.add(new THREE.Mesh(g, roadMat));
      if (def.id !== 'park' && def.id !== 'rainbow' && def.id !== 'worldcup' && def.id !== 'space') { // THEME PARK + WORLD CUP float on pillars, RAINBOW ROAD over clouds, GALAXY GP through space
      const eg = new THREE.BufferGeometry();
      eg.setAttribute('position', new THREE.Float32BufferAttribute(epos, 3));
      eg.setIndex(eidx); eg.computeVertexNormals();
      root.add(new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ color: THEME ? THEME.embank : 0x8F7A66, flatShading: true, roughness: 1, side: THREE.DoubleSide })));
      }
    })();

    // kerbs: continuous red-white segments, no gaps, following the elevation
    const kerbR = new THREE.MeshStandardMaterial({ color: (THEME && THEME.id === 'space') ? 0x54E8FF : 0xff5a6e, flatShading: true, roughness: 1 });
    const kerbW = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 });
    const KLEN = 1.62, KN = Math.ceil(TRACK_LEN / KLEN);
    const kerbG = NIGHT ? new THREE.BoxGeometry(1.4, 0.12, KLEN + 0.12) : new THREE.BoxGeometry(1.05, 0.2, KLEN + 0.12);
    for (let i = 0; def.id !== 'rainbow' && i < KN; i++) {
      const f = frameAt(i / KN), p = f.p, koff = hwAt(i / KN) + (NIGHT ? 0.72 : 0.55);
      [-1, 1].forEach(side => {
        const k = new THREE.Mesh(kerbG, (i % 2 === 0) ? kerbR : kerbW);
        k.position.set(p.x + f.nx * side * koff, p.y + 0.06, p.z + f.nz * side * koff);
        k.rotation.order = 'YXZ'; k.rotation.y = f.yaw; k.rotation.x = -f.pitch;
        root.add(k);
      });
    }

    // white edge lines
    (function () {
      const N = 340, pos = [], idx = [];
      [-1, 1].forEach(side => {
        const base = pos.length / 3;
        for (let i = 0; i <= N; i++) {
          const f = frameAt(i / N), p = f.p, nx = f.nx, nz = f.nz;
          const hw0 = hwAt(i / N), o1 = side * (hw0 - 0.55), o2 = side * (hw0 - 0.15);
          pos.push(p.x + nx * o1, p.y + 0.035, p.z + nz * o1, p.x + nx * o2, p.y + 0.035, p.z + nz * o2);
          if (i < N) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })));
    })();

    // lane lines: two dashed dividers on three-lane roads, single center dash on Cone Alley
    (function () {
      const DASH = 2.6, GAP = 3.4, HW = 0.17;
      const lanes = TRACK_W >= 12 ? [-TRACK_W / 6, TRACK_W / 6] : [0];
      const nD = Math.floor(TRACK_LEN / (DASH + GAP));
      const pos = [], idx = [];
      lanes.forEach(lat => {
        for (let i = 0; i < nD; i++) {
          const t0 = (i * (DASH + GAP)) / TRACK_LEN, t1 = (i * (DASH + GAP) + DASH) / TRACK_LEN;
          if (hwAt(t0) < TRACK_W / 2 - 0.01 || hwAt(t1) < TRACK_W / 2 - 0.01) continue;
          const f0 = frameAt(t0), f1 = frameAt(t1);
          const b = pos.length / 3;
          pos.push(
            f0.p.x + f0.nx * (lat + HW), f0.p.y + 0.045, f0.p.z + f0.nz * (lat + HW),
            f0.p.x + f0.nx * (lat - HW), f0.p.y + 0.045, f0.p.z + f0.nz * (lat - HW),
            f1.p.x + f1.nx * (lat + HW), f1.p.y + 0.045, f1.p.z + f1.nz * (lat + HW),
            f1.p.x + f1.nx * (lat - HW), f1.p.y + 0.045, f1.p.z + f1.nz * (lat - HW));
          idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })));
    })();

    // checkered start line
    const chkTex = (function () {
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 40;
      const ctx = cv.getContext('2d');
      for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#14171A' : '#fff'; ctx.fillRect(x * 10, y * 10, 10, 10);
      }
      const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; return t;
    })();
    const startP = curve.getPointAt(0), startTan = curve.getTangentAt(0);
    const startLine = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_W, 2.6), new THREE.MeshBasicMaterial({ map: chkTex }));
    startLine.rotation.x = -Math.PI / 2; startLine.rotation.z = -Math.atan2(startTan.x, startTan.z);
    startLine.position.set(startP.x, startP.y + 0.045, startP.z); root.add(startLine);

    // gantry
    (function () {
      const yaw = Math.atan2(startTan.x, startTan.z);
      const g = new THREE.Group();
      if (def.id === 'space') { // STARPORT ARCH: curved emissive launch arch with a digital countdown pod
        const R = 10.2, B = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
        const hull = new THREE.MeshStandardMaterial({ color: 0x2A2F5C, flatShading: true, roughness: 0.5 });
        const arch = new THREE.Mesh(new THREE.TorusGeometry(R, 1.35, 10, 48, Math.PI), hull); g.add(arch);
        const trimC = new THREE.Mesh(new THREE.TorusGeometry(R - 1.6, 0.2, 8, 48, Math.PI), B(0x54E8FF)); g.add(trimC);
        const trimM = new THREE.Mesh(new THREE.TorusGeometry(R + 1.6, 0.18, 8, 48, Math.PI), B(0xFF5AD0)); g.add(trimM);
        [-R, R].forEach(x => {
          const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.3, 1.6, 10), hull); pl.position.set(x, 0.8, 0); g.add(pl);
          const st = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.18, 10), B(0x54E8FF)); st.position.set(x, 1.5, 0); g.add(st);
          const bc = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), B(0xFFE066)); bc.position.set(x, 2.2, 0); g.add(bc);
        });
        // curved name text running along the arch itself (polar-mapped band on both faces)
        const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 176; const c = cv.getContext('2d');
        c.clearRect(0, 0, 2048, 176); c.textAlign = 'center'; c.textBaseline = 'middle';
        let fs = 130; c.font = '900 ' + fs + 'px "Archivo Black", sans-serif'; while (c.measureText('STARFALL SPEEDWAY').width > 1900) { fs -= 4; c.font = '900 ' + fs + 'px "Archivo Black", sans-serif'; }
        c.shadowColor = '#54E8FF'; c.shadowBlur = 18; c.fillStyle = '#FFFFFF'; c.fillText('STARFALL SPEEDWAY', 1024, 92);
        const tex = new THREE.CanvasTexture(cv); const ts = 0.38, tl = Math.PI - 0.76;
        const bg = new THREE.RingGeometry(R - 1.05, R + 1.05, 72, 1, ts, tl), up = bg.attributes.uv, pp = bg.attributes.position;
        for (let i = 0; i < pp.count; i++) { const th = Math.atan2(pp.getY(i), pp.getX(i)), rr = Math.hypot(pp.getX(i), pp.getY(i)); up.setXY(i, 1 - (th - ts) / tl, (rr - (R - 1.05)) / 2.1); }
        const bm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
        const f1 = new THREE.Mesh(bg, bm); f1.position.z = 1.38; g.add(f1);
        const f2 = new THREE.Mesh(bg, bm); f2.rotation.y = Math.PI; f2.position.z = -1.38; g.add(f2);
        // countdown lamp row: dark pill with 5 big lamps (lit red through the countdown, green at GO)
        const strip = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.1, 0.9), new THREE.MeshStandardMaterial({ color: 0x10143A, flatShading: true })); strip.position.set(0, 7.6, 0); g.add(strip);
        for (let i = 0; i < 5; i++) {
          const lampM = new THREE.MeshBasicMaterial({ color: 0x2A2D33 });
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.18, 14), lampM);
          lamp.rotation.x = Math.PI / 2; lamp.position.set(-2.3 + i * 1.15, 7.6, 0.48); g.add(lamp);
          const lamp2 = lamp.clone(); lamp2.rotation.x = -Math.PI / 2; lamp2.position.z = -0.48; g.add(lamp2);
          startLamps.push(lampM);
        }
        [-1, 1].forEach(sd => { const rim = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.12, 0.12), B(0x54E8FF)); rim.position.set(0, 6.98, 0.5 * sd); g.add(rim); });
        g.position.set(startP.x, startP.y, startP.z); g.rotation.y = yaw; root.add(g);
        return;
      }
      const KING = def.id === 'kingdom', PIR = def.id === 'pirate';
      const poleM = new THREE.MeshStandardMaterial({ color: PIR ? 0x6B4524 : 0x14171A, flatShading: true });
      const poleG = PIR ? new THREE.CylinderGeometry(0.42, 0.55, 9.6, 7) : new THREE.CylinderGeometry(0.28, 0.28, 7, 8);
      [-TRACK_W / 2 - 1.4, TRACK_W / 2 + 1.4].forEach(off => {
        const p = new THREE.Mesh(poleG, poleM); p.position.set(off, PIR ? 4.8 : 3.5, 0); g.add(p);
        if (PIR) { // ship-mast details: rope coils and a crow's nest ring
          const ropeM = new THREE.MeshStandardMaterial({ color: 0xD9BD84, flatShading: true });
          [1.2, 1.9, 2.6].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.11, 5, 10), ropeM); r.rotation.x = Math.PI / 2; r.position.set(off, y, 0); g.add(r); });
          const nest = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.75, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0x5A3A1E, flatShading: true })); nest.position.set(off, 9.0, 0); g.add(nest);
        }
      });
      if (PIR) { // wooden yard-arm across the masts, sign hangs from it on ropes
        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, TRACK_W + 6.4, 7), poleM); yard.rotation.z = Math.PI / 2; yard.position.y = 8.6; g.add(yard);
        const ropeM2 = new THREE.MeshStandardMaterial({ color: 0xD9BD84, flatShading: true });
        [-1, 1].forEach(sd => [0.38, 0.62].forEach(k => { const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 5), ropeM2); rp.position.set(sd * (TRACK_W / 2 + 1.5) * (k > 0.5 ? 0.86 : 1.0), 7.8, 0); g.add(rp); }));
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ color: 0x14171A, side: THREE.DoubleSide })); fl.position.set(-TRACK_W / 2 - 1.4 + 1.5, 9.4, 0); g.add(fl);
        root.userData.gantry = g;
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 4.6, 1.7, 0.9),
        new THREE.MeshStandardMaterial({ color: (KING || PIR) ? 0x7A4E2E : 0xFFE9A8, flatShading: true }));
      beam.position.y = 7; g.add(beam);
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128;
      const ctx = cv.getContext('2d'); ctx.fillStyle = PIR ? '#7A4E2E' : KING ? '#A8232F' : '#FFE9A8'; ctx.fillRect(0, 0, 1024, 128);
      if (PIR) { for (let q = 0; q < 128; q += 32) { ctx.fillStyle = q % 64 ? '#6B4524' : '#8A5C36'; ctx.fillRect(0, q, 1024, 31); ctx.fillStyle = '#3E2812'; ctx.fillRect(0, q + 31, 1024, 2); } for (let q = 0; q < 1024; q += 256) { ctx.fillStyle = '#C9C9C9'; ctx.beginPath(); ctx.arc(24 + q, 20, 7, 0, 7); ctx.arc(24 + q, 108, 7, 0, 7); ctx.fill(); } }
      if (KING || PIR) { ctx.strokeStyle = PIR ? '#D9BD84' : '#FFD23F'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 1008, 112); }
      ctx.font = (KING ? 90 : 84) + 'px "Archivo Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = (KING || PIR) ? (PIR ? '#FFF1C9' : '#FFE9A8') : '#14171A'; ctx.fillText(PIR ? 'PIRATE SHIP' : KING ? "CASTLE" : 'FLASHCARD GP', 512, 70);
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_W + 4.2, 1.45),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      ban.position.set(0, 7, 0.48); g.add(ban);
      const ban2 = ban.clone(); ban2.rotation.y = Math.PI; ban2.position.z = -0.48; g.add(ban2);
      // F1 start lights: 5 pods under the beam, lit red through the countdown, green at GO
      const podM = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true });
      for (let i = 0; i < 5; i++) {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.56), podM);
        pod.position.set(-2 + i, 5.62, 0); g.add(pod);
        const lampM = new THREE.MeshBasicMaterial({ color: 0x2A2D33 });
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 10), lampM);
        lamp.rotation.x = Math.PI / 2; lamp.position.set(-2 + i, 5.62, 0.3); g.add(lamp);
        const lamp2 = lamp.clone(); lamp2.rotation.x = -Math.PI / 2; lamp2.position.z = -0.3; g.add(lamp2);
        startLamps.push(lampM);
      }
      g.position.set(startP.x, startP.y, startP.z); g.rotation.y = yaw; root.add(g);
    })();

    // ---------- corner kerbs: red/white apex slabs for racing-line readability ----------
    (function () {
      if (NIGHT || SKY) return; // night has barrier walls; rainbow floats clean
      const N2 = 420, hl = TRACK_W / 2;
      const slabs = [];
      let run = [];
      const flush = () => { if (run.length >= 4) slabs.push.apply(slabs, run); run = []; };
      for (let i = 0; i < N2; i++) {
        const a = frameAt(i / N2), b = frameAt(((i + 1) % N2) / N2);
        const cross = a.tan.x * b.tan.z - a.tan.z * b.tan.x; // >0: curving toward +normal side
        if (Math.abs(cross) > 0.055) {
          const side = cross > 0 ? 1 : -1;
          if (run.length && run[run.length - 1].side !== side) flush(); // chicane flick: don't mix sides in one run
          run.push({ i: i, side: side });
        } else flush();
      }
      flush();
      if (!slabs.length) return;
      // smooth apex kerb ribbons hugging the road edge: red/white quads following the curve
      const pos = [], col = [], idx = [];
      const RED = new THREE.Color(0xE23B3B), WHT = new THREE.Color(0xF5F5F2);
      const runs = [];
      let cur = [];
      slabs.forEach((s, k) => {
        if (cur.length && (cur[cur.length - 1].side !== s.side || s.i !== cur[cur.length - 1].i + 1)) { runs.push(cur); cur = []; }
        cur.push(s);
      });
      if (cur.length) runs.push(cur);
      runs.forEach(r => {
        for (let k = 1; k < r.length; k++) {
          const f0 = frameAt(r[k - 1].i / N2), f1 = frameAt(r[k].i / N2);
          const side = r[k].side, o1 = side * (hl - 1.15), o2 = side * (hl - 0.05);
          const base = pos.length / 3;
          pos.push(f0.p.x + f0.nx * o1, f0.p.y + 0.045, f0.p.z + f0.nz * o1,
                   f0.p.x + f0.nx * o2, f0.p.y + 0.045, f0.p.z + f0.nz * o2,
                   f1.p.x + f1.nx * o1, f1.p.y + 0.045, f1.p.z + f1.nz * o1,
                   f1.p.x + f1.nx * o2, f1.p.y + 0.045, f1.p.z + f1.nz * o2);
          idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
          const c = (k % 2 === 0) ? RED : WHT;
          for (let v = 0; v < 4; v++) col.push(c.r, c.g, c.b);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx); g.computeVertexNormals();
      root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, side: THREE.DoubleSide })));
    })();

    // ---------- flag marshal waving the checkered flag at the finish ----------
    (function () {
      const f = frameAt(0.012);
      const bx = f.p.x + f.nx * (TRACK_W / 2 + 2.6), bz = f.p.z + f.nz * (TRACK_W / 2 + 2.6);
      const g = new THREE.Group();
      const plat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 1.7), new THREE.MeshStandardMaterial({ color: 0x2A2F3A, flatShading: true }));
      plat.position.y = 0.45; g.add(plat);
      const bodyM = new THREE.MeshStandardMaterial({ color: 0xFF8A3C, flatShading: true });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.95, 8), bodyM);
      body.position.y = 1.38; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: 0xF2C99B, flatShading: true }));
      head.position.y = 2.05; g.add(head);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
      helmet.position.y = 2.1; g.add(helmet);
      const armPivot = new THREE.Group(); armPivot.position.set(0.3, 1.78, 0); g.add(armPivot);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.14), bodyM);
      arm.position.y = 0.3; armPivot.add(arm);
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 48;
      const c2 = cv.getContext('2d');
      for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) { c2.fillStyle = (x + y) % 2 ? '#14171A' : '#fff'; c2.fillRect(x * 8, y * 8, 8, 8); }
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
      flag.position.set(0.45, 0.78, 0); armPivot.add(flag);
      g.position.set(bx, f.p.y, bz);
      g.rotation.y = Math.atan2(f.p.x - bx, f.p.z - bz);
      root.add(g);
      anim.push((dt, t) => { armPivot.rotation.z = 0.55 + Math.sin(t * 5.2) * 0.45; });
    })();

    // ---------- flora & props ----------
    const samples = [];
    for (let i = 0; i < 60; i++) samples.push(curve.getPointAt(i / 60));
    function farFromTrack(x, z, d) {
      return samples.every(p => (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) > d * d);
    }
    function pine(x, z, s) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.4, 6),
        new THREE.MeshStandardMaterial({ color: THEME ? THEME.pineT : 0x6B4A32, flatShading: true }));
      trunk.position.y = 0.7; g.add(trunk);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.0, 7),
        new THREE.MeshStandardMaterial({ color: THEME ? THEME.pine1 : 0x1E7A4C, flatShading: true })); c1.position.y = 3.0; g.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.4, 7),
        new THREE.MeshStandardMaterial({ color: THEME ? THEME.pine2 : 0x2E9E60, flatShading: true })); c2.position.y = 4.6; g.add(c2);
      if (THEME && THEME.pineSnow) {
        const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.4, 7),
          new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true })); c3.position.y = 5.7; g.add(c3);
      }
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.7; root.add(g);
    }
    function rock(x, z, s) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: DESERT ? 0xC98A62 : (THEME ? THEME.rockProp : 0xB9A9C9), flatShading: true }));
      r.position.set(x, 0.5 * s, z); r.scale.set(s, s * 0.7, s); r.rotation.y = x; root.add(r);
    }
    function cactus(x, z, s) {
      const g = new THREE.Group();
      const cm = new THREE.MeshStandardMaterial({ color: 0x3E8E4F, flatShading: true, roughness: 1 });
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 4.2, 7), cm); col.position.y = 2.1; g.add(col);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 5), cm); cap.position.y = 4.2; g.add(cap);
      [-1, 1].forEach(sd => {
        const arm = new THREE.Group();
        const out = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 1.3, 6), cm); out.rotation.z = sd * Math.PI / 2; out.position.x = sd * 0.65; arm.add(out);
        const up = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.5, 6), cm); up.position.set(sd * 1.25, 0.7, 0); arm.add(up);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), cm); tip.position.set(sd * 1.25, 1.45, 0); arm.add(tip);
        arm.position.y = sd > 0 ? 2.6 : 1.9; g.add(arm);
      });
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 2.3; root.add(g);
    }
    // themed trees: what fills the forest belts and roadside depends on the track theme
    function lolly(x, z, s) {
      const cols = [0xFF6FA5, 0x7BE0C3, 0xFFD23F, 0x9BD8FF, 0xC9B8EF, 0xFF8A66];
      const col = cols[Math.abs(Math.round(x * 7 + z * 13)) % 6];
      const g = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.6, 7),
        new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
      stick.position.y = 1.8; g.add(stick);
      const head = new THREE.Mesh(new THREE.SphereGeometry(1.55, 10, 8),
        new THREE.MeshStandardMaterial({ color: col, flatShading: true }));
      head.position.y = 4.3; g.add(head);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.5, 7, 6),
        new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
      shine.position.set(-0.55, 4.9, 0.9); g.add(shine);
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.7; root.add(g);
    }
    function broadleaf(x, z, s) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 2.6, 7),
        new THREE.MeshStandardMaterial({ color: 0x4A3626, flatShading: true }));
      trunk.position.y = 1.3; g.add(trunk);
      const greens = [0x1E6A3C, 0x2A7A46, 0x3A8A52];
      [[0, 3.6, 0, 2.3], [1.2, 2.9, 0.4, 1.5], [-1.1, 3.0, -0.3, 1.4]].forEach((c, ci) => {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(c[3], 0),
          new THREE.MeshStandardMaterial({ color: greens[ci % 3], flatShading: true }));
        m.position.set(c[0], c[1], c[2]); g.add(m);
      });
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.7; root.add(g);
    }
    function crystal(x, z, s) {
      const g = new THREE.Group();
      const cols = [0x7FE8FF, 0xC98FFF, 0x9FB8FF];
      const n = 2 + (Math.abs(Math.round(x + z)) % 2);
      for (let i = 0; i < n; i++) {
        const h = 1.6 + ((i * 1.3 + Math.abs(x)) % 1.6);
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 + i * 0.14, 0),
          new THREE.MeshStandardMaterial({ color: cols[i % 3], emissive: cols[i % 3], emissiveIntensity: 0.45, flatShading: true, transparent: true, opacity: 0.92 }));
        m.position.set((i - (n - 1) / 2) * 0.9, h * 0.55, (i % 2) * 0.5 - 0.25);
        m.scale.y = h; m.rotation.y = i * 0.8 + x; g.add(m);
      }
      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0),
        new THREE.MeshStandardMaterial({ color: 0x4E4088, flatShading: true }));
      base.position.y = 0.25; base.scale.y = 0.5; g.add(base);
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.7; root.add(g);
    }
    function palm(x, z, s) {
      const g = new THREE.Group();
      const tm = new THREE.MeshStandardMaterial({ color: 0xB08954, flatShading: true });
      let px = 0;
      for (let i = 0; i < 3; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.2 - i * 0.03, 0.24 - i * 0.03, 1.6, 7), tm);
        seg.position.set(px, 0.8 + i * 1.45, 0); seg.rotation.z = -0.09 * (i + 1); px -= 0.14 * (i + 1); g.add(seg);
      }
      const fm = new THREE.MeshStandardMaterial({ color: 0x3E9E5C, flatShading: true, side: THREE.DoubleSide });
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const fr = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.9, 4), fm);
        fr.position.set(px + Math.cos(a) * 1.2, 5.15, Math.sin(a) * 1.2);
        fr.rotation.z = Math.cos(a) * 2.0; fr.rotation.x = -Math.sin(a) * 2.0;
        fr.scale.set(1, 1, 0.28); g.add(fr);
      }
      const cn = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 6),
        new THREE.MeshStandardMaterial({ color: 0x6B4A32, flatShading: true }));
      cn.position.set(px, 4.75, 0.3); g.add(cn);
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.7; root.add(g);
    }
    function tree(x, z, s) {
      if (THEME && THEME.tree === 'kit') return; // CASTLE places Kenney trees itself
      if (!THEME) return pine(x, z, s);
      if (THEME.tree === 'lolly') return lolly(x, z, s);
      if (THEME.tree === 'broadleaf') return broadleaf(x, z, s);
      if (THEME.tree === 'crystal') return crystal(x, z, s);
      if (THEME.tree === 'palm') return palm(x, z, s);
      return pine(x, z, s); // ice (snow-capped via pineSnow) & volcano (charred via palette)
    }
    if (DESERT) {
      // extra saguaro stands
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * Math.PI * 2 + 0.19, r = 95 + ((i * 41) % 85);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (farFromTrack(x, z, TRACK_W / 2 + 5)) cactus(x, z, 0.9 + (i % 4) * 0.35);
      }
      // rolling dunes: soft sand bumps away from the road
      const duneM = new THREE.MeshStandardMaterial({ color: 0xDFB472, flatShading: true, roughness: 1 });
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * Math.PI * 2 + 0.53, r = 80 + ((i * 53) % 110);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!farFromTrack(x, z, TRACK_W / 2 + 12)) continue;
        const d = new THREE.Mesh(new THREE.SphereGeometry(14 + (i % 3) * 7, 8, 5), duneM);
        d.position.set(x, -3.5, z); d.scale.y = 0.32; d.rotation.y = i; root.add(d);
      }
      // red-rock arch over the road mid-lap
      (function () {
        const f = frameAt(0.45);
        const am = new THREE.MeshStandardMaterial({ color: 0xC96F4A, flatShading: true, roughness: 1 });
        const arch = new THREE.Group();
        [-1, 1].forEach(sd => {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9.5, 2.2), am);
          pil.position.set(sd * (TRACK_W / 2 + 2.6), 4.75 - f.p.y * 0, 0); arch.add(pil);
          const foot = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.6, 3.0), am);
          foot.position.set(sd * (TRACK_W / 2 + 2.6), 0.8, 0); arch.add(foot);
        });
        const lin = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 10.5, 2.2, 2.6), am);
        lin.position.y = 10.4; arch.add(lin);
        const lin2 = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 6.5, 1.5, 2.2),
          new THREE.MeshStandardMaterial({ color: 0xD98A5B, flatShading: true, roughness: 1 }));
        lin2.position.y = 8.9; arch.add(lin2);
        arch.position.set(f.p.x, f.p.y, f.p.z); arch.rotation.y = f.yaw; root.add(arch);
      })();
    }

    // ---------- themed extras ----------
    if (THEME && THEME.id === 'sky') {
      const SKY_R = (function (s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(909);
      // drifting cloud clusters: a sea below the road + fluffy puffs floating around the map
      const cloudM = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true, roughness: 1 });
      const clouds = [];
      function cloudCluster(x, y, z, big) {
        const cl = new THREE.Group();
        const n = 3 + Math.floor(SKY_R() * 3);
        for (let k = 0; k < n; k++) {
          const r = (2.2 + SKY_R() * 2.6) * (big ? 1.1 : 1);
          const s = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), cloudM);
          s.position.set((SKY_R() - 0.5) * 6 * (big ? 1.7 : 1), (SKY_R() - 0.5) * 1.6, (SKY_R() - 0.5) * 5 * (big ? 1.7 : 1));
          s.scale.y = 0.6; cl.add(s);
        }
        cl.position.set(x, y, z);
        root.add(cl); clouds.push({ g: cl, v: 0.4 + SKY_R() * 0.7, y: y, ph: SKY_R() * 6, bob: big });
      }
      for (let i = 0; i < 34; i++) cloudCluster((SKY_R() - 0.5) * 340, -1.5 - SKY_R() * 5, (SKY_R() - 0.5) * 340, false);
      // puffs floating around the map itself, hugging the ribbon's edges
      for (let i = 0; i < 12; i++) {
        const fp = frameAt(i / 12);
        const sd = SKY_R() < 0.5 ? -1 : 1, dd = 21 + SKY_R() * 30;
        cloudCluster(fp.p.x + fp.nx * sd * dd, fp.p.y - 4.5 + SKY_R() * 4, fp.p.z + fp.nz * sd * dd, true);
      }
      anim.push((dt, t) => {
        clouds.forEach(c => {
          c.g.position.x += dt * c.v * (c.bob ? 0.35 : 1);
          if (c.g.position.x > 190) c.g.position.x = -190;
          if (c.bob) c.g.position.y = c.y + Math.sin(t * 0.45 + c.ph) * 0.8;
        });
      });


      // hot air balloons
      const balCols = [0xFF6B7A, 0xFFB84A, 0x5AB0FF, 0xC98FFF, 0x5EE6AC];
      const bals = [];
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Group();
        const env = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8),
          new THREE.MeshStandardMaterial({ color: balCols[i], flatShading: true, roughness: 0.8 }));
        env.scale.y = 1.15; b.add(env);
        const bas = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1),
          new THREE.MeshStandardMaterial({ color: 0x8A6A44, flatShading: true, roughness: 1 }));
        bas.position.y = -3.1; b.add(bas);
        [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(rp => {
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 4),
            new THREE.MeshStandardMaterial({ color: 0xE8E2D2, flatShading: true, roughness: 1 }));
          rope.position.set(rp[0] * 0.8, -1.6, rp[1] * 0.8); b.add(rope);
        });
        const ang = SKY_R() * Math.PI * 2, d = 55 + SKY_R() * 110;
        b.position.set(Math.cos(ang) * d, 16 + SKY_R() * 14, Math.sin(ang) * d);
        root.add(b); bals.push({ g: b, y: b.position.y, ph: SKY_R() * 6, v: 0.5 + SKY_R() * 0.5 });
      }
      anim.push((dt, t) => { bals.forEach(o => { o.g.position.y = o.y + Math.sin(t * 0.4 + o.ph) * 1.4; o.g.rotation.y += dt * 0.08 * o.v; }); });

      // big rainbow arch over the start/finish straight
      (function () {
        const f = frameAt(0.045);
        const cols = [0xFF6B7A, 0xFFB84A, 0xFFE066, 0x5EE6AC, 0x5AB0FF, 0x7C83FD, 0xC98FFF];
        const arch = new THREE.Group();
        cols.forEach((c, i) => {
          const t = new THREE.Mesh(new THREE.TorusGeometry(21 - i * 1.5, 0.72, 6, 40, Math.PI),
            new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.6 }));
          arch.add(t);
        });
        arch.position.set(f.p.x, f.p.y - 0.5, f.p.z);
        arch.rotation.y = f.yaw; // torus spans its local x, which lands across the road at this yaw
        root.add(arch);
        // its feet land on two clouds
        [-1, 1].forEach(sd => {
          const fc = new THREE.Mesh(new THREE.SphereGeometry(3.4, 8, 6), cloudM);
          fc.scale.y = 0.65;
          fc.position.set(f.p.x + f.nx * sd * 21, f.p.y - 1.2, f.p.z + f.nz * sd * 21);
          root.add(fc);
        });
      })();

      // soft sun with glow
      (function () {
        const sun = new THREE.Mesh(new THREE.CircleGeometry(11, 24), new THREE.MeshBasicMaterial({ color: 0xFFF4C9 }));
        sun.position.set(-150, 95, -170); sun.lookAt(0, 8, 0); root.add(sun);
        const cv = document.createElement('canvas'); cv.width = cv.height = 128;
        const ctx = cv.getContext('2d');
        const grd = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
        grd.addColorStop(0, 'rgba(255,244,201,.85)'); grd.addColorStop(1, 'rgba(255,244,201,0)');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, 128, 128);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0.9 }));
        gl.position.copy(sun.position); gl.scale.set(70, 70, 1); root.add(gl);
      })();
    }
    // SF-BEGIN-CORE
    if (SPACE_SKY) {
      // ===== STARFALL SPEEDWAY: a toy solar system. Zones: STARPORT 7 > NEON CITY > ASTEROID PLAYGROUND > WORMHOLE > SATURN RING RUN > ZERO-G STATION > FINAL STARFALL RUN =====
      const DOT = (function () { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'); const g = c.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })();
      const SR = (function (s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(7077);
      const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.65 }, o || {}));
      const emis = (c, k) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k == null ? 0.9 : k, flatShading: true, roughness: 0.4 });
      const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
      const mk = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; };
      const put = (g, x, y, z, ry) => { g.position.set(x, y, z); if (ry) g.rotation.y = ry; root.add(g); return g; };
      // t of the road sample closest to a world (x,z)
      const tNear = (x, z) => { let bt = 0, bd = 1e9; for (let i = 0; i < 800; i++) { const p = curve.getPointAt(i / 800), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; bt = i / 800; } } return bt; };
      // point beside the road: off along the normal (+ = left of travel), dy above the deck
      const beside = (t, off, dy) => { const f = frameAt(t); return { x: f.p.x + f.nx * off, y: f.p.y + (dy || 0), z: f.p.z + f.nz * off, f: f }; };
      const beam = (a, b, w, m) => { const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); const o = new THREE.Mesh(new THREE.BoxGeometry(w, w, len), m); o.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); o.lookAt(b.x, b.y, b.z); root.add(o); return o; };
      const glowTex = (rgb, a) => circleTexture(ctx => { const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(0.45, 'rgba(' + rgb + ',' + (a * 0.35) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256); });
      const halo = (x, y, z, rgb, size, a) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb, a || 0.8), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); sp.position.set(x, y, z); sp.scale.set(size, size, 1); root.add(sp); return sp; };
      // banded, swirled planet surface (never a flat sphere)
      function bandTex(stops, seed) {
        const rr = (function (s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(seed);
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const ctx = cv.getContext('2d');
        const col = (t) => { const k = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1), i = Math.floor(k), f = k - i, a = stops[i], b = stops[i + 1]; return 'rgb(' + [0, 1, 2].map(c => Math.round(a[c] + (b[c] - a[c]) * f)).join(',') + ')'; };
        for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x += 8) {
          ctx.fillStyle = col(y / 256 + 0.03 * Math.sin(x * 0.026 + y * 0.11 + seed) + 0.015 * Math.sin(y * 0.9));
          ctx.fillRect(x, y, 9, 1);
        }
        for (let i = 0; i < 26; i++) { ctx.fillStyle = 'rgba(' + (rr() < 0.5 ? '255,255,255' : '90,60,140') + ',' + (0.07 + rr() * 0.1) + ')'; ctx.beginPath(); ctx.ellipse(rr() * 512, 20 + rr() * 216, 20 + rr() * 60, 3 + rr() * 6, 0, 0, 7); ctx.fill(); }
        const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; return t;
      }
      function gasPlanet(r, stops, seed, atmoRgb) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), new THREE.MeshStandardMaterial({ map: bandTex(stops, seed), color: 0x9A9AB8, roughness: 0.9, fog: false }));
        g.add(body);
        const shell = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 28, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color('rgb(' + atmoRgb + ')'), transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false, fog: false }));
        g.add(shell);
        g.userData.body = body; return g;
      }
      // ---------- lighting mood: cool ambient, warm key ----------
      (function () {
        const key = new THREE.DirectionalLight(0xFFEBD0, 0.55); key.position.set(-80, 110, 60); root.add(key);
      })();
      // ---------- STARPORT 7 (zone A): floating circular spaceport under the start straight ----------
      const f0 = frameAt(0.012);
      const sp0 = { x: f0.p.x + 40, z: f0.p.z, y: f0.p.y };
      (function starport() {
        const g = new THREE.Group();
        const R0 = 52;
        const plat = mk(new THREE.CylinderGeometry(R0, R0 - 6, 3.2, 40), mat(0x1C2252, { roughness: 0.5 }), 0, -2.0, 0); g.add(plat);
        const deck = mk(new THREE.CylinderGeometry(R0 - 1.5, R0 - 1.5, 0.3, 40), mat(0x27306E, { roughness: 0.5 }), 0, -0.55, 0); g.add(deck);
        const rim = mk(new THREE.TorusGeometry(R0, 0.7, 6, 64), emis(0x54E8FF, 0.9), 0, -0.4, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
        [18, 32].forEach((rad, i) => { const rg = mk(new THREE.RingGeometry(rad - 0.35, rad + 0.35, 64), basic(i ? 0xC98FFF : 0x54E8FF, { transparent: true, opacity: 0.8, side: THREE.DoubleSide }), 0, -0.38, 0); rg.rotation.x = -Math.PI / 2; g.add(rg); });
        // underside: tapering hull with glowing core (it floats)
        g.add(mk(new THREE.CylinderGeometry(R0 - 6, 14, 12, 24), mat(0x2A2F66), 0, -9.6, 0));
        g.add(mk(new THREE.CylinderGeometry(9, 5, 4, 16), emis(0x54E8FF, 0.7), 0, -17, 0));
        g.position.set(sp0.x, sp0.y - 0.1, sp0.z); root.add(g);
        g.userData.keep = true;
      })();
      // spaceship builder (reused: parked ships, traffic)
      function ship(c1, c2, s) {
        const g = new THREE.Group();
        const body = mk(new THREE.CylinderGeometry(0.9, 1.3, 6, 10), mat(c1)); body.rotation.x = Math.PI / 2; g.add(body);
        const nose = mk(new THREE.ConeGeometry(0.9, 2.6, 10), mat(c2), 0, 0, 4.3); nose.rotation.x = Math.PI / 2; g.add(nose);
        g.add(mk(new THREE.BoxGeometry(7, 0.18, 2.4), mat(c2), 0, -0.1, -1.1));
        [-1, 1].forEach(sd => { g.add(mk(new THREE.BoxGeometry(0.15, 1.7, 1.4), mat(c2), sd * 3.4, 0.7, -1.6)); });
        const cp = mk(new THREE.SphereGeometry(0.7, 8, 6), emis(0x7FE8FF, 0.8), 0, 0.85, 1.7); cp.scale.set(1, 0.7, 1.4); g.add(cp);
        const en = mk(new THREE.CylinderGeometry(0.8, 0.95, 0.9, 10), emis(0x54E8FF, 1.2), 0, 0, -3.3); en.rotation.x = Math.PI / 2; g.add(en);
        g.scale.setScalar(s || 1); return g;
      }
      // hologram text panel
      function holo(text, rgb, w, h, sub) {
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const ctx = cv.getContext('2d');
        ctx.strokeStyle = 'rgba(' + rgb + ',.9)'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, cv.width - 12, cv.height - 12);
        ctx.fillStyle = 'rgba(' + rgb + ',.2)'; ctx.fillRect(6, 6, cv.width - 12, cv.height - 12);
        ctx.fillStyle = 'rgba(' + rgb + ',1)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        let fs = 74; ctx.font = '900 ' + fs + 'px "Archivo Black", sans-serif'; while (ctx.measureText(text).width > cv.width - 50 && fs > 20) { fs -= 4; ctx.font = '900 ' + fs + 'px "Archivo Black", sans-serif'; }
        ctx.fillText(text, cv.width / 2, cv.height * (sub ? 0.4 : 0.52));
        if (sub) { ctx.font = '700 30px "Space Mono", monospace'; ctx.fillText(sub, cv.width / 2, cv.height * 0.76); }
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        return m;
      }
      // spaceport buildings, props, hologram map, traffic
      (function starportProps() {
        const base = f0;
        const along = (a, off, dy) => { const p = beside(0.012, off, dy || 0); return { x: p.x + base.tan.x / Math.hypot(base.tan.x, base.tan.z) * a, y: p.y, z: p.z + base.tan.z / Math.hypot(base.tan.x, base.tan.z) * a }; };
        // terminal: curved-roof hall + hologram sign, on the outer side of the straight
        const T = along(40, -30, 0);
        const term = new THREE.Group();
        term.add(mk(new THREE.BoxGeometry(46, 6, 14), mat(0xEDEFFB), 0, 3, 0));
        const roof = mk(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7A6BE8, { roughness: 0.35 }), 0, 6, 0); roof.scale.set(25, 9, 9); term.add(roof);
        term.add(mk(new THREE.BoxGeometry(44, 1.3, 14.4), emis(0x54E8FF, 0.8), 0, 4.2, 0));
        [-1, 1].forEach(sd => { for (let i = -3; i <= 3; i++) term.add(mk(new THREE.BoxGeometry(2.2, 2.2, 0.3), emis(0xFFE066, 0.7), i * 6, 2, sd * 7.1)); });
        term.position.set(T.x, T.y - 0.4, T.z); term.rotation.y = base.yaw - Math.PI / 2; root.add(term);
        const sign = holo('STARPORT 7', '84,232,255', 24, 6, 'ALL ABOARD'); sign.position.set(T.x, T.y + 22, T.z); sign.rotation.y = base.yaw - Math.PI / 2 + Math.PI; root.add(sign);
        // tall antenna towers with blinking tips
        const tips = [];
        [[-6, -34], [58, -34], [14, 36], [66, 36], [-24, 34]].forEach((o, i) => {
          const P = along(o[0], o[1], 0); const tw = new THREE.Group();
          tw.add(mk(new THREE.CylinderGeometry(0.35, 1.1, 22 + (i % 3) * 5, 8), mat(0xDCE0F5), 0, 11, 0));
          tw.add(mk(new THREE.TorusGeometry(2.2, 0.25, 6, 18), emis(0x54E8FF, 0.9), 0, 14 + (i % 2) * 4, 0));
          const tip = mk(new THREE.SphereGeometry(0.8, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFF5AD0 }), 0, 23 + (i % 3) * 5, 0); tw.add(tip); tips.push([tip, i]);
          tw.position.set(P.x, P.y - 0.4, P.z); root.add(tw);
        });
        anim.push((dt, t) => { tips.forEach(a => a[0].material.color.setHex(Math.sin(t * 3 + a[1]) > 0 ? 0xFF5AD0 : 0x4A1A44)); });
        // parked ships on glowing pads
        [[2, 30, 0x54E8FF, 0xFFFFFF], [26, 34, 0xFF5AD0, 0xFFFFFF], [-10, -30, 0xFFE066, 0xFFFFFF]].forEach((o, i) => {
          const P = along(o[0], o[1], 0);
          const pad = mk(new THREE.CylinderGeometry(6, 6.4, 0.5, 20), mat(0x2B3278), P.x, P.y - 0.3, P.z); root.add(pad);
          const padR = mk(new THREE.TorusGeometry(6, 0.18, 6, 24), emis(o[2], 1), P.x, P.y - 0.02, P.z); padR.rotation.x = Math.PI / 2; root.add(padR);
          const sh = ship(o[2], o[3], 1.1); sh.position.set(P.x, P.y + 1.6, P.z); sh.rotation.y = base.yaw + (i % 2 ? 0.8 : -0.8) + Math.PI; root.add(sh);
        });
        // energy generators
        [[70, 22], [-8, 22]].forEach(o => {
          const P = along(o[0], o[1], 0); const g = new THREE.Group();
          g.add(mk(new THREE.CylinderGeometry(2.4, 2.8, 3, 12), mat(0xDCE0F5), 0, 1.5, 0));
          const core = mk(new THREE.SphereGeometry(1.8, 12, 8), emis(0x7CFF9A, 0.9), 0, 5.2, 0); g.add(core);
          const rg = mk(new THREE.TorusGeometry(2.8, 0.2, 6, 20), emis(0x54E8FF, 1), 0, 5.2, 0); g.add(rg);
          g.position.set(P.x, P.y - 0.4, P.z); root.add(g);
          anim.push((dt, t) => { rg.rotation.x = t * 1.2; rg.rotation.y = t * 0.8; core.scale.setScalar(1 + Math.sin(t * 3) * 0.06); });
        });
        // holographic solar-system map on a pedestal
        (function () {
          const P = along(-2, -22, 0); const g = new THREE.Group();
          g.add(mk(new THREE.CylinderGeometry(3.4, 4, 1.6, 16), mat(0x2B3278), 0, 0.8, 0));
          g.add(mk(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 16), emis(0x54E8FF, 1), 0, 1.7, 0));
          const sunM = mk(new THREE.SphereGeometry(0.9, 12, 8), emis(0xFFE066, 1), 0, 5, 0); g.add(sunM);
          const orb = [];
          [[1.8, 0.35, 0x54E8FF], [2.8, 0.5, 0xFF5AD0], [3.8, 0.4, 0xC98FFF]].forEach((o, i) => {
            const ring = mk(new THREE.RingGeometry(o[0] - 0.04, o[0] + 0.04, 40), basic(o[2], { transparent: true, opacity: 0.6, side: THREE.DoubleSide }), 0, 5, 0); ring.rotation.x = -Math.PI / 2; g.add(ring);
            const pl = mk(new THREE.SphereGeometry(o[1], 8, 6), emis(o[2], 0.9), 0, 5, 0); g.add(pl); orb.push([pl, o[0], i]);
          });
          g.position.set(P.x, P.y - 0.4, P.z); root.add(g);
          anim.push((dt, t) => { orb.forEach(a => { const an = t * (0.9 - a[2] * 0.22) + a[2] * 2; a[0].position.set(Math.cos(an) * a[1], 5, Math.sin(an) * a[1]); }); });
        })();
        // floating traffic-control drones
        const drones = [];
        for (let i = 0; i < 5; i++) {
          const P = along(-20 + i * 24, (i % 2 ? 1 : -1) * (16 + (i % 3) * 3), 9 + (i % 3) * 2); const g = new THREE.Group();
          g.add(mk(new THREE.SphereGeometry(0.9, 10, 8), mat(0xFFFFFF)));
          g.add(mk(new THREE.TorusGeometry(1.3, 0.12, 6, 16), emis(0x54E8FF, 1)));
          g.add(mk(new THREE.SphereGeometry(0.3, 6, 6), emis(0xFFE066, 1), 0, 0, 0.85));
          g.rotation.x = Math.PI / 2 * 0; g.position.set(P.x, P.y, P.z); root.add(g); drones.push([g, P.y, i]);
        }
        anim.push((dt, t) => { drones.forEach(a => { a[0].position.y = a[1] + Math.sin(t * 1.3 + a[2] * 1.7) * 0.8; a[0].rotation.y += dt * 0.6; }); });
      })();
      // ---------- big blue-purple planet behind the spaceport, with floating islands ----------
      (function () {
        const pg = gasPlanet(70, [[70, 90, 200], [120, 120, 230], [170, 130, 240], [150, 100, 220], [200, 150, 250], [120, 90, 200]], 11, '120,150,255');
        put(pg, 250, 60, -230);
        halo(250, 60, -230, '120,140,255', 300, 0.35);
        [[200, 100, -170, 9], [232, 128, -150, 6], [180, 82, -150, 5]].forEach((o, i) => {
          const isl = new THREE.Group();
          isl.add(mk(new THREE.CylinderGeometry(o[3], o[3] * 0.4, o[3] * 0.9, 9), mat(0x6E5CC0), 0, 0, 0));
          isl.add(mk(new THREE.CylinderGeometry(o[3] * 1.02, o[3] * 1.02, 0.6, 9), mat(0x7FE8B8), 0, o[3] * 0.45, 0));
          const cr = mk(new THREE.ConeGeometry(o[3] * 0.18, o[3] * 0.9, 5), emis(0x7FE8FF, 0.7), 0, o[3] * 0.9, 0); isl.add(cr);
          put(isl, o[0], o[1], o[2]); anim.push((dt, t) => { isl.position.y = o[1] + Math.sin(t * 0.5 + i * 2) * 1.2; });
        });
        // tiny spacecraft shuttling between distant docks
        [[0, 0xFFE066], [1, 0x54E8FF], [2, 0xFF5AD0]].forEach(o => {
          const sh = ship(o[1], 0xFFFFFF, 0.9); root.add(sh);
          anim.push((dt, t) => { const u = ((t * 0.02 + o[0] * 0.33) % 1); const a = u * Math.PI * 2; sh.position.set(250 + Math.cos(a) * (120 + o[0] * 30), 60 + Math.sin(a * 2) * 14 + o[0] * 8, -230 + Math.sin(a) * (70 + o[0] * 14)); sh.rotation.y = -a + Math.PI; });
        });
      })();
    // SF-END-CORE
      // ---------- SATURN RING RUN (zone E): the visual centrepiece ----------
      (function saturn() {
        const C = STAR;
        const pg = gasPlanet(C.pr, [[245, 235, 214], [190, 230, 236], [120, 214, 214], [170, 190, 240], [246, 188, 214], [200, 170, 236], [255, 238, 214], [150, 120, 210], [110, 90, 190]], 31, '170,200,255');
        put(pg, C.cx, C.cy, C.cz); pg.rotation.z = 0.12;
        halo(C.cx, C.cy, C.cz, '170,190,255', C.pr * 4.2, 0.4);
        anim.push((dt) => { pg.userData.body.rotation.y += dt * 0.03; });
        // rings: tilted so the road dips through the ring plane twice
        const rg = new THREE.Group(); rg.position.set(C.cx, C.cy, C.cz); rg.rotation.set(0.2, 0, 0.1); root.add(rg);
        [[52, 60, 0xBFE8FF, 0.34], [62, 76, 0xE8C8FF, 0.3], [78, 96, 0xFFD9EC, 0.3], [98, 112, 0x8FF0E0, 0.24], [114, 124, 0xC98FFF, 0.2]].forEach(b => {
          const m = mk(new THREE.RingGeometry(b[0], b[1], 72), basic(b[2], { transparent: true, opacity: b[3], side: THREE.DoubleSide, depthWrite: false, fog: false }));
          m.rotation.x = -Math.PI / 2; rg.add(m);
        });
        [60.8, 77, 97, 113].forEach((r, i) => { const l = mk(new THREE.RingGeometry(r - 0.18, r + 0.18, 96), basic(i % 2 ? 0xFF5AD0 : 0x54E8FF, { transparent: true, opacity: 0.75, side: THREE.DoubleSide, fog: false }));
          l.rotation.x = -Math.PI / 2; rg.add(l); });
        // particle dust + rocks, kept clear of the road
        const roadP = []; for (let i = 0; i < 220; i++) roadP.push(curve.getPointAt(i / 220));
        const nearRoad = (x, y, z) => roadP.some(p => Math.hypot(p.x - x, p.z - z) < 13 && Math.abs(p.y - y) < 12);
        const ringW = new THREE.Matrix4(); // tilt matrix for world-space road test
        rg.updateMatrixWorld(true);
        const tmp = new THREE.Vector3();
        const n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let k = 0;
        const pal = [[0.75, 0.9, 1], [1, 0.82, 0.93], [0.78, 0.6, 1], [0.6, 1, 0.9]];
        for (let i = 0; i < n * 2 && k < n; i++) {
          const rad = 52 + SR() * 72, a = SR() * Math.PI * 2;
          tmp.set(Math.cos(a) * rad, (SR() - 0.5) * 2.2, Math.sin(a) * rad).applyMatrix4(rg.matrixWorld);
          if (nearRoad(tmp.x, tmp.y, tmp.z)) continue;
          pos.set([Math.cos(a) * rad, (SR() - 0.5) * 2.2, Math.sin(a) * rad], k * 3);
          const c = pal[Math.floor(SR() * 4)], b = 0.6 + SR() * 0.4; col.set([c[0] * b, c[1] * b, c[2] * b], k * 3); k++;
        }
        const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, k * 3), 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(col.slice(0, k * 3), 3));
        rg.add(new THREE.Points(pgeo, new THREE.PointsMaterial({ size: 1.1, map: DOT, alphaTest: 0.05, vertexColors: true, transparent: true, opacity: 0.95, sizeAttenuation: true, fog: false, depthWrite: false })));
        const rocksN = 140, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat(0xB8A8E8), rocksN);
        const dm = new THREE.Object3D(); let rk = 0;
        for (let i = 0; i < 600 && rk < rocksN; i++) {
          const rad = 54 + SR() * 68, a = SR() * Math.PI * 2;
          tmp.set(Math.cos(a) * rad, (SR() - 0.5) * 2, Math.sin(a) * rad).applyMatrix4(rg.matrixWorld);
          if (nearRoad(tmp.x, tmp.y, tmp.z)) continue;
          dm.position.set(Math.cos(a) * rad, (SR() - 0.5) * 2, Math.sin(a) * rad); const sc = 0.5 + SR() * 1.8; dm.scale.set(sc, sc * (0.6 + SR() * 0.5), sc * (0.7 + SR() * 0.5)); dm.rotation.set(SR() * 6, SR() * 6, SR() * 6); dm.updateMatrix(); im.setMatrixAt(rk++, dm.matrix);
        }
        im.count = rk; rg.add(im);
        anim.push((dt) => { rg.rotation.y += dt * 0.012; });
        // engineered support: a lower girder ring under the road, joined by V-struts
        const t0 = tNear(-50, 112), t1 = tNear(-144, -18);
        const span = (t1 > t0) ? t1 - t0 : t1 + 1 - t0;
        const steps = 44, steel = mat(0xDCE0F5, { roughness: 0.5 }), cyan = emis(0x54E8FF, 0.9), lowY = 15;
        let prev = null;
        for (let i = 0; i <= steps; i++) {
          const t = (t0 + span * i / steps) % 1, p = beside(t, 0, 0), low = { x: p.x, y: p.y - lowY, z: p.z };
          if (prev) { beam(prev.low, low, 0.9, steel); beam({ x: prev.top.x, y: prev.top.y - 0.6, z: prev.top.z }, { x: p.x, y: p.y - 0.6, z: p.z }, 0.35, cyan); }
          if (i % 2 === 0) {
            const l = beside(t, -4.5, -0.7), r = beside(t, 4.5, -0.7);
            beam(l, low, 0.55, steel); beam(r, low, 0.55, steel);
            const nd = mk(new THREE.SphereGeometry(0.9, 8, 6), emis(i % 4 ? 0xFF5AD0 : 0x54E8FF, 0.9), low.x, low.y, low.z); root.add(nd);
          }
          prev = { low: low, top: { x: p.x, y: p.y, z: p.z } };
        }
        // outer-edge beacons on the ring run: low posts with glowing caps (visual rail, not a wall)
        for (let i = 0; i <= 30; i++) {
          const t = (t0 + span * i / 30) % 1, o = beside(t, 9.4, 0);
          root.add(mk(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 6), steel, o.x, o.y + 0.55, o.z));
          root.add(mk(new THREE.SphereGeometry(0.28, 6, 5), emis(0x7FFFE0, 1), o.x, o.y + 1.25, o.z));
        }
      })();
      // ================= shared builders for zones B to G =================
      const V3 = THREE.Vector3;
      function rock(r, seed, color, craters, sq) {
        const geo = new THREE.IcosahedronGeometry(1, 2), pa = geo.attributes.position, v = new V3();
        const cs = []; for (let i = 0; i < (craters || 0); i++) cs.push(new V3(SR() - 0.5, SR() - 0.5, SR() - 0.5).normalize());
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i); const d = v.clone().normalize();
          let n = 1 + 0.26 * (Math.sin(d.x * 3.1 + seed) * Math.sin(d.y * 2.7 + seed * 1.3) + 0.6 * Math.sin(d.z * 3.7 + seed * 0.7));
          cs.forEach(c => { const k = d.dot(c); if (k > 0.86) n -= 0.22 * Math.sin((k - 0.86) / 0.14 * Math.PI) ; });
          pa.setXYZ(i, d.x * n * r, d.y * n * r * (sq || 0.8), d.z * n * r);
        }
        geo.computeVertexNormals();
        return new THREE.Mesh(geo, mat(color, { roughness: 0.95 }));
      }
      function winTex(rgb, seed) {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const c = cv.getContext('2d');
        c.fillStyle = '#12123A'; c.fillRect(0, 0, 64, 128);
        for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const h = Math.sin((x * 12.9 + y * 78.2 + seed) * 43.7) * 43758.5; if (h - Math.floor(h) > 0.42) { c.fillStyle = 'rgba(' + rgb + ',' + (0.55 + (h - Math.floor(h)) * 0.45) + ')'; c.fillRect(x * 8 + 1, y * 8 + 1, 6, 5); } }
        const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
      }
      const WIN = [winTex('255,90,208', 1), winTex('84,232,255', 2), winTex('255,224,102', 3), winTex('190,140,255', 4)];
      const WRGB = ['255,90,208', '84,232,255', '255,224,102', '190,140,255'];
      const WHEX = [0xFF5AD0, 0x54E8FF, 0xFFE066, 0xB48CFF];
      // a city tower with a distinct silhouette (kind 0 stepped, 1 spire, 2 dome, 3 slab with ring, 4 twin)
      function tower(w, h, kind, pi) {
        const g = new THREE.Group(), body = (ww, hh, y, tex) => { const t = WIN[pi].clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(ww / 3)), Math.max(1, Math.round(hh / 8)));
          const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xFFFFFF, emissiveIntensity: 0.9, color: 0x3A3F8A, flatShading: true, roughness: 0.6 });
          const b = mk(new THREE.BoxGeometry(ww, hh, ww), m, 0, y + hh / 2, 0); g.add(b); return b; };
        const neon = emis(WHEX[pi], 1);
        if (kind === 0) { body(w, h * 0.55, 0); body(w * 0.72, h * 0.3, h * 0.55); body(w * 0.45, h * 0.15, h * 0.85); g.add(mk(new THREE.BoxGeometry(w * 0.3, 0.4, w * 0.3), neon, 0, h + 0.2, 0)); }
        else if (kind === 1) { body(w, h * 0.8, 0); const sp = mk(new THREE.ConeGeometry(w * 0.45, h * 0.35, 6), mat(0x4B52B0), 0, h * 0.8 + h * 0.175, 0); g.add(sp); g.add(mk(new THREE.CylinderGeometry(0.15, 0.15, h * 0.25, 5), neon, 0, h * 1.1, 0)); g.add(mk(new THREE.SphereGeometry(0.6, 8, 6), emis(0xFFFFFF, 1), 0, h * 1.23, 0)); }
        else if (kind === 2) { body(w, h * 0.85, 0); const d = mk(new THREE.SphereGeometry(w * 0.75, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7A6BE8, { roughness: 0.3 }), 0, h * 0.85, 0); g.add(d); g.add(mk(new THREE.TorusGeometry(w * 0.76, 0.22, 6, 20), neon, 0, h * 0.86, 0)).rotation; g.children[g.children.length - 1].rotation.x = Math.PI / 2; }
        else if (kind === 3) { body(w * 0.8, h, 0); const rg = mk(new THREE.TorusGeometry(w * 1.1, 0.35, 6, 24), neon, 0, h * 0.7, 0); rg.rotation.x = Math.PI / 2; g.add(rg); const rg2 = rg.clone(); rg2.position.y = h * 0.4; g.add(rg2); }
        else { const a = body(w * 0.6, h, 0); a.position.x = -w * 0.4; const b = body(w * 0.6, h * 0.8, 0); b.position.x = w * 0.4; const br = mk(new THREE.BoxGeometry(w * 0.9, 1.0, 1.4), neon, 0, h * 0.6, 0); g.add(br); }
        return g;
      }
      function cpFrame(t, rgb, hex, label) { // glowing circular checkpoint frame spanning the road
        const f = frameAt(t), g = new THREE.Group();
        const ring = mk(new THREE.TorusGeometry(10.5, 0.45, 8, 48), emis(hex, 1.1), 0, 4.2, 0); g.add(ring);
        const ring2 = mk(new THREE.TorusGeometry(11.6, 0.14, 6, 48), emis(0xFFFFFF, 1), 0, 4.2, 0); g.add(ring2);
        [-1, 1].forEach(sd => { g.add(mk(new THREE.CylinderGeometry(0.9, 1.2, 1.2, 8), mat(0x2A2F66), sd * 10.5, 0.6 - 0.8, 0)); g.add(mk(new THREE.SphereGeometry(0.55, 8, 6), emis(0xFFE066, 1), sd * 10.5, 0.55, 0)); });
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(mk(new THREE.BoxGeometry(0.3, 0.9, 0.3), emis(hex, 1), Math.cos(a) * 10.5, 4.2 + Math.sin(a) * 10.5, 0)); }
        const lb = holo(label, rgb, 14, 3.2, 'CHECKPOINT'); lb.position.set(0, 17.6, 0); g.add(lb); const lb2 = lb.clone(); lb2.rotation.y = Math.PI; g.add(lb2);
        g.position.set(f.p.x, f.p.y, f.p.z); g.rotation.y = f.yaw; root.add(g);
      }
      const farFromRoad = (x, y, z, d) => { for (let i = 0; i < 160; i++) { const p = curve.getPointAt(i / 160); if (Math.hypot(p.x - x, p.z - z) < d && Math.abs(p.y - y) < 14) return false; } return true; };

      // ================= ZONE B: NEON CITY (magenta / violet / cyan / yellow) =================
      (function neonCity() {
        const tb0 = tNear(85, -92), tb1 = tNear(80, 10), sp = (tb1 > tb0 ? tb1 - tb0 : tb1 + 1 - tb0);
        for (let i = 0; i < 30; i++) {
          const t = (tb0 + sp * (i + SR() * 0.8) / 30) % 1, side = i % 2 ? 1 : -1, off = side * (17 + SR() * 22);
          const p = beside(t, off, 0), top = 6 + SR() * 34, hgt = top + 24, w = 4 + SR() * 4.5;
          const tw = tower(w, hgt, Math.floor(SR() * 5), Math.floor(SR() * 4)); put(tw, p.x, p.y - 24, p.z);
          tw.userData.keep = true;
        }
        // floating buildings: small tower on a glowing disc, hovering well off the road
        for (let i = 0; i < 9; i++) {
          const t = (tb0 + sp * (i + 0.5) / 9) % 1, side = i % 2 ? -1 : 1, p = beside(t, side * (30 + SR() * 16), 9 + SR() * 18);
          const g = new THREE.Group(); g.add(mk(new THREE.CylinderGeometry(5.5, 3.2, 1.6, 12), mat(0x2A2F66))); g.add(mk(new THREE.TorusGeometry(5.4, 0.2, 5, 20), emis(WHEX[i % 4], 1), 0, 0.8, 0)).rotation.x = Math.PI / 2;
          const tw = tower(3.4, 8 + SR() * 8, Math.floor(SR() * 3), i % 4); tw.position.y = 0.8; g.add(tw); put(g, p.x, p.y, p.z);
          const y0 = p.y; anim.push((dt, tt) => { g.position.y = y0 + Math.sin(tt * 0.6 + i) * 0.8; });
        }
        // curved sky bridges between tower pairs, high above the road
        const steel = mat(0xDCE0F5), glow = emis(0x54E8FF, 1);
        [0.2, 0.5, 0.78].forEach((u, k) => {
          const t = (tb0 + sp * u) % 1, a = beside(t, -30, 26 + k * 3), b = beside(t, 30, 26 + k * 3), mid = beside(t, 0, 38 + k * 3);
          const crv = new THREE.QuadraticBezierCurve3(new V3(a.x, a.y, a.z), new V3(mid.x, mid.y, mid.z), new V3(b.x, b.y, b.z));
          root.add(mk(new THREE.TubeGeometry(crv, 24, 1.3, 6, false), steel)); root.add(mk(new THREE.TubeGeometry(crv, 24, 0.35, 5, false), glow, 0, 1.4, 0));
        });
        // central MEGATOWER the road bends around
        const mx = 85, mz = -42, my = 8, M = new THREE.Group();
        for (let k = 0; k < 6; k++) { const bw = 13 - k * 1.7, bh = 17; const b = tower(bw, bh, 0, k % 4); b.position.y = -30 + k * 14; M.add(b); }
        [48, 66].forEach((y, i) => { const rg = mk(new THREE.TorusGeometry(11 - i * 2, 0.6, 6, 32), emis(WHEX[i * 2], 1), 0, y - 24, 0); rg.rotation.x = Math.PI / 2; M.add(rg); });
        M.add(mk(new THREE.ConeGeometry(2.2, 20, 6), mat(0x4B52B0), 0, 66, 0)); M.add(mk(new THREE.SphereGeometry(1.2, 8, 6), emis(0xFFFFFF, 1), 0, 78, 0));
        put(M, mx, my, mz); halo(mx, my + 54, mz, '255,90,208', 70, 0.35);
        // holo signs
        [['NEON CITY', '255,90,208', 0.1], ['HOVER-O-MART', '84,232,255', 0.34], ['ARCADE', '255,224,102', 0.6], ['NOODLE BAR', '190,140,255', 0.85]].forEach((s, i) => {
          const p = beside((tb0 + sp * s[2]) % 1, (i % 2 ? 1 : -1) * 22, 20 + (i % 2) * 6); const h = holo(s[0], s[1], 14, 3.6); h.position.set(p.x, p.y, p.z); h.rotation.y = p.f.yaw + (i % 2 ? Math.PI / 2 : -Math.PI / 2); root.add(h); halo(p.x, p.y, p.z, s[1], 14, 0.3);
        });
        // flying traffic orbiting the megatower, and two glowing lane streams
        for (let i = 0; i < 7; i++) { const s = ship([0xFF5AD0, 0x54E8FF, 0xFFE066, 0xB48CFF][i % 4], 0xEDEFFB, 0.45); root.add(s); const r = 26 + (i % 3) * 7, y = my + 18 + i * 3, ph = i * 0.9, sd = i % 2 ? 1 : -1;
          anim.push((dt, tt) => { const a = ph + tt * 0.22 * sd; s.position.set(mx + Math.cos(a) * r, y, mz + Math.sin(a) * r); s.rotation.y = -a + (sd > 0 ? Math.PI : 0) ; }); }
        // robots waving on rooftops beside the road
        for (let i = 0; i < 4; i++) { const p = beside((tb0 + sp * (0.12 + i * 0.24)) % 1, (i % 2 ? 1 : -1) * 15, 0), r = new THREE.Group();
          r.add(mk(new THREE.BoxGeometry(1.8, 2.2, 1.4), mat(0xEDEFFB), 0, 2.2, 0)); r.add(mk(new THREE.BoxGeometry(1.5, 1.2, 1.2), mat(0xFFFFFF), 0, 3.9, 0)); r.add(mk(new THREE.BoxGeometry(1.1, 0.35, 0.2), emis(0x54E8FF, 1.2), 0, 3.95, 0.65));
          const arm = mk(new THREE.BoxGeometry(0.4, 1.6, 0.4), mat(0xFF5AD0), 1.2, 3, 0); r.add(arm); [-0.5, 0.5].forEach(x => r.add(mk(new THREE.BoxGeometry(0.5, 1.2, 0.6), mat(0x4B52B0), x, 0.6, 0)));
          r.add(mk(new THREE.BoxGeometry(3, 0.5, 3), emis(WHEX[i], 0.8), 0, 0, 0)); put(r, p.x, p.y, p.z, p.f.yaw + Math.PI / 2 * (i % 2 ? 1 : -1)); anim.push((dt, tt) => { arm.rotation.z = Math.sin(tt * 4 + i) * 0.7; }); }
        cpFrame(tb0, '255,90,208', 0xFF5AD0, 'NEON CITY');
      })();

      // ================= ZONE C: ASTEROID PLAYGROUND (copper / teal / violet crystal) =================
      (function asteroids() {
        const ca = new V3(45, 18, 42);
        // the enormous Crystal Asteroid the road curves around
        const big = rock(21, 3.3, 0x6A4FB0, 3, 0.95); big.position.copy(ca); root.add(big);
        for (let i = 0; i < 26; i++) { const d = new V3(SR() - 0.5, (SR() - 0.2) * 1.0, SR() - 0.5).normalize(), L = 5 + SR() * 8, c = mk(new THREE.ConeGeometry(1.5 + SR() * 1.4, L, 5), emis([0x54E8FF, 0xC98FFF, 0xFF5AD0][i % 3], 0.9), 0, 0, 0);
          c.position.copy(ca).addScaledVector(d, 19 + L * 0.35); c.quaternion.setFromUnitVectors(new V3(0, 1, 0), d); root.add(c); }
        halo(ca.x, ca.y, ca.z, '190,140,255', 90, 0.35);
        const spin = (m, k) => anim.push((dt) => { m.rotation.y += dt * k; });
        spin(big, 0.02);
        const t0 = tNear(52, -4), t1 = tNear(62, 86), sp = (t1 > t0 ? t1 - t0 : t1 + 1 - t0);
        const COL = [0xB98A5A, 0x6FB8B0, 0x8E7AC8, 0xC9A27A];
        for (let i = 0; i < 26; i++) { // floating cratered rocks at all sizes
          const t = (t0 + sp * (i + SR()) / 26) % 1, side = SR() < 0.5 ? 1 : -1, p = beside(t, side * (15 + SR() * 28), (SR() - 0.3) * 22);
          if (Math.hypot(p.x - ca.x, p.z - ca.z) < 28) continue;
          const r = rock(1.6 + SR() * 5, SR() * 9, COL[i % 4], 2, 0.75); put(r, p.x, p.y, p.z); r.rotation.set(SR() * 3, SR() * 3, SR() * 3); const sk = 0.1 + SR() * 0.2; anim.push((dt) => { r.rotation.y += dt * sk; });
        }
        // two small moons
        [[-24, 24, 76, 4.5, 0x9EE8E0], [100, 26, 40, 6, 0xF0C8A0]].forEach((m, i) => { if (!farFromRoad(m[0], m[1], m[2], 20)) return; const r = rock(m[3], i * 2.2, m[4], 4, 1); put(r, m[0], m[1], m[2]); });
        // mining rig: a stubby platform with a gantry crane on a big rock beside the road
        const p = beside((t0 + sp * 0.28) % 1, 26, 2), rg = new THREE.Group();
        rg.add(mk(new THREE.CylinderGeometry(5, 4, 1.2, 8), mat(0x2A2F66))); rg.add(mk(new THREE.BoxGeometry(0.8, 8, 0.8), mat(0xDCE0F5), 0, 4.6, 0)); rg.add(mk(new THREE.BoxGeometry(9, 0.7, 0.7), mat(0xFFB84A), 1.5, 8.6, 0)); rg.add(mk(new THREE.ConeGeometry(0.6, 1.4, 6), emis(0xFFE066, 1), 5.6, 7.6, 0));
        put(rg, p.x, p.y, p.z); cpFrame((t0 + sp * 0.02) % 1, '255,184,74', 0xFFB84A, 'ASTEROIDS');
        // drifting dust
        const n = 380, pos = new Float32Array(n * 3); let k = 0;
        for (let i = 0; i < n * 3 && k < n; i++) { const x = 45 + (SR() - 0.5) * 150, y = 8 + SR() * 28, z = 40 + (SR() - 0.5) * 120; if (!farFromRoad(x, y, z, 7)) continue; pos.set([x, y, z], k++ * 3); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, k * 3), 3));
        const dust = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.8, map: DOT, alphaTest: 0.05, color: 0xE8D0B0, transparent: true, opacity: 0.85, fog: false, depthWrite: false })); root.add(dust);
      })();

      // ================= ZONE D: COSMIC WORMHOLE (concentric gateway + streaking tunnel) =================
      (function wormhole() {
        const t = tNear(-15, 108), f = frameAt(t), g = new THREE.Group(), cy = 5;
        [[17, 0xFF5AD0], [15, 0x54E8FF], [13.2, 0xB48CFF], [11.6, 0x7FFFE0]].forEach((r, i) => { const m = mk(new THREE.TorusGeometry(r[0], 0.55, 8, 56), emis(r[1], 1.1), 0, cy, -i * 4.5 + 6); g.add(m); anim.push((dt, tt) => { m.rotation.z = tt * (0.15 + i * 0.07) * (i % 2 ? -1 : 1); }); });
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, 256, 64);
        for (let i = 0; i < 34; i++) { const x = Math.floor(SR() * 256); const gr = c.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, ['rgba(84,232,255,0.9)', 'rgba(255,90,208,0.9)', 'rgba(190,140,255,0.9)'][i % 3]); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(x, 0, 8, 64); }
        const tt = new THREE.CanvasTexture(cv); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(3, 1);
        const tunnel = mk(new THREE.CylinderGeometry(11, 11, 38, 24, 1, true), basic(0xFFFFFF, { map: tt, transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 0, cy, 0); tunnel.rotation.x = Math.PI / 2; g.add(tunnel);
        anim.push((dt) => { tt.offset.x += dt * 0.7; });
        [-19, 19].forEach(z => { const e = mk(new THREE.TorusGeometry(11.5, 0.4, 6, 40), emis(0x54E8FF, 1), 0, cy, z); g.add(e); });
        [-1, 1].forEach(sd => { g.add(mk(new THREE.CylinderGeometry(1.1, 1.6, 9, 8), mat(0x2A2F66), sd * 12, -2, 0)); g.add(mk(new THREE.SphereGeometry(0.8, 8, 6), emis(0xFFE066, 1), sd * 12, 3, 0)); });
        g.position.set(f.p.x, f.p.y, f.p.z); g.rotation.y = f.yaw; root.add(g);
        halo(f.p.x, f.p.y + cy, f.p.z, '190,140,255', 60, 0.4);
        const lb = holo('WORMHOLE', '190,140,255', 14, 3.2, 'ENTERING'); const q = beside(t, 0, 24); lb.position.set(q.x, q.y + cy * 0, q.z); lb.rotation.y = f.yaw; root.add(lb);
      })();

      // ================= ZONE F: ZERO-G STATION (white / steel / amber / blue) =================
      (function station() {
        const hub = new V3(-100, 10, -72), g = new THREE.Group(), st = mat(0xE6E9F8, { roughness: 0.4 }), dk = mat(0x4B52B0), amber = emis(0xFFB84A, 1), blue = emis(0x54E8FF, 1);
        g.add(mk(new THREE.CylinderGeometry(7, 7, 54, 18), st, 0, 0, 0)); g.add(mk(new THREE.SphereGeometry(7, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), dk, 0, 27, 0)); g.add(mk(new THREE.CylinderGeometry(3, 7, 6, 18), dk, 0, -30, 0));
        [-18, -4, 12, 24].forEach((y, i) => { const rg = mk(new THREE.TorusGeometry(11.5, 1.1, 8, 36), i % 2 ? amber : st, 0, y, 0); rg.rotation.x = Math.PI / 2; g.add(rg); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.add(mk(new THREE.BoxGeometry(0.9, 0.9, 5), dk, Math.cos(a) * 9, y, Math.sin(a) * 9)).rotation.y = -a; } g.children[g.children.length - 1].rotation.y = 0; });
        for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4, arm = new THREE.Group(); arm.add(mk(new THREE.BoxGeometry(16, 1.2, 1.2), st, 8, 0, 0)); const dish = mk(new THREE.SphereGeometry(4, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), mat(0xFFFFFF), 17, 0.6, 0); dish.rotation.z = -Math.PI / 2 + 0.3; arm.add(dish); arm.add(mk(new THREE.SphereGeometry(0.5, 6, 5), emis(0xFF5AD0, 1), 17.5, 0.6, 0)); arm.position.y = 6 + k * 9; arm.rotation.y = a; g.add(arm); }
        g.add(mk(new THREE.BoxGeometry(34, 0.4, 7), mat(0x1B2A8A, { roughness: 0.3 }), 0, 15, 0)); // solar array
        g.position.copy(hub); root.add(g); anim.push((dt) => { g.rotation.y += dt * 0.05; });
        // glass tunnel the road passes through (ribs + open shell)
        const t = tNear(-120, -84), f = frameAt(t), tg = new THREE.Group();
        for (let i = -4; i <= 4; i++) { const rib = mk(new THREE.TorusGeometry(10, 0.4, 6, 30), i % 2 ? st : blue, 0, 4.5, i * 3.2); tg.add(rib); }
        const shell = mk(new THREE.CylinderGeometry(10, 10, 28, 24, 1, true), basic(0x9FD8FF, { transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }), 0, 4.5, 0); shell.rotation.x = Math.PI / 2; tg.add(shell);
        tg.position.set(f.p.x, f.p.y, f.p.z); tg.rotation.y = f.yaw; root.add(tg);
        // docking pods + a crew bridge arching toward the hub
        for (let i = 0; i < 3; i++) { const p = beside((t + 0.012 * (i - 1) + (i - 1) * 0.02 + 1) % 1, 22 + i * 6, 6 + i * 4), pd = new THREE.Group(); pd.add(mk(new THREE.CylinderGeometry(3, 3, 5, 10), st)); pd.add(mk(new THREE.TorusGeometry(3, 0.4, 6, 14), amber, 0, 2.5, 0)).rotation.x = Math.PI / 2; put(pd, p.x, p.y, p.z); pd.rotation.z = Math.PI / 2; }
        const a = beside(t, 18, 14), crv = new THREE.QuadraticBezierCurve3(new V3(a.x, a.y, a.z), new V3((a.x + hub.x) / 2, a.y + 8, (a.z + hub.z) / 2), new V3(hub.x, hub.y + 6, hub.z));
        root.add(mk(new THREE.TubeGeometry(crv, 20, 1.4, 8, false), st));
        const s2 = ship(0xEDEFFB, 0xFFB84A, 0.7); root.add(s2); anim.push((dt, tt) => { const aa = tt * 0.25; s2.position.set(hub.x + Math.cos(aa) * 30, hub.y + 6 + Math.sin(aa * 2) * 3, hub.z + Math.sin(aa) * 30); s2.rotation.y = -aa; });
        cpFrame(tNear(-136, -56), '255,184,74', 0xFFB84A, 'ZERO-G STATION');
      })();

      // ================= ZONE G: FINAL STARFALL RUN (nebula, far planets, light pylons) =================
      (function finalRun() {
        [[-260, 90, -300, 58, [[255, 214, 170], [236, 150, 120], [186, 96, 110], [120, 70, 120]], '255,170,120'], [260, 70, -240, 40, [[170, 236, 220], [100, 190, 200], [70, 120, 190], [60, 70, 150]], '120,230,220'], [40, 120, -420, 90, [[220, 190, 255], [160, 120, 230], [110, 80, 190], [80, 60, 150]], '190,150,255']].forEach((p, i) => {
          const pl = gasPlanet(p[3], p[4], 40 + i * 7, p[5]); put(pl, p[0], p[1], p[2]); halo(p[0], p[1], p[2], p[5], p[3] * 3.4, 0.28); anim.push((dt) => { pl.userData.body.rotation.y += dt * 0.02; });
        });
        [[-140, 30, -180, '255,90,208'], [180, 40, -150, '84,232,255']].forEach(n => halo(n[0], n[1], n[2], n[3], 260, 0.22));
        const t0 = tNear(-62, -106), t1 = 0.995, sp = (t1 > t0 ? t1 - t0 : t1 + 1 - t0);
        for (let i = 0; i <= 8; i++) for (const sd of [-1, 1]) { const p = beside((t0 + sp * i / 8) % 1, sd * 10.5, 0);
          root.add(mk(new THREE.CylinderGeometry(0.25, 0.3, 3, 6), mat(0xDCE0F5), p.x, p.y + 1.5, p.z)); root.add(mk(new THREE.SphereGeometry(0.5, 8, 6), emis(i % 2 ? 0x54E8FF : 0xFF5AD0, 1.2), p.x, p.y + 3.2, p.z)); }
      })();
    }
    if (THEME && THEME.id === 'pirate') {
      // ===== PIRATE COVE: islands, pier roads over the sea, a huge pirate ship in the water that the road crosses on its deck between the masts. Kenney Pirate Kit 2.1 (CC0, kenney.nl) =====
      const SR = (function (s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(777);
      const tAt = (ux, uz) => { let bt = 0, bd = 1e9; for (let i = 0; i < 900; i++) { const p = curve.getPointAt(i / 900), d = Math.hypot(p.x - ux * R, p.z - uz * R); if (d < bd) { bd = d; bt = i / 900; } } return bt; };
      const off = (t, o) => { const f = frameAt(t); return { x: f.p.x + f.nx * o, y: f.p.y, z: f.p.z + f.nz * o, f: f }; };
      const used = [];
      const free = (x, z, r) => farFromTrack(x, z, TRACK_W / 2 + r + 2) && used.every(u => Math.hypot(u.x - x, u.z - z) > u.r + r);
      const claim = (x, z, r) => used.push({ x: x, z: z, r: r });
      const KT = {};
      const kitReady = (cb) => {
        const go = () => {
          const tex = window.FCG_PKITTEX, man = new THREE.LoadingManager();
          man.setURLModifier(u => /tex-pirate/.test(u) ? tex : u);
          Object.keys(window.FCG_PKIT).forEach(k => { const mm = k.match(/^(.*)~2$/); if (mm) { window.FCG_PKIT[mm[1]] += window.FCG_PKIT[k]; delete window.FCG_PKIT[k]; } });
          const ld = new THREE.GLTFLoader(man), keys = Object.keys(window.FCG_PKIT); let n = keys.length;
          keys.forEach(k => {
            const b64 = window.FCG_PKIT[k], bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            ld.parse(u8.buffer, '', g => { g.scene.traverse(o => { if (o.isMesh) { o.material.roughness = 1; o.material.metalness = 0; if (o.material.map) { o.material.map.magFilter = THREE.NearestFilter; o.material.map.encoding = THREE.sRGBEncoding; o.material.map.needsUpdate = true; } if (/^rocks-sand/.test(k)) { o.material.map = null; o.material.color.setHex(0xE9C792); } else if (/^ship/.test(k) && o.material.map) o.material.color.setRGB(1, 0.86, 0.74); } }); KT[k] = g.scene; if (--n === 0) cb(); }, () => { if (--n === 0) cb(); });
          });
        };
        if (window.FCG_PKITDONE) go(); else { let left = PIRATE_PARTS; for (let i = 1; i <= PIRATE_PARTS; i++) { const s = document.createElement('script'); s.src = 'pirate-' + i + '.js'; s.onload = () => { if (--left === 0) { window.FCG_PKITDONE = 1; go(); } }; document.head.appendChild(s); } }
      };
      const K = (name) => KT[name] ? KT[name].clone() : new THREE.Group();
      const drop = (name, x, z, s, ry, y) => { const o = K(name); if (s && s.x) o.scale.copy(s); else o.scale.setScalar(s); o.position.set(x, y || 0, z); o.rotation.y = ry || 0; root.add(o); return o; };
      const SAND = 0xF3D58E, SANDD = 0xE2BE72;
      const island = (cx, cz, r, top) => {
        const g = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 7, top + 3, 14), new THREE.MeshStandardMaterial({ color: SAND, flatShading: true, roughness: 1 }));
        g.position.set(cx, (top - 3) / 2, cz); root.add(g);
        const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.8, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x7DCB5A, flatShading: true, roughness: 1 }));
        c.position.set(cx, top + 0.2, cz); root.add(c);
        // shallow ring in the water
        const w = new THREE.Mesh(new THREE.RingGeometry(r + 6.5, r + 11, 20), new THREE.MeshBasicMaterial({ color: 0xBDF0F8, transparent: true, opacity: 0.5 }));
        w.rotation.x = -Math.PI / 2; w.position.set(cx, 0.02, cz); root.add(w);
      };
      const palm = (x, z, s, ry) => drop(SR() < 0.5 ? 'palm-detailed-bend' : 'palm-bend', x, z, s, ry, 0.9);
      kitReady(() => {
        // islands: main island (west, stone gate), lookout island (east)
        const A = { x: -78, z: 26 }, B = { x: 78, z: 24 };
        island(A.x, A.z, 36, 1.0); island(B.x, B.z, 27, 1.0);
        used.push({ x: A.x, z: A.z, r: 0 }); used.pop();
        // --- huge pirate ship in the water: the road ramps up and crosses its deck through a notch cut in both bulwarks, between the main mast and the bow mast ---
        {
          const S = 5.2, SC = { x: -27, z: 108 };
          const ship = K('ship-pirate-large');
          ship.scale.setScalar(S);
          ship.rotation.y = Math.PI * 0.5;
          ship.position.set(SC.x, -0.5, SC.z);
          root.add(ship);
          const f = { p: { x: SC.x, z: SC.z } };
          claim(f.p.x, f.p.z, 60);
        }
        // --- stone gate on the main island ---
        {
          const tG = tAt(-1.60, 0.46), f = frameAt(tG);
          const g = K('castle-gate'); g.scale.set(10, 6.5, 5); g.position.set(f.p.x, f.p.y - 0.4, f.p.z); g.rotation.y = f.yaw; root.add(g);
          [-1, 1].forEach(sd => { const o = off(tG, sd * 26); const w = K('castle-wall'); w.scale.set(8, 6, 8); w.position.set(o.x, f.p.y - 0.4, o.z); w.rotation.y = f.yaw; root.add(w);
            const tw = off(tG, sd * 38); drop('tower-complete-large', tw.x, tw.z, 4.2, 0, 0.8); claim(tw.x, tw.z, 9); });
          claim(f.p.x, f.p.z, 30);
        }
        // --- harbor start: docks, barrels, crates, pirate flags ---
        for (let i = 0; i < 5; i++) [-1, 1].forEach(sd => {
          const t = (0.962 + i * 0.0165) % 1, p = off(t, sd * (TRACK_W / 2 + 7 + (i % 2) * 2.5)); if (!free(p.x, p.z, 5)) return; claim(p.x, p.z, 5);
          drop('structure-platform-dock', p.x, p.z, 3.0, p.f.yaw + Math.PI / 2, 0.2);
          if (i % 2 === 0) { const q = off(t, sd * (TRACK_W / 2 + 7 + (i % 2) * 2.5)); drop(i % 4 === 0 ? 'barrel' : 'crate', q.x, q.z, 2.4, SR() * 6, 1.7); }
        });
        [0.972, 0.034].forEach(t => [-1, 1].forEach(sd => { const p = off(t, sd * (TRACK_W / 2 + 4)); drop('flag-pirate-high', p.x, p.z, 4.5, p.f.yaw, 1.4); }));
        { const G = root.userData.gantry; if (G) { [-1, 1].forEach(sd => { const fl = K('flag-pirate-high'); fl.scale.setScalar(3.2); fl.position.set(sd * (TRACK_W / 2 + 1.4), 9.35, 0); G.add(fl); const bar = K('barrel'); bar.scale.setScalar(2.2); bar.position.set(sd * (TRACK_W / 2 + 4.2), 0, 0); G.add(bar); }); const ch = K('chest'); ch.scale.setScalar(2.4); ch.position.set(-(TRACK_W / 2 + 4.6), 0, 1.5); G.add(ch); } }
        // --- lookout island: tower, cannons, chest ---
        { drop('tower-complete-large', B.x + 12, B.z - 6, 4.6, 0, 1.0); claim(B.x + 12, B.z - 6, 12);
          drop('tower-watch', B.x - 2, B.z + 16, 5.2, 0.5, 1.0); claim(B.x - 2, B.z + 16, 10);
          drop('chest', B.x + 14, B.z + 12, 3.2, 0.9, 1.0); claim(B.x + 14, B.z + 12, 6); }
        // cannons along the road after the lookout island
        for (let i = 0; i < 4; i++) { const t = tAt(1.32, 0.15) + i * 0.012, sd = i % 2 ? 1 : -1, p = off(t, sd * (TRACK_W / 2 + 6)); if (!free(p.x, p.z, 4)) continue; claim(p.x, p.z, 4); drop('cannon-mobile', p.x, p.z, 3.4, p.f.yaw + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, 1.2); }
        // palms and rocks on the islands
        [[A, 36], [B, 27]].forEach(([c, r]) => { for (let i = 0; i < 26; i++) { const a = SR() * 6.283, d = SR() * (r - 4), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (!free(x, z, 5)) continue; claim(x, z, 5); if (SR() < 0.72) palm(x, z, 3.2 + SR() * 1.4, SR() * 6.3); else drop(SR() < 0.5 ? 'rocks-sand-a' : 'rocks-sand-b', x, z, 1.6 + SR() * 1.2, SR() * 6.3, 0.9); } });
        // sea scenery: wreck and rowboats in the bay, little rock islets, buoys
        drop('ship-wreck', -8, -26, 3.0, 0.9, -1.2); claim(-8, -26, 18);
        [[-30, -8, 0.4], [26, -36, 2.0], [4, 6, 1.1]].forEach(([x, z, a]) => { if (free(x, z, 5)) { drop('boat-row-large', x, z, 3, a, -0.2); claim(x, z, 5); } });
        for (let i = 0; i < 16; i++) { const a = SR() * 6.283, d = 70 + SR() * 130, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z, 9)) continue; claim(x, z, 9); drop(SR() < 0.5 ? 'rocks-sand-a' : 'rocks-sand-b', x, z, 2.2 + SR() * 2.6, SR() * 6.3, -0.6); if (SR() < 0.5) palm(x + 2, z, 3, SR() * 6); }
      });
    }
    if (THEME && THEME.id === 'kingdom') {
      // ===== CASTLE: storybook countryside built from Kenney CC0 kits (Castle Kit 2.0, Fantasy Town Kit 2.0, Nature Kit 2.1; kenney.nl) =====
      const SR = (function (s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })(4242);
      const W = (ux, uz) => ({ x: ux * R, z: uz * R });
      const tAt = (ux, uz) => { let bt = 0, bd = 1e9; for (let i = 0; i < 900; i++) { const p = curve.getPointAt(i / 900), d = Math.hypot(p.x - ux * R, p.z - uz * R); if (d < bd) { bd = d; bt = i / 900; } } return bt; };
      const off = (t, o) => { const f = frameAt(t); return { x: f.p.x + f.nx * o, y: f.p.y, z: f.p.z + f.nz * o, f: f }; };
      const used = []; // footprints already taken: {x,z,r}
      const free = (x, z, r) => farFromTrack(x, z, TRACK_W / 2 + r + 3) && used.every(u => Math.hypot(u.x - x, u.z - z) > u.r + r);
      const claim = (x, z, r) => used.push({ x: x, z: z, r: r });
      const KT = {};
      const kitReady = (cb) => {
        const go = () => {
          const tex = window.FCG_KITTEX, man = new THREE.LoadingManager();
          man.setURLModifier(u => { const m = /tex-(\w+)\.png/.exec(u); return m && tex[m[1]] ? tex[m[1]] : u; });
          const ld = new THREE.GLTFLoader(man), keys = Object.keys(window.FCG_KIT); let n = keys.length;
          keys.forEach(k => {
            const b64 = window.FCG_KIT[k], bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            ld.parse(u8.buffer, '', g => { g.scene.traverse(o => { if (o.isMesh) { o.material.roughness = 1; o.material.metalness = 0; if (o.material.map) o.material.map.magFilter = THREE.NearestFilter; { const c = o.material.color; if (/^leafs/.test(o.material.name) && c.b > c.r) c.setRGB(c.r * 0.6, Math.min(c.g, 0.6) * 0.8, c.r * 0.5); } } }); KT[k] = g.scene; if (--n === 0) cb(); }, () => { if (--n === 0) cb(); });
          });
        };
        if (window.FCG_KITDONE) go(); else { let left = 9; for (let i = 1; i <= 9; i++) { const s = document.createElement('script'); s.src = 'kit-' + i + '.js'; s.onload = () => { if (--left === 0) { window.FCG_KITDONE = 1; go(); } }; document.head.appendChild(s); } }
      };
      const K = (name) => KT[name] ? KT[name].clone() : new THREE.Group();
      const drop = (name, x, z, s, ry, y) => { const o = K(name); o.scale.setScalar(s); o.position.set(x, y || 0, z); o.rotation.y = ry || 0; root.add(o); return o; };
      // house = 4 wall faces round a solid core + roof; w x d cells, floors f, cell size c
      const houseWalls = ['t_wall', 't_wall-window-shutters', 't_wall-window-shutters', 't_wall-window-small'];
      function house(x, z, ry, w, d, f, c, tone) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, f - 0.02, d - 0.12), new THREE.MeshStandardMaterial({ color: tone || 0xF3E3C3, roughness: 1, flatShading: true })); core.position.y = (f - 0.02) / 2; g.add(core);
        const side = (dirx, dirz, ang, len, fn) => { for (let i = 0; i < len; i++) for (let fl = 0; fl < f; fl++) {
          const nm = fn(i, fl, len); if (!nm) continue; const o = K(nm); const t = i - (len - 1) / 2;
          o.position.set(dirx * (dirz ? w / 2 - 0.5 : w / 2 - 0.5) * 0 + (dirx ? dirx * (w / 2 - 0.5) : t), fl, dirz ? dirz * (d / 2 - 0.5) : t);
          if (dirx) o.position.z = t; o.rotation.y = ang; g.add(o); } };
        const pick = (door) => (i, fl, len) => (door && fl === 0 && i === Math.floor(len / 2)) ? 't_wall-door' : houseWalls[(i * 3 + fl * 2 + Math.floor(SR() * 4)) % 4];
        side(1, 0, 0, d, pick(false)); side(-1, 0, Math.PI, d, pick(false)); side(0, 1, -Math.PI / 2, w, pick(false)); side(0, -1, Math.PI / 2, w, pick(true));
        // roof: one gable per cell row along the long side
        const along = w >= d;
        for (let i = 0; i < (along ? w : d); i++) { const o = K('t_roof-high-gable'); const t = i - ((along ? w : d) - 1) / 2; o.position.set(along ? t : 0, f, along ? 0 : t); o.rotation.y = along ? 0 : Math.PI / 2; g.add(o); }
        g.scale.setScalar(c); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); return g;
      }
      const yawL = (f) => f.yaw - Math.PI / 2; // rotation so a kit piece's local +x points along the road
      kitReady(() => {
        // ---------- ZONE 1: VILLAGE SQUARE (start straight) ----------
        for (let i = 0; i < 9; i++) {
          [-1, 1].forEach(sd => {
            const t = (0.962 + i * 0.0155) % 1, p = off(t, sd * (21 + (i % 2) * 5)); const w = 1 + (i + (sd > 0 ? 1 : 0)) % 2, c = 5.2;
            if (!free(p.x, p.z, 7)) return; claim(p.x, p.z, 7);
            house(p.x, p.z, p.f.yaw + (sd > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, w, 1, 2, c, [0xF3E3C3, 0xF7D9B0, 0xE9E4F5][i % 3]);
          });
        }
        const fp = off(0.99, -34); drop('t_fountain-round', fp.x, fp.z, 7); claim(fp.x, fp.z, 8);
        for (let i = 0; i < 4; i++) { const p = off((0.025 + i * 0.016) % 1, 16 * (i % 2 ? 1 : -1)); if (!free(p.x, p.z, 3)) continue; drop(i % 2 ? 't_stall-green' : 't_stall-red', p.x, p.z, 4, p.f.yaw + (i % 2 ? -1 : 1) * Math.PI / 2); claim(p.x, p.z, 3); }
        for (let i = 0; i < 12; i++) { const t = (0.955 + i * 0.012) % 1; [-1, 1].forEach(sd => { const p = off(t, sd * 10.4); drop('t_lantern', p.x, p.z, 2.4, 0, p.y); }); }
        // gantry towers at the start line
        { const f = frameAt(0), pp = f.p; [-1, 1].forEach(sd => { const x = pp.x + f.nx * sd * 11.5, z = pp.z + f.nz * sd * 11.5, g = new THREE.Group();
          const parts = ['c_tower-square-base', 'c_tower-square-mid-windows', 'c_tower-square-mid', 'c_tower-square-top-roof-high-windows']; parts.forEach((n, i) => { const o = K(n); o.position.y = i * 1.0; g.add(o); });
          g.scale.setScalar(3.4); g.position.set(x, pp.y, z); root.add(g); drop('c_flag-pennant', x, z, 3.4, 0, pp.y + 13.6); }); }
        // ---------- ZONE 2: RIVER, STONE BRIDGE, LAKE + WATERMILL ----------
        (function river() {
          const pts = [W(2.6, 0.45), W(2.0, 0.44), W(1.55, 0.42), W(1.32, 0.42), W(1.0, 0.36), W(0.7, 0.22), W(0.45, 0.0)].map(p => new THREE.Vector3(p.x, 0.15, p.z));
          const cv = new THREE.CatmullRomCurve3(pts), N = 60, pos = [], idx = [];
          for (let i = 0; i <= N; i++) { const p = cv.getPoint(i / N), tg = cv.getTangent(i / N), nx = -tg.z, nz = tg.x, w = 9; pos.push(p.x + nx * w, p.y, p.z + nz * w, p.x - nx * w, p.y, p.z - nz * w); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
          root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4AA6E0, roughness: 0.3, flatShading: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })));
          const lk = new THREE.Mesh(new THREE.CircleGeometry(26, 28), new THREE.MeshStandardMaterial({ color: 0x4AA6E0, roughness: 0.3, flatShading: true, polygonOffset: true, polygonOffsetFactor: -2 })); lk.rotation.x = -Math.PI / 2; lk.position.set(W(0.3, -0.05).x, 0.16, W(0.3, -0.05).z); root.add(lk); claim(lk.position.x, lk.position.z, 28);
          for (let i = 0; i < 6; i++) claim(cv.getPoint(i / 6 + 0.08).x, cv.getPoint(i / 6 + 0.08).z, 14);
          const wm = W(0.3, -0.05); const m = drop('t_watermill', wm.x + 32, wm.z + 6, 6.5, Math.PI, 5); claim(wm.x + 32, wm.z + 6, 9);
          // stone bridge under the road where it crosses
          const tb = tAt(1.32, 0.42), f = frameAt(tb);
          for (let k = -2; k <= 2; k++) { const q = frameAt(tb + k * 0.0085); const o = K('n_bridge_stoneRound'); o.scale.set(18, 18, 18); o.position.set(q.p.x, q.p.y - 5.6, q.p.z); o.rotation.y = yawL(q); root.add(o); }
        })();
        // ---------- ZONE 3: MEADOW + WINDMILL ----------
        { const t = tAt(0.8, 1.22), p = off(t, 38); if (free(p.x, p.z, 16)) { claim(p.x, p.z, 16); drop('t_windmill', p.x, p.z, 11, p.f.yaw, 17); const b = K('t_cart'); } }
        for (let i = 0; i < 90; i++) { const t = tAt(0.9 - (i % 30) * 0.03, 1.2 + (i % 5) * 0.02); const p = off(t, (SR() < 0.5 ? -1 : 1) * (11 + SR() * 16)); if (!free(p.x, p.z, 1.5)) continue; drop(['n_flower_redA', 'n_flower_purpleA', 'n_flower_yellowA'][i % 3], p.x, p.z, 7, SR() * 6); }
        // ---------- ZONE 4: CASTLE GATEHOUSE (the road drives through it) ----------
        (function castle() {
          const tg = tAt(-0.9, 1.3), f = frameAt(tg), S = 20;
          const gate = K('c_wall-doorway'); gate.scale.set(S, S, S * 1.9); gate.position.set(f.p.x, f.p.y - 0.5, f.p.z); gate.rotation.y = yawL(f); root.add(gate);
          [-1, 1].forEach(sd => {
            const o = off(tg, sd * 60), twr = new THREE.Group(); ['c_tower-hexagon-base', 'c_tower-hexagon-mid', 'c_tower-hexagon-roof'].forEach((n, i) => { const m = K(n); m.position.y = [0, 1.31, 1.77][i]; twr.add(m); });
            twr.scale.setScalar(16); twr.position.set(o.x, 0, o.z); root.add(twr); claim(o.x, o.z, 14);
            [1, 2].forEach(k => { const q = off(tg, sd * (24 + k * 12 * 0 + (k - 1) * 18)), w = K('c_wall'); w.scale.set(S * 0.6, S * 0.6, S * 0.6); w.position.set(q.x, 0, q.z); w.rotation.y = yawL(f); root.add(w); });
          });
          claim(f.p.x, f.p.z, 40);
        })();
        // ---------- ZONE 5: SIEGE CAMP ----------
        { const t = tAt(-1.58, 0.25);
          [['c_siege-catapult', 30, 6], ['c_siege-trebuchet', 44, 7], ['c_siege-catapult', 58, 6], ['c_siege-trebuchet', 40, 7]].forEach((m, i) => { const p = off((t + (i - 1.5) * 0.02 + 1) % 1, -m[1] * (i % 2 ? 1 : 0.9)); if (!free(p.x, p.z, 8)) return; claim(p.x, p.z, 8); drop(m[0], p.x, p.z, m[2] * 1.6, p.f.yaw + 1.2 * (i % 2 ? -1 : 1)); });
          for (let i = 0; i < 4; i++) { const p = off((t + i * 0.012 + 0.03) % 1, 24 + (i % 2) * 8); if (!free(p.x, p.z, 4)) continue; claim(p.x, p.z, 4); drop('n_tent_smallClosed', p.x, p.z, 12, SR() * 6); }
          const cf = off((t + 0.05) % 1, 26); drop('n_campfire_logs', cf.x, cf.z, 14); }
        // ---------- TREES: kit trees scattered clear of the road, houses and water ----------
        const TR = [['t_tree', 3.6], ['t_tree-high', 3.2], ['c_tree-large', 5.5], ['n_tree_default', 7], ['n_tree_fat', 7], ['n_tree_pineDefaultA', 7], ['n_tree_pineDefaultB', 7]];
        for (let i = 0; i < 700 && used.length < 420; i++) {
          const x = (SR() - 0.5) * 520, z = (SR() - 0.5) * 460, tr = TR[Math.floor(SR() * TR.length)], s = tr[1] * (0.8 + SR() * 0.6);
          if (!free(x, z, 7)) continue; claim(x, z, 5);
          drop(tr[0], x, z, s, SR() * 6.28);
        }
      });
    }
    if (THEME && THEME.id === 'ice') {
      // falling snow
      (function () {
        const n = 650, pos = new Float32Array(n * 3), seed = [];
        for (let i = 0; i < n; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 360;
          pos[i * 3 + 1] = Math.random() * 70;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 360;
          seed.push(0.5 + Math.random());
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.85, sizeAttenuation: true, transparent: true, opacity: 0.9 }));
        root.add(pts);
        anim.push((dt, t) => {
          const a = g.attributes.position.array;
          for (let i = 0; i < n; i++) {
            a[i * 3 + 1] -= dt * 5.5 * seed[i];
            a[i * 3] += Math.sin(t * 0.9 + i) * dt * 0.8;
            if (a[i * 3 + 1] < 0) a[i * 3 + 1] = 70;
          }
          g.attributes.position.needsUpdate = true;
        });
      })();
      // ice crystals near the road
      for (let i = 0; i < 14; i++) {
        const t = (i * 0.071 + 0.03) % 1, f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 5 + (i % 3) * 3;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (!farFromTrack(x, z, TRACK_W / 2 + 3)) continue;
        const h = 1.8 + (i % 3) * 0.9;
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0),
          new THREE.MeshStandardMaterial({ color: 0xA9D8F8, emissive: 0x5AA7E8, emissiveIntensity: 0.3, flatShading: true, transparent: true, opacity: 0.92 }));
        m.position.set(x, h * 0.5, z); m.scale.y = h; m.rotation.y = i * 0.9; root.add(m);
      }
      // frozen pond + igloo on the infield
      (function () {
        const px = -60, pz = 40;
        if (farFromTrack(px, pz, 20)) {
          const pond = new THREE.Mesh(new THREE.CircleGeometry(12, 22),
            new THREE.MeshStandardMaterial({ color: 0xA9D8F0, flatShading: true, roughness: 0.12 }));
          pond.rotation.x = -Math.PI / 2; pond.position.set(px, 0.02, pz); root.add(pond);
          const rim = new THREE.Mesh(new THREE.RingGeometry(11.4, 12.6, 22),
            new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
          rim.rotation.x = -Math.PI / 2; rim.position.set(px, 0.03, pz); root.add(rim);
        }
        const ix = -84, iz = -30;
        if (farFromTrack(ix, iz, 12)) {
          const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshStandardMaterial({ color: 0xF2F8FF, flatShading: true }));
          dome.position.set(ix, 0, iz); root.add(dome);
          const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.6),
            new THREE.MeshStandardMaterial({ color: 0xD8E8F8, flatShading: true }));
          door.position.set(ix, 0.8, iz + 3.4); root.add(door);
        }
      })();
    }
    if (THEME && THEME.id === 'candy') {
      // striped candy canes along the road
      const stripeTex = (function () {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, 64, 64);
        ctx.strokeStyle = '#FF4A6A'; ctx.lineWidth = 12;
        for (let i = -2; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 20 - 10, 74); ctx.lineTo(i * 20 + 40, -10); ctx.stroke(); }
        const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
      })();
      const caneM = new THREE.MeshStandardMaterial({ map: stripeTex, flatShading: true, roughness: 0.6 });
      for (let i = 0; i < 10; i++) {
        const t = (i * 0.097 + 0.06) % 1, f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 4.5 + (i % 2) * 2;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (f.p.y > 6 || !farFromTrack(x, z, TRACK_W / 2 + 3)) continue;
        const g = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 4.6, 9), caneM);
        stem.position.y = 2.3; g.add(stem);
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.34, 8, 12, Math.PI), caneM);
        hook.position.y = 4.6; g.add(hook);
        g.position.set(x, f.p.y, z); g.rotation.y = i; root.add(g);
      }
      // gumdrop dots
      const gumCols = [0xFF6FA5, 0x7BE0C3, 0xFFD23F, 0xC9B8EF, 0xFF8A66];
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * Math.PI * 2 + 0.41, r = 60 + ((i * 47) % 120);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!farFromTrack(x, z, TRACK_W / 2 + 4)) continue;
        const d = new THREE.Mesh(new THREE.SphereGeometry(1.1 + (i % 3) * 0.4, 8, 6),
          new THREE.MeshStandardMaterial({ color: gumCols[i % 5], flatShading: true }));
        d.position.set(x, 0.5, z); d.scale.y = 0.8; root.add(d);
      }
      // giant soft-serve peaks where plain pyramids used to sit (the "mountains" of Candy Canyon)
      (function () {
        function softServe(x, z, s, scoop) {
          const g = new THREE.Group();
          const coneM = new THREE.MeshStandardMaterial({ color: 0xD9A05B, flatShading: true });
          const cone = new THREE.Mesh(new THREE.ConeGeometry(18, 20, 9), coneM);
          cone.position.y = 10; cone.rotation.x = Math.PI; g.add(cone); // waffle cone, tip down
          const scM = new THREE.MeshStandardMaterial({ color: scoop, flatShading: true });
          const sc1 = new THREE.Mesh(new THREE.SphereGeometry(19, 10, 8), scM); sc1.position.y = 22; g.add(sc1);
          const sc2 = new THREE.Mesh(new THREE.SphereGeometry(14, 10, 8),
            new THREE.MeshStandardMaterial({ color: 0xFFF6FB, flatShading: true })); sc2.position.y = 33; g.add(sc2);
          const dollop = new THREE.Mesh(new THREE.ConeGeometry(6, 8, 8), scM); dollop.position.y = 43; g.add(dollop);
          const cherry = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 6),
            new THREE.MeshStandardMaterial({ color: 0xE83A50, flatShading: true })); cherry.position.y = 49; g.add(cherry);
          g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 0.7; root.add(g);
        }
        softServe(9, 9, 1.0, 0xFF9FCB);      // the big strawberry peak the track climbs around
        softServe(-38, 44, 0.6, 0x7BE0C3);   // mint
        softServe(46, 48, 0.55, 0xFFD23F);   // mango
      })();
      // horizon ring of giant candy where other maps have mountains
      (function () {
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2 + 0.31, r = 215 + ((i * 41) % 60);
          const x = Math.cos(a) * r, z = Math.sin(a) * r, kind = i % 3;
          const g = new THREE.Group();
          if (kind === 0) { // giant lollipop
            const c = [0xFF6FA5, 0x7BE0C3, 0xFFD23F][i % 3];
            const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 14, 7),
              new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true })); stick.position.y = 7; g.add(stick);
            const ball = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 8),
              new THREE.MeshStandardMaterial({ color: c, flatShading: true })); ball.position.y = 15; g.add(ball);
            const band = new THREE.Mesh(new THREE.TorusGeometry(5, 0.9, 6, 14),
              new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
            band.position.y = 15; band.rotation.x = Math.PI / 2; g.add(band);
            g.scale.setScalar(3.2 + (i % 3));
          } else if (kind === 1) { // giant candy cane
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 16, 9), caneM); stem.position.y = 8; g.add(stem);
            const hook = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.9, 8, 12, Math.PI), caneM); hook.position.y = 16; g.add(hook);
            g.scale.setScalar(3.4);
          } else { // wrapped candy lying on the frosting
            const c = [0xC9B8EF, 0xFF8A66][i % 2];
            const bodyM = new THREE.MeshStandardMaterial({ color: c, flatShading: true });
            const body = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 7, 9), bodyM);
            body.rotation.z = Math.PI / 2; body.position.y = 3.4; g.add(body);
            [-1, 1].forEach(sd => {
              const tw = new THREE.Mesh(new THREE.ConeGeometry(3.0, 3.4, 7), bodyM);
              tw.rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2; tw.position.set(sd * 5.2, 3.4, 0); g.add(tw);
            });
            g.scale.setScalar(2.6); g.rotation.y = i * 0.9;
          }
          g.position.set(x, 0, z); g.rotation.y += i * 0.7; root.add(g);
        }
      })();
      // sprinkles scattered on the frosting ground
      (function () {
        const spCols = [0xFF6FA5, 0x7BE0C3, 0xFFD23F, 0xC9B8EF, 0xFF8A66, 0xFFFFFF];
        for (let i = 0; i < 160; i++) {
          const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 170;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (!farFromTrack(x, z, TRACK_W / 2 + 2)) continue;
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.18),
            new THREE.MeshStandardMaterial({ color: spCols[i % 6], flatShading: true }));
          sp.position.set(x, 0.08, z); sp.rotation.y = Math.random() * Math.PI; root.add(sp);
        }
      })();
    }
    if (THEME && THEME.id === 'forest') {
      // giant mushrooms
      for (let i = 0; i < 12; i++) {
        const t = (i * 0.083 + 0.05) % 1, f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 4.5 + (i % 3) * 2.5;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (!farFromTrack(x, z, TRACK_W / 2 + 3)) continue;
        const g = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 1.7, 8),
          new THREE.MeshStandardMaterial({ color: 0xF5E9D0, flatShading: true }));
        stem.position.y = 0.85; g.add(stem);
        const capCol = [0xE84A4A, 0x9B59B6, 0xFF8A66][i % 3];
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1.35, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: capCol, flatShading: true }));
        cap.position.y = 1.55; g.add(cap);
        for (let d = 0; d < 4; d++) {
          const dot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0),
            new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
          const da = d / 4 * Math.PI * 2 + i;
          dot.position.set(Math.cos(da) * 0.75, 2.15 + (d % 2) * 0.25, Math.sin(da) * 0.75); g.add(dot);
        }
        g.position.set(x, f.p.y * 0, z); g.rotation.y = i; g.scale.setScalar(1 + (i % 3) * 0.3); root.add(g);
      }
      // fireflies drifting through the trees
      (function () {
        const n = 110, pos = new Float32Array(n * 3), base = [];
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 150;
          const bx = Math.cos(a) * r, bz = Math.sin(a) * r, by = 1 + Math.random() * 6;
          base.push([bx, by, bz]); pos.set([bx, by, bz], i * 3);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xE8FF9A, size: 0.55, sizeAttenuation: true, transparent: true, opacity: 0.95 }));
        root.add(pts);
        anim.push((dt, t) => {
          const a = g.attributes.position.array;
          for (let i = 0; i < n; i++) {
            a[i * 3] = base[i][0] + Math.sin(t * 0.7 + i * 1.7) * 2.4;
            a[i * 3 + 1] = base[i][1] + Math.sin(t * 1.1 + i) * 1.1;
            a[i * 3 + 2] = base[i][2] + Math.cos(t * 0.6 + i * 2.3) * 2.4;
          }
          g.attributes.position.needsUpdate = true;
          pts.material.opacity = 0.75 + Math.sin(t * 2.2) * 0.2;
        });
      })();
      // fallen logs
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2 + 1.1, r = 46 + ((i * 37) % 70);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!farFromTrack(x, z, TRACK_W / 2 + 5)) continue;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 4.4, 8),
          new THREE.MeshStandardMaterial({ color: 0x4A3626, flatShading: true }));
        log.position.set(x, 0.55, z); log.rotation.z = Math.PI / 2; log.rotation.y = i * 1.3; root.add(log);
      }
      // jungle canopy giants: huge trees whose crowns hang over the roadside
      for (let i = 0; i < 9; i++) {
        const t2 = (i * 0.107 + 0.06) % 1, f = frameAt(t2);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 6.5;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (!farFromTrack(x, z, TRACK_W / 2 + 3)) continue;
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 13, 7),
          new THREE.MeshStandardMaterial({ color: 0x4A3626, flatShading: true }));
        trunk.position.y = 6.5; g.add(trunk);
        const cM1 = new THREE.MeshStandardMaterial({ color: 0x1E6A3C, flatShading: true, roughness: 1 });
        const cM2 = new THREE.MeshStandardMaterial({ color: 0x2A8A4A, flatShading: true, roughness: 1 });
        [[0, 13.5, 0, 5.2, 0], [-f.nx * side * 6, 12.2, -f.nz * side * 6, 4.4, 1], [f.nx * side * 2, 14.6, f.nz * side * 2, 3.6, 0]].forEach(c => {
          const b = new THREE.Mesh(new THREE.IcosahedronGeometry(c[3], 0), c[4] ? cM2 : cM1);
          b.position.set(c[0], c[1], c[2]); b.scale.y = 0.62; g.add(b);
        });
        g.position.set(x, f.p.y, z); root.add(g);
        anim.push((dt, t) => { g.rotation.z = Math.sin(t * 0.6 + i * 1.3) * 0.012; });
      }
      // vine arches draped over the road
      for (let i = 0; i < 4; i++) {
        const t2 = [0.14, 0.38, 0.62, 0.86][i], f = frameAt(t2);
        if (f.p.y > 4) continue;
        const g = new THREE.Group();
        const woodM = new THREE.MeshStandardMaterial({ color: 0x3E5A34, flatShading: true, roughness: 1 });
        const span = TRACK_W + 10;
        [-1, 1].forEach(sd => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 10, 7), woodM);
          post.position.set(sd * (span / 2), 5, 0); g.add(post);
          const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 0),
            new THREE.MeshStandardMaterial({ color: 0x1E6A3C, flatShading: true, roughness: 1 }));
          crown.position.set(sd * (span / 2), 10.6, 0); crown.scale.y = 0.6; g.add(crown);
        });
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, span, 7), woodM);
        branch.rotation.z = Math.PI / 2; branch.position.y = 9.6; g.add(branch);
        const vines = [];
        for (let k = -3; k <= 3; k++) {
          const len = 3.2 + ((k * k + i) % 3);
          const vg = new THREE.Group(); vg.position.set(k * 2.2, 9.6, 0);
          const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, len, 5),
            new THREE.MeshStandardMaterial({ color: 0x2E7A3E, flatShading: true, roughness: 1 }));
          vine.position.y = -len / 2; vg.add(vine);
          const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0),
            new THREE.MeshStandardMaterial({ color: 0x3E9A50, flatShading: true }));
          tuft.position.y = -len; vg.add(tuft);
          g.add(vg); vines.push(vg);
        }
        g.position.set(f.p.x, f.p.y, f.p.z);
        g.rotation.y = Math.atan2(-f.nz, f.nx);
        root.add(g);
        anim.push((dt, t) => { vines.forEach((v, k) => { v.rotation.x = Math.sin(t * 0.9 + i * 1.7 + k) * 0.07; }); });
      }
      // drifting ground mist
      (function () {
        const mistTex = circleTexture(ctx => {
          const gr = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
          gr.addColorStop(0, 'rgba(235,255,235,.5)'); gr.addColorStop(1, 'rgba(235,255,235,0)');
          ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 256);
        });
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2 + 0.4, r = 40 + ((i * 53) % 130);
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (!farFromTrack(x, z, 10)) continue;
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.16, depthWrite: false }));
          sp.position.set(x, 2.2, z); sp.scale.set(34 + (i % 3) * 14, 12 + (i % 3) * 4, 1); root.add(sp);
          anim.push((dt, t) => { sp.position.x = x + Math.sin(t * 0.12 + i * 1.7) * 9; sp.material.opacity = 0.13 + Math.sin(t * 0.4 + i) * 0.05; });
        }
      })();
    }
    if (THEME && THEME.id === 'volcano') {
      // the volcano itself: basalt cone + glowing crater + smoke, on a clear spot
      (function () {
        let vx = 26, vz = 96;
        for (let tries = 0; tries < 8 && !farFromTrack(vx, vz, 44); tries++) { vx += 34; vz = -vz; }
        if (!farFromTrack(vx, vz, 44)) return;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(30, 36, 8),
          new THREE.MeshStandardMaterial({ color: 0x4A3A44, flatShading: true, roughness: 1 }));
        cone.position.set(vx, 16, vz); root.add(cone);
        const crater = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 8.4, 3.4, 8),
          new THREE.MeshStandardMaterial({ color: 0x2A2026, flatShading: true }));
        crater.position.set(vx, 34.5, vz); root.add(crater);
        const lava = new THREE.Mesh(new THREE.CircleGeometry(6.2, 10),
          new THREE.MeshBasicMaterial({ color: 0xFF7A2A }));
        lava.rotation.x = -Math.PI / 2; lava.position.set(vx, 36.3, vz); root.add(lava);
        const lavaGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, color: 0xFF8A3A, opacity: 0.85 }));
        lavaGlow.position.set(vx, 38, vz); lavaGlow.scale.set(34, 22, 1); root.add(lavaGlow);
        // lava dribbles down the flank
        for (let i = 0; i < 4; i++) {
          const a = i / 4 * Math.PI * 2 + 0.5;
          const drib = new THREE.Mesh(new THREE.BoxGeometry(1.1, 14, 0.4),
            new THREE.MeshBasicMaterial({ color: 0xFF8A3A }));
          drib.position.set(vx + Math.cos(a) * 9.5, 26, vz + Math.sin(a) * 9.5);
          drib.rotation.y = -a; drib.rotation.x = 0.42; root.add(drib);
        }
        const smokeM = new THREE.MeshStandardMaterial({ color: 0x8A7E84, flatShading: true, transparent: true, opacity: 0.75 });
        const puffs = [];
        for (let i = 0; i < 5; i++) {
          const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + i * 0.5, 0), smokeM);
          root.add(p); puffs.push(p);
        }
        anim.push((dt, t) => {
          puffs.forEach((p, i) => {
            const cyc = (t * 0.35 + i / 5) % 1;
            p.position.set(vx + Math.sin(t * 0.6 + i) * (1 + cyc * 4), 37 + cyc * 16, vz + Math.cos(t * 0.5 + i) * (1 + cyc * 3));
            p.material.opacity = 0.75 * (1 - cyc);
            p.scale.setScalar(0.7 + cyc * 1.6);
          });
        });
      })();
      // rising embers all over the infield
      (function () {
        const n = 140, pos = new Float32Array(n * 3), seed = [];
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 160;
          pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 26; pos[i * 3 + 2] = Math.sin(a) * r;
          seed.push(0.4 + Math.random());
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xFF9A3A, size: 0.6, sizeAttenuation: true, transparent: true, opacity: 0.95 }));
        root.add(pts);
        anim.push((dt, t) => {
          const a = g.attributes.position.array;
          for (let i = 0; i < n; i++) {
            a[i * 3 + 1] += dt * 4.5 * seed[i];
            a[i * 3] += Math.sin(t * 1.3 + i) * dt * 0.7;
            if (a[i * 3 + 1] > 30) a[i * 3 + 1] = 0.5;
          }
          g.attributes.position.needsUpdate = true;
        });
      })();
      // lava pools near the road
      for (let i = 0; i < 4; i++) {
        const t = (i * 0.23 + 0.11) % 1, f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 9;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (!farFromTrack(x, z, 9)) continue;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(4.2, 12),
          new THREE.MeshBasicMaterial({ color: 0xFF6A1A }));
        pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.04, z); root.add(pool);
        const rim = new THREE.Mesh(new THREE.RingGeometry(3.9, 5.0, 12),
          new THREE.MeshStandardMaterial({ color: 0x2A2026, flatShading: true }));
        rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.05, z); root.add(rim);
      }
    }
    if (THEME && THEME.id === 'space') {
      // starfield sky dome: deep-space gradient with a violet horizon glow
      (function () {
        const cv = document.createElement('canvas'); cv.width = 16; cv.height = 256;
        const ctx = cv.getContext('2d');
        const gr = ctx.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#070418'); gr.addColorStop(0.45, '#151040');
        gr.addColorStop(0.75, '#2E1E6E'); gr.addColorStop(1, '#5A3FA8');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, 16, 256);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(460, 24, 16),
          new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.BackSide, fog: false }));
        root.add(dome);
        // soft nebula glows
        [[0xC98FFF, -190, 120, -190, 150, 90], [0x7FE8FF, 210, 140, -120, 120, 70], [0xFF8AC9, 40, 170, 240, 130, 80]].forEach(n => {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: n[0], transparent: true, opacity: 0.35, fog: false, depthWrite: false }));
          sp.position.set(n[1], n[2], n[3]); sp.scale.set(n[4], n[5], 1); root.add(sp);
        });
      })();
    }
    if (THEME && THEME.id === 'beach') {
      // ocean out to the horizon + gentle bobbing buoys
      (function () {
        const sea = new THREE.Mesh(new THREE.CircleGeometry(700, 40),
          new THREE.MeshStandardMaterial({ color: 0x3FC2E8, flatShading: true, roughness: 0.18 }));
        sea.rotation.x = -Math.PI / 2; sea.position.y = -2.2; root.add(sea);
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2 + 0.8, r = 330 + (i % 2) * 40;
          const b = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6),
            new THREE.MeshStandardMaterial({ color: i % 2 ? 0xFF5A6E : 0xFFE08A, flatShading: true }));
          b.position.set(Math.cos(a) * r, -0.6, Math.sin(a) * r); root.add(b);
          anim.push((dt, t) => { b.position.y = -0.6 + Math.sin(t * 1.1 + i * 2) * 0.5; });
        }
      })();
      // striped beach balls
      const ballTex = (function () {
        const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
        const ctx = cv.getContext('2d');
        const cols = ['#FF5A6E', '#FFFFFF', '#4FC8E8', '#FFFFFF', '#FFD23F', '#FFFFFF'];
        cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(i * 22, 0, 22, 64); });
        return new THREE.CanvasTexture(cv);
      })();
      for (let i = 0; i < 8; i++) {
        const t = (i * 0.12 + 0.07) % 1, f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 5 + (i % 3) * 3;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (f.p.y > 3 || !farFromTrack(x, z, TRACK_W / 2 + 3)) continue;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10),
          new THREE.MeshStandardMaterial({ map: ballTex, flatShading: true }));
        b.position.set(x, 0.95, z); b.rotation.y = i * 1.4; root.add(b);
        anim.push((dt, tt) => { b.rotation.y += dt * 0.4; b.position.y = 0.95 + Math.abs(Math.sin(tt * 1.4 + i)) * 0.12; });
      }
      // umbrellas: pole + striped cone
      const umbCols = [0xFF5A6E, 0x4FC8E8, 0xFFD23F, 0xFF8A66];
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + 0.55, r = 55 + ((i * 43) % 90);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!farFromTrack(x, z, TRACK_W / 2 + 5)) continue;
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6),
          new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
        pole.position.y = 1.7; g.add(pole);
        const top = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.3, 8),
          new THREE.MeshStandardMaterial({ color: umbCols[i % 4], flatShading: true }));
        top.position.y = 3.6; g.add(top);
        g.position.set(x, 0, z); g.rotation.y = i; root.add(g);
      }
      // shoreline foam: one static band hugging the sand edge + one pulsing outward
      (function () {
        const foamMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.5 });
        const foam = new THREE.Mesh(new THREE.RingGeometry(393, 401, 72), foamMat);
        foam.rotation.x = -Math.PI / 2; foam.position.y = -0.02; root.add(foam);
        const wave = new THREE.Mesh(new THREE.RingGeometry(404, 409, 72),
          new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.35 }));
        wave.rotation.x = -Math.PI / 2; wave.position.y = -1.4; root.add(wave);
        anim.push((dt, t) => {
          const k = (t % 3.2) / 3.2;
          wave.scale.setScalar(1 + k * 0.06);
          wave.material.opacity = 0.38 * (1 - k);
        });
      })();
      // lighthouse on a rock outcrop in the sea - rotating beam
      (function () {
        const lx = -300, lz = 300; // r ~ 424, past the shore
        const g = new THREE.Group();
        const rock = new THREE.Mesh(new THREE.ConeGeometry(16, 12, 7),
          new THREE.MeshStandardMaterial({ color: 0x8A8E96, flatShading: true, roughness: 1 }));
        rock.position.y = -2.2 + 5; g.add(rock);
        const stripeTex = (function () {
          const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128;
          const ctx = cv.getContext('2d');
          for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FF4D3D'; ctx.fillRect(0, i * 16, 32, 16); }
          return new THREE.CanvasTexture(cv);
        })();
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 26, 10),
          new THREE.MeshStandardMaterial({ map: stripeTex, flatShading: true, roughness: 0.8 }));
        tower.position.y = 3.8 + 13; g.add(tower);
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.4, 8),
          new THREE.MeshStandardMaterial({ color: 0x2A2E36, flatShading: true }));
        lamp.position.y = 3.8 + 26 + 2.2; g.add(lamp);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFF2B0, fog: false }));
        bulb.position.y = lamp.position.y; g.add(bulb);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3, 8),
          new THREE.MeshStandardMaterial({ color: 0xFF4D3D, flatShading: true }));
        cap.position.y = lamp.position.y + 3.6; g.add(cap);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 46, 8, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xFFF2B0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, fog: false, depthWrite: false }));
        beam.rotation.z = Math.PI / 2; // point the cone sideways
        const pivot = new THREE.Group();
        pivot.position.y = lamp.position.y;
        beam.position.x = 25; pivot.add(beam); g.add(pivot);
        anim.push((dt) => { pivot.rotation.y += dt * 0.55; });
        g.position.set(lx, 0, lz); root.add(g);
      })();
      // boardwalk arc along the shore + a pier jutting out to sea
      (function () {
        const wood = new THREE.MeshStandardMaterial({ color: 0xB08A5E, flatShading: true, roughness: 1 });
        const woodDark = new THREE.MeshStandardMaterial({ color: 0x8A6A44, flatShading: true, roughness: 1 });
        function plank(x, y, z, yaw, w, l) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, l), wood);
          p.position.set(x, y, z); p.rotation.y = yaw; root.add(p);
        }
        function post(x, yTop, z, h) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, h, 6), woodDark);
          p.position.set(x, yTop - h / 2, z); root.add(p);
        }
        for (let i = 0; i < 26; i++) {
          const a = 0.25 + i * 0.035, r = 378;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          plank(x, 0.5, z, -a, 3.4, 2.2);
          if (i % 3 === 0) { post(x + Math.cos(a) * 1.5, 0.5, z + Math.sin(a) * 1.5, 1.6); post(x - Math.cos(a) * 1.5, 0.5, z - Math.sin(a) * 1.5, 1.6); }
        }
        const pa = 0.68; // pier angle
        for (let i = 0; i < 12; i++) {
          const r = 384 + i * 6.4;
          const x = Math.cos(pa) * r, z = Math.sin(pa) * r;
          plank(x, 0.5, z, -pa + Math.PI / 2, 3.2, 5.6);
          if (i % 2 === 0) {
            post(x + Math.cos(pa + 1.57) * 1.4, 0.5, z + Math.sin(pa + 1.57) * 1.4, 3.6);
            post(x - Math.cos(pa + 1.57) * 1.4, 0.5, z - Math.sin(pa + 1.57) * 1.4, 3.6);
          }
        }
        // lifeguard tower at the pier base
        const bx = Math.cos(pa) * 366, bz = Math.sin(pa) * 366;
        const lg = new THREE.Group();
        [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(o => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 6), woodDark);
          leg.position.set(o[0], 2.2, o[1]); lg.add(leg);
        });
        const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 3), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
        cab.position.y = 5.4; lg.add(cab);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0xFF4D3D, flatShading: true }));
        roof.position.y = 7.2; roof.rotation.y = Math.PI / 4; lg.add(roof);
        lg.position.set(bx, 0, bz); lg.rotation.y = -pa; root.add(lg);
      })();
      // sandcastles near the track
      for (let i = 0; i < 4; i++) {
        const t2 = (i * 0.23 + 0.11) % 1, f = frameAt(t2);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 9 + (i % 3) * 4;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (f.p.y > 2.5 || !farFromTrack(x, z, TRACK_W / 2 + 4)) continue;
        const g = new THREE.Group();
        const sandM = new THREE.MeshStandardMaterial({ color: 0xE0C88E, flatShading: true, roughness: 1 });
        const keep = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 1.8, 8), sandM); keep.position.y = 0.9; g.add(keep);
        const keepTop = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 8), sandM); keepTop.position.y = 2.4; g.add(keepTop);
        for (let k = 0; k < 3; k++) {
          const ta = k / 3 * Math.PI * 2;
          const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.3, 6), sandM);
          tw.position.set(Math.cos(ta) * 2.2, 0.65, Math.sin(ta) * 2.2); g.add(tw);
          const tc = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.8, 6), sandM);
          tc.position.set(Math.cos(ta) * 2.2, 1.7, Math.sin(ta) * 2.2); g.add(tc);
        }
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 5), sandM); pole.position.y = 3.6; g.add(pole);
        const flag = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 4),
          new THREE.MeshStandardMaterial({ color: [0xFF5A6E, 0x4FC8E8, 0xFFD23F, 0x7BE0C3][i % 4], flatShading: true, side: THREE.DoubleSide }));
        flag.scale.z = 0.1; flag.rotation.z = -Math.PI / 2; flag.position.set(0.55, 4.1, 0); g.add(flag);
        g.position.set(x, 0, z); g.rotation.y = i * 1.3; root.add(g);
      }
      // surfboards stuck in the sand
      for (let i = 0; i < 6; i++) {
        const t2 = (i * 0.17 + 0.30) % 1, f = frameAt(t2);
        const side = i % 2 ? -1 : 1, off = TRACK_W / 2 + 6 + (i % 4) * 3;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (f.p.y > 2.5 || !farFromTrack(x, z, TRACK_W / 2 + 3)) continue;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3, 0.14),
          new THREE.MeshStandardMaterial({ color: [0xFF5A6E, 0x4FC8E8, 0xFFD23F, 0x7BE0C3, 0xFF8A66, 0xC98FFF][i % 6], flatShading: true, roughness: 0.5 }));
        b.position.set(x, 1.05, z); b.rotation.set((i % 2 ? 1 : -1) * 0.22, i * 1.1, (i % 3 - 1) * 0.16); root.add(b);
      }
      // lifeguard towers watching the shore side
      for (let i = 0; i < 3; i++) {
        const t = [0.18, 0.52, 0.83][i], f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 8;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (f.p.y > 2.5 || !farFromTrack(x, z, TRACK_W / 2 + 4)) continue;
        const g = new THREE.Group();
        const legM = new THREE.MeshStandardMaterial({ color: 0xE8E2D2, flatShading: true, roughness: 1 });
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(l => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.6, 6), legM);
          leg.position.set(l[0] * 1.1, 2.3, l[1] * 1.1); g.add(leg);
        });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 3),
          new THREE.MeshStandardMaterial({ color: 0xB08A5E, flatShading: true, roughness: 1 }));
        deck.position.y = 4.6; g.add(deck);
        const hut = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 2.2),
          new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true, roughness: 0.9 }));
        hut.position.y = 5.7; g.add(hut);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.5, 2.24),
          new THREE.MeshStandardMaterial({ color: 0xFF5A6E, flatShading: true }));
        stripe.position.y = 5.7; g.add(stripe);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 4),
          new THREE.MeshStandardMaterial({ color: 0xFF5A6E, flatShading: true }));
        roof.position.y = 7.2; roof.rotation.y = Math.PI / 4; g.add(roof);
        g.position.set(x, f.p.y, z); root.add(g);
      }
      // surfboards stuck in the sand
      const surfCols = [0xFF5A6E, 0x4FC8E8, 0xFFD23F, 0x7BE0C3, 0xFF8A66, 0xC98FFF];
      for (let i = 0; i < 6; i++) {
        const t = (i * 0.16 + 0.1) % 1, f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 6 + (i % 3) * 2;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (f.p.y > 2 || !farFromTrack(x, z, TRACK_W / 2 + 3)) continue;
        const b = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 10),
          new THREE.MeshStandardMaterial({ color: surfCols[i], flatShading: true, roughness: 0.6 }));
        b.scale.set(0.34, 1.6, 0.16);
        b.position.set(x, 1.25, z);
        b.rotation.z = 0.24 + (i % 3) * 0.1; b.rotation.y = i * 1.7;
        root.add(b);
      }
      // kites bobbing in the sea breeze
      for (let i = 0; i < 3; i++) {
        const t = [0.28, 0.6, 0.9][i], f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 18;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        const kite = new THREE.Group();
        const sail = new THREE.Mesh(new THREE.OctahedronGeometry(1.2),
          new THREE.MeshStandardMaterial({ color: [0xFF5A6E, 0x4FC8E8, 0xFFD23F][i], flatShading: true }));
        sail.scale.set(1, 1.3, 0.15); kite.add(sail);
        const strG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -15, 0)]);
        kite.add(new THREE.Line(strG, new THREE.LineBasicMaterial({ color: 0xFFFFFF })));
        kite.position.set(x, 24 + i * 4, z); root.add(kite);
        anim.push((dt, tt) => { kite.position.y = 24 + i * 4 + Math.sin(tt * 0.9 + i * 2) * 1.6; kite.rotation.z = Math.sin(tt * 0.7 + i) * 0.15; });
      }
    }
    if (THEME && THEME.id === 'dubai') {
      // golden-hour city: Burj Khalifa centerpiece + lit tower skyline
      const winTex = (function () {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#B8925A'; ctx.fillRect(0, 0, 64, 128);
        for (let y = 4; y < 124; y += 8) for (let x = 4; x < 60; x += 8) {
          ctx.fillStyle = Math.random() < 0.5 ? '#FFE9A8' : (Math.random() < 0.5 ? '#C9A268' : '#E8C88A');
          ctx.fillRect(x, y, 5, 5);
        }
        return new THREE.CanvasTexture(cv);
      })();
      const glassTex = (function () {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#D9BE8E'; ctx.fillRect(0, 0, 64, 128);
        for (let y = 4; y < 124; y += 8) for (let x = 4; x < 60; x += 8) {
          ctx.fillStyle = Math.random() < 0.4 ? '#FFF2C4' : '#C9A868';
          ctx.fillRect(x, y, 5, 5);
        }
        return new THREE.CanvasTexture(cv);
      })();
      // Burj Khalifa on the infield: three tapering tiers + needle
      (function () {
        let bx = 18, bz = 60;
        for (let tries = 0; tries < 8 && !farFromTrack(bx, bz, 26); tries++) { bx -= 30; bz -= 25; }
        if (!farFromTrack(bx, bz, 26)) return;
        const g = new THREE.Group();
        const gm = new THREE.MeshStandardMaterial({ map: glassTex, flatShading: true, roughness: 0.5 });
        [[4.6, 6.2, 26, 13], [3.0, 4.2, 20, 36], [1.6, 2.6, 15, 53.5]].forEach(t => {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(t[0], t[1], t[2], 8), gm);
          m.position.y = t[3]; g.add(m);
        });
        const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.5, 16, 6),
          new THREE.MeshStandardMaterial({ color: 0xE8E2D2, flatShading: true }));
        needle.position.y = 69; g.add(needle);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xFFD23F }));
        beacon.position.y = 77.5; g.add(beacon);
        anim.push((dt, t) => { beacon.material.color.setHex(Math.sin(t * 3) > 0 ? 0xFFD23F : 0xFF8A3A); });
        g.position.set(bx, 0, bz); root.add(g);
      })();
      // skyline ring of lit towers outside the circuit
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2 + 0.12, r = 150 + ((i * 53) % 70);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!farFromTrack(x, z, 18)) continue;
        const w = 10 + (i % 3) * 5, h = 22 + ((i * 29) % 34);
        const tw = new THREE.Mesh(new THREE.BoxGeometry(w, h, w),
          new THREE.MeshStandardMaterial({ map: winTex, flatShading: true, roughness: 0.6 }));
        tw.position.set(x, h / 2 - 1, z); tw.rotation.y = i * 0.4; root.add(tw);
        if (i % 4 === 0) {
          const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.6, 8, 6),
            new THREE.MeshStandardMaterial({ color: 0xE8E2D2, flatShading: true }));
          sp.position.set(x, h + 3, z); root.add(sp);
        }
      }
      // outer ring of golden supertalls where the generic mountains used to sit
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + 0.55, r = 235 + ((i * 47) % 65);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!farFromTrack(x, z, 20)) continue;
        const w = 12 + (i % 3) * 6, h = 40 + ((i * 31) % 42);
        const tw = new THREE.Mesh(new THREE.BoxGeometry(w, h, w),
          new THREE.MeshStandardMaterial({ map: winTex, flatShading: true, roughness: 0.55 }));
        tw.position.set(x, h / 2 - 1, z); tw.rotation.y = i * 0.5; root.add(tw);
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.7, 10, 6),
          new THREE.MeshStandardMaterial({ color: 0xE8C88A, flatShading: true }));
        sp.position.set(x, h + 4, z); root.add(sp);
      }
      // dancing fountain near the start straight
      (function () {
        const f = frameAt(0.055);
        const side = -1, off = TRACK_W / 2 + 10;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (!farFromTrack(x, z, 10)) return;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(6.5, 18),
          new THREE.MeshStandardMaterial({ color: 0x4FC8E8, flatShading: true, roughness: 0.15 }));
        pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.06, z); root.add(pool);
        const rim = new THREE.Mesh(new THREE.RingGeometry(6.1, 7.2, 18),
          new THREE.MeshStandardMaterial({ color: 0xE8E2D2, flatShading: true }));
        rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.07, z); root.add(rim);
        const jets = [];
        const jm = new THREE.MeshStandardMaterial({ color: 0xBFE8FF, flatShading: true, transparent: true, opacity: 0.85 });
        for (let i = 0; i < 5; i++) {
          const j = new THREE.Mesh(new THREE.ConeGeometry(0.4, 3.2, 6), jm);
          const ja = i / 5 * Math.PI * 2;
          j.position.set(x + Math.cos(ja) * (i ? 3 : 0), 1.6, z + Math.sin(ja) * (i ? 3 : 0));
          root.add(j); jets.push(j);
        }
        anim.push((dt, t) => {
          jets.forEach((j, i) => {
            const s = 1 + Math.sin(t * 2.4 + i * 1.3) * 0.55;
            j.scale.y = s; j.position.y = 1.6 * s;
          });
        });
      })();
      // golden lamp posts lining the circuit
      for (let i = 0; i < 18; i++) {
        const t = (i * 0.056 + 0.03) % 1, f = frameAt(t);
        const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 3.2;
        const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
        if (f.p.y > 3 || !farFromTrack(x, z, TRACK_W / 2 + 2.4)) continue;
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 6.4, 6),
          new THREE.MeshStandardMaterial({ color: 0x8A6A44, flatShading: true, roughness: 0.6 }));
        pole.position.y = 3.2; g.add(pole);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xFFE9A8 }));
        globe.position.y = 6.8; g.add(globe);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.5, 6),
          new THREE.MeshStandardMaterial({ color: 0xE8C88A, flatShading: true }));
        cap.position.y = 7.4; g.add(cap);
        g.position.set(x, f.p.y, z); root.add(g);
      }
      // golden frame gate over the home straight
      (function () {
        const f = frameAt(0.0);
        const gold = new THREE.MeshStandardMaterial({ color: 0xD9AE5E, flatShading: true, roughness: 0.35, metalness: 0.4 });
        const g = new THREE.Group();
        const span = TRACK_W + 12;
        [-1, 1].forEach(sd => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 16, 1.6), gold);
          col.position.set(sd * span / 2, 8, 0); g.add(col);
        });
        const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 1.6, 1.8, 1.8), gold);
        beam.position.y = 16; g.add(beam);
        g.position.set(f.p.x, f.p.y, f.p.z);
        g.rotation.y = f.yaw;
        root.add(g);
      })();
    }

    if (!NIGHT && !DESERT && !SKY) {
    [[-39, -124, 1.4], [36, -115, 1.1], [124, -52, 1.5], [104, 72, 1.2], [26, 104, 1.6], [-78, 98, 1.1], [-124, 26, 1.4], [-104, -65, 1.0], [0, -39, 0.9], [16, 36, 0.8], [-31, 13, 1.0], [72, -13, 1.2], [-59, -20, 0.9]]
      .forEach(p => { if (farFromTrack(p[0], p[1], TRACK_W / 2 + 5)) tree(p[0], p[1], p[2]); });
    }
    if (!NIGHT && !DESERT && !SKY) {
    // dense forest belts all around the circuit
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2 + 0.07, r = 108 + ((i * 37) % 78);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (farFromTrack(x, z, TRACK_W / 2 + 5)) tree(x, z, 1.1 + (i % 4) * 0.3);
    }
    }
    if (!NIGHT && !DESERT && !SKY) {
    // pines climbing the mountain flank
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2 + 0.31, rr = 34 + (i * 13) % 16;
      const x = 9 + Math.cos(a) * rr, z = 9 + Math.sin(a) * rr;
      if (farFromTrack(x, z, TRACK_W / 2 + 4)) { tree(x, z, 0.9 + (i % 3) * 0.25); }
    }
    }
    if (!NIGHT) {
    // roadside clusters just off the kerbs (pines; cacti on desert)
    for (let i = 0; i < 26; i++) {
      const t = (i * 0.037 + 0.05) % 1, f = frameAt(t);
      const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 4.5 + (i % 3) * 2.5;
      const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
      if (f.p.y < 2.5 && farFromTrack(x, z, TRACK_W / 2 + 3)) (DESERT ? cactus : tree)(x, z, 1.0 + (i % 3) * 0.3);
    }
    }
    // ============ GLACIER PASS identity: giant snow-covered pines, falling snow, slippery snow patches ============
    function snowPine(x, z, s) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 2.0, 6),
        new THREE.MeshStandardMaterial({ color: 0x4A382C, flatShading: true }));
      trunk.position.y = 1.0; g.add(trunk);
      [[2.6, 3.2, 2.8], [2.0, 2.6, 5.0], [1.4, 2.0, 6.8]].forEach(tr2 => {
        const r = tr2[0], h = tr2[1], y = tr2[2];
        const green = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7),
          new THREE.MeshStandardMaterial({ color: 0x1E6E5A, flatShading: true }));
        green.position.y = y; g.add(green);
        // snow blanket on each tier
        const snowC = new THREE.Mesh(new THREE.ConeGeometry(r * 0.85, h * 0.5, 7),
          new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
        snowC.position.y = y + h * 0.32; g.add(snowC);
      });
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 7),
        new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true }));
      tip.position.y = 8.0; g.add(tip);
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.3; root.add(g);
    }
    // GLB packed as base64 across part files (GitHub upload endpoint rejects binaries) - same pattern as car models
    function loadGLBparts(files, onload, onerr) {
      if (typeof THREE.GLTFLoader !== 'function') { onerr && onerr(); return; }
      Promise.all(files.map(u => fetch(u).then(r => r.json())))
        .then(parts => {
          const b64 = parts.map(p => p.data).join('');
          const bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
          for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
          new THREE.GLTFLoader().parse(u8.buffer, '', onload, onerr);
        }).catch(onerr);
    }

    if (THEME && THEME.id === 'worldcup') {
      // ============ WORLD CUP: packed stadium start -> plain sky road -> trophy platform ============
      // one run: grid on the platform straight over the stadium bowl, climb into the sky,
      // 5 checkpoint gates on the sky road, then back down to the trophy platform finish.
      const crowdCols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF9DB8, 0xC9B8EF, 0xFFFFFF, 0xFF8A66];
      const dummy = new THREE.Object3D();

      // --- sky-road support pillars down to the ground (the road floats, no embankment)
      (function () {
        const pilM = new THREE.MeshStandardMaterial({ color: 0xF2F4FA, flatShading: true, roughness: 1 });
        const goldM = new THREE.MeshStandardMaterial({ color: 0xFFD23F, flatShading: true, roughness: 0.4, metalness: 0.5 });
        let pi = 0;
        for (let i = 0; i < 200; i += 3) {
          const f = frameAt(i / 200);
          if (f.p.y < 1.5) continue;
          const h = f.p.y + 0.4;
          const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, h, 8), (pi++ % 4 === 0) ? goldM : pilM);
          pil.position.set(f.p.x, h / 2 - 0.4, f.p.z); root.add(pil);
        }
      })();

      // --- CHECKPOINT GATES on the sky road
      const cpTs = [0.10, 0.26, 0.45, 0.62, 0.80];
      const cpNames = ['SKY CLIMB', 'SPIRAL TOWER', 'CLOUD ESSES', 'STAR JUMP', 'TROPHY DIVE'];
      cpTs.forEach((ct, ci) => {
        const f = frameAt(ct);
        const g = new THREE.Group();
        const poleM = new THREE.MeshStandardMaterial({ color: 0x2A3040, flatShading: true, roughness: 1 });
        [-1, 1].forEach(sd => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 8.5, 8), poleM);
          pole.position.set(sd * (TRACK_W / 2 + 2.2), 4.25, 0); g.add(pole);
        });
        const gateTex = (function () {
          const cv = document.createElement('canvas'); cv.width = 512; cv.height = 80;
          const ctx = cv.getContext('2d');
          ctx.fillStyle = '#2A3040'; ctx.fillRect(0, 0, 512, 80);
          ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 504, 72);
          ctx.fillStyle = '#FFD23F';
          const gateTxt = 'CHECKPOINT ' + (ci + 1) + ' - ' + cpNames[ci];
          let gfs = 40; ctx.font = '900 ' + gfs + 'px "Archivo Black", sans-serif';
          while (gfs > 16 && ctx.measureText(gateTxt).width > 470) { gfs -= 2; ctx.font = '900 ' + gfs + 'px "Archivo Black", sans-serif'; }
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(gateTxt, 256, 44);
          return new THREE.CanvasTexture(cv);
        })();
        const gateMat = new THREE.MeshStandardMaterial({ map: gateTex, side: THREE.FrontSide, roughness: 1 });
        const gb = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_W + 4, 1.6), gateMat);
        gb.position.y = 8.2; g.add(gb);
        const gb2 = gb.clone(); gb2.rotation.y = Math.PI; g.add(gb2);
        g.position.set(f.p.x, f.p.y, f.p.z); g.rotation.y = f.yaw; root.add(g);
      });

      // --- clouds drifting around the sky road (kept clear of the stadium bowl)
      (function () {
        for (let i = 0; i < 14; i++) {
          const t = 0.08 + i * 0.055;
          const f = frameAt(t);
          const side = i % 2 ? 1 : -1;
          const off = 24 + (i % 3) * 14;
          lowCloud(f.p.x + f.nx * side * off, f.p.y - 9 - (i % 4) * 3, f.p.z + f.nz * side * off, 1.3 + (i % 3) * 0.5);
        }
      })();

      // --- THE STADIUM: real CC0 soccer stadium model under the start/finish straight,
      //     bowl packed with a bouncing crowd, fireworks overhead.
      //     Model: "Football stadium" by grab3d.com (CC0, no attribution required);
      //     trophy: "World cup trophy" by Novrak Baxseliyev, printables.com/model/635405 (CC0/Public Domain)
      const stadC = { x: 0, z: -78 };  // bowl centered on the start straight: the road crosses the open pitch, stands wrap the race
      const stadDir = new THREE.Vector3(1.55, 0, 0.16).normalize();
      const stadGrp = new THREE.Group();
      stadGrp.position.set(stadC.x, 0, stadC.z);
      stadGrp.rotation.y = Math.atan2(-stadDir.z, stadDir.x);
      root.add(stadGrp);
      // solid base plinth under the bowl (the GLB stands on slender legs)
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(52, 56, 7, 24),
        new THREE.MeshStandardMaterial({ color: 0xF2F4FA, flatShading: true, roughness: 1 }));
      plinth.scale.z = 0.78; plinth.position.set(stadC.x, 3.5, stadC.z);
      plinth.rotation.y = stadGrp.rotation.y; root.add(plinth);

      function buildFallbackStadium() {
        // primitive stands + pitch if the GLB cannot load
        function wcStand(t, side, rows, cols) {
          const f = frameAt(t);
          const W = cols * 1.05 + 1.2;
          const off = TRACK_W / 2 + 8 + rows * 0.9;
          const bx = f.p.x + f.nx * side * off, bz = f.p.z + f.nz * side * off;
          const g = new THREE.Group();
          const stepCols = [0x3A5A9E, 0x4A6EB8];
          for (let r = 0; r < rows; r++) {
            const st = new THREE.Mesh(new THREE.BoxGeometry(W, 0.75, 1.5),
              new THREE.MeshStandardMaterial({ color: stepCols[r % 2], flatShading: true, roughness: 1 }));
            st.position.set(0, 0.4 + r * 0.75, -r * 1.5); g.add(st);
          }
          g.position.set(bx, f.p.y, bz);
          g.rotation.y = Math.atan2(f.p.x - bx, f.p.z - bz);
          root.add(g);
        }
        wcStand(0.985, -1, 8, 30); wcStand(0.02, -1, 8, 30); wcStand(0.055, 1, 6, 24); wcStand(0.995, 1, 6, 24);
      }

      // packed crowd ringing the bowl seats (bouncing)
      (function () {
        const rowsC = [[34, 25, 16], [38, 28, 22], [42, 31, 28]];
        const per = 130, nC = rowsC.length * per;
        const inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 0),
          new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }), nC);
        const base = [];
        let k = 0;
        rowsC.forEach((row, ri) => {
          for (let i = 0; i < per; i++) {
            const a = (i / per) * Math.PI * 2 + ri * 0.03;
            const x = Math.cos(a) * row[0], z = Math.sin(a) * row[1], y = row[2];
            base.push([x, y, z]);
            dummy.position.set(x, y, z); dummy.updateMatrix();
            inst.setMatrixAt(k, dummy.matrix);
            inst.setColorAt(k, new THREE.Color(crowdCols[(k * 7) % crowdCols.length])); k++;
          }
        });
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        stadGrp.add(inst);
        anim.push((dt, tt) => {
          for (let i = 0; i < nC; i++) {
            const b = base[i];
            dummy.position.set(b[0], b[1] + Math.abs(Math.sin(tt * 2.6 + i * 0.7)) * 0.45, b[2]);
            dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
        });
      })();

      // the stadium model itself (CC0: "Football stadium" by grab3d.com), base64 parts
      loadGLBparts(['stadium1.json', 'stadium2.json', 'stadium3.json', 'stadium4.json', 'stadium5.json', 'stadium6.json', 'stadium7.json', 'stadium8.json',
        'stadium9.json', 'stadium10.json', 'stadium11.json', 'stadium12.json', 'stadium13.json', 'stadium14.json', 'stadium15.json', 'stadium16.json'],
        g => {
          const m = g.scene;
          m.scale.setScalar(1.6);
          stadGrp.add(m);
        }, () => { buildFallbackStadium(); });

      // --- fireworks celebration over the stadium
      (function () {
        const bursts = [];
        const cols = [0xFF5A6E, 0xFFD23F, 0x5EE6AC, 0x9BD8FF, 0xFF9DB8, 0xFFFFFF, 0xFF8A66];
        function spawn(tt) {
          const n = 46, pos = new Float32Array(n * 3), vel = [];
          const cx = stadC.x + (Math.random() - 0.5) * 70, cz = stadC.z + (Math.random() - 0.5) * 46, cy = 40 + Math.random() * 14;
          const col = new THREE.Color(cols[(Math.random() * cols.length) | 0]);
          for (let i = 0; i < n; i++) {
            const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 6 + Math.random() * 5;
            vel.push([Math.sin(ph) * Math.cos(th) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(th) * sp]);
            pos[i * 3] = cx; pos[i * 3 + 1] = cy; pos[i * 3 + 2] = cz;
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          const m = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: 1.15, transparent: true, opacity: 1 }));
          root.add(m);
          bursts.push({ m: m, vel: vel, t0: tt });
        }
        let next = 1;
        anim.push((dt, tt) => {
          if (tt > next) { spawn(tt); next = tt + 0.9 + Math.random() * 1.4; }
          for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i], age = tt - b.t0;
            const arr = b.m.geometry.attributes.position.array;
            for (let j = 0; j < b.vel.length; j++) {
              arr[j * 3] += b.vel[j][0] * dt;
              arr[j * 3 + 1] += (b.vel[j][1] - 4.5 * age) * dt;
              arr[j * 3 + 2] += b.vel[j][2] * dt;
            }
            b.m.geometry.attributes.position.needsUpdate = true;
            b.m.material.opacity = Math.max(0, 1 - age / 2.2);
            if (age > 2.2) { root.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); bursts.splice(i, 1); }
          }
        });
      })();

      // --- THE TROPHY PLATFORM: floating podium disc on the finish straight,
      //     two giant FIFA trophies (CC0 model) + winner's ribbon
      (function () {
        const f = frameAt(0.0);
        const platC = new THREE.Vector3(f.p.x, f.p.y - 0.4, f.p.z);
        const discM = new THREE.MeshStandardMaterial({ color: 0xF2F4FA, flatShading: true, roughness: 0.9 });
        const goldM = new THREE.MeshStandardMaterial({ color: 0xFFD23F, flatShading: true, roughness: 0.25, metalness: 0.55, emissive: 0x996B00, emissiveIntensity: 0.25 });
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(24, 26, 1.4, 28), discM);
        disc.position.copy(platC); root.add(disc);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(24.6, 0.55, 8, 40), goldM);
        rim.rotation.x = Math.PI / 2; rim.position.set(platC.x, platC.y + 0.75, platC.z); root.add(rim);
        const tH = 15;
        function placeTrophy(sd) {
          const bx = f.p.x + f.nx * sd * (TRACK_W / 2 + 4.8), bz = f.p.z + f.nz * sd * (TRACK_W / 2 + 4.8);
          const g = new THREE.Group(); g.position.set(bx, platC.y + 0.7, bz); root.add(g);
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 1.4, 12),
            new THREE.MeshStandardMaterial({ color: 0x1E6A3C, flatShading: true, roughness: 0.6 }));
          plinth.position.y = 0.7; g.add(plinth);
          function primitiveTrophy() {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.8, 3.4, 10), goldM);
            stem.position.y = 1.4 + 1.7; g.add(stem);
            const body = new THREE.Mesh(new THREE.SphereGeometry(2.5, 14, 10), goldM);
            body.position.y = 1.4 + 5.6; body.scale.set(0.75, 1.15, 0.75); g.add(body);
            const globe = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 10), goldM);
            globe.position.y = 1.4 + 9.0; g.add(globe);
          }
          loadGLBparts(['trophy1.json', 'trophy2.json', 'trophy3.json', 'trophy4.json', 'trophy5.json', 'trophy6.json'], gt => {
            const tm = gt.scene;
            tm.traverse(o => { if (o.isMesh) o.material = goldM; });
            tm.scale.setScalar((tH - 1.4) / 368);
            tm.position.y = 1.4;
            tm.rotation.y = f.yaw + (sd > 0 ? -Math.PI / 2 : Math.PI / 2);
            g.add(tm);
          }, () => { primitiveTrophy(); });
          return new THREE.Vector3(bx, platC.y + 0.7 + tH, bz);
        }
        const topA = placeTrophy(-1), topB = placeTrophy(1);
        // winner's ribbon strung between the trophy tops, sagging mid-span
        const segs = 18, ribCols = [0xE8394A, 0xFFFFFF];
        for (let i = 0; i < segs; i++) {
          const k0 = i / segs, k1 = (i + 1) / segs;
          const a = new THREE.Vector3().lerpVectors(topA, topB, k0);
          const b = new THREE.Vector3().lerpVectors(topA, topB, k1);
          a.y -= Math.sin(k0 * Math.PI) * 1.8; b.y -= Math.sin(k1 * Math.PI) * 1.8;
          const len = a.distanceTo(b);
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, len + 0.06),
            new THREE.MeshStandardMaterial({ color: ribCols[i % 2], flatShading: true, roughness: 1 }));
          m.position.copy(a).add(b).multiplyScalar(0.5);
          m.lookAt(b); root.add(m);
        }
        // center banner with the cup name, hanging from the ribbon's midpoint
        const banTex = (function () {
          const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
          const ctx = cv.getContext('2d');
          ctx.fillStyle = '#E8394A'; ctx.fillRect(0, 0, 512, 128);
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 500, 116);
          ctx.fillStyle = '#FFD23F'; ctx.font = '900 64px "Archivo Black", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('WORLD CUP', 256, 68);
          return new THREE.CanvasTexture(cv);
        })();
        const ban = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.2),
          new THREE.MeshStandardMaterial({ map: banTex, side: THREE.FrontSide, transparent: true, roughness: 1 }));
        const mid = new THREE.Vector3().lerpVectors(topA, topB, 0.5); mid.y -= 2.6;
        ban.position.copy(mid);
        ban.rotation.y = f.yaw; root.add(ban);
        const ban2 = ban.clone(); ban2.rotation.y = f.yaw + Math.PI; root.add(ban2);
      })();
    }


    if (THEME && THEME.id === 'ice') {
      // horizon ring of giant snow pines where other maps have mountains
      for (let i = 0; i < 30; i++) {
        const a = i / 30 * Math.PI * 2 + 0.11, r = 195 + ((i * 43) % 70);
        snowPine(Math.cos(a) * r, Math.sin(a) * r, 3.4 + (i % 5) * 0.5);
      }
      // giant pines in the infield and around the circuit
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * Math.PI * 2 + 0.47, r = 40 + ((i * 29) % 130);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (farFromTrack(x, z, TRACK_W / 2 + 8)) snowPine(x, z, 1.9 + (i % 4) * 0.45);
      }
      // snowfall: a sky full of drifting flakes
      (function () {
        const NF = 700, pos = new Float32Array(NF * 3), seed = [];
        for (let i = 0; i < NF; i++) {
          pos[i * 3] = (Math.random() - 0.5) * 360;
          pos[i * 3 + 1] = Math.random() * 70;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 360;
          seed.push(0.6 + Math.random() * 0.9);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xFFFFFF, size: 0.85, transparent: true, opacity: 0.95, sizeAttenuation: true }));
        root.add(pts);
        anim.push((dt, t) => {
          const arr = geo.attributes.position.array;
          for (let i = 0; i < NF; i++) {
            arr[i * 3 + 1] -= 4.5 * seed[i] * dt;
            arr[i * 3] += Math.sin(t * 0.9 + i * 1.7) * 0.7 * dt;
            if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 70;
          }
          geo.attributes.position.needsUpdate = true;
        });
      })();
      // slippery snow patches on the road (visual; game.js reads slowZones for the slowdown)
      (function () {
        const patchM = new THREE.MeshStandardMaterial({ color: 0xF6FBFF, flatShading: true, roughness: 0.35 });
        const zones = [];
        const ts = [0.07, 0.17, 0.28, 0.39, 0.51, 0.62, 0.74, 0.85, 0.94];
        const lats = [-2.6, 2.6, 0, -3.2, 3.2, -2.2, 2.4, -3.0, 1.8];
        const zlen = 4.2 / TRACK_LEN;
        ts.forEach((pt, pi) => {
          const latC = lats[pi % lats.length];
          for (let b = -1; b <= 1; b++) {
            const fb = frameAt((pt + b * zlen * 0.8 + 1) % 1);
            const br = 2.6 - Math.abs(b) * 0.7;
            const blob = new THREE.Mesh(new THREE.CylinderGeometry(br, br, 0.1, 9), patchM);
            blob.position.set(fb.p.x + fb.nx * latC, fb.p.y + 0.07, fb.p.z + fb.nz * latC);
            blob.rotation.order = 'YXZ'; blob.rotation.y = fb.yaw; blob.rotation.x = -fb.pitch;
            root.add(blob);
          }
          zones.push([pt - zlen, pt + zlen, latC, 3.1]);
        });
        worldSlowZones = zones;
      })();
    }

    // chevron arrow signs on the sharper corners
    function chevron(t, side) {
      const f = frameAt(t);
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#FFD23F'; ctx.fillRect(0, 0, 128, 128);
      ctx.lineWidth = 16; ctx.strokeStyle = '#14171A'; ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        const ox = 34 + k * 44;
        ctx.beginPath(); ctx.moveTo(ox, 34); ctx.lineTo(ox + 26, 64); ctx.lineTo(ox, 94); ctx.stroke();
      }
      const g = new THREE.Group();
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      pl.position.y = 1.9; g.add(pl);
      const pl2 = pl.clone(); pl2.rotation.y = Math.PI; g.add(pl2);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.4, 6),
        new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true }));
      post.position.y = 0.5; g.add(post);
      g.position.set(f.p.x + f.nx * side * (TRACK_W / 2 + 2.6), f.p.y, f.p.z + f.nz * side * (TRACK_W / 2 + 2.6));
      g.rotation.y = f.yaw + Math.PI / 2;
      root.add(g);
    }
    [[0.13, -1], [0.22, 1], [0.34, -1], [0.44, 1], [0.53, -1], [0.63, 1], [0.74, -1], [0.85, 1], [0.95, -1]]
      .forEach(c => chevron(c[0], c[1]));
    if (!NIGHT && !SKY) {
    [[-20, -91, 1.3], [91, 26, 1.0], [-91, 59, 1.5], [52, 78, 0.9], [13, -78, 0.8]]
      .forEach(p => { if (farFromTrack(p[0], p[1], TRACK_W / 2 + 4)) rock(p[0], p[1], p[2]); });
    }
    if (!NIGHT && !SKY) {
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + 0.13, r = 124 + ((i * 29) % 65);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (farFromTrack(x, z, TRACK_W / 2 + 6)) (DESERT ? cactus : tree)(x, z, 1.3 + (i % 3) * 0.35);
    }
    }
    if (!NIGHT) {
    // rolling hills, two rings so the horizon has depth (not on RAINBOW ROAD: clouds own the horizon there)
    for (let i = 0; !SKY && i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + 0.4, r = 91 + ((i * 41) % 46);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const hr = 15 + (i % 3) * 6;
      if (!farFromTrack(x, z, hr + TRACK_W / 2 + 6)) continue;
      const h = new THREE.Mesh(new THREE.SphereGeometry(hr, 8, 6),
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xE3BD7A : 0xEFCF94) : (THEME ? (i % 2 ? THEME.hill1A : THEME.hill1B) : (i % 2 ? 0x35bd66 : 0x49d77c)), flatShading: true }));
      h.position.set(x, -5, z); h.scale.y = 0.45; root.add(h);
    }
    for (let i = 0; !SKY && i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.9, r = 160 + ((i * 29) % 40);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const hr = 26 + (i % 3) * 9;
      if (!farFromTrack(x, z, hr + TRACK_W / 2 + 6)) continue;
      const h = new THREE.Mesh(new THREE.SphereGeometry(hr, 8, 6),
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xDBB26E : 0xE9C67F) : (THEME ? (i % 2 ? THEME.hill2A : THEME.hill2B) : (i % 2 ? 0x3ecf6e : 0x57dc86)), flatShading: true }));
      h.position.set(x, -7, z); h.scale.y = 0.5; root.add(h);
    }
    }

    // white picket fences (segments shared with the collision barrierAt below)
    const FENCE_SEGS = [[0.02, 0.14, 1], [0.18, 0.34, -1], [0.38, 0.52, 1], [0.56, 0.72, -1], [0.76, 0.9, 1], [0.88, 0.99, -1]];
    function fenceRun(t0, t1, side) {
      const posts = [], keep = [];
      const n = Math.max(2, Math.round((t1 - t0) * 420));
      for (let i = 0; i <= n; i++) {
        const t = t0 + (t1 - t0) * i / n, f = frameAt(t);
        const f2 = frameAt(Math.min(1, t + 0.004));
        const cross = f.tan.x * f2.tan.z - f.tan.z * f2.tan.x;
        const off = (hwAt(t) + 2.2) * side;
        posts.push(new THREE.Vector3(f.p.x + f.nx * off, f.p.y, f.p.z + f.nz * off));
        keep.push(Math.abs(cross) <= 0.045); // corners stay visually clear: apex kerbs mark the turn
      }
      const postM = new THREE.MeshStandardMaterial({ color: DESERT ? 0xB08A5E : (THEME ? THEME.fence : 0xffffff), flatShading: true });
      for (let i = 0; i < posts.length; i++) {
        if (!keep[i]) continue;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), postM);
        post.position.set(posts[i].x, posts[i].y + 0.5, posts[i].z); root.add(post);
        if (i > 0 && keep[i - 1]) {
          const a = posts[i - 1], b = posts[i];
          const len = a.distanceTo(b);
          const mid = a.clone().add(b).multiplyScalar(0.5);
          const yaw = Math.atan2(b.x - a.x, b.z - a.z);
          const pitch = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
          [0.42, 0.74].forEach(h => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, len), postM);
            rail.position.set(mid.x, mid.y + h, mid.z);
            rail.rotation.order = 'YXZ'; rail.rotation.y = yaw; rail.rotation.x = -pitch;
            root.add(rail);
          });
        }
      }
    }
    if (!NIGHT && !SKY) { // RAINBOW ROAD has no barriers: open edges, you fall off
    if (!(THEME && (THEME.id === 'beach' || THEME.id === 'worldcup'))) FENCE_SEGS.forEach(s => fenceRun(s[0], s[1], s[2])); // beach/worldcup: open edges, kerbs only
    if (THEME && THEME.id === 'beach') {
      // no fences on the beach: the red/white kerb strips slow the car instead (read by game.js)
      worldSlowZones = [[0, 1, TRACK_W / 2 + 0.55, 0.62], [0, 1, -(TRACK_W / 2 + 0.55), 0.62]];
    }
    }

    // skid marks
    function skid(x, y, z, yaw, len, w) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 0.34, len),
        new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.3 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = yaw; m.position.set(x, y + 0.028, z); root.add(m);
    }
    [0.22, 0.5, 0.78].forEach(t => {
      const f = frameAt(t);
      skid(f.p.x - f.nx * 1.4, f.p.y, f.p.z - f.nz * 1.4, -f.yaw + 0.3, 9);
      skid(f.p.x + f.nx * 0.2, f.p.y, f.p.z + f.nz * 0.2, -f.yaw + 0.5, 7);
      skid(f.p.x - f.nx * 2.6, f.p.y, f.p.z - f.nz * 2.6, -f.yaw + 0.25, 8);
    });

    if (!NIGHT && !SPACE_SKY && !PIRATE) {
    // ground patches
    const patchCols = DESERT ? [0xE3BD7A, 0xEFCF94, 0xDBB26E] : (THEME ? THEME.patch : [0x35bd66, 0x49d77c, 0x3ecf6e]);
    for (let i = 0; i < 55; i++) {
      const a = Math.random() * Math.PI * 2, r = 16 + Math.random() * 170;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!farFromTrack(x, z, TRACK_W / 2 + 4)) continue;
      const p = new THREE.Mesh(new THREE.CircleGeometry(3 + Math.random() * 8, 8),
        new THREE.MeshStandardMaterial({ color: patchCols[i % 3], flatShading: true, roughness: 1 }));
      p.rotation.x = -Math.PI / 2; p.rotation.z = Math.random() * 3; p.position.set(x, 0.005, z);
      root.add(p);
    }
    // flowers
    const flowerCols = THEME ? THEME.flower : [0xFF9DB8, 0xFFE08A, 0xffffff, 0x9BD8FF];
    for (let i = 0; i < 130; i++) {
      const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 160;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!farFromTrack(x, z, TRACK_W / 2 + 2.5)) continue;
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + Math.random() * 0.08, 0),
        new THREE.MeshStandardMaterial({ color: flowerCols[i % 4], flatShading: true }));
      f.position.set(x, 0.14, z); root.add(f);
    }
    // bushes
    for (let i = 0; i < 32; i++) {
      const t = Math.random(), p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const side = Math.random() < 0.5 ? -1 : 1;
      const off = TRACK_W / 2 + 2.5 + Math.random() * 5;
      const x = p.x + (-tan.z) * side * off, z = p.z + tan.x * side * off;
      if (!farFromTrack(x, z, TRACK_W / 2 + 2)) continue;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + Math.random() * 0.8, 0),
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xB8A05E : 0xC7AE6E) : (THEME ? (i % 2 ? THEME.bushA : THEME.bushB) : (i % 2 ? 0x2FD67B : 0x3bbf6e)), flatShading: true }));
      b.position.set(x, 0.55, z); b.scale.y = 0.75; root.add(b);
    }
    }
    // tire stacks
    function tireStack(x, y, z) {
      const cols = THEME ? THEME.tire : [0xFF5A6E, 0xffffff, 0x9BD8FF];
      for (let i = 0; i < 3; i++) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.5, 10),
          new THREE.MeshStandardMaterial({ color: cols[i], flatShading: true }));
        t.position.set(x, y + 0.25 + i * 0.5, z); root.add(t);
      }
    }
    if (!SPACE_SKY) [0.10, 0.16, 0.27, 0.38, 0.49, 0.6, 0.71, 0.83, 0.94].forEach((t, i) => {
      const f = frameAt(t);
      const side = i % 2 ? 1 : -1;
      tireStack(f.p.x + f.nx * side * (TRACK_W / 2 + 3), f.p.y, f.p.z + f.nz * side * (TRACK_W / 2 + 3));
      if (i % 3 === 0) tireStack(f.p.x - f.nx * side * (TRACK_W / 2 + 3), f.p.y, f.p.z - f.nz * side * (TRACK_W / 2 + 3));
    });

    // obstacles parked ON the road (CONE ALLEY): chunky tire stacks with collision
    const obstacles = [];
    (def.obstacles || []).forEach(ob => {
      const f = frameAt(ob[0]);
      const lat = ob[1] * (TRACK_W / 2 - 1.3);
      const x = f.p.x + f.nx * lat, z = f.p.z + f.nz * lat;
      const cols = [0xFF5A6E, 0xffffff, 0x14171A];
      for (let i = 0; i < 4; i++) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.55, 10),
          new THREE.MeshStandardMaterial({ color: cols[i % 3], flatShading: true }));
        t.position.set(x, f.p.y + 0.28 + i * 0.55, z); root.add(t);
      }
      obstacles.push({ x: x, z: z, r: 1.35 });
    });
    // flag poles
    function flagPole(x, y0, z, col) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.5, 6),
        new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true }));
      pole.position.y = 3.25; g.add(pole);
      g.position.y = y0;
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 2.4, -0.7, 0, 0, -1.4, 0], 3));
      fg.setIndex([0, 1, 2]); fg.computeVertexNormals();
      const f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: col, flatShading: true, side: THREE.DoubleSide }));
      f.position.y = 6.4; g.add(f);
      g.position.set(x, 0, z); root.add(g);
      anim.push((dt, t) => { f.rotation.y = Math.sin(t * 2 + x) * 0.25; });
    }
    const flagCols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF];
    [0.97, 0.03].forEach((t, i) => {
      const f = frameAt(t);
      flagPole(f.p.x + f.nx * (TRACK_W / 2 + 2.2), f.p.y, f.p.z + f.nz * (TRACK_W / 2 + 2.2), flagCols[i % 4]);
      flagPole(f.p.x - f.nx * (TRACK_W / 2 + 2.2), f.p.y, f.p.z - f.nz * (TRACK_W / 2 + 2.2), flagCols[(i + 2) % 4]);
    });

    // spectator stand
    if (!NIGHT && !SPACE_SKY) (function () {
      const t = 0.045, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const ox = p.x - (-tan.z) * (TRACK_W / 2 + 8), oz = p.z - tan.x * (TRACK_W / 2 + 8);
      const g = new THREE.Group();
      const stepM = new THREE.MeshStandardMaterial({ color: 0xA890D8, flatShading: true });
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(10, 0.8, 1.6), stepM);
        st.position.set(0, 0.4 + i * 0.8, -i * 1.6); g.add(st);
      }
      const kidCols = [0xFF9DB8, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF8A66, 0xC9B8EF];
      const kids = [];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
        const k = new THREE.Group();
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.5, 8),
          new THREE.MeshStandardMaterial({ color: kidCols[(row * 7 + i) % 6], flatShading: true }));
        b.position.y = 0.25; k.add(b);
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0xFFE9C4, flatShading: true }));
        h.position.y = 0.68; k.add(h);
        k.position.set(-4.2 + i * 1.4, 0.8 + row * 0.8, -row * 1.6);
        g.add(k); kids.push(k);
      }
      anim.push((dt, t) => {
        kids.forEach((k, i) => { k.position.y = 0.8 + Math.floor((-k.position.z) / 1.6) * 0.8 + Math.abs(Math.sin(t * 3 + i)) * 0.18; });
      });
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 10),
          new THREE.MeshStandardMaterial({ color: kidCols[(i * 2) % 6], flatShading: true }));
        b.position.set(-3 + i * 3, 8 + i * 0.8, -1); b.scale.y = 1.15; g.add(b);
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 4),
          new THREE.MeshBasicMaterial({ color: 0xffffff }));
        str.position.set(-3 + i * 3, 5.4 + i * 0.8, -1); g.add(str);
      }
      g.position.set(ox, 0, oz);
      g.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2;
      root.add(g);
    })();

    if (!NIGHT && !SPACE_SKY) {
    // floating balloons
    const balloonCols = [0xFF9DB8, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF8A66, 0xC9B8EF];
    for (let i = 0; i < 12; i++) {
      const t = 0.05 + i * 0.08, p = curve.getPointAt(t % 1), tan = curve.getTangentAt(t % 1);
      const side = i % 2 ? -1 : 1, off = TRACK_W / 2 + 6 + (i % 3) * 4;
      const x = p.x + (-tan.z) * side * off, z = p.z + tan.x * side * off;
      const y = 9 + (i % 4) * 2.5;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.85 + (i % 2) * 0.15, 10, 10),
        new THREE.MeshStandardMaterial({ color: balloonCols[i % 6], flatShading: true }));
      b.position.set(x, y, z); b.scale.y = 1.15; root.add(b);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 5, 4),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
      str.position.set(x, y - 3, z); root.add(str);
      const y0 = y, ph = i * 1.3;
      anim.push((dt, tt) => {
        b.position.y = y0 + Math.sin(tt * 0.8 + ph) * 0.6;
        str.position.y = y0 - 3 + Math.sin(tt * 0.8 + ph) * 0.6;
      });
    }
    }

    // bunting across the track past the gantry
    if (!NIGHT && !SPACE_SKY) (function () {
      const t = 0.025, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x, hl = TRACK_W / 2 + 1.2;
      const poleM = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true });
      [-hl, hl].forEach(off => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7.4, 6), poleM);
        pole.position.set(p.x + nx * off, p.y + 3.7, p.z + nz * off); root.add(pole);
      });
      const cols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF9DB8];
      for (let i = 0; i < 11; i++) {
        const u = i / 10;
        const x = p.x + nx * (-hl + 2 * hl * u);
        const z = p.z + nz * (-hl + 2 * hl * u);
        const y = p.y + 7.2 - Math.sin(u * Math.PI) * 1.1;
        const fg = new THREE.BufferGeometry();
        fg.setAttribute('position', new THREE.Float32BufferAttribute([-0.45, 0, 0, 0.45, 0, 0, 0, -1.0, 0], 3));
        fg.setIndex([0, 1, 2]); fg.computeVertexNormals();
        const f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: cols[i % 5], flatShading: true, side: THREE.DoubleSide }));
        f.position.set(x, y, z); f.rotation.y = Math.atan2(nx, nz); root.add(f);
      }
    })();

    // confetti near the start line
    if (!SPACE_SKY) (function () {
      const p = curve.getPointAt(0.01);
      const cols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF9DB8, 0xffffff];
      const cg = new THREE.PlaneGeometry(0.3, 0.3);
      const pieces = [];
      for (let i = 0; i < 80; i++) {
        const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: cols[i % 6], side: THREE.DoubleSide }));
        m.position.set(p.x + (Math.random() - 0.5) * 40, 1.5 + Math.random() * 10, p.z + (Math.random() - 0.5) * 40);
        m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        root.add(m); pieces.push(m);
      }
      anim.push((dt, t) => {
        pieces.forEach((m, i) => {
          m.rotation.x += dt * (1 + (i % 3)); m.rotation.y += dt * 1.4;
          m.position.y += Math.sin(t * 1.5 + i) * dt * 0.5;
        });
      });
    })();

    // ferris wheel landmark (not on WORLD CUP: the stadium + trophy arch are the landmarks)
    if (!NIGHT && def.id !== 'worldcup' && !SPACE_SKY && !PIRATE) (function () {
      const t = 0.06, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const cx = p.x - (-tan.z) * 58, cz = p.z - tan.x * 58;
      const g = new THREE.Group();
      const legM = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true });
      [-1, 1].forEach(sd => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.7, 16, 0.7), legM);
        leg.position.set(sd * 4, 7, 0); leg.rotation.z = -sd * 0.25; g.add(leg);
      });
      const wheel = new THREE.Group(); wheel.position.y = 15; g.add(wheel);
      const R2 = 9;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R2, 0.4, 8, 28),
        new THREE.MeshStandardMaterial({ color: 0xFF9DB8, flatShading: true }));
      wheel.add(rim);
      const spokeM = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
      const cabCols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF];
      const cabs = [];
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, R2 * 2, 6), spokeM);
        sp.rotation.z = a; wheel.add(sp);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6),
          new THREE.MeshStandardMaterial({ color: cabCols[i % 4], flatShading: true }));
        cab.position.set(Math.cos(a) * R2, Math.sin(a) * R2, 0); wheel.add(cab);
        cabs.push({ cab: cab, a: a });
      }
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xFFE08A, flatShading: true }));
      wheel.add(hub);
      anim.push((dt, t) => {
        wheel.rotation.z = t * 0.12;
        cabs.forEach(c => { c.cab.rotation.z = -wheel.rotation.z; });
      });
      g.position.set(cx, 0, cz);
      g.rotation.y = Math.atan2(tan.x, tan.z);
      root.add(g);
    })();

    // ---------- waterfall on the central mountain (canyon) ----------
    (function () {
      if ((def.id || '') !== 'canyon') return;
      const rockM1 = new THREE.MeshStandardMaterial({ color: THEME ? THEME.rockA : 0x8F7A9E, flatShading: true, roughness: 1 });
      const rockM2 = new THREE.MeshStandardMaterial({ color: THEME ? THEME.rockB : 0x7B6A94, flatShading: true, roughness: 1 });
      const g = new THREE.Group();

      // cliff face the falls spill over
      const cliff = new THREE.Mesh(new THREE.ConeGeometry(16, 30, 7), rockM1);
      cliff.position.set(0, 13, 3); cliff.rotation.y = 0.4; g.add(cliff);
      const cliff2 = new THREE.Mesh(new THREE.ConeGeometry(10, 20, 6), rockM2);
      cliff2.position.set(9, 8, 6); cliff2.rotation.y = 1.3; g.add(cliff2);

      // falling water: streaked scrolling texture on a slightly tilted slab
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256;
      const cx2 = cv.getContext('2d');
      cx2.fillStyle = (THEME && THEME.water) ? THEME.water.tex : '#8FD2F2'; cx2.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 26; i++) {
        cx2.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.45)';
        const w = 2 + Math.random() * 5, x = Math.random() * 128, y = Math.random() * 256, h = 30 + Math.random() * 80;
        cx2.fillRect(x, y, w, h);
      }
      const waterTex = new THREE.CanvasTexture(cv);
      waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
      const falls = new THREE.Mesh(new THREE.BoxGeometry(6.5, 22, 0.7),
        new THREE.MeshStandardMaterial({ map: waterTex, color: (THEME && THEME.water) ? THEME.water.falls : 0xBFE8FF, flatShading: true, transparent: true, opacity: 0.92, roughness: 0.15 }));
      falls.position.set(0, 10.2, -6.4); falls.rotation.x = 0.22; g.add(falls);
      anim.push((dt) => { waterTex.offset.y -= dt * 1.4; });

      // plunge pool + foam ring + mist puffs
      const pool = new THREE.Mesh(new THREE.CircleGeometry(11, 24),
        new THREE.MeshStandardMaterial({ color: (THEME && THEME.water) ? THEME.water.pool : 0x6FC3E8, flatShading: true, roughness: 0.25 }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.06, -10); g.add(pool);
      const rim = new THREE.Mesh(new THREE.RingGeometry(10.2, 11.6, 24),
        new THREE.MeshStandardMaterial({ color: 0xEAF7FF, flatShading: true, roughness: 0.6 }));
      rim.rotation.x = -Math.PI / 2; rim.position.set(0, 0.08, -10); g.add(rim);
      const foamM = new THREE.MeshStandardMaterial({ color: 0xF4FBFF, flatShading: true, transparent: true, opacity: 0.9, roughness: 0.7 });
      const puffs = [];
      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + Math.random() * 0.8, 0), foamM);
        p.position.set((Math.random() - 0.5) * 7, 0.7 + Math.random() * 1.2, -7.5 + (Math.random() - 0.5) * 4);
        g.add(p); puffs.push(p);
      }
      anim.push((dt, t) => {
        puffs.forEach((p, i) => {
          p.position.y = 0.9 + Math.sin(t * 2.2 + i * 1.7) * 0.35;
          p.rotation.y += dt * 0.6;
        });
      });

      // place against the central mountain, facing the start straight
      g.position.set(9, 0, -38); // falls face -z toward the start line
      root.add(g);
    })();

    // ---------- NIGHT STADIUM (midnight circuit) ----------
    if (NIGHT) {
      // moon + halo
      const moonTex = circleTexture(ctx => {
        ctx.fillStyle = '#F6F1DD'; ctx.beginPath(); ctx.arc(128, 128, 108, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(175,170,148,.55)';
        [[92, 92, 17], [162, 118, 12], [118, 168, 14], [172, 72, 9], [86, 158, 8]].forEach(c => { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill(); });
      });
      const moonSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, fog: false }));
      moonSp.position.set(-140, 88, -150); moonSp.scale.set(24, 24, 1); root.add(moonSp);
      const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, fog: false, depthWrite: false, opacity: 0.5, color: 0xBFD0FF }));
      moonGlow.position.copy(moonSp.position); moonGlow.scale.set(110, 110, 1); root.add(moonGlow);

      // floodlight poles: halo + light pool; 4 of them carry real spotlights
      function floodlight(t, side) {
        const f = frameAt(t);
        const bx = f.p.x + f.nx * side * (TRACK_W / 2 + 8), bz = f.p.z + f.nz * side * (TRACK_W / 2 + 8);
        const g = new THREE.Group();
        const poleM = new THREE.MeshStandardMaterial({ color: 0x1A2030, flatShading: true, roughness: 1 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 15, 8), poleM);
        pole.position.y = 7.5; g.add(pole);
        const head = new THREE.Group(); head.position.y = 15;
        head.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 0.3), poleM));
        const lampM = new THREE.MeshBasicMaterial({ color: 0xFFF7DC });
        for (let r = 0; r < 2; r++) for (let ci = 0; ci < 3; ci++) {
          const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.7), lampM);
          lamp.position.set(-1.05 + ci * 1.05, 0.45 - r * 0.9, 0.18); head.add(lamp);
        }
        head.rotation.x = 0.55; g.add(head);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.85, color: 0xFFF2C0 }));
        halo.position.y = 15; halo.scale.set(8, 8, 1); halo.material.opacity = 0.55; g.add(halo);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(11, 20),
          new THREE.MeshBasicMaterial({ color: 0xFFE9B0, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false }));
        pool.rotation.x = -Math.PI / 2; pool.position.set(f.p.x - bx, 0.12, f.p.z - bz); g.add(pool);
        g.position.set(bx, f.p.y, bz);
        g.rotation.y = Math.atan2(f.p.x - bx, f.p.z - bz);
        root.add(g);
        return { x: bx, y: f.p.y + 15, z: bz, tx: f.p.x, ty: f.p.y, tz: f.p.z };
      }
      const spots = [];
      for (let i = 0; i < 22; i++) spots.push(floodlight((i / 22 + 0.01) % 1, i % 2 ? 1 : -1));
      [0, 4, 7, 11, 15, 18].forEach(si => {
        const s = spots[si];
        const spot = new THREE.SpotLight(0xFFF2CC, 0.7, 70, 0.55, 0.65, 1);
        spot.position.set(s.x, s.y, s.z); spot.target.position.set(s.tx, s.ty, s.tz);
        root.add(spot); root.add(spot.target);
      });

      // grandstands with instanced bouncing crowds
      const crowdCols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF9DB8, 0xC9B8EF, 0xFFFFFF, 0xFF8A66];
      const dummy = new THREE.Object3D();
      let mainCrowd = null;
      function grandstand(t, side, rows, cols, roof) {
        const f = frameAt(t);
        const W = cols * 1.05 + 1.2;
        const off = TRACK_W / 2 + 8 + rows * 0.9;
        const bx = f.p.x + f.nx * side * off, bz = f.p.z + f.nz * side * off;
        if (!farFromTrack(bx, bz, W * 0.45 + 6)) return;
        const g = new THREE.Group();
        const stepCols = [0x2A3050, 0x3A4270];
        for (let r = 0; r < rows; r++) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(W, 0.75, 1.5),
            new THREE.MeshStandardMaterial({ color: stepCols[r % 2], flatShading: true, roughness: 1 }));
          st.position.set(0, 0.4 + r * 0.75, -r * 1.5); g.add(st);
        }
        const n = rows * cols;
        const inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }), n);
        const base = [];
        let k = 0;
        for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
          const x = -((cols - 1) * 1.05) / 2 + i * 1.05, y = 0.95 + r * 0.75, z = -r * 1.5;
          dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
          inst.setMatrixAt(k, dummy.matrix);
          inst.setColorAt(k, new THREE.Color(crowdCols[(r * 7 + i * 3) % crowdCols.length]));
          base.push([x, y, z]); k++;
        }
        g.add(inst);
        if (roof) {
          const roofM = new THREE.MeshStandardMaterial({ color: 0x141A2E, flatShading: true, roughness: 1 });
          const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.5, 0.35, rows * 1.5 + 3), roofM);
          slab.position.set(0, 1.0 + rows * 0.75 + 2.3, -((rows - 1) * 1.5) / 2 - 0.6); g.add(slab);
          [-1, 1].forEach(sd => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0 + rows * 0.75 + 2.3, 0.3), roofM);
            post.position.set(sd * (W / 2 - 0.2), (1.0 + rows * 0.75 + 2.3) / 2, -rows * 1.5 + 0.3); g.add(post);
          });
        }
        g.position.set(bx, 0, bz);
        g.rotation.y = Math.atan2(f.p.x - bx, f.p.z - bz);
        root.add(g);
        if (!mainCrowd || n > mainCrowd.count) mainCrowd = { inst, base, count: n };
      }
      grandstand(0.03, -1, 7, 26, true);
      grandstand(0.10, 1, 5, 18, false);
      grandstand(0.17, -1, 5, 18, true);
      grandstand(0.27, 1, 4, 16, false);
      grandstand(0.36, -1, 5, 18, false);
      grandstand(0.47, 1, 5, 20, true);
      grandstand(0.58, -1, 4, 16, false);
      grandstand(0.69, 1, 5, 18, false);
      grandstand(0.80, -1, 4, 16, true);
      grandstand(0.90, 1, 5, 18, false);
      if (mainCrowd) {
        anim.push((dt, tt) => {
          for (let i = 0; i < mainCrowd.count; i++) {
            const b = mainCrowd.base[i];
            dummy.position.set(b[0], b[1] + Math.abs(Math.sin(tt * 2.4 + i * 0.7)) * 0.16, b[2]);
            dummy.updateMatrix(); mainCrowd.inst.setMatrixAt(i, dummy.matrix);
          }
          mainCrowd.inst.instanceMatrix.needsUpdate = true;
        });
      }

      // concrete barrier walls hugging both edges for the whole lap
      (function () {
        const wallG = new THREE.BoxGeometry(0.42, 0.72, 2.62);
        const wallM = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true, roughness: 1 });
        const wstep = 2.42, wn = Math.ceil(TRACK_LEN / wstep);
        [-1, 1].forEach(side => {
          const walls = new THREE.InstancedMesh(wallG, wallM, wn);
          for (let i = 0; i < wn; i++) {
            const f = frameAt(i / wn);
            dummy.position.set(f.p.x + f.nx * side * (TRACK_W / 2 + 1.15), f.p.y + 0.38, f.p.z + f.nz * side * (TRACK_W / 2 + 1.15));
            dummy.rotation.set(0, f.yaw, 0); dummy.updateMatrix();
            walls.setMatrixAt(i, dummy.matrix);
            walls.setColorAt(i, new THREE.Color(i % 6 === 0 ? 0xD9453C : 0xE6EAF2));
          }
          root.add(walls);
        });
      })();

      // trackside cheering crowd: packed rows right behind the barriers, hopping with waving arms
      (function () {
        const step = 2.7, rows = Math.floor(TRACK_LEN / step);
        const cnt = rows * 2;
        const bodyG = new THREE.CylinderGeometry(0.21, 0.26, 0.72, 6);
        const headG = new THREE.IcosahedronGeometry(0.16, 0);
        const matW = () => new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true, roughness: 1 });
        const bodies = new THREE.InstancedMesh(bodyG, matW(), cnt);
        const heads = new THREE.InstancedMesh(headG, matW(), cnt);
        const skin = [0xF2C99B, 0xC98E5E, 0x8C5A34, 0xF7D7B0];
        const pbase = [];
        let pi = 0;
        for (let i = 0; i < rows; i++) {
          const t = (i / rows + 0.004) % 1;
          [-1, 1].forEach(side => {
            const f = frameAt((t + (side === 1 ? 0.002 : 0)) % 1);
            const jit = Math.sin(i * 12.9898 + side * 78.233) * 0.45;
            const off = TRACK_W / 2 + 3.6 + (Math.abs(i * 7 + side) % 3) * 0.7 + jit * 0.3;
            pbase.push([f.p.x + f.nx * side * off, f.p.y, f.p.z + f.nz * side * off, i * 0.7 + side * 1.3]);
            const col = crowdCols[(i * 5 + (side + 1) * 3) % crowdCols.length];
            bodies.setColorAt(pi, new THREE.Color(col));
            heads.setColorAt(pi, new THREE.Color(skin[pi % 4]));
            pi++;
          });
        }
        bodies.count = heads.count = pi;
        root.add(bodies); root.add(heads);
        let flip = false;
        anim.push((dt, tt) => {
          flip = !flip; if (flip) return; // update every other frame
          for (let i = 0; i < pi; i++) {
            const b = pbase[i];
            const hop = Math.abs(Math.sin(tt * 3.1 + b[3])) * 0.32;
            dummy.rotation.set(0, 0, 0);
            dummy.position.set(b[0], b[1] + 0.42 + hop, b[2]); dummy.updateMatrix();
            bodies.setMatrixAt(i, dummy.matrix);
            dummy.position.y = b[1] + 0.94 + hop; dummy.updateMatrix();
            heads.setMatrixAt(i, dummy.matrix);
          }
          bodies.instanceMatrix.needsUpdate = true;
          heads.instanceMatrix.needsUpdate = true;
        });
      })();

      // city skyline: lit towers ringing the circuit
      (function () {
        const winTex = circleTexture(ctx => {
          ctx.fillStyle = '#0A0E22'; ctx.fillRect(0, 0, 256, 256);
          const rr = mulberryWin(99);
          for (let y = 10; y < 250; y += 14) for (let x = 8; x < 250; x += 12) {
            if (rr() < 0.5) { ctx.fillStyle = rr() < 0.8 ? '#FFE9A8' : '#9BD8FF'; ctx.fillRect(x, y, 6, 8); }
          }
        });
        function mulberryWin(s) { return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
        const bldM = new THREE.MeshStandardMaterial({ color: 0x141B3A, flatShading: true, roughness: 1, emissive: 0xFFFFFF, emissiveMap: winTex, emissiveIntensity: 0.5 });
        const bldM2 = new THREE.MeshStandardMaterial({ color: 0x1B2450, flatShading: true, roughness: 1, emissive: 0xFFFFFF, emissiveMap: winTex, emissiveIntensity: 0.35 });
        const rw = mulberryWin(4242);
        for (let i = 0; i < 46; i++) {
          const a = i / 46 * Math.PI * 2 + rw() * 0.1;
          const rad = 148 + rw() * 60;
          const bx = Math.cos(a) * rad, bz = Math.sin(a) * rad;
          if (!farFromTrack(bx, bz, 15)) continue;
          const w = 8 + rw() * 11, hgt = 16 + rw() * 48, dpt = 8 + rw() * 9;
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, dpt), i % 3 ? bldM : bldM2);
          b.position.set(bx, hgt / 2, bz); b.rotation.y = a + rw() * 0.6;
          root.add(b);
        }
      })();

      // Singapore Flyer: giant glowing observation wheel on the skyline
      (function () {
        const t = 0.03, f = frameAt(t);
        const cx = f.p.x - f.nx * 46, cz = f.p.z - f.nz * 46;
        if (!farFromTrack(cx, cz, 26)) return;
        const g = new THREE.Group();
        const R2 = 24;
        const rimM = new THREE.MeshBasicMaterial({ color: 0x7FE8FF });
        const wheel = new THREE.Group();
        wheel.add(new THREE.Mesh(new THREE.TorusGeometry(R2, 0.35, 8, 48), rimM));
        wheel.add(new THREE.Mesh(new THREE.TorusGeometry(R2 - 1.8, 0.22, 8, 48), rimM));
        const spokeM = new THREE.MeshBasicMaterial({ color: 0x3E5A78 });
        for (let i = 0; i < 12; i++) {
          const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, R2 * 2, 6), spokeM);
          sp.rotation.z = i / 12 * Math.PI; wheel.add(sp);
        }
        const capCols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xC9B8EF, 0xFF9DB8];
        const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.75, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }), 24);
        const dummy2 = new THREE.Object3D();
        for (let i = 0; i < 24; i++) {
          const a = i / 24 * Math.PI * 2;
          dummy2.position.set(Math.cos(a) * R2, Math.sin(a) * R2, 0); dummy2.updateMatrix();
          caps.setMatrixAt(i, dummy2.matrix);
          caps.setColorAt(i, new THREE.Color(capCols[i % capCols.length]));
        }
        wheel.add(caps);
        wheel.position.y = R2 + 6; g.add(wheel);
        const legM = new THREE.MeshStandardMaterial({ color: 0x141A2E, flatShading: true });
        [-1, 1].forEach(sd => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, R2 + 8, 8), legM);
          leg.position.set(sd * 5, (R2 + 8) / 2, 0); leg.rotation.z = -sd * 0.18; g.add(leg);
        });
        anim.push((dt, tt) => { wheel.rotation.z = tt * 0.05; });
        g.position.set(cx, 0, cz);
        g.rotation.y = Math.atan2(f.p.x - cx, f.p.z - cz);
        root.add(g);
      })();

      // painted F1 grid slots on the start straight
      (function () {
        const slotM = new THREE.MeshBasicMaterial({ color: 0xF2F2F0, transparent: true, opacity: 0.85 });
        for (let s = 0; s < 6; s++) {
          const f = frameAt((0.982 + s * 0.0045) % 1);
          const lat = (s % 2 ? 1 : -1) * TRACK_W / 4;
          const slot = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.2), slotM);
          slot.rotation.x = -Math.PI / 2; slot.rotation.z = -f.yaw;
          slot.position.set(f.p.x + f.nx * lat, f.p.y + 0.03, f.p.z + f.nz * lat);
          root.add(slot);
        }
      })();

      // chain-link catch fencing above the barriers on the corners
      (function () {
        const fenceTex = circleTexture(ctx => {
          ctx.clearRect(0, 0, 256, 256);
          ctx.strokeStyle = 'rgba(170,182,214,0.95)'; ctx.lineWidth = 3;
          for (let d = -256; d < 512; d += 22) {
            ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + 256, 256); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(d + 256, 0); ctx.lineTo(d, 256); ctx.stroke();
          }
        });
        fenceTex.wrapS = fenceTex.wrapT = THREE.RepeatWrapping;
        const fenceM = new THREE.MeshBasicMaterial({ map: fenceTex, transparent: true, side: THREE.DoubleSide, color: 0x7C86A8, depthWrite: false });
        const postM = new THREE.MeshStandardMaterial({ color: 0x141A2E, flatShading: true, roughness: 1 });
        [[0.055, 0.115, -1], [0.24, 0.30, 1], [0.345, 0.40, -1], [0.50, 0.545, 1],
         [0.62, 0.665, -1], [0.735, 0.80, 1], [0.845, 0.90, -1], [0.945, 0.99, 1]].forEach(rg => {
          const segLen = (rg[1] - rg[0]) * TRACK_LEN;
          const n = Math.ceil(segLen / 4.8);
          for (let i = 0; i <= n; i++) {
            const f = frameAt(rg[0] + (rg[1] - rg[0]) * i / n);
            const bx = f.p.x + f.nx * rg[2] * (TRACK_W / 2 + 1.15), bz = f.p.z + f.nz * rg[2] * (TRACK_W / 2 + 1.15);
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 6), postM);
            post.position.set(bx, f.p.y + 1.55, bz); root.add(post);
            if (i < n) {
              const panel = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 1.5), fenceM);
              panel.position.set(bx, f.p.y + 1.62, bz);
              panel.rotation.y = f.yaw + Math.PI / 2;
              root.add(panel);
            }
          }
        });
      })();

      // LED ad boards along the start straight
      function ledBoard(t, side, text, bg) {
        const f = frameAt(t);
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
        ctx.font = '68px "Archivo Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#14171A'; ctx.fillText(text, 256, 68);
        const g = new THREE.Group();
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
        pl.position.y = 1.6; g.add(pl);
        const backM = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true });
        const back = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.7, 0.15), backM);
        back.position.set(0, 1.6, -0.1); g.add(back);
        [-2.8, 2.8].forEach(x => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.1, 0.18), backM);
          leg.position.set(x, 0.45, -0.1); g.add(leg);
        });
        const bx = f.p.x + f.nx * side * (TRACK_W / 2 + 2.8), bz = f.p.z + f.nz * side * (TRACK_W / 2 + 2.8);
        g.position.set(bx, f.p.y, bz);
        g.rotation.y = Math.atan2(f.p.x - bx, f.p.z - bz);
        root.add(g);
      }
      [['FLASHCARD GP', '#FFE9A8'], ['NITRO', '#9BD8FF'], ['GO! GO! GO!', '#FF9DB8'], ['TURBO', '#5EE6AC'],
       ['SPEED', '#FFE08A'], ['LAP TIME', '#C9B8EF'], ['VROOM', '#FF8A66'], ['MARINA', '#8CE8C0']]
        .forEach((a, i) => ledBoard((0.93 + i * 0.017) % 1, i % 2 ? 1 : -1, a[0], a[1]));
    }

    // ---------- theme park extras: coaster pillars, carousel, stalls ----------
    (function () {
      if ((def.id || '') !== 'park') return;
      // white coaster support pillars under every elevated stretch
      const pilM = new THREE.MeshStandardMaterial({ color: 0xF2F2F0, flatShading: true, roughness: 1 });
      const pilM2 = new THREE.MeshStandardMaterial({ color: 0xE33E50, flatShading: true, roughness: 1 });
      let pi = 0;
      for (let i = 0; i < 200; i++) {
        const f = frameAt(i / 200);
        if (f.p.y < 1.1) continue;
        const h = f.p.y + 0.4;
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, h, 8), (pi++ % 3 === 0) ? pilM2 : pilM);
        pil.position.set(f.p.x, h / 2 - 0.4, f.p.z); root.add(pil);
        [-1, 1].forEach(sd => {
          const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, h, 6), pilM);
          p2.position.set(f.p.x + f.nx * sd * (TRACK_W / 2 + 1.2), h / 2 - 0.4, f.p.z + f.nz * sd * (TRACK_W / 2 + 1.2));
          root.add(p2);
        });
      }
      // carousel near the start
      (function () {
        const t = 0.965, f = frameAt(t);
        const cx = f.p.x + f.nx * 24, cz = f.p.z + f.nz * 24;
        if (!farFromTrack(cx, cz, 12)) return;
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.8, 14),
          new THREE.MeshStandardMaterial({ color: 0xC9B8EF, flatShading: true }));
        base.position.y = 0.4; g.add(base);
        const spin = new THREE.Group(); spin.position.y = 0.8; g.add(spin);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 5.5, 8),
          new THREE.MeshStandardMaterial({ color: 0xFFE08A, flatShading: true }));
        pole.position.y = 2.75; spin.add(pole);
        const roofC = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.6, 12),
          new THREE.MeshStandardMaterial({ color: 0xFF5A6E, flatShading: true }));
        roofC.position.y = 6.2; spin.add(roofC);
        const horseCols = [0x9BD8FF, 0xFFE08A, 0x5EE6AC, 0xFF9DB8, 0xffffff, 0xFF8A66];
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2;
          const hp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 6),
            new THREE.MeshStandardMaterial({ color: 0xFFE08A, flatShading: true }));
          hp.position.set(Math.cos(a) * 4.1, 2.3, Math.sin(a) * 4.1); spin.add(hp);
          const horse = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 1.5),
            new THREE.MeshStandardMaterial({ color: horseCols[i], flatShading: true }));
          horse.position.set(Math.cos(a) * 4.1, 1.9 + (i % 2) * 0.7, Math.sin(a) * 4.1);
          horse.rotation.y = -a; spin.add(horse);
        }
        g.position.set(cx, 0, cz); root.add(g);
        anim.push((dt, tt) => { spin.rotation.y = tt * 0.5; });
      })();
      // striped stalls scattered around the infield
      const stallCols = [[0xFF5A6E, 0xffffff], [0x5EE6AC, 0xffffff], [0x9BD8FF, 0xffffff], [0xFFE08A, 0xffffff]];
      [[18, -52], [-30, -30], [40, 30], [-12, 55], [58, -8], [-58, 12], [8, 8], [-45, -60]].forEach((pp, si) => {
        if (!farFromTrack(pp[0], pp[1], TRACK_W / 2 + 8)) return;
        const g = new THREE.Group();
        const cols = stallCols[si % 4];
        const body = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.4, 10),
          new THREE.MeshStandardMaterial({ color: cols[1], flatShading: true }));
        body.position.y = 1.2; g.add(body);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.5, 10),
          new THREE.MeshStandardMaterial({ color: cols[0], flatShading: true }));
        band.position.y = 2.2; g.add(band);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.8, 10),
          new THREE.MeshStandardMaterial({ color: cols[0], flatShading: true }));
        roof.position.y = 3.4; g.add(roof);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0xFFE08A, flatShading: true }));
        tip.position.y = 4.5; g.add(tip);
        g.position.set(pp[0], 0, pp[1]); g.rotation.y = si * 0.9; root.add(g);
      });
    })();

    // ---------- progress tracker ----------
    const SAMPLES = 1024;
    const tpts = [];
    for (let i = 0; i < SAMPLES; i++) tpts.push(curve.getPointAt(i / SAMPLES));
    const tracker = {
      samples: tpts,
      // returns { t, lateral, point } ; lastT keeps the windowed search stable
      track: function (pos, lastT) {
        const n = SAMPLES;
        let ci = Math.round((lastT || 0) * n) % n;
        let best = -1, bestD = Infinity;
        for (let k = -48; k <= 48; k++) {
          const i = ((ci + k) % n + n) % n;
          const dx = pos.x - tpts[i].x, dz = pos.z - tpts[i].z;
          const d = dx * dx + dz * dz;
          if (d < bestD) { bestD = d; best = i; }
        }
        // fallback: full scan if we got lost
        if (Math.sqrt(bestD) > 30) {
          bestD = Infinity;
          for (let i = 0; i < n; i++) {
            const dx = pos.x - tpts[i].x, dz = pos.z - tpts[i].z;
            const d = dx * dx + dz * dz;
            if (d < bestD) { bestD = d; best = i; }
          }
        }
        // refine between neighbours
        const a = tpts[(best + n - 1) % n], b = tpts[best], c = tpts[(best + 1) % n];
        function proj(p, q, w) {
          const ex = q.x - p.x, ez = q.z - p.z;
          const L2 = ex * ex + ez * ez || 1e-6;
          let u = ((pos.x - p.x) * ex + (pos.z - p.z) * ez) / L2;
          u = Math.max(0, Math.min(1, u));
          const px = p.x + ex * u, pz = p.z + ez * u, py = p.y + (q.y - p.y) * u;
          const d = Math.hypot(pos.x - px, pos.z - pz);
          return { d: d, u: u * w, px: px, pz: pz, py: py };
        }
        const s1 = proj(a, b, 1), s2 = proj(b, c, 1);
        let frac, lat, px, pz, py;
        if (s1.d < s2.d) { frac = (best - 1 + s1.u + n) % n; lat = s1.d; px = s1.px; pz = s1.pz; py = s1.py; }
        else { frac = (best + s2.u) % n; lat = s2.d; px = s2.px; pz = s2.pz; py = s2.py; }
        // signed lateral (which side of the tangent)
        const tan = curve.getTangentAt(frac / n);
        const sx = pos.x - px, sz = pos.z - pz;
        const sign = (sx * (-tan.z) + sz * tan.x) >= 0 ? 1 : -1;
        return { t: frac / n, lateral: lat * sign, x: px, y: py, z: pz };
      }
    };

    // collision line for the visible side barriers, or null where the edge is open.
    // night: concrete walls hug both edges the whole lap (inner face hw + 1.15 - 0.21).
    // elsewhere: picket fences only on their segments (inner face hw + 2.2 - 0.07).
    const WALL_LAT = TRACK_W / 2 + 0.94, FENCE_LAT = TRACK_W / 2 + 2.13;
    function barrierAt(t, side) {
      if (THEME && THEME.id === 'pirate' && hwAt(t) < TRACK_W / 2 - 0.01) return hwAt(t) + 0.94; // narrow ship section: invisible wall just outside the kerb
      if (NIGHT) return WALL_LAT;
      if (SKY) return null; // open edges: fall off, game.js pops you back
      if (THEME && THEME.id === 'worldcup') return null; // sky road: open edges, game.js pops you back
      if (THEME && THEME.id === 'beach') return null; // beach has no fences: kerbs slow you, sand stops you
      for (let i = 0; i < FENCE_SEGS.length; i++) {
        const s = FENCE_SEGS[i];
        if (s[2] === side && t >= s[0] && t <= s[1]) return FENCE_LAT;
      }
      return null;
    }


    // ---------- liveliness pass: motion + critters per theme ----------
    (function liveliness() {
      const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true }, o || {}));
      function mkBalloon(c1, c2, s) {
        const g = new THREE.Group();
        const env = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), std(c1)); env.scale.y = 1.12; g.add(env);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.68, 0.9, 10, 1, true), std(c2, { side: THREE.DoubleSide })); g.add(band);
        const bask = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), std(0x8A5A3A)); bask.position.y = -3.6; g.add(bask);
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 4), std(0x8A5A3A)); rope.position.y = -2.6; g.add(rope);
        g.scale.setScalar(s || 1); return g;
      }
      function mkBird(c, span) {
        const g = new THREE.Group();
        const m = std(c, { side: THREE.DoubleSide });
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 5), m); body.rotation.x = Math.PI / 2; g.add(body);
        const pL = new THREE.Group(), pR = new THREE.Group();
        const wl = new THREE.Mesh(new THREE.PlaneGeometry(span, 0.42), m); wl.position.x = -span / 2; pL.add(wl);
        const wr = wl.clone(); wr.position.x = span / 2; pR.add(wr);
        g.add(pL); g.add(pR); g.userData = { pL: pL, pR: pR };
        return g;
      }
      function circling(g, cx, cz, r, y, speed, ph, flap, amp) {
        anim.push((dt, t) => {
          const a = t * speed + ph;
          g.position.set(cx + Math.cos(a) * r, y + Math.sin(t * 0.7 + ph) * 1.2, cz + Math.sin(a) * r);
          g.rotation.y = -a - Math.PI / 2 + (speed < 0 ? Math.PI : 0);
          const w = Math.sin(t * flap + ph) * amp;
          g.userData.pL.rotation.z = w; g.userData.pR.rotation.z = -w;
        });
      }
      if (THEME && THEME.id === 'candy') {
        // bobbing candy balloons overhead
        const cols = [[0xFF6FA5, 0xFFFFFF], [0x7BE0C3, 0xFFD23F], [0xFFD23F, 0xFF8A66], [0xC9B8EF, 0xFFFFFF], [0xFF8A66, 0x7BE0C3], [0x7BE0C3, 0xFFFFFF]];
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + 0.7, r = 60 + ((i * 43) % 80);
          const x = Math.cos(a) * r, z = Math.sin(a) * r, y = 20 + (i % 3) * 5;
          if (!farFromTrack(x, z, 12)) continue;
          const b = mkBalloon(cols[i][0], cols[i][1], 1); b.position.set(x, y, z); root.add(b);
          anim.push((dt, t) => { b.position.y = y + Math.sin(t * 0.5 + i * 1.7) * 1.8; b.position.x = x + Math.sin(t * 0.22 + i) * 2.5; b.rotation.y = Math.sin(t * 0.3 + i) * 0.3; });
        }
        // candy sparkles drifting up
        (function () {
          const n = 90, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = [];
          const pal = [[1, 0.62, 0.78], [1, 0.85, 0.35], [0.55, 0.9, 0.8], [1, 1, 1]];
          for (let i = 0; i < n; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 300; pos[i * 3 + 1] = Math.random() * 40; pos[i * 3 + 2] = (Math.random() - 0.5) * 300;
            const c = pal[i % 4]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
            seed.push(0.4 + Math.random());
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          root.add(new THREE.Points(g, new THREE.PointsMaterial({ vertexColors: true, size: 0.55, transparent: true, opacity: 0.85, sizeAttenuation: true })));
          anim.push((dt, t) => {
            const a = g.attributes.position.array;
            for (let i = 0; i < n; i++) {
              a[i * 3 + 1] += dt * 2.2 * seed[i]; a[i * 3] += Math.sin(t * 0.8 + i) * dt * 1.2;
              if (a[i * 3 + 1] > 42) a[i * 3 + 1] = 0.5;
            }
            g.attributes.position.needsUpdate = true;
          });
        })();
      }
      if (THEME && THEME.id === 'ice') {
        // penguins waddling on the snow banks
        for (let i = 0; i < 3; i++) {
          const a = i / 3 * Math.PI * 2 + 1.3, r = 40 + ((i * 31) % 50);
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (!farFromTrack(x, z, TRACK_W / 2 + 4)) continue;
          const g = new THREE.Group();
          const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), std(0x2A3442)); body.scale.y = 1.25; body.position.y = 0.7; g.add(body);
          const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), std(0xFFFFFF)); belly.scale.set(0.8, 1.05, 0.6); belly.position.set(0, 0.66, 0.24); g.add(belly);
          const beak = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 6), std(0xFF9A3A)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.0, 0.55); g.add(beak);
          const fL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.5), std(0xFF9A3A)); fL.position.set(-0.2, 0.06, 0.1); g.add(fL);
          const fR = fL.clone(); fR.position.x = 0.2; g.add(fR);
          g.position.set(x, 0, z); root.add(g);
          anim.push((dt, t) => {
            const w = Math.sin(t * 0.55 + i * 2.1), wl = Math.sin(t * 6 + i);
            g.position.x = x + w * 4; g.position.z = z + Math.cos(t * 0.55 + i * 2.1) * 2;
            g.rotation.y = Math.atan2(Math.cos(t * 0.55 + i * 2.1), -Math.sin(t * 0.55 + i * 2.1)) + Math.PI / 2;
            g.rotation.z = wl * 0.14;
          });
        }
      }
      if (THEME && THEME.id === 'forest') {
        // falling leaves
        (function () {
          const n = 90, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = [];
          const pal = [[1, 0.72, 0.28], [0.85, 0.95, 0.4], [1, 0.5, 0.35], [0.6, 0.85, 0.35]];
          for (let i = 0; i < n; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 300; pos[i * 3 + 1] = Math.random() * 26 + 4; pos[i * 3 + 2] = (Math.random() - 0.5) * 300;
            const c = pal[i % 4]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
            seed.push(0.4 + Math.random());
          }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          root.add(new THREE.Points(g, new THREE.PointsMaterial({ vertexColors: true, size: 0.6, transparent: true, opacity: 0.9, sizeAttenuation: true })));
          anim.push((dt, t) => {
            const a = g.attributes.position.array;
            for (let i = 0; i < n; i++) {
              a[i * 3 + 1] -= dt * 2.6 * seed[i]; a[i * 3] += Math.sin(t * 1.4 + i) * dt * 2.2;
              if (a[i * 3 + 1] < 0.2) a[i * 3 + 1] = 26 + (i % 5);
            }
            g.attributes.position.needsUpdate = true;
          });
        })();
        // butterflies over the infield
        for (let i = 0; i < 4; i++) {
          const cx = (i % 2 ? 1 : -1) * (25 + i * 12), cz = ((i * 47) % 60) - 30;
          if (!farFromTrack(cx, cz, 10)) continue;
          const g = new THREE.Group();
          const wingM = std([0xFF8A66, 0xC9B8EF, 0xFFD23F, 0x7BE0C3][i], { side: THREE.DoubleSide });
          const pL = new THREE.Group(), pR = new THREE.Group();
          const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.42), wingM); wl.position.x = -0.28; pL.add(wl);
          const wr = wl.clone(); wr.position.x = 0.28; pR.add(wr);
          const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 5), std(0x3A3038)); bd.rotation.x = Math.PI / 2; g.add(bd);
          g.add(pL); g.add(pR); root.add(g);
          anim.push((dt, t) => {
            const a = t * 0.35 + i * 1.9;
            g.position.set(cx + Math.cos(a) * 7, 1.8 + Math.sin(t * 0.9 + i) * 0.9, cz + Math.sin(a * 1.3) * 6);
            g.rotation.y = -a;
            const w = Math.sin(t * 14 + i) * 0.9;
            pL.rotation.z = w; pR.rotation.z = -w;
          });
        }
      }
      if (THEME && THEME.id === 'volcano') {
        // lava bombs bursting from the crater (same crater spot the volcano block picks)
        let vx = 26, vz = 96;
        for (let tries = 0; tries < 8 && !farFromTrack(vx, vz, 44); tries++) { vx += 34; vz = -vz; }
        if (farFromTrack(vx, vz, 44)) {
          const bombs = [];
          for (let i = 0; i < 8; i++) {
            const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xFF8A3A : 0xFFD23F }));
            root.add(b); bombs.push({ m: b, dx: Math.cos(i * 0.9) * (4 + (i % 3) * 2), dz: Math.sin(i * 1.3) * (4 + (i % 3) * 2), ph: i * 0.17 });
          }
          anim.push((dt, t) => {
            bombs.forEach(b => {
              const age = ((t * 0.55 + b.ph) % 1.6);
              if (age > 1.15) { b.m.visible = false; return; }
              b.m.visible = true;
              b.m.position.set(vx + b.dx * age, 37 + 16 * age - 13 * age * age, vz + b.dz * age);
              b.m.scale.setScalar(1 - age * 0.5);
            });
          });
        }
      }
      if (DESERT) {
        // tumbleweeds bouncing across the dunes
        for (let i = 0; i < 3; i++) {
          const weed = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), std(0xA97E4E, { wireframe: true }));
          const z = -60 + i * 55, sp = 6 + i * 1.7, off = i * 90;
          if (!farFromTrack(-100, z, 10)) continue;
          root.add(weed);
          anim.push((dt, t) => {
            const x = ((t * sp + off) % 360) - 180;
            weed.position.set(x, 0.85 + Math.abs(Math.sin(t * 3 + i)) * 0.7, z);
            weed.rotation.z -= dt * 4; weed.rotation.x += dt * 1.5;
          });
        }
        // vultures circling high
        for (let i = 0; i < 2; i++) {
          const v = mkBird(0x4A3A34, 1.5); v.scale.setScalar(1.6); root.add(v);
          circling(v, 20, 30, 55 + i * 22, 42 + i * 7, (i ? -0.14 : 0.11), i * 2.4, 1.2, 0.18);
        }
        // dust devils swirling across the flats
        for (let i = 0; i < 2; i++) {
          const dv = new THREE.Group();
          const dm = new THREE.MeshBasicMaterial({ color: 0xE3C48A, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
          [[0.55, 1.0, 3.0, 1.5], [0.9, 1.5, 3.2, 4.1], [1.3, 2.1, 3.6, 7.0]].forEach(c => {
            const cone = new THREE.Mesh(new THREE.CylinderGeometry(c[0], c[1], c[2], 8, 1, true), dm);
            cone.position.y = c[3]; dv.add(cone);
          });
          root.add(dv);
          const cx = i ? 90 : -120, cz = i ? -80 : 60, rr = 40 + i * 18;
          anim.push((dt, t) => {
            const a = t * (0.05 + i * 0.02) + i * 2.2;
            dv.position.set(cx + Math.cos(a) * rr, 0, cz + Math.sin(a) * rr);
            dv.children.forEach((c, k) => { c.rotation.y += dt * (2.6 - k * 0.6); });
          });
        }
      }
      if (THEME && THEME.id === 'space') {
        // UFO cruise
        const ufo = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 6), std(0xB8C4D8, { roughness: 0.35 })); disc.scale.y = 0.32; ufo.add(disc);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
          std(0x7FE8FF, { emissive: 0x3AC8E8, emissiveIntensity: 0.6, transparent: true, opacity: 0.9 })); dome.position.y = 0.45; ufo.add(dome);
        const blink = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), new THREE.MeshBasicMaterial({ color: 0xFF5A6E })); blink.position.y = -0.75; ufo.add(blink);
        root.add(ufo);
        anim.push((dt, t) => {
          const a = t * 0.16;
          ufo.position.set(Math.cos(a) * 120, 34 + Math.sin(t * 0.8) * 3, Math.sin(a) * 120);
          ufo.rotation.y = -a - Math.PI / 2; ufo.rotation.z = 0.18;
          blink.material.color.setHex(Math.sin(t * 5) > 0 ? 0xFF5A6E : 0x7FE8FF);
        });
        // shooting stars
        const shooters = [];
        for (let i = 0; i < 3; i++) {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xC9E8FF, transparent: true, opacity: 0, fog: false, depthWrite: false }));
          sp.scale.set(16, 1.8, 1); root.add(sp); shooters.push(sp);
        }
        anim.push((dt, t) => {
          shooters.forEach((sp, i) => {
            const cyc = (t * 0.14 + i * 0.39) % 1;
            if (cyc < 0.1) {
              const k = cyc / 0.1;
              sp.position.set(-170 + k * 340, 95 - k * 34, -130 + i * 95);
              sp.material.opacity = Math.sin(k * Math.PI) * 0.9;
            } else sp.material.opacity = 0;
          });
        });
      }
      if (NIGHT) {
        // sweeping searchlights + blinking aviation lights on the skyline
        for (let i = 0; i < 2; i++) {
          const a = i * 2.4 + 0.8, r = 130 + i * 40;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          if (!farFromTrack(x, z, 16)) continue;
          const pivot = new THREE.Group();
          const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 95, 8, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xFFF6D8, transparent: true, opacity: 0.10, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
          beam.rotation.x = Math.PI; beam.position.y = 47.5; pivot.add(beam);
          pivot.position.set(x, 0, z); root.add(pivot);
          anim.push((dt, t) => { pivot.rotation.y += dt * (0.22 + i * 0.08); pivot.rotation.z = 0.42 + Math.sin(t * 0.5 + i * 2) * 0.22; });
        }
        const blinkers = [];
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 + 0.4, r = 150 + ((i * 47) % 70);
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5), new THREE.MeshBasicMaterial({ color: 0xFF3A3A, transparent: true, fog: false }));
          b.position.set(Math.cos(a) * r, 42 + (i % 4) * 9, Math.sin(a) * r); root.add(b); blinkers.push(b);
        }
        anim.push((dt, t) => { blinkers.forEach((b, i) => { b.material.opacity = (Math.sin(t * 2.4 + i * 1.1) > 0.4) ? 1 : 0.15; }); });
      }
      if (THEME && THEME.id === 'forest') {
        // parrots circling over the canopy
        const pc = [0xFF4D3D, 0x2FA8FF, 0xFFD23F, 0x2FA050, 0xFF8A66];
        for (let i = 0; i < 5; i++) {
          const g = mkBird(pc[i], 1.3); root.add(g);
          circling(g, (i % 2 ? 45 : -55), (i * 41) % 80 - 40, 22 + i * 7, 15 + (i % 3) * 4, (i % 2 ? -0.25 : 0.2), i * 1.9, 9, 0.6);
        }
      }
      if (THEME && THEME.id === 'beach') {
        // seagulls over the shore
        for (let i = 0; i < 4; i++) {
          const g = mkBird(0xFFFFFF, 1.15); root.add(g);
          circling(g, (i % 2 ? 40 : -50), (i * 37) % 70 - 35, 26 + i * 9, 13 + (i % 3) * 3, (i % 2 ? -0.22 : 0.18), i * 1.7, 7, 0.55);
        }
        // little sailboats drifting on the sea
        for (let i = 0; i < 2; i++) {
          const boat = new THREE.Group();
          const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 1.1), std(i ? 0xFF8A66 : 0x4FC8E8)); hull.position.y = 0.35; boat.add(hull);
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 5), std(0x8A6A44)); mast.position.y = 2.1; boat.add(mast);
          const sail = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.4, 4), std(0xFFFFFF, { side: THREE.DoubleSide })); sail.scale.z = 0.12; sail.position.y = 2.3; boat.add(sail);
          root.add(boat);
          const cx = i ? 150 : -160, cz = i ? -140 : 120, r = 26 + i * 10;
          anim.push((dt, t) => {
            const a = t * (0.05 + i * 0.02) + i * 2.5;
            boat.position.set(cx + Math.cos(a) * r, -1.5 + Math.sin(t * 1.1 + i) * 0.3, cz + Math.sin(a) * r);
            boat.rotation.y = -a - Math.PI / 2; boat.rotation.z = Math.sin(t * 0.9 + i) * 0.08;
          });
        }
      }
      if (THEME && THEME.id === 'dubai') {
        // hot-air balloons drifting over the city
        const cols = [[0xFFD23F, 0xFF8A66], [0x4FC8E8, 0xFFFFFF], [0xFF5A6E, 0xFFD23F], [0x9FE8CF, 0xFFFFFF]];
        for (let i = 0; i < 4; i++) {
          const b = mkBalloon(cols[i][0], cols[i][1], 1.7);
          const z = -110 + i * 70, y = 30 + (i % 2) * 12, off = i * 95;
          root.add(b);
          anim.push((dt, t) => {
            b.position.set(((t * 2.2 + off) % 440) - 220, y + Math.sin(t * 0.4 + i) * 2, z);
            b.rotation.y = Math.sin(t * 0.25 + i) * 0.4;
          });
        }
      }
      if (SKY) {
        // pastel sparkle dust swirling along the ribbon
        const n = 120, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = [];
        const pal = [[1, 0.54, 0.72], [1, 0.82, 0.25], [0.48, 0.88, 0.77], [0.49, 0.51, 0.99], [1, 1, 1]];
        for (let i = 0; i < n; i++) {
          const f = frameAt(i / n);
          const lat = (Math.random() - 0.5) * TRACK_W * 1.7;
          const x = f.p.x + f.nx * lat, z = f.p.z + f.nz * lat, y = f.p.y + 0.8 + Math.random() * 3.2;
          base.push([x, y, z]); pos.set([x, y, z], i * 3);
          const c = pal[i % 5]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ vertexColors: true, size: 0.5, transparent: true, opacity: 0.9, sizeAttenuation: true }));
        root.add(pts);
        anim.push((dt, t) => {
          const a = g.attributes.position.array;
          for (let i = 0; i < n; i++) {
            a[i * 3] = base[i][0] + Math.sin(t * 0.8 + i * 1.3) * 0.9;
            a[i * 3 + 1] = base[i][1] + Math.sin(t * 0.6 + i) * 0.7;
            a[i * 3 + 2] = base[i][2] + Math.cos(t * 0.7 + i * 2.1) * 0.9;
          }
          g.attributes.position.needsUpdate = true;
          pts.material.opacity = 0.7 + Math.sin(t * 1.8) * 0.25;
        });
      }
      if (THEME && (THEME.id === 'ice' || THEME.id === 'volcano' || THEME.id === 'forest' || THEME.id === 'candy')) {
        // ambient weather drifting over the track: snowfall / embers / leaves / sugar sparkles
        const conf = {
          ice:     { n: 170, size: 0.55, fall: 2.6, sway: 1.2, op: 0.95, cols: [[1, 1, 1], [0.85, 0.92, 1], [0.75, 0.86, 1]] },
          volcano: { n: 110, size: 0.45, fall: -3.2, sway: 0.8, op: 0.9, cols: [[1, 0.48, 0.16], [1, 0.72, 0.29], [0.91, 0.29, 0.16]] },
          forest:  { n: 160, size: 0.42, fall: 1.6, sway: 2.2, op: 0.95, cols: [[0.95, 0.85, 0.3], [0.9, 0.6, 0.18], [0.75, 0.9, 0.35]] },
          candy:   { n: 120, size: 0.4, fall: 0.8, sway: 1.0, op: 0.9, cols: [[1, 1, 1], [1, 0.82, 0.9], [0.75, 0.95, 1]] }
        }[THEME.id];
        const n = conf.n, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = [], spd = [];
        for (let i = 0; i < n; i++) {
          const f = frameAt(i / n);
          const lat = (Math.random() - 0.5) * (TRACK_W + 26);
          const x = f.p.x + f.nx * lat, z = f.p.z + f.nz * lat;
          base.push([x, z, f.p.y, Math.random() * 14]); spd.push(0.6 + Math.random() * 0.8);
          pos.set([x, f.p.y + base[i][3], z], i * 3);
          const c = conf.cols[i % conf.cols.length]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ vertexColors: true, size: conf.size, transparent: true, opacity: conf.op, sizeAttenuation: true }));
        root.add(pts);
        anim.push((dt, t) => {
          const a = g.attributes.position.array;
          for (let i = 0; i < n; i++) {
            const H = 14, ph = i * 1.7, s2 = spd[i];
            const yy = (((base[i][3] - conf.fall * t * s2) % H) + H) % H;
            a[i * 3] = base[i][0] + Math.sin(t * 0.9 * s2 + ph) * conf.sway;
            a[i * 3 + 1] = base[i][2] + yy;
            a[i * 3 + 2] = base[i][1] + Math.cos(t * 0.7 * s2 + ph) * conf.sway;
          }
          g.attributes.position.needsUpdate = true;
        });
      }
      // ---------- themed GLB props: base64-packed models placed along the road (DESERT: camel herd + palm oasis) ----------
      (function () {
        if (typeof THREE.GLTFLoader !== 'function') return;
        const CFG = {
          desert: [
            { files: ['prop-camel1.json', 'prop-camel2.json', 'prop-camel3.json', 'prop-camel4.json'], size: 2.7, ground: true, spots: [
              [0.055, 1, 11, 0.5], [0.065, 1, 14, -0.4], [0.08, -1, 12, 1.1],
              [0.86, 1, 11, 2.9], [0.87, 1, 14, 3.5], [0.93, -1, 12, 2.3], [0.94, -1, 15, 1.6]] },
            { files: ['prop-palm1.json', 'prop-palm2.json', 'prop-palm3.json', 'prop-palm4.json'], size: 7.5, ground: true, pick: 'PalmTree_2', spots: [
              [0.02, -1, 14, 0], [0.12, 1, 15, 1.1], [0.85, -1, 14, 2.3], [0.95, 1, 15, 0.7], [0.35, 1, 13, 0.4], [0.62, -1, 14, 2.9]] }
          ]
        }[def.id];
        if (!CFG) return;
        const loader = new THREE.GLTFLoader();
        CFG.forEach(kind => {
          Promise.all(kind.files.map(u => fetch(u).then(r => r.json())))
            .then(parts => {
              const b64 = parts.map(p => p.data).join(''), bin = atob(b64), u8 = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
              loader.parse(u8.buffer, '', gltf => {
                let src = gltf.scene;
                if (kind.pick) { let f0 = null; src.traverse(o => { if (!f0 && o.name === kind.pick) f0 = o; }); if (f0) src = f0; }
                const box = new THREE.Box3().setFromObject(src);
                const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
                const k = kind.size / (sz.y || 1);
                kind.spots.forEach(sp => {
                  const f = frameAt(sp[0] % 1), g = new THREE.Group(), m = src.clone(true);
                  m.scale.setScalar(k);
                  m.position.set(-ctr.x * k, -box.min.y * k - 0.05, -ctr.z * k);
                  g.add(m);
                  g.position.set(f.p.x + f.nx * sp[1] * sp[2], kind.ground ? 0 : f.p.y, f.p.z + f.nz * sp[1] * sp[2]);
                  g.rotation.y = sp[3];
                  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
                  root.add(g);
                });
              }, () => {});
            }).catch(() => {});
        });
      })();
      // ---------- VOLCANO RIDGE identity: falling lava drops that splat on the road and burn cars they hit ----------
      if (def.id === 'coaster') {
        const ND = 7, geoD = new THREE.SphereGeometry(1, 10, 8);
        for (let i = 0; i < ND; i++) {
          const mat = new THREE.MeshStandardMaterial({ color: 0xFF5A1E, emissive: 0xFF7A2A, emissiveIntensity: 1.4, roughness: 0.4, flatShading: true });
          const m = new THREE.Mesh(geoD, mat);
          m.visible = false; root.add(m);
          lavaDrops.push({ m: m, t: 0, lat: 0, y0: 0, ph: 'wait', wt: Math.random() * 3, ft: 0, x: 0, y: -999, z: 0, r: 1.6 });
        }
        anim.push((dt, tm) => {
          for (let i = 0; i < lavaDrops.length; i++) {
            const d = lavaDrops[i];
            if (d.ph === 'wait') {
              d.wt -= dt; d.m.visible = false; d.y = -999;
              if (d.wt <= 0) {
                d.t = Math.random(); d.lat = (Math.random() - 0.5) * (TRACK_W - 6);
                const f = frameAt(d.t);
                d.x = f.p.x + f.nx * d.lat; d.z = f.p.z + f.nz * d.lat; d.y0 = f.p.y;
                d.ph = 'fall'; d.ft = 0;
              }
            } else if (d.ph === 'fall') {
              d.ft += dt;
              const H = 26, T = 1.15, k = Math.min(1, d.ft / T);
              d.y = d.y0 + H * (1 - k * k);
              d.m.visible = true;
              d.m.position.set(d.x, d.y, d.z);
              const s = 0.9 + k * 0.5;
              d.m.scale.set(s, s * (1 + k * 0.9), s); // stretch as it falls
              if (k >= 1) { d.ph = 'splat'; d.ft = 0; }
            } else { // splat: flat glowing puddle that fades out
              d.ft += dt;
              const k = Math.min(1, d.ft / 0.8);
              d.y = d.y0 + 0.1;
              d.m.position.set(d.x, d.y, d.z);
              const s = 1.4 + k * 1.8;
              d.m.scale.set(s, 0.35 * (1 - k * 0.6), s);
              d.m.material.emissiveIntensity = 1.6 * (1 - k);
              if (k >= 1) { d.ph = 'wait'; d.wt = 1.2 + Math.random() * 2.6; d.m.visible = false; d.y = -999; d.m.material.emissiveIntensity = 1.4; }
            }
          }
        });
      }
    })();
    return {
      id: def.id,
      name: def.name,
      checkpoints: def.id === 'worldcup' ? [0.10, 0.26, 0.45, 0.62, 0.80] : null, // WORLD CUP: point-to-point journey, 5 checkpoints, no laps
      checkpointNames: def.id === 'worldcup' ? ['SKY CLIMB', 'SPIRAL TOWER', 'CLOUD ESSES', 'STAR JUMP', 'TROPHY DIVE'] : null,
      curve: curve,
      TRACK_W: TRACK_W,
      hwAt: hwAt,
      tracker: tracker,
      barrierAt: barrierAt,
      slowZones: worldSlowZones,
      lavaDrops: lavaDrops,
      obstacles: obstacles,
      group: root,
      startLights: {
        set: function (n) { startLamps.forEach((m, i) => m.color.setHex(i < n ? 0xFF2A1E : 0x2A2D33)); },
        go: function () { startLamps.forEach(m => m.color.setHex(0x39FF64)); },
        hide: function () { startLamps.forEach(m => m.color.setHex(0x2A2D33)); }
      },
      tick: function (dt, t) { anim.forEach(f => f(dt, t)); }
    };
  }

  window.FCG_buildWorld = buildWorld;
})();
