import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { STUDIO_ACCENTS } from '../utils/studioAccents';
import StudioScrollArea from './StudioScrollArea';

export default function CommandPalette({
  isOpen,
  onClose,
  onSelectMode,
  onOpenIntegralPreset,
  theme,
  setTheme,
  setAccent,
  onOpenDocs,
}) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef(null);

  const commands = useMemo(
    () => [
      {
        id: 'mode-modeling',
        group: 'Модули',
        title: 'ЛР №1: Компьютерное моделирование',
        subtitle: 'Полёт болида (особенность) и объём тела вращения цепной линии',
        shortcut: '1',
        run: () => onSelectMode('modeling'),
      },
      {
        id: 'mode-integral',
        group: 'Модули',
        title: 'Численное интегрирование',
        subtitle: 'Прямоугольники, трапеции, Симпсон, Рунге и адаптивный шаг',
        shortcut: '2',
        run: () => onSelectMode('integral'),
      },
      {
        id: 'mode-ode',
        group: 'Модули',
        title: 'Задача Коши для ОДУ',
        subtitle: 'Эйлер и Рунге — Кутта 4-го порядка для ОДУ 1–2 пор. и систем',
        shortcut: '3',
        run: () => onSelectMode('ode'),
      },
      {
        id: 'mode-slae',
        group: 'Модули',
        title: 'СЛАУ методом Гаусса',
        subtitle: 'Прямые методы, матрица Уилсона и исследование возмущений',
        shortcut: '4',
        run: () => onSelectMode('slae'),
      },
      {
        id: 'mode-nonlinear',
        group: 'Модули',
        title: 'ЛР №4: Нелинейные уравнения f(x) = 0',
        subtitle: 'Отделение корней, метод касательных (Ньютона), дихотомии и хорд',
        shortcut: '5',
        run: () => onSelectMode('nonlinear'),
      },
      {
        id: 'preset-bolide-sub',
        group: 'Пресеты ЛР №1 (в ∫ Интегралы)',
        title: 'Полёт болида — тригонометрическая замена φ',
        subtitle: '74.0983 · 2·sin²(x) на [0.1292; π/2]',
        run: () =>
          onOpenIntegralPreset({
            func: '74.0982571941 * 2 * sin(x)^2',
            a: 0.12916927,
            b: 1.57079633,
            n: 16,
            eps: 0.001,
          }),
      },
      {
        id: 'preset-bolide-reg',
        group: 'Пресеты ЛР №1 (в ∫ Интегралы)',
        title: 'Полёт болида — регулярная часть (Тейлор 1-го пор.)',
        subtitle: '−Kₜ·(1 − x)³ᐟ² / (2·(1 + √x)²) на [u₀; 1]',
        run: () =>
          onOpenIntegralPreset({
            func: '74.0982571941 * (-(1 - x)^(3/2) / (2 * (1 + sqrt(x))^2))',
            a: 0.016592,
            b: 1,
            n: 16,
            eps: 0.001,
          }),
      },
      {
        id: 'preset-catenary',
        group: 'Пресеты ЛР №1 (в ∫ Интегралы)',
        title: 'Объём тела вращения — цепная линия (a = 1, b = 1)',
        subtitle: 'π · ((eˣ + e⁻ˣ) / 2)² на [0; 1]',
        run: () =>
          onOpenIntegralPreset({
            func: 'pi * ((exp(x) + exp(-x)) / 2)^2',
            a: 0,
            b: 1,
            n: 16,
            eps: 0.001,
          }),
      },
      {
        id: 'theme-toggle',
        group: 'Оформление',
        title: theme === 'dark' ? 'Переключить на светлую тему Frost' : 'Переключить на тёмную тему Graphite',
        subtitle: 'Mullion Graphite & Machined Aluminum Frost',
        run: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      },
      ...STUDIO_ACCENTS.map((ac) => ({
        id: `accent-${ac.id}`,
        group: 'Оформление',
        title: `Акцент: ${ac.label}`,
        subtitle: ac.desc,
        swatch: ac.swatch,
        run: () => setAccent(ac.id),
      })),
      {
        id: 'open-docs',
        group: 'Справка',
        title: 'Открыть справочную документацию',
        subtitle: 'Описание методов, формул и REST API',
        shortcut: '?',
        run: () => onOpenDocs(),
      },
    ],
    [onSelectMode, onOpenIntegralPreset, theme, setTheme, setAccent, onOpenDocs]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const t = setTimeout(() => {
      setQuery('');
      setSelectedIdx(0);
      inputRef.current?.focus();
    }, 10);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((idx) => (filtered.length ? (idx + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((idx) => (filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, filtered, selectedIdx, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      style={{
        backgroundColor: 'rgba(8, 9, 12, 0.62)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Командная палитра Numerical Studio"
        className="apple-card w-full max-w-xl rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--m-shadow-shell)' }}
      >
        <div
          className="px-4 py-3 border-b flex items-center gap-3"
          style={{ borderColor: 'var(--m-border-subtle)' }}
        >
          <svg
            className="w-4 h-4 shrink-0"
            style={{ color: 'var(--m-accent-ink)' }}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            placeholder="Перейти к модулю, пресету ЛР №1 или теме…"
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--m-ink)' }}
          />
          <span className="m-kbd">ESC</span>
        </div>

        <StudioScrollArea
          viewportClassName="max-h-[55vh] overflow-y-auto m-scroll-fade-y px-2 pt-3 pb-5 space-y-1"
          showHorizontal={false}
        >
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs" style={{ color: 'var(--m-ink-3)' }}>
              Ничего не найдено по запросу «{query}»
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    cmd.run();
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  style={
                    active
                      ? {
                          background: 'var(--m-raised)',
                          boxShadow: 'inset 2px 0 0 var(--m-accent)',
                        }
                      : { backgroundColor: 'transparent' }
                  }
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    {cmd.swatch && (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cmd.swatch }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{cmd.title}</div>
                      <div className="text-xs truncate" style={{ color: 'var(--m-ink-3)' }}>
                        {cmd.group} • {cmd.subtitle}
                      </div>
                    </div>
                  </div>
                  {cmd.shortcut && <span className="m-kbd shrink-0">{cmd.shortcut}</span>}
                </button>
              );
            })
          )}
        </StudioScrollArea>

        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[11px] font-mono"
          style={{
            borderColor: 'var(--m-border-subtle)',
            backgroundColor: 'var(--m-well)',
            color: 'var(--m-ink-3)',
          }}
        >
          <span>↑↓ навигация • ↵ выполнить</span>
          <span>Numerical Studio</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
