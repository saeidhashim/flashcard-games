/* net.js — rooms over PeerJS (free public cloud broker).
   Host-authoritative star: guests connect to the host, the host relays state.
   Room codes: exactly 6 chars, lowercase letters + digits, no capitals.
   The host's tab must stay open for the room to live. */
(function () {
  const CODE_ABC = 'abcdefghjkmnpqrstuvwxyz23456789'; // lowercase + digits, skips lookalikes
  const PREFIX = 'fcg-x7k2-'; // namespaces our peer ids on the public broker

  function genCode() {
    let s = '';
    for (let i = 0; i < 6; i++) s += CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)];
    return s;
  }

  class Net {
    constructor() {
      this.peer = null;
      this.isHost = false;
      this.code = null;
      this.id = null;
      this.conns = [];          // host: guest connections
      this.hostConn = null;     // guest: connection to host
      this.handlers = {};
    }

    on(type, fn) {
      (this.handlers[type] = this.handlers[type] || []).push(fn);
      return this;
    }
    _emit(type, data, fromId) {
      (this.handlers[type] || []).forEach(fn => fn(data, fromId));
    }

    // ---- host side ----
    host() {
      return new Promise((resolve, reject) => {
        const attempt = (tries) => {
          const code = genCode();
          const peer = new Peer(PREFIX + code);
          let settled = false;
          peer.on('open', () => {
            if (this.peer === peer) {
              // broker socket dropped and came back: the room code is re-registered
              this._down = false;
              this._emit('rehosted');
              return;
            }
            settled = true;
            this.peer = peer; this.isHost = true; this.code = code; this.id = PREFIX + code;
            peer.on('connection', c => this._acceptGuest(c));
            peer.on('error', e => this._emit('neterror', e));
            peer.on('disconnected', () => this._kickReconnect());
            resolve(code);
            this._startWatchdog();
          });
          peer.on('error', (e) => {
            if (!settled && e.type === 'unavailable-id' && tries > 0) {
              peer.destroy(); attempt(tries - 1);
            } else if (!settled) {
              reject(e);
            }
          });
        };
        attempt(8);
      });
    }

    _acceptGuest(c) {
      c.on('open', () => {
        this.conns.push(c);
        c.on('data', d => this._emit(d && d.t, d, c.peer));
        c.on('close', () => {
          this.conns = this.conns.filter(x => x !== c);
          this._emit('leave', null, c.peer);
        });
        c.on('error', () => {});
        this._emit('join', null, c.peer);
      });
    }

    broadcast(msg) {
      this.conns.forEach(c => { if (c.open) { try { c.send(msg); } catch (e) {} } });
    }

    sendTo(id, msg) {
      const c = this.conns.find(x => x.peer === id);
      if (c && c.open) { try { c.send(msg); } catch (e) {} }
    }

    // host: the broker socket can drop (backgrounded tab, network switch) and the
    // room code unregisters. PeerJS re-registers the same id on reconnect.
    _startWatchdog() {
      clearInterval(this._watchdog);
      this._watchdog = setInterval(() => this._kickReconnect(), 3000);
    }
    _kickReconnect() {
      if (!this.isHost || !this.peer || this.peer.destroyed) return;
      if (!this.peer.disconnected) return;
      if (!this._down) { this._down = true; this._emit('hostdown'); }
      try { this.peer.reconnect(); } catch (e) {}
    }

    // ---- guest side ----
    join(code) {
      code = String(code || '').trim().toLowerCase();
      return new Promise((resolve, reject) => {
        const peer = new Peer();
        let settled = false, attempts = 0, conn = null, to = null;
        const fail = (msg) => { if (!settled) { settled = true; reject(new Error(msg)); } };
        const tryConnect = () => {
          if (settled) return;
          attempts++;
          try { conn = peer.connect(PREFIX + code, { reliable: true }); }
          catch (e) { fail('connect-failed'); return; }
          clearTimeout(to); to = setTimeout(() => {
            if (settled) return;
            try { conn.close(); } catch (e) {}
            // the host may be mid-reconnect; give it a couple more shots
            if (attempts < 3) setTimeout(tryConnect, 2000);
            else fail('timeout');
          }, 10000);
          conn.on('open', () => {
            settled = true; clearTimeout(to);
            this.hostConn = conn;
            conn.on('data', d => this._emit(d && d.t, d, 'host'));
            conn.on('close', () => this._emit('hostleft'));
            conn.on('error', () => {});
            resolve(true);
          });
          conn.on('error', () => {});
        };
        peer.on('open', () => {
          this.peer = peer; this.isHost = false; this.code = code; this.id = peer.id;
          tryConnect();
        });
        peer.on('error', (e) => {
          if (settled) { this._emit('neterror', e); return; }
          if (e.type === 'peer-unavailable') {
            // room code not registered right now: transient drop, or truly dead room.
            // retry twice before declaring it missing (host watchdog re-registers in seconds).
            clearTimeout(to);
            try { if (conn) conn.close(); } catch (x) {}
            if (attempts < 3) setTimeout(tryConnect, 2000);
            else fail('room-not-found');
          } else {
            fail(e.type || 'error');
          }
        });
      });
    }

    send(msg) { // guest -> host
      if (this.hostConn && this.hostConn.open) { try { this.hostConn.send(msg); } catch (e) {} }
    }

    destroy() {
      clearInterval(this._watchdog);
      try { if (this.peer) this.peer.destroy(); } catch (e) {}
      this.peer = null; this.conns = []; this.hostConn = null;
    }
  }

  window.FCG_Net = Net;
  window.FCG_genCode = genCode;
})();
