/* world.js — track, sky and scenery for Flashcard GP.
   buildWorld(scene) returns { curve, TRACK_W, tracker, tick }.
   The look matches the approved mock: dark asphalt, painted lines, kerbs,
   pine forest, white fences, purple mountains, ferris wheel, balloons, confetti. */
(function () {
  const R = 60;
  let TRACK_W = 16; // per-track road width: three lanes everywhere except Cone Alley

  // ---------- the five circuits ----------
  // ctrl points: [x, z] in units of R, y absolute elevation.
  // mountains: [x, z, radius, height] in world units (skipped if on the road).
  // obstacles: [t, lateralFraction] tire stacks parked ON the road.
  const TRACKS = {
    canyon: {
      id: 'canyon', name: 'SUNSET CANYON', blurb: 'the classic climb',
      fog: 0xC9A7E0, ground: 0x3ecf6e,
      ctrl: [
        [0.00, -1.30, 0], [0.90, -1.20, 0.4], [1.50, -0.70, 2.5], [1.55, 0.05, 5.5],
        [1.10, 0.80, 9], [0.30, 1.20, 12], [-0.55, 1.00, 13], [-1.15, 0.45, 10],
        [-1.30, -0.25, 6.5], [-0.95, -0.85, 3.5], [-0.45, -1.15, 1]],
      mountains: [[9, 9, 52, 30], [-38, 44, 26, 16], [46, 48, 20, 12]]
    },
    twist: {
      id: 'twist', name: 'MOUNTAIN TWIST', blurb: 'tight hairpins, high pass',
      fog: 0xB8A9E8, ground: 0x46c46e,
      ctrl: [
        [0, -1.15, 0], [0.251, -1.124, 0.6], [0.496, -1.054, 1.6], [0.76, -0.979, 3],
        [1.11, -0.918, 4.4], [1.485, -0.756, 6], [1.601, -0.41, 7.7], [1.417, -0.044, 9.3],
        [1.212, 0.232, 10.8], [1.112, 0.482, 12.2], [1.094, 0.796, 13.5], [1.056, 1.201, 14.5],
        [0.815, 1.486, 15.3], [0.42, 1.451, 15.8], [0.079, 1.278, 16], [-0.186, 1.164, 15.9],
        [-0.437, 1.1, 15.6], [-0.73, 1.071, 14.9], [-1.12, 1.048, 14.1], [-1.464, 0.862, 12.9],
        [-1.502, 0.485, 11.6], [-1.327, 0.123, 10.2], [-1.183, -0.152, 8.6], [-1.086, -0.394, 7],
        [-0.97, -0.618, 5.3], [-0.811, -0.815, 3.8], [-0.614, -0.972, 2.3], [-0.387, -1.083, 1.1],
        [-0.141, -1.141, 0.2]],
      mountains: [[0, 40, 34, 24], [-55, -8, 24, 15], [58, 30, 22, 14]]
    },
    gauntlet: {
      id: 'gauntlet', name: 'THE GAUNTLET', blurb: 'long & tricky',
      fog: 0xA9B4E8, ground: 0x3ec76e,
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
      id: 'coaster', name: 'ROLLERCOASTER RIDGE', blurb: 'big ups & downs',
      fog: 0xC2A3DC, ground: 0x3ecf6e,
      ctrl: [
        [0.00, -1.20, 0], [0.75, -1.15, 3], [1.35, -0.85, 7], [1.55, -0.30, 11],
        [1.35, 0.30, 14], [0.85, 0.75, 15], [0.25, 1.05, 12], [-0.35, 1.15, 8],
        [-0.90, 0.95, 4], [-1.25, 0.55, 1], [-1.30, -0.05, 0], [-1.05, -0.65, 1],
        [-0.60, -1.05, 0]],
      mountains: [[5, 5, 40, 26], [-52, -40, 24, 15], [58, 52, 22, 14]]
    },
    desert: {
      id: 'desert', name: 'DESERT DASH', blurb: 'red rocks & rolling dunes',
      fog: 0xF0C48C, ground: 0xE9C67F,
      ctrl: [
        [0.00, -1.25, 0], [0.85, -1.15, 0.5], [1.45, -0.75, 1.5], [1.55, -0.15, 3],
        [1.25, 0.45, 5], [0.65, 0.90, 7], [-0.05, 1.10, 8], [-0.75, 1.05, 6.5],
        [-1.25, 0.75, 4], [-1.45, 0.25, 2], [-1.30, -0.35, 1], [-0.85, -0.85, 0], [-0.40, -1.15, 0]],
      mesas: [[46, -40, 30, 22], [-52, -30, 22, 15], [58, 38, 26, 18], [-40, 55, 20, 13], [6, 66, 16, 10]]
    },
    cones: {
      id: 'cones', name: 'CONE ALLEY', blurb: 'dodge the tire stacks',
      fog: 0xC9A7E0, ground: 0x41c86c,
      ctrl: [
        [0, -1.3, 0], [0.95, -1.18, 0.5], [1.45, -0.75, 1], [1.55, -0.25, 1.5],
        [1.35, 0.35, 1.5], [0.95, 0.72, 1], [0.3, 1.12, 0.5], [-0.45, 1.18, 0],
        [-1.15, 0.92, 0], [-1.5, 0.45, 0.5], [-1.42, -0.3, 1], [-1.05, -0.72, 0.5],
        [-0.55, -1.05, 0.2]],
      mountains: [[-4, -2, 30, 20], [-58, 48, 24, 15], [55, 55, 22, 13]],
      obstacles: [[0.09, 0.3], [0.20, -0.35], [0.32, 0.05], [0.44, 0.35], [0.56, -0.3],
                  [0.67, 0.25], [0.79, -0.25], [0.90, 0.3]]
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
      id: 'park', name: 'THEME PARK', blurb: 'coaster climbs & drops',
      fog: 0xC2A3DC, ground: 0x3ecf6e,
      ctrl: [
        [0.00, -1.25, 0], [0.55, -1.28, 0], [1.10, -1.15, 0.5], [1.48, -0.80, 2],
        [1.60, -0.30, 6], [1.45, 0.25, 12], [1.10, 0.70, 14], [0.60, 1.00, 10],
        [0.10, 1.15, 4], [-0.40, 1.10, 1], [-0.90, 0.90, 0.5], [-1.25, 0.55, 3],
        [-1.40, 0.05, 8], [-1.25, -0.45, 10], [-0.90, -0.80, 6], [-0.50, -1.05, 2],
        [-0.20, -1.20, 0.5]],
      mountains: []
    }
  };
  window.FCG_TRACKS = Object.keys(TRACKS).map(k => ({ id: k, name: TRACKS[k].name, blurb: TRACKS[k].blurb }));

  function buildWorld(scene, trackId) {
    const def = TRACKS[trackId] || TRACKS.canyon;
    TRACK_W = def.id === 'cones' ? 5.5 : 16; // one very tough single lane; three lanes elsewhere
    const NIGHT = def.id === 'night';
    const DESERT = def.id === 'desert';
    const root = new THREE.Group(); scene.add(root);
    scene.fog = new THREE.Fog(def.fog, NIGHT ? 85 : 110, NIGHT ? 300 : 380);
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

    function circleTexture(draw) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      draw(cv.getContext('2d'));
      return new THREE.CanvasTexture(cv);
    }

    // ---------- sky ----------
    if (!NIGHT) {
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
      root.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: NIGHT ? 2.2 : 1.9, sizeAttenuation: true, transparent: true, opacity: NIGHT ? 0.95 : 0.75, fog: false })));
    })();

    const glowTex = circleTexture(ctx => {
      const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,240,210,.65)'); g.addColorStop(1, 'rgba(255,240,210,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    });
    if (!NIGHT) {
    const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, fog: false, depthWrite: false }));
    sunGlow.position.set(125, 48, -175); sunGlow.scale.set(140, 140, 1); root.add(sunGlow);
    }

    if (!NIGHT) {
    // mountain ring, snow on the tall peaks (flat-top mesas on desert)
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + 0.2;
      const r = 215 + ((i * 37) % 60);
      const h = 26 + ((i * 53) % 38);
      const m = new THREE.Mesh(
        DESERT ? new THREE.CylinderGeometry(h * 0.52, h * 0.8, h, 8) : new THREE.ConeGeometry(h * 0.95, h, 5),
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xB45A3C : 0xC96F4A) : (i % 2 ? 0x7B61B8 : 0x8F6FD1), flatShading: true, roughness: 1 }));
      m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
      m.rotation.y = i; root.add(m);
      if (h > 36 && !DESERT) {
        const snow = new THREE.Mesh(new THREE.ConeGeometry(h * 0.30, h * 0.32, 5),
          new THREE.MeshStandardMaterial({ color: 0xFFF3FA, flatShading: true, roughness: 1 }));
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
    if (!NIGHT) {
    lowCloud(-70, 34, -145, 1.6); lowCloud(40, 44, -170, 2.1); lowCloud(-20, 52, -120, 1.1); lowCloud(110, 27, -105, 1.3);
    lowCloud(-140, 40, -60, 1.8); lowCloud(90, 56, -140, 1.4); lowCloud(160, 38, -30, 1.7); lowCloud(-110, 48, 90, 1.5);
    lowCloud(30, 42, 130, 1.9); lowCloud(140, 50, 100, 1.2);
    }

    // ---------- ground ----------
    const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 48),
      new THREE.MeshStandardMaterial({ color: def.ground, flatShading: true, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; root.add(ground);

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
      const rockCols = DESERT ? [0xC96F4A, 0xB45A3C] : [0x8F7A9E, 0x7B6A94];
      const snowM = new THREE.MeshStandardMaterial({ color: 0xFFF3FA, flatShading: true, roughness: 1 });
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
      const hl = TRACK_W / 2, eh = TRACK_W / 2 + 2.6;
      for (let i = 0; i <= N; i++) {
        const f = frameAt(i / N), p = f.p, nx = f.nx, nz = f.nz;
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
          // shelf top
          eidx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          // skirts: left wall (v0->v2), right wall (v1->v3)
          eidx.push(b + 2, b + 6, b, b + 6, b + 4, b);
          eidx.push(b + 1, b + 7, b + 3, b + 1, b + 5, b + 7);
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
      root.add(new THREE.Mesh(g, roadMat));
      if (def.id !== 'park') { // THEME PARK floats its road on coaster pillars instead
      const eg = new THREE.BufferGeometry();
      eg.setAttribute('position', new THREE.Float32BufferAttribute(epos, 3));
      eg.setIndex(eidx); eg.computeVertexNormals();
      root.add(new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ color: 0x8F7A66, flatShading: true, roughness: 1, side: THREE.DoubleSide })));
      }
    })();

    // kerbs: continuous red-white segments, no gaps, following the elevation
    const kerbR = new THREE.MeshStandardMaterial({ color: 0xff5a6e, flatShading: true, roughness: 1 });
    const kerbW = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 });
    const KLEN = 1.62, KN = Math.ceil(TRACK_LEN / KLEN);
    const kerbG = NIGHT ? new THREE.BoxGeometry(1.4, 0.12, KLEN + 0.12) : new THREE.BoxGeometry(1.05, 0.2, KLEN + 0.12);
    const koff = NIGHT ? TRACK_W / 2 + 0.72 : TRACK_W / 2 + 0.55;
    for (let i = 0; i < KN; i++) {
      const f = frameAt(i / KN), p = f.p;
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
          const o1 = side * (TRACK_W / 2 - 0.55), o2 = side * (TRACK_W / 2 - 0.15);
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
      const poleM = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true });
      const poleG = new THREE.CylinderGeometry(0.28, 0.28, 7, 8);
      [-TRACK_W / 2 - 1.4, TRACK_W / 2 + 1.4].forEach(off => {
        const p = new THREE.Mesh(poleG, poleM); p.position.set(off, 3.5, 0); g.add(p);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 4.6, 1.7, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xFFE9A8, flatShading: true }));
      beam.position.y = 7; g.add(beam);
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128;
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#FFE9A8'; ctx.fillRect(0, 0, 1024, 128);
      ctx.font = '84px "Archivo Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#14171A'; ctx.fillText('FLASHCARD GP', 512, 70);
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_W + 4.2, 1.45),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      ban.position.set(0, 7, 0.48); g.add(ban);
      const ban2 = ban.clone(); ban2.rotation.y = Math.PI; ban2.position.z = -0.48; g.add(ban2);
      g.position.set(startP.x, startP.y, startP.z); g.rotation.y = yaw; root.add(g);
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
        new THREE.MeshStandardMaterial({ color: 0x6B4A32, flatShading: true }));
      trunk.position.y = 0.7; g.add(trunk);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.0, 7),
        new THREE.MeshStandardMaterial({ color: 0x1E7A4C, flatShading: true })); c1.position.y = 3.0; g.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.4, 7),
        new THREE.MeshStandardMaterial({ color: 0x2E9E60, flatShading: true })); c2.position.y = 4.6; g.add(c2);
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.7; root.add(g);
    }
    function rock(x, z, s) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: DESERT ? 0xC98A62 : 0xB9A9C9, flatShading: true }));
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
    if (!NIGHT && !DESERT) {
    [[-39, -124, 1.4], [36, -115, 1.1], [124, -52, 1.5], [104, 72, 1.2], [26, 104, 1.6], [-78, 98, 1.1], [-124, 26, 1.4], [-104, -65, 1.0], [0, -39, 0.9], [16, 36, 0.8], [-31, 13, 1.0], [72, -13, 1.2], [-59, -20, 0.9]]
      .forEach(p => { if (farFromTrack(p[0], p[1], TRACK_W / 2 + 5)) pine(p[0], p[1], p[2]); });
    }
    if (!NIGHT && !DESERT) {
    // dense forest belts all around the circuit
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2 + 0.07, r = 108 + ((i * 37) % 78);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (farFromTrack(x, z, TRACK_W / 2 + 5)) pine(x, z, 1.1 + (i % 4) * 0.3);
    }
    }
    if (!NIGHT && !DESERT) {
    // pines climbing the mountain flank
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2 + 0.31, rr = 34 + (i * 13) % 16;
      const x = 9 + Math.cos(a) * rr, z = 9 + Math.sin(a) * rr;
      if (farFromTrack(x, z, TRACK_W / 2 + 4)) { pine(x, z, 0.9 + (i % 3) * 0.25); }
    }
    }
    if (!NIGHT) {
    // roadside clusters just off the kerbs (pines; cacti on desert)
    for (let i = 0; i < 26; i++) {
      const t = (i * 0.037 + 0.05) % 1, f = frameAt(t);
      const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 4.5 + (i % 3) * 2.5;
      const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
      if (f.p.y < 2.5 && farFromTrack(x, z, TRACK_W / 2 + 3)) (DESERT ? cactus : pine)(x, z, 1.0 + (i % 3) * 0.3);
    }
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
    if (!NIGHT) {
    [[-20, -91, 1.3], [91, 26, 1.0], [-91, 59, 1.5], [52, 78, 0.9], [13, -78, 0.8]]
      .forEach(p => { if (farFromTrack(p[0], p[1], TRACK_W / 2 + 4)) rock(p[0], p[1], p[2]); });
    }
    if (!NIGHT) {
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + 0.13, r = 124 + ((i * 29) % 65);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (farFromTrack(x, z, TRACK_W / 2 + 6)) (DESERT ? cactus : pine)(x, z, 1.3 + (i % 3) * 0.35);
    }
    }
    if (!NIGHT) {
    // rolling hills, two rings so the horizon has depth
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + 0.4, r = 91 + ((i * 41) % 46);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const hr = 15 + (i % 3) * 6;
      if (!farFromTrack(x, z, hr + TRACK_W / 2 + 6)) continue;
      const h = new THREE.Mesh(new THREE.SphereGeometry(hr, 8, 6),
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xE3BD7A : 0xEFCF94) : (i % 2 ? 0x35bd66 : 0x49d77c), flatShading: true }));
      h.position.set(x, -5, z); h.scale.y = 0.45; root.add(h);
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.9, r = 160 + ((i * 29) % 40);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const hr = 26 + (i % 3) * 9;
      if (!farFromTrack(x, z, hr + TRACK_W / 2 + 6)) continue;
      const h = new THREE.Mesh(new THREE.SphereGeometry(hr, 8, 6),
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xDBB26E : 0xE9C67F) : (i % 2 ? 0x3ecf6e : 0x57dc86), flatShading: true }));
      h.position.set(x, -7, z); h.scale.y = 0.5; root.add(h);
    }
    }

    // white picket fences (segments shared with the collision barrierAt below)
    const FENCE_SEGS = [[0.02, 0.14, 1], [0.18, 0.34, -1], [0.38, 0.52, 1], [0.56, 0.72, -1], [0.76, 0.9, 1], [0.88, 0.99, -1]];
    function fenceRun(t0, t1, side) {
      const posts = [];
      const n = Math.max(2, Math.round((t1 - t0) * 420));
      for (let i = 0; i <= n; i++) {
        const t = t0 + (t1 - t0) * i / n, f = frameAt(t);
        const off = (TRACK_W / 2 + 2.2) * side;
        posts.push(new THREE.Vector3(f.p.x + f.nx * off, f.p.y, f.p.z + f.nz * off));
      }
      const postM = new THREE.MeshStandardMaterial({ color: DESERT ? 0xB08A5E : 0xffffff, flatShading: true });
      for (let i = 0; i < posts.length; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), postM);
        post.position.set(posts[i].x, posts[i].y + 0.5, posts[i].z); root.add(post);
        if (i > 0) {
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
    if (!NIGHT) {
    FENCE_SEGS.forEach(s => fenceRun(s[0], s[1], s[2]));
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

    if (!NIGHT) {
    // ground patches
    const patchCols = DESERT ? [0xE3BD7A, 0xEFCF94, 0xDBB26E] : [0x35bd66, 0x49d77c, 0x3ecf6e];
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
    const flowerCols = [0xFF9DB8, 0xFFE08A, 0xffffff, 0x9BD8FF];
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
        new THREE.MeshStandardMaterial({ color: DESERT ? (i % 2 ? 0xB8A05E : 0xC7AE6E) : (i % 2 ? 0x2FD67B : 0x3bbf6e), flatShading: true }));
      b.position.set(x, 0.55, z); b.scale.y = 0.75; root.add(b);
    }
    }
    // tire stacks
    function tireStack(x, y, z) {
      const cols = [0xFF5A6E, 0xffffff, 0x9BD8FF];
      for (let i = 0; i < 3; i++) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.5, 10),
          new THREE.MeshStandardMaterial({ color: cols[i], flatShading: true }));
        t.position.set(x, y + 0.25 + i * 0.5, z); root.add(t);
      }
    }
    [0.10, 0.16, 0.27, 0.38, 0.49, 0.6, 0.71, 0.83, 0.94].forEach((t, i) => {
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
    if (!NIGHT) (function () {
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

    if (!NIGHT) {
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
    if (!NIGHT) (function () {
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
    (function () {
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

    // ferris wheel landmark
    if (!NIGHT) (function () {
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
      const rockM1 = new THREE.MeshStandardMaterial({ color: 0x8F7A9E, flatShading: true, roughness: 1 });
      const rockM2 = new THREE.MeshStandardMaterial({ color: 0x7B6A94, flatShading: true, roughness: 1 });
      const g = new THREE.Group();

      // cliff face the falls spill over
      const cliff = new THREE.Mesh(new THREE.ConeGeometry(16, 30, 7), rockM1);
      cliff.position.set(0, 13, 3); cliff.rotation.y = 0.4; g.add(cliff);
      const cliff2 = new THREE.Mesh(new THREE.ConeGeometry(10, 20, 6), rockM2);
      cliff2.position.set(9, 8, 6); cliff2.rotation.y = 1.3; g.add(cliff2);

      // falling water: streaked scrolling texture on a slightly tilted slab
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256;
      const cx2 = cv.getContext('2d');
      cx2.fillStyle = '#8FD2F2'; cx2.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 26; i++) {
        cx2.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.45)';
        const w = 2 + Math.random() * 5, x = Math.random() * 128, y = Math.random() * 256, h = 30 + Math.random() * 80;
        cx2.fillRect(x, y, w, h);
      }
      const waterTex = new THREE.CanvasTexture(cv);
      waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
      const falls = new THREE.Mesh(new THREE.BoxGeometry(6.5, 22, 0.7),
        new THREE.MeshStandardMaterial({ map: waterTex, color: 0xBFE8FF, flatShading: true, transparent: true, opacity: 0.92, roughness: 0.15 }));
      falls.position.set(0, 10.2, -6.4); falls.rotation.x = 0.22; g.add(falls);
      anim.push((dt) => { waterTex.offset.y -= dt * 1.4; });

      // plunge pool + foam ring + mist puffs
      const pool = new THREE.Mesh(new THREE.CircleGeometry(11, 24),
        new THREE.MeshStandardMaterial({ color: 0x6FC3E8, flatShading: true, roughness: 0.25 }));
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
        halo.position.y = 15; halo.scale.set(13, 13, 1); g.add(halo);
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
      if (NIGHT) return WALL_LAT;
      for (let i = 0; i < FENCE_SEGS.length; i++) {
        const s = FENCE_SEGS[i];
        if (s[2] === side && t >= s[0] && t <= s[1]) return FENCE_LAT;
      }
      return null;
    }

    return {
      id: def.id,
      name: def.name,
      curve: curve,
      TRACK_W: TRACK_W,
      tracker: tracker,
      barrierAt: barrierAt,
      obstacles: obstacles,
      group: root,
      tick: function (dt, t) { anim.forEach(f => f(dt, t)); }
    };
  }

  window.FCG_buildWorld = buildWorld;
})();
