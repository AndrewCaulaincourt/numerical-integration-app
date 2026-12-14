import React, { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { playTick } from '../utils/studioAudio';

/**
 * Универсальный сегментированный переключатель Mullion с плавно скользящей
 * металлической плашкой и верхней оптической акцентной подсветкой.
 */
export default function SlidingSegmented({
  options,
  value,
  onChange,
  size = 'md', // 'sm' | 'md'
  fullWidth = false,
  className = '',
  ariaLabel,
}) {
  const containerRef = useRef(null);
  const btnRefs = useRef({});
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });

  const measure = () => {
    const activeBtn = btnRefs.current[String(value)];
    if (!containerRef.current || !activeBtn) return;
    setPill({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const heightCls = size === 'sm' ? 'h-[2rem]' : 'h-[2.3rem]';
  const padCls = size === 'sm' ? 'px-2.5 text-xs' : 'px-3.5 text-xs sm:text-sm';

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`apple-segmented relative ${fullWidth ? 'flex w-full' : 'inline-flex shrink-0'} items-center p-[3px] select-none overflow-hidden ${heightCls} ${className}`}
    >
      {/* Оптическое свечение под плашкой */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 bottom-0"
        style={{
          transform: `translate3d(${pill.left}px, 0, 0)`,
          width: pill.width ? `${pill.width}px` : 0,
          opacity: pill.ready ? 1 : 0,
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(var(--m-accent-rgb), 0.22) 0%, transparent 72%)',
          transition: pill.ready
            ? 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1), width 240ms cubic-bezier(0.16, 1, 0.3, 1)'
            : 'none',
        }}
      />

      {/* Скользящая металлическая плашка */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-[3px] bottom-[3px] rounded-[9px]"
        style={{
          transform: `translate3d(${pill.left}px, 0, 0)`,
          width: pill.width ? `${pill.width}px` : 0,
          opacity: pill.ready ? 1 : 0,
          background: 'var(--m-raised) padding-box, var(--m-rim-gradient) border-box',
          border: '1px solid transparent',
          boxShadow: 'var(--m-shadow-raised)',
          transition: pill.ready
            ? 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1), width 240ms cubic-bezier(0.16, 1, 0.3, 1)'
            : 'none',
        }}
      >
        <span
          className="block mx-auto mt-[1px] h-[2px] rounded-full"
          style={{
            width: pill.width && pill.width < 60 ? '44%' : '26px',
            backgroundColor: 'var(--m-accent)',
            boxShadow: '0 0 10px rgba(var(--m-accent-rgb), 0.85)',
          }}
        />
      </div>

      {options.map((opt) => {
        const active = String(opt.value) === String(value);
        return (
          <button
            key={String(opt.value)}
            ref={(node) => {
              btnRefs.current[String(opt.value)] = node;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              if (!active) playTick();
              onChange(opt.value);
            }}
            className={`relative z-10 h-full ${fullWidth ? 'flex-1 min-w-0' : ''} flex items-center justify-center font-medium cursor-pointer whitespace-nowrap leading-none transition-colors duration-150 ${padCls}`}
            style={{ color: active ? 'var(--m-ink)' : 'var(--m-ink-3)' }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
