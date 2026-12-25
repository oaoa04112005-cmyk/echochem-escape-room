import {
  INCIDENTS,
  INCIDENT_LIST,
  QUIZZES,
  ROOM_META,
  SAMPLES,
  STATIONS,
  isRoomTargetDone,
} from '../game/content';
import { getStationStatus, type StationStatus } from '../game/status';
import type { Lang, RoomId, SampleId } from '../game/types';
import type { UiKey } from '../game/i18n';
import {
  closeFooter,
  createLiveRenderer,
  emptyState,
  escapeHtml,
  icon,
  modalHead,
  onAction,
  t,
  th,
  tr,
  trh,
} from './panelKit';
import { renderProcess } from './processModal';
import { getStationPanel } from './stationPanels';
import type { Modal, ModalRenderer, PanelEnv } from './types';

type Cleanup = () => void;

const roomNumber = (room: Exclude<RoomId, 'vault'>): number =>
  room === 'room1' ? 1 : room === 'room2' ? 2 : 3;

/** Active incident cards must be acknowledged with Respawn; log reviews can be dismissed. */
export const isModalDismissible = (modal: Modal): boolean =>
  !(modal.kind === 'incident' && !modal.review);

// ── Comprehension quiz (doors) ──────────────────────────────────────────────

const renderQuiz = (
  card: HTMLElement,
  env: PanelEnv,
  room: Exclude<RoomId, 'vault'>,
): Cleanup => {
  const { store } = env;
  const quiz = QUIZZES[room];
  const letters = ['A', 'B', 'C', 'D'];
  card.classList.add('modal-quiz', 'modal-station');
  card.innerHTML = modalHead({
    icon: 'door',
    eyebrow: escapeHtml(t('roomBadge', { n: roomNumber(room) })),
    titleHtml: th('quizTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  let wrong = false;
  let chosen: number | null = null;
  let solved = store.state[room].quizPassed;
  let stopped = false;

  const nextLabel = (): string => {
    if (room === 'room3') return th('quizOpenVault');
    return th('quizNextRoom', { n: room === 'room1' ? 2 : 3 });
  };

  const build = (): string => {
    const s = store.state;
    if (!isRoomTargetDone(s, room)) {
      return `${emptyState('lock', th('toastDoorLocked'))}${closeFooter()}`;
    }
    const passed = solved || s[room].quizPassed;
    const options = quiz.options
      .map((opt, i) => {
        const cls = passed
          ? i === quiz.correct
            ? ' is-correct'
            : ' is-dim'
          : wrong && chosen === i
            ? ' is-wrong'
            : '';
        const mark = passed && i === quiz.correct ? icon('check') : wrong && chosen === i ? icon('x') : '';
        return `<button type="button" class="quiz-option${cls}" data-action="answer" data-index="${i}" data-focus="opt-${i}" aria-pressed="${chosen === i}"${passed ? ' disabled' : ''}>
          <span class="quiz-letter" aria-hidden="true">${letters[i] ?? '?'}</span>
          <span class="quiz-option-text">${trh(opt)}</span>
          ${mark ? `<span class="quiz-mark" aria-hidden="true">${mark}</span>` : ''}
        </button>`;
      })
      .join('');

    return `
      <p class="quiz-question">${trh(quiz.question)}</p>
      <div class="quiz-options" role="group" aria-label="${escapeHtml(t('quizTitle'))}">${options}</div>
      ${
        passed
          ? `<div class="quiz-feedback quiz-feedback-good" role="status">
              <p class="quiz-feedback-title">${icon('check')} ${th('quizCorrect')}</p>
              <p>${trh(quiz.explanation)}</p>
            </div>
            <button type="button" class="btn btn-primary btn-block" data-action="next" data-focus="next">
              ${icon(room === 'room3' ? 'vault' : 'arrowRight')}<span>${nextLabel()}</span>
            </button>`
          : wrong
            ? `<div class="quiz-feedback quiz-feedback-warn" role="status">
                <p class="quiz-feedback-title">${icon('alert')} ${th('quizRetryHint')}</p>
                <p>${trh(quiz.hint)}</p>
              </div>`
            : ''
      }
      ${closeFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  const unsub = store.subscribe((_state, event) => {
    if (event.type === 'change' || event.type === 'lang') draw();
  });

  onAction(live, (action, el) => {
    if (action === 'answer') {
      if (solved) return;
      const idx = Number(el.getAttribute('data-index'));
      if (!Number.isInteger(idx)) return;
      const res = store.submitQuiz(room, idx);
      if (res.ok) {
        solved = true;
        wrong = false;
      } else {
        wrong = true;
        chosen = idx;
      }
      draw();
      return;
    }
    if (action === 'next') {
      const nextRoom: RoomId = room === 'room1' ? 'room2' : room === 'room2' ? 'room3' : 'vault';
      const res = store.enterRoom(nextRoom);
      if (!res.ok) {
        env.toast(t('reason_blocked'), 'info');
        draw();
      }
      // On success the store's 'room' event closes this modal.
    }
  });

  draw();
  return () => {
    stopped = true;
    unsub();
  };
};

// ── Incident card ───────────────────────────────────────────────────────────

const renderIncident = (
  card: HTMLElement,
  env: PanelEnv,
  modal: Extract<Modal, { kind: 'incident' }>,
): Cleanup => {
  const { store } = env;
  const def = INCIDENTS[modal.no];
  card.classList.add('modal-incident');
  if (!def) {
    card.innerHTML = `${modalHead({
      icon: 'alert',
      eyebrow: escapeHtml(t('incidentBadge', { n: modal.no })),
      titleHtml: escapeHtml(t('incidentLogTitle')),
    })}${closeFooter()}`;
    return () => {};
  }
  const review = !!modal.review;
  card.classList.add(review ? 'is-review' : 'is-active');
  card.innerHTML = `
    ${modalHead({
      icon: 'alert',
      eyebrow: escapeHtml(t('incidentBadge', { n: def.no })),
      titleHtml: trh(def.title),
      close: review,
    })}
    <div class="incident-body">
      ${review ? '' : `<p class="incident-alert" role="alert">${icon('alert')} <span>${th('incidentLoggedNote')}</span></p>`}
      <section class="incident-block incident-cause">
        <h3 class="incident-label">${icon('info')} <span>${th('incidentCause')}</span></h3>
        <p>${trh(def.cause)}</p>
      </section>
      <section class="incident-block incident-chem">
        <h3 class="incident-label">${icon('flask')} <span>${th('incidentChemistry')}</span></h3>
        <p>${trh(def.chemistry)}</p>
        ${def.equation ? `<p class="equation">${escapeHtml(def.equation)}</p>` : ''}
      </section>
      <section class="incident-block incident-action">
        <h3 class="incident-label">${icon('shield')} <span>${th('incidentAction')}</span></h3>
        <p>${trh(def.action)}</p>
      </section>
    </div>
    <footer class="modal-foot modal-foot-end">
      ${
        review
          ? `<button type="button" class="btn btn-secondary" data-action="back" data-focus="back">${icon('left')}<span>${th('back')}</span></button>`
          : `<button type="button" class="btn btn-danger btn-block" data-action="respawn" data-focus="respawn">${icon('respawn')}<span>${th('incidentRespawn')}</span></button>`
      }
    </footer>`;

  onAction(card, (action) => {
    if (action === 'respawn') {
      store.respawn();
      env.close();
      return;
    }
    if (action === 'back') {
      env.open({ kind: 'log' });
    }
  });
  return () => {};
};

// ── Sample Tray ─────────────────────────────────────────────────────────────

const renderTray = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const s = env.store.state;
  const entries = Object.entries(SAMPLES);
  const collected = new Set<SampleId>(s.samples);
  card.classList.add('modal-tray');
  card.innerHTML = `
    ${modalHead({
      icon: 'sample',
      eyebrow: escapeHtml(t('sampleCount', { n: s.samples.length })),
      titleHtml: th('sampleTray'),
    })}
    <p class="modal-lead">${th('sampleTrayNote')}</p>
    <div class="tray-grid">
      ${entries
        .map(([id, def]) => {
          const has = collected.has(id as SampleId);
          return `<article class="tray-card${has ? ' is-collected' : ' is-locked'}">
            <span class="tray-swatch" role="img"${has ? ` style="background:${def.swatch}"` : ''} aria-label="${escapeHtml(has ? tr(def.name) : t('sampleEmptySlot'))}"></span>
            <div class="tray-text">
              <p class="tray-name">${has ? trh(def.name) : escapeHtml(t('sampleLocked'))}</p>
              <p class="tray-desc">${has ? trh(def.desc) : escapeHtml(t('sampleEmptySlot'))}</p>
            </div>
          </article>`;
        })
        .join('')}
    </div>
    ${closeFooter()}`;
  return () => {};
};

// ── Incident Log ────────────────────────────────────────────────────────────

const renderLog = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-log');
  card.innerHTML = modalHead({
    icon: 'book',
    eyebrow: escapeHtml(t('incidentLogTitle')),
    titleHtml: th('incidentLogTitle'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  let confirmReset = false;
  let stopped = false;

  const build = (): string => {
    const s = store.state;
    const counts = new Map<number, number>();
    for (const rec of s.incidents) counts.set(rec.incident, (counts.get(rec.incident) ?? 0) + 1);
    const distinct = counts.size;
    const cards = INCIDENT_LIST.map((def) => {
      const count = counts.get(def.no) ?? 0;
      if (!count) {
        return `<div class="log-card is-locked">
          <div class="log-card-top"><span class="log-no">#${def.no}</span><span class="log-lock" aria-hidden="true">${icon('lock')}</span></div>
          <p class="log-name">${escapeHtml(t('incidentLogLocked'))}</p>
        </div>`;
      }
      return `<button type="button" class="log-card is-open" data-action="open" data-no="${def.no}" data-focus="log-${def.no}">
        <span class="log-card-top"><span class="log-no">#${def.no}</span><span class="log-times">${escapeHtml(t('incidentLogTimes', { n: count }))}</span></span>
        <span class="log-name">${trh(def.title)}</span>
        <span class="log-arrow" aria-hidden="true">${icon('arrowRight')}</span>
      </button>`;
    }).join('');

    return `
      <p class="modal-lead">${th('incidentLogSubtitle')}</p>
      <div class="log-meter">
        <span class="chip chip-info">${icon('book')} ${escapeHtml(t('incidentCount', { n: distinct }))}</span>
        ${distinct > 0 ? '' : `<span class="chip chip-good">${icon('shield')} ${escapeHtml(t('incidentLogEmpty'))}</span>`}
      </div>
      <div class="log-grid">${cards}</div>
      ${distinct ? `<p class="hint-line">${icon('info')} ${th('incidentLogHint')}</p>` : ''}
      ${
        s.incidents.length
          ? `<button type="button" class="btn ${confirmReset ? 'btn-danger' : 'btn-secondary'} btn-block" data-action="reset" data-focus="reset">${icon(confirmReset ? 'alert' : 'respawn')}<span>${th(confirmReset ? 'incidentLogResetConfirm' : 'incidentLogReset')}</span></button>`
          : ''
      }
      ${closeFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  onAction(live, (action, el) => {
    if (action === 'open') {
      const no = Number(el.getAttribute('data-no'));
      if (Number.isInteger(no)) env.open({ kind: 'incident', no, review: true });
      return;
    }
    if (action === 'reset') {
      if (!confirmReset) {
        confirmReset = true;
        draw();
        return;
      }
      confirmReset = false;
      store.clearIncidents();
      env.toast(t('incidentLogResetDone'), 'info');
      draw();
    }
  });

  draw();
  return () => {
    stopped = true;
  };
};

// ── Menu ────────────────────────────────────────────────────────────────────

const renderMenu = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  card.classList.add('modal-menu');
  card.innerHTML = modalHead({
    icon: 'menu',
    eyebrow: escapeHtml(t('appTitle')),
    titleHtml: th('menu'),
  });
  const live = document.createElement('div');
  live.className = 'panel-live';
  card.append(live);

  let confirmRestart = false;
  let stopped = false;

  const langs: Array<{ id: Lang; key: UiKey }> = [
    { id: 'id', key: 'langId' },
    { id: 'en', key: 'langEn' },
    { id: 'both', key: 'langBoth' },
  ];

  const build = (): string => {
    const current = store.state.lang;
    return `
      <section class="menu-section">
        <h3 class="menu-heading">${icon('globe')} <span>${th('menuLanguage')}</span></h3>
        <div class="segmented segmented-3" role="group" aria-label="${escapeHtml(t('languageLabel'))}">
          ${langs
            .map(
              (l) =>
                `<button type="button" class="seg-btn${current === l.id ? ' is-active' : ''}" data-action="lang" data-lang="${l.id}" data-focus="lang-${l.id}" aria-pressed="${current === l.id}">${th(l.key)}</button>`,
            )
            .join('')}
        </div>
        <p class="hint-line">${icon('info')} ${th('langSwitchNote')}</p>
      </section>
      <section class="menu-section">
        <button type="button" class="menu-link" data-action="help" data-focus="help">
          ${icon('book')}<span>${th('menuHelp')}</span><span class="menu-link-arrow" aria-hidden="true">${icon('arrowRight')}</span>
        </button>
        <button type="button" class="btn ${confirmRestart ? 'btn-danger' : 'btn-secondary'} btn-block" data-action="restart" data-focus="restart">
          ${icon(confirmRestart ? 'alert' : 'respawn')}<span>${th(confirmRestart ? 'menuRestartConfirm' : 'menuRestart')}</span>
        </button>
        <p class="hint-line">${icon('info')} ${th('menuRestartNote')}</p>
      </section>
      <section class="menu-section menu-info">
        <h3 class="menu-heading">${icon('shield')} <span>${th('menuPrivacyTitle')}</span></h3>
        <p class="menu-copy">${th('menuPrivacyBody')}</p>
        <h3 class="menu-heading">${icon('leaf')} <span>${th('menuDisclaimerTitle')}</span></h3>
        <p class="menu-copy">${th('menuDisclaimerBody')}</p>
      </section>
      ${closeFooter()}`;
  };

  const renderer = createLiveRenderer(live, build);
  const draw = (): void => {
    if (!stopped) renderer.draw();
  };

  onAction(live, (action, el) => {
    if (action === 'lang') {
      const lang = el.getAttribute('data-lang');
      if (lang === 'id' || lang === 'en' || lang === 'both') store.setLang(lang);
      return;
    }
    if (action === 'help') {
      env.open({ kind: 'help' });
      return;
    }
    if (action === 'restart') {
      if (!confirmRestart) {
        confirmRestart = true;
        draw();
        return;
      }
      confirmRestart = false;
      env.close();
      store.restart();
    }
  });

  draw();
  return () => {
    stopped = true;
  };
};

// ── Help ────────────────────────────────────────────────────────────────────

const renderHelp = (card: HTMLElement): Cleanup => {
  card.classList.add('modal-help');
  card.innerHTML = `
    ${modalHead({
      icon: 'book',
      eyebrow: escapeHtml(t('appTitle')),
      titleHtml: th('menuHelp'),
    })}
    <div class="help-grid">
      <section class="help-card">
        <span class="help-icon" aria-hidden="true">${icon('touch')}</span>
        <h3>${th('helpTouchTitle')}</h3>
        <p>${th('helpTouchBody')}</p>
      </section>
      <section class="help-card">
        <span class="help-icon" aria-hidden="true">${icon('keyboard')}</span>
        <h3>${th('helpKeysTitle')}</h3>
        <p>${th('helpKeysBody')}</p>
      </section>
      <section class="help-card">
        <span class="help-icon" aria-hidden="true">${icon('route')}</span>
        <h3>${th('helpFlowTitle')}</h3>
        <p>${th('helpFlowBody')}</p>
      </section>
    </div>
    ${closeFooter()}`;
  return () => {};
};

// ── Station directory ───────────────────────────────────────────────────────

const STATION_STATUS_KEY: Record<StationStatus, UiKey> = {
  done: 'statusDone',
  next: 'statusNext',
  available: 'statusAvailable',
  locked: 'statusLocked',
  alert: 'statusAlert',
};

const STATION_STATUS_ICON: Record<StationStatus, string> = {
  done: 'check',
  next: 'arrowRight',
  available: 'info',
  locked: 'lock',
  alert: 'alert',
};

const renderStations = (card: HTMLElement, env: PanelEnv): Cleanup => {
  const { store } = env;
  const s = store.state;
  card.classList.add('modal-stations');
  const room = s.room;
  card.innerHTML = modalHead({
    icon: 'stations',
    eyebrow: trh(ROOM_META[room].title),
    titleHtml: th('stationListTitle'),
  });
  const stations = STATIONS[room];
  const body = stations.length
    ? `<p class="hint-line">${icon('info')} ${th('stationListHint')}</p>
       <div class="station-list">
         ${stations
           .map((st) => {
             const stStatus = getStationStatus(s, st.id);
             return `<button type="button" class="station-row is-${stStatus}" data-action="go" data-station="${st.id}" data-focus="st-${st.id}">
               <span class="station-row-icon" aria-hidden="true">${icon(st.icon)}</span>
               <span class="station-row-name">${trh(st.label)}</span>
               <span class="station-status station-status-${stStatus}">${icon(STATION_STATUS_ICON[stStatus])}<span>${th(STATION_STATUS_KEY[stStatus])}</span></span>
             </button>`;
           })
           .join('')}
       </div>
       ${closeFooter()}`
    : `${emptyState('vault', th('vaultTitle'))}${closeFooter()}`;
  card.insertAdjacentHTML('beforeend', body);

  onAction(card, (action, el) => {
    if (action !== 'go') return;
    const id = el.getAttribute('data-station');
    if (id) env.approachStation(id);
  });
  return () => {};
};

// ── Professor Mizou chat ────────────────────────────────────────────────────

const renderChat = (card: HTMLElement, env: PanelEnv): Cleanup => {
  card.classList.add('modal-chat');
  card.innerHTML = `
    ${modalHead({
      icon: 'tutor',
      eyebrow: escapeHtml(t('tutorRole')),
      titleHtml: th('tutorName'),
    })}
    <div class="chat-root" data-chat-root></div>`;
  const root = card.querySelector<HTMLElement>('[data-chat-root]');
  return root ? env.chat.mount(root) : () => {};
};

// ── Dispatcher ──────────────────────────────────────────────────────────────

export const renderModal = (card: HTMLElement, env: PanelEnv, modal: Modal): Cleanup => {
  switch (modal.kind) {
    case 'station': {
      const renderer = getStationPanel(modal.stationId);
      if (renderer) return renderer(card, env);
      env.close();
      return () => {};
    }
    case 'quiz':
      return renderQuiz(card, env, modal.room);
    case 'chat':
      return renderChat(card, env);
    case 'tray':
      return renderTray(card, env);
    case 'log':
      return renderLog(card, env);
    case 'incident':
      return renderIncident(card, env, modal);
    case 'menu':
      return renderMenu(card, env);
    case 'help':
      return renderHelp(card);
    case 'stations':
      return renderStations(card, env);
    case 'process':
      return renderProcess(card, env, modal.processId);
  }
};

export type { ModalRenderer };
