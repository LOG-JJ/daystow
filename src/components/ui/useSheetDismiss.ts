import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';

const DRAG_SLOP = 6;
const DISMISS_DISTANCE = 96;
const FLICK_DISTANCE = 32;
const FLICK_VELOCITY = 0.65;
const DISMISS_FALLBACK_MS = 250;

export function useSheetDismiss(open: boolean, onClose: () => void, disabled = false) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const [closing, setClosing] = useState(false);

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    if (!open) setClosing(false);
  }, [open]);

  const dismiss = useCallback(() => {
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (disabled || closing || !backdrop || !panel) return;
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && panel.contains(focused)) focused.blur();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onCloseRef.current();
      return;
    }

    // The calendar is centered on larger screens, so its exit can travel farther than its height.
    const distance = backdrop.clientHeight - panel.offsetTop;
    backdrop.style.setProperty('--sheet-exit-offset', `${Math.max(panel.offsetHeight, distance)}px`);
    setClosing(true);
  }, [closing, disabled]);

  useEffect(() => {
    if (!open || !closing) return;
    const panel = panelRef.current;
    const finish = () => {
      cleanup();
      setClosing(false);
      onCloseRef.current();
    };
    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.target === panel && event.propertyName === 'translate') finish();
    };
    panel?.addEventListener('transitionend', handleTransitionEnd);
    const timeout = window.setTimeout(finish, DISMISS_FALLBACK_MS);
    const cleanup = () => {
      panel?.removeEventListener('transitionend', handleTransitionEnd);
      window.clearTimeout(timeout);
    };
    return cleanup;
  }, [open, closing]);

  useEffect(() => {
    const backdrop = backdropRef.current;
    const panel = panelRef.current;
    if (!open || disabled || closing || !backdrop || !panel) return;

    let gesture: { x: number; y: number; height: number; lastY: number; lastTime: number; velocity: number } | null = null;

    const resetDrag = () => {
      gesture = null;
      delete backdrop.dataset.dragging;
      backdrop.style.removeProperty('--sheet-drag-offset');
      backdrop.style.removeProperty('--sheet-scrim-opacity');
    };

    const startDrag = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        resetDrag();
        return;
      }
      const target = event.target;
      if (!(target instanceof Element) || target.closest('.tds-backdrop') !== backdrop) return;
      if (target.closest('input, textarea, select, [contenteditable]')) return;
      // Let a swipe that starts inside scrolled content finish as a native scroll.
      const scroll = target.closest('.tds-scroll');
      if (scroll && panel.contains(scroll) && scroll.scrollTop > 1) return;
      const { clientX, clientY } = event.touches[0];
      gesture = { x: clientX, y: clientY, height: panel.offsetHeight, lastY: clientY, lastTime: event.timeStamp, velocity: 0 };
    };

    const moveDrag = (event: TouchEvent) => {
      if (!gesture) return;
      const touch = event.touches[0];
      const distance = touch.clientY - gesture.y;
      if (!event.cancelable) {
        resetDrag();
        return;
      }
      if (backdrop.dataset.dragging === undefined) {
        const horizontal = Math.abs(touch.clientX - gesture.x);
        if (Math.max(Math.abs(distance), horizontal) < DRAG_SLOP) return;
        if (distance <= horizontal) {
          gesture = null;
          return;
        }
        backdrop.dataset.dragging = '';
      }

      event.preventDefault();
      const elapsed = event.timeStamp - gesture.lastTime;
      if (elapsed > 0) gesture.velocity = (touch.clientY - gesture.lastY) / elapsed;
      gesture.lastY = touch.clientY;
      gesture.lastTime = event.timeStamp;
      const offset = Math.max(0, distance);
      backdrop.style.setProperty('--sheet-drag-offset', `${offset}px`);
      backdrop.style.setProperty('--sheet-scrim-opacity', String(Math.max(0, 1 - offset / gesture.height)));
    };

    const endDrag = (event: TouchEvent) => {
      if (!gesture || backdrop.dataset.dragging === undefined) return resetDrag();
      const distance = event.changedTouches[0].clientY - gesture.y;
      const flick = event.timeStamp - gesture.lastTime < 80 && gesture.velocity >= FLICK_VELOCITY;
      if (distance >= DISMISS_DISTANCE || (distance >= FLICK_DISTANCE && flick)) {
        delete backdrop.dataset.dragging;
        dismiss();
      } else {
        resetDrag();
      }
    };

    panel.addEventListener('touchstart', startDrag, { passive: true });
    // Cancel the browser pan only after the gesture has been recognized as a downward drag.
    panel.addEventListener('touchmove', moveDrag, { passive: false });
    panel.addEventListener('touchend', endDrag);
    panel.addEventListener('touchcancel', resetDrag);
    return () => {
      if (backdrop.dataset.dragging !== undefined) resetDrag();
      panel.removeEventListener('touchstart', startDrag);
      panel.removeEventListener('touchmove', moveDrag);
      panel.removeEventListener('touchend', endDrag);
      panel.removeEventListener('touchcancel', resetDrag);
    };
  }, [open, disabled, closing, dismiss]);

  return {
    backdropProps: {
      ref: backdropRef,
      'data-closing': closing || undefined,
      onClick: (event: MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) dismiss();
      }
    },
    panelProps: { ref: panelRef, inert: closing },
    closing,
    dismiss
  };
}
