/* game.js — Flashcard GP race engine: arcade physics, laps, MCQ checkpoints, HUD. */
(function () {
  const MAXF = 34, ACC = 26, BRK = 42, GRIP = 5.2, TURN = 2.35, GRASS_MAX = 8.5;

  function angleLerp(a, b, k) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  }

  class Race {
    // opts: { scene, camera, world, set, order, laps, players, localId, hooks, test }
    constructor(o) {
      this.scene = o.scene; this.camera = o.camera; this.world = o.world;
      this.set = o.set; this.order = o.order; this.laps = o.laps;
      this.localId = o.localId;
      this.hooks = o.hooks || {};
      this.test = o.test || {};
      this.players = [];
      this.raceTime = 0;
      this.phase = 'countdown'; // countdown | running | done
      this.cdLeft = 3.8;
      this.frozen = false;
      this.mcq = null; // { q, cooldownUntil, answered }
      this.smoke = new FCG_car.Smoke(o.scene, 60);
      this.keys = {};
      this.posTick = 0;
      this.elapsed = 0;

      o.players.forEach((p, i) => {
        const car = FCG_car.makeCar(p.car);
        const tag = FCG_car.nameSprite(p.id === this.localId ? 'YOU' : (p.name || 'RACER'),
          '#' + new THREE.Color(p.car.body).getHexString());
        tag.position.set(0, 1.95, 0); car.add(tag);
        this.scene.add(car);
        const pl = {
          id: p.id, name: p.name || 'RACER', kind: p.kind, carCfg: p.car,
          group: car, gridIndex: i,
          pos: new THREE.Vector3(), yaw: 0, speed: 0, vx: 0, vz: 0,
          t: 0, prevT: 0, lap: -1, finished: false, finishTime: 0,
          tx: 0, tz: 0, ty: 0, tyaw: 0, tspeed: 0, hasRemote: false,
          aiPace: p.kind === 'ai' ? 0.82 + (i % 3) * 0.07 : 1.0, aiWait: 0, aiLane: p.kind === 'ai' ? (i % 2 === 0 ? 1.5 : -1.5) : 0
        };
        // grid: two columns behind the line
        const row = Math.floor(i / 2), col = i % 2;
        const gt = ((0.982 - row * 0.011) + 1) % 1;
        const lane = (col === 0 ? 1.7 : -1.7);
        const gp = this.world.curve.getPointAt(gt), gtan = this.world.curve.getTangentAt(gt);
        const nx = -gtan.z, nz = gtan.x;
        pl.pos.set(gp.x + nx * lane, gp.y, gp.z + nz * lane);
        pl.yaw = Math.atan2(gtan.x, gtan.z);
        pl.t = gt; pl.prevT = gt;
        pl.group.rotation.order = 'YXZ';
        pl.group.position.copy(pl.pos); pl.group.rotation.y = pl.yaw;
        this.players.push(pl);
      });
      this.me = this.players.find(p => p.id === this.localId);

      // lap segment pills sized to this race
      const segs = this._el('lapsegs');
      segs.innerHTML = '';
      for (let i = 0; i < this.laps; i++) {
        const s = document.createElement('span');
        s.className = 'seg' + (i === 0 ? ' now' : '');
        segs.appendChild(s);
      }
      this._bindKeys();
      this._buildMinimap();
      this._syncHud();
      this._showCountdown('3');
    }

    // ---------- input ----------
    _bindKeys() {
      this._kd = e => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        this.keys[e.key.toLowerCase()] = true;
      };
      this._ku = e => { this.keys[e.key.toLowerCase()] = false; };
      window.addEventListener('keydown', this._kd);
      window.addEventListener('keyup', this._ku);
    }
    destroy() {
      window.removeEventListener('keydown', this._kd);
      window.removeEventListener('keyup', this._ku);
      this.players.forEach(p => this.scene.remove(p.group));
      this._hideMcq();
      this._el('countdown').style.display = 'none';
    }
    _el(id) { return document.getElementById(id); }

    // ---------- MCQ ----------
    _openMcq() {
      const set = this.set;
      // every lap draws a random question from the pool
      const qi = this.order[(Math.random() * this.order.length) | 0];
      const q = set.questions[qi];
      this.mcq = { q: q, state: 'asking', autoDelay: null, autoWrong: false };
      this.frozen = true;
      this.me.speed = 0; this.me.vx = 0; this.me.vz = 0;
      this._el('dim').style.display = 'block';
      this._el('mcq').style.display = 'block';
      this._el('coolbar').style.display = 'none';
      this._el('mcqkick').textContent = 'CHECKPOINT · LAP ' + this.me.lap + ' DONE · ' + set.title.toUpperCase();
      this._el('mcqq').textContent = q.q;
      this._el('mcqfoot').textContent = 'ANSWER TO KEEP RACING';
      const opts = this._el('opts');
      opts.innerHTML = '';
      const labels = ['A', 'B', 'C', 'D'];
      q.choices.forEach((c, i) => {
        const d = document.createElement('div');
        d.className = 'opt';
        d.innerHTML = '<span class="L">' + labels[i] + '</span>' + c;
        d.onclick = () => this._answer(i, d);
        opts.appendChild(d);
      });
      if (this.test.auto) {
        const wrongFirst = (this.test.wrong || this.test.shot === 'cooldown') && this.me.lap === 0;
        if (this.test.shot !== 'mcq' && this.test.shot !== 'cooldown') {
          this.mcq.autoDelay = 1.1;
          this.mcq.autoWrong = wrongFirst;
        }
      }
    }
    _answer(i, el) {
      if (!this.mcq || this.mcq.state !== 'asking') return;
      const q = this.mcq.q;
      if (i === q.a) {
        this.mcq.state = 'done';
        this.mcq.okDelay = 0.65;
        el.classList.add('ok');
      } else {
        this.mcq.state = 'cooldown';
        this.mcq.coolLeft = 5;
        el.classList.add('no');
        [...this._el('opts').children].forEach((k, j) => { if (j !== i && j !== q.a) k.classList.add('off'); });
        [...this._el('opts').children].forEach(k => k.onclick = null);
        const bar = this._el('coolbar');
        bar.style.display = 'flex';
        this._el('cooltext').textContent = 'WRONG · TRY AGAIN IN 5s';
        this._el('mcqfoot').textContent = 'RIGHT ANSWER SETS YOU OFF AGAIN';
      }
    }
    _hideMcq() {
      this._el('dim').style.display = 'none';
      this._el('mcq').style.display = 'none';
      this.mcq = null;
    }
    _flashGo() {
      const c = this._el('countdown');
      c.textContent = 'GO!';
      c.style.display = 'block';
      setTimeout(() => { if (c.textContent === 'GO!') c.style.display = 'none'; }, 700);
    }
    _showCountdown(txt) {
      const c = this._el('countdown');
      c.textContent = txt; c.style.display = 'block';
    }

    // ---------- net ----------
    applyRemote(id, s) {
      const p = this.players.find(x => x.id === id);
      if (!p || p.kind !== 'remote') return;
      p.tx = s.x; p.tz = s.z; p.ty = s.y || 0; p.tyaw = s.yaw; p.tspeed = s.v || 0;
      p.t = s.t; p.lap = s.lap; p.finished = !!s.f; p.finishTime = s.time || 0;
      p.hasRemote = true;
    }
    localState() {
      const m = this.me;
      return { x: +m.pos.x.toFixed(2), z: +m.pos.z.toFixed(2), y: +m.pos.y.toFixed(2), yaw: +m.yaw.toFixed(3),
               v: +m.speed.toFixed(1), t: +m.t.toFixed(4), lap: m.lap, f: m.finished, time: +m.finishTime.toFixed(2) };
    }
    standings() {
      return this.players.slice().sort((a, b) => {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return (b.lap + b.t) - (a.lap + a.t);
      });
    }

    // ---------- per-frame ----------
    update(dt) {
      dt = Math.min(dt, 0.05);
      this.elapsed += dt;
      this.world.tick(dt, this.elapsed);
      this.smoke.update(dt);

      if (this.phase === 'countdown') {
        this.cdLeft -= dt;
        const n = Math.ceil(this.cdLeft - 0.8);
        if (this.cdLeft <= 0.8) {
          this.phase = 'running';
          this._showCountdown('GO!');
          setTimeout(() => { this._el('countdown').style.display = 'none'; }, 700);
        } else {
          this._showCountdown(String(Math.max(1, n)));
        }
      }

      const running = this.phase === 'running';
      if (running) this.raceTime += dt;

      this.players.forEach(p => {
        if (p.kind === 'remote') this._updateRemote(p, dt);
        else if (p.kind === 'ai' || (p === this.me && this.test.auto) || (p === this.me && p.finished)) this._updateAi(p, dt, running);
        else this._updateLocal(p, dt, running);
        // wheels
        const spin = p.speed * dt / 0.5;
        p.group.userData.wheels.forEach(w => { w.rotation.x += spin; });
        // slope pitch
        const tan = this.world.curve.getTangentAt(p.t);
        const pitch = Math.atan2(tan.y, Math.hypot(tan.x, tan.z) || 1e-6);
        p.group.position.copy(p.pos);
        p.group.rotation.y = p.yaw;
        p.group.rotation.x = -pitch * Math.min(1, Math.abs(p.speed) / 6 + 0.4);
      });

      // MCQ state machine (loop-driven so tests can step deterministically)
      if (this.mcq) {
        const m = this.mcq;
        if (m.state === 'asking' && m.autoDelay != null) {
          m.autoDelay -= dt;
          if (m.autoDelay <= 0) {
            m.autoDelay = null;
            const q = m.q, kids = this._el('opts').children;
            const idx = m.autoWrong ? (q.a + 1) % q.choices.length : q.a;
            m.autoWrong = false;
            this._answer(idx, kids[idx]);
          }
        }
        if (m.state === 'done' && m.okDelay != null) {
          m.okDelay -= dt;
          if (m.okDelay <= 0) {
            this._hideMcq();
            this.frozen = false;
            this.me.speed = 10;
            this._flashGo();
          }
        }
        if (m.state === 'cooldown') {
          m.coolLeft -= dt;
          const left = Math.max(0, m.coolLeft);
          this._el('cooltext').textContent = 'WRONG · TRY AGAIN IN ' + Math.ceil(left) + 's';
          const ring = this._el('coolring');
          if (ring) ring.style.strokeDashoffset = String(100.5 * (1 - left / 5));
          if (left <= 0) {
            m.state = 'asking';
            this._el('coolbar').style.display = 'none';
            const opts = this._el('opts');
            [...opts.children].forEach((k, j) => {
              k.classList.remove('no', 'ok', 'off');
              k.onclick = () => this._answer(j, k);
            });
            this._el('mcqfoot').textContent = 'ANSWER TO KEEP RACING';
            if (this.test.auto && this.test.shot !== 'cooldown') m.autoDelay = 0.6;
          }
        }
      }

      // track progress for the local player
      if (running && this.me) {
        const m = this.me;
        const tr = this.world.tracker.track(m.pos, m.t);
        m.prevT = m.t; m.t = tr.t;
        if (!this.frozen && !m.finished && m.prevT > 0.8 && m.t < 0.2) {
          m.lap++;
          if (m.lap === 0) {
            // rolling over the line at the start: lap 1 begins, no question
          } else if (m.lap >= this.laps) {
            m.finished = true; m.finishTime = this.raceTime;
            if (this.hooks.onFinish) this.hooks.onFinish(m.finishTime);
          } else {
            this._openMcq();
          }
        }
        this._lastLateral = tr.lateral;
      }

      // positions + minimap at 10Hz
      this.posTick += dt;
      if (this.posTick > 0.1) {
        this.posTick = 0;
        this._syncHud();
        this._syncMinimap();
        if (this.hooks.onTick) this.hooks.onTick();
      }

      // chase camera
      if (this.me) {
        const m = this.me;
        const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
        const camT = new THREE.Vector3(m.pos.x - fx * 9.5, m.pos.y + 4.6, m.pos.z - fz * 9.5);
        this.camera.position.lerp(camT, 1 - Math.exp(-6 * dt));
        this.camera.lookAt(m.pos.x + fx * 9, m.pos.y + 1.2, m.pos.z + fz * 9);
      }
    }

    _updateLocal(p, dt, running) {
      if (!running || this.frozen || p.finished) { p.speed *= (1 - 2 * dt); return; }
      const k = this.keys;
      const up = k['w'] || k['arrowup'], down = k['s'] || k['arrowdown'] || k[' '];
      const left = k['a'] || k['arrowleft'], right = k['d'] || k['arrowright'];
      this._drive(p, dt, up, down, (left ? -1 : 0) + (right ? 1 : 0));
    }

    _updateAi(p, dt, running) {
      if (!running || this.frozen && p === this.me) return;
      if (p.aiWait > 0) { p.aiWait -= dt; p.speed *= (1 - 3 * dt); this._roll(p, dt); return; }
      // follow the spline a bit ahead, in our lane
      const la = 0.015 + Math.min(0.02, p.speed * 0.0006);
      const lt = (p.t + la) % 1;
      const cp = this.world.curve.getPointAt(lt), ct = this.world.curve.getTangentAt(lt);
      const ahead = { x: cp.x + (-ct.z) * p.aiLane, z: cp.z + ct.x * p.aiLane };
      const wantYaw = Math.atan2(ahead.x - p.pos.x, ahead.z - p.pos.z);
      let dy = wantYaw - p.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      const steer = Math.max(-1, Math.min(1, -dy * 2.5));
      // slow for curvature coming up
      const t0 = this.world.curve.getTangentAt(p.t), t1 = this.world.curve.getTangentAt((p.t + 0.035) % 1);
      const curveAmt = Math.abs(Math.atan2(t0.x * t1.z - t0.z * t1.x, t0.x * t1.x + t0.z * t1.z));
      const slow = curveAmt > 0.5 ? 0.42 : curveAmt > 0.28 ? 0.6 : curveAmt > 0.14 ? 0.8 : 1;
      const target = p.finished ? 16 : MAXF * p.aiPace * slow;
      this._drive(p, dt, p.speed < target, p.speed > target + 2, steer);
      // AI rivals pause at the line like a question; the local finisher just cruises
      if (p.kind === 'ai' && running) {
        const tr = this.world.tracker.track(p.pos, p.t);
        const oldT = p.t; p.t = tr.t;
        if (oldT > 0.8 && p.t < 0.2) {
          p.lap++;
          if (p.lap === 0) {
            // start line roll-over
          } else if (p.lap >= this.laps && !p.finished) {
            p.finished = true; p.finishTime = this.raceTime + Math.random();
          } else {
            p.aiWait = 1.3 + Math.random() * 0.8;
          }
        }
      }
    }

    _updateRemote(p, dt) {
      if (!p.hasRemote) return;
      const k = 1 - Math.exp(-10 * dt);
      p.pos.x += (p.tx - p.pos.x) * k;
      p.pos.z += (p.tz - p.pos.z) * k;
      p.pos.y += ((p.ty || 0) - p.pos.y) * k;
      p.yaw = angleLerp(p.yaw, p.tyaw, k);
      p.speed += (p.tspeed - p.speed) * k;
    }

    _roll(p, dt) { // keep sliding with current velocity
      p.pos.x += p.vx * dt; p.pos.z += p.vz * dt;
      p.vx *= (1 - 2 * dt); p.vz *= (1 - 2 * dt);
    }

    _drive(p, dt, up, down, steer) {
      if (up) p.speed += ACC * dt * Math.max(0, 1 - p.speed / MAXF);
      else if (down) {
        if (p.speed > 0.5) p.speed -= BRK * dt;
        else p.speed = Math.max(-8, p.speed - 10 * dt);
      } else p.speed -= p.speed * 0.55 * dt;

      const sf = Math.min(1, Math.abs(p.speed) / 8) * (p.speed < 0 ? -1 : 1);
      p.yaw -= steer * TURN * sf * dt * (1 - 0.3 * Math.min(1, Math.abs(p.speed) / MAXF));

      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      const blend = Math.min(1, GRIP * dt);
      p.vx += (fx * p.speed - p.vx) * blend;
      p.vz += (fz * p.speed - p.vz) * blend;
      p.pos.x += p.vx * dt; p.pos.z += p.vz * dt;

      // grass + soft wall + road height
      const tr = this.world.tracker.track(p.pos, p.t);
      const hw = this.world.TRACK_W / 2;
      p.pos.y += (tr.y - p.pos.y) * Math.min(1, 14 * dt);
      if (Math.abs(tr.lateral) > hw + 0.7) {
        if (p.speed > GRASS_MAX) p.speed = Math.max(GRASS_MAX, p.speed - 60 * dt);
        else p.speed = Math.min(p.speed, GRASS_MAX);
        if (Math.abs(tr.lateral) > hw + 3.6) {
          // push back inside
          const nx = (p.pos.x - tr.x) / Math.abs(tr.lateral || 0.001);
          const nz = (p.pos.z - tr.z) / Math.abs(tr.lateral || 0.001);
          p.pos.x = tr.x + nx * (hw + 3.6) * Math.sign(tr.lateral);
          p.pos.z = tr.z + nz * (hw + 3.6) * Math.sign(tr.lateral);
          const dot = p.vx * nx * Math.sign(tr.lateral) + p.vz * nz * Math.sign(tr.lateral);
          if (dot > 0) { p.vx -= nx * dot * 1.4; p.vz -= nz * dot * 1.4; p.speed *= 0.8; }
        }
      }

      // tire-stack obstacles: bump and slow down
      const obs = this.world.obstacles || [];
      for (let oi = 0; oi < obs.length; oi++) {
        const ob = obs[oi];
        const dx = p.pos.x - ob.x, dz = p.pos.z - ob.z;
        const d = Math.hypot(dx, dz), rr = ob.r + 0.9;
        if (d < rr && d > 1e-4) {
          p.pos.x = ob.x + dx / d * rr; p.pos.z = ob.z + dz / d * rr;
          const vn = (p.vx * dx + p.vz * dz) / d;
          if (vn < 0) { p.vx -= dx / d * vn * 1.6; p.vz -= dz / d * vn * 1.6; }
          p.speed *= 0.55;
          this.smoke.emit(p.pos.x, p.pos.y + 0.5, p.pos.z, p.carCfg.smoke || 0xffffff, 1.6);
        }
      }

      // tire smoke: drifting, launch burnouts, speed wisps, off-road dust
      const vlen = Math.hypot(p.vx, p.vz);
      if (vlen > 3) {
        const slip = Math.abs((p.vx * fz - p.vz * fx) / vlen);
        const burnout = up && vlen < 9;
        const sy = p.pos.y + 0.35;
        if (slip > 0.18 || burnout) {
          if (Math.random() < 0.85) {
            this.smoke.emit(p.pos.x - fx * 1.8, sy, p.pos.z - fz * 1.8, p.carCfg.smoke || 0xffffff, 0.8 + slip);
          }
        } else if (vlen > 22 && Math.random() < 0.18) {
          this.smoke.emit(p.pos.x - fx * 2.0, sy, p.pos.z - fz * 2.0, p.carCfg.smoke || 0xffffff, 0.35);
        }
      }
      p.group.userData.steerWheels.forEach(w => { w.rotation.y = -steer * 0.4; });
    }

    // ---------- HUD ----------
    _syncHud() {
      const m = this.me; if (!m) return;
      const lapShow = Math.min(this.laps, Math.max(1, m.lap + 1));
      this._el('lapnum').textContent = 'LAP ' + lapShow + ' / ' + this.laps;
      const segs = this._el('lapsegs').children;
      for (let i = 0; i < segs.length; i++) {
        segs[i].className = 'seg' + (i < m.lap ? ' done' : (i === Math.max(0, m.lap) ? ' now' : ''));
      }
      const order = this.standings();
      const rank = order.indexOf(m) + 1;
      const suf = ['', 'ST', 'ND', 'RD'][rank] || 'TH';
      this._el('posbig').textContent = rank + suf;
      this._el('possub').textContent = 'OF ' + this.players.length;
    }
    _buildMinimap() {
      const mm = this._el('mmsvg');
      let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      const pts = [];
      for (let i = 0; i < 90; i++) {
        const p = this.world.curve.getPointAt(i / 90); pts.push(p);
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
      }
      const sc = 96 / Math.max(maxX - minX, maxZ - minZ);
      this._mmx = x => 16 + (x - minX) * sc;
      this._mmz = z => 16 + (z - minZ) * sc;
      let poly = '';
      pts.push(pts[0]);
      pts.forEach(p => { poly += this._mmx(p.x).toFixed(1) + ',' + this._mmz(p.z).toFixed(1) + ' '; });
      let html = '<polyline points="' + poly + '" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="4" stroke-linejoin="round"/>';
      this.players.forEach(p => {
        const col = '#' + new THREE.Color(p.carCfg.body).getHexString();
        html += '<circle id="mm-' + this._safeId(p.id) + '" cx="0" cy="0" r="' + (p.id === this.localId ? 5 : 3.6) +
          '" fill="' + col + '" stroke="#14171A" stroke-width="1.2"/>';
      });
      mm.innerHTML = html;
    }
    _safeId(id) { return String(id).replace(/[^a-zA-Z0-9]/g, ''); }
    _syncMinimap() {
      this.players.forEach(p => {
        const c = document.getElementById('mm-' + this._safeId(p.id));
        if (c) { c.setAttribute('cx', this._mmx(p.pos.x).toFixed(1)); c.setAttribute('cy', this._mmz(p.pos.z).toFixed(1)); }
      });
    }
  }

  window.FCG_Race = Race;
})();
