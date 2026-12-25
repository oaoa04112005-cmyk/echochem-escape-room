import {
  BOWL_MASS_G,
  OIL_COOL_TARGET,
  OIL_MASS_G,
  PAPER_MASS_G,
  SAFE_FILTER_TEMP,
  requiredNaoh,
  stepOilCooling,
} from '../game/chem';
import { bindDrag, bindSwipe, dropTargetAt } from './gestureKit';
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
  let pouring = false;
  let pourTimer = 0;
  let dropTimer = 0;
  let dragging = false;
  let pendingDraw = false;
  let pendingForce = false;
  let suppress = false;
  let lastSafe = store.state.room2.oilTemp <= SAFE_FILTER_TEMP;

  let tempEl: HTMLElement | null = null;
  let markerEl: HTMLElement | null = null;
  let thermoEl: HTMLElement | null = null;
  let potCapEl: HTMLElement | null = null;
  let funnelEl: HTMLElement | null = null;

  const oilMarker = (temp: number): number => Math.max(0, Math.min(100, ((temp - 20) / 160) * 100));
  const thermoHeight = (temp: number): number => Math.max(6, oilMarker(temp) * 0.62 + 8);

  const refreshRefs = (): void => {
    tempEl = live.querySelector<HTMLElement>('[data-el="filterTemp"]');
    markerEl = live.querySelector<HTMLElement>('[data-el="filterMarker"]');
    thermoEl = live.querySelector<HTMLElement>('[data-el="filterThermo"]');
    potCapEl = live.querySelector<HTMLElement>('[data-el="filterPotCap"]');
    funnelEl = live.querySelector<HTMLElement>('[data-drop="funnel"]');
  };

  // Live-update the gauge/thermometer while cooling without replacing the scene DOM
  // (replacing it would restart the fan animation and break an active drag).
  const paintTemp = (temp: number): void => {
    if (tempEl) tempEl.innerHTML = `${num(temp, 0)}<small>°C</small>`;
    if (markerEl) markerEl.style.left = `${oilMarker(temp).toFixed(1)}%`;
    if (thermoEl) thermoEl.style.height = `${thermoHeight(temp).toFixed(1)}%`;
    if (potCapEl) potCapEl.textContent = `${num(temp, 0)}°C`;
  };

  const sceneHtml = (safe: boolean, temp: number): string => {
    const fanDisabled = pouring || cooling || safe;
    const fanLabelKey = cooling ? 'filterCooling' : 'filterCoolBtn';
    return `
      <div class="r2f-scene${safe ? ' is-safe' : ' is-hot'}${cooling ? ' is-cooling' : ''}${pouring ? ' is-pouring' : ''}" data-el="filterScene">
        <div class="r2f-pot" aria-hidden="true">
          <span class="r2f-steam"><i></i><i></i><i></i></span>
          <span class="r2f-pot-body">
            <span class="r2f-pot-oil"></span>
            <span class="r2f-pot-shine"></span>
          </span>
          <span class="r2f-pot-handle"></span>
          <span class="r2f-thermo"><span class="r2f-thermo-fill" data-el="filterThermo" style="height:${thermoHeight(temp).toFixed(1)}%"></span></span>
          <span class="r2f-pot-cap" data-el="filterPotCap">${num(temp, 0)}°C</span>
        </div>
        <button type="button" class="r2f-fan${cooling ? ' is-cooling' : ''}" data-fan data-action="cool" data-focus="cool" aria-label="${escapeHtml(t(fanLabelKey))}" ${fanDisabled ? 'disabled' : ''}>
          <span class="r2f-fan-blades" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
          <span class="r2f-fan-air" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="r2f-fan-label">${th(fanLabelKey)}</span>
        </button>
        <div class="r2f-funnel" data-drop="funnel">
          <span class="r2f-funnel-stream" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="r2f-funnel-cone" aria-hidden="true"></span>
          <span class="r2f-funnel-cloth" aria-hidden="true"></span>
          <span class="r2f-jar" aria-hidden="true"><span class="r2f-jar-oil"></span><span class="r2f-jar-shine"></span></span>
          <span class="r2f-drop-hint" aria-hidden="true">${icon('drop')}</span>
        </div>
        ${
          pouring
            ? ''
            : `<button type="button" class="r2f-jug" data-jug data-sample="oil" data-action="slow" data-focus="slow" aria-label="${escapeHtml(t('filterSlow'))}">
                <span class="r2f-jug-cap" aria-hidden="true"></span>
                <span class="r2f-jug-body" aria-hidden="true"><span class="r2f-jug-oil"></span><span class="r2f-jug-shine"></span></span>
                <span class="r2f-jug-label">${icon('filter')} ${th('filterSlow')}</span>
              </button>`
        }
      </div>`;
  };

  const build = (): string => {
    const s = store.state;
    const r2 = s.room2;
    const temp = r2.oilTemp;
    const safe = temp <= SAFE_FILTER_TEMP;
    if (pouring) {
      return `
        ${sceneHtml(safe, temp)}
        ${note(icon('info') + ' ' + th('filterNote'), 'plain')}
        ${panelFooter()}`;
    }
    if (r2.oilFiltered) {
      return `
        <div class="result-banner result-good">
          <span class="result-icon" aria-hidden="true">${icon('check')}</span>
          <p>${th('filterDone')}</p>
        </div>
        ${note(icon('info') + ' ' + th('filterNote'), 'plain')}
        ${panelFooter()}`;
    }
    const waterRisk =
      temp > SAFE_FILTER_TEMP
        ? `<button type="button" class="btn btn-danger-ghost btn-block" data-action="water" data-focus="water">${icon('alert')}<span>${th('filterWater')}</span></button>`
        : '';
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
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <div class="btn-row-col">
          <button type="button" class="btn btn-danger-ghost btn-block" data-action="rush" data-focus="rush">${icon('alert')}<span>${th('filterRush')}</span></button>
          ${waterRisk}
        </div>
      </div>
      ${note(icon('info') + ' ' + th('filterNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (force = false): void => {
    if (stopped) return;
    if (dragging) {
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
    if (stopped || dragging || !pendingDraw) return;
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
      paintTemp(OIL_COOL_TARGET);
      draw(true);
      return;
    }
    store.setOilTemp(next);
    paintTemp(next);
    if ((next <= SAFE_FILTER_TEMP) !== lastSafe) draw(true);
    if (cooling && !stopped) raf = requestAnimationFrame(coolFrame);
  };

  const startCooling = (): void => {
    if (cooling || stopped || pouring) return;
    const r2 = store.state.room2;
    if (r2.oilFiltered || r2.oilTemp <= SAFE_FILTER_TEMP) return;
    cooling = true;
    lastTs = performance.now();
    raf = requestAnimationFrame(coolFrame);
    draw();
  };

  const attemptSafePour = (): void => {
    if (stopped || pouring) return;
    suppress = true;
    const res = store.filterOil(false);
    suppress = false;
    if (stopped) return;
    if (res.ok) {
      stopCooling();
      pouring = true;
      draw(true);
      pourTimer = window.setTimeout(() => {
        pourTimer = 0;
        if (stopped) return;
        pouring = false;
        draw(true);
        env.open({ kind: 'process', processId: 'filter' });
      }, 480);
      return;
    }
    if (res.reason === 'hand_full') env.toast(t('reason_hand_full'), 'info');
    draw();
  };

  const unsub = store.subscribe((_state, event) => {
    if (suppress) return;
    if (event.type === 'change') draw();
    else if (event.type === 'tick' && !cooling) draw();
  });

  const offJug = bindDrag(live, '[data-jug]', {
    onStart: () => {
      dragging = true;
    },
    onMove: (info) => {
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const over = info.moved ? dropTargetAt(info.event, '[data-drop="funnel"]') : null;
      funnelEl?.classList.toggle('is-over', over !== null && over === funnelEl);
    },
    onEnd: (info) => {
      info.el.style.transform = '';
      funnelEl?.classList.remove('is-over');
      if (info.cancelled || !info.moved) {
        dragging = false;
        flushDraw();
        return;
      }
      const onFunnel = dropTargetAt(info.event, '[data-drop="funnel"]') !== null;
      if (!onFunnel) {
        dragging = false;
        flushDraw();
        return;
      }
      // Defer so gestureKit can swallow the trailing click before the DOM re-renders.
      dropTimer = window.setTimeout(() => {
        dropTimer = 0;
        dragging = false;
        if (stopped) return;
        attemptSafePour();
        flushDraw();
      }, 0);
    },
  });

  const offFan = bindSwipe(live, '[data-fan]', () => startCooling(), { minDistance: 20 });

  onAction(live, (action) => {
    if (action === 'cool') {
      startCooling();
      return;
    }
    if (action === 'slow') {
      attemptSafePour();
      return;
    }
    if (action === 'rush') {
      store.filterOil(true);
      return;
    }
    if (action === 'water') {
      store.pourWaterOnOilFire();
    }
  });

  draw(true);
  return () => {
    stopped = true;
    stopCooling();
    if (pourTimer) window.clearTimeout(pourTimer);
    if (dropTimer) window.clearTimeout(dropTimer);
    offJug();
    offFan();
    unsub();
  };
};

// ── Digital scale ────────────────────────────────────────────────────────────

type ScaleAction = 'tareBowl' | 'tarePaper' | 'weighOil' | 'weighNaoh' | 'retryOil';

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
  let dragging = false;
  let pendingDraw = false;
  let pendingForce = false;
  let busy = false;
  let pourKind: 'oil' | 'naoh' | null = null;
  let pourTimer = 0;

  let sceneEl: HTMLElement | null = null;
  let panEl: HTMLElement | null = null;

  const refreshRefs = (): void => {
    sceneEl = live.querySelector<HTMLElement>('.r2s-scene');
    panEl = live.querySelector<HTMLElement>('[data-drop="pan"]');
  };

  const oilSampleVisual = `
    <span class="r2s-jug-visual" aria-hidden="true">
      <span class="r2s-jug-cap"></span>
      <span class="r2s-jug-body"><span class="r2s-jug-fill"></span><span class="r2s-jug-shine"></span></span>
    </span>`;
  const naohSampleVisual = `
    <span class="r2s-naoh-visual" aria-hidden="true">
      <span class="naoh-jar r2s-naoh-jar"><span>NaOH</span></span>
      <span class="r2-spoon"></span>
    </span>`;

  const sampleBtn = (kind: 'oil' | 'naoh', disabled: boolean): string => {
    const isOil = kind === 'oil';
    const action = isOil ? 'weighOil' : 'weighNaoh';
    const labelKey = isOil ? 'scaleAddOil' : 'scaleAddNaoh';
    return `<button type="button" class="r2s-sample r2s-sample-${kind}" data-sample="${kind}" data-action="${action}" data-focus="${action}" aria-label="${escapeHtml(t(labelKey))}" ${disabled ? 'disabled' : ''}>
      ${isOil ? oilSampleVisual : naohSampleVisual}
      <span class="r2s-sample-label">${th(labelKey)}</span>
    </button>`;
  };

  const build = (): string => {
    const s = store.state;
    const r2 = s.room2;
    const hand = s.hand;
    let reading: number;
    let readingStage: 'scaleStepOil' | 'scaleStepNaoh' = 'scaleStepOil';
    let stageKind: 'oil' | 'naoh' = 'oil';
    let stageHtml = '';
    let panHtml = '';
    let tareHtml = '';
    let sampleHtml = '';

    if (!r2.oilWeighed) {
      reading = r2.tareDone ? 0 : BOWL_MASS_G;
      stageKind = 'oil';
      panHtml = `<span class="r2s-bowl" aria-hidden="true"></span>`;
      tareHtml = `<button type="button" class="r2s-tare" data-action="tareBowl" data-focus="tareBowl" aria-label="${escapeHtml(t(r2.tareDone ? 'scaleTared' : 'scaleTare'))}" ${r2.tareDone ? 'disabled' : ''}>${icon(r2.tareDone ? 'check' : 'scale')}<span>${th('scaleTare')}</span></button>`;
      sampleHtml = sampleBtn('oil', hand !== 'oilFiltered');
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
      stageKind = 'oil';
      panHtml = `<span class="r2s-bowl has-oil" aria-hidden="true"></span>`;
      stageHtml = `
        <p class="panel-note panel-note-warn">${icon('alert')} ${th('scaleOilWrong', { mass: mass(reading) })}</p>
        <button type="button" class="btn btn-primary btn-block" data-action="retryOil" data-focus="retryOil">${icon('respawn')}<span>${th('scaleRetryOil')}</span></button>`;
    } else {
      // Correct 300 g oil → move to NaOH stage.
      readingStage = 'scaleStepNaoh';
      stageKind = 'naoh';
      reading = r2.naohWeighed ? (r2.naohMass ?? 0) : r2.naohTared ? 0 : PAPER_MASS_G;
      panHtml = `<span class="r2s-paper${r2.naohWeighed ? ' has-naoh' : ''}" aria-hidden="true"></span>`;
      let naohBlock = '';
      if (!r2.naohWeighed) {
        const handFull = hand !== null;
        tareHtml = `<button type="button" class="r2s-tare" data-action="tarePaper" data-focus="tarePaper" aria-label="${escapeHtml(t(r2.naohTared ? 'scaleTared' : 'scaleTarePaper'))}" ${r2.naohTared ? 'disabled' : ''}>${icon(r2.naohTared ? 'check' : 'scale')}<span>${th(r2.naohTared ? 'scaleTare' : 'scaleTarePaper')}</span></button>`;
        sampleHtml = sampleBtn('naoh', handFull);
        naohBlock = `
          <p class="panel-note panel-note-info">${icon('info')} ${th('scalePaper')}</p>
          ${r2.naohTared ? `<p class="done-chip">${icon('check')} ${th('scaleTared')}</p>` : ''}
          ${!r2.glovesWorn ? `<p class="hint-line hint-warn">${icon('gloves')} ${th('scaleGlovesHint')}</p>` : ''}
          ${handFull ? `<p class="hint-line">${icon('alert')} ${th('reason_hand_full')}</p>` : ''}`;
      } else {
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

    const pourClass = `${pourKind ? ` is-pouring is-pouring-${pourKind}` : ''}${busy ? ' is-busy' : ''}`;
    return `
      <div class="r2s-scene${pourClass}" data-stage="${stageKind}" data-el="scaleScene">
        <div class="r2s-bench">
          <div class="r2s-shelf">
            ${sampleHtml || `<span class="r2s-shelf-empty" aria-hidden="true"></span>`}
          </div>
          <div class="r2s-scale">
            <div class="r2s-pan" data-drop="pan">
              <span class="r2s-pour" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="r2s-pan-plate" aria-hidden="true">${panHtml}</span>
            </div>
            <div class="r2s-body">
              <div class="scale-display r2s-lcd" role="status" aria-live="polite">
                <p class="scale-display-label">${th('scaleReadingLabel')}</p>
                <p class="scale-number">${escapeHtml(mass(reading, 1))}</p>
                <p class="scale-stage">${th(readingStage)}</p>
              </div>
              <div class="r2s-body-foot">${tareHtml || `<span class="r2s-brand" aria-hidden="true">${icon('scale')}</span>`}</div>
            </div>
          </div>
        </div>
      </div>
      <p class="hint-line r2s-hint">${icon('touch')} ${th('ixScaleHint')}</p>
      ${stageHtml}
      ${formulaChip(icon('sparkles') + escapeHtml(t('scaleFormula')))}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (force = false): void => {
    if (stopped) return;
    if (dragging || busy) {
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
    if (stopped || dragging || busy || !pendingDraw) return;
    const force = pendingForce;
    pendingDraw = false;
    pendingForce = false;
    draw(force);
  };

  const perform = (action: ScaleAction): void => {
    let res: { ok: boolean; reason?: string } | null = null;
    switch (action) {
      case 'tareBowl':
        res = store.tareBowl();
        break;
      case 'weighOil':
        res = store.weighOil();
        if (res.ok) {
          env.open({ kind: 'process', processId: 'weigh-oil' });
          return;
        }
        break;
      case 'tarePaper':
        res = store.tarePaper();
        break;
      case 'weighNaoh':
        res = store.weighNaoh();
        if (res.ok) {
          env.open({ kind: 'process', processId: 'weigh-naoh' });
          return;
        }
        break;
      case 'retryOil':
        res = store.resetOilWeighing();
        break;
    }
    if (res && !res.ok && res.reason && res.reason !== 'blocked') {
      env.toast(reasonText(res.reason), 'info');
    }
    draw();
  };

  const finishPour = (): void => {
    pourTimer = 0;
    if (stopped) return;
    const kind = pourKind;
    busy = false;
    pourKind = null;
    sceneEl?.classList.remove('is-pouring', 'is-pouring-oil', 'is-pouring-naoh', 'is-busy');
    if (kind === 'oil') perform('weighOil');
    else if (kind === 'naoh') perform('weighNaoh');
    flushDraw();
  };

  const startPour = (kind: 'oil' | 'naoh'): void => {
    if (stopped || busy) return;
    const r2 = store.state.room2;
    if (kind === 'oil' && r2.oilWeighed) return;
    if (kind === 'naoh' && r2.naohWeighed) return;
    busy = true;
    pourKind = kind;
    sceneEl?.classList.add('is-pouring', `is-pouring-${kind}`, 'is-busy');
    pourTimer = window.setTimeout(finishPour, 420);
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  const offSample = bindDrag(live, '[data-sample]', {
    onStart: () => {
      dragging = true;
    },
    onMove: (info) => {
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const over = info.moved ? dropTargetAt(info.event, '[data-drop="pan"]') : null;
      panEl?.classList.toggle('is-over', over !== null && over === panEl);
    },
    onEnd: (info) => {
      info.el.style.transform = '';
      panEl?.classList.remove('is-over');
      const kind = info.el.getAttribute('data-sample') === 'naoh' ? 'naoh' : 'oil';
      const moved = info.moved && !info.cancelled;
      const overPan = moved && dropTargetAt(info.event, '[data-drop="pan"]') !== null;
      dragging = false;
      if (overPan) startPour(kind);
      flushDraw();
    },
  });

  onAction(live, (action) => {
    if (busy) return;
    if (action === 'weighOil') {
      startPour('oil');
      return;
    }
    if (action === 'weighNaoh') {
      startPour('naoh');
      return;
    }
    if (action === 'tareBowl' || action === 'tarePaper' || action === 'retryOil') {
      perform(action);
    }
  });

  draw();
  return () => {
    stopped = true;
    if (pourTimer) window.clearTimeout(pourTimer);
    offSample();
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
  let dragging = false;
  let pendingDraw = false;
  let pendingForce = false;
  let dropTimer = 0;
  let stirTimer = 0;
  let stirAnim = false;

  let beakerEl: HTMLElement | null = null;

  const refreshRefs = (): void => {
    beakerEl = live.querySelector<HTMLElement>('[data-drop="beaker"]');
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
        ${emptyState('beaker', th('lyeBring'))}
        ${
          free
            ? `<div class="r2l-pick">
                 <button type="button" class="r2l-pick-btn" data-action="pickup" data-focus="pickup" aria-label="${escapeHtml(t('lyePickBack'))}">
                   <span class="r2l-pick-jar" aria-hidden="true"><span class="naoh-jar"><span>NaOH</span></span></span>
                   <span class="r2l-pick-label">${icon('beaker')} ${th('lyePickBack')}</span>
                 </button>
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
    const addDisabled = !stirred || parts >= 3;
    const stirDisabled = stirred || parts === 0;
    const addLabel = t('lyeAddStep', { n: Math.min(3, parts + 1) });
    const granules = Array.from(
      { length: 9 },
      (_, i) => `<span class="r2l-granule${i < parts * 3 ? ' is-in' : ''}"></span>`,
    ).join('');
    const sceneClass = `r2l-scene${stirAnim ? ' is-stirring' : ''}${parts > 0 && !stirred ? ' is-unstirred' : ''}${stirred ? ' is-stirred' : ''}`;

    return `
      ${
        r2.glovesWorn
          ? `<p class="done-chip">${icon('gloves')} ${th('lyeGlovesOn')}</p>`
          : note(icon('gloves') + ' ' + th('lyeGlovesOff'), 'warn')
      }
      <div class="${sceneClass}" data-parts="${parts}">
        <button type="button" class="r2l-beaker" data-beaker data-drop="beaker" data-action="stir" data-focus="stir" aria-label="${escapeHtml(t('lyeStir'))}" ${stirDisabled ? 'disabled' : ''}>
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
        <button type="button" class="r2l-jar" data-jar data-sample="naoh" data-action="add" data-focus="add" aria-label="${escapeHtml(addLabel)}" ${addDisabled ? 'disabled' : ''}>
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
        <button type="button" class="btn btn-danger-ghost btn-block" data-action="wrong" data-focus="wrong">${icon('alert')}<span>${th('lyeWrong')}</span></button>
      </div>
      ${note(icon('info') + ' ' + th('lyeNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (force = false): void => {
    if (stopped) return;
    if (dragging) {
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
    if (stopped || dragging || !pendingDraw) return;
    const force = pendingForce;
    pendingDraw = false;
    pendingForce = false;
    draw(force);
  };

  const doAdd = (): void => {
    if (stopped) return;
    if (parts < 3 && stirred) {
      parts += 1;
      stirred = false;
      stirAnim = false;
      if (stirTimer) {
        window.clearTimeout(stirTimer);
        stirTimer = 0;
      }
      draw();
    }
  };

  const doStir = (): void => {
    if (stopped) return;
    if (parts === 0 || stirred) return;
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
    stirAnim = true;
    draw();
    if (stirTimer) window.clearTimeout(stirTimer);
    stirTimer = window.setTimeout(() => {
      stirTimer = 0;
      stirAnim = false;
      if (!stopped) live.querySelector('.r2l-scene')?.classList.remove('is-stirring');
    }, 380);
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  const offJar = bindDrag(live, '[data-jar]', {
    onStart: () => {
      dragging = true;
    },
    onMove: (info) => {
      info.el.style.transform = `translate(${info.dx}px, ${info.dy}px)`;
      const over = info.moved ? dropTargetAt(info.event, '[data-drop="beaker"]') : null;
      beakerEl?.classList.toggle('is-over', over !== null && over === beakerEl);
    },
    onEnd: (info) => {
      info.el.style.transform = '';
      beakerEl?.classList.remove('is-over');
      if (info.cancelled || !info.moved) {
        dragging = false;
        flushDraw();
        return;
      }
      const overBeaker = dropTargetAt(info.event, '[data-drop="beaker"]') !== null;
      if (!overBeaker) {
        dragging = false;
        flushDraw();
        return;
      }
      // Defer so gestureKit can swallow the trailing click before the DOM re-renders.
      dropTimer = window.setTimeout(() => {
        dropTimer = 0;
        dragging = false;
        if (stopped) return;
        doAdd();
        flushDraw();
      }, 0);
    },
  });

  const offBeaker = bindSwipe(live, '[data-beaker]', () => doStir(), { minDistance: 16 });

  onAction(live, (action) => {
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
      store.dissolveNaoh('wrong');
    }
  });

  draw();
  return () => {
    stopped = true;
    if (dropTimer) window.clearTimeout(dropTimer);
    if (stirTimer) window.clearTimeout(stirTimer);
    offJar();
    offBeaker();
    unsub();
  };
};

export const room2PanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  filter: renderFilter,
  scale: renderScale,
  lyeBench: renderLye,
};
