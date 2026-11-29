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
      this.mode = o.mode || 'normal';
      if (this.mode === 'death') this.death = { t: 30, mcqT: 25, packT: 4, packs: [], ended: false };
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
      this.touch = { steer: 0, up: false, down: false, hb: false, nitro: false };
      this._wireTouch();
      this.nitro = { left: 0, cd: 0 };
      this._nitroHeld = false;
      this._blasts = [];
      this._camJolt = 0;
      this.mines = [];
      this.seed = (o.seed || 1) >>> 0;
      this._buildMines();
      this.posTick = 0;
      this.elapsed = 0;
      this.streak = 0;            // consecutive first-try correct answers
      this.asked = 0;             // questions answered this race
      this.firstTry = 0;          // of those, correct on the first attempt
      this._lastRank = 0;
      // race commentary: ~3s contextual callouts (leader, chasers, laps, hype)
      this.comm = { t: 4.5, last: '', hide: 0, laps: {}, leader: null, hype: 0 };
      this._lastCdShown = '';
      this._fx = new URLSearchParams(location.search).get('fx') || '';
      this._fxFired = false;
      this._fov = 55;
      this._fxcanvas = this._el('speedfx');
      this._fxctx = this._fxcanvas ? this._fxcanvas.getContext('2d') : null;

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
          tx: 0, tz: 0, ty: 0, tyaw: 0, tspeed: 0, hasRemote: false, startBoost: 0,
          aiPace: p.kind === 'ai' ? 0.82 + (i % 3) * 0.07 : 1.0, aiWait: 0, aiLane: p.kind === 'ai' ? (i % 2 === 0 ? 1.5 : -1.5) : 0
        };
        // grid: two columns behind the line
        const row = Math.floor(i / 2), col = i % 2;
        // even-the-start: back rows get a small opening boost, one beat per row back
        pl.startBoost = row * 1.5;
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
      window.__race = this; // test hook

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
        // answer the MCQ with number keys 1-4 (kids can keep one hand on WASD)
        if (this.mcq && this.mcq.state === 'asking' && ['1', '2', '3', '4'].includes(e.key)) {
          const i = +e.key - 1, kids = this._el('opts').children;
          if (i < this.mcq.q.choices.length && kids[i]) this._answer(i, kids[i]);
        }
      };
      this._ku = e => { this.keys[e.key.toLowerCase()] = false; };
      window.addEventListener('keydown', this._kd);
      window.addEventListener('keyup', this._ku);
    }
    destroy() {
      window.removeEventListener('keydown', this._kd);
      window.removeEventListener('keyup', this._ku);
      this.mines.forEach(m => this.scene.remove(m.mesh));
      this.mines = [];
      this.players.forEach(p => this.scene.remove(p.group));
      this._hideMcq();
      this._el('countdown').style.display = 'none';
    }
    _el(id) { return document.getElementById(id); }

    // ---------- MCQ ----------
    _openMcq() {
      const set = this.set;
      // every lap draws a random question from the pool
      // walk the host-seeded shuffled order so questions never repeat in a race
      // (reshuffle only when the whole pool has been used)
      if (this._qi === undefined || this._qi >= this.order.length) this._qi = 0;
      const qi = this.order[this._qi++];
      const q = set.questions[qi];
      this.mcq = { q: q, state: 'asking', autoDelay: null, autoWrong: false };
      this.frozen = true;
      this.me.speed = 0; this.me.vx = 0; this.me.vz = 0;
      this._el('dim').style.display = 'block';
      this._el('mcq').style.display = 'block';
      this._el('coolbar').style.display = 'none';
      this._el('mcqkick').textContent = 'CHECKPOINT · LAP ' + this.me.lap + ' DONE · ' + set.title.toUpperCase();
      this._el('mcqq').textContent = q.q;
      this._el('mcqfoot').textContent = 'PRESS 1-4 OR CLICK AN ANSWER';
      const opts = this._el('opts');
      opts.innerHTML = '';
      const labels = ['1', '2', '3', '4'];
      q.choices.forEach((c, i) => {
        const d = document.createElement('div');
        d.className = 'opt';
        d.innerHTML = '<span class="L">' + labels[i] + '</span>' + c;
        d.onclick = () => this._answer(i, d);
        opts.appendChild(d);
      });
      if (this.test.auto) {
        const wrongFirst = (this.test.wrong || this.test.shot === 'cooldown') && this.me.lap === 0;
        if (this.test.shot !== 'mcq' && this.test.shot !== 'cooldown' && this.test.shot !== 'pit') {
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
        this.asked++;
        if (!this.mcq.tried) { this.firstTry++; this.streak++; }
        else this.streak = 0;
        if (window.FCG_sound) FCG_sound.correct(this.streak);
        if (window.FCG_sound && FCG_sound.crowdCheer) FCG_sound.crowdCheer(this.streak >= 3);
        if (this.streak >= 2) this._banner('STREAK x' + this.streak + '!', 'small');
        if (this.streak === 3) this._say('streak');
      } else {
        this.mcq.tried = true;
        this.streak = 0;
        if (window.FCG_sound) FCG_sound.wrong(); this._say('wrong');
        this.mcq.state = 'cooldown';
        this.mcq.coolLeft = 3;
        el.classList.add('no');
        [...this._el('opts').children].forEach((k, j) => { if (j !== i && j !== q.a) k.classList.add('off'); });
        [...this._el('opts').children].forEach(k => k.onclick = null);
        const bar = this._el('coolbar');
        bar.style.display = 'flex';
        this._el('cooltext').textContent = 'WRONG · TRY AGAIN IN 3s';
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
    _showCountdown(txt, death) {
      const c = this._el('countdown');
      c.className = death ? 'deathcd' : '';
      c.textContent = txt; c.style.display = 'block';
    }
    _hideCountdown() {
      const c = this._el('countdown');
      c.style.display = 'none'; c.className = '';
    }
    _banner(txt, size) {
      let b = this._el('fxbanner');
      if (!b) return;
      b.textContent = txt;
      b.className = 'fxb ' + (size || 'small');
      b.style.display = 'block';
      // restart the pop animation
      b.style.animation = 'none';
      void b.offsetWidth;
      b.style.animation = '';
      clearTimeout(this._bannerT);
      if (!this.test.shot) this._bannerT = setTimeout(() => { b.style.display = 'none'; }, size === 'big' ? 1900 : 1300);
    }
    localStats() {
      return { asked: this.asked, firstTry: this.firstTry, finished: this.me ? this.me.finished : false };
    }

    // ---------- net ----------
    applyRemote(id, s) {
      const p = this.players.find(x => x.id === id);
      if (!p || p.kind !== 'remote') return;
      p.tx = s.x; p.tz = s.z; p.ty = s.y || 0; p.tyaw = s.yaw; p.tspeed = s.v || 0;
      p.t = s.t; p.lap = s.lap; p.finished = !!s.f; p.finishTime = s.time || 0;
      p.nitroOn = !!s.nb; p.bl = s.bl || 0;
      p.hasRemote = true;
    }
    localState() {
      const m = this.me;
      return { x: +m.pos.x.toFixed(2), z: +m.pos.z.toFixed(2), y: +m.pos.y.toFixed(2), yaw: +m.yaw.toFixed(3),
               v: +m.speed.toFixed(1), t: +m.t.toFixed(4), lap: m.lap, f: m.finished, time: +m.finishTime.toFixed(2),
               nb: (this.nitro.left > 0 ? 1 : 0), bl: m.blastN || 0 };
    }
    // ---------- race commentary ----------
    // Fixed, name-free commentary line set. Every spoken line has a stable id so a
    // recorded studio clip (voice/<id>.mp3) can play instead of the browser voice.
    static LINES() {
      return {
        start: 'LIGHTS OUT, AND AWAY WE GO!',
        wrong: 'OH! THAT IS A COSTLY MISTAKE!',
        streak: 'THREE IN A ROW, ON FIRE!',
        finish: 'CHEQUERED FLAG! WHAT A DRIVE!',
        final_lap: 'FINAL LAP!',
        lap2: 'LAP TWO!', lap3: 'LAP THREE!', lap4: 'LAP FOUR!', lap5: 'LAP FIVE!',
        lead1: 'THE LEAD CHANGES HANDS!', lead2: 'A NEW LEADER OUT FRONT!', lead3: 'WE HAVE A NEW LEADER!',
        battle1: 'WHEEL TO WHEEL AT THE FRONT!', battle2: 'THIS ONE IS TOO CLOSE TO CALL!', battle3: 'THEY ARE RIGHT ON EACH OTHER!',
        hype1: 'WHAT A RACE OUT THERE!', hype2: 'THESE DRIVERS ARE FLYING!', hype3: 'THE CROWD IS ON ITS FEET!',
        hype4: 'WHO IS GOING TO TAKE THIS ONE?', hype5: 'EVERY ANSWER COUNTS NOW!', hype6: 'THE PACE IS ELECTRIC OUT THERE!',
        boost: 'BOOST PACK! FIVE SECONDS OF SPEED!',
        ko: 'ELIMINATION! A CAR IS OUT!',
        out_me: 'OH NO! YOU ARE OUT OF THE RACE!',
        last: 'UNBELIEVABLE! THE LAST CAR STANDING!'
      };
    }
    _say(id) {
      const text = (FCG_Race.LINES())[id];
      if (!text || id === this.comm.last) return;
      this.comm.last = id;
      const el = this._el('commentary');
      if (el) { el.textContent = text; el.classList.add('on'); this.comm.hide = 3.0; }
      if (window.FCG_sound) {
        if (FCG_sound.commentClip) FCG_sound.commentClip(id, text);
        else if (FCG_sound.comment) FCG_sound.comment(text);
      }
    }
    _tickCommentary(dt) {
      if (this.comm.hide > 0) {
        this.comm.hide -= dt;
        if (this.comm.hide <= 0) { const el = this._el('commentary'); if (el) el.classList.remove('on'); }
      }
      if (this.phase !== 'running' || this.frozen) return;
      this.comm.t -= dt;
      if (this.comm.t > 0) return;
      this.comm.t = 3.0 + Math.random() * 0.6;
      const st = this.standings();
      if (!st.length) return;
      const lead = st[0];
      // 1. lap calls for the local player (lap 2 onward)
      const me = this.me;
      if (me && !me.finished) {
        const seen = this.comm.laps[me.id] || 1;
        const cur = Math.max(1, me.lap + 1);
        if (cur > seen) {
          this.comm.laps[me.id] = cur;
          if (cur >= this.laps && this.mode !== 'death') { this._say('final_lap'); return; }
          if (cur >= 2 && this.mode !== 'death') { this._say('lap' + Math.min(5, cur)); return; }
        }
      }
      // 2. leader change (rotating phrasing)
      if (this.comm.leader && lead.id !== this.comm.leader && !lead.finished) {
        this.comm.leader = lead.id;
        this._say('lead' + (1 + (this.comm.leadN = (this.comm.leadN || 0) + 1) % 3));
        return;
      }
      this.comm.leader = lead.id;
      // 3. tight battle at the front (rotating phrasing)
      if (st.length > 1 && !st[1].finished) {
        const gap = (lead.lap + lead.t) - (st[1].lap + st[1].t);
        if (gap < 0.012) { this._say('battle' + (1 + (this.comm.battleN = (this.comm.battleN || 0) + 1) % 3)); return; }
      }
      // 4. hype rotation
      this._say('hype' + (1 + (this.comm.hype = (this.comm.hype || 0) + 1) % 6));
    }

    standings() {
      if (this.mode === 'death') {
        return this.players.slice().sort((a, b) => {
          if (a.out && b.out) return b.deathTime - a.deathTime;
          if (a.out) return 1;
          if (b.out) return -1;
          return (b.lap + b.t) - (a.lap + a.t);
        });
      }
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
          if (window.FCG_sound) FCG_sound.countGo(); this._say('start');
          if (this.world.startLights) { this.world.startLights.go(); setTimeout(() => { if (this.world.startLights) this.world.startLights.hide(); }, 900); }
          setTimeout(() => { const c = this._el('countdown'); if (!c.classList.contains('deathcd')) c.style.display = 'none'; }, 700);
        } else {
          const nn = String(Math.max(1, n));
          this._showCountdown(nn);
          if (nn !== this._lastCdShown) {
            this._lastCdShown = nn; if (window.FCG_sound) FCG_sound.countTick();
            if (this.world.startLights) this.world.startLights.set(nn === '3' ? 2 : nn === '2' ? 4 : 5);
          }
        }
      }

      const running = this.phase === 'running';
      if (running) this.raceTime += dt;
      this._tickCommentary(dt);
      if (running && this.mode === 'death') this._tickDeath(dt);

      if (this.nitro.left > 0) {
        this.nitro.left = Math.max(0, this.nitro.left - dt);
        if (this.nitro.left === 0) this.nitro.cd = 5;
      } else if (this.nitro.cd > 0) this.nitro.cd = Math.max(0, this.nitro.cd - dt);
      this._nitroHud();
      // finish fireworks: bright shell bursts over the track ahead
      if (this._fireworks > 0) {
        this._fireworks -= dt;
        const m = this.me;
        if (m) {
          const fwcols = [0xFF5A6E, 0xFFD23F, 0x5EE6AC, 0x7EC8FF, 0xC98FFF, 0xFFFFFF];
          if (Math.random() < 0.16) {
            const fxw = Math.sin(m.yaw), fzw = Math.cos(m.yaw);
            const d = 6 + Math.random() * 12, s2 = (Math.random() - 0.5) * 14;
            const bx = m.pos.x + fxw * d + fzw * s2, by = m.pos.y + 4 + Math.random() * 5, bz = m.pos.z + fzw * d - fxw * s2;
            const col = fwcols[(Math.random() * fwcols.length) | 0];
            for (let k = 0; k < 8; k++) {
              this.smoke.emit(bx + (Math.random() - 0.5) * 3.2, by + (Math.random() - 0.5) * 3.2, bz + (Math.random() - 0.5) * 3.2, k === 0 ? 0xFFFFFF : col, 0.9 + Math.random() * 0.5, 0.9);
            }
          }
        }
      }
      this._tickBlasts(dt);
      if (this._camJolt > 0) this._camJolt = Math.max(0, this._camJolt - dt * 1.6);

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
        if (running && p.kind !== 'remote') this._mineCheck(p);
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
            this.me.boost = 1.4 + 0.4 * Math.min(this.streak, 3);
            this.me.speed = 12;
            this._flashGo();
            this._banner(this.streak >= 3 ? 'MEGA BOOST!' : 'BOOST!', 'small');
            if (window.FCG_sound) FCG_sound.boost();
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
            this._el('mcqfoot').textContent = 'PRESS 1-4 OR CLICK AN ANSWER';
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
          // best-lap tracking (per track, persisted in localStorage)
          if (this._lastLapAt !== undefined && this.mode !== 'death') {
            const lt = this.raceTime - this._lastLapAt;
            if (lt > 5) {
              this.bestLap = Math.min(this.bestLap || 1e9, lt);
              try {
                const k = 'fcg_bestlap_' + this.world.id;
                const cur = parseFloat(localStorage.getItem(k) || '1e9');
                if (lt < cur) localStorage.setItem(k, String(lt));
              } catch (e) {}
            }
          }
          this._lastLapAt = this.raceTime;
          if (m.lap === 0) {
            // rolling over the line at the start: lap 1 begins, no question
          } else if (this.mode === 'death') {
            // death mode: laps only measure progress; no finish, no lap-line question
          } else if (m.lap >= this.laps) {
            m.finished = true; m.finishTime = this.raceTime;
            this._fireworks = 3.4; // celebratory sky bursts over the finish
            if (window.FCG_sound) { FCG_sound.fanfare(); if (FCG_sound.crowdCheer) FCG_sound.crowdCheer(true); } this._say('finish');
            if (this.hooks.onFinish) this.hooks.onFinish(m.finishTime);
          } else {
            if (m.lap === this.laps - 1) { this._banner('FINAL LAP!', 'big'); if (window.FCG_sound) FCG_sound.lap(); this._say('final_lap'); }
            else if (window.FCG_sound) FCG_sound.lap();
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

      // chase camera: speed FOV kick, turn roll, off-road shake
      if (this.me) {
        const m = this.me;
        const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
        const camT = new THREE.Vector3(m.pos.x - fx * 9.5, m.pos.y + 4.6, m.pos.z - fz * 9.5);
        this.camera.position.lerp(camT, 1 - Math.exp(-6 * dt));
        this.camera.lookAt(m.pos.x + fx * 9, m.pos.y + 1.2, m.pos.z + fz * 9);
        const sr = Math.max(0, Math.min(1.4, m.speed / MAXF));
        const boostK = m.boost > 0 ? 1 : 0;
        const wantFov = 55 + 10 * Math.min(1, sr) + 7 * boostK;
        if (Math.abs(wantFov - this._fov) > 0.05) {
          this._fov += (wantFov - this._fov) * Math.min(1, 5 * dt);
          this.camera.fov = this._fov;
          this.camera.updateProjectionMatrix();
        }
        const vl = Math.hypot(m.vx, m.vz);
        const slipNow = vl > 3 ? Math.abs((m.vx * fz - m.vz * fx) / vl) : 0;
        this._camRoll = (this._camRoll || 0) + ((-slipNow * 0.05 * Math.sign((m.vx * fz - m.vz * fx) || 1)) - (this._camRoll || 0)) * Math.min(1, 6 * dt);
        this.camera.rotateZ(this._camRoll);
        if (this._offRoad && m.speed > 6) {
          this.camera.position.x += (Math.random() - 0.5) * 0.09;
          this.camera.position.y += (Math.random() - 0.5) * 0.07;
        }
        if (this._camJolt > 0) {
          this.camera.position.x += (Math.random() - 0.5) * 0.5 * this._camJolt;
          this.camera.position.y += (Math.random() - 0.5) * 0.4 * this._camJolt;
        }
        // engine + screech follow the local car
        if (window.FCG_sound) {
          const driftAmt = Math.max(0, (slipNow - 0.2) * 2.4) * Math.min(1, vl / 14);
          FCG_sound.engineTick(sr, (this.keys['w'] || this.keys['arrowup']) && !this.frozen && this.phase === 'running' ? 1 : 0, this.phase === 'running' ? driftAmt : 0);
        }
      }

      // speed lines: white streaks rushing in from the edges at high speed
      if (this._fxctx && this.me) {
        const cv = this._fxcanvas, cx = this._fxctx;
        if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
        cx.clearRect(0, 0, cv.width, cv.height);
        const m = this.me;
        const sr = Math.max(0, Math.min(1.35, m.speed / MAXF));
        const k = Math.max(0, (sr - 0.62) / 0.5) + (m.boost > 0 ? 0.35 : 0);
        if (k > 0.02) {
          const w = cv.width, h = cv.height, cxx = w / 2, cyy = h / 2;
          cx.strokeStyle = 'rgba(255,255,255,' + Math.min(0.5, 0.34 * k).toFixed(3) + ')';
          cx.lineWidth = 2.5;
          cx.lineCap = 'round';
          const n = Math.floor(14 * k);
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + (this.elapsed * 0.7);
            const r0 = Math.max(w, h) * (0.52 + ((i * 37) % 10) / 40);
            const r1 = r0 - (30 + 90 * k) * (0.6 + ((i * 53) % 10) / 22);
            cx.beginPath();
            cx.moveTo(cxx + Math.cos(a) * r0, cyy + Math.sin(a) * r0);
            cx.lineTo(cxx + Math.cos(a) * r1, cyy + Math.sin(a) * r1);
            cx.stroke();
          }
        }
      }

      // test fx hooks for screenshot verification
      if (this._fx && !this._fxFired && this.phase === 'running' && this.elapsed > 8.2) {
        this._fxFired = true;
        if (this._fx === 'boost') { this.me.boost = 6; this._banner('BOOST!', 'small'); if (window.FCG_sound) FCG_sound.boost(); }
        if (this._fx === 'nitro') { this.nitro.left = 6; this._banner('NITRO!', 'small'); }
        if (this._fx === 'nitrocd') { this.nitro.cd = 3.6; }
        if (this._fx === 'finallap') this._banner('FINAL LAP!', 'big');
        if (this._fx === 'fw') this._fireworks = 5;
        if (this._fx === 'streak') this._banner('STREAK x3!', 'small');
      }
    }

    _wireTouch() {
      const wheel = document.getElementById('wheel');
      const t = this.touch;
      if (wheel) {
        let pid = null;
        const MAX = 120; // degrees of wheel turn each way
        const apply = (a, snap) => {
          wheel.style.transition = snap ? 'transform .18s ease-out' : 'none';
          wheel.style.transform = 'rotate(' + a + 'deg)';
          t.steer = a / MAX;
        };
        const fromEvent = e => {
          const r = wheel.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          return Math.max(-MAX, Math.min(MAX, dx / (r.width / 2) * MAX));
        };
        wheel.addEventListener('pointerdown', e => {
          pid = e.pointerId; wheel.setPointerCapture(pid);
          apply(fromEvent(e)); e.preventDefault();
        });
        wheel.addEventListener('pointermove', e => {
          if (e.pointerId !== pid) return;
          apply(fromEvent(e)); e.preventDefault();
        });
        const end = e => { if (e.pointerId === pid) { pid = null; apply(0, true); } };
        wheel.addEventListener('pointerup', end);
        wheel.addEventListener('pointercancel', end);
      }
      const pedal = (id, flag) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('pointerdown', e => { t[flag] = true; try { el.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, () => { t[flag] = false; }));
      };
      pedal('btnGas', 'up'); pedal('btnBrake', 'down'); pedal('btnDrift', 'hb'); pedal('btnNitro', 'nitro');
    }

    _updateLocal(p, dt, running) {
      if (p.out) { p.speed *= Math.max(0, 1 - dt * 4); return; }
      if (p.stuck > 0) { p.stuck -= dt; p.speed = 0; p.vx = p.vz = 0; if (Math.random() < 0.25) this.smoke.emit(p.pos.x, p.pos.y + 0.9, p.pos.z, 0x555555, 0.55); return; }
      if (!running || this.frozen || p.finished) { p.speed *= (1 - 2 * dt); return; }
      const k = this.keys, t = this.touch || { steer: 0 };
      const up = k['w'] || k['arrowup'] || t.up, down = k['s'] || k['arrowdown'] || t.down, hb = !!k[' '] || t.hb;
      const left = k['a'] || k['arrowleft'], right = k['d'] || k['arrowright'];
      let steer = (left ? -1 : 0) + (right ? 1 : 0);
      if (t.steer) steer = t.steer;
      const nk = !!(k['shift'] || k['n'] || t.nitro);
      if (nk && !this._nitroHeld && this.nitro.cd <= 0 && this.nitro.left <= 0) {
        this.nitro.left = 2;
        this._banner('NITRO!', 'small');
        if (window.FCG_sound) FCG_sound.boost();
      }
      this._nitroHeld = nk;
      this._drive(p, dt, up, down, steer, hb);
    }

    _updateAi(p, dt, running) {
      if (p.stuck > 0) { p.stuck -= dt; p.speed = 0; p.vx = p.vz = 0; return; }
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
      let steer = Math.max(-1, Math.min(1, -dy * 2.5));
      if (this.test.shot === 'wallride' && p === this.me) steer = 1; // test hook: ride the right barrier
      // slow for curvature coming up
      const t0 = this.world.curve.getTangentAt(p.t), t1 = this.world.curve.getTangentAt((p.t + 0.035) % 1);
      const curveAmt = Math.abs(Math.atan2(t0.x * t1.z - t0.z * t1.x, t0.x * t1.x + t0.z * t1.z));
      const slow = curveAmt > 0.5 ? 0.42 : curveAmt > 0.28 ? 0.6 : curveAmt > 0.14 ? 0.8 : 1;
      const target = p.finished ? 16 : MAXF * p.aiPace * slow;
      this._drive(p, dt, p.speed < target, p.speed > target + 2, steer);
      // AI rivals pause at the line like a question; the local finisher just cruises
      if (p.kind === 'ai' && running && !p.out) {
        const tr = this.world.tracker.track(p.pos, p.t);
        const oldT = p.t; p.t = tr.t;
        if (oldT > 0.8 && p.t < 0.2) {
          p.lap++;
          if (p.lap === 0) {
            // start line roll-over
          } else if (this.mode === 'death') {
            // death mode: keep racing, no lap pause
          } else if (p.lap >= this.laps && !p.finished) {
            p.finished = true; p.finishTime = this.raceTime + Math.random();
          } else {
            p.aiWait = 1.3 + Math.random() * 0.8;
          }
        }
      }
    }

    // ---------- mines ----------
    _minePositions() {
      // deterministic from track + race seed: same mines for every player
      let h = 2166136261;
        const str = (this.world.id || 'track') + ':' + this.seed;
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      let a = h >>> 0;
      const rnd = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      if (this.test.shot === 'minehit' || this.test.shot === 'minefree' || this.test.minevid) {
        // test layout: one guaranteed mine in the auto-driver's lane on the first straight
        return [[0.055, 0], [0.3, -1.8], [0.55, 1.9], [0.8, -1.2]];
      }
      const N = 7, out = [];
      for (let i = 0; i < N; i++) {
        const t = 0.07 + ((i + 0.15 + rnd() * 0.7) / N) * 0.86;
        const lane = (rnd() < 0.5 ? -1 : 1) * (1.2 + rnd() * 1.4); // middle of one lane
        out.push([t, lane]);
      }
      return out;
    }

    _buildMines() {
      if (!this.world || !this.world.curve) return;
      const W = this.world.TRACK_W / 2;
      this._minePositions().forEach(([t, lat]) => {
        if (Math.abs(lat) > W - 0.9) return;
        const p = this.world.curve.getPointAt(t), tan = this.world.curve.getTangentAt(t);
        const nx = -tan.z, nz = tan.x;
        const x = p.x + nx * lat, z = p.z + nz * lat;
        const g = new THREE.Group();
        g.userData.mine = true;
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.72, 0.22, 10),
          new THREE.MeshStandardMaterial({ color: 0x2A2D34, flatShading: true }));
        disc.position.y = 0.11; g.add(disc);
        const night = this.world.id === 'night';
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 8, 6),
          new THREE.MeshStandardMaterial({
            color: 0xE23B3B, flatShading: true,
            emissive: 0xFF2222, emissiveIntensity: night ? 0.9 : 0.12 }));
        dome.position.y = 0.28; g.add(dome);
        if (night) {
          // soft red glow halo so mines read in the dark
          const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 64;
          const c2 = cv2.getContext('2d');
          const gr = c2.createRadialGradient(32, 32, 2, 32, 32, 30);
          gr.addColorStop(0, 'rgba(255,70,70,0.85)');
          gr.addColorStop(1, 'rgba(255,70,70,0)');
          c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64);
          const glow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: new THREE.CanvasTexture(cv2), blending: THREE.AdditiveBlending, depthWrite: false }));
          glow.scale.set(1.6, 1.6, 1); glow.position.y = 0.35;
          g.add(glow);
        }
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.62, 0.045, 6, 14),
          new THREE.MeshStandardMaterial({ color: 0x14171A, flatShading: true }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; g.add(ring);
        const tr = this.world.tracker.track(new THREE.Vector3(x, p.y, z), t);
        g.position.set(x, tr.y, z);
        this.scene.add(g);
        this.mines.push({ x: x, y: tr.y, z: z, mesh: g, gone: false });
      });
    }

    _mineCheck(p) {
      if (p.stuck > 0 || p.finished || !this.mines.length) return;
      if (!p.mineSet) p.mineSet = new Set();
      for (let i = 0; i < this.mines.length; i++) {
        const m = this.mines[i];
        if (m.gone || p.mineSet.has(i)) continue;
        const dx = p.pos.x - m.x, dz = p.pos.z - m.z;
        if (dx * dx + dz * dz < 1.25) { this._mineHit(p, m, i); break; }
      }
    }

    _mineHit(p, m, i) {
      p.mineSet.add(i);
      m.gone = true; m.mesh.visible = false;
      p.stuck = 2; p.speed = 0; p.vx = 0; p.vz = 0;
      p.blastN = (p.blastN || 0) + 1;
      this._blast(m.x, m.y + 0.2, m.z);
      this._crack(p);
      if (p === this.me) {
        this._banner('MINE HIT!', 'small');
        this._camJolt = 0.8;
        if (window.FCG_sound) FCG_sound.blast();
      }
    }

    _blast(x, y, z) {
      const flash = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xFFD23B, transparent: true, opacity: 0.95 }));
      flash.position.set(x, y + 1.0, z);
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xFF6B2C, transparent: true, opacity: 0.95 }));
      core.position.set(x, y + 0.8, z);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.5, 0.12, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xFFE9A8, transparent: true, opacity: 0.8 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, y + 0.35, z);
      this.scene.add(flash); this.scene.add(core); this.scene.add(ring);
      this._blasts.push({ flash: flash, core: core, ring: ring, age: 0 });
      for (let i = 0; i < 7; i++) this.smoke.emit(x, y + 0.5, z, i < 3 ? 0xFF8A3C : 0x4A4A4A, 1.1);
    }

    _tickBlasts(dt) {
      for (let i = this._blasts.length - 1; i >= 0; i--) {
        const b = this._blasts[i];
        b.age += dt;
        const k = b.age / 0.7;
        if (k >= 1) {
          this.scene.remove(b.flash); this.scene.remove(b.core); this.scene.remove(b.ring);
          b.flash.geometry.dispose(); b.core.geometry.dispose(); b.ring.geometry.dispose();
          this._blasts.splice(i, 1);
          continue;
        }
        b.flash.scale.setScalar(0.8 + k * 5.0);
        b.flash.material.opacity = Math.min(1, 1.15 * (1 - k * 0.75));
        b.core.scale.setScalar(0.4 + k * 2.6);
        b.core.material.opacity = 0.95 * (1 - k * 0.8);
        b.ring.scale.setScalar(0.4 + k * 7);
        b.ring.material.opacity = 0.8 * (1 - k);
      }
    }

    _crack(p) {
      if (p.cracked) return;
      p.cracked = true;
      const cv = document.createElement('canvas');
      cv.width = cv.height = 128;
      const cx = cv.getContext('2d');
      cx.strokeStyle = 'rgba(20,23,26,0.9)';
      cx.lineWidth = 3;
      const jag = (x0, y0, x1, y1, n) => {
        cx.beginPath(); cx.moveTo(x0, y0);
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          cx.lineTo(x0 + (x1 - x0) * t + (Math.random() - 0.5) * 18, y0 + (y1 - y0) * t + (Math.random() - 0.5) * 18);
        }
        cx.stroke();
      };
      jag(64, 10, 64, 118, 6); jag(64, 50, 14, 90, 4); jag(64, 50, 114, 90, 4); jag(64, 30, 30, 8, 3); jag(64, 80, 100, 120, 3);
      const tex = new THREE.CanvasTexture(cv);
      const pl = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      pl.rotation.x = -Math.PI / 2 + 0.12;
      pl.position.set(0, 1.02, 0.9);
      p.group.add(pl);
    }

    _nitroHud() {
      const el = this._el('nitroPill');
      const btn = this._el('btnNitro');
      if (this.nitro.left > 0) {
        if (el) { el.textContent = 'NITRO!!'; el.className = 'on'; }
        if (btn) { btn.textContent = 'NITRO!'; btn.classList.remove('cd'); }
      } else if (this.nitro.cd > 0) {
        const s = Math.ceil(this.nitro.cd) + 's';
        if (el) { el.textContent = 'NITRO · ' + s; el.className = 'cd'; }
        if (btn) { btn.textContent = s; btn.classList.add('cd'); }
      } else {
        if (el) { el.textContent = 'NITRO READY · SHIFT'; el.className = ''; }
        if (btn) { btn.textContent = 'NITRO'; btn.classList.remove('cd'); }
      }
    }

    _updateRemote(p, dt) {
      if (!p.hasRemote) return;
      if (p.blSeen == null) p.blSeen = 0;
      if ((p.bl || 0) > p.blSeen) {
        p.blSeen = p.bl;
        this._blast(p.pos.x, p.pos.y + 0.2, p.pos.z);
        this._crack(p);
      }
      if (p.nitroOn && Math.random() < 0.55) {
        const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
        this.smoke.emit(p.pos.x - fx * 2.2, p.pos.y + 0.35, p.pos.z - fz * 2.2, 0x7EC8FF, 0.5);
        this.smoke.emit(p.pos.x - fx * 1.9, p.pos.y + 0.3, p.pos.z - fz * 1.9, 0xFFB347, 0.4);
      }
      if (p.carCfg && p.carCfg.model === 'vanta' && p.speed > 16 && Math.random() < 0.5) {
        const fx2 = Math.sin(p.yaw), fz2 = Math.cos(p.yaw);
        this.smoke.emit(p.pos.x - fx2 * 2.45 + fz2 * 0.45, p.pos.y + 0.4, p.pos.z - fz2 * 2.45 - fx2 * 0.45, 0xFF7A2A, 0.1, 0.3);
        this.smoke.emit(p.pos.x - fx2 * 2.45 - fz2 * 0.45, p.pos.y + 0.4, p.pos.z - fz2 * 2.45 + fx2 * 0.45, Math.random() < 0.3 ? 0x4DF3FF : 0xFFB347, 0.1, 0.3);
      }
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

    _drive(p, dt, up, down, steer, hb) {
      if (p.boost == null) p.boost = 0;
      if (p.boost > 0) p.boost -= dt;
      const nitro = p === this.me && this.nitro && this.nitro.left > 0;
      const boosting = p.boost > 0 || nitro;
      if (p.startBoost == null) p.startBoost = 0;
      if (p.startBoost > 0) p.startBoost -= dt;
      const sb = p.startBoost > 0 ? 1 : 0; // subtle opening rubber-band for back rows
      const maxF = nitro ? MAXF * 1.5 : (boosting ? MAXF * 1.32 : MAXF * (1 + 0.1 * sb));
      const acc = nitro ? ACC * 2.3 : (boosting ? ACC * 1.8 : ACC * (1.35 - 0.35 * Math.min(1, p.speed / MAXF)) * (1 + 0.5 * sb));
      if (up || boosting) p.speed += acc * dt * Math.max(0, 1 - p.speed / maxF);
      else if (down) {
        if (p.speed > 0.5) p.speed -= BRK * dt;
        else p.speed = Math.max(-8, p.speed - 10 * dt);
      } else p.speed -= p.speed * 0.55 * dt;
      if (hb && p.speed > 0.5) p.speed = Math.max(0, p.speed - 16 * dt);

      const sf = Math.min(1, Math.abs(p.speed) / 8) * (p.speed < 0 ? -1 : 1);
      p.yaw -= steer * TURN * (hb ? 1.5 : 1) * sf * dt * (1 - 0.3 * Math.min(1, Math.abs(p.speed) / maxF));

      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      const blend = Math.min(1, (hb ? 1.5 : GRIP) * dt);
      p.vx += (fx * p.speed - p.vx) * blend;
      p.vz += (fz * p.speed - p.vz) * blend;
      p.pos.x += p.vx * dt; p.pos.z += p.vz * dt;

      // grass + soft wall + road height
      const tr = this.world.tracker.track(p.pos, p.t);
      const hw = this.world.TRACK_W / 2;

      // RAINBOW ROAD: no barriers - tumble off the edge, 1s fall, pop back on track
      if (this.world.id === 'rainbow') {
        if (p.fallT == null) { p.fallT = 0; p.vy = 0; p.fallSpin = 1; p.lastT = p.t; }
        if (p.fallT > 0) {
          p.fallT += dt;
          p.vy -= 34 * dt;
          p.pos.y += p.vy * dt;
          p.yaw += dt * 6 * p.fallSpin;
          p.group.rotation.z = p.fallSpin * Math.min(1.2, p.fallT * 2.2);
          p.speed = 0; p.vx = 0; p.vz = 0;
          if (p.fallT >= 1) {
            const rt0 = p.lastT == null ? p.t : p.lastT;
            const rp = this.world.curve.getPointAt(rt0), rtan = this.world.curve.getTangentAt(rt0);
            p.pos.set(rp.x, rp.y, rp.z);
            p.yaw = Math.atan2(rtan.x, rtan.z);
            p.t = p.prevT = rt0;
            p.vy = 0; p.fallT = 0; p.group.rotation.z = 0;
            this.smoke.emit(p.pos.x, p.pos.y + 0.5, p.pos.z, 0xFFFFFF, 1.4);
            this.smoke.emit(p.pos.x, p.pos.y + 0.8, p.pos.z, 0xFFE066, 1.0);
            if (p === this.me && window.FCG_sound && FCG_sound.wall) FCG_sound.wall();
          }
          return;
        }
        if (Math.abs(tr.lateral) > hw + 0.15) {
          p.fallT = dt; p.fallSpin = tr.lateral >= 0 ? 1 : -1; p.vy = 2.5;
          if (p === this.me) this._banner('WHOOPS!', 'small');
          return;
        }
        p.lastT = tr.t;
      }

      // side barriers/walls: hard collision - no driving through
      if (this.world.barrierAt) {
        const bside = tr.lateral >= 0 ? 1 : -1;
        const blat = this.world.barrierAt(tr.t, bside);
        const CAR_HALF = 1.05;
        if (blat != null && Math.abs(tr.lateral) > blat - CAR_HALF) {
          const olat = Math.abs(tr.lateral) || 0.001;
          const bnx = (p.pos.x - tr.x) / olat, bnz = (p.pos.z - tr.z) / olat;
          p.pos.x = tr.x + bnx * (blat - CAR_HALF);
          p.pos.z = tr.z + bnz * (blat - CAR_HALF);
          const bdot = p.vx * bnx + p.vz * bnz;
          if (bdot > 0) { p.vx -= bnx * bdot * 1.35; p.vz -= bnz * bdot * 1.35; }
          p._wallCd = (p._wallCd || 0) - dt;
          if (Math.random() < 0.35 && p.speed > 3) {
            this.smoke.emit(p.pos.x + bnx * 1.15, p.pos.y + 0.35, p.pos.z + bnz * 1.15, Math.random() < 0.5 ? 0xFFD84D : 0xFFF6E0, 0.3, 0.22);
          }
          if (p._wallCd <= 0) {
            p._wallCd = 0.35;
            p.speed *= 0.75;
            this.smoke.emit(p.pos.x + bnx * 1.15, p.pos.y + 0.5, p.pos.z + bnz * 1.15, 0xFFD84D, 0.9, 0.3);
            this.smoke.emit(p.pos.x + bnx * 1.15, p.pos.y + 0.7, p.pos.z + bnz * 1.15, 0xFFFFFF, 0.7, 0.35);
            if (p === this.me && window.FCG_sound && FCG_sound.wall) FCG_sound.wall();
          }
        }
      }
      p.pos.y += (tr.y - p.pos.y) * Math.min(1, 14 * dt);
      const offRoad = Math.abs(tr.lateral) > hw + 0.7;
      if (p === this.me) this._offRoad = offRoad;
      if (offRoad && p.speed > 4 && Math.random() < 0.55) {
        this.smoke.emit(p.pos.x - fx * 1.6, p.pos.y + 0.3, p.pos.z - fz * 1.6, 0xE4CFA3, 0.9);
      }
      if (boosting && Math.random() < 0.45) {
        this.smoke.emit(p.pos.x - fx * 2.1, p.pos.y + 0.4, p.pos.z - fz * 2.1, p.carCfg.smoke || 0xffffff, 0.65);
      }
      if (nitro && Math.random() < 0.85) {
        this.smoke.emit(p.pos.x - fx * 2.3, p.pos.y + 0.35, p.pos.z - fz * 2.3, 0x7EC8FF, 0.55);
        this.smoke.emit(p.pos.x - fx * 2.0, p.pos.y + 0.3, p.pos.z - fz * 2.0, 0xFFB347, 0.45);
      }
      // VANTA GT: short exhaust fire trail at speed
      if (p.carCfg && p.carCfg.model === 'vanta' && p.speed > 16 && Math.random() < 0.5) {
        const lx = fz, lz = -fx;
        this.smoke.emit(p.pos.x - fx * 2.45 + lx * 0.45, p.pos.y + 0.4, p.pos.z - fz * 2.45 + lz * 0.45, 0xFF7A2A, 0.1, 0.3);
        this.smoke.emit(p.pos.x - fx * 2.45 - lx * 0.45, p.pos.y + 0.4, p.pos.z - fz * 2.45 - lz * 0.45, Math.random() < 0.3 ? 0x4DF3FF : 0xFFB347, 0.1, 0.3);
      }
      if (offRoad) {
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

      // world slow zones (GLACIER PASS snow patches): gentle slowdown + snow spray
      const szs = this.world.slowZones || [];
      if (szs.length && !offRoad) {
        for (let zi = 0; zi < szs.length; zi++) {
          const zn = szs[zi];
          const inT = zn[0] <= zn[1] ? (tr.t >= zn[0] && tr.t <= zn[1]) : (tr.t >= zn[0] || tr.t <= zn[1]);
          if (inT && Math.abs(tr.lateral - zn[2]) <= zn[3]) {
            const SNOW_MAX = MAXF * 0.55;
            if (p.speed > SNOW_MAX) p.speed = Math.max(SNOW_MAX, p.speed - 45 * dt);
            if (p.speed > 4 && Math.random() < 0.45) this.smoke.emit(p.pos.x - fx * 1.7, p.pos.y + 0.35, p.pos.z - fz * 1.7, 0xFFFFFF, 0.75);
            break;
          }
        }
      }

      // VOLCANO RIDGE: falling lava drops - a hit burns & slows the car for 2s
      if (p._lavaT > 0) {
        p._lavaT -= dt;
        const LAVA_MAX = MAXF * 0.45;
        if (p.speed > LAVA_MAX) p.speed = Math.max(LAVA_MAX, p.speed - 60 * dt);
        if (Math.random() < 0.8) this.smoke.emit(p.pos.x - fx * 1.4 + (Math.random() - 0.5) * 1.2, p.pos.y + 0.7, p.pos.z - fz * 1.4 + (Math.random() - 0.5) * 1.2, Math.random() < 0.6 ? 0xFF6A1E : 0xFFC84D, 0.8);
      } else {
        const drops = this.world.lavaDrops || [];
        for (let di = 0; di < drops.length; di++) {
          const dr = drops[di];
          if (dr.ph === 'wait') continue;
          const ddx = p.pos.x - dr.x, ddz = p.pos.z - dr.z, rr = dr.r + 1.0;
          if (ddx * ddx + ddz * ddz < rr * rr && dr.y > p.pos.y - 1 && dr.y < p.pos.y + 3.4) {
            p._lavaT = 2;
            p.speed *= 0.5;
            this.smoke.emit(p.pos.x, p.pos.y + 0.7, p.pos.z, 0xFF5A1E, 2.0);
            this.smoke.emit(p.pos.x, p.pos.y + 0.9, p.pos.z, 0xFFC84D, 1.4);
            if (p === this.me && window.FCG_sound && FCG_sound.blast) FCG_sound.blast();
            break;
          }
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
          if (slip > 0.3 && Math.random() < 0.45) {
            // hard drift: hot sparks off the rear tires
            const sd = Math.random() < 0.5 ? 1 : -1;
            this.smoke.emit(p.pos.x - fx * 1.9 + fz * sd * 0.9, sy - 0.1, p.pos.z - fz * 1.9 - fx * sd * 0.9, Math.random() < 0.6 ? 0xFFD84D : 0xFFF6E0, 0.28, 0.3);
          }
          this.smoke.emit(p.pos.x - fx * 2.0, sy, p.pos.z - fz * 2.0, p.carCfg.smoke || 0xffffff, 0.35);
        }
      }
      p.group.userData.steerWheels.forEach(w => { w.rotation.y = -steer * 0.4; });
    }

    // ---------- death mode ----------
    _tickDeath(dt) {
      const d = this.death;
      const alive = () => this.players.filter(p => !p.out);

      // periodic question (keeps the flashcard core while there are no laps)
      const m = this.me;
      if (m && !m.out && !this.frozen && !this.mcq) {
        d.mcqT -= dt;
        if (d.mcqT <= 0) { d.mcqT = 25; this._openMcq(); }
      }

      // boost packs: one every 5s, up to 3 alive at once, drive over = 5s boost
      if (m && !m.out) {
        d.packT -= dt;
        if (d.packT <= 0 && d.packs.length < 3) {
          d.packT = 5;
          const tt = 0.05 + Math.random() * 0.9;
          const pt = this.world.curve.getPointAt(tt);
          const mesh = new THREE.Mesh(
            new THREE.OctahedronGeometry(1.6),
            new THREE.MeshStandardMaterial({ color: 0xFFD76A, emissive: 0xB87A10, emissiveIntensity: 1.2, metalness: 0.2, roughness: 0.35 })
          );
          mesh.position.set(pt.x, 2.2, pt.z);
          this.scene.add(mesh);
          d.packs.push({ t: tt, mesh: mesh });
        }
        for (let i = d.packs.length - 1; i >= 0; i--) {
          const pk = d.packs[i];
          pk.mesh.rotation.y += dt * 3; pk.mesh.rotation.x += dt * 1.4;
          pk.mesh.position.y = 2.2 + Math.sin(this.elapsed * 4 + pk.t * 20) * 0.5;
          let dd = Math.abs(m.t - pk.t); dd = Math.min(dd, 1 - dd);
          if (dd < 0.007) {
            this.scene.remove(pk.mesh); d.packs.splice(i, 1);
            this.nitro.left = 5; this.nitro.cd = 0;
            this._banner('BOOST PACK!', 'small');
            this._say('boost');
            if (window.FCG_sound && FCG_sound.boost) FCG_sound.boost();
          }
        }
      }

      // elimination clock + "who is next" warning
      d.t -= dt;
      if (alive().length > 1) {
        const doomed = alive().sort((a, b) => (a.lap + a.t) - (b.lap + b.t))[0];
        d.doomedId = doomed.id;
        if (m && doomed === m && d.t <= 5.0 && d.t > 0) {
          const n = Math.max(1, Math.ceil(d.t - 0.001));
          if (n !== this._deathCdN) {
            this._deathCdN = n;
            this._showCountdown('YOU WILL BE ELIMINATED IN ' + n, true);
            if (window.FCG_sound && FCG_sound.countTick) FCG_sound.countTick();
          }
        } else if (this._deathCdN) {
          this._deathCdN = 0;
          this._hideCountdown();
        }
      }
      if (d.t <= 0 && alive().length > 1) {
        d.t = 30;
        if (this._deathCdN) { this._deathCdN = 0; this._hideCountdown(); }
        const last = alive().sort((a, b) => (a.lap + a.t) - (b.lap + b.t))[0];
        last.out = true; last.deathTime = this.raceTime; last.speed = 0;
        last.group.traverse(n => { if (n.material && n.material.color) { n.material.color.multiplyScalar(0.3); } });
        if (last === m) {
          this._banner('ELIMINATED!', 'big');
          this._say('out_me');
          setTimeout(() => { if (!m.finished) { m.finished = true; m.finishTime = this.raceTime; if (this.hooks.onFinish) this.hooks.onFinish(m.finishTime); } }, 2200);
        } else {
          this._banner(last.name + ' IS OUT!', 'big');
          this._say('ko');
          if (window.FCG_sound && FCG_sound.explode) FCG_sound.explode();
        }
      }

      // one car left standing: they win
      if (!d.ended && alive().length === 1) {
        d.ended = true;
        const w = alive()[0];
        w.finished = true; w.finishTime = this.raceTime;
        this._banner('LAST CAR STANDING!', 'big');
        this._say('last');
        if (window.FCG_sound) { FCG_sound.fanfare(); if (FCG_sound.crowdCheer) FCG_sound.crowdCheer(true); }
        if (w === m) { if (this.hooks.onFinish) this.hooks.onFinish(this.raceTime); }
        else if (m && !m.finished) { m.finished = true; m.finishTime = this.raceTime + 0.5; if (this.hooks.onFinish) this.hooks.onFinish(m.finishTime); }
      }
    }

    // ---------- HUD ----------
    _syncHud() {
      const m = this.me; if (!m) return;
      if (this.mode === 'death') {
        const aliveN = this.players.filter(p => !p.out).length;
        if (this.death.ended || aliveN <= 1) { this._el('lapnum').textContent = 'LAST CAR STANDING!'; }
        else {
          const doomedP = this.players.find(p => p.id === this.death.doomedId);
          const lastName = doomedP ? String(doomedP.name || '?').toUpperCase() : '?';
          this._el('lapnum').textContent = m.out ? 'ELIMINATED' : ('KO IN 0:' + String(Math.max(0, Math.ceil(this.death.t))).padStart(2, '0') + ' · ' + aliveN + ' ALIVE · LAST: ' + lastName);
        }
      } else {
      const lapShow = Math.min(this.laps, Math.max(1, m.lap + 1));
      this._el('lapnum').textContent = 'LAP ' + lapShow + ' / ' + this.laps;
      const segs = this._el('lapsegs').children;
      for (let i = 0; i < segs.length; i++) {
        segs[i].className = 'seg' + (i < m.lap ? ' done' : (i === Math.max(0, m.lap) ? ' now' : ''));
      }
      }
      const order = this.standings();
      const rank = order.indexOf(m) + 1;
      const suf = ['', 'ST', 'ND', 'RD'][rank] || 'TH';
      this._el('posbig').textContent = rank + suf;
      this._el('possub').textContent = 'OF ' + this.players.length;
      if (this.phase === 'running' && !this.frozen && this._lastRank && rank !== this._lastRank) {
        this._banner((rank < this._lastRank ? 'UP TO ' : 'DOWN TO ') + rank + suf + '!', 'small');
        if (window.FCG_sound && rank < this._lastRank) FCG_sound.overtake();
      }
      this._lastRank = rank;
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
