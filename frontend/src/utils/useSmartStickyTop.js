import { useEffect, useRef } from 'react';

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

/**
 * Двунаправленный умный `sticky` для левой боковой панели (без обрезания,
 * без внутреннего скролла и без скроллбаров).
 *
 * Поведение на десктопе (≥ 1024px):
 * - Если карточка помещается в экран: классический `top = defaultTopPx` (84px).
 * - Если карточка выше экрана:
 *   • При прокрутке ВНИЗ панель едет вместе со страницей ровно до появления кнопки
 *     «Рассчитать» у нижнего края экрана (`bottomGapPx`) и фиксируется там.
 *   • При прокрутке ВВЕРХ (из любого места страницы!) панель сразу едет обратно
 *     вместе со страницей до появления своей шапки под верхним меню (`defaultTopPx`)
 *     и фиксируется там.
 *
 * Управляет `el.style.top` напрямую без React-ререндеров на скролле.
 */
export function useSmartStickyTop(defaultTopPx = 84, bottomGapPx = 20, depKey = null) {
  const stickyRef = useRef(null);
  const pinnedTopRef = useRef(defaultTopPx);

  useEffect(() => {
    const el = stickyRef.current;
    if (!el || typeof window === 'undefined') return undefined;

    let lastScrollY = window.scrollY;
    let minTop = defaultTopPx;

    const recalcBounds = () => {
      if (window.innerWidth < 1024) {
        el.style.top = '';
        pinnedTopRef.current = defaultTopPx;
        minTop = defaultTopPx;
        return;
      }
      const cardHeight = el.getBoundingClientRect().height;
      if (!cardHeight) return;
      minTop = Math.min(defaultTopPx, window.innerHeight - cardHeight - bottomGapPx);
      pinnedTopRef.current = clamp(pinnedTopRef.current, minTop, defaultTopPx);
      el.style.top = `${pinnedTopRef.current}px`;
    };

    const onScroll = () => {
      const scrollY = window.scrollY;
      const deltaY = scrollY - lastScrollY;
      lastScrollY = scrollY;

      if (window.innerWidth < 1024) return;
      if (minTop >= defaultTopPx - 0.5) {
        if (pinnedTopRef.current !== defaultTopPx) {
          pinnedTopRef.current = defaultTopPx;
          el.style.top = `${defaultTopPx}px`;
        }
        return;
      }

      const rect = el.getBoundingClientRect();

      // Если карточка ещё не доехала до верхнего порога sticky (самый верх страницы)
      if (rect.top > defaultTopPx + 2) {
        if (pinnedTopRef.current !== defaultTopPx) {
          pinnedTopRef.current = defaultTopPx;
          el.style.top = `${defaultTopPx}px`;
        }
        return;
      }

      // Если карточку подталкивает вверх нижняя граница родительской сетки (самый низ страницы)
      if (rect.top < pinnedTopRef.current - 2) {
        if (pinnedTopRef.current !== minTop) {
          pinnedTopRef.current = minTop;
          el.style.top = `${minTop}px`;
        }
        return;
      }

      const nextTop = clamp(pinnedTopRef.current - deltaY, minTop, defaultTopPx);
      if (Math.abs(nextTop - pinnedTopRef.current) > 0.1) {
        pinnedTopRef.current = nextTop;
        el.style.top = `${nextTop}px`;
      }
    };

    recalcBounds();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recalcBounds) : null;
    if (ro) ro.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', recalcBounds);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', recalcBounds);
    };
  }, [defaultTopPx, bottomGapPx, depKey]);

  return { stickyRef };
}
