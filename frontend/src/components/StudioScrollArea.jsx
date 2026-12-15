import React, { useEffect, useRef } from 'react';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Бесшовная прокручиваемая область Mullion Studio с парящими накладными
 * полосами прокрутки (vertical + horizontal):
 * - Не отнимает ширину у таблицы (шапка .m-glass-thead и разделители строк
 *   прилегают встык к границам карточки без системного желоба).
 * - Вертикальная полоса автоматически начинается ниже sticky-шапки <thead>.
 * - Поддерживает перетаскивание ползунка (Pointer Capture) и клик по дорожке.
 * - Работает напрямую через DOM/rAF без React-ререндеров на скролле.
 */
export default function StudioScrollArea({
  children,
  className = '',
  viewportClassName = '',
  viewportStyle,
  showVertical = true,
  showHorizontal = true,
}) {
  const rootRef = useRef(null);
  const vpRef = useRef(null);
  const vTrackRef = useRef(null);
  const vThumbRef = useRef(null);
  const hTrackRef = useRef(null);
  const hThumbRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const root = rootRef.current;
    const vp = vpRef.current;
    const vTrack = vTrackRef.current;
    const vThumb = vThumbRef.current;
    const hTrack = hTrackRef.current;
    const hThumb = hThumbRef.current;
    if (!root || !vp) return undefined;

    const sync = () => {
      rafRef.current = 0;
      const clientW = vp.clientWidth;
      const clientH = vp.clientHeight;
      const scrollW = vp.scrollWidth;
      const scrollH = vp.scrollHeight;

      const maxScrollY = Math.max(0, scrollH - clientH);
      const maxScrollX = Math.max(0, scrollW - clientW);
      const hasV = showVertical && maxScrollY > 2;
      const hasH = showHorizontal && maxScrollX > 2;

      if (vTrack && vThumb) {
        if (!hasV) {
          vTrack.style.display = 'none';
        } else {
          vTrack.style.display = 'block';
          let topInset = 8;
          const thead = vp.querySelector('thead');
          if (thead) {
            const pos = window.getComputedStyle(thead).position;
            if (pos === 'sticky' || pos === 'fixed') {
              const thH = thead.getBoundingClientRect().height;
              if (thH > 0 && thH < clientH * 0.5) {
                topInset = Math.round(thH) + 8;
              }
            }
          }
          const bottomInset = hasH ? 16 : 8;
          vTrack.style.top = `${topInset}px`;
          vTrack.style.bottom = `${bottomInset}px`;

          const trackH = vTrack.clientHeight;
          if (trackH > 0) {
            const thumbH = clamp(Math.round((clientH / scrollH) * trackH), 28, Math.max(28, trackH - 4));
            const maxOffset = Math.max(0, trackH - thumbH);
            const offset = maxScrollY > 0 ? (vp.scrollTop / maxScrollY) * maxOffset : 0;
            vThumb.style.height = `${thumbH}px`;
            vThumb.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
          }
        }
      }

      if (hTrack && hThumb) {
        if (!hasH) {
          hTrack.style.display = 'none';
        } else {
          hTrack.style.display = 'block';
          const rightInset = hasV ? 16 : 10;
          hTrack.style.left = '10px';
          hTrack.style.right = `${rightInset}px`;

          const trackW = hTrack.clientWidth;
          if (trackW > 0) {
            const thumbW = clamp(Math.round((clientW / scrollW) * trackW), 32, Math.max(32, trackW - 4));
            const maxOffset = Math.max(0, trackW - thumbW);
            const offset = maxScrollX > 0 ? (vp.scrollLeft / maxScrollX) * maxOffset : 0;
            hThumb.style.width = `${thumbW}px`;
            hThumb.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;
          }
        }
      }
    };

    const scheduleSync = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(sync);
    };

    const onScroll = () => {
      root.dataset.scrolling = 'true';
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = window.setTimeout(() => {
        delete root.dataset.scrolling;
      }, 750);
      scheduleSync();
    };

    sync();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleSync) : null;
    if (ro) {
      ro.observe(vp);
      if (vp.firstElementChild) ro.observe(vp.firstElementChild);
    }

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            if (ro && vp.firstElementChild) ro.observe(vp.firstElementChild);
            scheduleSync();
          })
        : null;
    if (mo) {
      mo.observe(vp, { childList: true, subtree: true });
    }

    vp.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', scheduleSync);

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
      if (ro) ro.disconnect();
      if (mo) mo.disconnect();
      vp.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', scheduleSync);
    };
  }, [showVertical, showHorizontal]);

  const startDrag = (axis, e) => {
    const root = rootRef.current;
    const vp = vpRef.current;
    const track = axis === 'y' ? vTrackRef.current : hTrackRef.current;
    const thumb = axis === 'y' ? vThumbRef.current : hThumbRef.current;
    if (!root || !vp || !track || !thumb) return;

    e.stopPropagation();
    e.preventDefault();

    const startClient = axis === 'y' ? e.clientY : e.clientX;
    const startScroll = axis === 'y' ? vp.scrollTop : vp.scrollLeft;
    const maxScroll = axis === 'y' ? vp.scrollHeight - vp.clientHeight : vp.scrollWidth - vp.clientWidth;
    const trackSpan = axis === 'y' ? track.clientHeight : track.clientWidth;
    const thumbSpan = axis === 'y' ? thumb.offsetHeight : thumb.offsetWidth;
    const usable = Math.max(1, trackSpan - thumbSpan);

    root.dataset.dragging = axis;
    try {
      thumb.setPointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture unavailable
    }

    const onMove = (ev) => {
      const curClient = axis === 'y' ? ev.clientY : ev.clientX;
      const delta = curClient - startClient;
      const next = clamp(startScroll + (delta / usable) * maxScroll, 0, maxScroll);
      if (axis === 'y') vp.scrollTop = next;
      else vp.scrollLeft = next;
    };

    const onUp = () => {
      delete root.dataset.dragging;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleTrackClick = (axis, e) => {
    const vp = vpRef.current;
    const track = axis === 'y' ? vTrackRef.current : hTrackRef.current;
    const thumb = axis === 'y' ? vThumbRef.current : hThumbRef.current;
    if (!vp || !track || !thumb || e.target === thumb) return;

    e.preventDefault();
    const rect = track.getBoundingClientRect();
    const clickPos = axis === 'y' ? e.clientY - rect.top : e.clientX - rect.left;
    const trackSpan = axis === 'y' ? rect.height : rect.width;
    const thumbSpan = axis === 'y' ? thumb.offsetHeight : thumb.offsetWidth;
    const maxScroll = axis === 'y' ? vp.scrollHeight - vp.clientHeight : vp.scrollWidth - vp.clientWidth;
    const ratio = clamp((clickPos - thumbSpan / 2) / Math.max(1, trackSpan - thumbSpan), 0, 1);

    if (axis === 'y') {
      vp.scrollTo({ top: ratio * maxScroll, behavior: 'smooth' });
    } else {
      vp.scrollTo({ left: ratio * maxScroll, behavior: 'smooth' });
    }
  };

  return (
    <div ref={rootRef} className={`m-scroll-area relative min-w-0 ${className}`}>
      <div ref={vpRef} className={`apple-scroll ${viewportClassName}`} style={viewportStyle}>
        {children}
      </div>

      {showVertical && (
        <div
          ref={vTrackRef}
          aria-hidden="true"
          className="m-osb-track m-osb-track-y"
          style={{ display: 'none' }}
          onPointerDown={(e) => handleTrackClick('y', e)}
        >
          <div
            ref={vThumbRef}
            className="m-osb-thumb m-osb-thumb-y"
            onPointerDown={(e) => startDrag('y', e)}
          />
        </div>
      )}

      {showHorizontal && (
        <div
          ref={hTrackRef}
          aria-hidden="true"
          className="m-osb-track m-osb-track-x"
          style={{ display: 'none' }}
          onPointerDown={(e) => handleTrackClick('x', e)}
        >
          <div
            ref={hThumbRef}
            className="m-osb-thumb m-osb-thumb-x"
            onPointerDown={(e) => startDrag('x', e)}
          />
        </div>
      )}
    </div>
  );
}
