/**
 * Mullion Spotlight Border Glow Tracker
 * Отслеживает положение курсора через requestAnimationFrame и мягко подсвечивает
 * металлическую кромку ближайших карточек (.apple-card, .apple-kpi-card) в точке указателя.
 */

const PROXIMITY_PX = 240;

export function initSpotlightTracker() {
  if (typeof window === 'undefined') return () => {};
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const finePointer = window.matchMedia?.('(pointer: fine)')?.matches ?? true;
  if (reducedMotion || !finePointer) return () => {};

  let rafId = null;
  let lastX = -9999;
  let lastY = -9999;
  const activeEls = new Set();

  const clearAll = () => {
    activeEls.forEach((el) => {
      el.style.setProperty('--m-spot-alpha', '0');
    });
    activeEls.clear();
  };

  const update = () => {
    rafId = null;
    const cards = document.querySelectorAll('.apple-card, .apple-kpi-card');
    const nextActive = new Set();

    for (let i = 0; i < cards.length; i++) {
      const el = cards[i];
      // Пропускаем скрытые вкладки
      if (el.offsetParent === null) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const nearX = lastX >= rect.left - PROXIMITY_PX && lastX <= rect.right + PROXIMITY_PX;
      const nearY = lastY >= rect.top - PROXIMITY_PX && lastY <= rect.bottom + PROXIMITY_PX;

      if (nearX && nearY) {
        const localX = lastX - rect.left;
        const localY = lastY - rect.top;
        el.style.setProperty('--m-mx', `${localX.toFixed(1)}px`);
        el.style.setProperty('--m-my', `${localY.toFixed(1)}px`);
        el.style.setProperty('--m-spot-alpha', '1');
        nextActive.add(el);
      }
    }

    activeEls.forEach((el) => {
      if (!nextActive.has(el)) {
        el.style.setProperty('--m-spot-alpha', '0');
      }
    });

    activeEls.clear();
    nextActive.forEach((el) => activeEls.add(el));
  };

  const onPointerMove = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    lastX = e.clientX;
    lastY = e.clientY;
    if (rafId === null) {
      rafId = window.requestAnimationFrame(update);
    }
  };

  const onPointerLeave = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearAll();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('mouseleave', onPointerLeave, { passive: true });
  window.addEventListener('blur', onPointerLeave, { passive: true });

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('mouseleave', onPointerLeave);
    window.removeEventListener('blur', onPointerLeave);
    clearAll();
  };
}
