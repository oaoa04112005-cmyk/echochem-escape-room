import { escapeHtml, getI18nLang } from '../game/i18n';

export const qs = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T => {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
};

export const qsa = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

/** Format a number for the active language (Indonesian decimal comma, English dot). */
export const fmtNum = (value: number, digits = 1): string => {
  const fixed = value.toFixed(digits);
  return getI18nLang() === 'en' ? fixed : fixed.replace('.', ',');
};

export const fmtMass = (value: number, digits = 1): string => `${fmtNum(value, digits)} g`;

export const pct = (fraction: number): number => Math.round(Math.min(1, Math.max(0, fraction)) * 100);

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Bind click once per render; returns cleanup. */
export const on = <K extends keyof HTMLElementEventMap>(
  el: Element,
  type: K,
  handler: (event: HTMLElementEventMap[K]) => void,
  options?: AddEventListenerOptions,
): (() => void) => {
  el.addEventListener(type, handler as EventListener, options);
  return () => el.removeEventListener(type, handler as EventListener, options);
};

export const collectCleanup = (): { add: (fn: () => void) => void; run: () => void } => {
  const fns: Array<() => void> = [];
  return {
    add: (fn) => fns.push(fn),
    run: () => {
      for (const fn of fns.splice(0)) fn();
    },
  };
};

export const safeText = (value: string): string => escapeHtml(value);

/** Fire a callback with rAF timing, returning a cancel function. Used by live gauges. */
export const startLoop = (step: (dt: number) => void): (() => void) => {
  let raf = 0;
  let last = performance.now();
  let stopped = false;
  const frame = (now: number) => {
    if (stopped) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    step(dt);
    if (stopped) return;
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
};
