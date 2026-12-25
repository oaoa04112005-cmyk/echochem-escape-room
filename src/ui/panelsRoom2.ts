import {
  BOWL_MASS_G,
  OIL_COOL_TARGET,
  OIL_MASS_G,
  PANEL_MAX_LOAD,
  PAPER_MASS_G,
  SAFE_FILTER_TEMP,
  createSoapSim,
  panelLoad,
  requiredNaoh,
  stepOilCooling,
  stepSoap,
  type SoapSim,
} from '../game/chem';
import type { UiKey } from '../game/i18n';
import {
  chip,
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
  pct,
  reasonText,
  t,
  th,
} from './panelKit';
import type { PanelEnv } from './types';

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

  const oilMarker = (temp: number): number => Math.max(0, Math.min(100, ((temp - 20) / 160) * 100));

  const build = (): string => {
    const s = store.state;
    const r2 = s.room2;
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
    const coolingBtn = cooling
      ? `<button type="button" class="btn btn-secondary btn-block" disabled>${icon('thermometer')}<span>${th('filterCooling')}</span></button>`
      : !safe
        ? `<button type="button" class="btn btn-primary btn-block" data-action="cool" data-focus="cool">${icon('thermometer')}<span>${th('filterCoolBtn')}</span></button>`
        : '';
    const slowPrimary = safe && s.hand === null;
    const waterRisk =
      temp > SAFE_FILTER_TEMP
        ? `<button type="button" class="btn btn-danger-ghost btn-block" data-action="water" data-focus="water">${icon('alert')}<span>${th('filterWater')}</span></button>`
        : '';
    return `
      <div class="gauge">
        <div class="gauge-top">
          <span class="gauge-value" aria-hidden="true">${num(temp, 0)}<small>°C</small></span>
          <span class="zone-chip zone-${safe ? 'optimal' : 'overheat'}">${icon(safe ? 'check' : 'thermometer')} ${th(safe ? 'filterSafe' : 'filterHot')}</span>
        </div>
        <div class="temp-scale temp-scale-oil" aria-hidden="true">
          <div class="temp-marker" style="left:${oilMarker(temp).toFixed(1)}%"></div>
        </div>
        <div class="temp-scale-labels" aria-hidden="true"><span>20°</span><span>60°</span><span>120°</span><span>180°</span></div>
        <p class="panel-note panel-note-${safe ? 'good' : 'warn'}">${th(safe ? 'filterSafe' : 'filterHot')}</p>
      </div>
      ${coolingBtn}
      <button type="button" class="btn ${slowPrimary ? 'btn-primary' : 'btn-secondary'} btn-block" data-action="slow" data-focus="slow">${icon('filter')}<span>${th('filterSlow')}</span></button>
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
  const draw = (): void => {
    if (!stopped) renderer.draw();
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
      draw();
      return;
    }
    store.setOilTemp(next);
    draw();
    if (cooling && !stopped) raf = requestAnimationFrame(coolFrame);
  };

  const startCooling = (): void => {
    if (cooling || stopped) return;
    cooling = true;
    lastTs = performance.now();
    raf = requestAnimationFrame(coolFrame);
    draw();
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action) => {
    if (action === 'cool') {
      startCooling();
      return;
    }
    if (action === 'slow') {
      const res = store.filterOil(false);
      if (res.ok) {
        env.open({ kind: 'process', processId: 'filter' });
        return;
      }
      if (res.reason === 'hand_full') env.toast(t('reason_hand_full'), 'info');
      draw();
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

  draw();
  return () => {
    stopped = true;
    stopCooling();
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

  const build = (): string => {
    const s = store.state;
    const r2 = s.room2;
    const hand = s.hand;
    let reading: number;
    let readingStage: 'scaleStepOil' | 'scaleStepNaoh' = 'scaleStepOil';
    let stageHtml = '';

    if (!r2.oilWeighed) {
      reading = r2.tareDone ? 0 : BOWL_MASS_G;
      const oilHint =
        hand === 'oilFiltered'
          ? ''
          : `<p class="hint-line">${icon(hand ? 'alert' : 'filter')} ${hand ? th('reason_hand_full') : th('scaleBringOil')}</p>`;
      const oilBtn =
        hand === 'oilFiltered'
          ? `<button type="button" class="btn btn-primary btn-block" data-action="weighOil" data-focus="weighOil">${icon('drop')}<span>${th('scaleAddOil')}</span></button>`
          : '';
      stageHtml = `
        <section class="panel-section">
          <h3 class="panel-section-title">${icon('scale')} <span>${th('scaleStepOil')}</span></h3>
          <p class="panel-note panel-note-info">${icon('info')} ${th('scaleBowlOn')}</p>
          <div class="btn-row-col">
            ${
              r2.tareDone
                ? `<p class="done-chip">${icon('check')} ${th('scaleTared')}</p>`
                : `<button type="button" class="btn btn-primary btn-block" data-action="tareBowl" data-focus="tareBowl">${th('scaleTare')}</button>`
            }
            ${oilBtn}
          </div>
          ${oilHint}
        </section>`;
    } else if (r2.oilMass !== OIL_MASS_G) {
      reading = r2.oilMass ?? 0;
      stageHtml = `
        <p class="panel-note panel-note-warn">${icon('alert')} ${th('scaleOilWrong', { mass: mass(reading) })}</p>
        <button type="button" class="btn btn-primary btn-block" data-action="retryOil" data-focus="retryOil">${icon('respawn')}<span>${th('scaleRetryOil')}</span></button>`;
    } else {
      // Correct 300 g oil → move to NaOH stage.
      readingStage = 'scaleStepNaoh';
      reading = r2.naohWeighed ? (r2.naohMass ?? 0) : r2.naohTared ? 0 : PAPER_MASS_G;
      let naohBlock = '';
      if (!r2.naohWeighed) {
        const handFull = hand !== null;
        const addClass = r2.glovesWorn && !handFull ? 'btn-primary' : 'btn-secondary';
        naohBlock = `
          <p class="panel-note panel-note-info">${icon('info')} ${th('scalePaper')}</p>
          ${
            r2.naohTared
              ? `<p class="done-chip">${icon('check')} ${th('scaleTared')}</p>`
              : `<button type="button" class="btn btn-primary btn-block" data-action="tarePaper" data-focus="tarePaper">${th('scaleTarePaper')}</button>`
          }
          <button type="button" class="btn ${addClass} btn-block" data-action="weighNaoh" data-focus="weighNaoh" ${handFull ? 'disabled' : ''}>${icon('beaker')}<span>${th('scaleAddNaoh')}</span></button>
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

    return `
      <div class="scale-display">
        <p class="scale-display-label">${th('scaleReadingLabel')}</p>
        <p class="scale-number">${escapeHtml(mass(reading, 1))}</p>
        <p class="scale-stage">${th(readingStage)}</p>
      </div>
      ${stageHtml}
      ${formulaChip(icon('sparkles') + escapeHtml(t('scaleFormula')))}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action) => {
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
      default:
        return;
    }
    if (res && !res.ok && res.reason && res.reason !== 'blocked') {
      env.toast(reasonText(res.reason), 'info');
    }
    draw();
  });

  draw();
  return () => {
    stopped = true;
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
            ? `<button type="button" class="btn btn-primary btn-block" data-action="pickup" data-focus="pickup">${icon('beaker')}<span>${th('lyePickBack')}</span></button>`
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

    return `
      ${
        r2.glovesWorn
          ? `<p class="done-chip">${icon('gloves')} ${th('lyeGlovesOn')}</p>`
          : note(icon('gloves') + ' ' + th('lyeGlovesOff'), 'warn')
      }
      <div class="lye-stage" aria-hidden="true">
        <div class="lye-item">
          <div class="lab-beaker lab-beaker-sm">
            <div class="lab-beaker-liquid" style="background:#BFDDE8"></div>
            <div class="lab-beaker-shine"></div>
          </div>
          <span class="lye-cap">${th('lyeWaterLabel')}</span>
        </div>
        <span class="lye-plus">+</span>
        <div class="lye-item">
          <div class="naoh-jar"><span>NaOH</span></div>
          <span class="lye-cap">${th('lyeNaohLabel', { mass: escapeHtml(massText) })}</span>
        </div>
      </div>
      <div class="part-row">
        <div class="part-pips" aria-hidden="true">${pips}</div>
        <span class="part-count">${parts}/3</span>
      </div>
      ${statusNote || note(icon('info') + ' ' + th('lyeNote'), 'plain')}
      <div class="btn-row">
        <button type="button" class="btn btn-primary" data-action="add" data-focus="add" ${addDisabled ? 'disabled' : ''}>${icon('drop')}<span>${escapeHtml(addLabel)}</span></button>
        <button type="button" class="btn ${!stirDisabled ? 'btn-primary' : 'btn-secondary'}" data-action="stir" data-focus="stir" ${stirDisabled ? 'disabled' : ''}>${icon('sparkles')}<span>${th('lyeStir')}</span></button>
      </div>
      <div class="risk-box">
        <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
        <button type="button" class="btn btn-danger-ghost btn-block" data-action="wrong" data-focus="wrong">${icon('alert')}<span>${th('lyeWrong')}</span></button>
      </div>
      ${note(icon('info') + ' ' + th('lyeNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action) => {
    if (action === 'add') {
      if (parts < 3 && stirred) {
        parts += 1;
        stirred = false;
        draw();
      }
      return;
    }
    if (action === 'stir') {
      if (parts === 0 || stirred) return;
      if (parts >= 3) {
        const res = store.dissolveNaoh('safe');
        if (res.ok) {
          env.open({ kind: 'process', processId: 'dissolve' });
          return;
        }
        if (res.reason === 'blocked') env.toast(t('reason_blocked'), 'info');
        draw();
      } else {
        stirred = true;
        draw();
      }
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
    unsub();
  };
};

// ── Soap hotplate ────────────────────────────────────────────────────────────

const renderHotplate = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-hotplate');
  card.innerHTML = modalHead({
    icon: 'flame',
    eyebrow: escapeHtml(t('roomBadge', { n: 2 })),
    titleHtml: th('hotplateTitle'),
  });
  const body = document.createElement('div');
  body.className = 'panel-live';
  card.append(body);

  let sim: SoapSim | null = null;
  let stirring = false;
  let raf = 0;
  let lastTs = 0;
  let stopped = false;
  let cooking = false;

  let tempEl: HTMLElement | null = null;
  let markerEl: HTMLElement | null = null;
  let chipEl: HTMLElement | null = null;
  let zoneNoteEl: HTMLElement | null = null;
  let barEl: HTMLElement | null = null;
  let fillEl: HTMLElement | null = null;
  let progEl: HTMLElement | null = null;
  let stirBtn: HTMLButtonElement | null = null;
  let heatInput: HTMLInputElement | null = null;

  let lastZone = '';
  let lastTempText = '';
  let lastPct = -1;
  let lastStir: boolean | null = null;
  let lastProgText = '';

  const stopLoop = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const teardownCooking = (): void => {
    stopLoop();
    cooking = false;
    sim = null;
    stirring = false;
    tempEl = markerEl = chipEl = zoneNoteEl = fillEl = barEl = progEl = null;
    stirBtn = null;
    heatInput = null;
    lastZone = '';
    lastTempText = '';
    lastPct = -1;
    lastStir = null;
    lastProgText = '';
  };

  const zoneOf = (state: SoapSim, st: boolean): { key: UiKey; cls: string; icon: string; tone: string } => {
    if (state.temp < 45) return { key: 'hotplateTooCool', cls: 'cool', icon: 'thermometer', tone: 'info' };
    if (state.temp <= 60) {
      return st
        ? { key: 'hotplateOptimal', cls: 'optimal', icon: 'check', tone: 'good' }
        : { key: 'hotplateOptimalIdle', cls: 'optimal', icon: 'flame', tone: 'good' };
    }
    if (state.status === 'overheat' || state.status === 'overflow' || state.temp > 65) {
      return { key: 'hotplateOverheat', cls: 'overheat', icon: 'alert', tone: 'danger' };
    }
    return { key: 'hotplateTooHot', cls: 'hot', icon: 'alert', tone: 'warn' };
  };

  const paint = (force = false): void => {
    if (!sim || !tempEl) return;
    const tempText = `${num(sim.temp, 0)}°C`;
    if (force || tempText !== lastTempText) {
      lastTempText = tempText;
      tempEl.innerHTML = `${num(sim.temp, 0)}<small>°C</small>`;
    }
    if (markerEl) {
      const pos = Math.max(0, Math.min(100, ((sim.temp - 20) / 70) * 100));
      markerEl.style.left = `${pos.toFixed(1)}%`;
    }
    const zi = zoneOf(sim, stirring);
    const zoneSig = `${zi.key}|${zi.cls}|${zi.icon}|${zi.tone}`;
    if (chipEl && zoneNoteEl && (force || zoneSig !== lastZone)) {
      lastZone = zoneSig;
      chipEl.className = `zone-chip zone-${zi.cls === 'optimal' ? 'optimal' : zi.cls === 'cool' ? 'weak' : 'overheat'}`;
      chipEl.innerHTML = `${icon(zi.icon)} ${th(zi.key)}`;
      zoneNoteEl.className = `panel-note panel-note-${zi.tone}`;
      zoneNoteEl.innerHTML = th(zi.key);
    }
    const p = pct(sim.progress);
    if (p !== lastPct || force) {
      lastPct = p;
      if (fillEl) fillEl.style.width = `${p}%`;
      if (barEl) {
        barEl.setAttribute('aria-valuenow', String(p));
        barEl.setAttribute('aria-label', t('hotplateProgress', { pct: p }));
      }
      const progText = th('hotplateProgress', { pct: p });
      if (progEl && (force || progText !== lastProgText)) {
        lastProgText = progText;
        progEl.innerHTML = progText;
      }
    }
    if (stirBtn && (force || stirring !== lastStir)) {
      lastStir = stirring;
      stirBtn.setAttribute('aria-pressed', String(stirring));
      stirBtn.classList.toggle('btn-primary', stirring);
      stirBtn.classList.toggle('btn-secondary', !stirring);
      stirBtn.classList.toggle('is-active', stirring);
      stirBtn.innerHTML = `${icon(stirring ? 'flame' : 'sparkles')}<span>${th(stirring ? 'hotplateStirring' : 'hotplateStir')}</span>`;
    }
  };

  const frame = (ts: number): void => {
    raf = 0;
    if (stopped || !cooking || !sim) return;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    const r2 = store.state.room2;
    if (r2.breakerTripped) {
      renderAll();
      return;
    }
    sim = stepSoap(sim, r2.soapTemp, stirring, dt);
    paint();
    if (sim.status === 'overflow') {
      stopLoop();
      store.triggerIncident(10);
      return;
    }
    if (sim.status === 'done') {
      stopLoop();
      const res = store.finishSoapBatch();
      if (res.ok) {
        env.open({ kind: 'process', processId: 'saponify' });
        return;
      }
      renderAll();
      return;
    }
    if (!stopped) raf = requestAnimationFrame(frame);
  };

  const startLoop = (): void => {
    if (raf || stopped || !sim) return;
    lastTs = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const buildCooking = (): void => {
    cooking = true;
    body.dataset.html = '';
    sim = createSoapSim(store.state.room2.soapTemp);
    stirring = false;
    body.innerHTML = `
      <div class="gauge">
        <div class="gauge-top">
          <span class="gauge-value" data-el="temp"></span>
          <span class="zone-chip" data-el="chip"></span>
        </div>
        <div class="temp-scale temp-scale-soap" aria-hidden="true">
          <div class="temp-marker" data-el="marker"></div>
        </div>
        <div class="temp-scale-labels" aria-hidden="true"><span>20°</span><span>45°</span><span>60°</span><span>90°</span></div>
        <p class="panel-note" data-el="zoneNote"></p>
        <div class="progress" role="progressbar" aria-label="${escapeHtml(t('statusLabel'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-el="bar">
          <div class="progress-fill progress-forest" data-el="fill" style="width:0%"></div>
        </div>
        <p class="gauge-caption" data-el="prog"></p>
      </div>
      <div class="cook-controls">
        <label class="range-label" for="soap-heat">${th('hotplateHeat')}</label>
        <input id="soap-heat" class="range" type="range" min="20" max="90" step="1" value="${Math.round(store.state.room2.soapTemp)}" />
        <div class="range-ends" aria-hidden="true"><span>20 °C</span><span>90 °C</span></div>
        <button type="button" class="btn btn-secondary btn-stir" data-el="stir" aria-pressed="false"></button>
      </div>
      ${note(icon('info') + ' ' + th('hotplateNote'), 'plain')}
      ${panelFooter()}`;
    tempEl = body.querySelector<HTMLElement>('[data-el="temp"]');
    markerEl = body.querySelector<HTMLElement>('[data-el="marker"]');
    chipEl = body.querySelector<HTMLElement>('[data-el="chip"]');
    zoneNoteEl = body.querySelector<HTMLElement>('[data-el="zoneNote"]');
    barEl = body.querySelector<HTMLElement>('[data-el="bar"]');
    fillEl = body.querySelector<HTMLElement>('[data-el="fill"]');
    progEl = body.querySelector<HTMLElement>('[data-el="prog"]');
    stirBtn = body.querySelector<HTMLButtonElement>('[data-el="stir"]');
    heatInput = body.querySelector<HTMLInputElement>('#soap-heat');
    heatInput?.addEventListener('input', () => {
      if (!heatInput) return;
      store.setSoapTemp(Number(heatInput.value));
    });
    stirBtn?.addEventListener('click', () => {
      stirring = !stirring;
      paint(true);
    });
    paint(true);
    startLoop();
  };

  const staticHtml = (): string => {
    const r2 = store.state.room2;
    if (r2.soapDone) {
      return `
        <div class="result-banner result-good">
          <span class="result-icon" aria-hidden="true">${icon('check')}</span>
          <p>${th('hotplateDone')}</p>
        </div>
        ${note(icon('info') + ' ' + th('hotplateDoneNote'), 'plain')}
        ${panelFooter()}`;
    }
    if (r2.soapBatchFailed) {
      return `
        <div class="result-banner result-bad">
          <span class="result-icon" aria-hidden="true">${icon('alert')}</span>
          <div>
            <p class="result-title">${th('hotplateFailTitle')}</p>
            <p>${th('hotplateFailBody')}</p>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-block" data-action="retrySoap" data-focus="retrySoap">${icon('respawn')}<span>${th('hotplateRetry')}</span></button>
        ${note(icon('info') + ' ' + th('hotplateNote'), 'plain')}
        ${panelFooter()}`;
    }
    if (r2.breakerTripped) {
      return `
        <div class="result-banner result-bad">
          <span class="result-icon" aria-hidden="true">${icon('alert')}</span>
          <p>${th('hotplateTrip')}</p>
        </div>
        ${note(icon('info') + ' ' + th('hotplateNote'), 'plain')}
        ${panelFooter()}`;
    }
    if (!r2.oilWeighed || !r2.naohDissolved) {
      return `
        ${emptyState('flame', th('hotplatePrereq'))}
        <div class="premix-row">
          ${chip(icon(r2.oilWeighed ? 'check' : 'filter') + ' ' + th('hotplatePremixOil'), r2.oilWeighed ? 'good' : 'neutral')}
          ${chip(icon(r2.naohDissolved ? 'check' : 'beaker') + ' ' + th('hotplatePremixLye'), r2.naohDissolved ? 'good' : 'neutral')}
        </div>
        ${note(icon('info') + ' ' + th('hotplateNote'), 'plain')}
        ${panelFooter()}`;
    }
    return `
      <div class="premix-row">
        ${chip(icon('check') + ' ' + th('hotplatePremixOil'), 'good')}
        ${chip(icon('check') + ' ' + th('hotplatePremixLye'), 'good')}
      </div>
      <button type="button" class="btn btn-primary btn-block" data-action="mix" data-focus="mix">${icon('flame')}<span>${th('hotplateMix')}</span></button>
      ${note(icon('info') + ' ' + th('hotplateNote'), 'plain')}
      ${panelFooter()}`;
  };

  const shouldCook = (): boolean => {
    const r2 = store.state.room2;
    return (
      r2.mixed &&
      !r2.soapDone &&
      !r2.soapBatchFailed &&
      !r2.breakerTripped &&
      r2.oilWeighed &&
      r2.naohDissolved
    );
  };

  function renderAll(): void {
    if (stopped) return;
    if (shouldCook()) {
      if (!cooking) buildCooking();
      return;
    }
    if (cooking) teardownCooking();
    const html = staticHtml();
    if (body.dataset.html === html) return;
    body.dataset.html = html;
    body.innerHTML = html;
  }

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick' || event.type === 'respawn') renderAll();
  });

  onAction(body, (action) => {
    if (action === 'mix') {
      const res = store.mixForSoap();
      if (!res.ok && res.reason === 'blocked') env.toast(t('reason_blocked'), 'info');
      renderAll();
      return;
    }
    if (action === 'retrySoap') {
      const res = store.retrySoapBatch();
      if (res.ok) {
        env.toast(t('toastSoapRetry'), 'info');
        env.close();
      } else {
        renderAll();
      }
    }
  });

  renderAll();
  return () => {
    stopped = true;
    teardownCooking();
    unsub();
  };
};

// ── Hand wash & electrical panel ─────────────────────────────────────────────

const renderSink = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-sink');
  card.innerHTML = modalHead({
    icon: 'sink',
    eyebrow: escapeHtml(t('roomBadge', { n: 2 })),
    titleHtml: th('sinkTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);
  let stopped = false;

  const build = (): string => {
    const wet = store.state.room2.wetHands;
    return `
      <div class="state-banner ${wet ? 'state-warn' : 'state-good'}">
        <span class="result-icon" aria-hidden="true">${icon(wet ? 'drop' : 'check')}</span>
        <p>${th(wet ? 'sinkStatusWet' : 'sinkStatusDry')}</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn ${wet ? 'btn-secondary' : 'btn-primary'}" data-action="wash" data-focus="wash" ${wet ? 'disabled' : ''}>${icon('sink')}<span>${th('sinkWash')}</span></button>
        <button type="button" class="btn ${wet ? 'btn-primary' : 'btn-secondary'}" data-action="dry" data-focus="dry" ${wet ? '' : 'disabled'}>${icon('cloth')}<span>${th('sinkDry')}</span></button>
      </div>
      ${note(icon('info') + ' ' + th('sinkNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };
  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });
  onAction(live, (action) => {
    if (action === 'wash') {
      const res = store.washHands();
      if (res.ok) env.toast(t('toastHandsWashed'), 'info');
    } else if (action === 'dry') {
      const res = store.dryHands();
      if (res.ok) env.toast(t('toastHandsDried'), 'good');
    }
    draw();
  });
  draw();
  return () => {
    stopped = true;
    unsub();
  };
};

const renderPanel = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-station', 'modal-panel');
  card.innerHTML = modalHead({
    icon: 'bolt',
    eyebrow: escapeHtml(t('roomBadge', { n: 2 })),
    titleHtml: th('panelTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);
  let stopped = false;

  const build = (): string => {
    const r2 = store.state.room2;
    const load = panelLoad(r2.extraHeaterOn);
    const tripped = r2.breakerTripped;
    const wet = r2.wetHands;
    const pips = [0, 1, 2, 3, 4]
      .map((i) => `<span class="load-pip${i < load ? (i >= PANEL_MAX_LOAD ? ' is-over' : ' is-on') : ''}"></span>`)
      .join('');
    return `
      <div class="gauge panel-meter${tripped ? ' is-tripped' : ''}">
        <div class="gauge-top">
          <span class="gauge-value">${load}<small>/ ${PANEL_MAX_LOAD}</small></span>
          <span class="zone-chip zone-${tripped ? 'overheat' : 'optimal'}">${icon(tripped ? 'alert' : 'check')} ${th(tripped ? 'panelTripped' : 'panelOk')}</span>
        </div>
        <p class="gauge-caption">${th('panelLoad', { load })}</p>
        <div class="load-pips" aria-hidden="true">${pips}</div>
        <p class="panel-note panel-note-${tripped ? 'warn' : 'good'}">${th(tripped ? 'panelTripped' : 'panelOk')}</p>
      </div>
      <p class="hint-line">${icon('bolt')} ${th('panelDevices')}${r2.extraHeaterOn ? ` · ${th('panelExtraDone')}` : ''}</p>
      ${wet ? note(icon('alert') + ' ' + th('sinkStatusWet'), 'warn') : ''}
      <div class="btn-row-col">
        ${
          tripped
            ? `<button type="button" class="btn btn-primary btn-block" data-action="reset" data-focus="reset">${icon('respawn')}<span>${th('panelReset')}</span></button>`
            : ''
        }
        ${
          !r2.extraHeaterOn
            ? `<button type="button" class="btn btn-secondary btn-block" data-action="extra" data-focus="extra">${icon('bolt')}<span>${th('panelExtra')}</span></button>`
            : ''
        }
      </div>
      ${note(icon('info') + ' ' + th('panelNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };
  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });
  onAction(live, (action) => {
    if (action === 'reset') {
      const ok = store.resetBreaker();
      if (ok) env.toast(t('toastPanelReset'), 'good');
      draw();
      return;
    }
    if (action === 'extra') {
      if (store.state.room2.wetHands) {
        store.canTouchPanel(); // triggers incident 12 with wet hands
        return;
      }
      const res = store.addExtraLoad();
      if (res.ok) env.toast(t('panelExtraDone'), 'good');
      draw();
    }
  });
  draw();
  return () => {
    stopped = true;
    unsub();
  };
};

// ── Exports ──────────────────────────────────────────────────────────────────

export const room2PanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  filter: renderFilter,
  scale: renderScale,
  lyeBench: renderLye,
  hotplate: renderHotplate,
  sink: renderSink,
  panel: renderPanel,
};
