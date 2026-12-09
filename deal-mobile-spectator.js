/**
 * Deal or No Deal Mobile Spectator Board Receiver
 * Connects to host via PeerJS WebRTC for cross-device live updates.
 */

class MobileDealSpectator {
  constructor() {
    this.clockDisplay = document.getElementById('brand-title');
    this.mobileStatus = document.getElementById('mobile-status');
    this.mobileRoleBadge = document.getElementById('mobile-role-badge');
    this.mobileDeviceNameInput = document.getElementById('mobile-device-name');
    this.mobileSetNameBtn = document.getElementById('mobile-set-name-btn');
    this.mobileOfferBanner = document.getElementById('mobile-offer-banner');
    this.mobileOfferAmount = document.getElementById('mobile-offer-amount');
    this.mobileWaitingBankerBanner = document.getElementById('mobile-waiting-banker-banner');
    this.mobileWaitingBankerTitle = document.getElementById('mobile-waiting-banker-title');
    this.mobileWaitingBankerSub = document.getElementById('mobile-waiting-banker-sub');
    this.mobileSealedCase = document.getElementById('mobile-sealed-case');
    this.mobileCasesGrid = document.getElementById('mobile-cases-grid');
    this.mobileLowPrizes = document.getElementById('mobile-low-prizes');
    this.mobileHighPrizes = document.getElementById('mobile-high-prizes');
    this.mobileBoardPrompt = document.getElementById('mobile-board-prompt');
    this.mobileDealActions = document.getElementById('mobile-deal-actions');
    this.mobileDealBtn = document.getElementById('mobile-deal-btn');
    this.mobileNoDealBtn = document.getElementById('mobile-nodeal-btn');
    this.mobileAudienceVoteBox = document.getElementById('mobile-audience-vote-box');
    this.mobileAudienceVoteLabel = document.getElementById('mobile-audience-vote-label');
    this.mobileVoteDealBtn = document.getElementById('mobile-vote-deal-btn');
    this.mobileVoteNoDealBtn = document.getElementById('mobile-vote-nodeal-btn');
    this.hasVotedOffer = false;
    this.mobileRevealBanner = document.getElementById('mobile-reveal-banner');
    this.mobileRevealTitle = document.getElementById('mobile-reveal-title');
    this.mobileRevealValue = document.getElementById('mobile-reveal-value');
    this.mobileRevealWaitNote = document.getElementById('mobile-reveal-wait-note');
    this.mobileSwapBanner = document.getElementById('mobile-swap-banner');
    this.mobileKeepBtn = document.getElementById('mobile-keep-btn');
    this.mobileSwapBtn = document.getElementById('mobile-swap-btn');
    this.mobileResultBanner = document.getElementById('mobile-result-banner');
    this.mobileResultTitle = document.getElementById('mobile-result-title');
    this.mobileResultValue = document.getElementById('mobile-result-value');

    this.peer = null;
    this.conn = null;
    this.lastState = null;
    this.hostId = new URLSearchParams(window.location.search).get('host');

    if (this.mobileDeviceNameInput) {
      try {
        const storedName = localStorage.getItem('dond_mobile_device_name');
        if (storedName) this.mobileDeviceNameInput.value = storedName;
      } catch (e) {}
    }

    this.bindControls();
    this.setupWakeLock();

    if (this.hostId) {
      this.connectToPeer();
    } else {
      if (this.mobileStatus) this.mobileStatus.textContent = 'NO HOST ID IN URL';
    }
  }

  bindControls() {
    if (this.mobileDealBtn) {
      this.mobileDealBtn.addEventListener('click', () => this.sendPlayerAction('DEAL'));
    }
    if (this.mobileNoDealBtn) {
      this.mobileNoDealBtn.addEventListener('click', () => this.sendPlayerAction('NO_DEAL'));
    }
    if (this.mobileKeepBtn) {
      this.mobileKeepBtn.addEventListener('click', () => this.sendPlayerAction('KEEP_CASE'));
    }
    if (this.mobileSwapBtn) {
      this.mobileSwapBtn.addEventListener('click', () => this.sendPlayerAction('SWAP_CASE'));
    }
    if (this.mobileVoteDealBtn) {
      this.mobileVoteDealBtn.addEventListener('click', () => this.castAudienceVote('deal'));
    }
    if (this.mobileVoteNoDealBtn) {
      this.mobileVoteNoDealBtn.addEventListener('click', () => this.castAudienceVote('nodeal'));
    }
    if (this.mobileSetNameBtn && this.mobileDeviceNameInput) {
      const submitName = () => {
        const name = this.mobileDeviceNameInput.value.trim();
        if (!name) return;
        try { localStorage.setItem('dond_mobile_device_name', name); } catch (e) {}
        if (this.conn && this.conn.open) {
          this.conn.send({ type: 'REQUEST_STATE', deviceName: name });
          const shortId = this.peer && this.peer.id ? ` (${this.peer.id.slice(-4)})` : '';
          if (this.mobileStatus) this.mobileStatus.textContent = `CONNECTED — ${name}${shortId}`;
          const prevText = this.mobileSetNameBtn.textContent;
          this.mobileSetNameBtn.textContent = '✅ Saved!';
          setTimeout(() => { this.mobileSetNameBtn.textContent = prevText; }, 1500);
        } else if (this.mobileStatus) {
          this.mobileStatus.textContent = '⚠️ NOT CONNECTED — Scan QR code from Host';
        }
      };
      this.mobileSetNameBtn.addEventListener('click', submitName);
      this.mobileDeviceNameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitName();
      });
    }
  }

  sendPlayerAction(action, extra = {}) {
    if (!this.conn || !this.conn.open) return;
    if (navigator.vibrate) navigator.vibrate(50);
    this.conn.send(Object.assign({ type: 'PLAYER_ACTION', action }, extra));
  }

  castAudienceVote(vote) {
    if (this.hasVotedOffer || !this.conn || !this.conn.open) return;
    this.hasVotedOffer = true;
    if (navigator.vibrate) navigator.vibrate(60);
    this.conn.send({ type: 'VOTE', vote });
    if (this.mobileVoteDealBtn) this.mobileVoteDealBtn.disabled = true;
    if (this.mobileVoteNoDealBtn) this.mobileVoteNoDealBtn.disabled = true;
    if (this.mobileAudienceVoteLabel) {
      this.mobileAudienceVoteLabel.textContent = `✅ VOTED ${vote === 'deal' ? 'DEAL' : 'NO DEAL'}!`;
    }
  }

  resetAudienceVote() {
    this.hasVotedOffer = false;
    if (this.mobileVoteDealBtn) this.mobileVoteDealBtn.disabled = false;
    if (this.mobileVoteNoDealBtn) this.mobileVoteNoDealBtn.disabled = false;
    if (this.mobileAudienceVoteLabel) {
      this.mobileAudienceVoteLabel.textContent = '👥 CROWD VOTE: SHOULD THEY TAKE THE DEAL?';
    }
  }

  setupWakeLock() {
    const requestLock = async () => {
      try {
        if ('wakeLock' in navigator && !this.wakeLock) {
          this.wakeLock = await navigator.wakeLock.request('screen');
          this.wakeLock.addEventListener('release', () => { this.wakeLock = null; });
        }
      } catch (e) {}
    };
    window.addEventListener('pointerdown', requestLock, { once: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') requestLock();
    });
  }

  connectToPeer() {
    if (this.mobileStatus) this.mobileStatus.textContent = 'CONNECTING...';

    const openConn = () => {
      if (!this.peer || this.peer.destroyed) return;
      this.conn = this.peer.connect(this.hostId);
      this.conn.on('open', () => {
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        const shortId = this.peer && this.peer.id ? ` (${this.peer.id.slice(-4)})` : '';
        if (this.mobileStatus) this.mobileStatus.textContent = `CONNECTED — LIVE${shortId}`;
        const savedName = this.mobileDeviceNameInput ? this.mobileDeviceNameInput.value.trim() : '';
        this.conn.send({ type: 'REQUEST_STATE', deviceName: savedName || undefined });
      });
      this.conn.on('data', (data) => {
        if (!data) return;
        if (data.type === 'THEME_UPDATE' && data.theme) {
          document.documentElement.setAttribute('data-theme', data.theme);
          document.body.setAttribute('data-theme', data.theme);
        } else if (data.type === 'RESET_VOTES') {
          this.resetAudienceVote();
        } else if (data.type === 'STATE_UPDATE' || data.type === 'SYNC_STATE') {
          this.renderState(data.state);
        }
      });
      this.conn.on('close', () => {
        if (this.mobileStatus) this.mobileStatus.textContent = 'RECONNECTING...';
        if (!this.reconnectTimer) {
          this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            openConn();
          }, 2500);
        }
      });
      this.conn.on('error', () => {
        if (this.mobileStatus) this.mobileStatus.textContent = 'CONNECTION ERROR — Retrying...';
      });
    };

    // Load PeerJS dynamically if not present
    const connectFn = () => {
      this.peer = new Peer();
      this.peer.on('open', openConn);
      this.peer.on('error', () => {
        if (this.mobileStatus) this.mobileStatus.textContent = 'PEER ERROR — Retrying...';
      });
    };

    if (typeof Peer !== 'undefined') {
      connectFn();
    } else {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/peerjs@1.5.2/dist/peerjs.min.js';
      script.onload = connectFn;
      document.head.appendChild(script);
    }
  }

  renderState(state) {
    if (!state) return;
    this.lastState = state;
    if (state.theme) {
      document.documentElement.setAttribute('data-theme', state.theme);
      document.body.setAttribute('data-theme', state.theme);
    }
    if (state.christmasCaseStyle) {
      document.documentElement.setAttribute('data-christmas-cases', state.christmasCaseStyle);
      document.body.setAttribute('data-christmas-cases', state.christmasCaseStyle);
    }
    if (state.halloweenCaseStyle) {
      document.documentElement.setAttribute('data-halloween-cases', state.halloweenCaseStyle);
      document.body.setAttribute('data-halloween-cases', state.halloweenCaseStyle);
    }
    const isMyDeviceSelected = !!(this.peer && this.peer.id && state.activePlayerPeerId === this.peer.id);
    const canControl = !!state.allowMobilePlayerControl && !!(this.conn && this.conn.open) && isMyDeviceSelected;

    if (this.mobileRoleBadge) {
      if (canControl) {
        this.mobileRoleBadge.textContent = '🎮 YOU ARE THE CONTESTANT (TAP TO PLAY)';
        this.mobileRoleBadge.style.color = '#34d399';
      } else {
        this.mobileRoleBadge.textContent = '📺 SPECTATOR VIEW (READ-ONLY)';
        this.mobileRoleBadge.style.color = '#94a3b8';
      }
    }

    if (state.branding && this.clockDisplay) {
      this.clockDisplay.textContent = `🧳 ${state.branding.eventTitle || 'DEAL OR NO DEAL'}`;
    }

    if (this.mobileSealedCase) {
      this.mobileSealedCase.textContent = state.playerCaseNumber ? `#${state.playerCaseNumber}` : 'None Chosen';
    }

    const bankerName = (state.branding && state.branding.bankerName) ? state.branding.bankerName.trim() : 'THE BANKER';

    // Waiting on Banker Banner (before host pushes offer)
    if (state.gameState === 'BANKER_OFFER' && !state.offerBroadcasted) {
      if (this.mobileWaitingBankerBanner) this.mobileWaitingBankerBanner.classList.remove('hidden');
      if (this.mobileWaitingBankerTitle) this.mobileWaitingBankerTitle.textContent = `WAITING ON ${bankerName.toUpperCase()}...`;
      if (this.mobileWaitingBankerSub) this.mobileWaitingBankerSub.textContent = `${bankerName} is preparing an offer!`;
    } else {
      if (this.mobileWaitingBankerBanner) this.mobileWaitingBankerBanner.classList.add('hidden');
    }

    // Banker Offer Banner + Deal / No Deal buttons
    if (state.gameState === 'BANKER_OFFER' && state.offerBroadcasted) {
      if (this.mobileOfferBanner) this.mobileOfferBanner.classList.remove('hidden');
      if (this.mobileOfferAmount && state.offerAmount !== undefined) {
        this.mobileOfferAmount.textContent = `$${Number(state.offerAmount).toLocaleString()}`;
      }
      if (this.mobileDealActions) {
        this.mobileDealActions.classList.toggle('hidden', !canControl);
      }
      if (this.mobileAudienceVoteBox) {
        this.mobileAudienceVoteBox.classList.toggle('hidden', canControl);
      }
    } else {
      if (this.mobileOfferBanner) this.mobileOfferBanner.classList.add('hidden');
      if (this.mobileDealActions) this.mobileDealActions.classList.add('hidden');
      if (this.mobileAudienceVoteBox) this.mobileAudienceVoteBox.classList.add('hidden');
      this.resetAudienceVote();
    }

    // Case Reveal Banner (Host gates Continue)
    if (state.revealData) {
      if (this.mobileRevealBanner) this.mobileRevealBanner.classList.remove('hidden');
      if (this.mobileRevealTitle) this.mobileRevealTitle.textContent = `BRIEFCASE #${state.revealData.caseNum} REVEALED`;
      if (this.mobileRevealValue) this.mobileRevealValue.textContent = state.revealData.prizeName || '';
      if (this.mobileRevealWaitNote) {
        this.mobileRevealWaitNote.classList.toggle('hidden', !canControl);
      }
    } else {
      if (this.mobileRevealBanner) this.mobileRevealBanner.classList.add('hidden');
    }

    // Final Swap Banner
    if (state.gameState === 'FINAL_SWAP' && state.swapData && canControl) {
      if (this.mobileSwapBanner) this.mobileSwapBanner.classList.remove('hidden');
      if (this.mobileKeepBtn) this.mobileKeepBtn.textContent = `🔒 KEEP #${state.swapData.playerNum}`;
      if (this.mobileSwapBtn) this.mobileSwapBtn.textContent = `🔄 SWAP TO #${state.swapData.otherNum}`;
    } else {
      if (this.mobileSwapBanner) this.mobileSwapBanner.classList.add('hidden');
    }

    // Result Banner
    if (state.gameState === 'GAME_OVER' && state.resultData) {
      if (this.mobileResultBanner) this.mobileResultBanner.classList.remove('hidden');
      if (this.mobileResultTitle) this.mobileResultTitle.textContent = state.resultData.title || 'GAME OVER';
      if (this.mobileResultValue) this.mobileResultValue.textContent = state.resultData.prizeValue || '';
    } else {
      if (this.mobileResultBanner) this.mobileResultBanner.classList.add('hidden');
    }

    if (this.mobileBoardPrompt) {
      if (canControl && state.gameState === 'SELECT_CASE') {
        this.mobileBoardPrompt.textContent = '👆 TAP A BRIEFCASE TO CHOOSE YOUR PERSONAL CASE:';
      } else if (canControl && state.gameState === 'ELIMINATING' && !state.revealData) {
        this.mobileBoardPrompt.textContent = '👆 TAP AN UNOPENED CASE TO ELIMINATE IT:';
      } else {
        this.mobileBoardPrompt.textContent = 'BRIEFCASE BOARD STATUS:';
      }
    }

    // Render Briefcases Grid
    if (this.mobileCasesGrid && Array.isArray(state.cases)) {
      this.mobileCasesGrid.innerHTML = '';
      state.cases.forEach(b => {
        const isPlayerCase = b.number === state.playerCaseNumber;
        const canTap = canControl && !b.opened && !state.revealData && (
          state.gameState === 'SELECT_CASE' ||
          (state.gameState === 'ELIMINATING' && !isPlayerCase)
        );
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mobile-case-btn ${b.opened ? 'opened' : ''} ${isPlayerCase ? 'player-case' : ''} ${canTap ? 'interactive' : ''}`;
        btn.textContent = isPlayerCase ? `🧳#${b.number}` : `#${b.number}`;
        btn.disabled = !canTap;
        if (canTap) {
          btn.addEventListener('click', () => this.sendPlayerAction('SELECT_CASE', { caseNum: b.number }));
        }
        this.mobileCasesGrid.appendChild(btn);
      });
    }

    // Render Low & High Prize Columns
    if (Array.isArray(state.prizes)) {
      const openedPrizeNames = new Set(
        (state.cases || []).filter(c => c.opened && c.prize).map(c => c.prize.name)
      );
      const sorted = [...state.prizes].sort((a, b) => (a.numValue || 0) - (b.numValue || 0));
      const half = Math.ceil(sorted.length / 2);
      const low = sorted.slice(0, half);
      const high = sorted.slice(half);

      if (this.mobileLowPrizes) {
        this.mobileLowPrizes.innerHTML = low.map(p => `
          <div class="mobile-prize-item low ${openedPrizeNames.has(p.name) ? 'opened' : ''}">${p.name}</div>
        `).join('');
      }
      if (this.mobileHighPrizes) {
        this.mobileHighPrizes.innerHTML = high.map(p => `
          <div class="mobile-prize-item high ${openedPrizeNames.has(p.name) ? 'opened' : ''}">${p.name}</div>
        `).join('');
      }
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MobileDealSpectator();
});
