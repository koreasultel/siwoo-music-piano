// Pure JS ISO/IEC 18004 Byte-Mode QR Code SVG Generator (zero external API)
// + TV Host <-> Phone Controller WebRTC P2P (PeerJS) + BroadcastChannel local instant bridge

// --- Compact ISO QR Code Encoder (Versions 1..7, EC Level L) ---
const QR_VER_INFO = [
  null,
  { size: 21, dataBytes: 19, ecBytes: 7, align: [] },
  { size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
  { size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
  { size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
  { size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] },
  { size: 41, dataBytes: 136, ecBytes: 18, blocks: 2, align: [6, 34] },
  { size: 45, dataBytes: 156, ecBytes: 20, blocks: 2, align: [6, 22, 38] }
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGF() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsCompute(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function encodeQRCodeMatrix(text) {
  const utf8 = new TextEncoder().encode(text);
  let ver = 1;
  while (ver < QR_VER_INFO.length && utf8.length + 3 > QR_VER_INFO[ver].dataBytes) {
    ver++;
  }
  if (ver >= QR_VER_INFO.length) ver = QR_VER_INFO.length - 1;
  const info = QR_VER_INFO[ver];
  const maxPayload = info.dataBytes - 2;
  const payload = utf8.slice(0, maxPayload);

  // Build bit buffer: Mode 0100 (Byte), 8-bit length, payload bytes, terminator, pad bytes
  const bits = [];
  const pushBits = (val, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  pushBits(0, Math.min(4, info.dataBytes * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let k = 0; k < 8; k++) val = (val << 1) | bits[i + k];
    dataBytes.push(val);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (dataBytes.length < info.dataBytes) {
    dataBytes.push(padBytes[pi++ % 2]);
  }

  // Split blocks & compute Reed-Solomon EC
  const numBlocks = info.blocks || 1;
  const blockLen = Math.floor(info.dataBytes / numBlocks);
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < numBlocks; b++) {
    const slice = new Uint8Array(dataBytes.slice(b * blockLen, (b + 1) * blockLen));
    dataBlocks.push(slice);
    ecBlocks.push(rsCompute(slice, info.ecBytes));
  }

  const finalBytes = [];
  for (let i = 0; i < blockLen; i++) {
    for (let b = 0; b < numBlocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < info.ecBytes; i++) {
    for (let b = 0; b < numBlocks; b++) finalBytes.push(ecBlocks[b][i]);
  }

  const size = info.size;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setMod = (r, c, v, isRes = true) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = v ? 1 : 0;
      if (isRes) reserved[r][c] = 1;
    }
  };

  // Finder patterns + separators
  const drawFinder = (tr, tc) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark =
          inOuter &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setMod(tr + r, tc + c, dark, true);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const align = info.align;
  for (const ar of align) {
    for (const ac of align) {
      if (reserved[ar][ac]) continue;
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
          setMod(ar + r, ac + c, dark, true);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setMod(6, i, i % 2 === 0, true);
    setMod(i, 6, i % 2 === 0, true);
  }
  // Dark module
  setMod(size - 8, 8, 1, true);

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1;
    reserved[size - 1 - i][8] = 1;
  }

  // Version 7 version info reserve (if ver === 7)
  if (ver === 7) {
    const vBits = 0x07c94;
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setMod(a, b, bit, true);
      setMod(b, a, bit, true);
    }
  }

  // Place data bits (mask 0: (r+c)%2 === 0, Format L + Mask 0 = 0x77c4)
  let bitIdx = 0;
  const totalBits = finalBytes.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5;
    for (let i = 0; i < size; i++) {
      const r = upward ? size - 1 - i : i;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (reserved[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (finalBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        // Apply mask 0: (r + c) % 2 === 0
        if ((r + c) % 2 === 0) bit ^= 1;
        grid[r][c] = bit;
      }
    }
    upward = !upward;
  }

  // Write Format Information (EC Level L = 01, Mask 0 = 000 -> 15-bit BCH + XOR mask = 0x77C4)
  const fmt = 0x77c4;
  const fmtCoords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  const fmtCoords2 = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]
  ];
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >> (14 - i)) & 1;
    const [r1, c1] = fmtCoords1[i];
    const [r2, c2] = fmtCoords2[i];
    grid[r1][c1] = bit;
    grid[r2][c2] = bit;
  }

  return grid;
}

export function generateQRCodeSVG(text, pixelSize = 216) {
  const mat = encodeQRCodeMatrix(text);
  const n = mat.length;
  const quiet = 3;
  const total = n + quiet * 2;
  let path = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c] === 1) {
        path += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="TV 연결 QR 코드"><rect width="${total}" height="${total}" fill="#ffffff" rx="2"/><path d="${path}" fill="#0a0f18"/></svg>`;
}

// --- TV Host <-> Phone Wireless Controller Sync (WebRTC PeerJS + BroadcastChannel fallback) ---

const PEER_PREFIX = 'siwoo-sniper-hunt-v1-';
const BC_NAME = 'siwoo-sniper-hunt-sync-v1';

export function makeRoomCode() {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export class RemoteSyncHost {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.roomCode = makeRoomCode();
    this.peer = null;
    this.conn = null;
    this.bc = null;
    this.connected = false;
    this.peerReady = false;
    this.transport = 'idle'; // 'webrtc' | 'local' | 'idle'
    this.latencyMs = 0;
    this.pingTimer = null;
    this.destroyed = false;
  }

  start(customRoomCode = null) {
    this.stop();
    this.destroyed = false;
    this.roomCode = customRoomCode || makeRoomCode();
    this.connected = false;
    this.peerReady = false;
    this.transport = 'waiting';
    this._emitStatus('대기 중 (QR 스캔 또는 방 번호 입력)', false);

    // 1) BroadcastChannel local bridge (instant 1-2ms for same-browser/local E2E or dual-window)
    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(BC_NAME);
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || msg.room !== this.roomCode || msg.from !== 'controller') return;
        this._handleIncoming(msg.payload, 'local');
      };
    }

    // 2) WebRTC PeerJS P2P (for cross-device Wi-Fi Smart TV <-> Smartphone!)
    if (typeof window.Peer !== 'undefined') {
      try {
        this.peer = new window.Peer(PEER_PREFIX + this.roomCode, {
          debug: 0,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          }
        });
        this.peer.on('open', () => {
          this.peerReady = true;
          if (!this.connected) {
            this._emitStatus('WebRTC P2P 준비 완료 · 폰 연결 대기', false);
          }
        });
        this.peer.on('connection', (conn) => {
          this.conn = conn;
          conn.on('open', () => {
            this.connected = true;
            this.transport = 'webrtc';
            try { conn.send({ type: 'welcome', room: this.roomCode }); } catch (_) {}
            this._emitStatus('스마트폰 무선 연결됨 (WebRTC P2P)', true);
            this._startPing();
            if (this.cb.onConnect) this.cb.onConnect('webrtc');
          });
          conn.on('data', (payload) => this._handleIncoming(payload, 'webrtc'));
          conn.on('close', () => {
            if (this.transport === 'webrtc') {
              this.connected = false;
              this._emitStatus('연결 끊김 · 재연결 대기 중', false);
              if (this.cb.onDisconnect) this.cb.onDisconnect();
            }
          });
          conn.on('error', () => {});
        });
        this.peer.on('disconnected', () => {
          if (!this.destroyed && this.peer && !this.peer.destroyed) {
            try { this.peer.reconnect(); } catch (_) {}
          }
        });
        this.peer.on('error', () => {
          // Silently degrade to local BroadcastChannel without console.error noise
          if (!this.connected) {
            this._emitStatus('로컬/와이파이 대기 중 (방 번호 ' + this.roomCode + ')', false);
          }
        });
      } catch (_) {}
    }

    return this.roomCode;
  }

  _handleIncoming(payload, via) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.type === 'hello') {
      this.connected = true;
      this.transport = via;
      this._emitStatus(
        via === 'webrtc' ? '스마트폰 무선 연결됨 (WebRTC P2P)' : '컨트롤러 연결됨 (로컬 다이렉트)',
        true
      );
      this.sendState({ type: 'welcome', room: this.roomCode });
      this._startPing();
      if (this.cb.onConnect) this.cb.onConnect(via);
      return;
    }
    if (payload.type === 'pong' && payload.ts) {
      this.latencyMs = Math.max(1, Math.round(performance.now() - payload.ts));
      if (this.cb.onLatency) this.cb.onLatency(this.latencyMs);
      return;
    }
    if (payload.type === 'ping') {
      this.sendState({ type: 'pong', ts: payload.ts });
      return;
    }
    if (this.cb.onCommand) {
      this.cb.onCommand(payload);
    }
  }

  _startPing() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = setInterval(() => {
      if (this.connected) {
        this.sendState({ type: 'ping', ts: performance.now() });
      }
    }, 2000);
  }

  sendState(payload) {
    if (this.transport === 'webrtc' && this.conn && this.conn.open) {
      try {
        this.conn.send(payload);
      } catch (_) {}
    }
    if (this.bc) {
      try {
        this.bc.postMessage({ room: this.roomCode, from: 'host', payload });
      } catch (_) {}
    }
  }

  _emitStatus(text, connected) {
    if (this.cb.onStatus) this.cb.onStatus({ text, connected, transport: this.transport, roomCode: this.roomCode });
  }

  stop() {
    this.destroyed = true;
    this.connected = false;
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.conn) {
      try {
        this.conn.close();
      } catch (_) {}
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (_) {}
      this.peer = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch (_) {}
      this.bc = null;
    }
  }
}

export class RemoteSyncController {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.roomCode = '';
    this.peer = null;
    this.conn = null;
    this.bc = null;
    this.connected = false;
    this.transport = 'idle';
    this.latencyMs = 0;
    this.reconnectTimer = null;
    this.pingTimer = null;
  }

  connect(roomCode) {
    this.disconnect();
    this.roomCode = String(roomCode || '').replace(/\D/g, '').slice(0, 4);
    if (this.roomCode.length !== 4) {
      this._emitStatus('4자리 방 번호를 입력하세요', false);
      return;
    }
    this._emitStatus(`TV 방 ${this.roomCode} 연결 중...`, false);

    // 1) BroadcastChannel local instant handshake
    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(BC_NAME);
      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || msg.room !== this.roomCode || msg.from !== 'host') return;
        this._handleIncoming(msg.payload, 'local');
      };
      this.bc.postMessage({ room: this.roomCode, from: 'controller', payload: { type: 'hello' } });
    }

    // 2) WebRTC PeerJS cross-device handshake
    if (typeof window.Peer !== 'undefined') {
      try {
        this.peer = new window.Peer(undefined, {
          debug: 0,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          }
        });
        this.peer.on('open', () => {
          if (this.connected && this.transport === 'local') return;
          const conn = this.peer.connect(PEER_PREFIX + this.roomCode, { reliable: true });
          this.conn = conn;
          conn.on('open', () => {
            this.connected = true;
            this.transport = 'webrtc';
            conn.send({ type: 'hello' });
            this._emitStatus(`TV 연결 완료 (${this.roomCode} · P2P)`, true);
            this._startPing();
            if (this.cb.onConnect) this.cb.onConnect('webrtc');
          });
          conn.on('data', (payload) => this._handleIncoming(payload, 'webrtc'));
          conn.on('close', () => {
            if (this.transport === 'webrtc') {
              this.connected = false;
              this._emitStatus('TV 연결 끊김 · 자동 재연결 중...', false);
              this._scheduleReconnect();
            }
          });
          conn.on('error', () => {
            if (!this.connected) this._scheduleReconnect();
          });
        });
        this.peer.on('error', () => {
          if (!this.connected) this._scheduleReconnect();
        });
      } catch (_) {}
    }
  }

  _scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      if (!this.connected && this.roomCode.length === 4) {
        this.connect(this.roomCode);
      }
    }, 2800);
  }

  _handleIncoming(payload, via) {
    if (!payload || typeof payload !== 'object') return;
    if (payload.type === 'welcome') {
      if (!this.connected) {
        this.connected = true;
        this.transport = via;
        this._emitStatus(
          via === 'webrtc' ? `TV 연결 완료 (${this.roomCode} · P2P)` : `TV 연결 완료 (${this.roomCode} · 다이렉트)`,
          true
        );
        this._startPing();
        if (this.cb.onConnect) this.cb.onConnect(via);
      }
      return;
    }
    if (payload.type === 'ping') {
      this.send({ type: 'pong', ts: payload.ts });
      return;
    }
    if (payload.type === 'pong' && payload.ts) {
      this.latencyMs = Math.max(1, Math.round(performance.now() - payload.ts));
      if (this.cb.onLatency) this.cb.onLatency(this.latencyMs);
      return;
    }
    if (this.cb.onState) this.cb.onState(payload);
  }

  _startPing() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = setInterval(() => {
      if (this.connected) {
        this.send({ type: 'ping', ts: performance.now() });
      }
    }, 2000);
  }

  send(payload) {
    if (this.transport === 'webrtc' && this.conn && this.conn.open) {
      try {
        this.conn.send(payload);
        return;
      } catch (_) {}
    }
    if (this.bc) {
      try {
        this.bc.postMessage({ room: this.roomCode, from: 'controller', payload });
      } catch (_) {}
    }
  }

  _emitStatus(text, connected) {
    if (this.cb.onStatus) this.cb.onStatus({ text, connected, transport: this.transport, roomCode: this.roomCode });
  }

  disconnect() {
    this.connected = false;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.conn) {
      try {
        this.conn.close();
      } catch (_) {}
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (_) {}
      this.peer = null;
    }
    if (this.bc) {
      try {
        this.bc.close();
      } catch (_) {}
      this.bc = null;
    }
  }
}
