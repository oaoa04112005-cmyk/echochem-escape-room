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
import { bindDrag, dropTargetAt, type DragInfo } from './gestureKit';
import type { PanelEnv } from './types';
import './panelsRoom3.css';

type Cleanup = () => void;
type Sash = 'open' | 'working' | 'closed';
type BottleKind = 'bleach' | 'acid';
type HintKey = 'ixHoodHint' | 'ixBottlesHint' | 'ixStorageHint' | 'ixLabelHint' | 'ixMixHint';

const dragHint = (key: HintKey): string =>
  `<p class="hint-line r3-hint">${icon('touch')} ${th(key)}</p>`;

/** Topmost drop target under the pointer, ignoring the element being dragged. */
const targetAt = (info: DragInfo, selector: string): HTMLElement | null => {
  const prev = info.el.style.pointerEvents;
  info.el.style.pointerEvents = 'none';
  try {
    return dropTargetAt(info.event, selector);
  } finally {
    info.el.style.pointerEvents = prev;
  }
};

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
          <button type="button" class="r3-fan" data-action="vent" data-focus="vent" aria-pressed="${r3.ventilationOn}">
            <span class="r3-rotor" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></span>
            <span class="sr-only">${th(r3.ventilationOn ? 'hoodVentToggleOff' : 'hoodVentToggleOn')}</span>
          </button>
          <span class="r3-hood-vent">
            <span class="r3-hood-vent-label">${th('hoodVent')}</span>
            <span class="chip chip-${r3.ventilationOn ? 'good' : 'neutral'}">${th(r3.ventilationOn ? 'hoodVentOn' : 'hoodVentOff')}</span>
          </span>
          <span class="r3-hood-led" aria-hidden="true"></span>
        </div>
        <div class="r3-hood-chamber">
          <div class="r3-airflow" aria-hidden="true"><span></span><span></span><span></span></div>
          <div class="r3-hood-flask" aria-hidden="true">${icon('flask')}</div>
          <div class="r3-hood-base" aria-hidden="true"></div>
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

  let sashHeight = 0;
  let startUp = 0;
  const stopDrag = bindDrag(live, '[data-drag="sash"]', {
    axis: 'y',
    onStart: (info) => {
      sashHeight = info.el.getBoundingClientRect().height;
      startUp = SASH_UP[store.state.room3.sash];
    },
    onMove: (info) => {
      if (!info.moved || sashHeight <= 0) return;
      const up = Math.min(SASH_MAX_UP, Math.max(0, startUp - (info.dy / sashHeight) * 100));
      info.el.style.setProperty('--sash-up', up.toFixed(2));
    },
    onEnd: (info) => {
      info.el.style.removeProperty('--sash-up');
      if (!info.moved || info.cancelled || sashHeight <= 0) return;
      const up = Math.min(SASH_MAX_UP, Math.max(0, startUp - (info.dy / sashHeight) * 100));
      let next: Sash = 'closed';
      let nearest = Infinity;
      for (const id of SASH_ORDER) {
        const gap = Math.abs(SASH_UP[id] - up);
        if (gap < nearest) {
          nearest = gap;
          next = id;
        }
      }
      commitHood({ sash: next });
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action) => {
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
    stopDrag();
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
  /** Bottles inspected in this visit; read marks every label at once. */
  const inspected = new Set<string>();

  const build = (): string => {
    const read = store.state.room3.labelsRead;
    const shelf = BOTTLE_CARDS.map((b) => {
      const seen = read || inspected.has(b.id);
      const label = seen ? `${t(b.nameKey)} - ${t(b.chemKey)}` : t('bottlesUnknown');
      const cls = `r3-bottle-card${seen ? ' is-seen' : ''}${read ? ' is-read' : ''}`;
      const open = read
        ? `<div class="${cls}">`
        : `<button type="button" class="${cls}" data-action="inspect" data-bottle="${b.id}" data-focus="bottle-${b.id}" aria-label="${escapeHtml(label)}">`;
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
      <div class="r3-shelf">${shelf}</div>
      ${read ? `<p class="done-chip">${icon('check')} ${th('bottlesReadDone')}</p>` : ''}
      ${note(icon('info') + ' ' + th('bottlesNote'), 'plain')}
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <button type="button" class="btn btn-danger-ghost btn-block" data-action="sniff" data-focus="sniff">${icon('alert')}<span>${th('bottlesSniff')}</span></button>
      </div>
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };
  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action, el) => {
    if (action === 'inspect') {
      const id = el.getAttribute('data-bottle');
      if (!id || store.state.room3.labelsRead || inspected.has(id)) return;
      inspected.add(id);
      if (inspected.size === BOTTLE_CARDS.length) {
        const res = store.readLabels();
        if (res.ok) {
          env.open({ kind: 'process', processId: 'read-labels' });
          return;
        }
      }
      draw();
      return;
    }
    if (action === 'sniff') {
      store.sniffBottle();
    }
  });
  draw();
  return () => {
    stopped = true;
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
      ${dragHint('ixStorageHint')}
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
    onStart: (info) => {
      clearHover();
      info.el.classList.remove('is-reject');
    },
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
      const kind = info.el.getAttribute('data-bottle');
      if (kind !== 'bleach' && kind !== 'acid') return;
      const rack = targetAt(info, '[data-rack]');
      if (rack?.getAttribute('data-rack') === kind) {
        commitStore(kind);
        return;
      }
      info.el.classList.add('is-reject');
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action, el) => {
    if (action !== 'store') return;
    const kind = el.getAttribute('data-bottle');
    if (kind === 'bleach' || kind === 'acid') commitStore(kind);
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
        <div class="result-banner result-good r3-label-done">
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
        <div class="r3-label-bottle" data-label-bottle aria-hidden="true">
          <span class="r3-bfig r3-c-leftover"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">?</span></span>
        </div>
        <button type="button" class="r3-sticker" data-drag="sticker" data-action="safe" data-focus="safe">
          <span class="r3-sticker-tag" aria-hidden="true">${icon('tag')}</span>
          <span class="r3-sticker-text">${th('labelSafe')}</span>
        </button>
      </div>
      <p class="hint-line r3-label-do">${icon('info')} ${th('labelDo')}</p>
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <button type="button" class="btn btn-danger-ghost btn-block" data-action="unsafe" data-focus="unsafe">${icon('alert')}<span>${th('labelUnsafe')}</span></button>
      </div>
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const commitSafe = (): void => {
    if (store.state.room3.leftoverLabeled) return;
    const res = store.labelLeftover(true);
    if (res.ok) {
      env.open({ kind: 'process', processId: 'label-leftover' });
      return;
    }
    draw();
  };

  let overBottle: HTMLElement | null = null;
  const clearOver = (): void => {
    overBottle?.classList.remove('is-over');
    overBottle = null;
  };

  const stopDrag = bindDrag(live, '[data-drag="sticker"]', {
    onStart: (info) => {
      clearOver();
      info.el.classList.remove('is-reject');
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px) rotate(2deg)`;
      const bottle = targetAt(info, '[data-label-bottle]');
      if (bottle === overBottle) return;
      clearOver();
      if (!bottle) return;
      overBottle = bottle;
      bottle.classList.add('is-over');
    },
    onEnd: (info) => {
      clearOver();
      info.el.style.transform = '';
      if (!info.moved || info.cancelled) return;
      if (targetAt(info, '[data-label-bottle]')) {
        commitSafe();
        return;
      }
      info.el.classList.add('is-reject');
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action) => {
    if (action === 'safe') {
      commitSafe();
      return;
    }
    if (action === 'unsafe') {
      store.labelLeftover(false);
    }
  });

  draw();
  return () => {
    stopped = true;
    stopDrag();
    clearOver();
    unsub();
  };
};

// ── Mixing bench ───────────────────────────────────────────────────────────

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
  let mixed = false;

  live.innerHTML = `
    ${dragHint('ixMixHint')}
    <p class="panel-note panel-note-info">${icon('flask')} ${th('mixIntro')}</p>
    <div class="r3-mix-stage" role="group" aria-label="${escapeHtml(t('mixBtn'))}">
      <button type="button" class="r3-mix-bottle" data-drag="mix" data-action="mix" data-focus="mix-bleach" aria-label="${escapeHtml(`${t('bottlesBleachName')} (NaOCl): ${t('mixBtn')}`)}">
        <span class="r3-bfig r3-c-bleach" aria-hidden="true"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">NaOCl</span></span>
      </button>
      <span class="r3-mix-plus" aria-hidden="true">+</span>
      <button type="button" class="r3-mix-bottle" data-drag="mix" data-action="mix" data-focus="mix-acid" aria-label="${escapeHtml(`${t('bottlesAcidName')} (HCl): ${t('mixBtn')}`)}">
        <span class="r3-bfig r3-c-acid" aria-hidden="true"><span class="r3-bfig-cap"></span><span class="r3-bfig-body">HCl</span></span>
      </button>
      <span class="r3-mix-arrow" aria-hidden="true">${icon('arrowRight')}</span>
      <div class="r3-mix-beaker" data-mix-beaker aria-hidden="true">
        <span class="lab-beaker lab-beaker-sm">
          <span class="lab-beaker-liquid" style="background:#D9E6E2"></span>
          <span class="lab-beaker-shine"></span>
        </span>
      </div>
    </div>
    ${note(icon('alert') + ' ' + th('mixWarning'), 'warn')}
    ${note(icon('info') + ' ' + th('mixNote'), 'plain')}
    ${panelFooter()}`;

  const doMix = (): void => {
    if (mixed) return;
    mixed = true;
    store.mixChemicals();
  };

  let overBeaker: HTMLElement | null = null;
  const clearOver = (): void => {
    overBeaker?.classList.remove('is-over');
    overBeaker = null;
  };

  const stopDrag = bindDrag(live, '[data-drag="mix"]', {
    onStart: (info) => {
      clearOver();
      info.el.classList.remove('is-reject');
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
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
      if (targetAt(info, '[data-mix-beaker]')) {
        doMix();
        return;
      }
      info.el.classList.add('is-reject');
    },
  });

  onAction(live, (action) => {
    if (action === 'mix') doMix();
  });

  return () => {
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
