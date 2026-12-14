/**
 * Gander Festival of Flight - Deal or No Deal
 * Application Controller & Game Loop
 */

const DEFAULT_GANDER_PRIZES = [
  { id: 1, name: "$0.25", numValue: 0.25 },
  { id: 2, name: "$1 Mystery Gift", numValue: 1.00 },
  { id: 3, name: "$2 Mystery Gift", numValue: 2.00 },
  { id: 4, name: "$3 Mystery Gift", numValue: 3.00 },
  { id: 5, name: "$4 Mystery Gift", numValue: 4.00 },
  { id: 6, name: "$5 Mystery Gift", numValue: 5.00 },
  { id: 7, name: "$6 Mystery Gift", numValue: 6.00 },
  { id: 8, name: "$7 Mystery Gift", numValue: 7.00 },
  { id: 9, name: "$8 Gift Card", numValue: 8.00 },
  { id: 10, name: "$10 Gift Card", numValue: 10.00 },
  { id: 11, name: "$15 Gift Card", numValue: 15.00 },
  { id: 12, name: "$20 Gift Card", numValue: 20.00 },
  { id: 13, name: "$30 Gift Card", numValue: 30.00 },
  { id: 14, name: "$40 Gift Card", numValue: 40.00 },
  { id: 15, name: "Grand Prize: $50 Festival Flight Prize", numValue: 50.00 }
];

// Elimination targets per round
const ROUND_TARGETS = [4, 3, 2, 1, 1]; // Round 1: 4, Round 2: 3, Round 3: 2, Round 4: 1, Round 5: 1

const THEME_HOST_BANTER = {
  default: {
    START: [
      `"Welcome to the stage! Pick your lucky case—no pressure, just the entire room judging your instincts!"`,
      `"Choose your personal briefcase wisely! Fortune, glory, or $0.25 awaits inside!"`,
      `"Trust your gut, ignore the hecklers, and lock in that lucky number!"`,
      `"One case to rule them all! Let's see if your luck is actually awake today!"`
    ],
    LOW_REVEAL: [
      `"BOOM! Tiny prize outta here! The Banker just spilled their coffee!"`,
      `"Adios pocket change! That's the exact kind of garbage we want off the board!"`,
      `"Another small value bites the dust! Smooth sailing toward the big money!"`,
      `"Small prize eliminated! Look at that poker face—pure championship energy!"`,
      `"Scratch another tiny one off! Now we're cooking with gas!"`
    ],
    HIGH_REVEAL: [
      `"Ouch! That big prize just evaporated... everybody act cool like that was the plan!"`,
      `"Big prize down! Take a deep breath and blame whoever yelled that number from the crowd!"`,
      `"Oof! Smile through the pain and pretend you didn't want that one anyway!"`,
      `"A heavy hitter is gone, but stay sharp—there's still plenty of treasure left on the board!"`
    ],
    BANKER_CALL: [
      `"Ring ring! The Banker is on the line—and they sound nervous!"`,
      `"Incoming offer! Ask the crowd: are we taking the cash or risking it all?"`,
      `"The Banker is dialing in! Let's see how badly they want you to walk away!"`,
      `"Hold your breath, folks—the Banker is transmitting an offer right now!"`
    ],
    DEAL_ACCEPTED: [
      `"DEAL ACCEPTED! Take the money and run before they change their mind!"`,
      `"Smart play! Cash locked in—give a massive hand for our winner!"`
    ],
    NO_DECLINED: [
      `"NO DEAL! Nerves of absolute steel! Onward to the next round!"`,
      `"Rejected! The Banker is sweating bullets while we keep this party rolling!"`
    ]
  },
  christmas: {
    START: [
      `"Ho ho hold onto your stockings! Pick your lucky case—hope it's not full of coal!"`,
      `"Santa's checking his list twice, so pick a number that's definitely on the Nice List!"`,
      `"Is it the Grand Prize or a fruitcake nobody asked for? Lock in your lucky pick!"`,
      `"Jingle all the way to the podium! Pick your lucky number and let the elves do the rest!"`
    ],
    LOW_REVEAL: [
      `"BOOM! Coal eliminated! Even the Grinch is cheering for that pick!"`,
      `"Goodbye tiny stocking stuffer! Rudolph's nose is glowing bright now!"`,
      `"Another lump of coal off the board! Santa's sleigh is riding high tonight!"`,
      `"Small prize melted like a snowman in July! Great pick!"`,
      `"Scratch that tiny gift off the list—nothing but big presents left under the tree!"`
    ],
    HIGH_REVEAL: [
      `"Ouch! That big gift just went straight up the chimney! Blame the elves!"`,
      `"Oof! Santa just dropped a big one off the sleigh—stay jolly and keep rolling!"`,
      `"Yikes, that hurt more than stepping on a LEGO on Christmas morning!"`,
      `"A big prize is gone, but keep the holiday spirit alive—there are still goodies on the board!"`
    ],
    BANKER_CALL: [
      `"Jingle ring! The North Pole is calling with a festive offer!"`,
      `"Incoming transmission from Santa's workshop! Are we taking the cookies or holding out?"`,
      `"The Banker just checked the Naughty-or-Nice ledger—here comes an offer!"`,
      `"Hold your eggnog, folks! An offer is sliding down the chimney right now!"`
    ],
    DEAL_ACCEPTED: [
      `"DEAL ACCEPTED! Merry Christmas to you—dash away with that prize!"`,
      `"Ho ho YES! Smart play—now go buy yourself some extra hot cocoa!"`
    ],
    NO_DECLINED: [
      `"NO DEAL! You've got more nerve than a reindeer on Red Bull! Next round!"`,
      `"Declined! Even Scrooge is impressed by that holiday bravery!"`
    ]
  },
  halloween: {
    START: [
      `"Enter if you dare! Pick your lucky case—watch out for tricks instead of treats!"`,
      `"Full-size candy bar or a rock like Charlie Brown? Choose your number wisely!"`,
      `"The ghosts are whispering... trust your spooky instincts and lock in your pick!"`,
      `"No tricks, all treats! Pick your lucky number before the witching hour hits!"`
    ],
    LOW_REVEAL: [
      `"BOO-YA! A tiny trick prize just vanished into thin air!"`,
      `"Goodbye toothbrush-from-the-dentist prize! Only the good candy remains!"`,
      `"Another spooky dud banished to the graveyard! Looking scary good now!"`,
      `"Small prize exorcised from the board! The spirits are definitely on your side!"`
    ],
    HIGH_REVEAL: [
      `"Eek! A monster prize just got ghosted! Don't look behind you!"`,
      `"Ouch! That hurt worse than biting into a caramel onion!"`,
      `"Oof! That big treat just turned into a pumpkin—stay brave and keep hunting!"`,
      `"A heavy hitter vanished into the mist, but there's still magic in the cauldron!"`
    ],
    BANKER_CALL: [
      `"Creak... the Banker is rising from the crypt with an offer!"`,
      `"Incoming spooky call! Will you take the treat or risk the trick?"`,
      `"The spirits have spoken—the Banker is transmitting a chilling offer!"`
    ],
    DEAL_ACCEPTED: [
      `"DEAL ACCEPTED! Smart move—grab the loot and run before midnight!"`,
      `"Fang-tastic deal! Give a monstrous round of applause for our winner!"`
    ],
    NO_DECLINED: [
      `"NO DEAL! Fearless! Not even a haunted house could rattle this contestant!"`,
      `"Rejected! The Banker just howled at the moon—onward to the next round!"`
    ]
  },
  'new-years': {
    START: [
      `"Pop the bubbly and pick your lucky case—let's ring in a massive win!"`,
      `"New Year, big luck! Choose your case before the ball drops!"`,
      `"Will this be champagne wishes or sparkling cider? Lock in your lucky number!"`
    ],
    LOW_REVEAL: [
      `"BOOM! Last year's pocket change is officially history!"`,
      `"Another tiny prize dropped like the Times Square ball! Cheers to that!"`,
      `"Small value toasted and gone! Nothing but fireworks ahead!"`
    ],
    HIGH_REVEAL: [
      `"Ouch! That big prize fizzled out like flat champagne—shake it off!"`,
      `"Oof! That resolution didn't last long—stay sharp, plenty of confetti left!"`,
      `"Big value gone, but the night is young! Keep the countdown going!"`
    ],
    BANKER_CALL: [
      `"Countdown alert! The Banker is calling with a midnight offer!"`,
      `"Incoming VIP transmission! Are we cashing out before midnight or letting it ride?"`
    ],
    DEAL_ACCEPTED: [
      `"DEAL ACCEPTED! Happy New Year—pop the confetti for our champion!"`,
      `"Cheers to that deal! Walking into the new year as a winner!"`
    ],
    NO_DECLINED: [
      `"NO DEAL! Turning up the fireworks—onward to the next round!"`,
      `"Declined! This contestant is partying straight past midnight!"`
    ]
  },
  '288-ardent': {
    START: [
      `"All hands on deck for 288 Ardent! Pick your lucky case and set sail for the Grand Prize!"`,
      `"Steady at the helm! Choose your case—let's see what treasure's inside!"`,
      `"288 Ardent spirit is running high! Lock in your lucky number!"`
    ],
    LOW_REVEAL: [
      `"Splash! Tiny prize overboard! Clear sailing ahead!"`,
      `"Goodbye bilge-water prize! The crew is loving that pick!"`,
      `"Another small value sunk! Full steam ahead for the big prize!"`
    ],
    HIGH_REVEAL: [
      `"Man overboard! A big prize just went into the drink—steady the ship!"`,
      `"Ouch! Rough seas on that pick, but 288 Ardent never backs down!"`,
      `"A heavy hitter went under, but there's still buried treasure on the board!"`
    ],
    BANKER_CALL: [
      `"Bridge calling! The Banker is hailing us on the radio with an offer!"`,
      `"Incoming signal for 288 Ardent! Do we drop anchor and take the deal or sail on?"`
    ],
    DEAL_ACCEPTED: [
      `"DEAL ACCEPTED! Bravo Zulu—give a massive cheer for our 288 Ardent champion!"`,
      `"Anchored in a great win! Way to steer the ship!"`
    ],
    NO_DECLINED: [
      `"NO DEAL! Full speed ahead—this cadet has nerves of steel!"`,
      `"Refused! Hoist the sails and bring on the next round!"`
    ]
  }
};
THEME_HOST_BANTER['288-ardent-christmas'] = THEME_HOST_BANTER.christmas;

const DEFAULT_BRANDING = {
  eventTitle: "DEAL OR NO DEAL",
  eventSubtitle: "LIVE STAGE GAME SHOW",
  eventTag: "DND-15",
  showEventTag: true,
  showBoardAverage: true,
  bankerName: "BANKER"
};

class GameController {
  constructor() {
    this.prizes = this.loadPrizes();
    this.branding = this.loadBranding();
    this.cases = []; // Array of { number: 1..15, prize: PrizeObj, opened: bool }
    this.playerCaseNumber = null;
    this.currentRoundIndex = 0; // 0..4 for regular rounds
    this.casesToOpenThisRound = 0;
    this.casesOpenedThisRound = 0;
    this.gameState = 'SETUP'; // 'SELECT_CASE', 'ELIMINATING', 'BANKER_OFFER', 'FINAL_SWAP', 'GAME_OVER'
    this.currentOffer = null;
    this.dealAccepted = false;
    this.acceptedOfferValue = null;
    this.swapData = null;
    this.resultData = null;
    this.historyStack = [];
    this.allowMobilePlayerControl = true;
    try {
      this.christmasCaseStyle = localStorage.getItem('gander_christmas_case_style') || 'briefcases';
    } catch (e) {
      this.christmasCaseStyle = 'briefcases';
    }
    try {
      this.halloweenCaseStyle = localStorage.getItem('gander_halloween_case_style') || 'briefcases';
    } catch (e) {
      this.halloweenCaseStyle = 'briefcases';
    }

    this.broadcast = new BroadcastChannel('gander_deal_broadcast');
    this.broadcast.onmessage = (e) => {
      if (e.data && e.data.type === 'REQUEST_STATE') {
        this.broadcastState();
      }
    };

    // Mute Host laptop audio by default so sound ONLY plays on the Casted Spectator TV window!
    sounds.muted = true;

    this.initDOM();
    this.bindEvents();
    this.resetGame();

    // Set default sound button state to PA Audio Only
    if (this.elements.soundIcon && this.elements.soundText) {
      this.elements.soundIcon.textContent = '📺';
      this.elements.soundText.textContent = 'Spectator PA Audio Only (Host Muted)';
    }

    if (typeof mobilePeerManager !== 'undefined') {
      mobilePeerManager.initHost(
        (buzzData) => {
          sounds.playBuzzer();
          this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'buzzer' });
        },
        (voteData) => {
          this.audienceVoteData = voteData;
          this.updateStatusBanner(
            "AUDIENCE LIVE VOTE RESULT",
            `🤝 ${voteData.dealPct}% DEAL | 🚫 ${voteData.noDealPct}% NO DEAL (${voteData.total} Votes)`
          );
          this.broadcastState();
        },
        (data, conn) => {
          if (!data) return;
          if (data.type === 'REQUEST_STATE') {
            if (conn && conn.open) {
              conn.send({ type: 'STATE_UPDATE', state: this.buildState ? this.buildState() : {} });
            }
          } else if (data.type === 'PLAYER_ACTION') {
            this.handleMobilePlayerAction(data, conn);
          }
        }
      );
      mobilePeerManager.onConnectionsChangeCallback = () => this.refreshConnectedDevicesDropdown();
      mobilePeerManager.setMobileTarget('deal-mobile-spectator.html', true);
    }
  }

  // Load custom prizes from localStorage or default
  loadPrizes() {
    try {
      const saved = localStorage.getItem('gander_festival_prizes_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 15) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Could not load saved prizes, using defaults.", e);
    }
    return JSON.parse(JSON.stringify(DEFAULT_GANDER_PRIZES));
  }

  savePrizes(newPrizes) {
    this.prizes = newPrizes;
    try {
      localStorage.setItem('gander_festival_prizes_v3', JSON.stringify(newPrizes));
    } catch (e) {
      console.warn("Could not save prizes to localStorage.", e);
    }
  }

  loadBranding() {
    try {
      const saved = localStorage.getItem('gander_deal_branding');
      if (saved) {
        return Object.assign({}, DEFAULT_BRANDING, JSON.parse(saved));
      }
    } catch (e) {
      console.warn("Could not load branding settings, using defaults.", e);
    }
    return Object.assign({}, DEFAULT_BRANDING);
  }

  saveBranding(updatedBranding) {
    this.branding = updatedBranding;
    try {
      localStorage.setItem('gander_deal_branding', JSON.stringify(updatedBranding));
    } catch (e) {
      console.warn("Could not save branding settings.", e);
    }
    this.applyBranding();
    this.broadcastState();
  }

  applyBranding() {
    if (!this.branding) return;
    const b = this.branding;
    if (this.elements.brandEventTitle) this.elements.brandEventTitle.textContent = b.eventTitle || "DEAL OR NO DEAL";
    if (this.elements.brandEventSubtitle) this.elements.brandEventSubtitle.textContent = b.eventSubtitle || "LIVE STAGE GAME SHOW";
    if (this.elements.brandTagCode) this.elements.brandTagCode.textContent = b.eventTag || "DND-15";
    
    // Toggle header badge pill
    const flightBadge = document.querySelector('.flight-badge');
    if (flightBadge) {
      if (b.showEventTag === false) {
        flightBadge.classList.add('hidden');
      } else {
        flightBadge.classList.remove('hidden');
      }
    }

    document.title = `${b.eventTitle || "Deal or No Deal"} - Host Control`;
    if (b.defaultTheme && b.defaultTheme !== this.theme) {
      this.setTheme(b.defaultTheme);
      if (this.elements.themeSelect) this.elements.themeSelect.value = b.defaultTheme;
    }
  }

  initDOM() {
    this.elements = {
      brandEventTitle: document.getElementById('brand-event-title'),
      brandEventSubtitle: document.getElementById('brand-event-subtitle'),
      brandTagCode: document.getElementById('brand-tag-code'),
      lowPrizesList: document.getElementById('low-prizes-list'),
      highPrizesList: document.getElementById('high-prizes-list'),
      briefcaseGrid: document.getElementById('briefcase-grid'),
      statusHeading: document.getElementById('status-heading'),
      statusSubtext: document.getElementById('status-subtext'),
      hostBanterQuote: document.getElementById('host-banter-quote'),
      playerCaseSlot: document.getElementById('player-case-slot'),
      roundIndicator: document.getElementById('round-indicator'),

      // Settings Navigation Tabs & Form Fields
      tabBrandingBtn: document.getElementById('tab-branding-btn'),
      tabPrizesBtn: document.getElementById('tab-prizes-btn'),
      sectionBranding: document.getElementById('section-branding'),
      sectionPrizes: document.getElementById('section-prizes'),
      settingEventTitle: document.getElementById('setting-event-title'),
      settingEventSubtitle: document.getElementById('setting-event-subtitle'),
      settingEventTag: document.getElementById('setting-event-tag'),
      settingShowTag: document.getElementById('setting-show-tag'),
      settingShowBoardAvg: document.getElementById('setting-show-board-avg'),
      settingBankerName: document.getElementById('setting-banker-name'),
      settingTheme: document.getElementById('setting-theme'),

      // Modals
      caseRevealModal: document.getElementById('case-reveal-modal'),
      revealCaseTitle: document.getElementById('reveal-case-title'),
      revealPrizeValue: document.getElementById('reveal-prize-value'),
      revealStatusNote: document.getElementById('reveal-status-note'),
      revealPrizeBox: document.getElementById('reveal-prize-box'),
      continueRevealBtn: document.getElementById('continue-reveal-btn'),
      continueBtnText: document.getElementById('continue-btn-text'),

      adminModal: document.getElementById('admin-modal'),
      adminBtn: document.getElementById('admin-btn'),
      closeAdminBtn: document.getElementById('close-admin-btn'),
      prizeForm: document.getElementById('prize-form'),
      prizePresetSelect: document.getElementById('prize-preset-select'),
      loadPresetBtn: document.getElementById('load-preset-btn'),
      savePresetBtn: document.getElementById('save-preset-btn'),
      deletePresetBtn: document.getElementById('delete-preset-btn'),
      resetDefaultPrizesBtn: document.getElementById('reset-default-prizes-btn'),
      savePrizesBtn: document.getElementById('save-prizes-btn'),
      settingSfxVolume: document.getElementById('setting-sfx-volume'),
      settingAmbientVolume: document.getElementById('setting-ambient-volume'),
      sfxVolLabel: document.getElementById('sfx-vol-label'),
      ambientVolLabel: document.getElementById('ambient-vol-label'),
      testTvAudioBtn: document.getElementById('test-tv-audio-btn'),

      bankerModal: document.getElementById('banker-modal'),
      offerTypeBadge: document.getElementById('offer-type-badge'),
      bankerTitleHeading: document.getElementById('banker-title-heading'),
      offerLabelHeading: document.getElementById('offer-label-heading'),
      bankerOfferCard: document.getElementById('banker-offer-card'),
      bankerOfferDisplay: document.getElementById('banker-offer-display'),
      bankerPhysicalDisplay: document.getElementById('banker-physical-display'),
      bankerEvMeta: document.getElementById('banker-ev-meta'),
      dealBtn: document.getElementById('deal-btn'),
      noDealBtn: document.getElementById('no-deal-btn'),

      tabSuggestedBtn: document.getElementById('tab-suggested-btn'),
      tabCustomBtn: document.getElementById('tab-custom-btn'),
      customOfferBox: document.getElementById('custom-offer-box'),
      customOfferAmount: document.getElementById('custom-offer-amount'),
      customOfferPrize: document.getElementById('custom-offer-prize'),
      applyCustomOfferBtn: document.getElementById('apply-custom-offer-btn'),

      broadcastOfferBtn: document.getElementById('broadcast-offer-btn'),
      broadcastLiveTag: document.getElementById('broadcast-live-tag'),

      swapModal: document.getElementById('swap-modal'),
      swapPlayerCaseNum: document.getElementById('swap-player-case-num'),
      swapOtherCaseNum: document.getElementById('swap-other-case-num'),
      keepCaseBtn: document.getElementById('keep-case-btn'),
      swapCaseBtn: document.getElementById('swap-case-btn'),

      resultModal: document.getElementById('result-modal'),
      resultIcon: document.getElementById('result-icon'),
      resultTitle: document.getElementById('result-title'),
      resultSubtitle: document.getElementById('result-subtitle'),
      resultPrizeValue: document.getElementById('result-prize-value'),
      resultCaseInfo: document.getElementById('result-case-info'),
      playAgainBtn: document.getElementById('play-again-btn'),

      soundBtn: document.getElementById('sound-btn'),
      soundIcon: document.getElementById('sound-icon'),
      soundText: document.getElementById('sound-text'),
      peekToggleBtn: document.getElementById('peek-toggle-btn'),
      peekText: document.getElementById('peek-text'),
      peekIcon: document.getElementById('peek-icon'),
      themeSelect: document.getElementById('theme-select'),
      christmasCaseStyleSelect: document.getElementById('christmas-case-style'),
      settingChristmasCaseStyle: document.getElementById('setting-christmas-case-style'),
      halloweenCaseStyleSelect: document.getElementById('halloween-case-style'),
      settingHalloweenCaseStyle: document.getElementById('setting-halloween-case-style'),
      ambientSelect: document.getElementById('ambient-select'),
      spectatorBtn: document.getElementById('spectator-btn'),
      resetBuzzersBtn: document.getElementById('reset-buzzers-btn'),
      allowMobilePlayerToggle: document.getElementById('allow-mobile-player-toggle'),
      activePlayerDeviceSelect: document.getElementById('active-player-device-select'),
      undoBtn: document.getElementById('undo-btn'),
      resetBtn: document.getElementById('reset-btn')
    };

    this.soundFxBtns = document.querySelectorAll('.sound-fx-btn');
  }

  setTheme(themeName) {
    this.theme = themeName;
    document.documentElement.setAttribute('data-theme', themeName);
    document.body.setAttribute('data-theme', themeName);
    document.documentElement.setAttribute('data-christmas-cases', this.christmasCaseStyle);
    document.body.setAttribute('data-christmas-cases', this.christmasCaseStyle);
    document.documentElement.setAttribute('data-halloween-cases', this.halloweenCaseStyle);
    document.body.setAttribute('data-halloween-cases', this.halloweenCaseStyle);
    if (this.elements.christmasCaseStyleSelect) {
      this.elements.christmasCaseStyleSelect.value = this.christmasCaseStyle;
    }
    if (this.elements.settingChristmasCaseStyle) {
      this.elements.settingChristmasCaseStyle.value = this.christmasCaseStyle;
    }
    if (this.elements.halloweenCaseStyleSelect) {
      this.elements.halloweenCaseStyleSelect.value = this.halloweenCaseStyle;
    }
    if (this.elements.settingHalloweenCaseStyle) {
      this.elements.settingHalloweenCaseStyle.value = this.halloweenCaseStyle;
    }
    if (typeof mobilePeerManager !== 'undefined' && mobilePeerManager.setTheme) {
      mobilePeerManager.setTheme(themeName);
    }
    const banterBank = THEME_HOST_BANTER[themeName] || THEME_HOST_BANTER.default;
    if (this.elements.hostBanterQuote && banterBank && banterBank.START) {
      this.elements.hostBanterQuote.textContent = banterBank.START[0];
    }
    this.broadcastState();
  }

  setChristmasCaseStyle(style) {
    this.christmasCaseStyle = style === 'presents' ? 'presents' : 'briefcases';
    try {
      localStorage.setItem('gander_christmas_case_style', this.christmasCaseStyle);
    } catch (e) {}
    if (this.elements.christmasCaseStyleSelect) {
      this.elements.christmasCaseStyleSelect.value = this.christmasCaseStyle;
    }
    if (this.elements.settingChristmasCaseStyle) {
      this.elements.settingChristmasCaseStyle.value = this.christmasCaseStyle;
    }
    document.documentElement.setAttribute('data-christmas-cases', this.christmasCaseStyle);
    document.body.setAttribute('data-christmas-cases', this.christmasCaseStyle);
    this.broadcastState();
  }

  setHalloweenCaseStyle(style) {
    this.halloweenCaseStyle = style === 'spooky' ? 'spooky' : 'briefcases';
    try {
      localStorage.setItem('gander_halloween_case_style', this.halloweenCaseStyle);
    } catch (e) {}
    if (this.elements.halloweenCaseStyleSelect) {
      this.elements.halloweenCaseStyleSelect.value = this.halloweenCaseStyle;
    }
    if (this.elements.settingHalloweenCaseStyle) {
      this.elements.settingHalloweenCaseStyle.value = this.halloweenCaseStyle;
    }
    document.documentElement.setAttribute('data-halloween-cases', this.halloweenCaseStyle);
    document.body.setAttribute('data-halloween-cases', this.halloweenCaseStyle);
    this.broadcastState();
  }

  setAmbient(ambientType) {
    this.ambient = ambientType;
    sounds.startAmbient(ambientType);
    if (this.broadcast) {
      this.broadcast.postMessage({ type: 'SET_AMBIENT', ambient: ambientType });
    }
  }

  bindEvents() {
    // Settings Nav Tabs (Branding vs Prizes)
    if (this.elements.tabBrandingBtn && this.elements.tabPrizesBtn) {
      this.elements.tabBrandingBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.elements.tabBrandingBtn.classList.add('active');
        this.elements.tabPrizesBtn.classList.remove('active');
        this.elements.sectionBranding.classList.remove('hidden');
        this.elements.sectionPrizes.classList.add('hidden');
      });

      this.elements.tabPrizesBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.elements.tabPrizesBtn.classList.add('active');
        this.elements.tabBrandingBtn.classList.remove('active');
        this.elements.sectionPrizes.classList.remove('hidden');
        this.elements.sectionBranding.classList.add('hidden');
      });
    }

    if (this.elements.themeSelect) {
      this.elements.themeSelect.addEventListener('change', (e) => {
        sounds.playSelect();
        this.setTheme(e.target.value);
      });
    }

    if (this.elements.christmasCaseStyleSelect) {
      this.elements.christmasCaseStyleSelect.addEventListener('change', (e) => {
        sounds.playSelect();
        this.setChristmasCaseStyle(e.target.value);
      });
    }

    if (this.elements.settingChristmasCaseStyle) {
      this.elements.settingChristmasCaseStyle.addEventListener('change', (e) => {
        sounds.playSelect();
        this.setChristmasCaseStyle(e.target.value);
      });
    }

    if (this.elements.halloweenCaseStyleSelect) {
      this.elements.halloweenCaseStyleSelect.addEventListener('change', (e) => {
        sounds.playSelect();
        this.setHalloweenCaseStyle(e.target.value);
      });
    }

    if (this.elements.settingHalloweenCaseStyle) {
      this.elements.settingHalloweenCaseStyle.addEventListener('change', (e) => {
        sounds.playSelect();
        this.setHalloweenCaseStyle(e.target.value);
      });
    }

    if (this.elements.ambientSelect) {
      this.elements.ambientSelect.addEventListener('change', (e) => {
        sounds.playSelect();
        this.setAmbient(e.target.value);
      });
    }

    // Host X-Ray Peek Mode Toggle
    if (this.elements.peekToggleBtn) {
      this.elements.peekToggleBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.hostPeekMode = !this.hostPeekMode;
        if (this.hostPeekMode) {
          this.elements.peekToggleBtn.classList.add('peek-active');
          this.elements.peekText.textContent = 'Host Peek ON 👁️';
        } else {
          this.elements.peekToggleBtn.classList.remove('peek-active');
          this.elements.peekText.textContent = 'Host Peek OFF';
        }
        this.renderBriefcases();
      });
    }
    // Soundboard Console buttons
    if (this.soundFxBtns) {
      this.soundFxBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const sound = btn.dataset.sound;
          if (sound === 'stop') {
            sounds.stopAll();
            if (this.broadcast) this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'stop' });
          } else {
            if (sound === 'open') sounds.playOpen();
            else if (sound === 'ring') sounds.startRing();
            else if (sound === 'banker') sounds.playBanker();
            else if (sound === 'deal') sounds.playDeal();
            else if (sound === 'noDeal') sounds.playNoDeal();
            else if (sound === 'win') sounds.playFanfare();
            else if (sound === 'theme') sounds.playTheme();

            if (this.broadcast) this.broadcast.postMessage({ type: 'PLAY_SOUND', sound });
          }
        });
      });
    }

    // Push Offer to Spectator Screen
    this.elements.broadcastOfferBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.offerBroadcasted = true;
      this.elements.broadcastOfferBtn.classList.add('hidden');
      this.elements.broadcastLiveTag.classList.remove('hidden');

      sounds.playBanker();
      if (this.broadcast) this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'banker' });
      this.broadcastState();
    });
    // Reveal Continue button
    this.elements.continueRevealBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.elements.caseRevealModal.classList.add('hidden');
      this.revealData = null;
      this.broadcastState();

      if (this.pendingNextStep === 'BANKER_OFFER') {
        this.pendingNextStep = null;
        this.triggerBankerOffer();
      }
    });

    // Offer Tabs (Suggested vs Custom Host Offer)
    this.elements.tabSuggestedBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.elements.tabSuggestedBtn.classList.add('active');
      this.elements.tabCustomBtn.classList.remove('active');
      this.elements.customOfferBox.classList.add('hidden');

      if (this.suggestedOffer) {
        this.currentOffer = Object.assign({}, this.suggestedOffer);
        this.renderActiveOfferUI();
      }
    });

    this.elements.tabCustomBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.elements.tabCustomBtn.classList.add('active');
      this.elements.tabSuggestedBtn.classList.remove('active');
      this.elements.customOfferBox.classList.remove('hidden');

      if (this.suggestedOffer && !this.elements.customOfferAmount.value) {
        this.elements.customOfferAmount.value = this.suggestedOffer.offerAmount;
      }
    });

    this.elements.applyCustomOfferBtn.addEventListener('click', () => {
      sounds.playSelect();
      const customVal = parseFloat(this.elements.customOfferAmount.value) || 0;
      const customPrize = this.elements.customOfferPrize.value.trim();

      let formatted = "";
      if (Number.isInteger(customVal)) {
        formatted = "$" + customVal.toLocaleString('en-US');
      } else {
        formatted = "$" + customVal.toFixed(2);
      }

      this.currentOffer = {
        isCustom: true,
        offerAmount: customVal,
        formattedOffer: formatted,
        physicalPrize: customPrize,
        ev: this.suggestedOffer ? this.suggestedOffer.ev : 0
      };

      this.renderActiveOfferUI();
    });
    // Toolbar controls
    this.elements.soundBtn.addEventListener('click', () => {
      const isMuted = sounds.toggleMute();
      this.elements.soundIcon.textContent = isMuted ? '📺' : '🔊';
      this.elements.soundText.textContent = isMuted ? 'Spectator PA Audio Only (Host Muted)' : 'Host Laptop Audio ON';
    });

    this.elements.spectatorBtn.addEventListener('click', () => {
      sounds.playSelect();
      window.open('spectator.html', 'GanderFestivalSpectator', 'width=1400,height=900,menubar=no,toolbar=no,location=no');
      setTimeout(() => this.broadcastState(), 400);
    });

    this.elements.resetBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.resetGame();
    });

    if (this.elements.allowMobilePlayerToggle) {
      this.elements.allowMobilePlayerToggle.checked = this.allowMobilePlayerControl;
      this.elements.allowMobilePlayerToggle.addEventListener('change', (e) => {
        this.allowMobilePlayerControl = !!e.target.checked;
        this.broadcastState();
      });
    }

    if (this.elements.activePlayerDeviceSelect) {
      this.elements.activePlayerDeviceSelect.addEventListener('change', (e) => {
        if (typeof mobilePeerManager !== 'undefined') {
          mobilePeerManager.setActivePlayerPeerId(e.target.value || null);
        }
        this.broadcastState();
      });
    }

    if (this.elements.undoBtn) {
      this.elements.undoBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.undoLastAction();
      });
    }

    if (this.elements.loadPresetBtn) {
      this.elements.loadPresetBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.loadSelectedPreset();
      });
    }

    if (this.elements.savePresetBtn) {
      this.elements.savePresetBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.saveCurrentAsPreset();
      });
    }

    if (this.elements.deletePresetBtn) {
      this.elements.deletePresetBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.deleteSelectedPreset();
      });
    }

    if (this.elements.settingSfxVolume) {
      this.elements.settingSfxVolume.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10) / 100;
        if (this.elements.sfxVolLabel) this.elements.sfxVolLabel.textContent = `${e.target.value}%`;
        if (sounds.setSfxVolume) sounds.setSfxVolume(val);
        if (this.broadcast) this.broadcast.postMessage({ type: 'SET_VOLUMES', sfx: val, ambient: sounds.ambientVolume });
      });
    }

    if (this.elements.settingAmbientVolume) {
      this.elements.settingAmbientVolume.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10) / 100;
        if (this.elements.ambientVolLabel) this.elements.ambientVolLabel.textContent = `${e.target.value}%`;
        if (sounds.setAmbientVolume) sounds.setAmbientVolume(val);
        if (this.broadcast) this.broadcast.postMessage({ type: 'SET_VOLUMES', sfx: sounds.sfxVolume, ambient: val });
      });
    }

    if (this.elements.testTvAudioBtn) {
      this.elements.testTvAudioBtn.addEventListener('click', () => {
        sounds.playSelect();
        if (this.broadcast) this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'open' });
      });
    }

    const qrBtn = document.getElementById('qr-btn');
    const qrModal = document.getElementById('qr-modal');
    const closeQrBtn = document.getElementById('close-qr-btn');
    const resetBuzzersBtn = document.getElementById('reset-buzzers-btn');
    if (this.elements.resetBuzzersBtn) {
      this.elements.resetBuzzersBtn.addEventListener('click', () => {
        if (typeof mobilePeerManager !== 'undefined') mobilePeerManager.resetBuzzers();
      });
    }

    if (qrBtn && qrModal) {
      qrBtn.addEventListener('click', () => {
        sounds.playSelect();
        this.refreshConnectedDevicesDropdown();
        qrModal.classList.remove('hidden');
      });
    }

    if (closeQrBtn && qrModal) {
      closeQrBtn.addEventListener('click', () => qrModal.classList.add('hidden'));
    }

    // Admin modal
    this.elements.adminBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.openAdminModal();
    });

    this.elements.closeAdminBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.closeAdminModal();
    });

    this.elements.resetDefaultPrizesBtn.addEventListener('click', (e) => {
      e.preventDefault();
      sounds.playSelect();
      this.savePrizes(JSON.parse(JSON.stringify(DEFAULT_GANDER_PRIZES)));
      this.populateAdminForm();
      this.renderPrizeBoards();
    });

    this.elements.savePrizesBtn.addEventListener('click', (e) => {
      e.preventDefault();
      sounds.playSelect();
      this.saveAdminForm();
      this.closeAdminModal();
      this.resetGame();
    });

    // Banker modal
    this.elements.dealBtn.addEventListener('click', () => {
      sounds.stopRing();
      sounds.playDeal();
      this.handleDealAccepted();
    });

    this.elements.noDealBtn.addEventListener('click', () => {
      sounds.stopRing();
      sounds.playNoDeal();
      this.handleNoDealDeclined();
    });

    // Swap modal
    this.elements.keepCaseBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.elements.swapModal.classList.add('hidden');
      this.finishGameWithReveal(false); // keep case
    });

    this.elements.swapCaseBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.elements.swapModal.classList.add('hidden');
      this.finishGameWithReveal(true); // swap case
    });

    // Result modal
    this.elements.playAgainBtn.addEventListener('click', () => {
      sounds.playSelect();
      this.elements.resultModal.classList.add('hidden');
      this.resetGame();
    });
  }

  resetGame() {
    sounds.stopRing();
    this.playerCaseNumber = null;
    this.currentRoundIndex = 0;
    this.casesToOpenThisRound = ROUND_TARGETS[0];
    this.casesOpenedThisRound = 0;
    this.gameState = 'SELECT_CASE';
    this.dealAccepted = false;
    this.acceptedOfferValue = null;
    this.historyStack = [];
    this.allowMobilePlayerControl = true;
    this.updateUndoButton();

    // Shuffle prizes into 15 cases using Fisher-Yates for a uniform distribution
    const shuffledPrizes = [...this.prizes];
    for (let i = shuffledPrizes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledPrizes[i], shuffledPrizes[j]] = [shuffledPrizes[j], shuffledPrizes[i]];
    }

    this.cases = Array.from({ length: 15 }, (_, i) => ({
      number: i + 1,
      prize: shuffledPrizes[i],
      opened: false
    }));

    this.swapData = null;
    this.resultData = null;
    try {
      this.christmasCaseStyle = localStorage.getItem('gander_christmas_case_style') || 'briefcases';
    } catch (e) {
      this.christmasCaseStyle = 'briefcases';
    }
    try {
      this.halloweenCaseStyle = localStorage.getItem('gander_halloween_case_style') || 'briefcases';
    } catch (e) {
      this.halloweenCaseStyle = 'briefcases';
    }

    this.applyBranding();
    this.renderPrizeBoards();
    this.renderBriefcases();
    this.updatePodium();
    const eventName = this.branding ? this.branding.eventTitle : "DEAL OR NO DEAL";
    this.updateStatusBanner(`WELCOME TO ${eventName.toUpperCase()}`, "Click any briefcase to select your personal case!", 'START');
    this.broadcastState();
  }

  renderPrizeBoards() {
    const sortedPrizes = [...this.prizes].sort((a, b) => a.numValue - b.numValue);
    const lowPrizes = sortedPrizes.slice(0, 8);
    const highPrizes = sortedPrizes.slice(8, 15);

    const isEliminated = (prizeObj) => {
      // Checked against opened cases
      return this.cases.some(c => c.opened && c.prize.id === prizeObj.id);
    };

    // Low Prizes List
    this.elements.lowPrizesList.innerHTML = lowPrizes.map(p => `
      <div class="prize-card ${isEliminated(p) ? 'eliminated' : ''}" data-prize-id="${p.id}">
        <span class="prize-name">${p.name}</span>
      </div>
    `).join('');

    // High Prizes List
    this.elements.highPrizesList.innerHTML = highPrizes.map(p => `
      <div class="prize-card ${p.numValue >= 50 ? 'grand-prize' : ''} ${isEliminated(p) ? 'eliminated' : ''}" data-prize-id="${p.id}">
        <span class="prize-name">${p.name}</span>
      </div>
    `).join('');
  }

  renderBriefcases() {
    this.elements.briefcaseGrid.className = "host-case-matrix";
    this.elements.briefcaseGrid.innerHTML = this.cases.map(c => {
      let extraClasses = '';
      let statusTag = `CASE #${c.number}`;

      if (c.number === this.playerCaseNumber) {
        extraClasses += ' selected-player';
        statusTag = 'PERSONAL CASE';
      }

      if (c.opened) {
        extraClasses += ' opened';
        if (c.prize.numValue >= 10) extraClasses += ' high-value';
        statusTag = 'REVEALED';
      }

      return `
        <button class="host-case-btn ${extraClasses}" data-case-num="${c.number}" type="button">
          <span class="host-case-num">${c.number}</span>
          <span class="host-case-tag">${statusTag}</span>
          ${this.hostPeekMode && !c.opened ? `<div class="host-peek-badge">👁️ ${c.prize.name}</div>` : ''}
          ${c.opened ? `<div class="host-case-revealed">${c.prize.name}</div>` : ''}
        </button>
      `;
    }).join('');

    // Bind briefcase clicks
    this.elements.briefcaseGrid.querySelectorAll('.host-case-btn').forEach(el => {
      el.addEventListener('click', () => {
        const caseNum = parseInt(el.getAttribute('data-case-num'));
        this.handleCaseClick(caseNum);
      });
    });
  }

  updatePodium() {
    if (!this.playerCaseNumber) {
      this.elements.playerCaseSlot.innerHTML = `<span class="empty-slot-text">No Case Chosen</span>`;
      this.elements.playerCaseSlot.classList.remove('has-case');
      this.elements.roundIndicator.textContent = "ROUND 1: SELECT YOUR CASE";
    } else {
      this.elements.playerCaseSlot.innerHTML = `
        <div class="sealed-case-display">
          <span class="badge-icon">🧳</span>
          <span class="sealed-case-num">#${this.playerCaseNumber}</span>
        </div>
      `;
      this.elements.playerCaseSlot.classList.add('has-case');
      
      if (this.gameState === 'ELIMINATING') {
        const remainingToOpen = this.casesToOpenThisRound - this.casesOpenedThisRound;
        this.elements.roundIndicator.textContent = `ROUND ${this.currentRoundIndex + 1}: OPEN ${remainingToOpen} MORE CASE${remainingToOpen > 1 ? 'S' : ''}`;
      } else if (this.gameState === 'BANKER_OFFER') {
        const bankerName = (this.branding && this.branding.bankerName) ? this.branding.bankerName.toUpperCase() : "THE BANKER";
        this.elements.roundIndicator.textContent = `${bankerName} CALLING!`;
      } else if (this.gameState === 'FINAL_SWAP') {
        this.elements.roundIndicator.textContent = `FINAL CASE DECISION`;
      }
    }
  }

  updateStatusBanner(heading, subtext, banterType = null) {
    this.elements.statusHeading.textContent = heading;
    this.elements.statusSubtext.textContent = subtext;

    const banterBank = THEME_HOST_BANTER[this.theme] || THEME_HOST_BANTER.default;
    if (banterType && banterBank[banterType]) {
      const quotes = banterBank[banterType];
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
      if (this.elements.hostBanterQuote) {
        this.elements.hostBanterQuote.textContent = randomQuote;
      }
    }
  }

  pushUndoSnapshot() {
    this.historyStack.push({
      playerCaseNumber: this.playerCaseNumber,
      currentRoundIndex: this.currentRoundIndex,
      casesToOpenThisRound: this.casesToOpenThisRound,
      casesOpenedThisRound: this.casesOpenedThisRound,
      gameState: this.gameState,
      dealAccepted: this.dealAccepted,
      acceptedOfferValue: this.acceptedOfferValue,
      openedCaseNums: this.cases.filter(c => c.opened).map(c => c.number),
      statusHeading: this.elements.statusHeading ? this.elements.statusHeading.textContent : '',
      statusSubtext: this.elements.statusSubtext ? this.elements.statusSubtext.textContent : ''
    });
    this.updateUndoButton();
  }

  updateUndoButton() {
    if (this.elements && this.elements.undoBtn) {
      this.elements.undoBtn.disabled = !this.historyStack || this.historyStack.length === 0;
    }
  }

  undoLastAction() {
    if (!this.historyStack || this.historyStack.length === 0) return;
    const snap = this.historyStack.pop();
    sounds.stopRing();
    this.playerCaseNumber = snap.playerCaseNumber;
    this.currentRoundIndex = snap.currentRoundIndex;
    this.casesToOpenThisRound = snap.casesToOpenThisRound;
    this.casesOpenedThisRound = snap.casesOpenedThisRound;
    this.gameState = snap.gameState;
    this.dealAccepted = snap.dealAccepted;
    this.acceptedOfferValue = snap.acceptedOfferValue;
    this.pendingNextStep = null;
    this.revealData = null;
    this.swapData = null;
    this.resultData = null;

    const openedSet = new Set(snap.openedCaseNums || []);
    this.cases.forEach(c => { c.opened = openedSet.has(c.number); });

    if (this.elements.caseRevealModal) this.elements.caseRevealModal.classList.add('hidden');
    if (this.elements.bankerModal) this.elements.bankerModal.classList.add('hidden');
    if (this.elements.swapModal) this.elements.swapModal.classList.add('hidden');
    if (this.elements.resultModal) this.elements.resultModal.classList.add('hidden');

    this.renderBriefcases();
    this.renderPrizeBoards();
    this.updatePodium();
    this.updateStatusBanner(snap.statusHeading, snap.statusSubtext);
    this.updateUndoButton();
    this.broadcastState();
  }

  handleCaseClick(caseNum) {
    const targetCase = this.cases.find(c => c.number === caseNum);
    if (!targetCase) return;

    if (this.gameState === 'SELECT_CASE') {
      this.pushUndoSnapshot();
      // Select player's case
      sounds.playSelect();
      this.playerCaseNumber = caseNum;
      this.gameState = 'ELIMINATING';
      this.currentRoundIndex = 0;
      this.casesToOpenThisRound = ROUND_TARGETS[0];
      this.casesOpenedThisRound = 0;

      this.renderBriefcases();
      this.updatePodium();
      const bankerName = (this.branding && this.branding.bankerName) ? this.branding.bankerName.toUpperCase() : "THE BANKER";
      this.updateStatusBanner(
        `CASE #${this.playerCaseNumber} IS SEALED & DELIVERED TO ${bankerName}!`,
        `Round 1: Click ${this.casesToOpenThisRound} briefcases to eliminate prizes from the board.`,
        'START'
      );
      this.broadcastState();
    } else if (this.gameState === 'ELIMINATING') {
      if (caseNum === this.playerCaseNumber || targetCase.opened) return;
      this.pushUndoSnapshot();

      // 1. Play 3D flip animation & opening sound
      sounds.playOpen();
      const caseEl = document.querySelector(`.host-case-btn[data-case-num="${caseNum}"]`);
      if (caseEl) {
        caseEl.classList.add('opening-anim');
      }

      // Mark as opened
      targetCase.opened = true;
      this.casesOpenedThisRound++;

      this.renderBriefcases();
      this.renderPrizeBoards();

      const remainingInRound = this.casesToOpenThisRound - this.casesOpenedThisRound;
      const isHighValue = targetCase.prize.numValue >= 10;
      let continueBtnText = "CONTINUE GAME ➡️";
      let statusNote = "";

      if (remainingInRound > 0) {
        this.pendingNextStep = 'CONTINUE';
        statusNote = `Eliminated from the board! Open ${remainingInRound} more case${remainingInRound > 1 ? 's' : ''} in Round ${this.currentRoundIndex + 1}.`;
        continueBtnText = "CONTINUE GAME ➡️";

        this.updateStatusBanner(
          `REVEALED: ${targetCase.prize.name}!`,
          `Open ${remainingInRound} more case${remainingInRound > 1 ? 's' : ''} before the Banker calls.`,
          isHighValue ? 'HIGH_REVEAL' : 'LOW_REVEAL'
        );
      } else {
        // Last case of the round!
        this.pendingNextStep = 'BANKER_OFFER';
        statusNote = `Round ${this.currentRoundIndex + 1} Complete! The Banker is calling with an offer!`;
        continueBtnText = "ANSWER BANKER CALL 📞";

        this.updateStatusBanner(
          `REVEALED: ${targetCase.prize.name}!`,
          `Round ${this.currentRoundIndex + 1} complete! Click to answer the Banker's call.`,
          isHighValue ? 'HIGH_REVEAL' : 'LOW_REVEAL'
        );
      }

      this.updatePodium();

      // Show Case Reveal Modal
      this.elements.revealCaseTitle.textContent = `BRIEFCASE #${targetCase.number}`;
      this.elements.revealPrizeValue.textContent = targetCase.prize.name;
      this.elements.revealStatusNote.textContent = statusNote;
      this.elements.continueBtnText.textContent = continueBtnText;
      this.elements.revealPrizeBox.className = `reveal-prize-box ${isHighValue ? 'high-value' : ''}`;
      this.elements.caseRevealModal.classList.remove('hidden');

      this.revealData = {
        caseNum: targetCase.number,
        prizeName: targetCase.prize.name,
        isHigh: isHighValue,
        note: statusNote
      };

      this.broadcastState();
    }
  }

  triggerBankerOffer() {
    this.audienceVoteData = null;
    if (typeof mobilePeerManager !== 'undefined' && mobilePeerManager.resetVotes) mobilePeerManager.resetVotes();
    this.gameState = 'BANKER_OFFER';
    this.offerBroadcasted = false;
    this.updatePodium();
    const bankerName = (this.branding && this.branding.bankerName) ? this.branding.bankerName : "The Banker";
    this.updateStatusBanner("INCOMING OFFER...", `${bankerName} is transmitting a deal offer!`, 'BANKER_CALL');

    // Get unrevealed prizes
    const remainingPrizes = this.cases.filter(c => !c.opened).map(c => c.prize);
    this.suggestedOffer = FlightControllerBanker.calculateOffer(remainingPrizes, this.currentRoundIndex + 1);
    this.currentOffer = Object.assign({}, this.suggestedOffer);

    // Reset tab states & custom prize inputs
    this.elements.tabSuggestedBtn.classList.add('active');
    this.elements.tabCustomBtn.classList.remove('active');
    this.elements.customOfferBox.classList.add('hidden');
    this.elements.customOfferAmount.value = this.suggestedOffer.offerAmount;
    if (this.elements.customOfferPrize) {
      this.elements.customOfferPrize.value = '';
    }

    // Staging button reset
    this.elements.broadcastOfferBtn.classList.remove('hidden');
    this.elements.broadcastLiveTag.classList.add('hidden');

    this.renderActiveOfferUI();

    sounds.startRing();
    this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'ring' });
    this.elements.bankerModal.classList.remove('hidden');
    this.broadcastState();
  }

  renderActiveOfferUI() {
    if (!this.currentOffer) return;

    if (this.currentOffer.isCustom) {
      this.elements.offerLabelHeading.textContent = "HOST OFFER";
      this.elements.offerTypeBadge.textContent = "SPECIAL HOST OFFER";
      this.elements.bankerTitleHeading.textContent = "HOST OFFER PRESENTED!";
      this.elements.bankerOfferCard.classList.add('custom-host-card');

      if (this.currentOffer.physicalPrize) {
        this.elements.bankerPhysicalDisplay.textContent = `+ ${this.currentOffer.physicalPrize}`;
        this.elements.bankerPhysicalDisplay.classList.remove('hidden');
      } else {
        this.elements.bankerPhysicalDisplay.classList.add('hidden');
      }
    } else {
      const bankerName = (this.branding && this.branding.bankerName) ? this.branding.bankerName.toUpperCase() : "BANKER";
      this.elements.offerLabelHeading.textContent = `${bankerName} OFFER`;
      this.elements.offerTypeBadge.textContent = "INCOMING TRANSMISSION";
      this.elements.bankerTitleHeading.textContent = `${bankerName} CALLING...`;
      this.elements.bankerOfferCard.classList.remove('custom-host-card');
      this.elements.bankerPhysicalDisplay.classList.add('hidden');
    }

    this.elements.bankerOfferDisplay.textContent = this.currentOffer.formattedOffer;
    if (this.elements.bankerEvMeta) {
      const showAvg = !this.branding || this.branding.showBoardAverage !== false;
      this.elements.bankerEvMeta.textContent = `Board Average EV: $${this.currentOffer.ev || 0}`;
      this.elements.bankerEvMeta.classList.toggle('hidden', !showAvg);
    }

    this.broadcastState();
  }

  handleDealAccepted() {
    sounds.stopRing();
    this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'stopRing' });
    this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'deal' });
    this.elements.bankerModal.classList.add('hidden');
    this.dealAccepted = true;

    let dealValue = this.currentOffer.formattedOffer;
    if (this.currentOffer.physicalPrize) {
      dealValue += ` + ${this.currentOffer.physicalPrize}`;
    }
    this.acceptedOfferValue = dealValue;
    this.gameState = 'GAME_OVER';

    const playerCase = this.cases.find(c => c.number === this.playerCaseNumber);

    this.showResultModal({
      icon: '🤝',
      title: 'DEAL ACCEPTED!',
      subtitle: `You accepted ${this.currentOffer.isCustom ? 'the Host Offer' : "the Banker's offer"}!`,
      prizeValue: this.acceptedOfferValue,
      caseInfo: `Your original sealed Case #${this.playerCaseNumber} contained: ${playerCase.prize.name}`
    });

    startConfetti();
    this.broadcastState();
  }

  handleNoDealDeclined() {
    sounds.stopRing();
    this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'stopRing' });
    this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'nodeal' });
    this.elements.bankerModal.classList.add('hidden');
    if (this.elements.customOfferPrize) {
      this.elements.customOfferPrize.value = '';
    }
    this.currentRoundIndex++;

    // Check how many unopened non-player cases remain
    const unrevealedCases = this.cases.filter(c => !c.opened && c.number !== this.playerCaseNumber);

    if (unrevealedCases.length === 1) {
      // Down to final 2 cases! (Player Case + 1 remaining case)
      this.triggerFinalSwap(unrevealedCases[0]);
    } else if (this.currentRoundIndex < ROUND_TARGETS.length) {
      // Continue to next round
      this.gameState = 'ELIMINATING';
      this.casesToOpenThisRound = ROUND_TARGETS[this.currentRoundIndex];
      this.casesOpenedThisRound = 0;
      this.updatePodium();
      this.updateStatusBanner(
        `ROUND ${this.currentRoundIndex + 1} STARTED`,
        `Open ${this.casesToOpenThisRound} briefcase${this.casesToOpenThisRound > 1 ? 's' : ''} to continue.`
      );
      this.broadcastState();
    } else {
      // Extended Round 5+ (open 1 case per round)
      this.gameState = 'ELIMINATING';
      this.casesToOpenThisRound = 1;
      this.casesOpenedThisRound = 0;
      this.updatePodium();
      this.updateStatusBanner(
        `FINAL ELIMINATIONS`,
        `Open 1 briefcase to continue.`
      );
      this.broadcastState();
    }
  }

  triggerFinalSwap(otherCase) {
    this.gameState = 'FINAL_SWAP';
    this.swapData = { playerNum: this.playerCaseNumber, otherNum: otherCase.number };
    this.updatePodium();
    this.updateStatusBanner("THE FINAL CHOICE", "Will you keep your original sealed case or swap with the last remaining case?");

    this.elements.swapPlayerCaseNum.textContent = `#${this.playerCaseNumber}`;
    this.elements.swapOtherCaseNum.textContent = `#${otherCase.number}`;

    this.elements.swapModal.classList.remove('hidden');
    this.broadcastState();
  }

  getThemeIcon() {
    const icons = {
      christmas: '🎄',
      '288-ardent-christmas': '🎄',
      '288-ardent': '⚓',
      halloween: '🎃',
      'new-years': '🎆',
      'golden-sunset': '🌅',
      'night-radar': '📡',
      'crimson-vip': '🍷',
      'neon-cyber': '🔮',
      'emerald-gala': '💎',
      'midnight-amethyst': '🌌',
      'runway-blue': '🏆'
    };
    return icons[this.theme] || '🏆';
  }

  finishGameWithReveal(didSwap) {
    this.gameState = 'GAME_OVER';

    const playerCase = this.cases.find(c => c.number === this.playerCaseNumber);
    const otherCase = this.cases.find(c => !c.opened && c.number !== this.playerCaseNumber);

    const winningCase = didSwap ? otherCase : playerCase;
    const losingCase = didSwap ? playerCase : otherCase;
    const eventName = (this.branding && this.branding.eventTitle) ? this.branding.eventTitle.trim() : 'Deal or No Deal';
    const itemWord = ((this.theme === 'christmas' || this.theme === '288-ardent-christmas') && this.christmasCaseStyle === 'presents') ? 'Present' : 'Case';

    sounds.playFanfare();
    this.broadcast.postMessage({ type: 'PLAY_SOUND', sound: 'fanfare' });
    startConfetti();

    this.showResultModal({
      icon: this.getThemeIcon(),
      title: didSwap ? `SWAPPED & WON!` : `KEPT CASE #${playerCase.number}!`,
      subtitle: `${eventName} Final ${itemWord} Reveal!`,
      prizeValue: winningCase.prize.name,
      caseInfo: `The other ${itemWord.toLowerCase()} (#${losingCase.number}) contained: ${losingCase.prize.name}`
    });
    this.broadcastState();
  }

  showResultModal({ icon, title, subtitle, prizeValue, caseInfo }) {
    this.resultData = { icon, title, subtitle, prizeValue, caseInfo };
    this.elements.resultIcon.textContent = icon;
    this.elements.resultTitle.textContent = title;
    this.elements.resultSubtitle.textContent = subtitle;
    this.elements.resultPrizeValue.textContent = prizeValue;
    this.elements.resultCaseInfo.textContent = caseInfo;
    this.elements.resultModal.classList.remove('hidden');
  }

  refreshConnectedDevicesDropdown() {
    const sel = this.elements ? this.elements.activePlayerDeviceSelect : null;
    if (!sel || typeof mobilePeerManager === 'undefined') return;
    const devices = mobilePeerManager.getConnectedDevices();
    if (devices.length === 0) {
      sel.innerHTML = `<option value="">-- No Phones Connected (Spectators Only) --</option>`;
      return;
    }
    const activeId = mobilePeerManager.activePlayerPeerId || '';
    sel.innerHTML = `<option value="">-- None (All Spectators) --</option>` +
      devices.map(d => `<option value="${d.peerId}" ${d.peerId === activeId ? 'selected' : ''}>📱 ${d.label}</option>`).join('');
    this.broadcastState();
  }

  handleMobilePlayerAction(data, conn) {
    if (!this.allowMobilePlayerControl || !data) return;
    if (typeof mobilePeerManager === 'undefined' || !conn || conn.peer !== mobilePeerManager.activePlayerPeerId) {
      return;
    }
    const action = data.action;
    if (action === 'SELECT_CASE') {
      const revealOpen = this.elements.caseRevealModal && !this.elements.caseRevealModal.classList.contains('hidden');
      if (revealOpen) return;
      if (this.gameState === 'SELECT_CASE' || this.gameState === 'ELIMINATING') {
        this.handleCaseClick(parseInt(data.caseNum, 10));
      }
    } else if (action === 'DEAL') {
      if (this.gameState === 'BANKER_OFFER' && this.offerBroadcasted) {
        sounds.stopRing();
        sounds.playDeal();
        this.handleDealAccepted();
      }
    } else if (action === 'NO_DEAL') {
      if (this.gameState === 'BANKER_OFFER' && this.offerBroadcasted) {
        sounds.stopRing();
        sounds.playNoDeal();
        this.handleNoDealDeclined();
      }
    } else if (action === 'KEEP_CASE' || action === 'SWAP_CASE') {
      if (this.gameState === 'FINAL_SWAP') {
        sounds.playSelect();
        if (this.elements.swapModal) this.elements.swapModal.classList.add('hidden');
        this.finishGameWithReveal(action === 'SWAP_CASE');
      }
    }
  }

  buildState() {
    return {
      prizes: this.prizes,
      cases: this.cases,
      playerCaseNumber: this.playerCaseNumber,
      currentRoundIndex: this.currentRoundIndex,
      gameState: this.gameState,
      currentOffer: this.currentOffer,
      offerAmount: this.currentOffer ? this.currentOffer.offerAmount : 0,
      statusHeading: this.elements && this.elements.statusHeading ? this.elements.statusHeading.textContent : "",
      statusSubtext: this.elements && this.elements.statusSubtext ? this.elements.statusSubtext.textContent : "",
      roundText: this.elements && this.elements.roundIndicator ? this.elements.roundIndicator.textContent : "",
      swapData: this.swapData,
      resultData: this.resultData,
      revealData: this.revealData,
      offerBroadcasted: this.offerBroadcasted,
      audienceVoteData: this.audienceVoteData || null,
      allowMobilePlayerControl: this.allowMobilePlayerControl,
      activePlayerPeerId: (typeof mobilePeerManager !== 'undefined') ? mobilePeerManager.activePlayerPeerId : null,
      activePlayerName: (typeof mobilePeerManager !== 'undefined' && mobilePeerManager.getActivePlayerName) ? mobilePeerManager.getActivePlayerName() : null,
      theme: this.theme,
      christmasCaseStyle: this.christmasCaseStyle,
      halloweenCaseStyle: this.halloweenCaseStyle,
      branding: this.branding
    };
  }

  broadcastState() {
    const statePayload = this.buildState();
    try {
      localStorage.setItem('gander_deal_last_state', JSON.stringify(statePayload));
    } catch (e) {}
    if (this.broadcast) {
      this.broadcast.postMessage({ type: 'SYNC_STATE', state: statePayload });
    }
    if (typeof mobilePeerManager !== 'undefined' && mobilePeerManager.pushStateToAll) {
      mobilePeerManager.pushStateToAll(statePayload);
    }
  }

  // Admin Modal Methods
  openAdminModal() {
    this.populateAdminForm();
    this.elements.adminModal.classList.remove('hidden');
  }

  closeAdminModal() {
    this.elements.adminModal.classList.add('hidden');
  }

  populateAdminForm() {
    if (this.branding) {
      if (this.elements.settingEventTitle) this.elements.settingEventTitle.value = this.branding.eventTitle || "";
      if (this.elements.settingEventSubtitle) this.elements.settingEventSubtitle.value = this.branding.eventSubtitle || "";
      if (this.elements.settingEventTag) this.elements.settingEventTag.value = this.branding.eventTag || "";
      if (this.elements.settingShowTag) this.elements.settingShowTag.checked = this.branding.showEventTag !== false;
      if (this.elements.settingShowBoardAvg) this.elements.settingShowBoardAvg.checked = this.branding.showBoardAverage !== false;
      if (this.elements.settingBankerName) this.elements.settingBankerName.value = this.branding.bankerName || "";
      if (this.elements.settingTheme) this.elements.settingTheme.value = this.branding.defaultTheme || this.theme || "runway-blue";
    }

    if (this.elements.settingSfxVolume && typeof sounds.sfxVolume === 'number') {
      const sfxPct = Math.round(sounds.sfxVolume * 100);
      this.elements.settingSfxVolume.value = sfxPct;
      if (this.elements.sfxVolLabel) this.elements.sfxVolLabel.textContent = `${sfxPct}%`;
    }
    if (this.elements.settingAmbientVolume && typeof sounds.ambientVolume === 'number') {
      const ambPct = Math.round(sounds.ambientVolume * 100);
      this.elements.settingAmbientVolume.value = ambPct;
      if (this.elements.ambientVolLabel) this.elements.ambientVolLabel.textContent = `${ambPct}%`;
    }
    this.populatePrizePresetsDropdown();

    this.elements.prizeForm.innerHTML = this.prizes.map((p, idx) => `
      <div class="prize-input-row">
        <span class="prize-idx-tag">#${idx + 1}</span>
        <input type="text" class="input-field name-input" data-idx="${idx}" value="${p.name}" placeholder="Prize Name">
        <input type="number" step="0.01" class="input-field num-input" data-idx="${idx}" value="${p.numValue}" placeholder="Value ($)">
      </div>
    `).join('');
  }

  saveAdminForm() {
    // 1. Save branding settings & theme
    const updatedTheme = this.elements.settingTheme ? this.elements.settingTheme.value : (this.theme || "runway-blue");
    const updatedBranding = {
      eventTitle: this.elements.settingEventTitle ? (this.elements.settingEventTitle.value.trim() || "DEAL OR NO DEAL") : "DEAL OR NO DEAL",
      eventSubtitle: this.elements.settingEventSubtitle ? (this.elements.settingEventSubtitle.value.trim() || "LIVE STAGE GAME SHOW") : "LIVE STAGE GAME SHOW",
      eventTag: this.elements.settingEventTag ? (this.elements.settingEventTag.value.trim() || "DND-15") : "DND-15",
      showEventTag: this.elements.settingShowTag ? this.elements.settingShowTag.checked : true,
      showBoardAverage: this.elements.settingShowBoardAvg ? this.elements.settingShowBoardAvg.checked : true,
      bankerName: this.elements.settingBankerName ? (this.elements.settingBankerName.value.trim() || "BANKER") : "BANKER",
      defaultTheme: updatedTheme
    };
    this.saveBranding(updatedBranding);
    this.setTheme(updatedTheme);
    if (this.elements.themeSelect) this.elements.themeSelect.value = updatedTheme;

    // 2. Save prizes
    const updatedPrizes = [];
    const rows = this.elements.prizeForm.querySelectorAll('.prize-input-row');
    rows.forEach((row, idx) => {
      const name = row.querySelector('.name-input').value.trim() || `Prize #${idx + 1}`;
      const numVal = parseFloat(row.querySelector('.num-input').value) || (idx + 1);
      updatedPrizes.push({
        id: idx + 1,
        name: name,
        numValue: numVal
      });
    });
    this.savePrizes(updatedPrizes);
    this.renderPrizeBoards();
    this.closeAdminModal();
  }

  getPrizePresets() {
    const defaults = {
      'Default ($0.25–$50)': JSON.parse(JSON.stringify(DEFAULT_GANDER_PRIZES)),
      'Christmas Party': [
        { id: 1, name: "Candy Cane", numValue: 0.50 },
        { id: 2, name: "Hot Cocoa Packet", numValue: 1.00 },
        { id: 3, name: "Cozy Socks", numValue: 3.00 },
        { id: 4, name: "Holiday Mug", numValue: 5.00 },
        { id: 5, name: "Gingerbread Kit", numValue: 8.00 },
        { id: 6, name: "$10 Coffee Card", numValue: 10.00 },
        { id: 7, name: "Movie Night Box", numValue: 12.00 },
        { id: 8, name: "$15 Gift Card", numValue: 15.00 },
        { id: 9, name: "Fleece Blanket", numValue: 20.00 },
        { id: 10, name: "$25 Gift Card", numValue: 25.00 },
        { id: 11, name: "Board Game", numValue: 30.00 },
        { id: 12, name: "$40 Dinner Card", numValue: 40.00 },
        { id: 13, name: "Bluetooth Speaker", numValue: 50.00 },
        { id: 14, name: "$75 Cash", numValue: 75.00 },
        { id: 15, name: "Grand Prize: $100 Holiday Cash", numValue: 100.00 }
      ],
      'Kids Round': [
        { id: 1, name: "Sticker Pack", numValue: 0.25 },
        { id: 2, name: "Lollipop", numValue: 0.50 },
        { id: 3, name: "Glow Stick", numValue: 1.00 },
        { id: 4, name: "Bubbles", numValue: 2.00 },
        { id: 5, name: "Chocolate Bar", numValue: 3.00 },
        { id: 6, name: "Mini Puzzle", numValue: 4.00 },
        { id: 7, name: "Slime Kit", numValue: 5.00 },
        { id: 8, name: "Card Game", numValue: 7.00 },
        { id: 9, name: "Plush Toy", numValue: 10.00 },
        { id: 10, name: "$12 Toy Voucher", numValue: 12.00 },
        { id: 11, name: "Art Set", numValue: 15.00 },
        { id: 12, name: "LEGO Mini Set", numValue: 20.00 },
        { id: 13, name: "$25 Arcade Card", numValue: 25.00 },
        { id: 14, name: "Board Game", numValue: 30.00 },
        { id: 15, name: "Grand Prize: Giant Mystery Toy", numValue: 50.00 }
      ]
    };
    try {
      const saved = localStorage.getItem('gander_prize_presets_v1');
      if (saved) return Object.assign({}, defaults, JSON.parse(saved));
    } catch (e) {}
    return defaults;
  }

  populatePrizePresetsDropdown(selectedName = '') {
    if (!this.elements.prizePresetSelect) return;
    const presets = this.getPrizePresets();
    const names = Object.keys(presets);
    this.elements.prizePresetSelect.innerHTML = `<option value="">-- Select Prize Preset --</option>` +
      names.map(n => `<option value="${n}" ${n === selectedName ? 'selected' : ''}>${n}</option>`).join('');
  }

  loadSelectedPreset() {
    if (!this.elements.prizePresetSelect) return;
    const name = this.elements.prizePresetSelect.value;
    if (!name) return;
    const presets = this.getPrizePresets();
    if (!presets[name]) return;
    this.savePrizes(JSON.parse(JSON.stringify(presets[name])));
    this.populateAdminForm();
    this.populatePrizePresetsDropdown(name);
    this.renderPrizeBoards();
  }

  saveCurrentAsPreset() {
    const name = prompt('Enter a name for this prize preset:');
    if (!name || !name.trim()) return;
    const cleanName = name.trim();
    const updatedPrizes = [];
    const rows = this.elements.prizeForm.querySelectorAll('.prize-input-row');
    rows.forEach((row, idx) => {
      const pName = row.querySelector('.name-input').value.trim() || `Prize #${idx + 1}`;
      const numVal = parseFloat(row.querySelector('.num-input').value) || (idx + 1);
      updatedPrizes.push({ id: idx + 1, name: pName, numValue: numVal });
    });
    const presets = this.getPrizePresets();
    presets[cleanName] = updatedPrizes;
    try {
      localStorage.setItem('gander_prize_presets_v1', JSON.stringify(presets));
    } catch (e) {}
    this.populatePrizePresetsDropdown(cleanName);
  }

  deleteSelectedPreset() {
    if (!this.elements.prizePresetSelect) return;
    const name = this.elements.prizePresetSelect.value;
    if (!name) return;
    try {
      const saved = localStorage.getItem('gander_prize_presets_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        delete parsed[name];
        localStorage.setItem('gander_prize_presets_v1', JSON.stringify(parsed));
      }
    } catch (e) {}
    this.populatePrizePresetsDropdown();
  }
}

/* ==========================================================================
   Canvas Confetti Animation Engine
   ========================================================================== */
let confettiAnimationId = null;
function startConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#38bdf8', '#0284c7', '#f59e0b', '#fbbf24', '#ffffff', '#10b981'];
  const particleCount = 120;
  const particles = Array.from({ length: particleCount }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height - canvas.height,
    size: Math.random() * 10 + 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    speedY: Math.random() * 5 + 3,
    speedX: (Math.random() - 0.5) * 4,
    rotation: Math.random() * 360,
    rotSpeed: (Math.random() - 0.5) * 10
  }));

  const startTime = Date.now();

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    particles.forEach(p => {
      p.y += p.speedY;
      p.x += p.speedX;
      p.rotation += p.rotSpeed;

      if (p.y < canvas.height) alive = true;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size / 2);
      ctx.restore();
    });

    if (alive && Date.now() - startTime < 6000) {
      confettiAnimationId = requestAnimationFrame(render);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  if (confettiAnimationId) cancelAnimationFrame(confettiAnimationId);
  render();
}

// Initialize App when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  window.app = new GameController();
});
