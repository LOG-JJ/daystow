import { useEffect } from 'react';

/**
 * Global lightweight tactile touch-ripple for TDS buttons & rows.
 * Attaches cleanly via event delegation so every button gets a soft,
 * native-feeling ink ripple at the exact tap/click coordinate.
 */
export function useTdsRipple() {
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        '.tds-cta-btn, .tds-press, .tds-list-row'
      );
      if (!target) return;
      if (target instanceof HTMLButtonElement && target.disabled) return;
      if (target.dataset.noRipple === 'true') return;

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.45;
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;

      const ripple = document.createElement('span');
      const isPrimary = target.classList.contains('tds-cta-btn');
      ripple.className = isPrimary ? 'tds-ripple tds-ripple-light' : 'tds-ripple tds-ripple-dark';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;

      target.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 520);
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);
}
