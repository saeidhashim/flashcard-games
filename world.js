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

    // ---------- track spline ----------
    const ctrl = [[0, -1.25], [1.25, -1.05], [1.55, -0.1], [1.05, 0.75], [0.25, 1.2], [-0.85, 1.05], [-1.5, 0.25], [-1.05, -0.75]]
      .map(p => new THREE.Vector3(p[0] * R, 0, p[1] * R));
    const curve = new THREE.CatmullRomCurve3(ctrl, true, 'catmullrom', 0.6);

    // road ribbon
    (function buildRoad() {
      const N = 340, pos = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
        const nx = -tan.z, nz = tan.x, hl = TRACK_W / 2;
        pos.push(p.x + nx * hl, 0.02, p.z + nz * hl, p.x - nx * hl, 0.02, p.z - nz * hl);
        if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3E4257, flatShading: true, roughness: 1, side: THREE.DoubleSide })));
    })();

    // kerbs
    const kerbG = new THREE.BoxGeometry(1.0, 0.18, 1.6);
    const kerbR = new THREE.MeshStandardMaterial({ color: 0xff5a6e, flatShading: true, roughness: 1 });
    const kerbW = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 });
    const KN = 150;
    for (let i = 0; i < KN; i++) {
      const t = i / KN, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const yaw = Math.atan2(tan.x, tan.z);
      const nx = -tan.z, nz = tan.x;
      [-1, 1].forEach(side => {
        const k = new THREE.Mesh(kerbG, (i % 2 === 0) ? kerbR : kerbW);
        k.position.set(p.x + nx * side * (TRACK_W / 2 + 0.5), 0.09, p.z + nz * side * (TRACK_W / 2 + 0.5));
        k.rotation.y = yaw; scene.add(k);
      });
    }

    // white edge lines
    (function () {
      const N = 340, pos = [], idx = [];
      [-1, 1].forEach(side => {
        const base = pos.length / 3;
        for (let i = 0; i <= N; i++) {
          const t = i / N, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
          const nx = -tan.z, nz = tan.x;
          const o1 = side * (TRACK_W / 2 - 0.55), o2 = side * (TRACK_W / 2 - 0.15);
          pos.push(p.x + nx * o1, 0.03, p.z + nz * o1, p.x + nx * o2, 0.03, p.z + nz * o2);
          if (i < N) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })));
    })();

    // center dashes
    const dashG = new THREE.PlaneGeometry(0.35, 2.4);
    const dashM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 85; i++) {
      const t = i / 85, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const d = new THREE.Mesh(dashG, dashM);
      d.rotation.x = -Math.PI / 2; d.rotation.z = -Math.atan2(tan.x, tan.z);
      d.position.set(p.x, 0.035, p.z); scene.add(d);
    }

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
    startLine.position.set(startP.x, 0.04, startP.z); scene.add(startLine);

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
      g.position.set(startP.x, 0, startP.z); g.rotation.y = yaw; scene.add(g);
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
      const n = Math.max(2, Math.round((t1 - t0) * 260));
      for (let i = 0; i <= n; i++) {
        const t = t0 + (t1 - t0) * i / n, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
        const off = (TRACK_W / 2 + 2.2) * side;
        posts.push(new THREE.Vector3(p.x + (-tan.z) * off, 0, p.z + tan.x * off));
      }
      const postM = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
      for (let i = 0; i < posts.length; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), postM);
        post.position.set(posts[i].x, 0.5, posts[i].z); scene.add(post);
        if (i > 0) {
          const a = posts[i - 1], b = posts[i];
          const len = a.distanceTo(b);
          const mid = a.clone().add(b).multiplyScalar(0.5);
          const yaw = Math.atan2(b.x - a.x, b.z - a.z);
          [0.42, 0.74].forEach(h => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, len), postM);
            rail.position.set(mid.x, h, mid.z); rail.rotation.y = yaw; scene.add(rail);
          });
        }
      }
    }
    fenceRun(0.08, 0.24, 1); fenceRun(0.30, 0.44, -1); fenceRun(0.52, 0.66, 1); fenceRun(0.7, 0.86, -1);

    // skid marks
    function skid(x, z, yaw, len, w) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 0.34, len),
        new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.3 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = yaw; m.position.set(x, 0.028, z); scene.add(m);
    }
    [0.3, 0.62, 0.85].forEach(t => {
      const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      const yaw = Math.atan2(tan.x, tan.z);
      skid(p.x - (-tan.z) * 1.4, p.z - tan.x * 1.4, -yaw + 0.3, 9);
      skid(p.x + (-tan.z) * 0.2, p.z + tan.x * 0.2, -yaw + 0.5, 7);
      skid(p.x - (-tan.z) * 2.6, p.z - tan.x * 2.6, -yaw + 0.25, 8);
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
    function tireStack(x, z) {
      const cols = [0xFF5A6E, 0xffffff, 0x9BD8FF];
      for (let i = 0; i < 3; i++) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.5, 10),
          new THREE.MeshStandardMaterial({ color: cols[i], flatShading: true }));
        t.position.set(x, 0.25 + i * 0.5, z); scene.add(t);
      }
    }
    [0.16, 0.38, 0.6, 0.83].forEach(t => {
      const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      tireStack(p.x + (-tan.z) * (TRACK_W / 2 + 3), p.z + tan.x * (TRACK_W / 2 + 3));
      tireStack(p.x - (-tan.z) * (TRACK_W / 2 + 3), p.z - tan.x * (TRACK_W / 2 + 3));
    });
    // flag poles
    function flagPole(x, z, col) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.5, 6),
        new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true }));
      pole.position.y = 3.25; g.add(pole);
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
      const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
      flagPole(p.x + (-tan.z) * (TRACK_W / 2 + 2.2), p.z + tan.x * (TRACK_W / 2 + 2.2), flagCols[i % 4]);
      flagPole(p.x - (-tan.z) * (TRACK_W / 2 + 2.2), p.z - tan.x * (TRACK_W / 2 + 2.2), flagCols[(i + 2) % 4]);
    });

    // billboards
    function billboard(x, z, yaw, text, bg) {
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
      g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
    }
    (function () {
      const t1 = 0.30, p1 = curve.getPointAt(t1), ta1 = curve.getTangentAt(t1);
      billboard(p1.x + (-ta1.z) * (TRACK_W / 2 + 6), p1.z + ta1.x * (TRACK_W / 2 + 6), Math.atan2(ta1.x, ta1.z) + Math.PI / 2, 'GO GO GO!', '#FFE08A');
      const t2 = 0.66, p2 = curve.getPointAt(t2), ta2 = curve.getTangentAt(t2);
      billboard(p2.x - (-ta2.z) * (TRACK_W / 2 + 6), p2.z - ta2.x * (TRACK_W / 2 + 6), Math.atan2(ta2.x, ta2.z) - Math.PI / 2, '6 × 7 = ?', '#9BD8FF');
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
        pole.position.set(p.x + nx * off, 3.7, p.z + nz * off); scene.add(pole);
      });
      const cols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF9DB8];
      for (let i = 0; i < 11; i++) {
        const u = i / 10;
        const x = p.x + nx * (-hl + 2 * hl * u);
        const z = p.z + nz * (-hl + 2 * hl * u);
        const y = 7.2 - Math.sin(u * Math.PI) * 1.1;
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
          const px = p.x + ex * u, pz = p.z + ez * u;
          const d = Math.hypot(pos.x - px, pos.z - pz);
          return { d: d, u: u * w, px: px, pz: pz };
        }
        const s1 = proj(a, b, 1), s2 = proj(b, c, 1);
        let frac, lat, px, pz;
        if (s1.d < s2.d) { frac = (best - 1 + s1.u + n) % n; lat = s1.d; px = s1.px; pz = s1.pz; }
        else { frac = (best + s2.u) % n; lat = s2.d; px = s2.px; pz = s2.pz; }
        // signed lateral (which side of the tangent)
        const tan = curve.getTangentAt(frac / n);
        const sx = pos.x - px, sz = pos.z - pz;
        const sign = (sx * (-tan.z) + sz * tan.x) >= 0 ? 1 : -1;
        return { t: frac / n, lateral: lat * sign, x: px, z: pz };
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
