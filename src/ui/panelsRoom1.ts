import './panelsRoom1.css';
import { INDICATOR_STYLE, createBoilSim, isNeutral, stepBoil, type BoilSim, type HeatLevel } from '../game/chem';
import { STATIONS } from '../game/content';
import type { UiKey } from '../game/i18n';
import type { IndicatorKey } from '../game/types';
import { bindDrag, dropTargetAt, type DragInfo } from './gestureKit';
import {
  activeFocusKey,
  emptyState,
  escapeHtml,
  formulaChip,
  icon,
  modalHead,
  note,
  num,
  onAction,
  panelFooter,
  pct,
  reasonText,
  restoreFocusKey,
  t,
  th,
  trh,
} from './panelKit';
import type { PanelEnv } from './types';

type Cleanup = () => void;

const BOIL_ZONE_KEY = {
  weak: 'stoveZoneWeak',
  suboptimal: 'stoveZoneSub',
  optimal: 'stoveZoneOptimal',
  overheat: 'stoveZoneOver',
} as const;

const BOIL_TONE = {
  weak: 'info',
  suboptimal: 'info',
  optimal: 'good',
  overheat: 'warn',
} as const;

const INDICATOR_LABEL_KEY: Record<
  IndicatorKey,
  'indicatorStrongAcid' | 'indicatorAcid' | 'indicatorNeutral' | 'indicatorBase' | 'indicatorStrongBase'
> = {
  strongAcid: 'indicatorStrongAcid',
  acid: 'indicatorAcid',
  neutral: 'indicatorNeutral',
  base: 'indicatorBase',
  strongBase: 'indicatorStrongBase',
};

// ── Stove & pot ──────────────────────────────────────────────────────────────

const HEAT_LEVELS = ['off', 'low', 'medium', 'high'] as const;

const HEAT_LABEL_KEY: Record<HeatLevel, 'stoveOff' | 'stoveLow' | 'stoveMedium' | 'stoveHigh'> = {
  off: 'stoveOff',
  low: 'stoveLow',
  medium: 'stoveMedium',
  high: 'stoveHigh',
};

const levelAtProgress = (progress: number): HeatLevel => {
  const idx = Math.min(HEAT_LEVELS.length - 1, Math.max(0, Math.round(progress * (HEAT_LEVELS.length - 1))));
  return HEAT_LEVELS[idx] ?? 'off';
};

const potArt = (withCabbage: boolean): string => `
  <span class="ix-pot-art" aria-hidden="true">
    <span class="ix-pot-handle ix-pot-handle-l"></span>
    <span class="ix-pot-handle ix-pot-handle-r"></span>
    <span class="ix-pot-rim"></span>
    <span class="ix-pot-vessel">
      <span class="ix-pot-water${withCabbage ? ' has-cabbage' : ''}">
        ${withCabbage ? '<span class="ix-pot-cabbage"><i></i><i></i><i></i><i></i><i></i></span>' : ''}
        <span class="ix-bubble ix-b1"></span>
        <span class="ix-bubble ix-b2"></span>
        <span class="ix-bubble ix-b3"></span>
        <span class="ix-bubble ix-b4"></span>
      </span>
    </span>
    <span class="ix-steam"><i></i><i></i><i></i></span>
  </span>`;

/** Stove unit + pot; interactive pot is a real button (tap to touch, drop target for cabbage). */
const stoveSceneHtml = (interactive: boolean): string => `
  <div class="ix-stove-scene" data-ref="scene" data-heat="off" data-boil="off">
    <div class="ix-stove-unit">
      ${
        interactive
          ? `<button type="button" class="ix-pot-btn" data-action="touch" data-focus="touch" data-drop="pot" aria-label="${escapeHtml(t('stoveTouch'))}">${potArt(true)}</button>`
          : `<div class="ix-pot-static" data-drop="pot">${potArt(false)}</div>`
      }
      <div class="ix-flames" aria-hidden="true"><span class="ix-flame"></span><span class="ix-flame"></span><span class="ix-flame"></span></div>
      <div class="ix-stove-body" aria-hidden="true">
        <span class="ix-burner-ring"></span>
        <span class="ix-grate"></span>
      </div>
    </div>
  </div>`;

const heatDialHtml = (current: HeatLevel): string => `
  <button type="button" class="ix-heat-dial" data-action="cycle-heat" data-focus="dial" aria-label="${escapeHtml(`${t('stoveHeat')}: ${t(HEAT_LABEL_KEY[current])}`)}" aria-describedby="ix-stove-hint">
    <span class="ix-dial-track" aria-hidden="true">
      <span class="ix-dial-rail"></span>
      <span class="ix-dial-fill" data-ref="dial-fill"></span>
      <span class="ix-dial-stop" style="left:0%"></span>
      <span class="ix-dial-stop" style="left:33.333%"></span>
      <span class="ix-dial-stop" style="left:66.667%"></span>
      <span class="ix-dial-stop" style="left:100%"></span>
      <span class="ix-dial-knob" data-ref="dial-knob"></span>
    </span>
    <span class="ix-dial-labels" aria-hidden="true">
      ${HEAT_LEVELS.map((level) => `<span>${th(HEAT_LABEL_KEY[level])}</span>`).join('')}
    </span>
  </button>`;

const renderStove = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-stove');
  card.innerHTML = modalHead({
    icon: 'flame',
    eyebrow: escapeHtml(t('roomBadge', { n: 1 })),
    titleHtml: th('stoveTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  let heat: HeatLevel = 'off';
  let sim: BoilSim = createBoilSim(store.state.room1.potTemp);
  let finished = store.state.room1.extractReady;
  let stopped = false;
  let raf = 0;
  let lastTs = 0;
  let phase: 'ready' | 'empty' | 'boil' | null = null;
  let suppressActionsUntil = 0;
  let dragStartHeat: HeatLevel = 'off';

  const zoneMarker = (temp: number): number => {
    const min = 25;
    const max = 110;
    return Math.max(0, Math.min(100, ((temp - min) / (max - min)) * 100));
  };

  const readyHtml = (): string => `
    <div class="result-banner result-good">
      <span class="result-icon" aria-hidden="true">${icon('check')}</span>
      <p>${th('stoveReady')}</p>
    </div>
    <button type="button" class="btn btn-secondary btn-block" data-action="touch" data-focus="touch">${icon('thermometer')}<span>${th('stoveTouch')}</span></button>
    ${note(icon('info') + ' ' + th('stoveNote'), 'plain')}
    ${panelFooter()}`;

  const emptyHtml = (): string => {
    const canAdd = store.state.hand === 'choppedCabbage';
    return `
      ${emptyState('flame', th('stoveEmpty'))}
      <div class="ix-counter">
        ${stoveSceneHtml(false)}
        ${
          canAdd
            ? `<button type="button" class="ix-cabbage-token" data-action="add" data-focus="add" aria-label="${escapeHtml(t('stoveAddCabbage'))}">
                 <span class="ix-cabbage-art" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
               </button>`
            : ''
        }
      </div>
      ${canAdd ? `<p class="hint-line">${icon('info')} ${th('ixStoveAddHint')}</p>` : ''}
      ${canAdd ? `<button type="button" class="btn btn-primary btn-block" data-action="add">${icon('cabbage')}<span>${th('stoveAddCabbage')}</span></button>` : ''}
      ${note(icon('info') + ' ' + th('stoveNote'), 'plain')}
      ${panelFooter()}`;
  };

  const boilHtml = (): string => `
    ${stoveSceneHtml(true)}
    <p class="hint-line" id="ix-stove-hint">${icon('info')} ${th('ixStoveHint')}</p>
    <section class="panel-section">
      <h3 class="panel-section-title"><span class="section-title-row">${icon('flame')} <span>${escapeHtml(t('stoveHeat'))}</span></span></h3>
      ${heatDialHtml(heat)}
      <div class="segmented segmented-4" role="group" aria-label="${escapeHtml(t('stoveHeat'))}">
        ${HEAT_LEVELS.map((level) => {
          const active = heat === level;
          return `<button type="button" class="seg-btn ix-heat-level${active ? ' is-active' : ''}${level === 'high' ? ' seg-risky' : ''}" data-action="heat" data-level="${level}" data-focus="heat-${level}" aria-pressed="${active}">
            ${icon(level === 'off' ? 'x' : 'flame')}<span>${th(HEAT_LABEL_KEY[level])}</span>
          </button>`;
        }).join('')}
      </div>
    </section>
    <div class="gauge ix-gauge">
      <div class="gauge-top">
        <span class="gauge-value" aria-hidden="true"><span data-ref="gauge-num">${num(sim.temp, 0)}</span><small>°C</small></span>
        <span class="zone-chip zone-weak" data-ref="zone-chip"></span>
      </div>
      <div class="temp-scale" aria-hidden="true">
        <div class="temp-marker" data-ref="marker" style="left:${zoneMarker(sim.temp).toFixed(1)}%"></div>
      </div>
      <div class="temp-scale-labels" aria-hidden="true">
        <span>25°</span><span>75°</span><span>85°</span><span>100°</span>
      </div>
      <p class="panel-note panel-note-info" data-ref="zone-note"></p>
      <div class="progress" data-ref="progress" role="progressbar" aria-label="${escapeHtml(t('stoveHeat'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct(sim.progress)}">
        <div class="progress-fill progress-forest" data-ref="progress-fill" style="width:${pct(sim.progress)}%"></div>
      </div>
      <p class="gauge-caption" data-ref="progress-caption"></p>
    </div>
    <button type="button" class="btn btn-secondary btn-block" data-action="touch">${icon('thermometer')}<span>${th('stoveTouch')}</span></button>
    ${note(icon('info') + ' ' + th('stoveNote'), 'plain')}
    ${panelFooter()}`;

  /** Updates live readouts/classes in place so an active knob drag is never destroyed. */
  const syncBoil = (): void => {
    if (stopped || phase !== 'boil') return;
    const scene = live.querySelector<HTMLElement>('[data-ref="scene"]');
    if (!scene) return;
    const temp = sim.temp;
    const zone: keyof typeof BOIL_ZONE_KEY | 'boilover' = sim.status === 'done' ? 'optimal' : sim.status;
    const zoneKey = zone === 'boilover' ? 'stoveZoneOver' : BOIL_ZONE_KEY[zone];
    const zoneTone = zone === 'boilover' ? 'warn' : BOIL_TONE[zone];
    const hot = zone === 'overheat' || zone === 'boilover';
    scene.dataset.heat = heat;
    scene.dataset.boil = temp > 100 ? 'overheat' : temp >= 85 ? 'boil' : temp >= 55 ? 'simmer' : 'off';

    const gaugeNum = live.querySelector<HTMLElement>('[data-ref="gauge-num"]');
    if (gaugeNum) gaugeNum.textContent = num(temp, 0);
    const marker = live.querySelector<HTMLElement>('[data-ref="marker"]');
    if (marker) marker.style.left = `${zoneMarker(temp).toFixed(1)}%`;

    const zoneChip = live.querySelector<HTMLElement>('[data-ref="zone-chip"]');
    if (zoneChip && zoneChip.dataset.zone !== zone) {
      zoneChip.dataset.zone = zone;
      zoneChip.className = `zone-chip zone-${zone}`;
      zoneChip.innerHTML = `${icon(zone === 'optimal' ? 'check' : hot ? 'alert' : 'info')} ${th(zoneKey)}`;
    }
    const zoneNote = live.querySelector<HTMLElement>('[data-ref="zone-note"]');
    if (zoneNote && zoneNote.dataset.zone !== zone) {
      zoneNote.dataset.zone = zone;
      zoneNote.className = `panel-note panel-note-${zoneTone}`;
      zoneNote.innerHTML = th(zoneKey);
    }

    const p = pct(sim.progress);
    const progress = live.querySelector<HTMLElement>('[data-ref="progress"]');
    if (progress) {
      progress.setAttribute('aria-valuenow', String(p));
      progress.setAttribute('aria-label', t('stoveProgress', { pct: p }));
    }
    const fill = live.querySelector<HTMLElement>('[data-ref="progress-fill"]');
    if (fill) {
      fill.style.width = `${p}%`;
      fill.classList.toggle('progress-coral', hot);
      fill.classList.toggle('progress-forest', !hot);
    }
    const caption = live.querySelector<HTMLElement>('[data-ref="progress-caption"]');
    if (caption) caption.innerHTML = th('stoveProgress', { pct: p });

    const idx = HEAT_LEVELS.indexOf(heat);
    const ratio = idx < 0 ? 0 : idx / (HEAT_LEVELS.length - 1);
    const knob = live.querySelector<HTMLElement>('[data-ref="dial-knob"]');
    if (knob) knob.style.left = `${ratio * 100}%`;
    const dialFill = live.querySelector<HTMLElement>('[data-ref="dial-fill"]');
    if (dialFill) dialFill.style.width = `${ratio * 100}%`;
    const dial = live.querySelector<HTMLElement>('.ix-heat-dial');
    if (dial) dial.setAttribute('aria-label', `${t('stoveHeat')}: ${t(HEAT_LABEL_KEY[heat])}`);
    live.querySelectorAll<HTMLElement>('.ix-heat-level').forEach((btn) => {
      const active = btn.dataset.level === heat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };

  const rebuild = (next: 'ready' | 'empty' | 'boil'): void => {
    const prevKey = activeFocusKey(live);
    live.innerHTML = next === 'ready' ? readyHtml() : next === 'empty' ? emptyHtml() : boilHtml();
    syncBoil();
    if (prevKey) {
      restoreFocusKey(live, prevKey);
      if (!live.contains(document.activeElement)) {
        live.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
      }
    }
  };

  const renderOrSync = (): void => {
    if (stopped) return;
    const r1 = store.state.room1;
    const next = r1.extractReady || finished ? 'ready' : !r1.potHasCabbage ? 'empty' : 'boil';
    if (next !== phase) {
      phase = next;
      rebuild(next);
      return;
    }
    if (next === 'boil') syncBoil();
  };

  const stopLoop = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const frame = (ts: number): void => {
    raf = 0;
    if (stopped || finished) return;
    const r1 = store.state.room1;
    if (!r1.potHasCabbage || r1.extractReady) {
      renderOrSync();
      return;
    }
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    sim = stepBoil(sim, heat, dt);
    if (sim.temp !== r1.potTemp) store.setPotTemp(sim.temp);
    if (sim.status === 'boilover') {
      finished = true;
      stopLoop();
      store.triggerIncident(2);
      return;
    }
    if (sim.status === 'done') {
      const res = store.completeExtract();
      heat = 'off';
      if (res.ok) {
        finished = true;
        renderOrSync();
        env.open({ kind: 'process', processId: 'boil' });
        return;
      }
      // Extremely unlikely (rounded boundary): resume from just under completion.
      sim = { ...sim, status: 'optimal', progress: 0.98 };
    }
    renderOrSync();
    if (!stopped) raf = requestAnimationFrame(frame);
  };

  const startLoop = (): void => {
    if (stopped || raf || finished) return;
    const r1 = store.state.room1;
    if (!r1.potHasCabbage || r1.extractReady) return;
    lastTs = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const addCabbage = (): void => {
    if (stopped) return;
    const res = store.putCabbageInPot();
    if (res.ok) {
      env.toast(t('toastCabbageInPot'), 'good');
      sim = createBoilSim(store.state.room1.potTemp);
      heat = 'off';
      startLoop();
      renderOrSync();
    } else if (res.reason) {
      env.toast(reasonText(res.reason), 'info');
    }
  };

  /** Snaps the dial knob to the nearest of off/low/medium/high while dragging. */
  const knobDrag = bindDrag(live, '.ix-heat-dial', {
    axis: 'x',
    threshold: 6,
    onStart: () => {
      dragStartHeat = heat;
      live.querySelector('.ix-heat-dial')?.classList.add('is-adjusting');
    },
    onMove: (info) => {
      if (!info.moved || phase !== 'boil') return;
      heat = levelAtProgress(info.progress);
      if (heat !== 'off') startLoop();
      syncBoil();
    },
    onEnd: (info) => {
      live.querySelector('.ix-heat-dial')?.classList.remove('is-adjusting');
      if (phase !== 'boil' || !info.moved) return;
      suppressActionsUntil = performance.now() + 220;
      heat = info.cancelled ? dragStartHeat : levelAtProgress(info.progress);
      if (heat !== 'off') startLoop();
      syncBoil();
    },
  });

  /** Drag the chopped cabbage pile onto the pot (tap is handled by its click action). */
  const cabbageDrag = bindDrag(live, '.ix-cabbage-token', {
    axis: 'x',
    threshold: 6,
    onMove: (info) => {
      if (!info.moved || phase !== 'empty') return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px) rotate(-4deg)`;
      const over = !!dropTargetAt(info.event, '[data-drop="pot"]');
      live.querySelector('.ix-stove-scene')?.classList.toggle('is-drop-ready', over);
    },
    onEnd: (info) => {
      info.el.style.transform = '';
      live.querySelector('.ix-stove-scene')?.classList.remove('is-drop-ready');
      if (stopped || info.cancelled || !info.moved || phase !== 'empty') return;
      suppressActionsUntil = performance.now() + 220;
      if (dropTargetAt(info.event, '[data-drop="pot"]')) addCabbage();
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type !== 'change' && event.type !== 'tick') return;
    if (store.state.room1.extractReady) finished = true;
    renderOrSync();
  });

  onAction(live, (action, el) => {
    if (stopped || performance.now() < suppressActionsUntil) return;
    if (action === 'add') {
      addCabbage();
      return;
    }
    if (action === 'heat') {
      const level = el.getAttribute('data-level');
      if (level === 'off' || level === 'low' || level === 'medium' || level === 'high') {
        heat = level;
        if (level !== 'off') startLoop();
        syncBoil();
      }
      return;
    }
    if (action === 'cycle-heat') {
      if (phase !== 'boil') return;
      const next = HEAT_LEVELS[(HEAT_LEVELS.indexOf(heat) + 1) % HEAT_LEVELS.length] ?? 'off';
      heat = next;
      if (next !== 'off') startLoop();
      syncBoil();
      return;
    }
    if (action === 'touch') {
      const temp = store.state.room1.potTemp;
      const res = store.touchPot();
      if (!res.ok) return; // incident card takes over
      env.toast(
        t(store.state.hand === 'cloth' && temp > 55 ? 'toastClothSafe' : 'toastPotCool'),
        'good',
      );
    }
  });

  renderOrSync();
  startLoop();

  return () => {
    stopped = true;
    stopLoop();
    unsub();
    knobDrag();
    cabbageDrag();
  };
};

// ── Waste bench ──────────────────────────────────────────────────────────────

type BottleKind = 'indicator' | 'naoh' | 'hcl';

const BOTTLE_ACTION: Record<BottleKind, 'apply' | 'naoh' | 'hcl'> = {
  indicator: 'apply',
  naoh: 'naoh',
  hcl: 'hcl',
};

const BOTTLE_LABEL_KEY: Record<BottleKind, UiKey> = {
  indicator: 'wasteApply',
  naoh: 'wasteAddNaoh',
  hcl: 'wasteAddHcl',
};

const bottleHtml = (kind: BottleKind): string => {
  const focus = kind === 'indicator' ? 'apply' : kind;
  const tag = kind === 'indicator' ? icon('drop') : kind === 'naoh' ? 'NaOH' : 'HCl';
  return `
    <button type="button" class="ix-bottle ix-bottle-${kind}" data-action="${BOTTLE_ACTION[kind]}" data-focus="${focus}" aria-label="${escapeHtml(t(BOTTLE_LABEL_KEY[kind]))}"${kind === 'indicator' ? '' : ' disabled'}>
      <span class="ix-bottle-art" aria-hidden="true">
        <span class="ix-bottle-dropper"></span>
        <span class="ix-bottle-cap"></span>
        <span class="ix-bottle-neck"></span>
        <span class="ix-bottle-body">
          <span class="ix-bottle-liquid"></span>
          <span class="ix-bottle-tag">${tag}</span>
        </span>
      </span>
    </button>`;
};

const wasteStageHtml = (): string => `
  <div class="ix-waste-stage" data-ref="waste-stage" data-applied="false" data-neutral="false">
    <div class="ix-waste-bench">
      <div class="ix-waste-rack" role="group" aria-label="${escapeHtml(t('wasteTitle'))}">
        ${bottleHtml('indicator')}
        ${bottleHtml('naoh')}
        ${bottleHtml('hcl')}
      </div>
      <div class="ix-waste-floor">
        <button type="button" class="ix-beaker-btn" data-action="beaker" data-focus="beaker" aria-label="${escapeHtml(t('ixWasteDisposeHint'))}">
          <span class="lab-beaker ix-waste-beaker" aria-hidden="true">
            <span class="lab-beaker-liquid" data-ref="beaker-liquid"></span>
            <span class="lab-beaker-shine"></span>
          </span>
          <span class="ix-beaker-drip" aria-hidden="true"><i></i><i></i></span>
        </button>
        <span class="ix-drag-arrow" aria-hidden="true">${icon('right')}</span>
        <button type="button" class="ix-sink-btn" data-action="dispose" data-focus="dispose" data-drop="sink" aria-label="${escapeHtml(t('wasteDispose'))}" disabled>
          <span class="ix-sink-art" aria-hidden="true">
            <span class="ix-sink-basin"></span>
            <span class="ix-sink-faucet"></span>
            <span class="ix-sink-puddle"></span>
          </span>
          <span class="ix-sink-label">${th('wasteDispose')}</span>
        </button>
      </div>
    </div>
    <div class="beaker-readout">
      <p class="ph-value" data-ref="ph-value"></p>
      <p class="beaker-color" data-ref="color-line"></p>
    </div>
  </div>`;

const renderWaste = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-waste');
  card.innerHTML = modalHead({
    icon: 'flask',
    eyebrow: escapeHtml(t('roomBadge', { n: 1 })),
    titleHtml: th('wasteTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  type Phase = 'locked' | 'disposed' | 'active';
  let phase: Phase | null = null;
  let stopped = false;
  let pendingDrip: BottleKind | null = null;
  let suppressActionsUntil = 0;
  let ghost: HTMLElement | null = null;

  const lockedHtml = (): string => `${emptyState('flask', th('wasteNeedExtract'))}${panelFooter()}`;

  const disposedHtml = (): string => `
    <div class="result-banner result-good">
      <span class="result-icon" aria-hidden="true">${icon('check')}</span>
      <p>${th('wasteDisposed')}</p>
    </div>
    ${formulaChip(icon('sparkles') + escapeHtml(t('wasteEq')))}
    ${panelFooter()}`;

  const activeHtml = (): string => `
    ${wasteStageHtml()}
    ${formulaChip(icon('sparkles') + escapeHtml(t('wasteEq')))}
    <div data-show="pre">
      <button type="button" class="btn btn-primary btn-block" data-action="apply">${icon('drop')}<span>${th('wasteApply')}</span></button>
      <p class="hint-line">${icon('info')} ${th('ixWasteIndicatorHint')}</p>
      ${note(icon('info') + ' ' + th('wasteIndicatorHint'), 'plain')}
    </div>
    <div data-show="post" hidden>
      <p class="panel-note" data-ref="status-note"></p>
      <div class="drop-row">
        <button type="button" class="btn btn-secondary" data-action="naoh">${icon('drop')}<span>${th('wasteAddNaoh')}</span></button>
        <button type="button" class="btn btn-secondary" data-action="hcl">${icon('drop')}<span>${th('wasteAddHcl')}</span></button>
      </div>
      <p class="hint-line">${icon('info')} ${th('wasteDropHint')} <strong class="inline-strong">${th('wasteTarget')}</strong></p>
      <p class="hint-line">${icon('info')} ${th('ixWasteDisposeHint')}</p>
      <button type="button" class="btn btn-secondary btn-block" data-ref="dispose-btn" data-action="dispose">${icon('sink')}<span>${th('wasteDispose')}</span></button>
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <button type="button" class="btn btn-danger-ghost btn-block" data-action="taste" data-focus="taste">${icon('alert')}<span>${th('wasteTaste')}</span></button>
      </div>
    </div>
    ${panelFooter()}`;

  /** Syncs the static beaker/bottle/sink scene from the store without rebuilding DOM. */
  const syncActive = (): void => {
    if (stopped || phase !== 'active') return;
    const r1 = store.state.room1;
    const stage = live.querySelector<HTMLElement>('[data-ref="waste-stage"]');
    if (!stage) return;
    const key = r1.indicatorColorKey;
    const applied = r1.indicatorApplied && key !== null;
    const neutral = isNeutral(r1.ph);
    stage.dataset.applied = String(applied);
    stage.dataset.neutral = String(neutral);

    const liquid = applied && key !== null ? INDICATOR_STYLE[key].liquid : '#EDE4D2';
    const beakerLiquid = stage.querySelector<HTMLElement>('[data-ref="beaker-liquid"]');
    if (beakerLiquid) beakerLiquid.style.background = liquid;
    const phValue = stage.querySelector<HTMLElement>('[data-ref="ph-value"]');
    if (phValue) phValue.textContent = applied ? t('wastePh', { ph: num(r1.ph, 1) }) : t('wastePhHidden');
    const colorLine = stage.querySelector<HTMLElement>('[data-ref="color-line"]');
    if (colorLine) {
      colorLine.innerHTML =
        applied && key !== null
          ? `<span class="beaker-color-cap">${th('indicatorColorCaption')}</span> ${th(INDICATOR_LABEL_KEY[key])}`
          : th('wasteIndicatorHint');
    }

    const indicator = stage.querySelector<HTMLButtonElement>('.ix-bottle-indicator');
    const naoh = stage.querySelector<HTMLButtonElement>('.ix-bottle-naoh');
    const hcl = stage.querySelector<HTMLButtonElement>('.ix-bottle-hcl');
    if (indicator) indicator.disabled = applied || r1.wasteDisposed;
    if (naoh) naoh.disabled = !applied || r1.wasteDisposed;
    if (hcl) hcl.disabled = !applied || r1.wasteDisposed;
    const sink = stage.querySelector<HTMLButtonElement>('.ix-sink-btn');
    if (sink) sink.disabled = !applied || r1.wasteDisposed;

    live.querySelectorAll<HTMLElement>('[data-show]').forEach((el) => {
      el.hidden = el.dataset.show === 'pre' ? applied : !applied;
    });
    const statusNote = live.querySelector<HTMLElement>('[data-ref="status-note"]');
    if (statusNote) {
      const statusKey: UiKey = neutral ? 'wasteInRange' : r1.ph < 6.5 ? 'wasteOutAcid' : 'wasteOutBase';
      const statusTone = neutral ? 'good' : r1.ph < 6.5 ? 'info' : 'warn';
      statusNote.className = `panel-note panel-note-${statusTone}`;
      statusNote.innerHTML = `${icon(neutral ? 'check' : 'info')} ${th(statusKey)}`;
    }
    const disposeBtn = live.querySelector<HTMLElement>('[data-ref="dispose-btn"]');
    if (disposeBtn) {
      disposeBtn.classList.toggle('btn-primary', neutral);
      disposeBtn.classList.toggle('btn-secondary', !neutral);
    }

    if (pendingDrip) {
      stage.dataset.drip = pendingDrip;
      pendingDrip = null;
      stage.classList.remove('is-dripping');
      void stage.offsetWidth; // restart the one-shot drip animation
      stage.classList.add('is-dripping');
    }
  };

  const renderOrSync = (): void => {
    if (stopped) return;
    const r1 = store.state.room1;
    const next: Phase = !r1.extractReady ? 'locked' : r1.wasteDisposed ? 'disposed' : 'active';
    live.innerHTML = next === 'locked' ? lockedHtml() : next === 'disposed' ? disposedHtml() : activeHtml();
    phase = next;
    if (next === 'active') syncActive();
  };

  const doApply = (): void => {
    if (stopped) return;
    pendingDrip = 'indicator';
    const res = store.applyIndicator();
    syncActive();
    if (res.ok) env.open({ kind: 'process', processId: 'indicator' });
  };

  const doDrop = (reagent: 'naoh' | 'hcl'): void => {
    if (stopped) return;
    pendingDrip = reagent;
    const wasNeutralized = store.state.room1.neutralized;
    const res = store.addNeutraliserDrop(reagent);
    syncActive();
    if (res.ok && !wasNeutralized && store.state.room1.neutralized) {
      env.open({ kind: 'process', processId: 'neutralize' });
    }
  };

  const doDispose = (): void => {
    if (stopped) return;
    const res = store.disposeWaste();
    if (res.ok) {
      env.open({ kind: 'process', processId: 'dispose' });
      return;
    }
    renderOrSync();
  };

  const ensureGhost = (): HTMLElement => {
    if (ghost && ghost.isConnected) return ghost;
    const r1 = store.state.room1;
    const key = r1.indicatorColorKey;
    const liquid = r1.indicatorApplied && key !== null ? INDICATOR_STYLE[key].liquid : '#EDE4D2';
    const g = document.createElement('span');
    g.className = 'ix-beaker-ghost';
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML = `<span class="lab-beaker ix-waste-beaker"><span class="lab-beaker-liquid" style="background:${liquid}"></span><span class="lab-beaker-shine"></span></span>`;
    document.body.append(g);
    ghost = g;
    return g;
  };

  const removeGhost = (): void => {
    ghost?.remove();
    ghost = null;
  };

  /** Swipe/tap a bottle: indicator drips into the beaker; NaOH/HCl add one drop. */
  const bottleGesture = (
    selector: string,
    run: () => void,
    require: (info: DragInfo) => boolean = () => true,
  ): (() => void) =>
    bindDrag(live, selector, {
      axis: 'y',
      threshold: 10,
      onEnd: (info) => {
        if (stopped || info.cancelled || !info.moved || info.distance < 24 || !require(info)) return;
        suppressActionsUntil = performance.now() + 220;
        run();
      },
    });

  const indicatorSwipe = bottleGesture('.ix-bottle-indicator', doApply, (info) => info.dy > 0);
  const naohSwipe = bottleGesture('.ix-bottle-naoh', () => doDrop('naoh'));
  const hclSwipe = bottleGesture('.ix-bottle-hcl', () => doDrop('hcl'));

  /** Drag the beaker to the sink (a pointer-transparent ghost follows so dropTargetAt sees the sink). */
  const beakerDrag = bindDrag(live, '.ix-beaker-btn', {
    axis: 'x',
    threshold: 6,
    onMove: (info) => {
      if (!info.moved || phase !== 'active') return;
      const g = ensureGhost();
      g.style.left = `${info.event.clientX}px`;
      g.style.top = `${info.event.clientY}px`;
      const sink = live.querySelector<HTMLButtonElement>('.ix-sink-btn');
      const over = !!sink && !sink.disabled && !!dropTargetAt(info.event, '[data-drop="sink"]');
      sink?.classList.toggle('is-drop-ready', over);
    },
    onEnd: (info) => {
      removeGhost();
      const sink = live.querySelector<HTMLButtonElement>('.ix-sink-btn');
      sink?.classList.remove('is-drop-ready');
      if (stopped || info.cancelled || !info.moved) return;
      if (!sink || sink.disabled) return;
      if (!dropTargetAt(info.event, '[data-drop="sink"]')) return;
      suppressActionsUntil = performance.now() + 220;
      doDispose();
    },
  });

  const unsub = store.subscribe((_state, event) => {
    if (event.type !== 'change' && event.type !== 'tick') return;
    if (stopped) return;
    const r1 = store.state.room1;
    const next: Phase = !r1.extractReady ? 'locked' : r1.wasteDisposed ? 'disposed' : 'active';
    if (next !== phase) renderOrSync();
    else if (next === 'active') syncActive();
  });

  onAction(live, (action) => {
    if (stopped || performance.now() < suppressActionsUntil) return;
    if (action === 'apply') {
      doApply();
      return;
    }
    if (action === 'naoh' || action === 'hcl') {
      doDrop(action);
      return;
    }
    if (action === 'dispose') {
      doDispose();
      return;
    }
    if (action === 'beaker') {
      const applied = store.state.room1.indicatorApplied;
      env.toast(t(applied ? 'ixWasteDisposeHint' : 'ixWasteIndicatorHint'), 'info');
      return;
    }
    if (action === 'taste') {
      store.tasteWaste();
    }
  });

  renderOrSync();

  return () => {
    stopped = true;
    unsub();
    indicatorSwipe();
    naohSwipe();
    hclSwipe();
    beakerDrag();
    removeGhost();
  };
};

// ── Cutting board ────────────────────────────────────────────────────────────

const CUTS_NEEDED = 3;

const renderBoard = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-board');
  const boardLabel = STATIONS.room1.find((st) => st.id === 'board')?.label;
  card.innerHTML = modalHead({
    icon: 'knife',
    eyebrow: escapeHtml(t('roomBadge', { n: 1 })),
    titleHtml: boardLabel ? trh(boardLabel) : th('ixCutHint'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  let cuts = 0;
  let cutting = false;
  let stopped = false;
  let suppressActionsUntil = 0;

  const canCut = (): boolean => {
    const s = store.state;
    return s.hand === 'cabbage' && !s.room1.cabbageCut;
  };

  const friendlyHtml = (): string => {
    const r1 = store.state.room1;
    const key: UiKey = r1.cabbageCut || r1.potHasCabbage ? 'toastBoardAlreadyCut' : 'toastBoardNeedCabbage';
    return `${emptyState('knife', th(key))}${panelFooter()}`;
  };

  const activeHtml = (): string => `
    <div class="ix-board-wrap">
      <button type="button" class="ix-board-stage" data-action="chop" data-focus="chop" aria-label="${escapeHtml(t('ixCutHint'))}" aria-describedby="ix-board-hint" data-cuts="0">
        <span class="ix-board-art" aria-hidden="true">
          <span class="ix-board-table"></span>
          <span class="ix-board-plank"></span>
          <span class="ix-board-cabbage"><i></i><i></i><i></i><i></i><i></i></span>
          <span class="ix-board-shreds">
            <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
          </span>
          <span class="ix-board-knife">
            <svg viewBox="0 0 150 44" aria-hidden="true" focusable="false">
              <path d="M44 6 H140 Q146 10 142 20 L132 34 Q130 38 124 38 H44 Z" fill="#dfe8e5" stroke="#9aa7a3" stroke-width="2"/>
              <path d="M48 12 H132" fill="none" stroke="#f8fbfa" stroke-width="3" stroke-linecap="round" opacity=".8"/>
              <rect x="4" y="12" width="44" height="20" rx="9" fill="#3b2b24"/>
              <circle cx="22" cy="22" r="3" fill="#c9a227"/>
              <circle cx="34" cy="22" r="3" fill="#c9a227"/>
            </svg>
          </span>
        </span>
      </button>
      <div class="ix-cut-meter">
        <div class="progress" role="progressbar" aria-label="${escapeHtml(t('ixCutHint'))}" aria-valuemin="0" aria-valuemax="${CUTS_NEEDED}" aria-valuenow="0">
          <div class="progress-fill progress-coral" style="width:0%"></div>
        </div>
      </div>
      <p class="hint-line" id="ix-board-hint">${icon('info')} ${th('ixCutHint')}</p>
    </div>
    ${panelFooter()}`;

  const updateCuts = (): void => {
    const stage = live.querySelector<HTMLElement>('.ix-board-stage');
    if (stage) stage.dataset.cuts = String(cuts);
    const progress = live.querySelector<HTMLElement>('.ix-cut-meter .progress');
    if (progress) progress.setAttribute('aria-valuenow', String(cuts));
    const fill = live.querySelector<HTMLElement>('.ix-cut-meter .progress-fill');
    if (fill) fill.style.width = `${(cuts / CUTS_NEEDED) * 100}%`;
  };

  const playSwipeAnim = (): void => {
    const stage = live.querySelector<HTMLElement>('.ix-board-stage');
    if (!stage) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stage.classList.remove('is-chopping');
    void stage.offsetWidth;
    stage.classList.add('is-chopping');
  };

  const render = (): void => {
    if (stopped) return;
    const active = canCut();
    const prevKey = activeFocusKey(live);
    cuts = 0;
    live.innerHTML = active ? activeHtml() : friendlyHtml();
    if (active) {
      updateCuts();
      if (prevKey) restoreFocusKey(live, prevKey);
    } else if (prevKey) {
      live.querySelector<HTMLElement>('.modal-foot .btn')?.focus({ preventScroll: true });
    }
  };

  const chop = (): void => {
    if (stopped || cutting) return;
    if (!canCut()) {
      render();
      return;
    }
    cuts = Math.min(CUTS_NEEDED, cuts + 1);
    updateCuts();
    playSwipeAnim();
    if (cuts < CUTS_NEEDED) return;
    cutting = true;
    const res = store.cutCabbage();
    if (res.ok) {
      env.open({ kind: 'process', processId: 'cut' });
      return;
    }
    cutting = false;
    cuts = 0;
    if (res.reason) env.toast(reasonText(res.reason), 'info');
    render();
  };

  /** Horizontal swipe across the board (or tap/Enter/Space via the click action). */
  const stageDrag = bindDrag(live, '.ix-board-stage', {
    axis: 'x',
    threshold: 8,
    onMove: (info) => {
      if (stopped || cutting || !info.moved) return;
      const stage = live.querySelector<HTMLElement>('.ix-board-stage');
      if (!stage) return;
      stage.classList.remove('is-chopping');
      const width = Math.max(1, stage.getBoundingClientRect().width);
      const offset = Math.max(-width * 0.3, Math.min(width * 0.3, info.dx));
      stage.style.setProperty('--knife-x', `${offset.toFixed(1)}px`);
    },
    onEnd: (info) => {
      const stage = live.querySelector<HTMLElement>('.ix-board-stage');
      stage?.style.removeProperty('--knife-x');
      if (stopped || cutting || info.cancelled || !info.moved) return;
      const horizontal = Math.abs(info.dx) >= Math.abs(info.dy);
      if (!horizontal || info.distance < 26) return;
      suppressActionsUntil = performance.now() + 220;
      chop();
    },
  });

  onAction(live, (action) => {
    if (stopped || cutting || action !== 'chop') return;
    if (performance.now() < suppressActionsUntil) return;
    chop();
  });

  render();

  return () => {
    stopped = true;
    stageDrag();
  };
};

// ── Exports ──────────────────────────────────────────────────────────────────

export const room1PanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  board: renderBoard,
  stove: renderStove,
  waste: renderWaste,
};
