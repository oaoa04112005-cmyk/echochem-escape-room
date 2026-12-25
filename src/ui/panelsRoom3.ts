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
import type { PanelEnv } from './types';

type Cleanup = () => void;

// ── Fume hood ────────────────────────────────────────────────────────────────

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

  const sashes = [
    { id: 'open', key: 'hoodSashOpen' },
    { id: 'working', key: 'hoodSashWorking' },
    { id: 'closed', key: 'hoodSashClosed' },
  ] as const;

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
    return `
      <div class="hood-demo sash-${r3.sash} ${r3.ventilationOn ? 'vent-on' : 'vent-off'}" aria-hidden="true">
        <div class="hood-demo-frame">
          <div class="hood-demo-canopy">
            <span class="hood-fan">${icon('hood')}</span>
            <span class="hood-led"></span>
          </div>
          <div class="hood-demo-chamber">
            <div class="hood-demo-flask">${icon('flask')}</div>
            <div class="hood-demo-sash"></div>
            <div class="hood-demo-base"></div>
          </div>
        </div>
      </div>
      <p class="panel-note panel-note-${statusTone}">${icon(good ? 'check' : working ? 'info' : 'alert')} ${th(statusKey)}</p>
      <div class="control-row">
        <div class="control-info">
          <span class="control-label">${escapeHtml(t('hoodVent'))}</span>
          <span class="chip chip-${r3.ventilationOn ? 'good' : 'neutral'}">${th(r3.ventilationOn ? 'hoodVentOn' : 'hoodVentOff')}</span>
        </div>
        <button type="button" class="btn ${r3.ventilationOn ? 'btn-secondary' : 'btn-primary'}" data-action="vent" data-focus="vent">${icon('hood')}<span>${th(r3.ventilationOn ? 'hoodVentToggleOff' : 'hoodVentToggleOn')}</span></button>
      </div>
      <div class="control-block">
        <span class="control-label">${escapeHtml(t('hoodSash'))}</span>
        <div class="segmented segmented-3" role="group" aria-label="${escapeHtml(t('hoodSash'))}">
          ${sashes
            .map(
              (s) =>
                `<button type="button" class="seg-btn${r3.sash === s.id ? ' is-active' : ''}" data-action="sash" data-sash="${s.id}" data-focus="sash-${s.id}" aria-pressed="${r3.sash === s.id}">${th(s.key)}</button>`,
            )
            .join('')}
        </div>
      </div>
      ${note(icon('alert') + ' ' + th('hoodNote'), 'warn')}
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
    if (action === 'vent') {
      const wasGood = isGood();
      store.setHood({ ventilationOn: !store.state.room3.ventilationOn });
      if (!wasGood && isGood()) {
        env.open({ kind: 'process', processId: 'hood' });
        return;
      }
      draw();
      return;
    }
    if (action === 'sash') {
      const sash = el.getAttribute('data-sash');
      if (sash !== 'open' && sash !== 'working' && sash !== 'closed') return;
      const wasGood = isGood();
      store.setHood({ sash });
      if (!wasGood && isGood()) {
        env.open({ kind: 'process', processId: 'hood' });
        return;
      }
      draw();
    }
  });

  draw();
  return () => {
    stopped = true;
    unsub();
  };
};

// ── Cleaner bottle shelf ─────────────────────────────────────────────────────

const BOTTLE_CARDS = [
  { cls: 'bleach', code: 'NaOCl', nameKey: 'bottlesBleachName', chemKey: 'bottlesBleachChem', warnKey: 'bottlesBleachWarn' },
  { cls: 'acid', code: 'HCl', nameKey: 'bottlesAcidName', chemKey: 'bottlesAcidChem', warnKey: 'bottlesAcidWarn' },
  { cls: 'leftover', code: '?', nameKey: 'bottlesLeftoverName', chemKey: 'bottlesLeftoverChem', warnKey: 'bottlesLeftoverWarn' },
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

  const build = (): string => {
    const read = store.state.room3.labelsRead;
    const shelf = BOTTLE_CARDS.map(
      (b) => `
        <div class="bottle-card bottle-${b.cls}">
          <div class="bottle-fig" aria-hidden="true"><span class="bottle-cap"></span><span class="bottle-body">${read ? b.code : '?'}</span></div>
          <div class="bottle-text">
            ${
              read
                ? `<p class="bottle-name">${th(b.nameKey)}</p><p class="bottle-chem">${th(b.chemKey)}</p><p class="bottle-warn">${icon('alert')} ${th(b.warnKey)}</p>`
                : `<p class="bottle-name">${th('bottlesUnknown')}</p>`
            }
          </div>
        </div>`,
    ).join('');
    return `
      <div class="bottle-shelf">${shelf}</div>
      ${
        read
          ? `<p class="done-chip">${icon('check')} ${th('bottlesReadDone')}</p>`
          : `<button type="button" class="btn btn-primary btn-block" data-action="read" data-focus="read">${icon('book')}<span>${th('bottlesRead')}</span></button>`
      }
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
  onAction(live, (action) => {
    if (action === 'read') {
      const res = store.readLabels();
      if (res.ok) {
        env.open({ kind: 'process', processId: 'read-labels' });
        return;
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

// ── Separate storage ─────────────────────────────────────────────────────────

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

  const build = (): string => {
    const r3 = store.state.room3;
    if (!r3.labelsRead) {
      return `${emptyState('cabinet', th('storageNeedLabels'))}${panelFooter()}`;
    }
    return `
      <div class="rack-grid">
        <section class="rack-card rack-bleach">
          <p class="rack-code">NaOCl</p>
          <h3 class="rack-title">${th('storageRackA')}</h3>
          ${
            r3.bleachStored
              ? `<p class="done-chip">${icon('check')} ${th('storageStored')}</p>`
              : `<button type="button" class="btn btn-primary btn-block" data-action="bleach" data-focus="bleach">${icon('cabinet')}<span>${th('storageStoreBleach')}</span></button>`
          }
        </section>
        <section class="rack-card rack-acid">
          <p class="rack-code">HCl</p>
          <h3 class="rack-title">${th('storageRackB')}</h3>
          ${
            r3.acidStored
              ? `<p class="done-chip">${icon('check')} ${th('storageStored')}</p>`
              : `<button type="button" class="btn btn-primary btn-block" data-action="acid" data-focus="acid">${icon('cabinet')}<span>${th('storageStoreAcid')}</span></button>`
          }
        </section>
      </div>
      ${note(icon('info') + ' ' + th('storageNote'), 'plain')}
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
    if (action === 'bleach' || action === 'acid') {
      const bothBefore = store.state.room3.bleachStored && store.state.room3.acidStored;
      const res = store.storeBottle(action);
      if (res.ok) {
        const bothNow = store.state.room3.bleachStored && store.state.room3.acidStored;
        if (bothNow && !bothBefore) {
          env.open({ kind: 'process', processId: 'store-bottles' });
          return;
        }
        env.toast(t('toastBottleStored'), 'good');
      }
      draw();
    }
  });
  draw();
  return () => {
    stopped = true;
    unsub();
  };
};

// ── Labelling bench ──────────────────────────────────────────────────────────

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
      <div class="label-card">
        <span class="label-tag-icon" aria-hidden="true">${icon('tag')}</span>
        <div>
          <p class="label-q">${th('labelNote')}</p>
          <p class="label-desc">${th('labelWhat')}</p>
        </div>
      </div>
      <p class="hint-line">${icon('tag')} ${th('labelDo')}</p>
      <button type="button" class="btn btn-primary btn-block" data-action="safe" data-focus="safe">${icon('tag')}<span>${th('labelSafe')}</span></button>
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
  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'tick') draw();
  });
  onAction(live, (action) => {
    if (action === 'safe') {
      const res = store.labelLeftover(true);
      if (res.ok) {
        env.open({ kind: 'process', processId: 'label-leftover' });
        return;
      }
      draw();
      return;
    }
    if (action === 'unsafe') {
      store.labelLeftover(false);
    }
  });
  draw();
  return () => {
    stopped = true;
    unsub();
  };
};

// ── Mixing bench ─────────────────────────────────────────────────────────────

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

  live.innerHTML = `
    <p class="panel-note panel-note-info">${icon('flask')} ${th('mixIntro')}</p>
    <div class="mix-stage" aria-hidden="true">
      <div class="mix-bottle bottle-bleach"><span class="bottle-cap"></span><span class="bottle-body">NaOCl</span></div>
      <span class="mix-plus">+</span>
      <div class="mix-bottle bottle-acid"><span class="bottle-cap"></span><span class="bottle-body">HCl</span></div>
      <span class="mix-arrow">${icon('arrowRight')}</span>
      <div class="lab-beaker lab-beaker-sm"><div class="lab-beaker-liquid" style="background:#D9E6E2"></div><div class="lab-beaker-shine"></div></div>
    </div>
    ${note(icon('alert') + ' ' + th('mixWarning'), 'warn')}
    <button type="button" class="btn btn-danger btn-block" data-action="mix" data-focus="mix">${icon('alert')}<span>${th('mixBtn')}</span></button>
    ${note(icon('info') + ' ' + th('mixNote'), 'plain')}
    ${panelFooter()}`;

  onAction(live, (action) => {
    if (action === 'mix') store.mixChemicals();
  });

  return () => {};
};

// ── Exports ──────────────────────────────────────────────────────────────────

export const room3PanelRenderers: Record<string, (card: HTMLElement, env: PanelEnv) => Cleanup> = {
  hood: renderHood,
  bottles: renderBottles,
  storage: renderStorage,
  labelStation: renderLabel,
  mixBench: renderMix,
};
