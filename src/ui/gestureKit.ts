/** Pointer/touch direct-manipulation helpers shared by station panels. */

export interface DragInfo {
  el: HTMLElement;
  event: PointerEvent;
  dx: number;
  dy: number;
  distance: number;
  /** Position along the drag axis inside el's box at pointerdown, clamped 0..1. */
  progress: number;
  moved: boolean;
}

export type SwipeDir = 'left' | 'right' | 'up' | 'down';

export interface DragOptions {
  axis?: 'x' | 'y';
  /** Movement in px before a pointer gesture counts as a drag (default 6). */
  threshold?: number;
  onStart?: (info: DragInfo) => void;
  onMove?: (info: DragInfo) => void;
  onEnd?: (info: DragInfo & { cancelled: boolean }) => void;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** True when the click was produced by keyboard activation (Enter/Space), not a pointer tap. */
export const isKeyboardClick = (event: Event): boolean => event instanceof MouseEvent && event.detail === 0;

/** Topmost drop target under the pointer, ignoring the element being dragged. */
export const targetAt = (info: DragInfo, selector: string): HTMLElement | null => {
  const prev = info.el.style.pointerEvents;
  info.el.style.pointerEvents = 'none';
  try {
    return dropTargetAt(info.event, selector);
  } finally {
    info.el.style.pointerEvents = prev;
  }
};

/** Topmost element under the pointer matching a selector (for drag-to-target drops). */
export const dropTargetAt = (event: PointerEvent, selector: string): HTMLElement | null => {
  const target = document.elementFromPoint(event.clientX, event.clientY);
  return target instanceof Element ? target.closest<HTMLElement>(selector) : null;
};

/**
 * Delegated pointer drag for elements inside `root` matching `selector`.
 * Works with mouse, pen and touch; a drag suppresses the trailing click so
 * the same element can still be a regular tap/keyboard button.
 */
export const bindDrag = (root: HTMLElement, selector: string, options: DragOptions): (() => void) => {
  const axis = options.axis ?? 'x';
  const threshold = options.threshold ?? 6;

  interface Active {
    pointerId: number;
    el: HTMLElement;
    startX: number;
    startY: number;
    rect: DOMRect;
    moved: boolean;
  }
  let active: Active | null = null;
  let suppressEl: HTMLElement | null = null;
  let suppressUntil = 0;

  const makeInfo = (event: PointerEvent, a: Active): DragInfo => {
    const dx = event.clientX - a.startX;
    const dy = event.clientY - a.startY;
    const progress =
      axis === 'x'
        ? clamp01((event.clientX - a.rect.left) / Math.max(1, a.rect.width))
        : clamp01((event.clientY - a.rect.top) / Math.max(1, a.rect.height));
    return {
      el: a.el,
      event,
      dx,
      dy,
      distance: Math.hypot(dx, dy),
      progress,
      moved: a.moved,
    };
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (active) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (!event.isPrimary) return;
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
    if (!target || !root.contains(target)) return;
    if (target.hasAttribute('disabled') || target.getAttribute('aria-disabled') === 'true') return;

    active = {
      pointerId: event.pointerId,
      el: target,
      startX: event.clientX,
      startY: event.clientY,
      rect: target.getBoundingClientRect(),
      moved: false,
    };
    target.classList.add('ix-grabbed');
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture is best-effort */
    }
    options.onStart?.(makeInfo(event, active));
  };

  const onPointerMove = (event: PointerEvent): void => {
    const a = active;
    if (!a || event.pointerId !== a.pointerId) return;
    if (!a.moved) {
      const distance = Math.hypot(event.clientX - a.startX, event.clientY - a.startY);
      if (distance >= threshold) {
        a.moved = true;
        a.el.classList.add('ix-dragging');
        if (event.cancelable) event.preventDefault();
      }
    }
    options.onMove?.(makeInfo(event, a));
  };

  const finish = (event: PointerEvent, cancelled: boolean): void => {
    const a = active;
    if (!a || event.pointerId !== a.pointerId) return;
    active = null;
    try {
      a.el.releasePointerCapture(event.pointerId);
    } catch {
      /* pointer capture is best-effort */
    }
    a.el.classList.remove('ix-grabbed', 'ix-dragging');
    if (a.moved) {
      suppressEl = a.el;
      suppressUntil = performance.now() + 120;
    }
    options.onEnd?.({ ...makeInfo(event, a), cancelled });
  };

  const onPointerUp = (event: PointerEvent): void => finish(event, false);
  const onPointerCancel = (event: PointerEvent): void => finish(event, true);
  const onClickCapture = (event: MouseEvent): void => {
    if (performance.now() > suppressUntil || !suppressEl) return;
    if (event.target instanceof Node && suppressEl.contains(event.target)) {
      suppressEl = null;
      event.stopPropagation();
      event.preventDefault();
    }
  };

  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('click', onClickCapture, true);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);

  return () => {
    active = null;
    root.removeEventListener('pointerdown', onPointerDown);
    root.removeEventListener('click', onClickCapture, true);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
  };
};

/**
 * Delegated swipe gesture: fires once per finished gesture past `minDistance`.
 * Good for cutting, stirring, wiping and other short flicks.
 */
export const bindSwipe = (
  root: HTMLElement,
  selector: string,
  onSwipe: (info: DragInfo & { direction: SwipeDir }) => void,
  options: { minDistance?: number; horizontalOnly?: boolean } = {},
): (() => void) => {
  const minDistance = options.minDistance ?? 28;
  return bindDrag(root, selector, {
    axis: 'x',
    threshold: 4,
    onEnd: (info) => {
      if (info.cancelled || !info.moved) return;
      const horizontal = Math.abs(info.dx) >= Math.abs(info.dy);
      if (options.horizontalOnly && !horizontal) return;
      if (info.distance < minDistance) return;
      const direction: SwipeDir = horizontal ? (info.dx < 0 ? 'left' : 'right') : info.dy < 0 ? 'up' : 'down';
      onSwipe({ ...info, direction });
    },
  });
};
