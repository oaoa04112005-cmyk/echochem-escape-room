import { PANEL_MAX_LOAD, createSoapSim, panelLoad, stepSoap, type SoapSim } from '../game/chem';
import type { UiKey } from '../game/i18n';
import { bindDrag, dropTargetAt } from './gestureKit';
import {
  chip,
  createLiveRenderer,
  emptyState,
  escapeHtml,
  icon,
  modalHead,
  note,
  num,
  onAction,
  panelFooter,
  pct,
  t,
  th,
} from './panelKit';
import type { PanelEnv } from './types';
import './panelsRoom2B.css';

type Cleanup = () => void;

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
  let stirring = false; // persistent toggle (button / keyboard / tap)
  let gestureStir = false; // true while a pointer gesture is active inside the pot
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
  let stageEl: HTMLElement | null = null;
  let potEl: HTMLElement | null = null;

  let lastZone = '';
  let lastTempText = '';
  let lastPct = -1;
  let lastStir: boolean | null = null;
  let lastProgText = '';
  let lastHeat = -1;
  let lastPotZone = '';
  let lastPotStir: boolean | null = null;

  const activeStir = (): boolean => stirring || gestureStir;

  const stopLoop = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const teardownCooking = (): void => {
    stopLoop();
    cooking = false;
    sim = null;
    stirring = false;
    gestureStir = false;
    tempEl = markerEl = chipEl = zoneNoteEl = fillEl = barEl = progEl = null;
    stirBtn = null;
    stageEl = null;
    potEl = null;
    lastZone = '';
    lastTempText = '';
    lastPct = -1;
    lastStir = null;
    lastProgText = '';
    lastHeat = -1;
    lastPotZone = '';
    lastPotStir = null;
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
    const st = activeStir();
    const zi = zoneOf(sim, st);
    const zoneSig = `${zi.key}|${zi.cls}|${zi.icon}|${zi.tone}`;
    if (chipEl && zoneNoteEl && (force || zoneSig !== lastZone)) {
      lastZone = zoneSig;
      chipEl.className = `zone-chip zone-${zi.cls === 'optimal' ? 'optimal' : zi.cls === 'cool' ? 'weak' : 'overheat'}`;
      chipEl.innerHTML = `${icon(zi.icon)} ${th(zi.key)}`;
      zoneNoteEl.className = `panel-note panel-note-${zi.tone}`;
      zoneNoteEl.innerHTML = th(zi.key);
    }
    if (stageEl && potEl) {
      const heat = Math.max(0, Math.min(1, (sim.temp - 20) / 70));
      if (force || Math.abs(heat - lastHeat) >= 0.01) {
        lastHeat = heat;
        stageEl.style.setProperty('--hp-heat', heat.toFixed(2));
      }
      if (force || zi.cls !== lastPotZone || st !== lastPotStir) {
        lastPotZone = zi.cls;
        lastPotStir = st;
        stageEl.dataset.zone = zi.cls;
        stageEl.classList.toggle('is-stirring', st);
        potEl.setAttribute('aria-label', t(st ? 'hotplateStirring' : 'hotplateStir'));
      }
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
    if (stirBtn && (force || st !== lastStir)) {
      lastStir = st;
      stirBtn.setAttribute('aria-pressed', String(st));
      stirBtn.classList.toggle('btn-primary', st);
      stirBtn.classList.toggle('btn-secondary', !st);
      stirBtn.classList.toggle('is-active', st);
      stirBtn.innerHTML = `${icon(st ? 'flame' : 'sparkles')}<span>${th(st ? 'hotplateStirring' : 'hotplateStir')}</span>`;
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
    sim = stepSoap(sim, r2.soapTemp, activeStir(), dt);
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
    gestureStir = false;
    body.innerHTML = `
      <div class="hp-stage" data-el="stage" data-zone="idle">
        <div class="hp-steam" aria-hidden="true"><i></i><i></i><i></i></div>
        <button type="button" class="hp-pot" data-el="pot" data-action="stir" aria-label="${escapeHtml(t('hotplateStir'))}">
          <span class="hp-pot-liquid" aria-hidden="true"></span>
          <span class="hp-pot-bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        </button>
        <div class="hp-coil" aria-hidden="true"></div>
      </div>
      <p class="hint-line">${icon('info')} ${th('ixHotplateHint')}</p>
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
        <input id="soap-heat" class="range hp-heat" type="range" min="20" max="90" step="1" value="${Math.round(store.state.room2.soapTemp)}" />
        <div class="range-ends" aria-hidden="true"><span>20 °C</span><span>90 °C</span></div>
        <button type="button" class="btn btn-secondary btn-stir" data-el="stir" data-action="stir" aria-pressed="false"></button>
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
    stageEl = body.querySelector<HTMLElement>('[data-el="stage"]');
    potEl = body.querySelector<HTMLElement>('[data-el="pot"]');
    lastHeat = -1;
    lastPotZone = '';
    lastPotStir = null;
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
      <div class="hp-mix">
        <div class="hp-mix-items">
          <span class="hp-ingredient hp-ing-oil" data-drag="oil" aria-hidden="true"><span class="hp-ing-drop"></span>${th('hotplatePremixOil')}</span>
          <span class="hp-ingredient hp-ing-lye" data-drag="lye" aria-hidden="true"><span class="hp-ing-drop hp-ing-drop-lye"></span>${th('hotplatePremixLye')}</span>
        </div>
        <button type="button" class="hp-mix-pot" data-drop="pot" data-action="mix" data-focus="mix" aria-label="${escapeHtml(t('hotplateMix'))}">
          <span class="hp-mix-pot-body" aria-hidden="true"><span class="hp-mix-liquid"></span></span>
          <span class="hp-mix-label">${icon('flame')}<span>${th('hotplateMix')}</span></span>
        </button>
      </div>
      ${note(icon('info') + ' ' + th('hotplateNote'), 'plain')}
      ${panelFooter()}`;
  };

  const doMix = (): void => {
    const res = store.mixForSoap();
    if (!res.ok && res.reason === 'blocked') env.toast(t('reason_blocked'), 'info');
    renderAll();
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

  const onHeatInput = (event: Event): void => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.id === 'soap-heat') {
      store.setSoapTemp(Number(target.value));
    }
  };
  body.addEventListener('input', onHeatInput);

  onAction(body, (action) => {
    if (action === 'stir') {
      if (!cooking || !sim) return;
      stirring = !stirring;
      paint(true);
      return;
    }
    if (action === 'mix') {
      doMix();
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

  const stopFns: Cleanup[] = [
    // Hold & scrub inside the pot to stir; the stir button toggles the same flag for keyboard/tap.
    bindDrag(body, '[data-el="pot"]', {
      threshold: 4,
      onStart: () => {
        if (!cooking || !sim) return;
        gestureStir = true;
        paint(true);
      },
      onEnd: () => {
        if (!gestureStir) return;
        gestureStir = false;
        paint(true);
      },
    }),
    // Drag an ingredient onto the pot to mix (tap on the pot is the accessible fallback).
    bindDrag(body, '[data-drag]', {
      threshold: 6,
      onStart: () => body.classList.add('is-mixing-drag'),
      onMove: (info) => {
        body.classList.toggle('is-over-pot', !!dropTargetAt(info.event, '[data-drop="pot"]'));
      },
      onEnd: (info) => {
        body.classList.remove('is-mixing-drag', 'is-over-pot');
        if (info.cancelled || !info.moved || !dropTargetAt(info.event, '[data-drop="pot"]')) return;
        doMix();
      },
    }),
  ];

  renderAll();
  return () => {
    stopped = true;
    teardownCooking();
    unsub();
    body.removeEventListener('input', onHeatInput);
    for (const fn of stopFns) fn();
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
      <div class="sk-scene ${wet ? 'is-wet' : 'is-dry'}">
        <svg class="sk-faucet" viewBox="0 0 120 60" aria-hidden="true" focusable="false">
          <path d="M20 2 V18 Q20 30 34 30 H50 Q60 30 60 42 V50" fill="none" stroke="#46645b" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="8" y="14" width="26" height="8" rx="4" fill="#d99a2b"/>
        </svg>
        <span class="sk-stream" aria-hidden="true"></span>
        <span class="sk-basin" aria-hidden="true"></span>
        <button type="button" class="sk-hands" data-gesture="wash" data-action="wash" aria-label="${escapeHtml(t('sinkWash'))}" ${wet ? 'disabled' : ''}>
          <span class="sk-bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          <span class="sk-hand sk-hand-a" aria-hidden="true"></span>
          <span class="sk-hand sk-hand-b" aria-hidden="true"></span>
        </button>
        <button type="button" class="sk-cloth" data-gesture="dry" data-action="dry" aria-label="${escapeHtml(t('sinkDry'))}" ${wet ? '' : 'disabled'}>
          <span class="sk-cloth-fold" aria-hidden="true"></span>
        </button>
      </div>
      <p class="hint-line">${icon('info')} ${th('ixSinkHint')}</p>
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
  const scene = (): HTMLElement | null => live.querySelector<HTMLElement>('.sk-scene');

  const doWash = (): void => {
    const res = store.washHands();
    if (res.ok) env.toast(t('toastHandsWashed'), 'info');
    draw();
  };
  const doDry = (): void => {
    const res = store.dryHands();
    if (res.ok) env.toast(t('toastHandsDried'), 'good');
    draw();
  };

  const stopFns: Cleanup[] = [
    // Rub/swipe across the hands under the tap to wash.
    bindDrag(live, '[data-gesture="wash"]', {
      threshold: 6,
      onStart: () => scene()?.classList.add('is-washing'),
      onEnd: (info) => {
        scene()?.classList.remove('is-washing');
        if (info.cancelled || !info.moved || info.distance < 24) return;
        if (!store.state.room2.wetHands) doWash();
      },
    }),
    // Drag/swipe the cloth over the hands to dry.
    bindDrag(live, '[data-gesture="dry"]', {
      threshold: 6,
      onStart: () => scene()?.classList.add('is-drying'),
      onMove: (info) => {
        info.el.style.transform = `translate(${info.dx}px, ${info.dy}px) rotate(${Math.max(-16, Math.min(16, info.dx * 0.35))}deg)`;
      },
      onEnd: (info) => {
        info.el.style.transform = '';
        scene()?.classList.remove('is-drying');
        if (info.cancelled || !info.moved || info.distance < 24) return;
        if (store.state.room2.wetHands) doDry();
      },
    }),
  ];

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });
  onAction(live, (action) => {
    if (action === 'wash') doWash();
    else if (action === 'dry') doDry();
  });
  draw();
  return () => {
    stopped = true;
    unsub();
    for (const fn of stopFns) fn();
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
    const extraOn = r2.extraHeaterOn;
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
      <p class="hint-line">${icon('bolt')} ${th('ixPanelHint')}</p>
      <div class="bp-box${tripped ? ' is-tripped' : ''}">
        <div class="bp-grid">
          <div class="bp-slot bp-slot-main">
            <button type="button" class="bp-lever bp-lever-main${tripped ? ' is-off' : ' is-on'}" role="switch" aria-checked="${tripped ? 'false' : 'true'}" aria-label="${escapeHtml(t(tripped ? 'panelReset' : 'panelOk'))}" data-breaker="main" data-action="reset" ${tripped ? '' : 'disabled'}>
              <span class="bp-groove" aria-hidden="true"></span>
              <span class="bp-knob" aria-hidden="true"></span>
            </button>
            <span class="bp-slot-label${tripped ? ' is-off' : ''}">${th(tripped ? 'panelReset' : 'panelOk')}</span>
          </div>
          <div class="bp-slot">
            <button type="button" class="bp-lever bp-lever-extra${extraOn ? ' is-on' : ' is-off'}" role="switch" aria-checked="${extraOn ? 'true' : 'false'}" aria-label="${escapeHtml(t(extraOn ? 'panelExtraDone' : 'panelExtra'))}" data-breaker="extra" data-action="extra" ${extraOn ? 'disabled' : ''}>
              <span class="bp-groove" aria-hidden="true"></span>
              <span class="bp-knob" aria-hidden="true"></span>
            </button>
            <span class="bp-slot-label${extraOn ? '' : ' is-off'}">${th(extraOn ? 'panelExtraDone' : 'panelExtra')}</span>
          </div>
        </div>
      </div>
      <p class="hint-line">${icon('bolt')} ${th('panelDevices')}${extraOn ? ` · ${th('panelExtraDone')}` : ''}</p>
      ${wet ? note(icon('alert') + ' ' + th('sinkStatusWet'), 'warn') : ''}
      ${note(icon('info') + ' ' + th('panelNote'), 'plain')}
      ${panelFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const doReset = (): void => {
    const ok = store.resetBreaker();
    if (ok) env.toast(t('toastPanelReset'), 'good');
    draw();
  };
  const doExtra = (): void => {
    if (store.state.room2.wetHands) {
      store.canTouchPanel(); // triggers incident 12 with wet hands
      return;
    }
    const res = store.addExtraLoad();
    if (res.ok) env.toast(t('panelExtraDone'), 'good');
    draw();
  };
  const flip = (el: HTMLElement): void => {
    const kind = el.getAttribute('data-breaker');
    if (kind === 'main') doReset();
    else if (kind === 'extra') doExtra();
  };

  const stopFns: Cleanup[] = [
    // Drag a breaker lever upwards to flip it; a plain tap/click also flips via onAction.
    bindDrag(live, '[data-breaker]', {
      axis: 'y',
      threshold: 5,
      onStart: (info) => info.el.classList.add('is-pulling'),
      onMove: (info) => {
        info.el.style.setProperty('--pull', `${Math.max(-34, Math.min(10, info.dy))}px`);
      },
      onEnd: (info) => {
        info.el.classList.remove('is-pulling');
        info.el.style.removeProperty('--pull');
        if (info.cancelled || !info.moved || info.dy > -16) return;
        flip(info.el);
      },
    }),
  ];

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });
  onAction(live, (action) => {
    if (action === 'reset') doReset();
    else if (action === 'extra') doExtra();
  });
  draw();
  return () => {
    stopped = true;
    unsub();
    for (const fn of stopFns) fn();
  };
};

export const room2ExtraPanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  hotplate: renderHotplate,
  sink: renderSink,
  panel: renderPanel,
};
