/* car.js — wedge supercar factory, name tags, tire smoke. */
(function () {
  function numTexture(n) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.beginPath(); ctx.arc(64, 64, 58, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#14171A'; ctx.stroke();
    ctx.font = '64px "Archivo Black", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#14171A';
    ctx.fillText(String(n), 64, 70);
    const t = new THREE.CanvasTexture(cv); return t;
  }

  // cfg: { body, tire, smoke, number, stripe, draw (canvas|null) }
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
    const hubM = new THREE.MeshStandardMaterial({ color: cfg.tire, flatShading: true, roughness: 0.4, metalness: 0.3 });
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

    // number discs
    const nt = numTexture(cfg.number == null ? '07' : cfg.number);
    [-1, 1].forEach(side => {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: nt, transparent: true }));
      pl.position.set(side * 0.97, 0.55, 0.6); pl.rotation.y = side * Math.PI / 2; g.add(pl);
    });

    // player drawing as side decals
    if (cfg.draw) {
      const dt = new THREE.CanvasTexture(cfg.draw);
      [-1, 1].forEach(side => {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.55),
          new THREE.MeshBasicMaterial({ map: dt, transparent: true }));
        pl.position.set(side * 0.97, 0.56, -0.6); pl.rotation.y = side * Math.PI / 2;
        if (side < 0) pl.rotation.y += Math.PI; // mirror so it reads correctly on the far side
        g.add(pl);
      });
    }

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
    emit(x, y, z, color, strength) {
      const p = this.pool[this.i]; this.i = (this.i + 1) % this.pool.length;
      p.m.visible = true;
      p.m.material.color.setHex(color);
      p.m.position.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
      p.m.scale.setScalar(0.5 + Math.random() * 0.4);
      p.life = 0; p.ttl = 0.55 + Math.random() * 0.3;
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

  window.FCG_car = { makeCar: makeCar, nameSprite: nameSprite, Smoke: Smoke };
})();
