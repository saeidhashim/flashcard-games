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
            settled = true;
            this.peer = peer; this.isHost = true; this.code = code; this.id = PREFIX + code;
            peer.on('connection', c => this._acceptGuest(c));
            peer.on('error', e => this._emit('neterror', e));
            resolve(code);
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

    // ---- guest side ----
    join(code) {
      code = String(code || '').trim().toLowerCase();
      return new Promise((resolve, reject) => {
        const peer = new Peer();
        let settled = false;
        peer.on('open', () => {
          this.peer = peer; this.isHost = false; this.code = code; this.id = peer.id;
          const c = peer.connect(PREFIX + code, { reliable: true });
          const to = setTimeout(() => {
            if (!settled) { settled = true; reject(new Error('timeout')); }
          }, 10000);
          c.on('open', () => {
            settled = true; clearTimeout(to);
            this.hostConn = c;
            c.on('data', d => this._emit(d && d.t, d, 'host'));
            c.on('close', () => this._emit('hostleft'));
            c.on('error', () => {});
            resolve(true);
          });
          c.on('error', (e) => {
            if (!settled) { settled = true; clearTimeout(to); reject(e); }
          });
        });
        peer.on('error', (e) => {
          if (!settled) {
            settled = true;
            reject(new Error(e.type === 'peer-unavailable' ? 'room-not-found' : e.type));
          } else {
            this._emit('neterror', e);
          }
        });
      });
    }

    send(msg) { // guest -> host
      if (this.hostConn && this.hostConn.open) { try { this.hostConn.send(msg); } catch (e) {} }
    }

    destroy() {
      try { if (this.peer) this.peer.destroy(); } catch (e) {}
      this.peer = null; this.conns = []; this.hostConn = null;
    }
  }

  window.FCG_Net = Net;
  window.FCG_genCode = genCode;
})();
