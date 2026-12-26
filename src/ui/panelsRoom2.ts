import {
  BOWL_MASS_G,
  OIL_COOL_TARGET,
  OIL_MASS_G,
  PAPER_MASS_G,
  SAFE_FILTER_TEMP,
  requiredNaoh,
  stepOilCooling,
} from '../game/chem';
import { bindDrag, isKeyboardClick, targetAt } from './gestureKit';
import {
  createLiveRenderer,
  emptyState,
  escapeHtml,
  formulaChip,
  icon,
  mass,
  modalHead,
  note,
  num,
  onAction,
  panelFooter,
  reasonText,
  t,
  th,
} from './panelKit';
import type { PanelEnv } from './types';
import './panelsRoom2.css';

type Cleanup = () => void;

// ── Oil filter station ───────────────────────────────────────────────────────

const renderFilter = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-filter');
  card.innerHTML = modalHead({
    icon: 'filter',
    eyebrow: escapeHtml(t('roomBadge', { n: 2 })),
    titleHtml: th('filterTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  let cooling = false;
  let raf = 0;
  let lastTs = 0;
  let stopped = false;
  let activeDrags = 0;
  let pendingDraw = false;
  let pendingForce = false;
  let suppress = false;
  let lastSafe = store.state.room2.oilTemp <= SAFE_FILTER_TEMP;

  let tempEl: HTMLElement | null = null;
  let markerEl: HTMLElement | null = null;
  let thermoEl: HTMLElement | null = null;
  let potCapEl: HTMLElement | null = null;
  let sceneEl: HTMLElement | null = null;
  let funnelEl: HTMLElement | null = null;
  let potEl: HTMLElement | null = null;

  const oilMarker = (temp: number): number => Math.max(0, Math.min(100, ((temp - 20) / 160) * 100));
  const thermoHeight = (temp: number): number => Math.max(6, oilMarker(temp) * 0.62 + 8);

  const refreshRefs = (): void => {
    sceneEl = live.querySelector<HTMLElement>('.r2f-scene');
    tempEl = live.querySelector<HTMLElement>('[data-el="filterTemp"]');
    markerEl = live.querySelector<HTMLElement>('[data-el="filterMarker"]');
    thermoEl = live.querySelector<HTMLElement>('[data-el="filterThermo"]');
    potCapEl = live.querySelector<HTMLElement>('[data-el="filterPotCap"]');
    funnelEl = live.querySelector<HTMLElement>('[data-drop="funnel"]');
    potEl = live.querySelector<HTMLElement>('[data-drop="pot"]');
  };

  // The cooling simulation runs by itself; only the numeric gauge/thermometer
  // refs are updated per frame so the scene DOM and an active drag stay intact.
  const paintTemp = (temp: number): void => {
    if (tempEl) tempEl.innerHTML = `${num(temp, 0)}<small>°C</small>`;
    if (markerEl) markerEl.style.left = `${oilMarker(temp).toFixed(1)}%`;
    if (thermoEl) thermoEl.style.height = `${thermoHeight(temp).toFixed(1)}%`;
    if (potCapEl) potCapEl.textContent = `${num(temp, 0)}°C`;
  };

  const clearOver = (): void => {
    funnelEl?.classList.remove('is-over');
    potEl?.classList.remove('is-over', 'is-water-over');
  };

  const sceneHtml = (safe: boolean, temp: number): string => {
    const fanDisabled = cooling || safe;
    const fanLabelKey = cooling ? 'filterCooling' : 'filterCoolBtn';
    const waterBtn = safe
      ? ''
      : `<button type="button" class="r2f-water" data-water data-action="wrong" data-focus="wrong" aria-label="${escapeHtml(t('filterWater'))}">
          <span class="r2f-water-visual" aria-hidden="true"><span class="r2f-water-glass"><span class="r2f-water-liquid"></span></span></span>
          <span class="r2f-water-label">${icon('alert')} ${th('filterWater')}</span>
        </button>`;
    return `
      <div class="r2f-scene${safe ? ' is-safe' : ' is-hot'}${cooling ? ' is-cooling' : ''}" data-el="filterScene">
        <div class="r2f-hotzone">
          <button type="button" class="r2f-pot" data-drop="pot" data-action="rush" data-focus="rush" aria-label="${escapeHtml(t('filterRush'))}">
            <span class="r2f-steam" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="r2f-pot-body" aria-hidden="true">
              <span class="r2f-pot-oil"></span>
              <span class="r2f-pot-shine"></span>
            </span>
            <span class="r2f-pot-handle" aria-hidden="true"></span>
            <span class="r2f-thermo" aria-hidden="true"><span class="r2f-thermo-fill" data-el="filterThermo" style="height:${thermoHeight(temp).toFixed(1)}%"></span></span>
            <span class="r2f-pot-cap" data-el="filterPotCap" aria-hidden="true">${num(temp, 0)}°C</span>
            <span class="r2f-risk-tag" aria-hidden="true">${icon('alert')} ${th('filterRush')}</span>
          </button>
          ${waterBtn}
        </div>
        <button type="button" class="r2f-fan${cooling ? ' is-cooling' : ''}" data-fan data-action="cool" data-focus="cool" aria-label="${escapeHtml(t(fanLabelKey))}" ${fanDisabled ? 'disabled' : ''}>
          <span class="r2f-fan-blades" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="r2f-fan-air" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="r2f-fan-label">${th(fanLabelKey)}</span>
        </button>
        <button type="button" class="r2f-jug" data-jug data-action="slow" data-focus="slow" aria-label="${escapeHtml(t('filterSlow'))}">
          <span class="r2f-jug-cap" aria-hidden="true"></span>
          <span class="r2f-jug-body" aria-hidden="true"><span class="r2f-jug-oil"></span><span class="r2f-jug-shine"></span></span>
          <span class="r2f-jug-label">${icon('filter')} ${th('filterSlow')}</span>
        </button>
        <div class="r2f-funnel" data-drop="funnel">
          <span class="r2f-funnel-stream" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="r2f-funnel-cone" aria-hidden="true"></span>
          <span class="r2f-funnel-cloth" aria-hidden="true"></span>
          <span class="r2f-jar" aria-hidden="true"><span class="r2f-jar-oil"></span><span class="r2f-jar-shine"></span></span>
          <span class="r2f-drop-hint" aria-hidden="true">${icon('drop')}</span>
        </div>
      </div>`;
  };

  const build = (): string => {
    const r2 = store.state.room2;
    const temp = r2.oilTemp;
    const safe = temp <= SAFE_FILTER_TEMP;
    if (r2.oilFiltered) {
      return `
        <div class="result-banner result-good">
          <span class="result-icon" aria-hidden="true">${icon('check')}</span>
          <p>${th('filterDone')}</p>
        </div>
        ${note(icon('info') + ' ' + th('filterNote'), 'plain')}
        ${panelFooter()}`;
    }
    return `
      ${sceneHtml(safe, temp)}
      <p class="hint-line r2-hint">${icon('touch')} ${th('ixFilterHint')}</p>
      <div class="gauge">
        <div class="gauge-top">
          <span class="gauge-value" data-el="filterTemp" aria-hidden="true">${num(temp, 0)}<small>°C</small></span>
          <span class="zone-chip zone-${safe ? 'optimal' : 'overheat'}">${icon(safe ? 'check' : 'thermometer')} ${th(safe ? 'filterSafe' : 'filterHot')}</span>
        </div>
        <div class="temp-scale temp-scale-oil" aria-hidden="true">
          <div class="temp-marker" data-el="filterMarker" style="left:${oilMarker(temp).toFixed(1)}%"></div>
        </div>
        <div class="temp-scale-labels" aria-hidden="true"><span>20°</span><span>60°</span><span>120°</span><span>180°</span></div>
        <p class="panel-note panel-note-${safe ? 'good' : 'warn'}">${th(safe ? 'filterSafe' : 'filterHot')}</p>
      </div>
      ${note(icon('info') + ' ' + th('filterNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (force = false): void => {
    if (stopped) return;
    if (activeDrags > 0) {
      pendingDraw = true;
      if (force) pendingForce = true;
      return;
    }
    renderer.draw(force);
    lastSafe = store.state.room2.oilTemp <= SAFE_FILTER_TEMP;
    refreshRefs();
    pendingDraw = false;
    pendingForce = false;
  };
  const flushDraw = (): void => {
    if (stopped || activeDrags > 0 || !pendingDraw) return;
    const force = pendingForce;
    pendingDraw = false;
    pendingForce = false;
    draw(force);
  };

  const stopCooling = (): void => {
    cooling = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const coolFrame = (ts: number): void => {
    raf = 0;
    if (stopped || !cooling) return;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    const cur = store.state.room2.oilTemp;
    const next = stepOilCooling(cur, OIL_COOL_TARGET, dt);
    if (next <= OIL_COOL_TARGET) {
      store.setOilTemp(OIL_COOL_TARGET);
      cooling = false;
      lastSafe = true;
      paintTemp(OIL_COOL_TARGET);
      draw(true);
      return;
    }
    store.setOilTemp(next);
    paintTemp(next);
    const safeNow = next <= SAFE_FILTER_TEMP;
    if (safeNow !== lastSafe) {
      lastSafe = safeNow;
      draw(true);
    }
    if (cooling && !stopped) raf = requestAnimationFrame(coolFrame);
  };

  const startCooling = (): void => {
    if (cooling || stopped) return;
    const r2 = store.state.room2;
    if (r2.oilFiltered || r2.oilTemp <= SAFE_FILTER_TEMP) return;
    cooling = true;
    lastTs = performance.now();
    raf = requestAnimationFrame(coolFrame);
    draw();
  };

  const commitPour = (): void => {
    if (stopped) return;
    suppress = true;
    const res = store.filterOil(false);
    suppress = false;
    if (res.ok) {
      stopCooling();
      env.open({ kind: 'process', processId: 'filter' });
      return;
    }
    if (stopped) return;
    if (res.reason === 'hand_full') env.toast(t('reason_hand_full'), 'info');
    draw();
  };

  const doRush = (): void => {
    if (stopped) return;
    store.filterOil(true);
  };

  const doWater = (): void => {
    if (stopped) return;
    const r2 = store.state.room2;
    // The water prop is only rendered while hot; ignore a drop that lands after cooling crossed safe.
    if (r2.oilFiltered || r2.oilTemp <= SAFE_FILTER_TEMP) {
      draw();
      return;
    }
    store.pourWaterOnOilFire();
  };

  const unsub = store.subscribe((_state, event) => {
    if (suppress) return;
    if (event.type === 'change') draw();
    else if (event.type === 'tick' && !cooling) draw();
  });

  const offJug = bindDrag(live, '[data-jug]', {
    threshold: 6,
    onStart: () => {
      activeDrags += 1;
      sceneEl?.classList.add('is-jug-drag');
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const funnel = targetAt(info, '[data-drop="funnel"]');
      const pot = targetAt(info, '[data-drop="pot"]');
      funnelEl?.classList.toggle('is-over', funnel !== null && funnel === funnelEl);
      potEl?.classList.toggle('is-over', pot !== null && pot === potEl);
      potEl?.classList.remove('is-water-over');
    },
    onEnd: (info) => {
      const moved = info.moved && !info.cancelled;
      const onFunnel = moved && targetAt(info, '[data-drop="funnel"]') !== null;
      const onPot = moved && targetAt(info, '[data-drop="pot"]') !== null;
      clearOver();
      sceneEl?.classList.remove('is-jug-drag');
      info.el.style.transform = '';
      activeDrags -= 1;
      if (onFunnel) commitPour();
      else if (onPot) doRush();
      if (!stopped) flushDraw();
    },
  });

  const offFan = bindDrag(live, '[data-fan]', {
    threshold: 6,
    onStart: () => {
      activeDrags += 1;
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.classList.add('is-fan-active');
    },
    onEnd: (info) => {
      info.el.classList.remove('is-fan-active');
      activeDrags -= 1;
      const swiped = info.moved && !info.cancelled && info.distance >= 20;
      if (swiped) startCooling();
      if (!stopped) flushDraw();
    },
  });

  const offWater = bindDrag(live, '[data-water]', {
    threshold: 6,
    onStart: () => {
      activeDrags += 1;
      sceneEl?.classList.add('is-water-drag');
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const pot = targetAt(info, '[data-drop="pot"]');
      const over = pot !== null && pot === potEl;
      potEl?.classList.toggle('is-over', over);
      potEl?.classList.toggle('is-water-over', over);
    },
    onEnd: (info) => {
      const moved = info.moved && !info.cancelled;
      const onPot = moved && targetAt(info, '[data-drop="pot"]') !== null;
      clearOver();
      sceneEl?.classList.remove('is-water-drag');
      info.el.style.transform = '';
      activeDrags -= 1;
      if (onPot) doWater();
      if (!stopped) flushDraw();
    },
  });

  onAction(live, (action, _el, event) => {
    if (!isKeyboardClick(event)) return;
    if (action === 'cool') {
      startCooling();
      return;
    }
    if (action === 'slow') {
      commitPour();
      return;
    }
    if (action === 'rush') {
      doRush();
      return;
    }
    if (action === 'wrong') {
      doWater();
    }
  });

  draw(true);
  return () => {
    stopped = true;
    stopCooling();
    offJug();
    offFan();
    offWater();
    unsub();
  };
};

// ── Digital scale ────────────────────────────────────────────────────────────

const renderScale = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-scale');
  card.innerHTML = modalHead({
    icon: 'scale',
    eyebrow: escapeHtml(t('roomBadge', { n: 2 })),
    titleHtml: th('scaleTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  let stopped = false;
  let activeDrags = 0;
  let pendingDraw = false;
  let pendingForce = false;
  let panEl: HTMLElement | null = null;
  let returnEl: HTMLElement | null = null;

  const refreshRefs = (): void => {
    panEl = live.querySelector<HTMLElement>('[data-drop="pan"]');
    returnEl = live.querySelector<HTMLElement>('[data-drop="return"]');
  };

  const oilVisual = `
    <span class="r2s-jug-visual" aria-hidden="true">
      <span class="r2s-jug-cap"></span>
      <span class="r2s-jug-body"><span class="r2s-jug-fill"></span><span class="r2s-jug-shine"></span></span>
    </span>`;
  const naohVisual = `
    <span class="r2s-naoh-visual" aria-hidden="true">
      <span class="naoh-jar r2s-naoh-jar"><span>NaOH</span></span>
      <span class="r2-spoon"></span>
    </span>`;

  const bowlProp = `<button type="button" class="r2s-prop r2s-prop-bowl" data-drag="bowl" data-action="tareBowl" data-focus="tareBowl" aria-label="${escapeHtml(t('scaleTare'))}">
      <span class="r2s-bowl-prop-art" aria-hidden="true"></span>
      <span class="r2s-prop-label">${th('scaleTare')}</span>
    </button>`;
  const paperProp = `<button type="button" class="r2s-prop r2s-prop-paper" data-drag="paper" data-action="tarePaper" data-focus="tarePaper" aria-label="${escapeHtml(t('scaleTarePaper'))}">
      <span class="r2s-paper-prop-art" aria-hidden="true"></span>
      <span class="r2s-prop-label">${th('scaleTarePaper')}</span>
    </button>`;
  const oilProp = (disabled: boolean): string => `<button type="button" class="r2s-prop r2s-prop-oil" data-drag="oil" data-sample="oil" data-action="weighOil" data-focus="weighOil" aria-label="${escapeHtml(t('scaleAddOil'))}" ${disabled ? 'disabled' : ''}>
      ${oilVisual}
      <span class="r2s-prop-label">${th('scaleAddOil')}</span>
    </button>`;
  const naohProp = (disabled: boolean): string => `<button type="button" class="r2s-prop r2s-prop-naoh" data-drag="naoh" data-sample="naoh" data-action="weighNaoh" data-focus="weighNaoh" aria-label="${escapeHtml(t('scaleAddNaoh'))}" ${disabled ? 'disabled' : ''}>
      ${naohVisual}
      <span class="r2s-prop-label">${th('scaleAddNaoh')}</span>
    </button>`;

  const build = (): string => {
    const s = store.state;
    const r2 = s.room2;
    const hand = s.hand;
    let reading: number;
    let readingStage: 'scaleStepOil' | 'scaleStepNaoh' = 'scaleStepOil';
    let stageKind: 'oil' | 'naoh' = 'oil';
    let panHtml = '';
    let shelfHtml = `<span class="r2s-shelf-empty" aria-hidden="true"></span>`;
    let stageHtml = '';
    let hintKey: 'ixScaleHint' | 'ixScaleRetryHint' = 'ixScaleHint';

    if (!r2.oilWeighed) {
      reading = r2.tareDone ? 0 : BOWL_MASS_G;
      if (!r2.tareDone) {
        shelfHtml = bowlProp;
      } else {
        panHtml = `<span class="r2s-bowl" aria-hidden="true"></span>`;
        shelfHtml = oilProp(hand !== 'oilFiltered');
      }
      const oilHint =
        hand === 'oilFiltered'
          ? ''
          : `<p class="hint-line">${icon(hand ? 'alert' : 'filter')} ${hand ? th('reason_hand_full') : th('scaleBringOil')}</p>`;
      stageHtml = `
        <section class="panel-section">
          <h3 class="panel-section-title">${icon('scale')} <span>${th('scaleStepOil')}</span></h3>
          <p class="panel-note panel-note-info">${icon('info')} ${th('scaleBowlOn')}</p>
          ${r2.tareDone ? `<p class="done-chip">${icon('check')} ${th('scaleTared')}</p>` : ''}
          ${oilHint}
        </section>`;
    } else if (r2.oilMass !== OIL_MASS_G) {
      reading = r2.oilMass ?? 0;
      panHtml = `<button type="button" class="r2s-bowl r2s-bowl-btn has-oil" data-drag="redo" data-action="retryOil" data-focus="retryOil" aria-label="${escapeHtml(t('scaleRetryOil'))}"></button>`;
      shelfHtml = `<div class="r2s-return" data-drop="return" aria-hidden="true"><span class="r2s-return-icon">${icon('respawn')}</span><span class="r2s-return-label">${th('scaleRetryOil')}</span></div>`;
      hintKey = 'ixScaleRetryHint';
      stageHtml = `<p class="panel-note panel-note-warn">${icon('alert')} ${th('scaleOilWrong', { mass: mass(reading) })}</p>`;
    } else {
      // Correct 300 g oil → move to NaOH stage.
      readingStage = 'scaleStepNaoh';
      stageKind = 'naoh';
      reading = r2.naohWeighed ? (r2.naohMass ?? 0) : r2.naohTared ? 0 : PAPER_MASS_G;
      let naohBlock = '';
      if (!r2.naohWeighed) {
        const handFull = hand !== null;
        if (!r2.naohTared) {
          shelfHtml = paperProp;
        } else {
          panHtml = `<span class="r2s-paper" aria-hidden="true"></span>`;
          shelfHtml = naohProp(handFull);
        }
        naohBlock = `
          <p class="panel-note panel-note-info">${icon('info')} ${th('scalePaper')}</p>
          ${r2.naohTared ? `<p class="done-chip">${icon('check')} ${th('scaleTared')}</p>` : ''}
          ${!r2.glovesWorn ? `<p class="hint-line hint-warn">${icon('gloves')} ${th('scaleGlovesHint')}</p>` : ''}
          ${handFull ? `<p class="hint-line">${icon('alert')} ${th('reason_hand_full')}</p>` : ''}`;
      } else {
        panHtml = `<span class="r2s-paper has-naoh" aria-hidden="true"></span>`;
        naohBlock = `
          ${r2.paperTareSkipped ? `<p class="panel-note panel-note-warn">${icon('alert')} ${th('scaleNaohWrong', { mass: mass(reading) })}</p>` : ''}
          <p class="done-chip">${icon('check')} ${th('scaleNaohDone', { mass: mass(reading) })}</p>
          ${!r2.paperTareSkipped ? `<p class="panel-note panel-note-good">${icon('check')} ${th('scaleDone')}</p>` : ''}`;
      }
      stageHtml = `
        <p class="done-chip">${icon('check')} ${th('scaleOilDone', { mass: mass(OIL_MASS_G) })}</p>
        <section class="panel-section">
          <h3 class="panel-section-title">${icon('beaker')} <span>${th('scaleStepNaoh')}</span></h3>
          <p class="target-chip">${icon('scale')} ${th('scaleNaohTarget', { mass: mass(requiredNaoh(OIL_MASS_G)) })}</p>
          ${naohBlock}
        </section>`;
    }

    return `
      <div class="r2s-scene" data-stage="${stageKind}">
        <div class="r2s-bench">
          <div class="r2s-shelf">${shelfHtml}</div>
          <div class="r2s-scale">
            <div class="r2s-pan" data-drop="pan">
              <span class="r2s-pour" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="r2s-pan-plate">${panHtml}</span>
            </div>
            <div class="r2s-body">
              <div class="scale-display r2s-lcd" role="status" aria-live="polite">
                <p class="scale-display-label">${th('scaleReadingLabel')}</p>
                <p class="scale-number">${escapeHtml(mass(reading, 1))}</p>
                <p class="scale-stage">${th(readingStage)}</p>
              </div>
              <div class="r2s-body-foot"><span class="r2s-brand" aria-hidden="true">${icon('scale')}</span></div>
            </div>
          </div>
        </div>
      </div>
      <p class="hint-line r2s-hint">${icon('touch')} ${th(hintKey)}</p>
      ${stageHtml}
      ${formulaChip(icon('sparkles') + escapeHtml(t('scaleFormula')))}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (force = false): void => {
    if (stopped) return;
    if (activeDrags > 0) {
      pendingDraw = true;
      if (force) pendingForce = true;
      return;
    }
    renderer.draw(force);
    refreshRefs();
    pendingDraw = false;
    pendingForce = false;
  };
  const flushDraw = (): void => {
    if (stopped || activeDrags > 0 || !pendingDraw) return;
    const force = pendingForce;
    pendingDraw = false;
    pendingForce = false;
    draw(force);
  };

  type ScaleRes = { ok: boolean; reason?: string };
  const afterAction = (res: ScaleRes, popup?: 'weigh-oil' | 'weigh-naoh'): void => {
    if (res.ok && popup) {
      env.open({ kind: 'process', processId: popup });
      return;
    }
    if (!res.ok && res.reason && res.reason !== 'blocked') env.toast(reasonText(res.reason), 'info');
    if (!stopped) draw();
  };

  const runTareBowl = (): void => {
    if (stopped) return;
    afterAction(store.tareBowl());
  };
  const runTarePaper = (): void => {
    if (stopped) return;
    afterAction(store.tarePaper());
  };
  const runWeighOil = (): void => {
    if (stopped) return;
    afterAction(store.weighOil(), 'weigh-oil');
  };
  const runWeighNaoh = (): void => {
    if (stopped) return;
    afterAction(store.weighNaoh(), 'weigh-naoh');
  };
  const runRetryOil = (): void => {
    if (stopped) return;
    afterAction(store.resetOilWeighing());
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  const clearPanOver = (): void => {
    panEl?.classList.remove('is-over', 'is-pour-oil', 'is-pour-naoh');
    returnEl?.classList.remove('is-over');
  };

  const offDrag = bindDrag(live, '[data-drag]', {
    threshold: 6,
    onStart: () => {
      activeDrags += 1;
    },
    onMove: (info) => {
      if (!info.moved) return;
      const kind = info.el.dataset.drag;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const overPan = panEl !== null && targetAt(info, '[data-drop="pan"]') === panEl;
      if (kind === 'redo') {
        panEl?.classList.remove('is-over', 'is-pour-oil', 'is-pour-naoh');
        returnEl?.classList.toggle('is-over', !overPan);
        return;
      }
      panEl?.classList.toggle('is-over', overPan && panEl !== null);
      panEl?.classList.toggle('is-pour-oil', overPan && kind === 'oil');
      panEl?.classList.toggle('is-pour-naoh', overPan && kind === 'naoh');
    },
    onEnd: (info) => {
      const kind = info.el.dataset.drag;
      const moved = info.moved && !info.cancelled;
      const overPan = moved && panEl !== null && targetAt(info, '[data-drop="pan"]') === panEl;
      clearPanOver();
      info.el.style.transform = '';
      activeDrags -= 1;
      if (moved) {
        if (kind === 'redo') {
          if (!overPan) runRetryOil();
        } else if (overPan) {
          if (kind === 'bowl') runTareBowl();
          else if (kind === 'paper') runTarePaper();
          else if (kind === 'oil') runWeighOil();
          else if (kind === 'naoh') runWeighNaoh();
        }
      }
      if (!stopped) flushDraw();
    },
  });

  onAction(live, (action, _el, event) => {
    if (!isKeyboardClick(event)) return;
    if (action === 'tareBowl') runTareBowl();
    else if (action === 'tarePaper') runTarePaper();
    else if (action === 'weighOil') runWeighOil();
    else if (action === 'weighNaoh') runWeighNaoh();
    else if (action === 'retryOil') runRetryOil();
  });

  draw();
  return () => {
    stopped = true;
    offDrag();
    unsub();
  };
};

// ── NaOH dissolving bench ────────────────────────────────────────────────────

const renderLye = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-lye');
  card.innerHTML = modalHead({
    icon: 'beaker',
    eyebrow: escapeHtml(t('roomBadge', { n: 2 })),
    titleHtml: th('lyeTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  // The 3-part slow addition is panel-local UI; the store commits only the safe dissolve.
  // shortcut: closing mid-addition restarts at part 0, upgrade if dissolving becomes a real timed process.
  let parts = 0;
  let stirred = true;
  let stopped = false;
  let activeDrags = 0;
  let pendingDraw = false;
  let pendingForce = false;
  let beakerEl: HTMLElement | null = null;
  let jarEl: HTMLElement | null = null;
  let handZoneEl: HTMLElement | null = null;

  const refreshRefs = (): void => {
    beakerEl = live.querySelector<HTMLElement>('[data-drop="beaker"]');
    jarEl = live.querySelector<HTMLElement>('[data-drop="jar"]');
    handZoneEl = live.querySelector<HTMLElement>('[data-drop="hand"]');
  };

  const build = (): string => {
    const s = store.state;
    const r2 = s.room2;
    if (r2.naohDissolved) {
      return `
        <div class="result-banner result-good">
          <span class="result-icon" aria-hidden="true">${icon('check')}</span>
          <p>${th('lyeDone')}</p>
        </div>
        ${note(icon('info') + ' ' + th('lyeNote'), 'plain')}
        ${panelFooter()}`;
    }
    if (!r2.naohWeighed) {
      return `${emptyState('scale', th('lyeNeedWeigh'))}${panelFooter()}`;
    }
    if (s.hand !== 'naohPortion') {
      const free = s.hand === null;
      return `
        ${
          free
            ? `<p class="hint-line r2l-hint">${icon('touch')} ${th('ixLyePickHint')}</p>
               <div class="r2l-pick">
                 <button type="button" class="r2l-pick-jar" data-drag="pickJar" data-action="pickup" data-focus="pickup" aria-label="${escapeHtml(t('lyePickBack'))}">
                   <span class="r2l-pick-jar-art" aria-hidden="true"><span class="naoh-jar"><span>NaOH</span></span></span>
                   <span class="r2l-pick-label">${icon('beaker')} ${th('lyePickBack')}</span>
                 </button>
                 <div class="r2l-hand-zone" data-drop="hand">
                   <span class="r2l-hand-zone-icon" aria-hidden="true">${icon('touch')}</span>
                   <span class="r2l-hand-zone-text">${th('lyePickBack')}</span>
                 </div>
               </div>`
            : `<p class="hint-line">${icon('alert')} ${th('reason_hand_full')}</p>`
        }
        ${panelFooter()}`;
    }

    const massText = mass(r2.naohMass ?? 0, 1);
    const pips = [0, 1, 2]
      .map((i) => `<span class="part-pip${i < parts ? ' is-on' : ''}"></span>`)
      .join('');
    const statusNote =
      parts > 0 && !stirred
        ? note(icon('drop') + ' ' + th('lyePartAdded', { n: parts }), 'info')
        : '';
    const canAdd = stirred && parts < 3;
    const canStir = !stirred && parts > 0;
    const addLabel = t('lyeAddStep', { n: Math.min(3, parts + 1) });
    const granules = Array.from(
      { length: 9 },
      (_, i) => `<span class="r2l-granule${i < parts * 3 ? ' is-in' : ''}"></span>`,
    ).join('');
    const sceneClass = `r2l-scene${parts > 0 && !stirred ? ' is-unstirred' : ''}${stirred ? ' is-stirred' : ''}`;

    return `
      ${
        r2.glovesWorn
          ? `<p class="done-chip">${icon('gloves')} ${th('lyeGlovesOn')}</p>`
          : note(icon('gloves') + ' ' + th('lyeGlovesOff'), 'warn')
      }
      <div class="${sceneClass}" data-parts="${parts}">
        <button type="button" class="r2l-beaker${canStir ? '' : ' is-locked'}" data-beaker data-drop="beaker" data-action="stir" data-focus="stir" aria-label="${escapeHtml(t('lyeStir'))}">
          <span class="lab-beaker lab-beaker-sm r2l-glass" aria-hidden="true">
            <span class="lab-beaker-liquid r2l-liquid"></span>
            <span class="r2l-granules">${granules}</span>
            <span class="r2l-swirl"></span>
            <span class="lab-beaker-shine"></span>
          </span>
          <span class="lye-cap">${th('lyeWaterLabel')}</span>
          <span class="r2l-action-cap">${icon('sparkles')} ${th('lyeStir')}</span>
        </button>
        <span class="r2l-plus" aria-hidden="true">+</span>
        <button type="button" class="r2l-jar${canAdd ? '' : ' is-locked'}" data-jar data-drop="jar" data-drag="add" data-action="add" data-focus="add" aria-label="${escapeHtml(addLabel)}">
          <span class="r2l-jar-visual" aria-hidden="true">
            <span class="naoh-jar"><span>NaOH</span></span>
            <span class="r2-spoon"></span>
          </span>
          <span class="lye-cap">${th('lyeNaohLabel', { mass: escapeHtml(massText) })}</span>
          <span class="r2l-action-cap">${icon('drop')} ${escapeHtml(addLabel)}</span>
        </button>
      </div>
      <p class="hint-line r2l-hint">${icon('touch')} ${th('ixLyeHint')}</p>
      <div class="part-row">
        <div class="part-pips" aria-hidden="true">${pips}</div>
        <span class="part-count">${parts}/3</span>
      </div>
      ${statusNote || note(icon('info') + ' ' + th('lyeNote'), 'plain')}
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <button type="button" class="r2l-water" data-drag="water" data-action="wrong" data-focus="wrong" aria-label="${escapeHtml(t('lyeWrong'))}">
          <span class="r2l-water-visual" aria-hidden="true"><span class="r2l-water-glass"><span class="r2l-water-liquid"></span></span></span>
          <span class="r2l-water-label">${icon('alert')} ${th('lyeWrong')}</span>
        </button>
      </div>
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (force = false): void => {
    if (stopped) return;
    if (activeDrags > 0) {
      pendingDraw = true;
      if (force) pendingForce = true;
      return;
    }
    renderer.draw(force);
    refreshRefs();
    pendingDraw = false;
    pendingForce = false;
  };
  const flushDraw = (): void => {
    if (stopped || activeDrags > 0 || !pendingDraw) return;
    const force = pendingForce;
    pendingDraw = false;
    pendingForce = false;
    draw(force);
  };

  const doAdd = (): void => {
    if (stopped || parts >= 3 || !stirred) return;
    parts += 1;
    stirred = false;
    draw();
  };

  const doStir = (): void => {
    if (stopped || parts === 0 || stirred) return;
    if (parts >= 3) {
      const res = store.dissolveNaoh('safe');
      if (res.ok) {
        env.open({ kind: 'process', processId: 'dissolve' });
        return;
      }
      if (res.reason === 'blocked') env.toast(t('reason_blocked'), 'info');
      draw();
      return;
    }
    stirred = true;
    draw();
  };

  const doWrong = (): void => {
    if (stopped) return;
    store.dissolveNaoh('wrong');
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  const offPick = bindDrag(live, '[data-drag="pickJar"]', {
    onStart: () => {
      activeDrags += 1;
      handZoneEl?.classList.remove('is-over');
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const over = handZoneEl !== null && targetAt(info, '[data-drop="hand"]') === handZoneEl;
      handZoneEl?.classList.toggle('is-over', over);
    },
    onEnd: (info) => {
      const moved = info.moved && !info.cancelled;
      const over = moved && targetAt(info, '[data-drop="hand"]') !== null;
      handZoneEl?.classList.remove('is-over');
      info.el.style.transform = '';
      activeDrags -= 1;
      if (over) {
        const res = store.pickUp('naohPortion');
        if (!res.ok && res.reason) env.toast(reasonText(res.reason), 'info');
        draw();
      }
      if (!stopped) flushDraw();
    },
  });

  const offJar = bindDrag(live, '[data-drag="add"]', {
    onStart: () => {
      activeDrags += 1;
      beakerEl?.classList.remove('is-over');
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const over = beakerEl !== null && targetAt(info, '[data-drop="beaker"]') === beakerEl;
      beakerEl?.classList.toggle('is-over', over);
    },
    onEnd: (info) => {
      const moved = info.moved && !info.cancelled;
      const over = moved && targetAt(info, '[data-drop="beaker"]') !== null;
      beakerEl?.classList.remove('is-over');
      info.el.style.transform = '';
      activeDrags -= 1;
      if (over) doAdd();
      if (!stopped) flushDraw();
    },
  });

  const offBeaker = bindDrag(live, '[data-beaker]', {
    threshold: 4,
    onStart: () => {
      activeDrags += 1;
    },
    onMove: (info) => {
      if (!info.moved) return;
      const scene = info.el.closest('.r2l-scene');
      scene?.classList.add('is-stirring');
      scene?.classList.toggle('is-stirring-back', info.dx < 0);
    },
    onEnd: (info) => {
      const swiped = info.moved && !info.cancelled && info.distance >= 16;
      const scene = info.el.closest('.r2l-scene');
      scene?.classList.remove('is-stirring', 'is-stirring-back');
      activeDrags -= 1;
      if (swiped) doStir();
      if (!stopped) flushDraw();
    },
  });

  const offWater = bindDrag(live, '[data-drag="water"]', {
    onStart: () => {
      activeDrags += 1;
      jarEl?.classList.remove('is-water-over');
    },
    onMove: (info) => {
      if (!info.moved) return;
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const over = jarEl !== null && targetAt(info, '[data-drop="jar"]') === jarEl;
      jarEl?.classList.toggle('is-water-over', over);
    },
    onEnd: (info) => {
      const moved = info.moved && !info.cancelled;
      const over = moved && targetAt(info, '[data-drop="jar"]') !== null;
      jarEl?.classList.remove('is-water-over');
      info.el.style.transform = '';
      activeDrags -= 1;
      if (over) doWrong();
      if (!stopped) flushDraw();
    },
  });

  onAction(live, (action, _el, event) => {
    if (!isKeyboardClick(event)) return;
    if (action === 'add') {
      doAdd();
      return;
    }
    if (action === 'stir') {
      doStir();
      return;
    }
    if (action === 'pickup') {
      const res = store.pickUp('naohPortion');
      if (!res.ok && res.reason) env.toast(reasonText(res.reason), 'info');
      draw();
      return;
    }
    if (action === 'wrong') {
      doWrong();
    }
  });

  draw();
  return () => {
    stopped = true;
    offPick();
    offJar();
    offBeaker();
    offWater();
    unsub();
  };
};

// ── Exports ──────────────────────────────────────────────────────────────────

export const room2PanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  filter: renderFilter,
  scale: renderScale,
  lyeBench: renderLye,
};
