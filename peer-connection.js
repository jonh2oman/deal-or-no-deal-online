/**
 * Mobile Peer Communication & QR Code Engine
 * Manages WebRTC PeerJS connections for Mobile Player Buzzers and Audience Voting.
 */

class MobilePeerManager {
  constructor(isHost = false, role = 'host') {
    this.isHost = isHost;
    this.role = role; // 'host', 'buzzer', 'vote'
    this.peer = null;
    this.peerId = null;
    this.hostPeerId = null;
    this.connections = [];
    this.activePlayerPeerId = null;
    this.currentTheme = 'runway-blue';
    this.buzzLocked = false;
    this.buzzQueue = [];
    this.votes = { deal: 0, noDeal: 0, total: 0 };
    this.votesByCandidate = {};
    this.pollVotes = { A: 0, B: 0, C: 0, D: 0, total: 0 };
    this.onBuzzCallback = null;
    this.onVoteCallback = null;
    this.onPollCallback = null;
    this.onRequestStateCallback = null;
    this.onConnectionsChangeCallback = null;
    this.mobileTargetPage = 'buzzer.html';
    this.mobileNeedsHostParam = true;
    try {
      this.baseUrlOverride = localStorage.getItem('gander_qr_base_url') || '';
    } catch (e) {
      this.baseUrlOverride = '';
    }
  }

  initHost(onBuzz, onVote, onRequestState = null) {
    this.onBuzzCallback = onBuzz;
    this.onVoteCallback = onVote;
    this.onRequestStateCallback = onRequestState;

    // Load PeerJS dynamically if needed
    if (typeof Peer === 'undefined') {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js';
      script.onload = () => this.createHostPeer();
      document.head.appendChild(script);
    } else {
      this.createHostPeer();
    }
  }

  createHostPeer() {
    const randomId = 'STAGE-' + Math.floor(1000 + Math.random() * 9000);
    this.peer = new Peer(randomId);

    this.peer.on('open', (id) => {
      this.peerId = id;
      this.hostPeerId = id;
      this.renderQRCode(id);
    });

    this.peer.on('error', (err) => {
      console.warn('PeerJS host error:', err);
      const statusEl = document.getElementById('qr-status-text');
      if (statusEl) {
        statusEl.textContent = `Connection error (${err.type || 'PeerJS'}). Check internet connection and reload.`;
      }
    });

    this.peer.on('connection', (conn) => {
      this.connections.push(conn);
      this.notifyConnectionsChange();

      if (this.gameTitle && this.playersList && conn.open) {
        conn.send({ type: 'INIT_GAME_INFO', gameTitle: this.gameTitle, playersList: this.playersList });
        if (this.currentTheme) conn.send({ type: 'THEME_UPDATE', theme: this.currentTheme });
      }

      conn.on('open', () => {
        this.notifyConnectionsChange();
        if (this.gameTitle && this.playersList) {
          conn.send({ type: 'INIT_GAME_INFO', gameTitle: this.gameTitle, playersList: this.playersList });
        }
        if (this.currentTheme) {
          conn.send({ type: 'THEME_UPDATE', theme: this.currentTheme });
        }
      });

      conn.on('data', (data) => {
        if (!data) return;
        if (data.type === 'BUZZ') {
          this.handleBuzz(data, conn);
        } else if (data.type === 'VOTE') {
          this.handleVote(data, conn);
        } else if (data.type === 'POLL_VOTE') {
          this.handlePollVote(data);
        } else if (data.type === 'FINAL_SUBMIT') {
          if (this.onFinalSubmitCallback) {
            this.onFinalSubmitCallback(data);
          }
        } else if (data.type === 'REQUEST_STATE' || data.type === 'PLAYER_ACTION') {
          if (data.type === 'REQUEST_STATE' && data.deviceName) {
            conn.deviceName = String(data.deviceName).slice(0, 24);
            this.notifyConnectionsChange();
          }
          if (this.onRequestStateCallback) {
            this.onRequestStateCallback(data, conn);
          }
        }
      });

      conn.on('close', () => {
        this.connections = this.connections.filter(c => c !== conn);
        if (this.activePlayerPeerId === conn.peer) {
          this.activePlayerPeerId = null;
        }
        this.notifyConnectionsChange();
      });
    });
  }

  setMobileTarget(page, needsHostParam = true) {
    this.mobileTargetPage = page;
    this.mobileNeedsHostParam = needsHostParam;
    if (this.hostPeerId) this.renderQRCode(this.hostPeerId);
  }

  pushStateToAll(payload) {
    if (!this.connections || this.connections.length === 0) return;
    const message = { type: 'STATE_UPDATE', state: payload };
    this.connections.forEach(conn => {
      try {
        if (conn && conn.open) conn.send(message);
      } catch (e) {}
    });
  }

  setGameInfo(gameTitle, playersList) {
    this.gameTitle = gameTitle;
    this.playersList = playersList;
    this.connections.forEach(c => {
      if (c.open) c.send({ type: 'INIT_GAME_INFO', gameTitle, playersList });
    });
  }

  getConnectedDevices() {
    return this.connections.map((c, idx) => ({
      peerId: c.peer,
      label: c.deviceName ? `${c.deviceName} (${c.peer.slice(-4)})` : `Phone #${idx + 1} (${c.peer.slice(-4)})`,
      isActive: c.peer === this.activePlayerPeerId
    }));
  }

  setActivePlayerPeerId(peerId) {
    this.activePlayerPeerId = peerId || null;
  }

  setTheme(themeName) {
    if (!themeName) return;
    this.currentTheme = themeName;
    this.connections.forEach(c => {
      try {
        if (c && c.open) c.send({ type: 'THEME_UPDATE', theme: themeName });
      } catch (e) {}
    });
  }

  getActivePlayerName() {
    if (!this.activePlayerPeerId) return null;
    const conn = this.connections.find(c => c.peer === this.activePlayerPeerId);
    return (conn && conn.deviceName) ? conn.deviceName : null;
  }

  notifyConnectionsChange() {
    const count = this.connections.length;
    const qrBtn = document.getElementById('qr-btn');
    if (qrBtn) {
      let badge = qrBtn.querySelector('.conn-count-badge');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'conn-count-badge';
        badge.style.cssText = 'margin-left:4px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.25);border:1px solid #34d399;color:#34d399;font-size:0.75rem;font-weight:800;';
        qrBtn.appendChild(badge);
      }
      badge.textContent = count;
      badge.style.display = count > 0 ? 'inline-block' : 'none';
    }
    const modalCount = document.getElementById('qr-connected-count');
    if (modalCount) {
      modalCount.textContent = `${count} device${count === 1 ? '' : 's'} connected`;
    }
    if (this.onConnectionsChangeCallback) {
      this.onConnectionsChangeCallback(count);
    }
  }

  setBaseUrlOverride(url) {
    this.baseUrlOverride = (url || '').trim().replace(/\/+$/, '');
    try {
      if (this.baseUrlOverride) {
        localStorage.setItem('gander_qr_base_url', this.baseUrlOverride);
      } else {
        localStorage.removeItem('gander_qr_base_url');
      }
    } catch (e) {}
    if (this.hostPeerId) {
      this.renderQRCode(this.hostPeerId);
    }
  }

  injectQRControls() {
    const qrModal = document.getElementById('qr-modal');
    if (!qrModal || document.getElementById('qr-lan-override-box')) return;
    const statusEl = document.getElementById('qr-status-text');
    if (!statusEl || !statusEl.parentNode) return;

    const wrap = document.createElement('div');
    wrap.id = 'qr-lan-override-box';
    wrap.style.cssText = 'width:100%;margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.12);text-align:left;';
    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:0.78rem;color:#94a3b8;">
        <span>LAN IP / Base URL Override (for Wi-Fi phones):</span>
        <span id="qr-connected-count" style="color:#34d399;font-weight:700;">${this.connections.length} device${this.connections.length === 1 ? '' : 's'} connected</span>
      </div>
      <div style="display:flex;gap:6px;">
        <input id="qr-base-url-input" type="text" class="input-field" style="flex:1;padding:6px 10px;font-size:0.82rem;" placeholder="e.g. http://192.168.2.128:8000" value="${this.baseUrlOverride}">
        <button id="qr-base-url-apply" type="button" class="btn btn-secondary" style="padding:6px 12px;font-size:0.8rem;">Apply</button>
      </div>
    `;
    statusEl.parentNode.appendChild(wrap);

    const input = document.getElementById('qr-base-url-input');
    const applyBtn = document.getElementById('qr-base-url-apply');
    const apply = () => {
      let val = (input.value || '').trim();
      if (val && !/^https?:\/\//i.test(val)) {
        const port = window.location.port ? `:${window.location.port}` : '';
        val = `${window.location.protocol}//${val}${port}`;
        input.value = val;
      }
      this.setBaseUrlOverride(val);
    };
    applyBtn.addEventListener('click', apply);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
  }

  renderQRCode(peerId) {
    const qrContainer = document.getElementById('qrcode-canvas');
    if (!qrContainer) return;
    qrContainer.innerHTML = '';
    this.injectQRControls();

    const defaultBase = window.location.href.substring(0, window.location.href.lastIndexOf('/'));
    const currentUrl = this.baseUrlOverride || defaultBase;
    const page = this.mobileTargetPage || 'buzzer.html';
    const targetUrl = this.mobileNeedsHostParam
      ? `${currentUrl}/${page}?host=${peerId}`
      : `${currentUrl}/${page}`;

    if (typeof QRCode !== 'undefined') {
      new QRCode(qrContainer, {
        text: targetUrl,
        width: 200,
        height: 200,
        colorDark: "#0284c7",
        colorLight: "#ffffff"
      });
    } else {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      script.onload = () => {
        new QRCode(qrContainer, {
          text: targetUrl,
          width: 200,
          height: 200,
          colorDark: "#0284c7",
          colorLight: "#ffffff"
        });
      };
      document.head.appendChild(script);
    }

    const linkEl = document.getElementById('qr-direct-link');
    if (linkEl) {
      linkEl.href = targetUrl;
      linkEl.textContent = targetUrl;
    }

    const statusEl = document.getElementById('qr-status-text');
    if (statusEl) {
      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      statusEl.textContent = isLocalhost
        ? 'Scan QR Code (Note: replace localhost with your LAN IP for phones on Wi-Fi)'
        : 'Scan QR Code on Mobile Phone';
    }
  }

  handleBuzz(data, conn) {
    const teamName = data.playerName || data.teamName || "Player";
    const reactionTime = data.reactionTime || "0.000";

    if (this.buzzLocked) {
      if (!this.buzzQueue.some(b => b.teamName === teamName)) {
        this.buzzQueue.push({ teamName, reactionTime, rank: this.buzzQueue.length + 1 });
      }
      conn.send({ type: 'LOCKOUT', winner: this.firstBuzzerName });
      if (this.onBuzzQueueCallback) {
        this.onBuzzQueueCallback([...this.buzzQueue]);
      }
      return;
    }

    this.buzzLocked = true;
    this.firstBuzzerName = teamName;
    this.buzzQueue = [{ teamName, reactionTime, rank: 1 }];

    // Broadcast lockout to all connected mobile devices
    this.connections.forEach(c => {
      if (c === conn) {
        c.send({ type: 'BUZZ_WIN', reactionTime: data.reactionTime });
      } else {
        c.send({ type: 'LOCKOUT', winner: this.firstBuzzerName });
      }
    });

    if (this.onBuzzCallback) {
      this.onBuzzCallback(data, [...this.buzzQueue]);
    }
    if (this.onBuzzQueueCallback) {
      this.onBuzzQueueCallback([...this.buzzQueue]);
    }
  }

  resetBuzzers() {
    this.buzzLocked = false;
    this.firstBuzzerName = null;
    this.buzzQueue = [];
    this.connections.forEach(c => {
      if (c && c.open) c.send({ type: 'RESET_BUZZER' });
    });
    if (this.onBuzzQueueCallback) {
      this.onBuzzQueueCallback([]);
    }
  }

  handlePollVote(data) {
    const opt = data && data.option ? String(data.option).toUpperCase() : '';
    if (!['A', 'B', 'C', 'D'].includes(opt)) return;
    this.pollVotes[opt]++;
    this.pollVotes.total++;
    const pct = (k) => (this.pollVotes.total > 0 ? Math.round((this.pollVotes[k] / this.pollVotes.total) * 100) : 0);
    const pollData = {
      A: this.pollVotes.A,
      B: this.pollVotes.B,
      C: this.pollVotes.C,
      D: this.pollVotes.D,
      total: this.pollVotes.total,
      pctA: pct('A'),
      pctB: pct('B'),
      pctC: pct('C'),
      pctD: pct('D')
    };
    if (this.onPollCallback) {
      this.onPollCallback(pollData);
    }
    this.connections.forEach(c => {
      if (c && c.open) c.send({ type: 'POLL_STATS', pollData });
    });
  }

  resetPoll() {
    this.pollVotes = { A: 0, B: 0, C: 0, D: 0, total: 0 };
    if (this.onPollCallback) {
      this.onPollCallback({ A: 0, B: 0, C: 0, D: 0, total: 0, pctA: 0, pctB: 0, pctC: 0, pctD: 0 });
    }
    this.connections.forEach(c => {
      if (c && c.open) c.send({ type: 'RESET_POLL' });
    });
  }

  setMode(modeName) {
    this.connections.forEach(c => {
      if (modeName === 'FINAL_JEOPARDY') {
        c.send({ type: 'MODE_FINAL_JEOPARDY' });
      } else {
        c.send({ type: 'MODE_BUZZER' });
      }
    });
  }

  handleVote(data) {
    if (!data || !data.vote) return;
    if (data.vote === 'deal') {
      this.votes.deal++;
      this.votes.total = this.votes.deal + this.votes.noDeal;
    } else if (data.vote === 'nodeal') {
      this.votes.noDeal++;
      this.votes.total = this.votes.deal + this.votes.noDeal;
    } else {
      const choice = String(data.vote);
      this.votesByCandidate[choice] = (this.votesByCandidate[choice] || 0) + 1;
      this.votes.total++;
    }

    const dealPct = this.votes.total > 0 ? Math.round((this.votes.deal / this.votes.total) * 100) : 50;
    const noDealPct = 100 - dealPct;

    const voteData = {
      vote: data.vote,
      deal: this.votes.deal,
      noDeal: this.votes.noDeal,
      total: this.votes.total,
      dealPct: dealPct,
      noDealPct: noDealPct,
      votesByCandidate: Object.assign({}, this.votesByCandidate)
    };

    if (this.onVoteCallback) {
      this.onVoteCallback(voteData);
    }

    // Broadcast updated vote stats to all clients
    this.connections.forEach(c => {
      if (c && c.open) c.send({ type: 'VOTE_STATS', voteData });
    });
  }

  resetVotes() {
    this.votes = { deal: 0, noDeal: 0, total: 0 };
    this.votesByCandidate = {};
    this.connections.forEach(c => {
      if (c && c.open) c.send({ type: 'RESET_VOTES' });
    });
  }
}

// Global Peer Manager Singleton
const mobilePeerManager = new MobilePeerManager(true, 'host');
