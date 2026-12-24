import { escapeHtml, t, th, tr, trh, getI18nLang, type UiKey } from '../game/i18n';
import type { Loc } from '../game/types';
import { icon } from './icons';
import { fmtMass, fmtNum, pct } from './dom';

export { escapeHtml, t, th, tr, trh, icon, fmtMass, fmtNum, pct };

const REASON_KEYS: ReadonlySet<string> = new Set([
  'hand_full',
  'need_cabbage',
  'need_chopped',
  'need_extract',
  'need_coat',
  'need_cloth',
  'need_gloves',
  'need_oil',
  'need_tared',
  'need_oil_first',
  'need_locked',
  'already_done',
  'blocked',
]);

/** Localized explanation for an ActionResult reason. */
export const reasonText = (reason: string): string =>
  REASON_KEYS.has(reason) ? t(`reason_${reason}` as UiKey) : t('reason_blocked');

/** Localized number using the active language's decimal separator. */
export const num = (value: number, digits = 1): string => {
  if (getI18nLang() === 'en') return value.toFixed(digits);
  return value.toFixed(digits).replace('.', ',');
};

export const mass = (value: number, digits = 1): string => `${num(value, digits)} g`;

export const modalHead = (opts: {
  icon: string;
  eyebrow?: string;
  titleHtml: string;
  close?: boolean;
}): string => `
  <header class="modal-head">
    <div class="modal-head-main">
      <span class="modal-icon" aria-hidden="true">${icon(opts.icon)}</span>
      <div class="modal-headings">
        ${opts.eyebrow ? `<p class="eyebrow">${opts.eyebrow}</p>` : ''}
        <h2 class="modal-title" id="modal-title">${opts.titleHtml}</h2>
      </div>
    </div>
    ${
      opts.close === false
        ? ''
        : `<button type="button" class="icon-btn modal-close" data-close aria-label="${escapeHtml(t('close'))}">${icon('x')}</button>`
    }
  </header>`;

export const note = (html: string, tone: 'plain' | 'info' | 'warn' | 'good' = 'plain'): string =>
  `<p class="panel-note panel-note-${tone}">${html}</p>`;

export const chip = (html: string, tone: 'neutral' | 'good' | 'warn' | 'danger' | 'info' = 'neutral'): string =>
  `<span class="chip chip-${tone}">${html}</span>`;

export const emptyState = (iconName: string, html: string): string => `
  <div class="empty-state">
    <span class="empty-icon" aria-hidden="true">${icon(iconName)}</span>
    <p>${html}</p>
  </div>`;

export const formulaChip = (text: string): string => `<p class="formula-chip">${icon('sparkles')}<span>${text}</span></p>`;

export const progressBar = (fraction: number, label: string, tone: 'forest' | 'amber' | 'coral' = 'forest'): string => {
  const p = pct(fraction);
  return `
    <div class="progress" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}">
      <div class="progress-fill progress-${tone}" style="width:${p}%"></div>
    </div>`;
};

export const activeFocusKey = (root: HTMLElement): string | null => {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !root.contains(active)) return null;
  return active.getAttribute('data-focus') ?? active.getAttribute('data-action');
};

export const restoreFocusKey = (root: HTMLElement, key: string | null): void => {
  if (!key) return;
  const target =
    root.querySelector<HTMLElement>(`[data-focus="${key}"]`) ??
    root.querySelector<HTMLElement>(`[data-action="${key}"]`);
  target?.focus({ preventScroll: true });
};

export interface LiveRenderer {
  /** Rebuilds the subtree only when the generated HTML changed; keeps keyboard focus. */
  draw: (force?: boolean) => void;
}

export const createLiveRenderer = (root: HTMLElement, build: () => string): LiveRenderer => {
  let last: string | null = null;
  return {
    draw: (force = false) => {
      const html = build();
      if (!force && html === last) return;
      const key = activeFocusKey(root);
      last = html;
      root.innerHTML = html;
      restoreFocusKey(root, key);
    },
  };
};

/** Delegated click helper: matches `[data-action]` inside a container. */
export const onAction = (root: HTMLElement, handler: (action: string, el: HTMLElement, event: Event) => void): void => {
  root.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const el = target.closest<HTMLElement>('[data-action]');
    if (!el || !root.contains(el) || el.hasAttribute('disabled')) return;
    const action = el.getAttribute('data-action');
    if (action) handler(action, el, event);
  });
};

/** Delegated input/change helper for form controls tagged with `data-field`. */
export const onField = (
  root: HTMLElement,
  type: 'input' | 'change',
  handler: (field: string, el: HTMLInputElement | HTMLSelectElement, event: Event) => void,
): void => {
  root.addEventListener(type, (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLSelectElement)) return;
    const field = target.getAttribute('data-field');
    if (field) handler(field, target, event);
  });
};

/** Shared footer for station panels: quiet note plus a Close button. */
export const closeFooter = (): string => `
  <footer class="modal-foot modal-foot-end">
    <button type="button" class="btn btn-secondary" data-close>${th('close')}</button>
  </footer>`;

/** Shared footer for station panels: quiet "close" action plus optional note. */
export const panelFooter = (html = ''): string => `
  <footer class="modal-foot panel-foot">
    <div class="panel-foot-note">${html}</div>
    <button type="button" class="btn btn-secondary" data-close>${th('close')}</button>
  </footer>`;

/** Helper to render a titled section inside a panel. */
export const section = (titleHtml: string, bodyHtml: string, tone: '' | 'danger' | 'calm' = ''): string => `
  <section class="panel-section${tone ? ` panel-section-${tone}` : ''}">
    ${titleHtml ? `<h3 class="panel-section-title">${titleHtml}</h3>` : ''}
    ${bodyHtml}
  </section>`;

export const locAttr = (pair: Loc): string => escapeHtml(tr(pair));
