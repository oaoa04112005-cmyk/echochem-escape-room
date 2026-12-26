import {
  createLiveRenderer,
  emptyState,
  escapeHtml,
  icon,
  modalHead,
  note,
  onAction,
  panelFooter,
  t,
  th,
} from './panelKit';
import { bindDrag, isKeyboardClick, targetAt } from './gestureKit';
import type { PanelEnv } from './types';
import './panelsRoom3.css';

type Cleanup = () => void;
type Sash = 'open' | 'working' | 'closed';
type BottleKind = 'bleach' | 'acid';
type HintKey = 'ixHoodHint' | 'ixBottlesHint' | 'ixStorageHint' | 'ixLabelHint' | 'ixMixHint';

const dragHint = (key: HintKey): string =>
  `<p class="hint-line r3-hint">${icon('touch')} ${th(key)}</p>`;

const toBottleKind = (value: string | null): BottleKind | null =>
  value === 'bleach' || value === 'acid' ? value : null;

// ── Fume hood ──────────────────────────────────────────────────────────────

const SASH_ORDER: readonly Sash[] = ['open', 'working', 'closed'];
const SASH_KEYS: Record<Sash, 'hoodSashOpen' | 'hoodSashWorking' | 'hoodSashClosed'> = {
  open: 'hoodSashOpen',
  working: 'hoodSashWorking',
  closed: 'hoodSashClosed',
};
/** How far the sash is raised, in % of its own height: open is highest. */
const SASH_UP: Record<Sash, number> = { open: 72, working: 28, closed: 0 };
const SASH_MAX_UP = SASH_UP.open;

const renderHood = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-hood');
  card.innerHTML = modalHead({
    icon: 'hood',
    eyebrow: escapeHtml(t('roomBadge', { n: 3 })),
    titleHtml: th('hoodTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);
  let stopped = false;

  const isGood = (): boolean => {
    const r3 = store.state.room3;
    return r3.hoodWorked && r3.ventilationOn && r3.sash === 'closed';
  };

  const build = (): string => {
    const r3 = store.state.room3;
    const good = isGood();
    const working = r3.ventilationOn && r3.sash === 'working';
    const statusKey = good ? 'hoodStatusGood' : working ? 'hoodStatusWorking' : 'hoodStatusBad';
    const statusTone = good ? 'good' : working ? 'info' : 'warn';
    const sashKey = SASH_KEYS[r3.sash];
    return `
      ${dragHint('ixHoodHint')}
      <div class="r3-hood sash-${r3.sash}${r3.ventilationOn ? ' is-vent-on' : ''}${good ? ' is-good' : ''}${working ? ' is-working' : ''}">
        <div class="r3-hood-canopy">
          <span class="r3-fan" aria-hidden="true"><span class="r3-rotor"><i></i><i></i><i></i><i></i><b></b></span></span>
          <span class="r3-hood-vent">
            <span class="r3-hood-vent-label">${th('hoodVent')}</span>
            <span class="chip chip-${r3.ventilationOn ? 'good' : 'neutral'}">${th(r3.ventilationOn ? 'hoodVentOn' : 'hoodVentOff')}</span>
          </span>
          <button type="button" class="r3-vent-switch${r3.ventilationOn ? ' is-on' : ''}" role="switch" aria-checked="${r3.ventilationOn}" aria-label="${escapeHtml(`${t('hoodVent')}: ${t(r3.ventilationOn ? 'hoodVentOn' : 'hoodVentOff')}`)}" data-drag="vent" data-action="vent" data-focus="vent">
            <span class="r3-vent-track" aria-hidden="true"><span class="r3-vent-knob"></span></span>
          </button>
        </div>
        <div class="r3-hood-chamber">
          <div class="r3-hood-base" aria-hidden="true"></div>
          <div class="r3-hood-flask" aria-hidden="true">${icon('flask')}</div>
          <button type="button" class="r3-sash" data-drag="sash" data-action="sash" data-focus="sash" aria-label="${escapeHtml(`${t('hoodSash')}: ${t(sashKey)}`)}">
            <span class="r3-sash-glass" aria-hidden="true"></span>
            <span class="r3-sash-handle" aria-hidden="true">
              <span class="r3-sash-grip"></span>
              <span class="r3-sash-label">${escapeHtml(t(sashKey))}</span>
              <span class="r3-sash-grip"></span>
            </span>
          </button>
        </div>
      </div>
      <p class="panel-note panel-note-${statusTone} r3-hood-status" role="status">${icon(good ? 'check' : working ? 'info' : 'alert')} ${th(statusKey)}</p>
      ${note(icon('alert') + ' ' + th('hoodNote'), 'warn')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const commitHood = (patch: { ventilationOn?: boolean; sash?: Sash }): void => {
    const wasGood = isGood();
    store.setHood(patch);
    if (!wasGood && isGood()) {
      env.open({ kind: 'process', processId: 'hood' });
      return;
    }
    draw();
  };

  // Vent switch: drag up to switch ON, down to switch OFF; the knob follows the pointer.
  let ventTravel = 0;
  let ventStartOn = false;
  let ventStartKnob = 0;
  const stopVentDrag = bindDrag(live, '[data-drag="vent"]', {
    axis: 'y',
    onStart: (info) => {
      const track = info.el.querySelector<HTMLElement>('.r3-vent-track');
      const knob = info.el.querySelector<HTMLElement>('.r3-vent-knob');
      ventTravel = track && knob ? Math.max(0, track.clientHeight - knob.offsetHeight) : 0;
      ventStartOn = store.state.room3.ventilationOn;
      ventStartKnob = ventStartOn ? 0 : ventTravel;
    },
    onMove: (info) => {
      if (!info.moved || ventTravel <= 0) return;
      const y = Math.min(ventTravel, Math.max(0, ventStartKnob + info.dy));
      info.el.style.setProperty('--vent-knob', `${y.toFixed(1)}px`);
    },
    onEnd: (info) => {
      info.el.style.removeProperty('--vent-knob');
      if (!info.moved || info.cancelled || ventTravel <= 0) return;
      const threshold = Math.max(10, ventTravel * 0.5);
      const next = ventStartOn ? info.dy < threshold : info.dy <= -threshold;
      if (next !== ventStartOn) commitHood({ ventilationOn: next });
    },
  });

  // Sash: drag vertically; it follows the pointer and snaps to the nearest stop.
  let sashHeight = 0;
  let startSashUp = 0;
  const stopSashDrag = bindDrag(live, '[data-drag="sash"]', {
    axis: 'y',
    onStart: (info) => {
      sashHeight = info.el.getBoundingClientRect().height;
      startSashUp = SASH_UP[store.state.room3.sash];
    },
    onMove: (info) => {
      if (!info.moved || sashHeight <= 0) return;
      const up = Math.min(SASH_MAX_UP, Math.max(0, startSashUp - (info.dy / sashHeight) * 100));
      info.el.style.setProperty('--sash-up', up.toFixed(2));
    },
    onEnd: (info) => {
      info.el.style.removeProperty('--sash-up');
      if (!info.moved || info.cancelled || sashHeight <= 0) return;
      const up = Math.min(SASH_MAX_UP, Math.max(0, startSashUp - (info.dy / sashHeight) * 100));
      let next: Sash = 'closed';
      let nearest = Infinity;
      for (const id of SASH_ORDER) {
        const gap = Math.abs(SASH_UP[id] - up);
        if (gap < nearest) {
          nearest = gap;
          next = id;
        }
      }
      if (next !== store.state.room3.sash) commitHood({ sash: next });
    },
  });

  const onSashKey = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    if (!(event.target instanceof Element)) return;
    const sash = event.target.closest<HTMLElement>('[data-drag="sash"]');
    if (!sash || !live.contains(sash)) return;
    event.preventDefault();
    const index = SASH_ORDER.indexOf(store.state.room3.sash);
    const step = event.key === 'ArrowUp' ? -1 : 1;
    const next =
      SASH_ORDER[Math.min(SASH_ORDER.length - 1, Math.max(0, index + step))] ?? 'open';
    if (next !== store.state.room3.sash) commitHood({ sash: next });
  };
  live.addEventListener('keydown', onSashKey);

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action, _el, event) => {
    if (stopped || !isKeyboardClick(event)) return;
    if (action === 'vent') {
      commitHood({ ventilationOn: !store.state.room3.ventilationOn });
      return;
    }
    if (action === 'sash') {
      const index = SASH_ORDER.indexOf(store.state.room3.sash);
      const next = SASH_ORDER[(index + 1) % SASH_ORDER.length] ?? 'open';
      commitHood({ sash: next });
    }
  });

  draw();
  return () => {
    stopped = true;
    stopVentDrag();
    stopSashDrag();
    live.removeEventListener('keydown', onSashKey);
    unsub();
  };
};

// ── Cleaner bottle shelf ───────────────────────────────────────────────────

const BOTTLE_CARDS = [
  { id: 'bleach', code: 'NaOCl', nameKey: 'bottlesBleachName', chemKey: 'bottlesBleachChem', warnKey: 'bottlesBleachWarn' },
  { id: 'acid', code: 'HCl', nameKey: 'bottlesAcidName', chemKey: 'bottlesAcidChem', warnKey: 'bottlesAcidWarn' },
  { id: 'leftover', code: '?', nameKey: 'bottlesLeftoverName', chemKey: 'bottlesLeftoverChem', warnKey: 'bottlesLeftoverWarn' },
] as const;

const renderBottles = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-bottles');
  card.innerHTML = modalHead({
    icon: 'bottle',
    eyebrow: escapeHtml(t('roomBadge', { n: 3 })),
    titleHtml: th('bottlesTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);
  let stopped = false;
  /** Bottles read with the magnifier this visit; readLabels marks all three at once. */
  const inspected = new Set<string>();

  const build = (): string => {
    const read = store.state.room3.labelsRead;
    const shelf = BOTTLE_CARDS.map((b) => {
      const seen = read || inspected.has(b.id);
      const label = seen ? `${t(b.nameKey)} - ${t(b.chemKey)}` : t('bottlesUnknown');
      const cls = `r3-bottle-card${seen ? ' is-seen' : ''}${read ? ' is-read' : ''}`;
      const open = read
        ? `<div class="${cls}">`
        : `<button type="button" class="${cls}" data-drag="bottle" data-action="inspect" data-bottle="${b.id}" data-focus="bottle-${b.id}" aria-label="${escapeHtml(label)}">`;
      const close = read ? '</div>' : '</button>';
      return `
        ${open}
          <span class="r3-bottle-figwrap">
            <span class="r3-bfig r3-c-${b.id}" aria-hidden="true"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">${seen ? b.code : '?'}</span></span>
            <span class="r3-peek" aria-hidden="true">${icon(seen ? 'check' : 'tag')}</span>
          </span>
          <span class="r3-bottle-text">
            ${
              seen
                ? `<span class="r3-bottle-name">${th(b.nameKey)}</span><span class="r3-bottle-chem">${th(b.chemKey)}</span><span class="r3-bottle-warn">${icon('alert')}<span class="r3-bottle-warn-text">${th(b.warnKey)}</span></span>`
                : `<span class="r3-bottle-name r3-bottle-unknown">${th('bottlesUnknown')}</span>`
            }
          </span>
        ${close}`;
    }).join('');
    return `
      ${read ? '' : dragHint('ixBottlesHint')}
      <div class="r3-bottles-stage${read ? ' is-read' : ''}">
        ${
          read
            ? ''
            : `<div class="r3-magnifier" data-drag="lens" aria-hidden="true"><span class="r3-lens-glass"></span><span class="r3-lens-handle"></span></div>`
        }
        <div class="r3-shelf">${shelf}</div>
      </div>
      ${read ? `<p class="done-chip">${icon('check')} ${th('bottlesReadDone')}</p>` : ''}
      ${note(icon('info') + ' ' + th('bottlesNote'), 'plain')}
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <button type="button" class="r3-risk-target" data-sniff-target data-action="sniff" data-focus="sniff" aria-label="${escapeHtml(t('bottlesSniff'))}">
          <span class="r3-risk-target-icon" aria-hidden="true">${icon('drop')}</span>
          <span class="r3-risk-target-text">${th('bottlesSniff')}</span>
        </button>
      </div>
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const inspectBottle = (id: string): void => {
    if (stopped || store.state.room3.labelsRead || inspected.has(id)) return;
    if (!BOTTLE_CARDS.some((b) => b.id === id)) return;
    inspected.add(id);
    if (inspected.size === BOTTLE_CARDS.length) {
      const res = store.readLabels();
      if (res.ok) {
        env.open({ kind: 'process', processId: 'read-labels' });
        return;
      }
    }
    draw();
  };

  // Magnifier: drag it over each bottle; release on a bottle to read its label.
  let overBottle: HTMLElement | null = null;
  const clearOverBottle = (): void => {
    overBottle?.classList.remove('is-over');
    overBottle = null;
  };
  const stopLensDrag = bindDrag(live, '[data-drag="lens"]', {
    onStart: () => clearOverBottle(),
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px) rotate(-8deg)`;
      const bottle = targetAt(info, '[data-bottle]');
      if (bottle === overBottle) return;
      clearOverBottle();
      if (!bottle) return;
      overBottle = bottle;
      bottle.classList.add('is-over');
    },
    onEnd: (info) => {
      clearOverBottle();
      info.el.style.transform = '';
      if (!info.moved || info.cancelled) return;
      const bottle = targetAt(info, '[data-bottle]');
      const id = bottle?.getAttribute('data-bottle');
      if (id) inspectBottle(id);
    },
  });

  // Sniff trap: drag a bottle whose label is not yet read onto the risk target.
  let overSniff: HTMLElement | null = null;
  const clearOverSniff = (): void => {
    overSniff?.classList.remove('is-over');
    overSniff = null;
  };
  const stopBottleDrag = bindDrag(live, '[data-drag="bottle"]', {
    onStart: () => clearOverSniff(),
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const id = info.el.getAttribute('data-bottle');
      const risky = id !== null && !inspected.has(id);
      const target = risky ? targetAt(info, '[data-sniff-target]') : null;
      if (target === overSniff) return;
      clearOverSniff();
      if (!target) return;
      overSniff = target;
      target.classList.add('is-over');
    },
    onEnd: (info) => {
      clearOverSniff();
      info.el.style.transform = '';
      if (!info.moved || info.cancelled) return;
      if (!targetAt(info, '[data-sniff-target]')) return;
      const id = info.el.getAttribute('data-bottle');
      if (!id || store.state.room3.labelsRead || inspected.has(id)) return;
      store.sniffBottle();
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action, el, event) => {
    if (stopped || !isKeyboardClick(event)) return;
    if (action === 'inspect') {
      const id = el.getAttribute('data-bottle');
      if (id) inspectBottle(id);
      return;
    }
    if (action === 'sniff') store.sniffBottle();
  });

  draw();
  return () => {
    stopped = true;
    stopLensDrag();
    stopBottleDrag();
    clearOverBottle();
    clearOverSniff();
    unsub();
  };
};

// ── Separate storage ───────────────────────────────────────────────────────

const STORE_BOTTLES = [
  {
    kind: 'bleach',
    code: 'NaOCl',
    nameKey: 'bottlesBleachName',
    actionKey: 'storageStoreBleach',
    rackKey: 'storageRackA',
  },
  {
    kind: 'acid',
    code: 'HCl',
    nameKey: 'bottlesAcidName',
    actionKey: 'storageStoreAcid',
    rackKey: 'storageRackB',
  },
] as const;

const renderStorage = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-storage');
  card.innerHTML = modalHead({
    icon: 'cabinet',
    eyebrow: escapeHtml(t('roomBadge', { n: 3 })),
    titleHtml: th('storageTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);
  let stopped = false;

  const isStored = (kind: BottleKind): boolean =>
    kind === 'bleach' ? store.state.room3.bleachStored : store.state.room3.acidStored;

  const build = (): string => {
    const r3 = store.state.room3;
    if (!r3.labelsRead) {
      return `${emptyState('cabinet', th('storageNeedLabels'))}${panelFooter()}`;
    }
    const onBench = STORE_BOTTLES.filter((b) => !isStored(b.kind));
    const bench = onBench.length
      ? `
        <div class="r3-bench" role="group" aria-label="${escapeHtml(t('ixStorageHint'))}">
          ${onBench
            .map(
              (b) => `
            <button type="button" class="r3-drag-bottle" data-drag="bottle" data-action="store" data-bottle="${b.kind}" data-focus="store-${b.kind}">
              <span class="r3-bottle-figwrap">
                <span class="r3-bfig r3-c-${b.kind}" aria-hidden="true"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">${b.code}</span></span>
              </span>
              <span class="r3-bottle-name">${th(b.nameKey)}</span>
              <span class="sr-only">${th(b.actionKey)}</span>
              <span class="r3-drag-mark" aria-hidden="true">${icon('touch')}</span>
            </button>`,
            )
            .join('')}
        </div>`
      : '';
    const racks = STORE_BOTTLES.map((b) => {
      const stored = isStored(b.kind);
      return `
        <section class="r3-rack r3-rack-${b.kind}" data-rack="${b.kind}" aria-labelledby="r3-rack-title-${b.kind}">
          <p class="r3-rack-code">${b.code}</p>
          <h3 class="r3-rack-title" id="r3-rack-title-${b.kind}">${th(b.rackKey)}</h3>
          <div class="r3-rack-slot${stored ? ' is-filled' : ''}">
            ${
              stored
                ? `<span class="r3-bfig r3-c-${b.kind}" aria-hidden="true"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">${b.code}</span></span>`
                : `<span class="r3-rack-empty" aria-hidden="true">${icon('cabinet')}</span>`
            }
          </div>
          ${stored ? `<p class="done-chip">${icon('check')} ${th('storageStored')}</p>` : ''}
        </section>`;
    }).join('');
    return `
      ${onBench.length ? dragHint('ixStorageHint') : ''}
      ${bench}
      <div class="r3-rack-grid">${racks}</div>
      ${note(icon('info') + ' ' + th('storageNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const commitStore = (kind: BottleKind): void => {
    const r3 = store.state.room3;
    if (!r3.labelsRead || isStored(kind)) return;
    const bothBefore = r3.bleachStored && r3.acidStored;
    const res = store.storeBottle(kind);
    if (res.ok) {
      const bothNow = store.state.room3.bleachStored && store.state.room3.acidStored;
      if (bothNow && !bothBefore) {
        env.open({ kind: 'process', processId: 'store-bottles' });
        return;
      }
      env.toast(t('toastBottleStored'), 'good');
      draw();
      // The stored bottle button is gone; keep keyboard focus inside the panel.
      if (live.contains(document.activeElement)) return;
      const next = live.querySelector<HTMLElement>('[data-focus]') ?? card.querySelector<HTMLElement>('.modal-close');
      next?.focus({ preventScroll: true });
      return;
    }
    draw();
  };

  let hoverRack: HTMLElement | null = null;
  const clearHover = (): void => {
    hoverRack?.classList.remove('is-over-ok', 'is-over-bad');
    hoverRack = null;
  };

  const stopDrag = bindDrag(live, '[data-drag="bottle"]', {
    onStart: () => clearHover(),
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const rack = targetAt(info, '[data-rack]');
      if (rack === hoverRack) return;
      clearHover();
      if (!rack) return;
      hoverRack = rack;
      const matches = rack.getAttribute('data-rack') === info.el.getAttribute('data-bottle');
      rack.classList.add(matches ? 'is-over-ok' : 'is-over-bad');
    },
    onEnd: (info) => {
      clearHover();
      info.el.style.transform = '';
      if (!info.moved || info.cancelled) return;
      const kind = toBottleKind(info.el.getAttribute('data-bottle'));
      if (!kind) return;
      const rack = targetAt(info, '[data-rack]');
      if (rack?.getAttribute('data-rack') === kind) commitStore(kind);
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action, el, event) => {
    if (stopped || !isKeyboardClick(event) || action !== 'store') return;
    const kind = toBottleKind(el.getAttribute('data-bottle'));
    if (kind) commitStore(kind);
  });

  draw();
  return () => {
    stopped = true;
    stopDrag();
    clearHover();
    unsub();
  };
};

// ── Labelling bench ────────────────────────────────────────────────────────

const renderLabel = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-label');
  card.innerHTML = modalHead({
    icon: 'tag',
    eyebrow: escapeHtml(t('roomBadge', { n: 3 })),
    titleHtml: th('labelTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);
  let stopped = false;

  const build = (): string => {
    const r3 = store.state.room3;
    if (r3.leftoverLabeled) {
      return `
        <div class="result-banner result-good">
          <span class="result-icon" aria-hidden="true">${icon('check')}</span>
          <p>${th('labelDone')}</p>
        </div>
        ${note(icon('info') + ' ' + th('labelDo'), 'plain')}
        ${panelFooter()}`;
    }
    return `
      <div class="r3-label-card">
        <span class="r3-label-tag-icon" aria-hidden="true">${icon('tag')}</span>
        <div>
          <p class="r3-label-q">${th('labelNote')}</p>
          <p class="r3-label-desc">${th('labelWhat')}</p>
        </div>
      </div>
      ${dragHint('ixLabelHint')}
      <div class="r3-label-stage">
        <button type="button" class="r3-label-bottle" data-label-bottle data-drag="risky-bottle" data-focus="labelBottle" aria-label="${escapeHtml(t('bottlesLeftoverName'))}">
          <span class="r3-bfig r3-c-leftover" aria-hidden="true"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">?</span></span>
          <span class="r3-drag-mark" aria-hidden="true">${icon('touch')}</span>
        </button>
        <button type="button" class="r3-sticker" data-drag="sticker" data-action="safe" data-focus="safe" aria-label="${escapeHtml(t('labelSafe'))}">
          <span class="r3-sticker-tag" aria-hidden="true">${icon('tag')}</span>
          <span class="r3-sticker-text">${th('labelSafe')}</span>
        </button>
      </div>
      <p class="hint-line r3-label-do">${icon('info')} ${th('labelDo')}</p>
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <p class="hint-line r3-risk-hint">${icon('alert')} ${th('ixLabelUnsafeHint')}</p>
        <button type="button" class="r3-risk-target r3-unsafe-shelf" data-unsafe-shelf data-action="unsafe" data-focus="unsafe" aria-label="${escapeHtml(t('labelUnsafe'))}">
          <span class="r3-risk-target-icon" aria-hidden="true">${icon('cabinet')}</span>
          <span class="r3-risk-target-text">${th('labelUnsafe')}</span>
        </button>
      </div>
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const commitSafe = (): void => {
    if (stopped || store.state.room3.leftoverLabeled) return;
    const res = store.labelLeftover(true);
    if (res.ok) {
      env.open({ kind: 'process', processId: 'label-leftover' });
      return;
    }
    draw();
  };

  const commitUnsafe = (): void => {
    if (stopped || store.state.room3.leftoverLabeled) return;
    store.labelLeftover(false);
  };

  // Sticker: drag it onto the bottle to label and store it safely.
  let overBottle: HTMLElement | null = null;
  const clearOverBottle = (): void => {
    overBottle?.classList.remove('is-over');
    overBottle = null;
  };
  const stopStickerDrag = bindDrag(live, '[data-drag="sticker"]', {
    onStart: () => clearOverBottle(),
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px) rotate(-4deg)`;
      const bottle = targetAt(info, '[data-label-bottle]');
      if (bottle === overBottle) return;
      clearOverBottle();
      if (!bottle) return;
      overBottle = bottle;
      bottle.classList.add('is-over');
    },
    onEnd: (info) => {
      clearOverBottle();
      info.el.style.transform = '';
      if (!info.moved || info.cancelled) return;
      if (targetAt(info, '[data-label-bottle]')) commitSafe();
    },
  });

  // Risky choice: drag the unlabelled bottle onto the "store unlabelled" shelf.
  let overShelf: HTMLElement | null = null;
  const clearOverShelf = (): void => {
    overShelf?.classList.remove('is-over');
    overShelf = null;
  };
  const stopRiskyDrag = bindDrag(live, '[data-drag="risky-bottle"]', {
    onStart: () => clearOverShelf(),
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px) rotate(-3deg)`;
      const shelf = targetAt(info, '[data-unsafe-shelf]');
      if (shelf === overShelf) return;
      clearOverShelf();
      if (!shelf) return;
      overShelf = shelf;
      shelf.classList.add('is-over');
    },
    onEnd: (info) => {
      clearOverShelf();
      info.el.style.transform = '';
      if (!info.moved || info.cancelled) return;
      if (targetAt(info, '[data-unsafe-shelf]')) commitUnsafe();
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action, _el, event) => {
    if (stopped || !isKeyboardClick(event)) return;
    if (action === 'safe') {
      commitSafe();
      return;
    }
    if (action === 'unsafe') commitUnsafe();
  });

  draw();
  return () => {
    stopped = true;
    stopStickerDrag();
    stopRiskyDrag();
    clearOverBottle();
    clearOverShelf();
    unsub();
  };
};

// ── Mixing bench ───────────────────────────────────────────────────────────

const MIX_BOTTLES = [
  { kind: 'bleach', code: 'NaOCl', nameKey: 'bottlesBleachName' },
  { kind: 'acid', code: 'HCl', nameKey: 'bottlesAcidName' },
] as const;

const renderMix = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-mix');
  card.innerHTML = modalHead({
    icon: 'flask',
    eyebrow: escapeHtml(t('roomBadge', { n: 3 })),
    titleHtml: th('mixTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);
  let stopped = false;
  let mixed = false;
  /** Bottles already dropped into the beaker this visit. */
  const added = new Set<BottleKind>();

  const build = (): string => {
    const remaining = MIX_BOTTLES.filter((b) => !added.has(b.kind));
    const contents = MIX_BOTTLES.filter((b) => added.has(b.kind));
    return `
      ${dragHint('ixMixHint')}
      <p class="panel-note panel-note-info">${icon('flask')} ${th('mixIntro')}</p>
      <div class="r3-mix-stage" role="group" aria-label="${escapeHtml(t('mixBtn'))}">
        <div class="r3-mix-bottles">
          ${remaining
            .map(
              (b) => `
            <button type="button" class="r3-mix-bottle" data-drag="mix" data-action="mix" data-bottle="${b.kind}" data-focus="mix-${b.kind}" aria-label="${escapeHtml(`${t(b.nameKey)} (${b.code}): ${t('mixBtn')}`)}">
              <span class="r3-bfig r3-c-${b.kind}" aria-hidden="true"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">${b.code}</span></span>
            </button>`,
            )
            .join('')}
        </div>
        ${remaining.length > 1 ? `<span class="r3-mix-plus" aria-hidden="true">+</span>` : ''}
        <span class="r3-mix-arrow" aria-hidden="true">${icon('arrowRight')}</span>
        <div class="r3-mix-beaker" data-mix-beaker aria-hidden="true">
          <span class="lab-beaker lab-beaker-sm">
            <span class="r3-mix-layer r3-mix-layer-bleach${added.has('bleach') ? ' is-in' : ''}"></span>
            <span class="r3-mix-layer r3-mix-layer-acid${added.has('acid') ? ' is-in' : ''}"></span>
            <span class="lab-beaker-shine"></span>
          </span>
          <span class="r3-mix-readout">${contents.length ? contents.map((b) => b.code).join(' + ') : '—'}</span>
        </div>
      </div>
      ${note(icon('alert') + ' ' + th('mixWarning'), 'warn')}
      ${note(icon('info') + ' ' + th('mixNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const addToBeaker = (kind: BottleKind): void => {
    if (stopped || mixed || added.has(kind)) return;
    added.add(kind);
    if (added.size === MIX_BOTTLES.length) {
      mixed = true;
      store.mixChemicals();
      return;
    }
    draw();
    // The added bottle button is gone; keep keyboard focus on the remaining bottle.
    if (!live.contains(document.activeElement)) {
      live.querySelector<HTMLElement>('[data-drag="mix"]')?.focus({ preventScroll: true });
    }
  };

  let overBeaker: HTMLElement | null = null;
  const clearOver = (): void => {
    overBeaker?.classList.remove('is-over');
    overBeaker = null;
  };

  const stopDrag = bindDrag(live, '[data-drag="mix"]', {
    onStart: () => clearOver(),
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px) rotate(-4deg)`;
      const beaker = targetAt(info, '[data-mix-beaker]');
      if (beaker === overBeaker) return;
      clearOver();
      if (!beaker) return;
      overBeaker = beaker;
      beaker.classList.add('is-over');
    },
    onEnd: (info) => {
      clearOver();
      info.el.style.transform = '';
      if (!info.moved || info.cancelled) return;
      if (!targetAt(info, '[data-mix-beaker]')) return;
      const kind = toBottleKind(info.el.getAttribute('data-bottle'));
      if (kind) addToBeaker(kind);
    },
  });

  onAction(live, (action, el, event) => {
    if (stopped || !isKeyboardClick(event) || action !== 'mix') return;
    const kind = toBottleKind(el.getAttribute('data-bottle'));
    if (kind) addToBeaker(kind);
  });

  draw();
  return () => {
    stopped = true;
    stopDrag();
    clearOver();
  };
};

// ── Exports ────────────────────────────────────────────────────────────────

export const room3PanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  hood: renderHood,
  bottles: renderBottles,
  storage: renderStorage,
  labelStation: renderLabel,
  mixBench: renderMix,
};
