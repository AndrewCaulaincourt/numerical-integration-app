import { useEffect, useRef, useState } from 'react';

/**
 * Динамически ограничивает высоту левой sticky-панели оставшейся видимой высотой окна
 * (начиная с брейкпоинта lg >= 1024px), чтобы при наведении на панель её можно было
 * сразу прокрутить до нижних кнопок вычисления без прокрутки всей правой части страницы.
 */
export function useViewportSidebarMaxHeight(stickyTopPx = 84, bottomGapPx = 16, depKey = null) {
  const asideRef = useRef(null);
  const [maxHeight, setMaxHeight] = useState(null);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth < 1024) {
        setMaxHeight(null);
        return;
      }
      const el = asideRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const top = Math.max(stickyTopPx, rect.top);
      const avail = Math.max(360, Math.floor(window.innerHeight - top - bottomGapPx));
      setMaxHeight((prev) => (prev === avail ? prev : avail));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });

    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && asideRef.current) {
      ro = new ResizeObserver(update);
      ro.observe(asideRef.current);
    }

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      if (ro) ro.disconnect();
    };
  }, [stickyTopPx, bottomGapPx, depKey]);

  return { asideRef, maxHeight };
}
