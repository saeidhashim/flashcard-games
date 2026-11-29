/* car.js — wedge supercar factory, name tags, tire smoke. */
(function () {
  // cfg: { body, smoke, stripe }
  function makeCar(cfg) {
    const g = new THREE.Group();
    const bm = new THREE.MeshStandardMaterial({ color: cfg.body, flatShading: true, roughness: 0.25, metalness: 0.15 });
    const ink = new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true, roughness: 0.4 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0x151B2A, flatShading: true, roughness: 0.12, metalness: 0.35 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 4.3), bm); body.position.y = 0.55; g.add(body);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 1.5), bm);
    nose.position.set(0, 0.74, 1.9); nose.rotation.x = 0.26; g.add(nose);
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }));
    splitter.position.set(0, 0.34, 2.1); g.add(splitter);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 1.5), glassM);
    canopy.position.set(0, 0.94, -0.2); canopy.rotation.x = -0.12; g.add(canopy);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.09, 0.5), bm); wing.position.set(0, 1.08, -2.0); g.add(wing);
    [-0.75, 0.75].forEach(x => { const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), ink); st.position.set(x, 0.85, -2.0); g.add(st); });
    [-1, 1].forEach(sd => { const sk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 3.7), ink); sk.position.set(sd * 0.98, 0.32, -0.1); g.add(sk); });

    if (cfg.stripe) {
      const stm = new THREE.MeshStandardMaterial({ color: cfg.stripe, flatShading: true, roughness: 0.3 });
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 1.5), stm); s1.position.set(0, 0.87, 1.9); s1.rotation.x = 0.26; g.add(s1);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 1.1), stm); s2.position.set(0, 0.81, -1.5); g.add(s2);
    }

    // wheels: steerGroup (front) > spinGroup > tire + hub
    const wheelG = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12);
    const wm = new THREE.MeshStandardMaterial({ color: 0x1a1d24, flatShading: true, roughness: 0.9 });
    const hubM = new THREE.MeshStandardMaterial({ color: 0xE8E8E8, flatShading: true, roughness: 0.4, metalness: 0.3 });
    const wheels = [], steerWheels = [];
    [[-1.0, 1.35, true], [1.0, 1.35, true], [-1.0, -1.35, false], [1.0, -1.35, false]].forEach(p => {
      const sg = new THREE.Group(); sg.position.set(p[0], 0.5, p[1]);
      const sp = new THREE.Group(); sg.add(sp);
      const w = new THREE.Mesh(wheelG, wm); w.rotation.z = Math.PI / 2; sp.add(w);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.42, 10), hubM);
      h.rotation.z = Math.PI / 2; sp.add(h);
      g.add(sg); wheels.push(sp);
      if (p[2]) steerWheels.push(sg);
    });

    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0xFF3B30 }));
    tl.position.set(0, 0.6, -2.16); g.add(tl);
    [-0.55, 0.55].forEach(x => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.06), new THREE.MeshBasicMaterial({ color: 0xFFF6D8 }));
      h.position.set(x, 0.55, 2.16); g.add(h);
    });

    // soft blob shadow
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.9, 16),
      new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.22 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.045 - 0.5; g.add(sh);
    g.userData.shadow = sh;

    g.userData.wheels = wheels;
    g.userData.steerWheels = steerWheels;
    return g;
  }

  function nameSprite(text, col) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.font = '700 58px "Space Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = Math.min(480, ctx.measureText(text).width + 70);
    const x = 256 - w / 2, r = 40;
    ctx.beginPath();
    ctx.moveTo(x + r, 14); ctx.arcTo(x + w, 14, x + w, 114, r); ctx.arcTo(x + w, 114, x, 114, r);
    ctx.arcTo(x, 114, x, 14, r); ctx.arcTo(x, 14, x + w, 14, r); ctx.closePath();
    ctx.fillStyle = 'rgba(20,18,48,.55)'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(text, 256, 66);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, fog: false }));
    sp.scale.set(3.4, 0.85, 1);
    return sp;
  }

  // puff pool for tire smoke
  class Smoke {
    constructor(scene, max) {
      this.pool = [];
      for (let i = 0; i < (max || 40); i++) {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0),
          new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: 0 }));
        m.visible = false; scene.add(m);
        this.pool.push({ m: m, life: 0, ttl: 1, vx: 0, vy: 0, vz: 0, grow: 1 });
      }
      this.i = 0;
    }
    emit(x, y, z, color, strength, ttl) {
      const p = this.pool[this.i]; this.i = (this.i + 1) % this.pool.length;
      p.m.visible = true;
      p.m.material.color.setHex(color);
      p.m.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
      p.m.scale.setScalar(0.5 + Math.random() * 0.4);
      p.life = 0; p.ttl = ttl || (0.55 + Math.random() * 0.3);
      p.vx = (Math.random() - 0.5) * 1.2; p.vy = 1.6 + Math.random(); p.vz = (Math.random() - 0.5) * 1.2;
      p.grow = 1.8 + (strength || 1);
    }
    update(dt) {
      this.pool.forEach(p => {
        if (!p.m.visible) return;
        p.life += dt;
        if (p.life >= p.ttl) { p.m.visible = false; p.m.material.opacity = 0; return; }
        const k = p.life / p.ttl;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        p.m.scale.multiplyScalar(1 + p.grow * dt);
        p.m.material.opacity = 0.75 * (1 - k);
      });
    }
  }

  // ---------- procedural low-poly motorbike (built from primitives, no external asset) ----------
  function makeBike(cfg) {
    const g = new THREE.Group();
    const bm = new THREE.MeshStandardMaterial({ color: cfg.body, flatShading: true, roughness: 0.25, metalness: 0.15 });
    const ink = new THREE.MeshStandardMaterial({ color: 0x1a1d24, flatShading: true, roughness: 0.85 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xD9DDE2, flatShading: true, roughness: 0.3, metalness: 0.5 });

    const wheels = [], steerWheels = [];
    function wheel(z, steer) {
      const sg = new THREE.Group(); sg.position.set(0, 0.62, z);
      const sp = new THREE.Group(); sg.add(sp);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.34, 14), ink);
      tire.rotation.z = Math.PI / 2; sp.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.36, 10), chrome);
      hub.rotation.z = Math.PI / 2; sp.add(hub);
      g.add(sg); wheels.push(sp);
      if (steer) steerWheels.push(sg);
      return sg;
    }
    const fw = wheel(1.4, true), bw = wheel(-1.3, false);

    // frame spine + engine
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 2.0), ink);
    frame.position.set(0, 0.78, 0.05); frame.rotation.x = 0.1; g.add(frame);
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.9), ink);
    engine.position.set(0, 0.55, -0.15); g.add(engine);

    // tank + seat + tail (body color)
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.8), bm);
    tank.position.set(0, 0.98, 0.35); tank.rotation.x = 0.12; g.add(tank);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 1.0), ink);
    seat.position.set(0, 0.95, -0.55); g.add(seat);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.6), bm);
    tail.position.set(0, 1.0, -1.2); tail.rotation.x = -0.22; g.add(tail);

    // front fork (angled, dark) + fender (body color)
    [-0.16, 0.16].forEach(x => {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 8), chrome);
      fork.position.set(x, 1.0, 1.32); fork.rotation.x = 0.42; g.add(fork);
    });
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.8), bm);
    fender.position.set(0, 1.32, 1.5); fender.rotation.x = 0.25; g.add(fender);

    // handlebar + headlight + exhaust + rear mudguard
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), ink);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.5, 1.12); g.add(bar);
    [-0.52, 0.52].forEach(x => {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 8), ink);
      grip.rotation.z = Math.PI / 2; grip.position.set(x, 1.5, 1.12); g.add(grip);
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.14), new THREE.MeshBasicMaterial({ color: 0xFFF6D8 }));
    head.position.set(0, 1.32, 1.38); head.rotation.x = 0.42; g.add(head);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.2, 8), chrome);
    exhaust.rotation.x = Math.PI / 2 - 0.08; exhaust.position.set(0.34, 0.42, -0.85); g.add(exhaust);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.06), new THREE.MeshBasicMaterial({ color: 0xFF3B30 }));
    tailLight.position.set(0, 1.06, -1.52); g.add(tailLight);

    // soft blob shadow
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.9, 16),
      new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.22 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.045 - 0.5; g.add(sh);
    g.userData.shadow = sh;
    g.userData.wheels = wheels;
    g.userData.steerWheels = steerWheels;
    return g;
  }


  // ---------- VANTA GT: in-house neon hypercar (3-win unlock, no external asset) ----------
  function makeHyper(cfg) {
    const NEON = 0x4DF3FF;
    const g = new THREE.Group();
    const bm = new THREE.MeshStandardMaterial({ color: cfg.body, flatShading: true, roughness: 0.18, metalness: 0.3 });
    const ink = new THREE.MeshStandardMaterial({ color: 0x101218, flatShading: true, roughness: 0.5 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0x1B2740, flatShading: true, roughness: 0.1, metalness: 0.4 });
    const neon = new THREE.MeshBasicMaterial({ color: NEON });

    // low, wide, long hull
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.42, 4.6), bm); body.position.y = 0.5; g.add(body);
    // sharp dropping nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 1.5), bm);
    nose.position.set(0, 0.6, 2.35); nose.rotation.x = 0.24; g.add(nose);
    // front splitter + canards (dark)
    const spl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.55), ink); spl.position.set(0, 0.3, 2.6); g.add(spl);
    [-1, 1].forEach(sd => {
      const can2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.3), ink);
      can2.position.set(sd * 1.05, 0.44, 2.35); can2.rotation.z = sd * -0.2; g.add(can2);
    });
    // cab-forward teardrop canopy
    const can = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 1.8), glassM);
    can.position.set(0, 0.86, 0.2); can.rotation.x = -0.07; g.add(can);
    // side intake blades + neon edge line
    [-1, 1].forEach(sd => {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 1.7), ink);
      bl.position.set(sd * 1.03, 0.58, -0.35); g.add(bl);
      const ne = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.7), neon);
      ne.position.set(sd * 1.09, 0.78, -0.35); g.add(ne);
      // neon skirt line along the whole lower edge
      const sk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 4.0), neon);
      sk.position.set(sd * 1.04, 0.33, 0.1); g.add(sk);
    });
    // neon hood spine + full-width front light bar
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 1.5), neon);
    spine.position.set(0, 0.72, 2.15); spine.rotation.x = 0.24; g.add(spine);
    const lbar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.07, 0.06), neon);
    lbar.position.set(0, 0.52, 2.98); g.add(lbar);
    // rear deck + big GT wing with neon underside
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.9), bm); deck.position.set(0, 0.74, -1.9); g.add(deck);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.07, 0.55), bm); wing.position.set(0, 1.18, -2.3); g.add(wing);
    const wne = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.035, 0.06), neon); wne.position.set(0, 1.13, -2.06); g.add(wne);
    [-0.8, 0.8].forEach(x => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.09), ink); st.position.set(x, 0.95, -2.3); g.add(st);
    });
    [-1.06, 1.06].forEach(x => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.55), ink); ep.position.set(x, 1.18, -2.3); g.add(ep);
    });
    // diffuser + quad exhausts + rear neon light bar
    const dif = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.3), ink); dif.position.set(0, 0.32, -2.32); g.add(dif);
    [-0.6, -0.3, 0.3, 0.6].forEach(x => {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 8), ink);
      ex.rotation.x = Math.PI / 2; ex.position.set(x, 0.42, -2.38); g.add(ex);
    });
    const rbar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.06), new THREE.MeshBasicMaterial({ color: 0xFF2D55 }));
    rbar.position.set(0, 0.62, -2.32); g.add(rbar);

    // wheels: dark + neon rim ring
    const wheelG = new THREE.CylinderGeometry(0.52, 0.52, 0.42, 14);
    const wm = new THREE.MeshStandardMaterial({ color: 0x14171F, flatShading: true, roughness: 0.85 });
    const wheels = [], steerWheels = [];
    [[-1.02, 1.5, true], [1.02, 1.5, true], [-1.02, -1.5, false], [1.02, -1.5, false]].forEach(p => {
      const sg = new THREE.Group(); sg.position.set(p[0], 0.52, p[1]);
      const sp = new THREE.Group(); sg.add(sp);
      const w = new THREE.Mesh(wheelG, wm); w.rotation.z = Math.PI / 2; sp.add(w);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 6, 18), neon);
      ring.rotation.y = Math.PI / 2; sp.add(ring);
      g.add(sg); wheels.push(sp);
      if (p[2]) steerWheels.push(sg);
    });

    // cyan underglow + soft blob shadow
    const ug = new THREE.Mesh(new THREE.CircleGeometry(2.5, 20),
      new THREE.MeshBasicMaterial({ color: NEON, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    ug.rotation.x = -Math.PI / 2; ug.scale.set(1, 1.35, 1); ug.position.y = 0.05; g.add(ug);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.9, 16),
      new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.22 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.045 - 0.5; g.add(sh);
    g.userData.shadow = sh;
    g.userData.wheels = wheels;
    g.userData.steerWheels = steerWheels;
    return g;
  }


  // ---------- SOLARIS GT: in-house golden champion hypercar (5-win unlock, no external asset) ----------
  function makeChampion(cfg) {
    const AMBER = 0xFFB300;
    const g = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: 0xE2A20E, flatShading: true, roughness: 0.3, metalness: 0.2, emissive: 0x4A3405 });
    const ink = new THREE.MeshStandardMaterial({ color: 0x0E1013, flatShading: true, roughness: 0.5 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0x1B2740, flatShading: true, roughness: 0.1, metalness: 0.4 });
    const amber = new THREE.MeshBasicMaterial({ color: AMBER });

    // low, wide, long hull
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 4.8), gold); body.position.y = 0.48; g.add(body);
    // sharp dropping nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 1.45), gold);
    nose.position.set(0, 0.55, 2.45); nose.rotation.x = 0.27; g.add(nose);
    // front splitter + canards
    const spl = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.07, 0.6), ink); spl.position.set(0, 0.28, 2.75); g.add(spl);
    [-1, 1].forEach(sd => {
      const can2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.32), ink);
      can2.position.set(sd * 1.1, 0.42, 2.5); can2.rotation.z = sd * -0.2; g.add(can2);
    });
    // full-width warm front light bar
    const lbar = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xFFF3D0 }));
    lbar.position.set(0, 0.46, 3.22); g.add(lbar);
    // champion #1 roundel on the nose
    const rcv = document.createElement('canvas'); rcv.width = 256; rcv.height = 256;
    const rctx = rcv.getContext('2d');
    rctx.beginPath(); rctx.arc(128, 128, 120, 0, Math.PI * 2);
    rctx.fillStyle = '#0E1013'; rctx.fill();
    rctx.lineWidth = 10; rctx.strokeStyle = '#F5B301'; rctx.stroke();
    rctx.fillStyle = '#F5B301'; rctx.font = '900 150px "Archivo Black", "Arial Black", sans-serif';
    rctx.textAlign = 'center'; rctx.textBaseline = 'middle'; rctx.fillText('1', 128, 138);
    const rtex = new THREE.CanvasTexture(rcv); rtex.encoding = THREE.sRGBEncoding;
    const roundel = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24),
      new THREE.MeshStandardMaterial({ map: rtex, transparent: true, roughness: 0.35, metalness: 0.2 }));
    roundel.position.set(0, 0.695, 2.45); roundel.rotation.x = -Math.PI / 2 + 0.22; g.add(roundel);
    // cab-forward teardrop canopy
    const can = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.34, 1.7), glassM);
    can.position.set(0, 0.82, 0.15); can.rotation.x = -0.06; g.add(can);
    // shark fin with glowing amber spine (signature silhouette)
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.1), ink); fin.position.set(0, 1.0, -1.0); g.add(fin);
    const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 1.1), amber); finGlow.position.set(0, 1.22, -1.0); g.add(finGlow);
    // side intake blades + amber edge line + skirt glow
    [-1, 1].forEach(sd => {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 1.2), ink);
      bl.position.set(sd * 1.06, 0.55, -0.5); g.add(bl);
      const ne = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.2), amber);
      ne.position.set(sd * 1.13, 0.72, -0.5); g.add(ne);
      const sk = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 4.4), amber);
      sk.position.set(sd * 1.09, 0.28, 0.1); g.add(sk);
    });
    // rear deck + tall GT wing, black with gold endplates + amber underside
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 0.9), gold); deck.position.set(0, 0.7, -2.0); g.add(deck);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.07, 0.6), ink); wing.position.set(0, 1.25, -2.45); g.add(wing);
    [-1.16, 1.16].forEach(x => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.6), gold); ep.position.set(x, 1.25, -2.45); g.add(ep);
    });
    const wne = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.035, 0.06), amber); wne.position.set(0, 1.2, -2.18); g.add(wne);
    [-0.85, 0.85].forEach(x => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.09), ink); st.position.set(x, 0.98, -2.45); g.add(st);
    });
    // diffuser + quad exhausts + amber rear light bar
    const dif = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 0.32), ink); dif.position.set(0, 0.3, -2.5); g.add(dif);
    [-0.6, -0.3, 0.3, 0.6].forEach(x => {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 8), ink);
      ex.rotation.x = Math.PI / 2; ex.position.set(x, 0.42, -2.56); g.add(ex);
    });
    const rbar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 0.06), new THREE.MeshBasicMaterial({ color: 0xFF9500 }));
    rbar.position.set(0, 0.6, -2.52); g.add(rbar);

    // wheels: dark tire + metallic gold rim ring
    const wheelG = new THREE.CylinderGeometry(0.52, 0.52, 0.42, 14);
    const wm = new THREE.MeshStandardMaterial({ color: 0x14171F, flatShading: true, roughness: 0.85 });
    const wheels = [], steerWheels = [];
    [[-1.08, 1.55, true], [1.08, 1.55, true], [-1.08, -1.55, false], [1.08, -1.55, false]].forEach(p => {
      const sg = new THREE.Group(); sg.position.set(p[0], 0.52, p[1]);
      const sp = new THREE.Group(); sg.add(sp);
      const w = new THREE.Mesh(wheelG, wm); w.rotation.z = Math.PI / 2; sp.add(w);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 6, 18), amber);
      ring.rotation.y = Math.PI / 2; ring.position.x = Math.sign(p[0]) * 0.22; sp.add(ring);
      g.add(sg); wheels.push(sp);
      if (p[2]) steerWheels.push(sg);
    });

    // warm amber underglow + soft blob shadow
    const ug = new THREE.Mesh(new THREE.CircleGeometry(2.5, 20),
      new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    ug.rotation.x = -Math.PI / 2; ug.scale.set(1, 1.35, 1); ug.position.y = 0.05; g.add(ug);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.9, 16),
      new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.22 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.045 - 0.5; g.add(sh);
    g.userData.shadow = sh;
    g.userData.wheels = wheels;
    g.userData.steerWheels = steerWheels;
    return g;
  }

  // ---------- Kerala-style number plate (white plate, black bold text) ----------
  function plateMesh(text, wide) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
    const ctx = cv.getContext('2d');
    const r = 28;
    ctx.beginPath();
    ctx.moveTo(r, 4); ctx.arcTo(508, 4, 508, 156, r); ctx.arcTo(508, 156, 4, 156, r);
    ctx.arcTo(4, 156, 4, 4, r); ctx.arcTo(4, 4, 508, 4, r); ctx.closePath();
    ctx.fillStyle = '#F5F5F0'; ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#14171A'; ctx.stroke();
    ctx.fillStyle = '#14171A';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let size = 92;
    ctx.font = '700 ' + size + 'px "Space Mono", monospace';
    while (ctx.measureText(text).width > 440 && size > 30) { size -= 6; ctx.font = '700 ' + size + 'px "Space Mono", monospace'; }
    ctx.fillText(text, 256, 84);
    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(new THREE.BoxGeometry(wide || 1.15, 0.36, 0.05),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.05 }));
    return m;
  }
  function attachPlates(g, text, front) {
    if (!text) return;
    const box = new THREE.Box3().setFromObject(g);
    const plate = plateMesh(text, Math.min(1.15, (box.max.x - box.min.x) * 0.55));
    const y = Math.max(0.45, box.min.y + 0.55);
    const rear = plate; rear.position.set((box.min.x + box.max.x) / 2, y, box.min.z - 0.03);
    g.add(rear);
    g.userData.plates = [rear];
    if (front !== false) {
      const fp = plate.clone(); fp.position.z = box.max.z + 0.03; g.add(fp);
      g.userData.plates.push(fp);
    }
  }

  // ---------- open-source model cars (Kenney Car Kit, CC0) ----------
  const CDN = 'https://cdn.jsdelivr.net/gh/gchahal1982/aura3d-cc0-assets@main/kenney/';
  // bodyNames: meshes the body color applies to. size: footprint target in world units.
  const MODELS = {
    apex:       { file: CDN + 'car-kit/sedan-sports.glb',    label: 'APEX GT' },
    comet:      { file: CDN + 'car-kit/hatchback-sports.glb', label: 'COMET R' },
    gp:         { file: CDN + 'car-kit/race.glb',            label: 'GP RACER' },
    ion:        { file: CDN + 'car-kit/race-future.glb',     label: 'ION-X' },
    kart:       { file: CDN + 'car-kit/kart-oobi.glb',       label: 'GO KART', bodyNames: ['kart-oobi'], strip: ['character'] },
    firetruck:  { file: CDN + 'car-kit/firetruck.glb',       label: 'FIRE TRUCK', size: 4.9 },
    police:     { file: CDN + 'car-kit/police.glb',          label: 'POLICE' },
    tractor:    { file: CDN + 'car-kit/tractor.glb',         label: 'TRACTOR' },
    scooter:    { file: CDN + 'mini-skate/scooter.glb',      label: 'SCOOTER', bodyNames: ['scooter'], size: 3.6 },
    skateboard: { file: CDN + 'mini-skate/skateboard.glb',   label: 'SKATEBOARD', bodyNames: ['skateboard'], size: 3.4 },
    f1pro:      { b64: true,                                   label: 'F1 PRO',   size: 4.6 },
    bike:       { procedural: true,                            label: 'MOTORBIKE' },
    vanta:      { procedural: true, hyper: true,               label: 'VANTA GT' },
    solaris:    { procedural: true, champion: true,            label: 'SOLARIS GT' },
    cup:        { procedural: true, cupcar: true,              label: 'WORLD CUP' },
    jet:        { b64: ['car4.json', 'car5.json', 'car6.json', 'car7.json', 'car8.json', 'car9.json'], label: 'FIGHTER JET', bodyNames: ['zzz_none'], size: 4.8 }
  };
  const _templates = {};
  let _loaded = false;
  function loadModels(done) {
    if (_loaded) { done && done(); return; }
    if (typeof THREE.GLTFLoader !== 'function') { _loaded = true; done && done(); return; } // loader script missing: wedge fallback
    const keys = Object.keys(MODELS).filter(k => !MODELS[k].procedural);
    let left = keys.length;
    const fin = () => { if (--left === 0) { _loaded = true; done && done(); } };
    const loader = new THREE.GLTFLoader();
    keys.forEach(k => {
      const onload = gltf => { try { normalizeModel._size = MODELS[k].size; _templates[k] = normalizeModel(gltf.scene); normalizeModel._size = null; } catch (e) { console.log('CARDBG normalize fail', k, String(e)); } fin(); };
      const onerr = err => { console.log('CARDBG load fail', k, String(err && err.message || err)); fin(); };
      if (MODELS[k].b64) {
        // GLB packed as base64 across car1..3.json (GitHub upload endpoint rejects binaries)
        const files = MODELS[k].b64 === true ? ['car1.json', 'car2.json', 'car3.json'] : MODELS[k].b64;
        Promise.all(files.map(u => fetch(u).then(r => r.json())))
          .then(parts => {
            const b64 = parts.map(p => p.data).join('');
            const bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
            for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
            loader.parse(u8.buffer, '', onload, onerr);
          }).catch(onerr);
      } else {
        loader.load(MODELS[k].file, onload, undefined, onerr);
      }
    });
  }
  function normalizeModel(root) {
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const target = (normalizeModel._size || 4.3);
    const s = target / Math.max(size.x, size.z);
    root.scale.setScalar(s);
    box.setFromObject(root);
    const c = box.getCenter(new THREE.Vector3());
    root.position.set(-c.x, -box.min.y, -c.z);
    const wrap = new THREE.Group();
    wrap.add(root);
    return wrap;
  }

  // hue-shift a colormap texture toward the player's color (saturated pixels
  // take the player's hue; grays, whites, blacks and shading are preserved)
  const _texCache = {};
  function hueShiftedTexture(srcTex, hex) {
    const key = srcTex.uuid + '|' + hex;
    if (_texCache[key]) return _texCache[key];
    const img = srcTex.image;
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, cv.width, cv.height);
    const px = d.data;
    const tc = new THREE.Color(hex);
    const thsl = {}; tc.getHSL(thsl);
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const l = (mx + mn) / 2, sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
      if (sat < 0.22) continue; // leave grayscale detail alone
      const c = new THREE.Color().setHSL(thsl.h, Math.min(0.85, thsl.s * 0.75 + sat * 0.25), l);
      px[i] = c.r * 255; px[i + 1] = c.g * 255; px[i + 2] = c.b * 255;
    }
    ctx.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.flipY = false; t.encoding = srcTex.encoding;
    _texCache[key] = t;
    return t;
  }

  // cfg: { model, body, smoke }
  // ---------- WORLD CUP: golden champion car with the trophy mounted on top (win on WORLD CUP to unlock) ----------
  let _trophyTpl = null;
  if (typeof THREE.GLTFLoader === 'function') {
    // FIFA World Cup trophy (CC0) packed as base64 across trophy1..6.json (GitHub upload endpoint rejects binaries)
    Promise.all(['trophy1.json', 'trophy2.json', 'trophy3.json', 'trophy4.json', 'trophy5.json', 'trophy6.json'].map(u => fetch(u).then(r => r.json())))
      .then(parts => {
        const b64 = parts.map(p => p.data).join('');
        const bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
        for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
        new THREE.GLTFLoader().parse(u8.buffer, '', g => {
          const gold = new THREE.MeshStandardMaterial({ color: 0xFFD23F, flatShading: true, roughness: 0.25, metalness: 0.55, emissive: 0x4A3405, emissiveIntensity: 0.6 });
          g.scene.traverse(o => { if (o.isMesh) o.material = gold; });
          _trophyTpl = g.scene;
        });
      }).catch(() => {});
  }
  function makeCup(cfg) {
    const g = makeChampion(cfg);
    const gold = new THREE.MeshStandardMaterial({ color: 0xFFD23F, flatShading: true, roughness: 0.25, metalness: 0.55, emissive: 0x4A3405, emissiveIntensity: 0.6 });
    const tr = new THREE.Group();
    if (_trophyTpl) {
      const t = _trophyTpl.clone();
      t.scale.setScalar(1.5 / 368); // real FIFA trophy model (CC0), roof-sized
      tr.add(t);
    } else {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 10),
        new THREE.MeshStandardMaterial({ color: 0x1E6A3C, flatShading: true, roughness: 0.6 }));
      base.position.y = 0.11; tr.add(base);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 0.5, 8), gold);
      stem.position.y = 0.47; tr.add(stem);
      const cupB = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), gold);
      cupB.position.y = 0.95; cupB.scale.set(0.75, 1.1, 0.75); tr.add(cupB);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), gold);
      globe.position.y = 1.42; tr.add(globe);
    }
    tr.position.set(0, 1.02, -0.4); // mounted proud on the roof deck
    g.add(tr);
    return g;
  }

  function makeModelCar(cfg) {
    if (MODELS[cfg.model] && MODELS[cfg.model].cupcar) {
      const cg = makeCup(cfg);
      attachPlates(cg, (cfg.plate || '').trim().toUpperCase());
      return cg;
    }
    if (MODELS[cfg.model] && MODELS[cfg.model].champion) {
      const cg = makeChampion(cfg);
      attachPlates(cg, (cfg.plate || '').trim().toUpperCase());
      return cg;
    }
    if (MODELS[cfg.model] && MODELS[cfg.model].hyper) {
      const hg = makeHyper(cfg);
      attachPlates(hg, (cfg.plate || '').trim().toUpperCase());
      return hg;
    }
    if (MODELS[cfg.model] && MODELS[cfg.model].procedural) {
      const bg = makeBike(cfg);
      attachPlates(bg, (cfg.plate || '').trim().toUpperCase(), false);
      return bg;
    }
    const tpl = _templates[cfg.model] || _templates.apex;
    if (!tpl) { const wg = makeCar(cfg); attachPlates(wg, (cfg.plate || '').trim().toUpperCase()); return wg; } // fallback to the built wedge until models load
    const g = tpl.clone(true);
    const stripNames = (MODELS[cfg.model] && MODELS[cfg.model].strip) || [];
    if (stripNames.length) {
      const doomed = [];
      g.traverse(o => {
        const nm = (o.name || '').toLowerCase();
        if (stripNames.some(s => nm === s || nm.indexOf(s + '_') === 0)) doomed.push(o);
      });
      for (const d of doomed) { if (d.parent) d.parent.remove(d); }
    }
    const wheels = [], steerWheels = [];
    g.traverse(o => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      const n = (o.name || '').toLowerCase();
      const bodyNames = (MODELS[cfg.model] && MODELS[cfg.model].bodyNames) || ['body', 'spoiler'];
      const isBody = bodyNames.some(b => n === b || n.indexOf(b + '_') === 0);
      if (isBody) {
        if (o.material.map && o.material.map.image) {
          o.material.map = hueShiftedTexture(o.material.map, cfg.body);
        } else {
          o.material.color.set(cfg.body);
        }
      } else if (n.indexOf('wheel') === 0 || (n.indexOf('_wheel_') >= 0 && n.indexOf('steering') < 0)) {
        // the GLB wheels are a single textured mesh; recolor solid dark
        o.material.map = null;
        o.material.color.set(0x2A2D34);
        o.material.needsUpdate = true;
        o.rotation.order = 'YXZ';
        wheels.push(o);
        if (n.indexOf('front') >= 0 || n.indexOf('_fl') >= 0 || n.indexOf('_fr') >= 0) steerWheels.push(o);
      }
    });
    // soft blob shadow
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.9, 16),
      new THREE.MeshBasicMaterial({ color: 0x14171A, transparent: true, opacity: 0.22 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.045 - 0.5; g.add(sh);
    g.userData.shadow = sh;
    g.userData.wheels = wheels;
    g.userData.steerWheels = steerWheels;
    attachPlates(g, (cfg.plate || '').trim().toUpperCase());
    return g;
  }

  window.FCG_car = { makeCar: makeModelCar, makeWedgeCar: makeCar, nameSprite: nameSprite, Smoke: Smoke,
                     MODELS: MODELS, loadModels: loadModels, modelsReady: function () { return _loaded; } };
})();
