/* main.js — screen flow: home → garage → lobby → race → results. */
(function () {
  const Q = new URLSearchParams(location.search);
  const SOLO = Q.get('solo') === '1';
  const TEST = { auto: Q.get('auto') === '1', wrong: Q.get('wrong') === '1', shot: Q.get('shot') || null, minevid: Q.get('minevid') === '1' };
  const $ = id => document.getElementById(id);

  const BODY_COLS = [0x5EE6AC, 0xFF9DB8, 0xFFE08A, 0x9BD8FF, 0xC9B8EF, 0xFF8A66];
  const SMOKE_COLS = [0xFF9DB8, 0xFFFFFF, 0x5EE6AC, 0x9BD8FF];
  const NAMES = ['SPEEDY', 'TURBO', 'ZOOMER', 'ROCKET', 'DASHER', 'BOLT', 'COMET', 'DRIFTER'];
  const hex = n => '#' + n.toString(16).padStart(6, '0');

  let cfg = { name: '', body: 0x5EE6AC, smoke: 0xFF9DB8, model: 'apex', plate: '' };
  // race wins unlock the VANTA GT hypercar at 3
  function raceWins() { try { return parseInt(localStorage.getItem('fcg_wins') || '0', 10) || 0; } catch (e) { return 0; } }
  function setRaceWins(n) { try { localStorage.setItem('fcg_wins', String(n)); } catch (e) {} }
  if (Q.get('wins')) setRaceWins(parseInt(Q.get('wins'), 10) || 0); // test hook
  function vantaUnlocked() { return raceWins() >= 3; }
  function solarisUnlocked() { return raceWins() >= 5; }
  function jetUnlocked() { return raceWins() >= 10; }
  function cupUnlocked() { return false; } // World Cup map removed
  if (Q.get('wcchamp')) try { localStorage.setItem('fcg_wc_champion', '1'); } catch (e) {} // test hook
  try {
    const saved = JSON.parse(localStorage.getItem('fcg_cfg') || 'null');
    if (saved) cfg = Object.assign(cfg, saved);
    if (Q.get('model') && FCG_car.MODELS[Q.get('model')] && (Q.get('model') !== 'vanta' || vantaUnlocked()) && (Q.get('model') !== 'solaris' || solarisUnlocked()) && (Q.get('model') !== 'jet' || jetUnlocked()) && (Q.get('model') !== 'cup' || cupUnlocked())) cfg.model = Q.get('model');
    if (Q.get('plate')) cfg.plate = Q.get('plate').toUpperCase().slice(0, 13);
    if (cfg.model === 'vanta' && !vantaUnlocked()) cfg.model = 'apex';
    if (cfg.model === 'solaris' && !solarisUnlocked()) cfg.model = 'apex';
    if (cfg.model === 'jet' && !jetUnlocked()) cfg.model = 'apex';
    if (cfg.model === 'cup' && !cupUnlocked()) cfg.model = 'apex';
  } catch (e) {}

  // ---------- three.js boot ----------
  let renderer, scene, camera, world, race = null, podiumG = null, heroCar = null, garageG = null;
  const garageAnim = [];
  let screen = 'home';
  const clock = { last: performance.now(), t: 0 };

  function boot() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    $('c').appendChild(renderer.domElement);
    window.addEventListener('resize', () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    });
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 900);
    const unlockAudio = () => { if (window.FCG_sound) FCG_sound.unlock(); };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    world = FCG_buildWorld(scene);
    buildPodium();
    buildGarageWorld();
    if (!TEST.shot) requestAnimationFrame(loop);
  }

  function loop() {
    if (window.__shotDone) { renderer.render(scene, camera); return; }
    requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - clock.last) / 1000);
    clock.last = now; clock.t += dt;
    if (race && screen !== 'results') {
      race.update(dt);
    } else {
      if (world && (!world.group || world.group.visible)) world.tick(dt, clock.t);
      if (garageG && garageG.visible) garageAnim.forEach(f => f(dt, clock.t));
      if (screen === 'results') tickRacePodium(dt, clock.t);
      if (heroCar && (screen === 'garage' || screen === 'lobby')) heroCar.rotation.y += dt * 0.4;
    }
    renderer.render(scene, camera);
  }

  // headless capture support: step the sim synchronously to a known state, render one frame, stop
  function shotRun() {
    if (!race) return;
    const step = (cond, max) => { let g = 0; while (!cond() && g++ < (max || 10800)) race.update(1 / 60); };
    if (TEST.shot === 'race') step(() => race.elapsed > 9);
    else if (TEST.shot === 'race2') step(() => race.elapsed > (parseFloat(Q.get('t') || '22')));
    else if (TEST.shot === 'mcq') { step(() => !!race.mcq); step(() => false, 30); }
    else if (TEST.shot === 'cooldown') {
      step(() => !!race.mcq);
      if (race.mcq) {
        const q = race.mcq.q, w = (q.a + 1) % q.choices.length;
        race._answer(w, $('opts').children[w]);
      }
      step(() => race.mcq && race.mcq.state === 'cooldown' && race.mcq.coolLeft < 3.4);
    }
    else if (TEST.shot === 'pit') {
      step(() => !!race.mcq, 40000);
      step(() => race._pit && race._pit.phase === 'work', 6000);
      step(() => false, 50);
      if (Q.get('crew') === '1') { $('dim').style.display = 'none'; $('mcq').style.display = 'none'; }
    }
    else if (TEST.shot === 'pitvid') {
      // stepped capture: crew in, work loop, auto-answer, crew out, drive-off
      const frames = [];
      const grab = () => { renderer.render(scene, camera); frames.push(renderer.domElement.toDataURL('image/jpeg', 0.75)); };
      step(() => !!race.mcq, 40000);
      let f = 0;
      while (f++ < 96) { race.update(1 / 30); grab(); }
      window.__frames = frames;
      window.__framesReady = true;
      console.log('PITVID frames', frames.length);
      finishShot();
      return;
    }
    else if (TEST.shot === 'minehit') { step(() => race.me.stuck > 0, 30000); step(() => false, 4); }
    else if (TEST.shot === 'blastpin') {
      step(() => race.elapsed > 9);
      const mp = race.me.pos, my = race.me.yaw;
      race._blast(mp.x + Math.sin(my) * 7, race.me.pos.y, mp.z + Math.cos(my) * 7);
      race._crack(race.me);
      step(() => false, 7);
    }
    else if (TEST.shot === 'minefree') { step(() => race.me.stuck > 0, 30000); step(() => race.me.stuck <= 0, 30000); step(() => false, 40); }
    else if (TEST.shot === 'minevid') {
      // stepped capture: 30fps frames of the mine hit, stuck, drive-off
      const frames = [];
      const grab = () => { renderer.render(scene, camera); frames.push(renderer.domElement.toDataURL('image/png')); };
      step(() => race.phase === 'running');
      step(() => race.me.stuck > 0, 60000);
      grab();
      let f = 0;
      while (f++ < 165) {
        race.update(1 / 30);
        grab();
        if (race.me.stuck <= 0 && race._blasts.length === 0 && f > 110) break;
      }
      window.__frames = frames;
      console.log('MINEVID frames', frames.length);
      finishShot();
      return;
    }
    else if (TEST.shot === 'sgvid' || TEST.shot === 'wallride') {
      // stepped capture: race running; composite over the CSS sky gradient (JPEG has no alpha)
      const frames = [];
      const comp = document.createElement('canvas');
      comp.width = renderer.domElement.width; comp.height = renderer.domElement.height;
      const c2 = comp.getContext('2d');
      const grad = c2.createLinearGradient(0, 0, 0, comp.height);
      const stops = document.body.classList.contains('night')
        ? [[0, '#03051A'], [0.42, '#0A1134'], [0.72, '#1B2456'], [1, '#3B2A60']]
        : [[0, '#2FA8FF'], [0.38, '#6C8CFF'], [0.68, '#B98CFF'], [1, '#FF9EC7']];
      stops.forEach(s => grad.addColorStop(s[0], s[1]));
      const grab = () => {
        renderer.render(scene, camera);
        c2.fillStyle = grad; c2.fillRect(0, 0, comp.width, comp.height);
        c2.drawImage(renderer.domElement, 0, 0);
        frames.push(comp.toDataURL('image/jpeg', 0.8));
      };
      step(() => race.elapsed > 9);
      let f = 0;
      while (f++ < 120) { race.update(1 / 30); grab(); }
      window.__frames = frames;
      console.log('SGVID frames', frames.length);
      finishShot();
      return;
    }
    else if (TEST.shot === 'results') {
      step(() => !!race._resultsShown, 40000);
      if (race && race._resultsShown) {
        showResults(race.standings().map(p => ({ id: p.id, name: p.name, time: p.finishTime, car: p.carCfg })));
        // podium car builds are async (hood-decal image decode): pin a later frame
        setTimeout(finishShot, 1200);
        return;
      }
    }
    else if (TEST.shot === 'stad') {
      // static stadium vantage: camera anchored to the track frame, debug-only
      step(() => race.elapsed > (parseFloat(Q.get('t') || '1')));
      const c = world.curve;
      const s = ((parseFloat(Q.get('s') || '0.035')) % 1 + 1) % 1;
      const ls = ((parseFloat(Q.get('ls') || '0.02')) % 1 + 1) % 1;
      const dist = parseFloat(Q.get('dist') || '60');
      const h = parseFloat(Q.get('h') || '30');
      const side = parseFloat(Q.get('side') || '-1');
      const loff = parseFloat(Q.get('loff') || '0');
      const p = c.getPointAt(s), tan = c.getTangentAt(s);
      const hl = Math.hypot(tan.x, tan.z) || 1;
      const nx = -tan.z / hl, nz = tan.x / hl;
      camera.position.set(p.x + nx * side * dist, p.y + h, p.z + nz * side * dist);
      const lp = c.getPointAt(ls), ltan = c.getTangentAt(ls);
      const lhl = Math.hypot(ltan.x, ltan.z) || 1;
      const lnx = -ltan.z / lhl, lnz = ltan.x / lhl;
      const lh = parseFloat(Q.get('lh') || '0');
      camera.lookAt(lp.x + lnx * loff, lp.y + lh, lp.z + lnz * loff);
      const fv = parseFloat(Q.get('fov') || '0');
      if (fv > 0) { camera.fov = fv; camera.updateProjectionMatrix(); }
    }
    if (TEST.shot === 'stad' || TEST.shot === 'race2' || TEST.shot === 'race') {
      // let async world models (stadium/trophy GLBs) land before pinning the frame
      window.__shotDone = true;
      setTimeout(finishShot, 2600);
      return;
    }
    finishShot();
  }
  function finishShot() {
    renderer.render(scene, camera);
    const gl = renderer.getContext();
    const px = new Uint8Array(4);
    gl.readPixels(Math.floor(gl.drawingBufferWidth/2), Math.floor(gl.drawingBufferHeight/2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    console.log('SHOT', TEST.shot, 'cam', camera.position.toArray().map(n=>n.toFixed(1)).join(','),
      'me', race.me ? race.me.pos.toArray().map(n=>n.toFixed(1)).join(',') : 'none',
      'tris', renderer.info.render.triangles, 'kids', scene.children.length,
      'cv', renderer.domElement.width + 'x' + renderer.domElement.height, 'px', Array.from(px).join(','),
      'elapsed', race.elapsed.toFixed(1), 'mcq', !!race.mcq);
    window.__shotDone = true;
    pinShot();
  }
  function pinShot() {
    // headless virtual-time screenshots lose the live canvas: pin a static copy in the DOM
    const img = document.createElement('img');
    img.src = renderer.domElement.toDataURL();
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1';
    document.body.appendChild(img);
  }

  function buildPodium() {
    podiumG = new THREE.Group();
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.5, 24),
      new THREE.MeshStandardMaterial({ color: 0xA890D8, flatShading: true }));
    pod.position.y = 0.25; podiumG.add(pod);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.52; podiumG.add(ring);
    podiumG.position.set(-2.2, 0, 0);
    scene.add(podiumG);
  }

  // ---------- 3D garage world: indoor showroom around the turntable ----------
  function buildGarageWorld() {
    garageG = new THREE.Group();
    garageG.visible = false;
    const PX = -2.2; // podium center x
    const std = (c, r) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: r == null ? 1 : r });

    // its own lights (the outdoor world's lights hide with it)
    garageG.add(new THREE.HemisphereLight(0xBFD4FF, 0x1A2030, 0.85));
    garageG.add(new THREE.AmbientLight(0xFFFFFF, 0.28));
    const key = new THREE.SpotLight(0xFFF2D8, 1.1, 40, 0.5, 0.5, 1);
    key.position.set(PX + 2, 8.5, 4); key.target.position.set(PX, 0.5, 0);
    garageG.add(key); garageG.add(key.target);
    const fill = new THREE.DirectionalLight(0x9FB8E8, 0.35);
    fill.position.set(-6, 6, 8); garageG.add(fill);

    // checkered floor
    const floorTex = (function () {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const ctx = cv.getContext('2d');
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#28304A' : '#1F2638'; ctx.fillRect(x * 32, y * 32, 32, 32);
      }
      const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t;
    })();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 34),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(PX, -0.02, 1); garageG.add(floor);

    // walls + ceiling
    const wallM = std(0x1B2438);
    const back = new THREE.Mesh(new THREE.BoxGeometry(46, 10, 0.5), wallM);
    back.position.set(PX, 5, -7.5); garageG.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.5, 10, 34), std(0x232C44));
    left.position.set(PX - 16, 5, 1); garageG.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.5, 10, 34), std(0x232C44));
    right.position.set(PX + 14, 5, 1); garageG.add(right);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(46, 0.5, 34), std(0x141C30));
    ceil.position.set(PX, 8.2, 1); garageG.add(ceil);
    // wall skirting stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(46, 0.5, 0.56), std(0xFF5A6E));
    stripe.position.set(PX, 1.1, -7.5); garageG.add(stripe);

    // ceiling strip lights + glow
    const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 128;
    const gc = glowCv.getContext('2d');
    const grd = gc.createRadialGradient(64, 64, 6, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,244,214,.7)'); grd.addColorStop(1, 'rgba(255,244,214,0)');
    gc.fillStyle = grd; gc.fillRect(0, 0, 128, 128);
    const glowTx = new THREE.CanvasTexture(glowCv);
    const glows = [];
    [-6, 0, 6].forEach(dx => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.7),
        new THREE.MeshBasicMaterial({ color: 0xFFF6DC }));
      bar.position.set(PX + dx, 7.9, -1); garageG.add(bar);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTx, transparent: true, depthWrite: false, opacity: 0.8 }));
      gl.position.set(PX + dx, 7.6, -1); gl.scale.set(7, 4, 1); garageG.add(gl); glows.push(gl);
    });
    garageAnim.push((dt, t) => { glows.forEach((g, i) => { g.material.opacity = 0.72 + Math.sin(t * 1.6 + i * 2.1) * 0.1; }); });

    // neon sign on the back wall
    (function () {
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#101828'; ctx.fillRect(0, 0, 1024, 192);
      ctx.font = '104px "Archivo Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = '#FF9DB8'; ctx.shadowBlur = 26;
      ctx.fillStyle = '#FFD9E8'; ctx.fillText('FLASHCARD GP', 512, 100);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.8),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      sign.position.set(PX - 3.2, 5.6, -7.2); garageG.add(sign);
    })();

    // checkered bunting along the back wall
    (function () {
      const cols = [0xF2F4F8, 0x14171A];
      for (let i = 0; i < 16; i++) {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.8),
          new THREE.MeshStandardMaterial({ color: cols[i % 2], flatShading: true, side: THREE.DoubleSide }));
        const u = i / 15;
        f.position.set(PX - 10 + u * 20, 3.4 - Math.sin(u * Math.PI) * 0.5, -7.2);
        garageG.add(f);
      }
    })();

    // red tool chest with drawers
    (function () {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 1.3), std(0xD8354E, 0.6));
      body.position.y = 1.3; g.add(body);
      for (let i = 0; i < 4; i++) {
        const dr = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.4, 0.06), std(0xB02840, 0.5));
        dr.position.set(0, 0.6 + i * 0.55, 0.68); g.add(dr);
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.08), std(0xE8E2D2, 0.4));
        h.position.set(0, 0.6 + i * 0.55, 0.73); g.add(h);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.4), std(0x14171A, 0.5));
      top.position.y = 2.67; g.add(top);
      g.position.set(PX - 8.6, 0, -4.6); garageG.add(g);
    })();

    // tire stack by the chest
    (function () {
      for (let i = 0; i < 3; i++) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.55, 12), std(0x14171A, 0.9));
        t.position.set(PX - 6.4, 0.28 + i * 0.56, -5.2); garageG.add(t);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.57, 10), std(0xC9D2E0, 0.4));
        rim.position.set(PX - 6.4, 0.28 + i * 0.56, -5.2); garageG.add(rim);
      }
    })();

    // oil drums on the right
    [[0x2F6FB8, 4.6, -4.4], [0xE8B84A, 5.8, -3.6]].forEach(d => {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 12), std(d[0], 0.6));
      drum.position.set(PX + d[1], 0.75, d[2]); garageG.add(drum);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.18, 12), std(0x14171A, 0.6));
      band.position.set(PX + d[1], 1.05, d[2]); garageG.add(band);
    });

    // trophy shelf on the right wall
    (function () {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 0.9), std(0x8A6A44, 0.8));
      shelf.position.set(PX + 13.4, 3.4, -2); shelf.rotation.y = -Math.PI / 2; garageG.add(shelf);
      for (let i = 0; i < 3; i++) {
        const g = new THREE.Group();
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.5, 8),
          new THREE.MeshStandardMaterial({ color: 0xFFD23F, flatShading: true, roughness: 0.25, metalness: 0.4 }));
        cup.position.y = 0.42; g.add(cup);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.34), std(0x14171A, 0.5));
        base.position.y = 0.08; g.add(base);
        g.position.set(PX + 13.4, 3.48, -3.4 + i * 1.3); garageG.add(g);
      }
    })();

    // VANTA poster on the left wall
    (function () {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 384;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#141C30'; ctx.fillRect(0, 0, 256, 384);
      ctx.strokeStyle = '#C9A6FF'; ctx.lineWidth = 10; ctx.strokeRect(14, 14, 228, 356);
      ctx.fillStyle = '#C9A6FF'; ctx.font = '54px "Archivo Black", sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('VANTA', 128, 90); ctx.fillText('GT', 128, 150);
      ctx.fillStyle = '#3E4C6E';
      ctx.beginPath(); ctx.moveTo(40, 280); ctx.lineTo(90, 230); ctx.lineTo(180, 224); ctx.lineTo(220, 258); ctx.lineTo(216, 288); ctx.lineTo(44, 288); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#C9A6FF'; ctx.font = '28px "Space Mono", monospace'; ctx.fillText('3 WINS TO UNLOCK', 128, 340);
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.45),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
      poster.position.set(PX - 15.7, 4.4, -2); poster.rotation.y = Math.PI / 2; garageG.add(poster);
    })();

    scene.add(garageG);
  }

  function refreshHero() {
    // keep the turntable spinning: carry the rotation across rebuilds
    const ry = heroCar ? heroCar.rotation.y : 0;
    if (heroCar) podiumG.remove(heroCar);
    heroCar = FCG_car.makeCar(carCfgForMesh());
    heroCar.rotation.y = ry;
    heroCar.position.y = 0.5;
    podiumG.add(heroCar);
  }

  function carCfgForMesh() {
    if (previewModel) return { model: previewModel, body: 0x12141A, smoke: 0x4DF3FF, stripe: 0xffffff, plate: '' }; // showroom: signature look
    return { model: cfg.model, body: cfg.body, smoke: cfg.smoke, stripe: 0xffffff, plate: cfg.plate || '' };
  }
  function carCfgForNet() {
    return { model: cfg.model, body: cfg.body, smoke: cfg.smoke, stripe: 0xffffff, plate: cfg.plate || '' }; // never the showroom preview
  }
  function netCfgToMesh(c, cb) {
    cb({ model: c.model || 'apex', body: c.body, smoke: c.smoke, stripe: c.stripe || 0xffffff, plate: c.plate || '' });
  }

  function show(id) {
    if (id !== 'garage') previewModel = null;
    document.body.dataset.screen = id;
    screen = id;
    if (id === 'race') setWins(getWins());
    if (id === 'garage' && window.FCG_TRACKS) refreshBestLaps();
    ['home', 'garage', 'lobby', 'race', 'results'].forEach(s => $(s).classList.toggle('on', s === id));
    if (id === 'garage' || id === 'lobby') {
      camera.position.set(3.4, 3.1, 7.6);
      camera.lookAt(-2.2, 1.0, 0);
      refreshHero();
    }
    // the garage screen swaps the outdoor world for the 3D garage interior
    if (garageG) garageG.visible = (id === 'garage');
    document.body.classList.toggle('garage3d', id === 'garage');
    if (world && world.group && (id === 'garage' || id === 'lobby' || id === 'home')) world.group.visible = (id !== 'garage');
  }

  function banner(msg, ms) {
    const b = $('banner');
    b.textContent = msg; b.style.display = 'block';
    clearTimeout(banner._t);
    banner._t = setTimeout(() => { b.style.display = 'none'; }, ms || 2600);
  }

  // ---------- garage ----------
  function swatchRow(el, cols, key) {
    el.innerHTML = '';
    cols.forEach(c => {
      const d = document.createElement('div');
      d.className = 'sw' + (cfg[key] === c ? ' sel' : '');
      d.style.background = hex(c);
      d.onclick = () => { cfg[key] = c; saveCfg(); swatchRow(el, cols, key); refreshHero(); };
      el.appendChild(d);
    });
  }
  function saveCfg() {
    try {
      const slim = Object.assign({}, cfg); delete slim.draw; delete slim.tire; delete slim.number;
      localStorage.setItem('fcg_cfg', JSON.stringify(slim));
    } catch (e) {}
  }

  let previewModel = null; // showroom-only look at a locked car; never affects racing
  function modelRow() {
    const el = $('modelSw');
    el.innerHTML = '';
    Object.keys(FCG_car.MODELS).forEach(k => {
      const locked = (k === 'vanta' && !vantaUnlocked()) || (k === 'solaris' && !solarisUnlocked()) || (k === 'jet' && !jetUnlocked()) || (k === 'cup' && !cupUnlocked());
      const need = k === 'jet' ? 10 : k === 'solaris' ? 5 : 3;
      const previewing = locked && previewModel === k;
      const d = document.createElement('div');
      d.className = 'btn ghost' + (cfg.model === k || previewing ? ' selmodel' : '');
      d.style.cssText = 'padding:8px 12px;font-size:12px' + (cfg.model === k && !previewing ? ';background:#14171A;color:#fff' : '')
        + (previewing ? ';background:#7C83FD;color:#fff' : '')
        + (locked && !previewing ? ';opacity:0.75;cursor:pointer' : '');
      d.textContent = locked ? (FCG_car.MODELS[k].label + (k === 'cup' ? ' \u{1F512} WIN THE WORLD CUP' : ' \u{1F512} ' + raceWins() + '/' + need + ' WINS') + (previewing ? ' \u00B7 PREVIEW' : '')) : FCG_car.MODELS[k].label;
      if (locked) d.onclick = () => { previewModel = previewing ? null : k; modelRow(); refreshHero(); if (!previewing) banner(k === 'cup' ? 'SHOWROOM PREVIEW - WIN A RACE ON THE WORLD CUP MAP TO UNLOCK' : 'SHOWROOM PREVIEW - WIN ' + need + ' RACES TO UNLOCK THE ' + FCG_car.MODELS[k].label); };
      else d.onclick = () => { cfg.model = k; previewModel = null; saveCfg(); modelRow(); refreshHero(); };
      el.appendChild(d);
    });
  }

  let garageFrom = 'home';
  function initGarage() {
    $('fName').value = cfg.name;
    $('fName').addEventListener('input', () => { cfg.name = $('fName').value.toUpperCase().slice(0, 10); saveCfg(); });
    $('fPlate').value = cfg.plate || '';
    $('fPlate').addEventListener('input', () => { cfg.plate = $('fPlate').value.toUpperCase().slice(0, 13); $('fPlate').value = cfg.plate; saveCfg(); refreshHero(); });
    modelRow();
    swatchRow($('bodySw'), BODY_COLS, 'body');
    swatchRow($('smokeSw'), SMOKE_COLS, 'smoke');
    $('btnRandom').onclick = () => {
      cfg.body = BODY_COLS[Math.floor(Math.random() * BODY_COLS.length)];
      cfg.smoke = SMOKE_COLS[Math.floor(Math.random() * SMOKE_COLS.length)];
      if (!cfg.name) { cfg.name = NAMES[Math.floor(Math.random() * NAMES.length)]; $('fName').value = cfg.name; }
      saveCfg();
      swatchRow($('bodySw'), BODY_COLS, 'body');
        swatchRow($('smokeSw'), SMOKE_COLS, 'smoke');
      refreshHero();
    };

    $('btnReady').onclick = onReady;
    $('btnGarageBack').onclick = () => show(garageFrom === 'lobby' ? 'lobby' : 'home');
  }

  // ---------- net + lobby ----------
  const net = new FCG_Net();
  let players = [];   // [{id,name,car(net cfg)}] self first (host order = grid order)
  let laps = 3;
  let mode = Q.get('mode') || 'normal'; // normal | death
  let track = 'canyon';

  function renderMapPick() {
    const el = $('mapRow');
    if (!el || !window.FCG_TRACKS) return;
    el.innerHTML = '';
    window.FCG_TRACKS.forEach(t => {
      const d = document.createElement('div');
      d.className = 'mapbtn' + (track === t.id ? ' sel' : '');
      d.innerHTML = '<img alt="" loading="lazy"><div class="mn"></div><div class="mb"></div>';
      d.querySelector('img').src = (window.FCG_THUMBS && window.FCG_THUMBS[t.id]) || '';
      d.querySelector('.mn').textContent = t.name;
      d.querySelector('.mb').textContent = t.blurb;
      if (net.isHost || SOLO) {
        d.onclick = () => {
          track = t.id;
          if (track === 'worldcup') setLaps(1); // WORLD CUP is one long run: 5 checkpoints, no laps
          renderMapPick();
          if (net.isHost && !SOLO) net.broadcast({ t: 'track', track: track });
        };
      }
      el.appendChild(d);
    });
    const cur = window.FCG_TRACKS.find(t => t.id === track);
    const gm = $('guestMap');
    if (gm) gm.textContent = cur ? 'MAP: ' + cur.name : '';
  }
  let resultsTimer = null;

  const myId = () => SOLO ? 'solo-me' : net.id;
  const myName = () => (cfg.name || 'SPEEDY');

  // wins tracker: persisted race wins, shown as a HUD pill
  const getWins = () => +(localStorage.getItem('fcg_wins') || 0);
  function setWins(n) {
    localStorage.setItem('fcg_wins', String(n));
    const el = document.getElementById('winsCount'); if (el) el.textContent = n;
  }
  if (Q.get('wins')) setWins(+Q.get('wins') || 0); // preview/debug hook, same style as solo/auto/shot

  function onReady() {
    if (!cfg.name) { cfg.name = 'SPEEDY'; $('fName').value = cfg.name; }
    saveCfg();
    if (SOLO) { enterLobby(); return; }
    if (garageFrom === 'lobby' && (net.isHost || net.code)) {
      const hello = { t: 'hello', name: myName(), car: carCfgForNet() };
      if (net.isHost) {
        players[0] = { id: net.id, name: myName(), car: carCfgForNet() };
        net.broadcast({ t: 'roster', players: players, laps: laps, track: track });
      } else {
        net.send(hello);
      }
      enterLobby();
      return;
    }
    show('home');
  }

  function enterLobby() {
    $('lobbyCode').textContent = SOLO ? 'solo' : net.code;
    renderRoster();
    renderMapPick();
    if (net.isHost && !SOLO) {
      $('hostCtl').style.display = 'block';
      $('guestWait').style.display = 'none';
      $('lobbyNote').textContent = 'YOU ARE THE HOST — KEEP THIS TAB OPEN DURING THE RACE';
    } else if (SOLO) {
      $('hostCtl').style.display = 'block';
      $('guestWait').style.display = 'none';
      $('lobbyNote').textContent = 'TEST MODE — RACING 2 BOTS';
    } else {
      $('hostCtl').style.display = 'none';
      $('guestWait').style.display = 'block';
      $('lobbyNote').textContent = 'THE HOST KEEPS THEIR TAB OPEN WHILE YOU RACE';
    }
    show('lobby');
  }

  function renderRoster() {
    const list = SOLO
      ? [{ id: 'solo-me', name: myName(), car: carCfgForNet() },
         { id: 'bot1', name: 'MIA', car: { body: 0xFF9DB8 } },
         { id: 'bot2', name: 'LEO', car: { body: 0xFFE08A } }]
      : players;
    const r = $('roster');
    r.innerHTML = '';
    list.forEach(p => {
      const row = document.createElement('div');
      row.className = 'lrow';
      row.innerHTML = '<div class="chip" style="background:' + hex(p.car.body || 0xffffff) + '"></div>' +
        '<div class="nm"></div>' +
        ((net.isHost && p.id === net.id) ? '<span class="hosttag">HOST</span>' : '') +
        '<div class="rdy">READY ✓</div>';
      row.querySelector('.nm').textContent = p.name + (p.id === myId() ? ' (YOU)' : '');
      r.appendChild(row);
    });
    $('garageSub').textContent = 'ROOM CODE ' + (SOLO ? 'SOLO' : String(net.code || '').toUpperCase()) + ' · ' + list.length + ' RACER' + (list.length === 1 ? '' : 'S');
  }

  function initLobby() {
    $('btnCopy').onclick = () => {
      const url = location.origin + location.pathname + '?room=' + net.code;
      const done = () => { $('btnCopy').textContent = 'LINK COPIED ✓'; setTimeout(() => { $('btnCopy').textContent = 'COPY INVITE LINK'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, done);
      else done();
    };
    $('lapsVal').textContent = laps;
    $('lapsMinus').onclick = () => setLaps(Math.max(1, laps - 1));
    $('lapsPlus').onclick = () => setLaps(Math.min(5, laps + 1));
    $('modeBtn').onclick = () => {
      mode = mode === 'death' ? 'normal' : 'death';
      $('modeBtn').textContent = mode === 'death' ? 'DEATH · LAST CAR STANDING' : 'NORMAL · ' + laps + ' LAPS';
      $('lapsFld').style.display = mode === 'death' ? 'none' : 'block';
    };
    $('btnEdit').onclick = () => { garageFrom = 'lobby'; show('garage'); };
    $('btnLobbyHome').onclick = () => { try { net.destroy(); } catch (e) {} location.href = location.pathname; };
    $('homeBtn').onclick = () => { $('leaveWrap').classList.add('on'); };
    $('leaveStay').onclick = () => { $('leaveWrap').classList.remove('on'); };
    $('leaveYes').onclick = () => { try { net.destroy(); } catch (e) {} location.href = location.pathname; };
    $('btnStart').onclick = () => {
      if (SOLO) { beginRace(soloStartMsg()); return; }
      const msg = {
        t: 'start', laps: laps, mode: mode, qseed: (Math.random() * 1e9) >>> 0, track: track,
        players: players.map(p => ({ id: p.id, name: p.name, car: p.car }))
      };
      net.broadcast(msg);
      beginRace(msg);
    };
    $('btnAgain').onclick = () => {
      if (net.isHost) net.broadcast({ t: 'reset' });
      backToLobby();
    };
    $('btnLeave').onclick = () => { location.href = location.pathname; };
  }
  function setLaps(n) {
    laps = n;
    $('lapsVal').textContent = laps;
    const segs = $('lapsegs');
    segs.innerHTML = '';
    for (let i = 0; i < laps; i++) {
      const s = document.createElement('span');
      s.className = 'seg' + (i === 0 ? ' now' : '');
      segs.appendChild(s);
    }
    if (net.isHost && !SOLO) net.broadcast({ t: 'laps', n: laps });
  }

  // host handlers
  net.on('hello', (d, fromId) => {
    if (!net.isHost) return;
    const existing = players.find(p => p.id === fromId);
    if (existing) { existing.name = d.name; existing.car = d.car; }
    else players.push({ id: fromId, name: d.name || 'RACER', car: d.car });
    net.broadcast({ t: 'roster', players: players, laps: laps, track: track });
    if (screen === 'lobby') renderRoster();
  });
  net.on('leave', (d, fromId) => {
    if (!net.isHost) return;
    players = players.filter(p => p.id !== fromId);
    net.broadcast({ t: 'roster', players: players, laps: laps, track: track });
    if (race) {
      const p = race.players.find(x => x.id === fromId);
      if (p) { race.scene.remove(p.group); race.players = race.players.filter(x => x.id !== fromId); }
    }
    if (screen === 'lobby') renderRoster();
  });
  net.on('state', (d, fromId) => {
    if (!net.isHost || !race) return;
    race.applyRemote(fromId, d.s);
    stateCache[fromId] = d.s;
  });
  net.on('finish', (d, fromId) => {
    if (!net.isHost || !race) return;
    const p = race.players.find(x => x.id === fromId);
    if (p) { p.finished = true; p.finishTime = d.time; }
    checkAllFinished();
  });

  // guest handlers
  net.on('roster', d => {
    if (net.isHost) return;
    players = d.players;
    if (typeof d.laps === 'number') setLaps(d.laps);
    if (d.track) track = d.track;
    if (screen === 'lobby') { renderRoster(); renderMapPick(); }
  });
  net.on('laps', d => { if (!net.isHost) setLaps(d.n); });
  net.on('track', d => { if (!net.isHost) { track = d.track; renderMapPick(); } });
  net.on('start', d => { if (!net.isHost) beginRace(d); });
  net.on('states', d => {
    if (net.isHost || !race) return;
    Object.keys(d.m).forEach(id => { if (id !== net.id) race.applyRemote(id, d.m[id]); });
  });
  net.on('results', d => { if (!net.isHost) showResults(d.standings); });
  net.on('reset', () => { if (!net.isHost) backToLobby(); });
  net.on('rehosted', () => banner('ROOM BACK ONLINE ✓', 2200));
  net.on('hostdown', () => banner('CONNECTION DROPPED · RECONNECTING…', 5000));
  net.on('hostleft', () => {
    banner('HOST LEFT · ROOM CLOSED', 2600);
    teardownRace();
    setTimeout(() => { net.destroy(); show('home'); }, 1200);
  });

  // ---------- race ----------
  let stateCache = {};
  let stateTimer = null;

  function soloStartMsg() {
    const tr = Q.get('track') || track;
    return {
      laps: parseInt(Q.get('laps') || (tr === 'worldcup' ? 1 : laps), 10),
      mode: Q.get('mode') || mode,
      qseed: (Math.random() * 1e9) >>> 0,
      track: tr,
      players: [
        { id: 'solo-me', name: myName(), car: carCfgForNet() },
        { id: 'bot1', name: 'MIA', car: { model: 'comet', body: 0xFF9DB8, smoke: 0xFFFFFF, stripe: 0xffffff } },
        { id: 'bot2', name: 'LEO', car: { model: 'ion', body: 0xFFE08A, smoke: 0x5EE6AC, stripe: 0xFF5A6E } }
      ]
    };
  }

  function rebuildWorld(trackId) {
    if (world && world.id === trackId) return;
    if (world && world.group) {
      scene.remove(world.group);
      world.group.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      });
    }
    world = FCG_buildWorld(scene, trackId);
    document.body.classList.toggle('night', world.id === 'night');
    document.body.classList.toggle('desert', world.id === 'desert');
    document.body.classList.toggle('rainbow', world.id === 'rainbow');
  }

  function beginRace(msg) {
    if (!FCG_car.modelsReady()) { FCG_car.loadModels(() => beginRace(msg)); return; }
    teardownRace();
    podiumG.visible = false;
    rebuildWorld(msg.track || 'canyon');
    if (world.id === 'night' && window.FCG_sound && FCG_sound.crowdStart) FCG_sound.crowdStart();
    else if (window.FCG_sound && FCG_sound.crowdStop) FCG_sound.crowdStop();
    const set = window.FCG_raceSet ? window.FCG_raceSet() : window.FCG_SETS[0];
    const order = window.FCG_setOrder(set, msg.qseed);
    const built = [];
    let pending = msg.players.length;
    msg.players.forEach((p, i) => {
      netCfgToMesh(p.car || {}, meshCfg => {
        built[i] = {
          id: p.id, name: p.name, car: meshCfg,
          kind: SOLO ? (p.id === 'solo-me' ? 'local' : 'ai') : (p.id === net.id ? 'local' : 'remote')
        };
        if (--pending === 0) {
          race = new FCG_Race({
            scene: scene, camera: camera, world: world,
            set: set, order: order, laps: msg.laps, mode: msg.mode || 'normal', seed: msg.qseed,
            players: built, localId: SOLO ? 'solo-me' : net.id,
            test: TEST,
            hooks: {
              onTick: onRaceTick,
              onFinish: onLocalFinish
            }
          });
          show('race');
          if (net.isHost && !SOLO) {
            stateCache = {};
            stateTimer = setInterval(() => {
              if (!race) return;
              const m = race.localState();
              stateCache[net.id] = m;
              net.broadcast({ t: 'states', m: stateCache });
            }, 85);
          }
        }
      });
    });
  }

  function onRaceTick() {
    if (!race) return;
    if (!SOLO && !net.isHost) net.send({ t: 'state', s: race.localState() });
    if (SOLO) {
      const all = race.players.every(p => p.finished);
      if (all && !race._resultsShown) {
        race._resultsShown = true;
        setTimeout(() => {
          showResults(race.standings().map(p => ({ id: p.id, name: p.name, time: p.finishTime, car: p.carCfg })));
        }, 1500);
      }
    }
  }

  function onLocalFinish(time) {
    if (SOLO) return; // handled by onRaceTick
    if (net.isHost) {
      checkAllFinished();
    } else {
      net.send({ t: 'finish', time: time });
    }
  }

  function checkAllFinished() {
    if (!race || !net.isHost) return;
    const all = race.players.every(p => p.finished);
    if (all && !race._resultsSent) {
      race._resultsSent = true;
      const standings = race.standings().map(p => ({ id: p.id, name: p.name, time: p.finishTime, car: p.carCfg }));
      setTimeout(() => {
        net.broadcast({ t: 'results', standings: netStandings(standings) });
        showResults(standings);
      }, 1500);
    } else if (!race._resultsTimer) {
      race._resultsTimer = true;
      setTimeout(() => {
        if (!race || race._resultsSent) return;
        race._resultsSent = true;
        const standings = race.standings().map(p => ({ id: p.id, name: p.name, time: p.finished ? p.finishTime : null, car: p.carCfg }));
        net.broadcast({ t: 'results', standings: netStandings(standings) });
        showResults(standings);
      }, 45000);
    }
  }
  // remote car cfgs arrive over the net as plain data
  function netStandings(s) { return s; }

  function fmtTime(t) {
    if (t == null) return 'DNF';
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + s.toFixed(1).padStart(4, '0');
  }

  // ---------- podium end scene ----------
  let podRace = null, podConfetti = null;

  function buildRacePodium(standings, done) {
    podRace = new THREE.Group();
    // own lighting: the world's lights are hidden on the results screen
    podRace.add(new THREE.HemisphereLight(0xffffff, 0x6a5aa8, 1.15));
    podRace.add(new THREE.AmbientLight(0xffffff, 0.35));
    const psun = new THREE.DirectionalLight(0xfff2d8, 1.0);
    psun.position.set(5, 10, 7);
    podRace.add(psun);
    const top = standings.slice(0, 3);
    // classic podium: winner center tallest, 2nd to the viewer's left, 3rd right
    const steps = [
      { x: 0, h: 2.0, medal: '1' },
      { x: -3.4, h: 1.3, medal: '2' },
      { x: 3.4, h: 0.9, medal: '3' }
    ];
    const stepCols = [0xFFE9A8, 0xF0F2F6, 0xFFE3D3];
    function medalTex(txt) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const ctx = cv.getContext('2d');
      ctx.font = '90px "Archivo Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#14171A'; ctx.fillText(txt, 64, 70);
      return new THREE.CanvasTexture(cv);
    }
    steps.forEach((s, i) => {
      if (i >= top.length) return;
      const box = new THREE.Mesh(new THREE.BoxGeometry(3.1, s.h, 3.4),
        new THREE.MeshStandardMaterial({ color: stepCols[i], flatShading: true }));
      box.position.set(s.x, s.h / 2, 0); podRace.add(box);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2),
        new THREE.MeshBasicMaterial({ map: medalTex(s.medal), transparent: true }));
      face.position.set(s.x, s.h / 2, 1.72); podRace.add(face);
    });
    scene.add(podRace);
    // the actual customized cars park on their steps
    let pending = top.length;
    if (!pending) { done(); return; }
    top.forEach((p, i) => {
      const s = steps[i];
      netCfgToMesh(p.car || {}, meshCfg => {
        const car = FCG_car.makeCar(meshCfg);
        car.position.set(s.x, s.h + 0.5, 0);
        car.rotation.y = (i - 1) * -0.28 + Math.PI * 0.06;
        podRace.add(car);
        const tag = FCG_car.nameSprite(p.name, '#fff');
        tag.position.set(s.x, s.h + 2.6, 0);
        podRace.add(tag);
        if (--pending === 0) done();
      });
    });
    // confetti rain
    const cols = [0xFF5A6E, 0xFFE08A, 0x5EE6AC, 0x9BD8FF, 0xFF9DB8, 0xffffff];
    const cg = new THREE.PlaneGeometry(0.34, 0.34);
    podConfetti = [];
    for (let i = 0; i < 240; i++) {
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: cols[i % 6], side: THREE.DoubleSide }));
      m.position.set((Math.random() - 0.5) * 26, Math.random() * 14 + 1, (Math.random() - 0.5) * 14);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      podRace.add(m);
      podConfetti.push({ m: m, vy: 1.6 + Math.random() * 1.8, ph: Math.random() * 6 });
    }
  }

  function tickRacePodium(dt, t) {
    if (!podConfetti) return;
    podConfetti.forEach(c => {
      c.m.rotation.x += dt * (1.2 + c.ph * 0.2); c.m.rotation.y += dt * 1.7;
      c.m.position.y -= c.vy * dt;
      c.m.position.x += Math.sin(t * 2 + c.ph) * dt * 0.8;
      if (c.m.position.y < 0.1) c.m.position.y = 12 + Math.random() * 3;
    });
  }

  function showResults(standings) {
    const rows = $('resRows');
    rows.innerHTML = '';
    const medals = ['1ST', '2ND', '3RD'];
    standings.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'resrow' + (i < 3 ? ' p' + (i + 1) : '');
      row.innerHTML = '<div class="place">' + (medals[i] || (i + 1)) + '</div>' +
        '<div class="chip" style="background:' + hex((p.car && p.car.body) || 0xffffff) + '"></div>' +
        '<div class="nm"></div><div class="tm">' + fmtTime(p.time) + '</div>';
      row.querySelector('.nm').textContent = p.name + (p.id === myId() ? ' (YOU)' : '');
      rows.appendChild(row);
    });
    const winner = standings[0];
    let title = winner ? (winner.id === myId() ? 'YOU WIN!' : winner.name + ' WINS!') : 'RACE OVER';
    if (winner && winner.id === myId() && !(race && race._winCounted)) {
      if (race) race._winCounted = true;
      const w = getWins() + 1;
      setWins(w);
      if (w === 3) title = 'YOU WIN! VANTA GT UNLOCKED!';
      if (w === 5) title = 'YOU WIN! SOLARIS GT UNLOCKED!';
      if (world && world.id === 'worldcup' && !cupUnlocked()) { try { localStorage.setItem('fcg_wc_champion', '1'); } catch (e) {} title = 'YOU WIN! WORLD CUP CAR UNLOCKED!'; }
      if (race && race.mode === 'death' && w < 5 && w !== 3) title = 'LAST CAR STANDING!';
    }
    $('resTitle').textContent = title;
    const st = race && race.localStats ? race.localStats() : null;
    const an = $('resAnswers');
    if (an) an.textContent = st && st.asked > 0 ? 'ANSWERS: ' + st.firstTry + ' / ' + st.asked + ' FIRST TRY' : '';
    if (net.isHost || SOLO) { $('btnAgain').style.display = 'block'; $('resWait').style.display = 'none'; }
    else { $('btnAgain').style.display = 'none'; $('resWait').style.display = 'block'; }
    // swap the world for the podium scene (park the race cars out of sight)
    if (race) race.players.forEach(p => { p.group.visible = false; });
    if (world && world.group) world.group.visible = false;
    scene.background = new THREE.Color(0x7B5FC9);
    buildRacePodium(standings, () => {});
    camera.position.set(0, 6.4, 12.5);
    camera.lookAt(0, 0.6, 0);
    show('results');
  }

  function backToLobby() {
    teardownRace();
    show('lobby');
    renderRoster();
  }

  function teardownRace() {
    if (window.FCG_sound && FCG_sound.crowdStop) FCG_sound.crowdStop();
    if (stateTimer) { clearInterval(stateTimer); stateTimer = null; }
    if (race) { race.destroy(); race = null; }
    if (podRace) {
      scene.remove(podRace);
      podRace.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      podRace = null; podConfetti = null;
    }
    scene.background = null;
    if (world && world.group) world.group.visible = true;
    if (podiumG) podiumG.visible = true;
  }

  // ---------- home ----------
  function initHome() {
    $('btnCreate').onclick = () => {
      $('homeErr').textContent = '';
      $('btnCreate').classList.add('disabled');
      $('btnCreate').textContent = 'CREATING…';
      net.host().then(code => {
        players = [{ id: net.id, name: myName(), car: carCfgForNet() }];
        history.replaceState(null, '', '?room=' + code);
        enterLobby();
      }).catch(e => {
        $('homeErr').textContent = 'COULD NOT CREATE ROOM — CHECK YOUR CONNECTION';
      }).finally(() => {
        $('btnCreate').classList.remove('disabled');
        $('btnCreate').textContent = 'CREATE ROOM';
      });
    };
    function doJoin(code) {
      code = String(code || '').trim().toLowerCase();
      if (!/^[a-z0-9]{6}$/.test(code)) { $('homeErr').textContent = 'CODES ARE 6 LETTERS/DIGITS'; return; }
      $('homeErr').textContent = '';
      $('btnJoin').textContent = 'JOINING…';
      net.join(code).then(() => {
        net.send({ t: 'hello', name: myName(), car: carCfgForNet() });
        enterLobby();
      }).catch(e => {
        $('homeErr').textContent = e && e.message === 'room-not-found' ? 'ROOM NOT FOUND — CHECK THE CODE' : 'COULD NOT CONNECT';
      }).finally(() => { $('btnJoin').textContent = 'JOIN ▶'; });
    }
    $('btnJoin').onclick = () => doJoin($('joinCode').value);
    $('btnGarage').onclick = () => { garageFrom = 'home'; $('garageSub').textContent = 'SET UP YOUR RIDE — SAVED ON THIS DEVICE'; show('garage'); };
    $('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') doJoin($('joinCode').value); });
    const pre = Q.get('room');
    if (pre && /^[a-z0-9]{6}$/.test(pre)) $('joinCode').value = pre;
    if (TEST.shot === 'home') setTimeout(pinShot, 400);
  }

  // ---------- go ----------
  function start() {
    if ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || Q.get('touch') === '1') document.body.classList.add('touchon');
    boot();
    FCG_car.loadModels(() => { if (screen === 'garage' || screen === 'lobby') { refreshHero(); if (TEST.shot === 'lobby') { window.__render = () => renderer.render(scene, camera); window.__render(); pinShot(); } } });
    initHome(); initGarage(); initLobby();
    setLaps(parseInt(Q.get('laps') || '3', 10));
    if (SOLO) {
      show('garage');
      $('garageSub').textContent = 'ROOM CODE SOLO · 3 RACERS';
      if (TEST.shot === 'garage') {
        // render the pinned frame only after the GLB models are in
        FCG_car.loadModels(() => {
          if (Q.get('cam') === 'top') { camera.position.set(-2.2, 8.5, 4.2); camera.lookAt(-2.2, 0.6, 0); }
          if (Q.get('cam') === 'front') { camera.position.set(0.6, 2.3, 6.8); camera.lookAt(-2.2, 0.9, 0); }
          refreshHero(); window.__hero = heroCar; window.__render = () => renderer.render(scene, camera); window.__render(); pinShot();
        });
      }
      if (TEST.shot === 'parkview') {
        rebuildWorld('park');
        ['garage', 'home', 'lobby'].forEach(s => { const el = $(s); if (el) el.classList.remove('on'); });
        const pp = world.curve.getPointAt(0.36), pt = world.curve.getTangentAt(0.36);
        const pnx = -pt.z, pnz = pt.x;
        camera.position.set(pp.x + pnx * 46, pp.y + 10, pp.z + pnz * 46);
        camera.lookAt(pp.x, pp.y + 1, pp.z);
        window.__render = () => renderer.render(scene, camera); window.__render(); pinShot();
      }
      if (TEST.shot === 'nightstad') {
        rebuildWorld('night');
        ['garage', 'home', 'lobby'].forEach(s => { const el = $(s); if (el) el.classList.remove('on'); });
        const p0 = world.curve.getPointAt(0.995), p1 = world.curve.getPointAt(0.055);
        camera.position.set(p0.x + 4, p0.y + 6.5, p0.z + 12);
        camera.lookAt(p1.x, p1.y + 1, p1.z);
        window.__render = () => renderer.render(scene, camera); window.__render(); pinShot();
      }
      if (TEST.shot === 'thumb') {
        // side-view track photo for the lobby map picker
        rebuildWorld(Q.get('track') || 'canyon'); if (garageG) garageG.visible = false;
        ['garage', 'home', 'lobby'].forEach(s => { const el = $(s); if (el) el.classList.remove('on'); });
        const pts = world.curve.getPoints(240);
        const box = new THREE.Box3().setFromPoints(pts);
        const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
        const r = Math.max(sz.x, sz.z) * 0.72 + sz.y * 1.4 + 8;
        camera.position.set(ctr.x + r * 0.85, ctr.y + r * 0.62, ctr.z + r * 0.85);
        camera.lookAt(ctr.x, ctr.y, ctr.z);
        window.__render = () => renderer.render(scene, camera);
        if (Q.get('track') === 'kingdom' || Q.get('track') === 'pirate') setTimeout(() => { window.__render(); pinShot(); }, 4500); else { window.__render(); pinShot(); }
      }
      if (TEST.shot === 'falls') {
        camera.position.set(-10, 8, -78); camera.lookAt(9, 9, -34);
        window.__render = () => renderer.render(scene, camera); window.__render(); pinShot();
      }
      if (TEST.shot === 'lobby' && SOLO) {
        // headless capture of the room lobby with the map picker
        onReady();
        window.__shotDone = true;
      }
      if (TEST.auto && TEST.shot !== 'garage') {
        // jump straight into the race for headless captures
        setTimeout(() => beginRace(soloStartMsg()), 50);
        if (TEST.shot) {
          const iv = setInterval(() => {
            if (race) { clearInterval(iv); shotRun(); }
          }, 100);
        }
      }
    } else {
      show('home');
    }
  }

  // ---------- test hooks ----------
  window.FCG = { race: () => race, net: () => net };

  function fmtLap(s) {
    const mm = Math.floor(s / 60), ss = (s - mm * 60).toFixed(1).padStart(4, '0');
    return (mm ? mm + ':' : '') + ss;
  }
  function refreshBestLaps() {
    const el = $('bestLaps');
    if (!el || !window.FCG_TRACKS) return;
    el.innerHTML = '';
    window.FCG_TRACKS.forEach(t => {
      let v = null;
      try { const s = parseFloat(localStorage.getItem('fcg_bestlap_' + t.id) || ''); if (isFinite(s)) v = s; } catch (e) {}
      const d = document.createElement('div');
      d.className = 'bl';
      d.innerHTML = '<div class="t">' + t.name + '</div><div class="v' + (v === null ? ' none' : '') + '">' + (v === null ? '\u2014' : fmtLap(v)) + '</div>';
      el.appendChild(d);
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    // wait briefly for webfonts so canvas textures (banner, tags, numbers) render in the right face
    const fonts = Promise.all([
      document.fonts.load('84px "Archivo Black"'),
      document.fonts.load('700 58px "Space Mono"'),
      document.fonts.load('700 15px "Space Mono"')
    ]).catch(() => {});
    Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(start);
  });
})();
