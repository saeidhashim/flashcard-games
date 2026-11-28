/* world.js — track, sky and scenery for Flashcard GP.
   buildWorld(scene) returns { curve, TRACK_W, tracker, tick }.
   The look matches the approved mock: dark asphalt, painted lines, kerbs,
   pine forest, white fences, purple mountains, ferris wheel, balloons, confetti. */
(function () {
  const R = 60, TRACK_W = 11;

  function buildWorld(scene) {
    scene.fog = new THREE.Fog(0xC9A7E0, 110, 380);
    scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x8a6fae, 0.9));
    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const sun = new THREE.DirectionalLight(0xfff0d0, 0.8);
    sun.position.set(40, 55, -55); scene.add(sun);

    const anim = []; // fns(dt, t)

    function circleTexture(draw) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      draw(cv.getContext('2d'));
      return new THREE.CanvasTexture(cv);
    }

    // ---------- sky ----------
    const sunTex = circleTexture(ctx => {
      ctx.fillStyle = '#FFE9C4'; ctx.beginPath(); ctx.arc(128, 128, 120, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(90,60,110,.22)';
      for (let y = 16; y < 256; y += 18) for (let x = 16; x < 256; x += 18) {
        const dx = x - 128, dy = y - 128;
        if (dx * dx + dy * dy < 110 * 110) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
      }
    });
    const sunSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, fog: false }));
    sunSp.position.set(125, 48, -175); sunSp.scale.set(27, 27, 1); scene.add(sunSp);

    (function stars() {
      const n = 500, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = 240 + Math.random() * 160, th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.42;
        pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        pos[i * 3 + 1] = 40 + r * Math.cos(ph) * 0.7;
        pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.9, sizeAttenuation: true, transparent: true, opacity: 0.75, fog: false })));
    })();

    const glowTex = circleTexture(ctx => {
      const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,240,210,.65)'); g.addColorStop(1, 'rgba(255,240,210,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    });
    const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, fog: false, depthWrite: false }));
    sunGlow.position.copy(sunSp.position); sunGlow.scale.set(140, 140, 1); scene.add(sunGlow);

    // mountain ring
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + 0.2;
      const r = 215 + ((i * 37) % 60);
      const h = 26 + ((i * 53) % 38);
      const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.95, h, 5),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x7B61B8 : 0x8F6FD1, flatShading: true, roughness: 1 }));
      m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
      m.rotation.y = i; scene.add(m);
    }

    function lowCloud(x, y, z, s) {
      const g = new THREE.Group();
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 });
      [[0, 0, 0, 3.2], [2.8, -0.4, 0.4, 2.2], [-2.7, -0.5, 0.2, 2.0], [0.8, 0.9, -0.4, 1.8]].forEach(p => {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(p[3], 0), m);
        b.position.set(p[0], p[1], p[2]); b.scale.y = 0.55; g.add(b);
      });
      g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
      const x0 = x;
      anim.push((dt, t) => { g.position.x = x0 + Math.sin(t * 0.05 + x0) * 6; });
    }
    lowCloud(-70, 34, -145, 1.6); lowCloud(40, 44, -170, 2.1); lowCloud(-20, 52, -120, 1.1); lowCloud(110, 27, -105, 1.3);

    // ---------- ground ----------
    const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 48),
      new THREE.MeshStandardMaterial({ color: 0x3ecf6e, flatShading: true, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; scene.add(ground);

    // ---------- track spline: mountain circuit with climb + descent ----------
    // [x, z] in units of R, y absolute elevation. Start/finish straight in the
    // south, climb up the east flank, summit pass in the north, switchback
    // descent down the west side back to the line.
    const ctrl = [
      [0.00, -1.30, 0], [0.90, -1.20, 0.4], [1.50, -0.70, 2.5], [1.55, 0.05, 5.5],
      [1.10, 0.80, 9], [0.30, 1.20, 12], [-0.55, 1.00, 13], [-1.15, 0.45, 10],
      [-1.30, -0.25, 6.5], [-0.95, -0.85, 3.5], [-0.45, -1.15, 1]
    ].map(p => new THREE.Vector3(p[0] * R, p[2], p[1] * R));
    const curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.6);
    const TRACK_LEN = curve.getLength();
    // horizontal normal + slope for a curve sample
    function frameAt(t) {
      const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const hl2 = Math.hypot(tan.x, tan.z) || 1e-6;
      const nx = -tan.z / hl2, nz = tan.x / hl2;
      return { p: p, tan: tan, nx: nx, nz: nz, yaw: Math.atan2(tan.x, tan.z), pitch: Math.atan2(tan.y, hl2) };
    }

    // ---------- the mountain the track twists around ----------
    (function () {
      const rockM = new THREE.MeshStandardMaterial({ color: 0x8F7A9E, flatShading: true, roughness: 1 });
      const rockM2 = new THREE.MeshStandardMaterial({ color: 0x7B6A94, flatShading: true, roughness: 1 });
      const snowM = new THREE.MeshStandardMaterial({ color: 0xFFF3FA, flatShading: true, roughness: 1 });
      const big = new THREE.Mesh(new THREE.ConeGeometry(52, 30, 7), rockM);
      big.position.set(9, 13, 9); big.rotation.y = 0.7; scene.add(big);
      const snow = new THREE.Mesh(new THREE.ConeGeometry(14.5, 9.5, 7), snowM);
      snow.position.set(9, 28 - 4.4, 9); snow.rotation.y = 0.7; scene.add(snow);
      const m2 = new THREE.Mesh(new THREE.ConeGeometry(26, 16, 6), rockM2);
      m2.position.set(-38, 6, 44); m2.rotation.y = 1.9; scene.add(m2);
      const m3 = new THREE.Mesh(new THREE.ConeGeometry(20, 12, 6), rockM2);
      m3.position.set(46, 4, 48); m3.rotation.y = 0.3; scene.add(m3);
    })();

    // road ribbon + rocky embankment down to the ground
    (function buildRoad() {
      const N = 420, pos = [], idx = [], epos = [], eidx = [];
      const hl = TRACK_W / 2, eh = TRACK_W / 2 + 2.6;
      for (let i = 0; i <= N; i++) {
        const f = frameAt(i / N), p = f.p, nx = f.nx, nz = f.nz;
        pos.push(p.x + nx * hl, p.y + 0.02, p.z + nz * hl, p.x - nx * hl, p.y + 0.02, p.z - nz * hl);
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
      g.setIndex(idx); g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3E4257, flatShading: true, roughness: 1, side: THREE.DoubleSide })));
      const eg = new THREE.BufferGeometry();
      eg.setAttribute('position', new THREE.Float32BufferAttribute(epos, 3));
      eg.setIndex(eidx); eg.computeVertexNormals();
      scene.add(new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ color: 0x8F7A66, flatShading: true, roughness: 1, side: THREE.DoubleSide })));
    })();

    // kerbs: continuous red-white segments, no gaps, following the elevation
    const kerbR = new THREE.MeshStandardMaterial({ color: 0xff5a6e, flatShading: true, roughness: 1 });
    const kerbW = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 });
    const KLEN = 1.62, KN = Math.ceil(TRACK_LEN / KLEN);
    const kerbG = new THREE.BoxGeometry(1.05, 0.2, KLEN + 0.12);
    for (let i = 0; i < KN; i++) {
      const f = frameAt(i / KN), p = f.p;
      [-1, 1].forEach(side => {
        const k = new THREE.Mesh(kerbG, (i % 2 === 0) ? kerbR : kerbW);
        k.position.set(p.x + f.nx * side * (TRACK_W / 2 + 0.55), p.y + 0.08, p.z + f.nz * side * (TRACK_W / 2 + 0.55));
        k.rotation.order = 'YXZ'; k.rotation.y = f.yaw; k.rotation.x = -f.pitch;
        scene.add(k);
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
      scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })));
    })();

    // center line: straight dashes, evenly spaced along the road
    (function () {
      const DASH = 2.6, GAP = 3.4, HW = 0.17;
      const nD = Math.floor(TRACK_LEN / (DASH + GAP));
      const pos = [], idx = [];
      for (let i = 0; i < nD; i++) {
        const t0 = (i * (DASH + GAP)) / TRACK_LEN, t1 = (i * (DASH + GAP) + DASH) / TRACK_LEN;
        const f0 = frameAt(t0), f1 = frameAt(t1);
        const b = pos.length / 3;
        pos.push(
          f0.p.x + f0.nx * HW, f0.p.y + 0.045, f0.p.z + f0.nz * HW,
          f0.p.x - f0.nx * HW, f0.p.y + 0.045, f0.p.z - f0.nz * HW,
          f1.p.x + f1.nx * HW, f1.p.y + 0.045, f1.p.z + f1.nz * HW,
          f1.p.x - f1.nx * HW, f1.p.y + 0.045, f1.p.z - f1.nz * HW);
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })));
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
    startLine.position.set(startP.x, startP.y + 0.045, startP.z); scene.add(startLine);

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
      g.position.set(startP.x, startP.y, startP.z); g.rotation.y = yaw; scene.add(g);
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
      g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = x * 1.7; scene.add(g);
    }
    function rock(x, z, s) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ color: 0xB9A9C9, flatShading: true }));
      r.position.set(x, 0.5 * s, z); r.scale.set(s, s * 0.7, s); r.rotation.y = x; scene.add(r);
    }
    [[-39, -124, 1.4], [36, -115, 1.1], [124, -52, 1.5], [104, 72, 1.2], [26, 104, 1.6], [-78, 98, 1.1], [-124, 26, 1.4], [-104, -65, 1.0], [0, -39, 0.9], [16, 36, 0.8], [-31, 13, 1.0], [72, -13, 1.2], [-59, -20, 0.9]]
      .forEach(p => { if (farFromTrack(p[0], p[1], TRACK_W / 2 + 5)) pine(p[0], p[1], p[2]); });
    // dense forest belts all around the circuit
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * Math.PI * 2 + 0.07, r = 108 + ((i * 37) % 78);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (farFromTrack(x, z, TRACK_W / 2 + 5)) pine(x, z, 1.1 + (i % 4) * 0.3);
    }
    // pines climbing the mountain flank
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * Math.PI * 2 + 0.31, rr = 34 + (i * 13) % 16;
      const x = 9 + Math.cos(a) * rr, z = 9 + Math.sin(a) * rr;
      if (farFromTrack(x, z, TRACK_W / 2 + 4)) { pine(x, z, 0.9 + (i % 3) * 0.25); }
    }
    // roadside clusters just off the kerbs
    for (let i = 0; i < 26; i++) {
      const t = (i * 0.037 + 0.05) % 1, f = frameAt(t);
      const side = i % 2 ? 1 : -1, off = TRACK_W / 2 + 4.5 + (i % 3) * 2.5;
      const x = f.p.x + f.nx * side * off, z = f.p.z + f.nz * side * off;
      if (f.p.y < 2.5 && farFromTrack(x, z, TRACK_W / 2 + 3)) pine(x, z, 1.0 + (i % 3) * 0.3);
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
      scene.add(g);
    }
    [[0.13, -1], [0.22, 1], [0.34, -1], [0.44, 1], [0.53, -1], [0.63, 1], [0.74, -1], [0.85, 1], [0.95, -1]]
      .forEach(c => chevron(c[0], c[1]));
    [[-20, -91, 1.3], [91, 26, 1.0], [-91, 59, 1.5], [52, 78, 0.9], [13, -78, 0.8]]
      .forEach(p => { if (farFromTrack(p[0], p[1], TRACK_W / 2 + 4)) rock(p[0], p[1], p[2]); });
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + 0.13, r = 124 + ((i * 29) % 65);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (farFromTrack(x, z, TRACK_W / 2 + 6)) pine(x, z, 1.3 + (i % 3) * 0.35);
    }
    // rolling hills
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + 0.4, r = 91 + ((i * 41) % 46);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!farFromTrack(x, z, TRACK_W / 2 + 10)) continue;
      const h = new THREE.Mesh(new THREE.SphereGeometry(15 + (i % 3) * 6, 8, 6),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x35bd66 : 0x49d77c, flatShading: true }));
      h.position.set(x, -5, z); h.scale.y = 0.45; scene.add(h);
    }

    // white picket fences
    function fenceRun(t0, t1, side) {
      const posts = [];
      const n = Math.max(2, Math.round((t1 - t0) * 420));
      for (let i = 0; i <= n; i++) {
        const t = t0 + (t1 - t0) * i / n, f = frameAt(t);
        const off = (TRACK_W / 2 + 2.2) * side;
        posts.push(new THREE.Vector3(f.p.x + f.nx * off, f.p.y, f.p.z + f.nz * off));
      }
      const postM = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
      for (let i = 0; i < posts.length; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), postM);
        post.position.set(posts[i].x, posts[i].y + 0.5, posts[i].z); scene.add(post);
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
            scene.add(rail);
          });
        }
      }
    }
    fenceRun(0.02, 0.14, 1); fenceRun(0.18, 0.34, -1); fenceRun(0.38, 0.52, 1);
    fenceRun(0.56, 0.72, -1); fenceRun(0.76, 0.9, 1); fenceRun(0.88, 0.99, -1);

    // skid marks
    function skid(x, y, z, yaw, len, w) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 0.34, len),
        new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.3 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = yaw; m.position.set(x, y + 0.028, z); scene.add(m);
    }
    [0.22, 0.5, 0.78].forEach(t => {
      const f = frameAt(t);
      skid(f.p.x - f.nx * 1.4, f.p.y, f.p.z - f.nz * 1.4, -f.yaw + 0.3, 9);
      skid(f.p.x + f.nx * 0.2, f.p.y, f.p.z + f.nz * 0.2, -f.yaw + 0.5, 7);
      skid(f.p.x - f.nx * 2.6, f.p.y, f.p.z - f.nz * 2.6, -f.yaw + 0.25, 8);
    });

    // ground patches
    const patchCols = [0x35bd66, 0x49d77c, 0x3ecf6e];
    for (let i = 0; i < 55; i++) {
      const a = Math.random() * Math.PI * 2, r = 16 + Math.random() * 170;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!farFromTrack(x, z, TRACK_W / 2 + 4)) continue;
      const p = new THREE.Mesh(new THREE.CircleGeometry(3 + Math.random() * 8, 8),
        new THREE.MeshStandardMaterial({ color: patchCols[i % 3], flatShading: true, roughness: 1 }));
      p.rotation.x = -Math.PI / 2; p.rotation.z = Math.random() * 3; p.position.set(x, 0.005, z);
      scene.add(p);
    }
    // flowers
    const flowerCols = [0xFF9DB8, 0xFFE08A, 0xffffff, 0x9BD8FF];
    for (let i = 0; i < 130; i++) {
      const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 160;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!farFromTrack(x, z, TRACK_W / 2 + 2.5)) continue;
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + Math.random() * 0.08, 0),
        new THREE.MeshStandardMaterial({ color: flowerCols[i % 4], flatShading: true }));
      f.position.set(x, 0.14, z); scene.add(f);
    }
    // bushes
    for (let i = 0; i < 32; i++) {
      const t = Math.random(), p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const side = Math.random() < 0.5 ? -1 : 1;
      const off = TRACK_W / 2 + 2.5 + Math.random() * 5;
      const x = p.x + (-tan.z) * side * off, z = p.z + tan.x * side * off;
      if (!farFromTrack(x, z, TRACK_W / 2 + 2)) continue;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + Math.random() * 0.8, 0),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0x2FD67B : 0x3bbf6e, flatShading: true }));
      b.position.set(x, 0.55, z); b.scale.y = 0.75; scene.add(b);
    }
    // tire stacks
    function tireStack(x, y, z) {
      const cols = [0xFF5A6E, 0xffffff, 0x9BD8FF];
      for (let i = 0; i < 3; i++) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.5, 10),
          new THREE.MeshStandardMaterial({ color: cols[i], flatShading: true }));
        t.position.set(x, y + 0.25 + i * 0.5, z); scene.add(t);
      }
    }
    [0.16, 0.38, 0.6, 0.83].forEach(t => {
      const f = frameAt(t);
      tireStack(f.p.x + f.nx * (TRACK_W / 2 + 3), f.p.y, f.p.z + f.nz * (TRACK_W / 2 + 3));
      tireStack(f.p.x - f.nx * (TRACK_W / 2 + 3), f.p.y, f.p.z - f.nz * (TRACK_W / 2 + 3));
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
      g.position.set(x, 0, z); scene.add(g);
      anim.push((dt, t) => { f.rotation.y = Math.sin(t * 2 + x) * 0.25; });
    }
    const flagCols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF];
    [0.97, 0.03].forEach((t, i) => {
      const f = frameAt(t);
      flagPole(f.p.x + f.nx * (TRACK_W / 2 + 2.2), f.p.y, f.p.z + f.nz * (TRACK_W / 2 + 2.2), flagCols[i % 4]);
      flagPole(f.p.x - f.nx * (TRACK_W / 2 + 2.2), f.p.y, f.p.z - f.nz * (TRACK_W / 2 + 2.2), flagCols[(i + 2) % 4]);
    });

    // billboards
    function billboard(x, y0, z, yaw, text, bg) {
      const g = new THREE.Group();
      const poleM = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true });
      [-2.2, 2.2].forEach(px => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.6, 6), poleM);
        p.position.set(px, 2.3, 0); g.add(p);
      });
      const cv = document.createElement('canvas'); cv.width = 640; cv.height = 288;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 640, 288);
      ctx.lineWidth = 18; ctx.strokeStyle = '#14171A'; ctx.strokeRect(9, 9, 622, 270);
      ctx.font = '96px "Archivo Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#14171A'; ctx.fillText(text, 320, 152);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.88), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      pl.position.set(0, 4.4, 0.05); g.add(pl);
      const pl2 = pl.clone(); pl2.rotation.y = Math.PI; pl2.position.z = -0.05; g.add(pl2);
      g.position.set(x, y0, z); g.rotation.y = yaw; scene.add(g);
    }
    (function () {
      const spots = [[0.24, 1, 'GO GO GO!', '#FFE08A'], [0.47, -1, '6 × 7 = ?', '#9BD8FF'], [0.72, 1, 'FLASHCARD GP', '#FF9DB8'], [0.9, -1, 'ANSWER FAST!', '#5EE6AC']];
      spots.forEach(sp => {
        const f = frameAt(sp[0]);
        billboard(f.p.x + f.nx * sp[1] * (TRACK_W / 2 + 6), f.p.y, f.p.z + f.nz * sp[1] * (TRACK_W / 2 + 6),
          f.yaw + sp[1] * Math.PI / 2, sp[2], sp[3]);
      });
    })();

    // spectator stand
    (function () {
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
      scene.add(g);
    })();

    // floating balloons
    const balloonCols = [0xFF9DB8, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF8A66, 0xC9B8EF];
    for (let i = 0; i < 12; i++) {
      const t = 0.05 + i * 0.08, p = curve.getPointAt(t % 1), tan = curve.getTangentAt(t % 1);
      const side = i % 2 ? -1 : 1, off = TRACK_W / 2 + 6 + (i % 3) * 4;
      const x = p.x + (-tan.z) * side * off, z = p.z + tan.x * side * off;
      const y = 9 + (i % 4) * 2.5;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.85 + (i % 2) * 0.15, 10, 10),
        new THREE.MeshStandardMaterial({ color: balloonCols[i % 6], flatShading: true }));
      b.position.set(x, y, z); b.scale.y = 1.15; scene.add(b);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 5, 4),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
      str.position.set(x, y - 3, z); scene.add(str);
      const y0 = y, ph = i * 1.3;
      anim.push((dt, tt) => {
        b.position.y = y0 + Math.sin(tt * 0.8 + ph) * 0.6;
        str.position.y = y0 - 3 + Math.sin(tt * 0.8 + ph) * 0.6;
      });
    }

    // bunting across the track past the gantry
    (function () {
      const t = 0.025, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x, hl = TRACK_W / 2 + 1.2;
      const poleM = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true });
      [-hl, hl].forEach(off => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7.4, 6), poleM);
        pole.position.set(p.x + nx * off, p.y + 3.7, p.z + nz * off); scene.add(pole);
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
        f.position.set(x, y, z); f.rotation.y = Math.atan2(nx, nz); scene.add(f);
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
        scene.add(m); pieces.push(m);
      }
      anim.push((dt, t) => {
        pieces.forEach((m, i) => {
          m.rotation.x += dt * (1 + (i % 3)); m.rotation.y += dt * 1.4;
          m.position.y += Math.sin(t * 1.5 + i) * dt * 0.5;
        });
      });
    })();

    // ferris wheel landmark
    (function () {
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
      scene.add(g);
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

    return {
      curve: curve,
      TRACK_W: TRACK_W,
      tracker: tracker,
      tick: function (dt, t) { anim.forEach(f => f(dt, t)); }
    };
  }

  window.FCG_buildWorld = buildWorld;
})();
