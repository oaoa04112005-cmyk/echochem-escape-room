import {
  ITEMS,
  ROOM_META,
  SAMPLES,
  STATIONS,
  getCurrentStep,
  getStepsWithState,
  isRoomTargetDone,
} from '../game/content';
import {
  escapeHtml,
  setI18nLang,
  t,
  th,
  tr,
  trh,
  type UiKey,
} from '../game/i18n';
import { GameStore } from '../game/state';
import {
  askTutor,
  tutorErrorMessage,
  TUTOR_MAX_MESSAGE_CHARS,
  type TutorMessage,
  type TutorReply,
} from '../game/tutor';
import type { ActionResult, GameState, Lang, RoomId } from '../game/types';
import { qs } from './dom';
import { icon } from './icons';
import { isModalDismissible, renderModal } from './modals';
import { reasonText } from './panelKit';
import { getStationPanel } from './stationPanels';
import type { ChatState, ChatView, Modal, PanelEnv, ToastTone, WorldApi } from './types';

type PlayRoom = Exclude<RoomId, 'vault'>;

const playRoomNumber = (room: PlayRoom): number =>
  room === 'room1' ? 1 : room === 'room2' ? 2 : 3;

const nextRoomOf = (room: PlayRoom): RoomId =>
  room === 'room1' ? 'room2' : room === 'room2' ? 'room3' : 'vault';

// Idle time before the HUD info fades back and lets the room take over.
const HUD_IDLE_MS = 5000;

export class App {
  private readonly root: HTMLElement;
  private readonly store: GameStore;
  private readonly unsub: () => void;

  // DOM refs (filled by buildShell)
  private canvasEl!: HTMLCanvasElement;
  private labelsEl!: HTMLElement;
  private hudEl!: HTMLElement;
  private roomChipEl!: HTMLElement;
  private objectiveBtnEl!: HTMLButtonElement;
  private objectiveTextEl!: HTMLElement;
  private stepsTextEl!: HTMLElement;
  private miniFillEl!: HTMLElement;
  private handCardEl!: HTMLElement;
  private handSwatchEl!: HTMLElement;
  private handNameEl!: HTMLElement;
  private handDescEl!: HTMLElement;
  private dropBtnEl!: HTMLButtonElement;
  private trayCountEl!: HTMLElement;
  private logCountEl!: HTMLElement;
  private trayBtnEl!: HTMLButtonElement;
  private logBtnEl!: HTMLButtonElement;
  private interactBtn!: HTMLButtonElement;
  private interactKickerEl!: HTMLElement;
  private interactNameEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private overlay!: HTMLElement;
  private modalEl!: HTMLElement;
  private card!: HTMLElement;
  private introEl!: HTMLElement;
  private vaultEl!: HTMLElement;
  private bootEl!: HTMLElement;
  private fatalEl!: HTMLElement;

  private world: WorldApi | null = null;
  private destroyed = false;
  private fatal = false;

  private modal: Modal | null = null;
  private cleanupModal: (() => void) | null = null;
  private lastFocus: HTMLElement | null = null;

  private chat: ChatState | null = null;
  private readonly chatView: ChatView = {
    mount: (root) => this.mountChat(root),
  };

  private nearby: string | null = null;
  private toastTimer = 0;
  private idleTimer = 0;
  private vaultArmed = false;

  constructor(root: HTMLElement) {
    this.root = root;
    this.store = new GameStore();
    setI18nLang(this.store.state.lang);

    this.buildShell();
    this.bindEvents();

    this.unsub = this.store.subscribe((state, event) => this.onStore(state, event));
    window.addEventListener('pagehide', () => this.destroy(), { once: true });
  }

  start(): void {
    this.applyStaticCopy();
    this.applyDocumentLang();
    this.renderIntro();
    this.renderVault();
    this.renderChrome();
    this.updateInteract();
    this.syncLayers();
    requestAnimationFrame(() => {
      if (!this.destroyed) this.initWorld();
    });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.unsub();
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    if (this.idleTimer) window.clearTimeout(this.idleTimer);
    this.cleanupModal?.();
    this.cleanupModal = null;
    this.world?.destroy();
    this.world = null;
  }

  // ── Shell ─────────────────────────────────────────────────────────────────

  private buildShell(): void {
    this.root.classList.add('ec');
    this.root.innerHTML = `
      <div class="scene-wrap">
        <canvas class="scene-canvas" data-el="canvas"></canvas>
        <div class="world-layer" data-el="labels"></div>
      </div>
      <div class="hud" data-el="hud">
        <header class="hud-top">
          <div class="brand">
            <span class="brand-mark" aria-hidden="true">${icon('leaf')}</span>
            <div class="brand-text">
              <p class="brand-title" data-i18n="appTitle"></p>
              <p class="brand-sub" data-el="roomChip"></p>
            </div>
          </div>
          <nav class="hud-actions" data-i18n-aria="menu" aria-label="Menu">
            <button type="button" class="hud-btn" data-hud="stations" data-el="stationsBtn" data-i18n-aria="stationListTitle">
              ${icon('stations')}
            </button>
            <button type="button" class="hud-btn" data-hud="tray" data-el="trayBtn">
              ${icon('sample')}<span class="hud-count" data-el="trayCount" hidden></span>
            </button>
            <button type="button" class="hud-btn" data-hud="log" data-el="logBtn">
              ${icon('book')}<span class="hud-count" data-el="logCount" hidden></span>
            </button>
            <button type="button" class="hud-btn" data-hud="menu" data-i18n-aria="menu">
              ${icon('menu')}
            </button>
          </nav>
        </header>
        <button type="button" class="objective-card" data-hud="stations" data-el="objective">
          <span class="eyebrow" data-i18n="objective"></span>
          <span class="objective-text" data-el="objectiveText"></span>
          <span class="objective-foot">
            <span class="objective-steps" data-el="stepsText"></span>
            <span class="mini-progress" aria-hidden="true"><span class="mini-fill" data-el="miniFill"></span></span>
          </span>
          <span class="objective-go" aria-hidden="true">${icon('right')}</span>
        </button>
        <aside class="hand-card" data-el="handCard" aria-live="polite">
          <span class="eyebrow" data-i18n="handLabel"></span>
          <div class="hand-row">
            <span class="hand-swatch" data-el="handSwatch" aria-hidden="true"></span>
            <div class="hand-info">
              <p class="hand-name" data-el="handName"></p>
              <p class="hand-desc" data-el="handDesc"></p>
            </div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm hand-drop" data-hud="drop" data-el="dropBtn" hidden>
            <span data-i18n="drop"></span>
          </button>
        </aside>
        <div class="dpad" role="group" data-i18n-aria="dpadLabel" aria-label="Kontrol gerak">
          <button type="button" class="dpad-btn dpad-up" data-dir="up" data-i18n-aria="moveUp">${icon('up')}</button>
          <button type="button" class="dpad-btn dpad-left" data-dir="left" data-i18n-aria="moveLeft">${icon('left')}</button>
          <button type="button" class="dpad-btn dpad-right" data-dir="right" data-i18n-aria="moveRight">${icon('right')}</button>
          <button type="button" class="dpad-btn dpad-down" data-dir="down" data-i18n-aria="moveDown">${icon('down')}</button>
        </div>
        <button type="button" class="interact-btn" data-hud="interact" data-el="interactBtn" hidden>
          <span class="interact-icon" aria-hidden="true">${icon('touch')}</span>
          <span class="interact-text">
            <span class="interact-kicker" data-el="interactKicker"></span>
            <span class="interact-name" data-el="interactName"></span>
          </span>
        </button>
      </div>
      <div class="toast-layer">
        <div class="toast" data-el="toast" role="status" aria-live="polite"></div>
      </div>
      <div class="vault-layer" data-el="vault" hidden></div>
      <div class="overlay" data-el="overlay" hidden>
        <div class="modal" data-el="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
          <div class="modal-card" data-el="card"></div>
        </div>
      </div>
      <div class="intro-layer" data-el="intro" hidden></div>
      <div class="boot-layer" data-el="boot" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <p data-i18n="loadingWorld"></p>
      </div>
      <div class="fatal-layer" data-el="fatal" hidden></div>`;

    this.canvasEl = qs<HTMLCanvasElement>(this.root, '[data-el="canvas"]');
    this.labelsEl = qs(this.root, '[data-el="labels"]');
    this.hudEl = qs(this.root, '[data-el="hud"]');
    this.roomChipEl = qs(this.root, '[data-el="roomChip"]');
    this.objectiveBtnEl = qs<HTMLButtonElement>(this.root, '[data-el="objective"]');
    this.objectiveTextEl = qs(this.root, '[data-el="objectiveText"]');
    this.stepsTextEl = qs(this.root, '[data-el="stepsText"]');
    this.miniFillEl = qs(this.root, '[data-el="miniFill"]');
    this.handCardEl = qs(this.root, '[data-el="handCard"]');
    this.handSwatchEl = qs(this.root, '[data-el="handSwatch"]');
    this.handNameEl = qs(this.root, '[data-el="handName"]');
    this.handDescEl = qs(this.root, '[data-el="handDesc"]');
    this.dropBtnEl = qs<HTMLButtonElement>(this.root, '[data-el="dropBtn"]');
    this.trayCountEl = qs(this.root, '[data-el="trayCount"]');
    this.logCountEl = qs(this.root, '[data-el="logCount"]');
    this.trayBtnEl = qs<HTMLButtonElement>(this.root, '[data-el="trayBtn"]');
    this.logBtnEl = qs<HTMLButtonElement>(this.root, '[data-el="logBtn"]');
    this.interactBtn = qs<HTMLButtonElement>(this.root, '[data-el="interactBtn"]');
    this.interactKickerEl = qs(this.root, '[data-el="interactKicker"]');
    this.interactNameEl = qs(this.root, '[data-el="interactName"]');
    this.toastEl = qs(this.root, '[data-el="toast"]');
    this.overlay = qs(this.root, '[data-el="overlay"]');
    this.modalEl = qs(this.root, '[data-el="modal"]');
    this.card = qs(this.root, '[data-el="card"]');
    this.introEl = qs(this.root, '[data-el="intro"]');
    this.vaultEl = qs(this.root, '[data-el="vault"]');
    this.bootEl = qs(this.root, '[data-el="boot"]');
    this.fatalEl = qs(this.root, '[data-el="fatal"]');
  }

  private bindEvents(): void {
    this.root.addEventListener('click', (event) => this.onRootClick(event));

    // Any pointer, key or focus activity brings the faded HUD info back.
    const wake = (): void => this.wakeHud();
    this.root.addEventListener('pointerdown', wake, { passive: true });
    this.root.addEventListener('pointermove', wake, { passive: true });
    window.addEventListener('keydown', wake);
    this.root.addEventListener('focusin', wake);

    // Backdrop click closes dismissible modals.
    this.overlay.addEventListener('click', (event) => {
      if (event.target === this.overlay) this.requestClose();
    });

    // Focus trap inside the open dialog.
    this.overlay.addEventListener('keydown', (event) => this.onOverlayKeydown(event));

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.modal) {
        event.preventDefault();
        this.requestClose();
      }
    });

    this.root.querySelectorAll<HTMLButtonElement>('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      if (dir !== 'up' && dir !== 'down' && dir !== 'left' && dir !== 'right') return;
      let active = false;
      const set = (on: boolean): void => {
        if (active === on) return;
        active = on;
        btn.classList.toggle('is-pressed', on);
        this.world?.setMoveDirection(dir, on);
      };
      btn.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        try {
          btn.setPointerCapture(event.pointerId);
        } catch {
          /* pointer capture is best-effort */
        }
        set(true);
      });
      btn.addEventListener('pointerup', () => set(false));
      btn.addEventListener('pointercancel', () => set(false));
      btn.addEventListener('lostpointercapture', () => set(false));
      btn.addEventListener('contextmenu', (event) => event.preventDefault());
    });
  }

  private applyStaticCopy(): void {
    this.root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key) el.innerHTML = th(key as UiKey);
    });
    this.root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
      const key = el.dataset.i18nAria;
      if (!key) return;
      const label = t(key as UiKey);
      el.setAttribute('aria-label', label);
      // The icon rail has no visible text, so mirror the name as a hover tooltip.
      if (el instanceof HTMLButtonElement) el.title = label;
    });
    this.canvasEl.setAttribute('aria-label', t('appTitle'));
  }

  private applyDocumentLang(): void {
    document.documentElement.lang = this.store.state.lang === 'en' ? 'en' : 'id';
  }

  // ── Overlays: intro / vault / modal ──────────────────────────────────────

  private renderIntro(): void {
    const lang = this.store.state.lang;
    const langBtn = (id: Lang, key: UiKey): string =>
      `<button type="button" class="seg-btn${lang === id ? ' is-active' : ''}" data-intro="lang" data-lang="${id}" data-focus="lang-${id}" aria-pressed="${lang === id}">${th(key)}</button>`;
    this.introEl.innerHTML = `
      <div class="intro-shell">
        <section class="intro-hero">
          <span class="intro-mark" aria-hidden="true">${icon('leaf')}</span>
          <p class="eyebrow">${th('introEyebrow')}</p>
          <h1 class="intro-title">${escapeHtml(t('appTitle'))}</h1>
          <p class="intro-tag">${th('appTagline')}</p>
          <p class="intro-lead">${th('introLead')}</p>
          <ul class="intro-bullets">
            <li>${icon('check')}<span>${th('introBullet1')}</span></li>
            <li>${icon('check')}<span>${th('introBullet2')}</span></li>
            <li>${icon('check')}<span>${th('introBullet3')}</span></li>
          </ul>
          <div class="intro-meta">
            <span class="chip chip-neutral">${icon('route')} ${th('introMetaRooms')}</span>
            <span class="chip chip-neutral">${icon('tutor')} ${th('introMetaTutor')}</span>
            <span class="chip chip-neutral">${icon('touch')} ${th('introMetaDevice')}</span>
          </div>
        </section>
        <section class="intro-panel">
          <div class="intro-lang">
            <p class="eyebrow">${th('languageLabel')}</p>
            <div class="segmented segmented-3" role="group" aria-label="${escapeHtml(t('languageLabel'))}">
              ${langBtn('id', 'langId')}${langBtn('en', 'langEn')}${langBtn('both', 'langBoth')}
            </div>
            <p class="hint-line">${icon('info')} ${th('langSwitchNote')}</p>
          </div>
          <div class="intro-actions">
            <button type="button" class="btn btn-primary btn-lg btn-block" data-intro="start" data-focus="start">
              ${icon('arrowRight')}<span>${th('startBtn')}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-block" data-intro="help" data-focus="help">
              ${icon('book')}<span>${th('howToPlay')}</span>
            </button>
          </div>
          <div class="intro-notes">
            <p class="privacy-note">${icon('shield')}<span>${th('introPrivacy')}</span></p>
            <p class="disclaimer-note">${icon('info')}<span>${th('introDisclaimer')}</span></p>
          </div>
        </section>
      </div>`;
  }

  private renderVault(): void {
    const s = this.store.state;
    const sampleTotal = Object.keys(SAMPLES).length;
    this.vaultEl.innerHTML = `
      <div class="vault-card" role="region" aria-label="${escapeHtml(t('vaultTitle'))}">
        <p class="eyebrow">${th('vaultEyebrow')}</p>
        <h2 class="vault-title">${th('vaultTitle')}</h2>
        <p class="vault-sub">${th('vaultSubtitle')}</p>
        <div class="vault-stats">
          <span class="chip chip-good">${icon('sample')} ${escapeHtml(t('vaultSummarySamples', { n: s.samples.length }))}</span>
          <span class="chip chip-info">${icon('book')} ${escapeHtml(t('vaultSummaryIncidents', { n: s.incidents.length }))}</span>
          <span class="chip chip-neutral">${icon('book')} ${escapeHtml(`${s.samples.length}/${sampleTotal}`)}</span>
        </div>
        <div class="vault-recap">
          <h3>${icon('sparkles')} <span>${th('vaultCardTitle')}</span></h3>
          <ul>
            <li>${th('vaultCard1')}</li>
            <li>${th('vaultCard2')}</li>
            <li>${th('vaultCard3')}</li>
            <li>${th('vaultCard4')}</li>
          </ul>
        </div>
        <div class="vault-actions">
          <button type="button" class="btn btn-secondary" data-vault="tray">${icon('sample')}<span>${th('vaultSampleBtn')}</span></button>
          <button type="button" class="btn btn-secondary" data-vault="log">${icon('book')}<span>${th('vaultLogBtn')}</span></button>
          <button type="button" class="btn ${this.vaultArmed ? 'btn-danger' : 'btn-primary'}" data-vault="restart">
            ${icon(this.vaultArmed ? 'alert' : 'respawn')}<span>${th(this.vaultArmed ? 'menuRestartConfirm' : 'vaultRestart')}</span>
          </button>
        </div>
        <p class="vault-note">${th('vaultNote')}</p>
      </div>`;
  }

  private env(): PanelEnv {
    return {
      store: this.store,
      close: () => this.closeModal(),
      toast: (message, tone, duration) => this.toast(message, tone, duration),
      open: (modal) => this.openModal(modal),
      approachStation: (stationId) => {
        this.closeModal();
        this.world?.approachStation(stationId);
      },
      chat: this.chatView,
    };
  }

  private openModal(modal: Modal): void {
    if (this.modal === null) {
      const active = document.activeElement;
      this.lastFocus = active instanceof HTMLElement && !this.overlay.contains(active) ? active : null;
    }
    this.cleanupModal?.();
    this.cleanupModal = null;
    this.modal = modal;
    this.overlay.hidden = false;
    this.modalEl.dataset.kind = modal.kind;
    if (modal.kind === 'incident') this.modalEl.dataset.tone = modal.review ? 'review' : 'active';
    else delete this.modalEl.dataset.tone;
    this.card.className = 'modal-card';
    this.card.innerHTML = '';
    this.cleanupModal = renderModal(this.card, this.env(), modal);
    this.syncLayers();
    this.focusModal();
  }

  private focusModal(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.card.contains(active)) return; // renderer already placed focus
    const target =
      this.card.querySelector<HTMLElement>('[data-autofocus]') ??
      this.card.querySelector<HTMLElement>('.panel-live [data-focus]') ??
      this.card.querySelector<HTMLElement>('.modal-close') ??
      this.card.querySelector<HTMLElement>('button:not([disabled]):not([hidden]), input:not([disabled])');
    (target ?? this.modalEl).focus({ preventScroll: true });
  }

  private requestClose(): void {
    if (!this.modal || !isModalDismissible(this.modal)) return;
    this.closeModal();
  }

  private closeModal(): void {
    if (!this.modal) return;
    this.cleanupModal?.();
    this.cleanupModal = null;
    this.modal = null;
    this.overlay.hidden = true;
    this.card.innerHTML = '';
    this.card.className = 'modal-card';
    delete this.modalEl.dataset.kind;
    delete this.modalEl.dataset.tone;
    if (this.store.state.room === 'vault') {
      this.vaultArmed = false;
      this.renderVault();
    }
    this.syncLayers();
    this.wakeHud();
    const target = this.lastFocus;
    this.lastFocus = null;
    if (target && target.isConnected && target.getClientRects().length > 0) {
      target.focus({ preventScroll: true });
    }
  }

  private syncLayers(): void {
    const s = this.store.state;
    const introVisible = !s.guideSeen && !this.modal && !this.fatal;
    this.introEl.hidden = !introVisible;
    this.vaultEl.hidden = !(s.room === 'vault' && !this.fatal);
    this.root.classList.toggle('is-vault', s.room === 'vault');
    this.overlay.hidden = !this.modal;
    const enabled = !!this.world && !this.fatal && !this.modal && !introVisible && s.room !== 'vault';
    this.world?.setInputEnabled(enabled);
    this.hudEl.classList.toggle('is-behind', !!this.modal || introVisible || this.fatal);
  }

  private onOverlayKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || !this.modal) return;
    const focusables = Array.from(
      this.card.querySelectorAll<HTMLElement>(
        'button:not([disabled]):not([hidden]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.getClientRects().length > 0);
    if (focusables.length === 0) {
      event.preventDefault();
      this.modalEl.focus({ preventScroll: true });
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || active === this.modalEl || !this.card.contains(active)) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      }
    } else if (active === last || active === this.modalEl) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  // ── Store events ──────────────────────────────────────────────────────────

  private onStore(state: GameState, event: { type: string; incident?: number; room?: RoomId }): void {
    switch (event.type) {
      case 'change':
        this.renderChrome();
        this.syncLayers();
        break;
      case 'tick':
        break;
      case 'lang':
        setI18nLang(state.lang);
        this.applyDocumentLang();
        this.chat = null;
        this.applyStaticCopy();
        this.renderIntro();
        this.renderVault();
        this.renderChrome();
        this.updateInteract();
        if (this.modal) this.openModal(this.modal);
        break;
      case 'room':
        this.chat = null;
        this.vaultArmed = false;
        this.nearby = null;
        this.closeModal();
        this.updateInteract();
        this.renderChrome();
        this.renderVault();
        this.syncLayers();
        if (state.room !== 'vault') {
          const playRoom = state.room;
          this.toast(
            `${t('roomN', { n: playRoomNumber(playRoom) })} · ${tr(ROOM_META[playRoom].title)}`,
            'room',
            3000,
          );
        }
        break;
      case 'incident':
        if (typeof event.incident === 'number') this.openModal({ kind: 'incident', no: event.incident });
        break;
      case 'respawn':
        break;
      default:
        break;
    }
  }

  // ── Chrome (HUD) ──────────────────────────────────────────────────────────

  /** Bring the HUD info to full strength and restart the idle countdown. */
  private wakeHud(): void {
    this.hudEl.classList.remove('is-idle');
    if (this.idleTimer) window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => this.hudIdleCheck(), HUD_IDLE_MS);
  }

  private hudIdleCheck(): void {
    this.idleTimer = 0;
    const s = this.store.state;
    // boot layer still connected = world loading; is-behind = intro/modal/fatal.
    const onScreen = !this.bootEl.isConnected && s.room !== 'vault' && !this.hudEl.classList.contains('is-behind');
    if (onScreen) this.hudEl.classList.add('is-idle');
    else this.wakeHud(); // re-arm until the HUD is actually on screen
  }

  private renderChrome(): void {
    const s = this.store.state;
    const room = s.room;

    this.roomChipEl.textContent = room === 'vault' ? t('vaultLabel') : t('roomBadge', { n: playRoomNumber(room) });

    if (room === 'vault') {
      this.objectiveTextEl.innerHTML = th('vaultSubtitle');
      this.stepsTextEl.textContent = '';
      this.miniFillEl.style.width = '0%';
    } else {
      const steps = getStepsWithState(s, room);
      const done = steps.filter((st) => st.completed).length;
      const current = getCurrentStep(s);
      const target = isRoomTargetDone(s, room);
      if (!current) this.objectiveTextEl.innerHTML = th('roomAllDone');
      else if (current.id.endsWith('-quiz') && target) this.objectiveTextEl.innerHTML = th('roomTargetDone');
      else this.objectiveTextEl.innerHTML = trh(current.title);
      this.stepsTextEl.textContent = t('stepsCount', { done, total: steps.length });
      this.miniFillEl.style.width = `${steps.length ? Math.round((done / steps.length) * 100) : 0}%`;
    }
    // Full objective as a hover tooltip in case the slim pill clamps it.
    this.objectiveBtnEl.title = s.lang === 'both' ? '' : (this.objectiveTextEl.textContent ?? '').trim();

    const hand = s.hand;
    if (hand) {
      const item = ITEMS[hand];
      this.handCardEl.classList.add('has-item');
      this.handNameEl.innerHTML = item ? trh(item.name) : hand;
      this.handDescEl.innerHTML = item ? trh(item.desc) : '';
      this.handSwatchEl.style.background = item ? item.swatch : '';
      this.handSwatchEl.classList.remove('is-empty');
      this.dropBtnEl.hidden = !(hand === 'cabbage' || hand === 'choppedCabbage' || hand === 'cloth');
    } else {
      this.handCardEl.classList.remove('has-item');
      this.handNameEl.textContent = t('handEmpty');
      this.handDescEl.textContent = '';
      this.handSwatchEl.style.background = '';
      this.handSwatchEl.classList.add('is-empty');
      this.dropBtnEl.hidden = true;
    }

    const distinctIncidents = new Set(s.incidents.map((i) => i.incident)).size;
    this.trayCountEl.textContent = s.samples.length ? String(s.samples.length) : '';
    this.trayCountEl.hidden = s.samples.length === 0;
    this.logCountEl.textContent = distinctIncidents ? String(distinctIncidents) : '';
    this.logCountEl.hidden = distinctIncidents === 0;
    this.trayBtnEl.setAttribute('aria-label', `${t('sampleTray')}: ${t('sampleCount', { n: s.samples.length })}`);
    this.trayBtnEl.title = t('sampleTray');
    this.logBtnEl.setAttribute('aria-label', `${t('incidentLogTitle')}: ${t('incidentCount', { n: distinctIncidents })}`);
    this.logBtnEl.title = t('incidentLog');
    this.wakeHud();
  }

  private setNearby(id: string | null): void {
    if (this.nearby === id) return;
    this.nearby = id;
    this.updateInteract();
  }

  private updateInteract(): void {
    this.wakeHud();
    const s = this.store.state;
    const id = this.nearby;
    const stations = s.room === 'vault' ? [] : STATIONS[s.room];
    const st = id ? stations.find((x) => x.id === id) : undefined;
    if (!id || !st || !this.world || this.fatal) {
      this.interactBtn.hidden = true;
      return;
    }
    const name = tr(st.label);
    this.interactBtn.hidden = false;
    this.interactKickerEl.textContent = t('interact');
    this.interactNameEl.textContent = name;
    this.interactBtn.setAttribute('aria-label', t('interactNamed', { name }));
  }

  // ── Click handling ────────────────────────────────────────────────────────

  private onRootClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const closeHit = target.closest<HTMLElement>('[data-close]');
    if (closeHit && this.card.contains(closeHit)) {
      event.preventDefault();
      this.requestClose();
      return;
    }

    const hud = target.closest<HTMLElement>('[data-hud]');
    if (hud) {
      this.handleHud(hud.dataset.hud ?? '');
      return;
    }

    const intro = target.closest<HTMLElement>('[data-intro]');
    if (intro) {
      this.handleIntro(intro.dataset.intro ?? '', intro.dataset.lang ?? null);
      return;
    }

    const vault = target.closest<HTMLElement>('[data-vault]');
    if (vault) {
      this.handleVault(vault.dataset.vault ?? '');
    }
  }

  private handleHud(action: string): void {
    switch (action) {
      case 'stations':
        this.openModal({ kind: 'stations' });
        break;
      case 'tray':
        this.openModal({ kind: 'tray' });
        break;
      case 'log':
        this.openModal({ kind: 'log' });
        break;
      case 'menu':
        this.openModal({ kind: 'menu' });
        break;
      case 'drop': {
        const wasCloth = this.store.state.hand === 'cloth';
        const res = this.store.dropHand();
        if (res.ok && wasCloth) this.toast(t('toastClothPut'), 'info');
        else if (!res.ok) this.emitReason(res);
        break;
      }
      case 'interact':
        if (this.nearby) this.handleStationInteract(this.nearby);
        break;
      default:
        break;
    }
  }

  private handleIntro(action: string, lang: string | null): void {
    if (action === 'start') {
      this.store.setGuideSeen(true);
      return;
    }
    if (action === 'help') {
      this.openModal({ kind: 'help' });
      return;
    }
    if (action === 'lang' && (lang === 'id' || lang === 'en' || lang === 'both')) {
      this.store.setLang(lang);
      this.introEl.querySelector<HTMLElement>(`[data-intro="lang"][data-lang="${lang}"]`)?.focus({ preventScroll: true });
    }
  }

  private handleVault(action: string): void {
    if (action === 'tray') {
      this.openModal({ kind: 'tray' });
      return;
    }
    if (action === 'log') {
      this.openModal({ kind: 'log' });
      return;
    }
    if (action === 'restart') {
      if (!this.vaultArmed) {
        this.vaultArmed = true;
        this.renderVault();
        this.root.querySelector<HTMLElement>('[data-vault="restart"]')?.focus({ preventScroll: true });
      } else {
        this.vaultArmed = false;
        this.store.restart();
      }
    }
  }

  // ── Station interactions ──────────────────────────────────────────────────

  private emitReason(res: ActionResult): void {
    if (res.reason) this.toast(reasonText(res.reason), 'info');
  }

  private handleStationInteract(stationId: string): void {
    const s = this.store.state;
    if (s.room === 'vault' || this.modal) return;

    switch (stationId) {
      case 'locker': {
        const res = this.store.takeCoat();
        if (res.ok) this.toast(t('toastCoat'), 'good');
        else this.emitReason(res);
        return;
      }
      case 'cabbage': {
        const res = this.store.pickUp('cabbage');
        if (res.ok) this.toast(t('toastCabbagePicked'), 'good');
        else this.emitReason(res);
        return;
      }
      case 'board':
        if (this.store.state.hand === 'cabbage') this.openModal({ kind: 'station', stationId: 'board' });
        else this.boardAction();
        return;
      case 'cloth':
        this.clothAction();
        return;
      case 'gloves': {
        const res = this.store.takeGloves();
        if (res.ok) this.toast(t('toastGloves'), 'good');
        else this.emitReason(res);
        return;
      }
      case 'door':
      case 'vaultDoor':
        this.doorAction();
        return;
      case 'mizou':
        this.openModal({ kind: 'chat' });
        return;
      default: {
        if (getStationPanel(stationId)) this.openModal({ kind: 'station', stationId });
        else this.toast(t('reason_blocked'), 'info');
      }
    }
  }

  private boardAction(): void {
    const s = this.store.state;
    const r1 = s.room1;
    if (s.hand === 'cabbage') {
      const res = this.store.cutCabbage();
      if (res.ok) this.openModal({ kind: 'process', processId: 'cut' });
      else this.emitReason(res);
      return;
    }
    if (r1.potHasCabbage) {
      this.toast(t('toastBoardAlreadyCut'), 'info');
      return;
    }
    if (r1.cabbageCut) {
      if (s.hand === null) {
        const res = this.store.pickUp('choppedCabbage');
        if (res.ok) this.toast(t('toastChoppedPicked'), 'good');
        else this.emitReason(res);
      } else if (s.hand === 'choppedCabbage') {
        this.toast(t('toastBoardAlreadyCut'), 'info');
      } else {
        this.toast(t('reason_hand_full'), 'info');
      }
      return;
    }
    this.toast(t('toastBoardNeedCabbage'), 'info');
  }

  private clothAction(): void {
    const s = this.store.state;
    if (s.hand === 'cloth') {
      const res = this.store.dropHand();
      if (res.ok) this.toast(t('toastClothPut'), 'info');
      else this.emitReason(res);
      return;
    }
    if (s.hand === null) {
      const res = this.store.pickUp('cloth');
      if (res.ok) this.toast(t('toastClothPicked'), 'good');
      else this.emitReason(res);
      return;
    }
    this.toast(t('reason_hand_full'), 'info');
  }

  private doorAction(): void {
    const s = this.store.state;
    if (s.room === 'vault') return;
    const room = s.room;
    const target = isRoomTargetDone(s, room);
    if (!target) {
      this.toast(t('toastDoorLocked'), 'warn');
      return;
    }
    if (!s[room].quizPassed) {
      this.openModal({ kind: 'quiz', room });
      return;
    }
    const res = this.store.enterRoom(nextRoomOf(room));
    if (!res.ok) this.toast(t('toastDoorLocked'), 'warn');
  }

  // ── Toast ─────────────────────────────────────────────────────────────────

  private toast(message: string, tone: ToastTone = 'info', durationMs = 3200): void {
    this.wakeHud();
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    const el = this.toastEl;
    el.textContent = message;
    el.className = `toast is-${tone}`;
    void el.offsetWidth; // restart the entrance transition for back-to-back toasts
    el.classList.add('is-visible');
    this.toastTimer = window.setTimeout(() => {
      el.classList.remove('is-visible');
      this.toastTimer = 0;
    }, durationMs);
  }

  // ── Professor Mizou chat ──────────────────────────────────────────────────

  private ensureChat(): ChatState {
    const s = this.store.state;
    if (this.chat && this.chat.room === s.room && this.chat.lang === s.lang) return this.chat;
    const greetingRoom: PlayRoom = s.room === 'vault' ? 'room1' : s.room;
    this.chat = {
      room: s.room,
      lang: s.lang,
      messages: [{ role: 'assistant', content: t(`tutorGreeting_${greetingRoom}` as UiKey) }],
      lastLevel: null,
      busy: false,
    };
    return this.chat;
  }

  private mountChat(root: HTMLElement): () => void {
    const chat = this.ensureChat();
    let stopped = false;
    let streamingText = '';
    let streamingBubble: HTMLElement | null = null;

    root.innerHTML = `
      <div class="chat-body">
        <div class="chat-log" data-chat-log role="log" aria-live="polite" aria-relevant="additions text"></div>
        <div class="chat-suggest" data-chat-suggest></div>
        <form class="chat-form" data-chat-form>
          <input type="text" class="chat-input" data-chat-input maxlength="${TUTOR_MAX_MESSAGE_CHARS}" autocomplete="off" enterkeyhint="send" placeholder="${escapeHtml(t('tutorPlaceholder'))}" aria-label="${escapeHtml(t('tutorPlaceholder'))}" />
          <button type="submit" class="btn btn-primary chat-send" data-chat-send aria-label="${escapeHtml(t('tutorSend'))}">${icon('send')}<span class="sr-only">${escapeHtml(t('tutorSend'))}</span></button>
        </form>
        <p class="chat-privacy">${icon('shield')}<span>${th('tutorPrivacy')}</span></p>
      </div>`;

    const logEl = qs(root, '[data-chat-log]');
    const suggestEl = qs(root, '[data-chat-suggest]');
    const formEl = qs<HTMLFormElement>(root, '[data-chat-form]');
    const inputEl = qs<HTMLInputElement>(root, '[data-chat-input]');
    const sendEl = qs<HTMLButtonElement>(root, '[data-chat-send]');

    const retry = (question: string): void => {
      if (chat.busy) return;
      const last = chat.messages[chat.messages.length - 1];
      if (last?.role === 'assistant' && last.error) chat.messages.pop();
      const prev = chat.messages[chat.messages.length - 1];
      if (prev?.role === 'user' && prev.content === question) chat.messages.pop();
      void send(question);
    };

    const paint = (): void => {
      if (stopped) return;
      streamingBubble = null;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < chat.messages.length; i += 1) {
        const m = chat.messages[i];
        if (!m) continue;
        let retryQuestion: string | null = null;
        if (m.role === 'assistant' && m.error && !chat.busy && i === chat.messages.length - 1) {
          for (let j = i - 1; j >= 0; j -= 1) {
            const prev = chat.messages[j];
            if (prev?.role === 'user') {
              retryQuestion = prev.content;
              break;
            }
          }
        }
        if (retryQuestion !== null) {
          const question = retryQuestion;
          frag.append(this.chatMessageEl(m, () => retry(question)));
        } else {
          frag.append(this.chatMessageEl(m));
        }
      }
      if (chat.busy && streamingText) {
        const row = this.chatMessageEl({ role: 'assistant', content: streamingText });
        row.setAttribute('aria-hidden', 'true');
        frag.append(row);
        streamingBubble = row.querySelector<HTMLElement>('.chat-bubble');
      } else if (chat.busy) {
        const row = document.createElement('div');
        row.className = 'chat-msg chat-msg-assistant chat-thinking';
        const iconSpan = document.createElement('span');
        iconSpan.className = 'chat-thinking-icon';
        iconSpan.setAttribute('aria-hidden', 'true');
        iconSpan.innerHTML = icon('sparkles');
        const text = document.createElement('span');
        text.textContent = t('tutorThinking');
        row.append(iconSpan, text);
        frag.append(row);
      }
      logEl.replaceChildren(frag);
      logEl.scrollTop = logEl.scrollHeight;

      const sFrag = document.createDocumentFragment();
      if (!chat.busy) {
        const title = document.createElement('p');
        title.className = 'chat-suggest-title';
        title.textContent = t('quickQuestions');
        const row = document.createElement('div');
        row.className = 'chat-suggest-row';
        for (const key of ['tutorSuggestion1', 'tutorSuggestion2', 'tutorSuggestion3'] as const) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chat-chip';
          btn.textContent = t(key);
          btn.addEventListener('click', () => {
            void send(t(key));
          });
          row.append(btn);
        }
        sFrag.append(title, row);
      }
      suggestEl.replaceChildren(sFrag);

      inputEl.disabled = chat.busy;
      sendEl.disabled = chat.busy;
      inputEl.placeholder = t('tutorPlaceholder');
    };

    const send = async (raw: string): Promise<void> => {
      const clean = raw.trim().slice(0, TUTOR_MAX_MESSAGE_CHARS);
      if (!clean || chat.busy) return;
      const history: TutorMessage[] = chat.messages
        .filter((m) => !m.error)
        .map((m) => ({ role: m.role, content: m.content }));
      chat.messages.push({ role: 'user', content: clean });
      chat.busy = true;
      streamingText = '';
      streamingBubble = null;
      paint();

      let reply: TutorReply;
      try {
        reply = await askTutor(this.store, clean, history, {
          onDelta: (partial) => {
            if (stopped || this.chat !== chat) return;
            streamingText = partial;
            if (streamingBubble) {
              streamingBubble.textContent = partial;
              logEl.scrollTop = logEl.scrollHeight;
            } else {
              paint();
            }
          },
        });
      } catch {
        reply = {
          text: tutorErrorMessage('ai_unavailable', this.store.state.lang),
          error: 'ai_unavailable',
          level: 1,
        };
      }
      streamingText = '';
      streamingBubble = null;
      chat.busy = false;
      if (this.chat === chat) {
        chat.messages.push({
          role: 'assistant',
          content: reply.text,
          error: reply.error,
          truncated: reply.truncated,
        });
        chat.lastLevel = reply.level;
      }
      paint();
      if (!stopped) inputEl.focus({ preventScroll: true });
    };

    formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = inputEl.value;
      inputEl.value = '';
      void send(value);
    });

    paint();
    if (!chat.busy) inputEl.focus({ preventScroll: true });

    return () => {
      stopped = true;
    };
  }

  private chatMessageEl(m: TutorMessage, onRetry?: () => void): HTMLElement {
    const row = document.createElement('div');
    row.className = `chat-msg chat-msg-${m.role}${m.error ? ' is-error' : ''}`;
    const meta = document.createElement('p');
    meta.className = 'chat-meta';
    const who = m.role === 'user' ? t('tutorYou') : t('tutorName');
    meta.textContent = m.error ? `${who} · ${t('tutorErrorLabel')}` : who;
    const bubble = document.createElement('p');
    bubble.className = 'chat-bubble';
    bubble.textContent = m.content;
    row.append(meta, bubble);
    if (onRetry) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chat-chip chat-retry';
      button.textContent = t('tutorRetry');
      button.addEventListener('click', onRetry);
      row.append(button);
    }
    return row;
  }

  // ── World bootstrap ───────────────────────────────────────────────────────

  private initWorld(): void {
    import('../scene/World')
      .then(({ EscapeWorld }) => {
        if (this.destroyed) return;
        const world = new EscapeWorld({
          canvas: this.canvasEl,
          labelsLayer: this.labelsEl,
          store: this.store,
          callbacks: {
            onStationInteract: (stationId) => this.handleStationInteract(stationId),
            onNearbyStationChange: (stationId) => this.setNearby(stationId),
          },
        });
        this.world = world;
        world.start();
        this.bootEl.remove();
        this.updateInteract();
        this.syncLayers();
      })
      .catch((error: unknown) => {
        console.error('EscapeWorld failed to initialise', error);
        this.showFatal();
      });
  }

  private showFatal(): void {
    this.fatal = true;
    this.world = null;
    this.bootEl?.remove();
    this.fatalEl.hidden = false;
    this.fatalEl.innerHTML = `
      <div class="fatal-card" role="alert">
        <span class="fatal-icon" aria-hidden="true">${icon('alert')}</span>
        <h1>${th('webglErrorTitle')}</h1>
        <p>${th('webglErrorBody')}</p>
        <p class="fatal-disclaimer">${th('introDisclaimer')}</p>
      </div>`;
    this.syncLayers();
  }
}
