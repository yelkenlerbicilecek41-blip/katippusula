(function () {
  window.KA = window.KA || {};

  const BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ];

  const BOT_PRESETS = [
    { id: 'bot_stajyer', name: 'Stajyer Bot', avatar: '🤖', wpm: 32, acc: 94, label: 'Stajyer (~96 kel/3dk)' },
    { id: 'bot_aday', name: 'Aday Katip Bot', avatar: '🤖', wpm: 43, acc: 96, label: 'Aday (~129 kel/3dk)' },
    { id: 'bot_katip', name: 'Zabıt Katibi Bot', avatar: '🤖', wpm: 55, acc: 97, label: 'Zabıt Katibi (~165 kel/3dk)' },
    { id: 'bot_baskatip', name: 'Başkatip Bot', avatar: '🤖', wpm: 68, acc: 98, label: 'Başkatip (~204 kel/3dk)' },
    { id: 'bot_efsane', name: 'Efsane OnParmak Bot', avatar: '⚡', wpm: 84, acc: 99, label: 'Efsane (~252 kel/3dk)' }
  ];

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function encodeVarInt(num) {
    const out = [];
    do {
      let d = num % 128;
      num = Math.floor(num / 128);
      if (num > 0) d |= 128;
      out.push(d);
    } while (num > 0);
    return out;
  }

  function encodeUtf8(str) {
    const bytes = encoder.encode(str);
    const out = new Uint8Array(2 + bytes.length);
    out[0] = (bytes.length >> 8) & 0xff;
    out[1] = bytes.length & 0xff;
    out.set(bytes, 2);
    return out;
  }

  function concatBytes(arrays) {
    let total = 0;
    for (const a of arrays) total += a.length;
    const res = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) {
      res.set(a, offset);
      offset += a.length;
    }
    return res;
  }

  class HybridTransport {
    constructor() {
      this.ws = null;
      this.brokerIdx = 0;
      this.connected = false;
      this.connecting = false;
      this.status = 'idle'; // idle | connecting | online | local
      this.packetId = 1;
      this.pingTimer = null;
      this.reconnectTimer = null;
      this.listeners = new Map(); // topic -> Set<fn>
      this.statusListeners = new Set();
      this.seenMids = new Set();
      this.seenQueue = [];
      this.clientId = 'ka_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

      // Same-origin cross-tab channel (instantaneous even offline)
      try {
        this.bc = new BroadcastChannel('katip_pusula_realtime_v1');
        this.bc.onmessage = (ev) => {
          if (ev.data && ev.data.topic && ev.data.payload) {
            this._dispatch(ev.data.topic, ev.data.payload);
          }
        };
      } catch (e) {
        this.bc = null;
      }
    }

    onStatus(fn) {
      this.statusListeners.add(fn);
      fn(this.status);
      return () => this.statusListeners.delete(fn);
    }

    _setStatus(st) {
      if (this.status === st) return;
      this.status = st;
      this.statusListeners.forEach(fn => {
        try { fn(st); } catch (e) {}
      });
    }

    connect() {
      if (this.connected || this.connecting) return;
      this.connecting = true;
      this._setStatus('connecting');
      const url = BROKERS[this.brokerIdx % BROKERS.length];

      let timedOut = false;
      const openTimeout = setTimeout(() => {
        if (!this.connected) {
          timedOut = true;
          try { this.ws && this.ws.close(); } catch (e) {}
          this._handleFail();
        }
      }, 5000);

      try {
        const ws = new WebSocket(url, ['mqtt']);
        ws.binaryType = 'arraybuffer';
        this.ws = ws;

        ws.onopen = () => {
          if (timedOut) return;
          this._sendConnect();
        };

        ws.onmessage = (ev) => {
          const u8 = new Uint8Array(ev.data);
          this._parsePackets(u8, openTimeout);
        };

        ws.onerror = () => {
          clearTimeout(openTimeout);
          if (!timedOut) this._handleFail();
        };

        ws.onclose = () => {
          clearTimeout(openTimeout);
          const wasConnected = this.connected;
          this.connected = false;
          this.connecting = false;
          this._stopPing();
          if (wasConnected) {
            this._setStatus('local');
            this._scheduleReconnect(4000);
          }
        };
      } catch (e) {
        clearTimeout(openTimeout);
        this._handleFail();
      }
    }

    _handleFail() {
      this.connected = false;
      this.connecting = false;
      this._stopPing();
      this.brokerIdx += 1;
      if (this.brokerIdx < BROKERS.length * 2) {
        this._scheduleReconnect(1200);
      } else {
        this._setStatus('local');
      }
    }

    _scheduleReconnect(delay) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => this.connect(), delay);
    }

    _sendConnect() {
      const varHeader = new Uint8Array([0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x1e]);
      const cid = encodeUtf8(this.clientId);
      const rem = new Uint8Array(encodeVarInt(varHeader.length + cid.length));
      const pkt = concatBytes([new Uint8Array([0x10]), rem, varHeader, cid]);
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(pkt);
      }
    }

    _startPing() {
      this._stopPing();
      this.pingTimer = setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN && this.connected) {
          this.ws.send(new Uint8Array([0xc0, 0x00]));
        }
      }, 20000);
    }

    _stopPing() {
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
    }

    _sendSubscribe(topic) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.connected) return;
      const pid = (this.packetId = (this.packetId % 65534) + 1);
      const tBytes = encodeUtf8(topic);
      const payload = concatBytes([new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]), tBytes, new Uint8Array([0x00])]);
      const rem = new Uint8Array(encodeVarInt(payload.length));
      const pkt = concatBytes([new Uint8Array([0x82]), rem, payload]);
      this.ws.send(pkt);
    }

    _sendUnsubscribe(topic) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.connected) return;
      const pid = (this.packetId = (this.packetId % 65534) + 1);
      const tBytes = encodeUtf8(topic);
      const payload = concatBytes([new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]), tBytes]);
      const rem = new Uint8Array(encodeVarInt(payload.length));
      const pkt = concatBytes([new Uint8Array([0xa2]), rem, payload]);
      this.ws.send(pkt);
    }

    _parsePackets(u8, openTimeout) {
      let offset = 0;
      while (offset < u8.length) {
        const header = u8[offset++];
        const type = header >> 4;
        let mult = 1;
        let remLen = 0;
        let b = 0;
        do {
          if (offset >= u8.length) return;
          b = u8[offset++];
          remLen += (b & 127) * mult;
          mult *= 128;
        } while ((b & 128) !== 0);

        const nextOffset = offset + remLen;
        if (nextOffset > u8.length) return;

        if (type === 2) {
          // CONNACK
          clearTimeout(openTimeout);
          const rc = u8[offset + 1];
          if (rc === 0) {
            this.connected = true;
            this.connecting = false;
            this._setStatus('online');
            this._startPing();
            // Flush all active subscriptions
            for (const topic of this.listeners.keys()) {
              this._sendSubscribe(topic);
            }
          } else {
            this._handleFail();
          }
        } else if (type === 3) {
          // PUBLISH
          const qos = (header >> 1) & 3;
          const tLen = (u8[offset] << 8) | u8[offset + 1];
          const topic = decoder.decode(u8.subarray(offset + 2, offset + 2 + tLen));
          const pStart = offset + 2 + tLen + (qos > 0 ? 2 : 0);
          const jsonStr = decoder.decode(u8.subarray(pStart, nextOffset));
          try {
            const payload = JSON.parse(jsonStr);
            this._dispatch(topic, payload);
          } catch (e) {}
        }
        offset = nextOffset;
      }
    }

    subscribe(topic, handler) {
      let set = this.listeners.get(topic);
      const isNew = !set;
      if (!set) {
        set = new Set();
        this.listeners.set(topic, set);
      }
      set.add(handler);
      if (isNew && this.connected) {
        this._sendSubscribe(topic);
      }
      return () => {
        const s = this.listeners.get(topic);
        if (!s) return;
        s.delete(handler);
        if (s.size === 0) {
          this.listeners.delete(topic);
          this._sendUnsubscribe(topic);
        }
      };
    }

    publish(topic, data, opts) {
      const mid = this.clientId.slice(-5) + '_' + Math.random().toString(36).slice(2, 8);
      const envelope = Object.assign({}, data, { _mid: mid });
      const retain = Boolean(opts && opts.retain);
      // Mark seen so we don't double-process our own echo if broker loops it back
      // Note: listeners still receive messages from OTHER clients, and we filter senderId in room logic
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.connected) {
        try {
          const tBytes = encodeUtf8(topic);
          const pBytes = encoder.encode(JSON.stringify(envelope));
          const rem = new Uint8Array(encodeVarInt(tBytes.length + pBytes.length));
          const headerByte = retain ? 0x31 : 0x30;
          const pkt = concatBytes([new Uint8Array([headerByte]), rem, tBytes, pBytes]);
          this.ws.send(pkt);
        } catch (e) {}
      }
      if (this.bc) {
        try {
          this.bc.postMessage({ topic, payload: envelope });
        } catch (e) {}
      }
    }

    _topicMatches(pattern, topic) {
      if (pattern === topic) return true;
      if (pattern.indexOf('+') === -1 && pattern.indexOf('#') === -1) return false;
      const pParts = pattern.split('/');
      const tParts = topic.split('/');
      for (let i = 0; i < pParts.length; i++) {
        if (pParts[i] === '#') return true;
        if (i >= tParts.length) return false;
        if (pParts[i] !== '+' && pParts[i] !== tParts[i]) return false;
      }
      return pParts.length === tParts.length;
    }

    _dispatch(topic, payload) {
      if (payload && payload._mid) {
        if (this.seenMids.has(payload._mid)) return;
        this.seenMids.add(payload._mid);
        this.seenQueue.push(payload._mid);
        if (this.seenQueue.length > 400) {
          this.seenMids.delete(this.seenQueue.shift());
        }
      }
      for (const [pattern, set] of this.listeners.entries()) {
        if (!this._topicMatches(pattern, topic)) continue;
        set.forEach(fn => {
          try { fn(payload, topic); } catch (e) {}
        });
      }
    }
  }

  // Generate clean readable room code e.g. "KTP482"
  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  // Simulate realistic bot progression along a word list
  function createBotRunner(botPreset, totalWords, durationSec, onTick, onFinish) {
    let wordsTyped = 0;
    let errors = 0;
    let stopped = false;
    let timer = null;
    const startTs = performance.now();
    // Base ms per word with organic jitter
    const baseMsPerWord = (60000 / botPreset.wpm);

    function step() {
      if (stopped) return;
      const elapsedSec = (performance.now() - startTs) / 1000;
      if (durationSec && elapsedSec >= durationSec) {
        finish();
        return;
      }
      wordsTyped += 1;
      if (Math.random() * 100 > botPreset.acc) errors += 1;

      const curWpm = elapsedSec > 0.5 ? Math.round((wordsTyped / elapsedSec) * 60) : botPreset.wpm;
      const progress = durationSec
        ? Math.min(100, Math.round((wordsTyped / Math.max(20, (botPreset.wpm * durationSec) / 60 * 1.15)) * 100))
        : Math.min(100, Math.round((wordsTyped / totalWords) * 100));
      const acc = Math.max(82, Math.round(((wordsTyped - errors) / Math.max(1, wordsTyped)) * 100));

      onTick({
        words: wordsTyped,
        wpm: curWpm,
        accuracy: acc,
        progress: !durationSec ? Math.min(100, Math.round((wordsTyped / totalWords) * 100)) : Math.min(99, progress)
      });

      if (!durationSec && wordsTyped >= totalWords) {
        finish();
        return;
      }

      const jitter = 0.72 + Math.random() * 0.58; // human-like cadence variance
      const microPause = Math.random() < 0.08 ? 350 : 0;
      timer = setTimeout(step, Math.max(220, baseMsPerWord * jitter + microPause));
    }

    function finish() {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      const elapsedSec = Math.max(1, (performance.now() - startTs) / 1000);
      const curWpm = Math.round((wordsTyped / elapsedSec) * 60);
      const acc = Math.max(82, Math.round(((wordsTyped - errors) / Math.max(1, wordsTyped)) * 100));
      onFinish({
        words: wordsTyped,
        wpm: curWpm,
        accuracy: acc,
        progress: 100,
        finishTime: elapsedSec
      });
    }

    // Start first word after realistic reaction time (350-650ms)
    timer = setTimeout(step, 350 + Math.random() * 300);

    return {
      stop() {
        stopped = true;
        clearTimeout(timer);
      }
    };
  }

  const transport = new HybridTransport();

  window.KA.multiplayer = {
    transport,
    BOT_PRESETS,
    generateRoomCode,
    createBotRunner
  };
})();
