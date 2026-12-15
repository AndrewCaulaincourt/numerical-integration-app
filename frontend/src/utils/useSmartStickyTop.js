import { useEffect, useRef, useState } from 'react';

/**
 * Вычисляет CSS `top` для `lg:sticky` боковой панели без обрезания и внутреннего скролла.
 *
 * - Если карточка помещается в высоту окна: `top = defaultTopPx` (84px, классический sticky).
 * - Если карточка выше окна: `top = window.innerHeight - cardHeight - bottomGapPx` (< 84px),
 *   поэтому при лёгкой прокрутке страницы вниз кнопка расчёта внизу панели сразу входит в экран
 *   и остаётся закреплённой у нижнего края, пока пользователь листает правую область.
 */
export function useSmartStickyTop(defaultTopPx = 84, bottomGapPx = 20, depKey = null) {
  const stickyRef = useRef(null);
  const [stickyTop, setStickyTop] = useState(defaultTopPx);

  useEffect(() => {
    const update = () => {
      if (typeof window === 'undefined' || window.innerWidth < 1024) {
        setStickyTop(defaultTopPx);
        return;
      }
      const el = stickyRef.current;
      if (!el) return;
      const cardHeight = el.getBoundingClientRect().height;
      if (!cardHeight) return;
      const computed = Math.min(defaultTopPx, Math.floor(window.innerHeight - cardHeight - bottomGapPx));
      setStickyTop((prev) => (prev === computed ? prev : computed));
    };

    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (ro && stickyRef.current) ro.observe(stickyRef.current);
    window.addEventListener('resize', update);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [defaultTopPx, bottomGapPx, depKey]);

  return { stickyRef, stickyTop };
}
