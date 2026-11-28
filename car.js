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
    skateboard: { file: CDN + 'mini-skate/skateboard.glb',   label: 'SKATEBOARD', bodyNames: ['skateboard'], size: 3.4 }
  };
  const _templates = {};
  let _loaded = false;
  function loadModels(done) {
    if (_loaded) { done && done(); return; }
    if (typeof THREE.GLTFLoader !== 'function') { _loaded = true; done && done(); return; } // loader script missing: wedge fallback
    const keys = Object.keys(MODELS);
    let left = keys.length;
    const fin = () => { if (--left === 0) { _loaded = true; done && done(); } };
    const loader = new THREE.GLTFLoader();
    keys.forEach(k => {
      loader.load(MODELS[k].file,
        gltf => { try { normalizeModel._size = MODELS[k].size; _templates[k] = normalizeModel(gltf.scene); normalizeModel._size = null; } catch (e) { console.log('CARDBG normalize fail', k, String(e)); } fin(); },
        undefined,
        err => { console.log('CARDBG load fail', k, String(err && err.message || err)); fin(); });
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
  function makeModelCar(cfg) {
    const tpl = _templates[cfg.model] || _templates.apex;
    if (!tpl) return makeCar(cfg); // fallback to the built wedge until models load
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
      } else if (n.indexOf('wheel') === 0) {
        // the GLB wheels are a single textured mesh; recolor solid dark
        o.material.map = null;
        o.material.color.set(0x2A2D34);
        o.material.needsUpdate = true;
        o.rotation.order = 'YXZ';
        wheels.push(o);
        if (n.indexOf('front') >= 0) steerWheels.push(o);
      }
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

  window.FCG_car = { makeCar: makeModelCar, makeWedgeCar: makeCar, nameSprite: nameSprite, Smoke: Smoke,
                     MODELS: MODELS, loadModels: loadModels, modelsReady: function () { return _loaded; } };
})();
