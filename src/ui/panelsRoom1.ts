import { INDICATOR_STYLE, createBoilSim, isNeutral, stepBoil, type BoilSim, type HeatLevel } from '../game/chem';
import type { IndicatorKey } from '../game/types';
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
  progressBar,
  restoreFocusKey,
  section,
  t,
  th,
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

  const zoneMarker = (temp: number): number => {
    const min = 25;
    const max = 110;
    return Math.max(0, Math.min(100, ((temp - min) / (max - min)) * 100));
  };

  const build = (): string => {
    const r1 = store.state.room1;
    if (r1.extractReady || finished) {
      return `
        <div class="result-banner result-good">
          <span class="result-icon" aria-hidden="true">${icon('check')}</span>
          <p>${th('stoveReady')}</p>
        </div>
        <button type="button" class="btn btn-secondary btn-block" data-action="touch" data-focus="touch">${icon('thermometer')}<span>${th('stoveTouch')}</span></button>
        ${note(icon('info') + ' ' + th('stoveNote'), 'plain')}
        ${panelFooter()}`;
    }
    if (!r1.potHasCabbage) {
      const canAdd = store.state.hand === 'choppedCabbage';
      return `
        ${emptyState('flame', th('stoveEmpty'))}
        ${
          canAdd
            ? `<button type="button" class="btn btn-primary btn-block" data-action="add" data-focus="add">${icon('cabbage')}<span>${th('stoveAddCabbage')}</span></button>`
            : ''
        }
        ${note(icon('info') + ' ' + th('stoveNote'), 'plain')}
        ${panelFooter()}`;
    }

    const temp = sim.temp;
    const zone: keyof typeof BOIL_ZONE_KEY | 'boilover' =
      sim.status === 'done' ? 'optimal' : sim.status;
    const zoneKey = zone === 'boilover' ? 'stoveZoneOver' : BOIL_ZONE_KEY[zone];
    const zoneTone = zone === 'boilover' ? 'warn' : BOIL_TONE[zone];
    const hot = zone === 'overheat' || zone === 'boilover';

    return `
      ${section(
        `<span class="section-title-row">${icon('thermometer')} <span>${escapeHtml(t('stoveHeat'))}</span></span>`,
        `
        <div class="gauge">
          <div class="gauge-top">
            <span class="gauge-value" aria-hidden="true">${num(temp, 0)}<small>°C</small></span>
            <span class="zone-chip zone-${zone}">${icon(zone === 'optimal' ? 'check' : hot ? 'alert' : 'info')} ${th(zoneKey)}</span>
          </div>
          <div class="temp-scale" aria-hidden="true">
            <div class="temp-marker" style="left:${zoneMarker(temp).toFixed(1)}%"></div>
          </div>
          <div class="temp-scale-labels" aria-hidden="true">
            <span>25°</span><span>75°</span><span>85°</span><span>100°</span>
          </div>
          <p class="panel-note panel-note-${zoneTone}">${th(zoneKey)}</p>
          ${progressBar(sim.progress, t('stoveProgress', { pct: pct(sim.progress) }), hot ? 'coral' : 'forest')}
          <p class="gauge-caption">${th('stoveProgress', { pct: pct(sim.progress) })}</p>
        </div>
        <div class="segmented segmented-4" role="group" aria-label="${escapeHtml(t('stoveHeat'))}">
          ${(['off', 'low', 'medium', 'high'] as const)
            .map((level) => {
              const labelKey =
                level === 'off'
                  ? 'stoveOff'
                  : level === 'low'
                    ? 'stoveLow'
                    : level === 'medium'
                      ? 'stoveMedium'
                      : 'stoveHigh';
              const active = heat === level;
              return `<button type="button" class="seg-btn${active ? ' is-active' : ''}${level === 'high' ? ' seg-risky' : ''}" data-action="heat" data-level="${level}" data-focus="heat-${level}" aria-pressed="${active}">
                ${icon(level === 'off' ? 'x' : 'flame')}<span>${th(labelKey)}</span>
              </button>`;
            })
            .join('')}
        </div>`,
      )}
      ${section(
        `<span class="section-title-row">${icon('thermometer')} <span>${escapeHtml(t('statusLabel'))}</span></span>`,
        `<button type="button" class="btn btn-secondary btn-block" data-action="touch" data-focus="touch">${icon('thermometer')}<span>${th('stoveTouch')}</span></button>`,
      )}
      ${note(icon('info') + ' ' + th('stoveNote'), 'plain')}
      ${panelFooter()}`;
  };

  const draw = (force = false): void => {
    if (stopped) return;
    const html = build();
    if (!force && html === live.dataset.html) return;
    const key = activeFocusKey(live);
    live.dataset.html = html;
    live.innerHTML = html;
    restoreFocusKey(live, key);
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
      draw();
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
        draw();
        env.open({ kind: 'process', processId: 'boil' });
        return;
      }
      // Extremely unlikely (rounded boundary): resume from just under completion.
      sim = { ...sim, status: 'optimal', progress: 0.98 };
    }
    draw();
    if (!stopped) raf = requestAnimationFrame(frame);
  };

  const startLoop = (): void => {
    if (stopped || raf || finished) return;
    const r1 = store.state.room1;
    if (!r1.potHasCabbage || r1.extractReady) return;
    lastTs = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type !== 'change' && event.type !== 'tick') return;
    if (store.state.room1.extractReady) finished = true;
    draw();
  });

  onAction(live, (action, el) => {
    if (action === 'add') {
      const res = store.putCabbageInPot();
      if (res.ok) {
        env.toast(t('toastCabbageInPot'), 'good');
        sim = createBoilSim(store.state.room1.potTemp);
        heat = 'off';
        startLoop();
      } else if (res.reason) {
        env.toast(t(`reason_${res.reason}`), 'info');
      }
      return;
    }
    if (action === 'heat') {
      const level = el.getAttribute('data-level');
      if (level === 'off' || level === 'low' || level === 'medium' || level === 'high') {
        heat = level;
        if (level !== 'off') startLoop();
        draw(true);
      }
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

  draw(true);
  startLoop();

  return () => {
    stopped = true;
    stopLoop();
    unsub();
  };
};

// ── Waste bench ──────────────────────────────────────────────────────────────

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

  const build = (): string => {
    const r1 = store.state.room1;
    if (!r1.extractReady) {
      return `${emptyState('flask', th('wasteNeedExtract'))}${panelFooter()}`;
    }
    if (r1.wasteDisposed) {
      return `
        <div class="result-banner result-good">
          <span class="result-icon" aria-hidden="true">${icon('check')}</span>
          <p>${th('wasteDisposed')}</p>
        </div>
        ${formulaChip(icon('sparkles') + escapeHtml(t('wasteEq')))}
        ${panelFooter()}`;
    }
    const key = r1.indicatorColorKey;
    const applied = r1.indicatorApplied && key !== null;
    const liquid = applied && key ? INDICATOR_STYLE[key].liquid : '#EDE4D2';
    const neutral = isNeutral(r1.ph);
    const phText = applied ? t('wastePh', { ph: num(r1.ph, 1) }) : t('wastePhHidden');
    const statusTone = neutral ? 'good' : r1.ph < 6.5 ? 'info' : 'warn';
    const statusText = neutral ? th('wasteInRange') : r1.ph < 6.5 ? th('wasteOutAcid') : th('wasteOutBase');

    return `
      <div class="beaker-stage">
        <div class="lab-beaker" aria-hidden="true">
          <div class="lab-beaker-liquid" style="background:${liquid}"></div>
          <div class="lab-beaker-shine"></div>
        </div>
        <div class="beaker-readout">
          <p class="ph-value">${escapeHtml(phText)}</p>
          ${
            applied && key
              ? `<p class="beaker-color"><span class="beaker-color-cap">${th('indicatorColorCaption')}</span> ${th(INDICATOR_LABEL_KEY[key])}</p>`
              : `<p class="beaker-color">${th('wasteIndicatorHint')}</p>`
          }
        </div>
      </div>
      ${
        !applied
          ? `<button type="button" class="btn btn-primary btn-block" data-action="apply" data-focus="apply">${icon('drop')}<span>${th('wasteApply')}</span></button>
             ${note(icon('info') + ' ' + th('wasteIndicatorHint'), 'plain')}`
          : `
            ${note(icon(neutral ? 'check' : 'info') + ' ' + statusText, statusTone)}
            <div class="drop-row">
              <button type="button" class="btn btn-secondary" data-action="naoh" data-focus="naoh">${icon('drop')}<span>${th('wasteAddNaoh')}</span></button>
              <button type="button" class="btn btn-secondary" data-action="hcl" data-focus="hcl">${icon('drop')}<span>${th('wasteAddHcl')}</span></button>
            </div>
            <p class="hint-line">${icon('info')} ${th('wasteDropHint')} <strong class="inline-strong">${th('wasteTarget')}</strong></p>
            <button type="button" class="btn ${neutral ? 'btn-primary' : 'btn-secondary'} btn-block" data-action="dispose" data-focus="dispose">${icon('sink')}<span>${th('wasteDispose')}</span></button>
          `
      }
      ${formulaChip(icon('sparkles') + escapeHtml(t('wasteEq')))}
      ${
        applied
          ? `<div class="risk-box">
              <p class="risk-title">${icon('alert')} ${th('riskyChoices')}</p>
              <button type="button" class="btn btn-danger-ghost btn-block" data-action="taste" data-focus="taste">${icon('alert')}<span>${th('wasteTaste')}</span></button>
            </div>`
          : ''
      }
      ${panelFooter()}`;
  };

  const draw = (): void => {
    const html = build();
    const key = activeFocusKey(live);
    live.innerHTML = html;
    restoreFocusKey(live, key);
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });

  onAction(live, (action) => {
    if (action === 'apply') {
      const res = store.applyIndicator();
      draw();
      if (res.ok) env.open({ kind: 'process', processId: 'indicator' });
      return;
    }
    if (action === 'naoh' || action === 'hcl') {
      const wasNeutralized = store.state.room1.neutralized;
      const res = store.addNeutraliserDrop(action);
      draw();
      if (res.ok && !wasNeutralized && store.state.room1.neutralized) {
        env.open({ kind: 'process', processId: 'neutralize' });
      }
      return;
    }
    if (action === 'dispose') {
      const res = store.disposeWaste();
      if (res.ok) {
        env.open({ kind: 'process', processId: 'dispose' });
        return;
      }
      draw();
      return;
    }
    if (action === 'taste') {
      store.tasteWaste();
    }
  });

  draw();
  return () => unsub();
};

// ── Exports ──────────────────────────────────────────────────────────────────

export const room1PanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  stove: renderStove,
  waste: renderWaste,
};
