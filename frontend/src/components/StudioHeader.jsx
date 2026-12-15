import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { pingApiHealth } from '../api';
import { playTick, playSwitch } from '../utils/studioAudio';
import { STUDIO_ACCENTS } from '../utils/studioAccents';

const NAV_TABS = [
  {
    id: 'modeling',
    label: 'ЛР №1',
    keyHint: '1',
    icon: (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2.5 12.5C4.5 12.5 5.5 3.5 8 3.5C10.5 3.5 11.5 12.5 13.5 12.5" strokeLinecap="round" />
        <path d="M2 12.5h12" strokeOpacity="0.45" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'integral',
    label: 'Интегралы',
    keyHint: '2',
    icon: (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M10.5 2.5C9 2.5 8.5 3.5 8.2 5.5L7.3 10.5C7 12.5 6.5 13.5 5 13.5" strokeLinecap="round" />
        <path d="M5.5 8h4.5" strokeLinecap="round" strokeOpacity="0.55" />
      </svg>
    ),
  },
  {
    id: 'ode',
    label: 'ОДУ',
    keyHint: '3',
    icon: (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2.5 12L6.5 5.5L9.5 9.5L13.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="13.5" cy="3.5" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'slae',
    label: 'СЛАУ',
    keyHint: '4',
    icon: (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M4.5 3H3v10h1.5M11.5 3H13v10h-1.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="6.2" cy="6" r="0.9" fill="currentColor" stroke="none" />
        <circle cx="9.8" cy="6" r="0.9" fill="currentColor" stroke="none" />
        <circle cx="6.2" cy="10" r="0.9" fill="currentColor" stroke="none" />
        <circle cx="9.8" cy="10" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'nonlinear',
    label: 'Нелинейные уравнения',
    keyHint: '5',
    icon: (
      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2 10.5h12" strokeOpacity="0.45" strokeLinecap="round" />
        <path d="M2.5 13C4.8 12.2 6.8 6.5 9 4.5C10.8 2.9 12.5 3 13.8 4.2" strokeLinecap="round" />
        <circle cx="6.7" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

export default function StudioHeader({
  appMode,
  setAppMode,
  theme,
  setTheme,
  accent,
  setAccent,
  bgGrid,
  setBgGrid,
  soundEnabled,
  setSoundEnabled,
  onOpenDocs,
  onOpenPalette,
}) {
  const navRef = useRef(null);
  const tabRefs = useRef({});
  const popoverRef = useRef(null);

  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [health, setHealth] = useState({ online: null, ms: null, port: null });
  const [isScrolled, setIsScrolled] = useState(false);

  const checkHealth = async () => {
    const res = await pingApiHealth();
    setHealth(res);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) checkHealth();
    });
    const timer = setInterval(checkHealth, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Измеряем позицию и ширину активной вкладки для плавного скользящего индикатора без сдвига макета
  const updatePill = () => {
    const container = navRef.current;
    const activeBtn = tabRefs.current[appMode];
    if (!container || !activeBtn) return;
    setPillStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    updatePill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appMode]);

  useEffect(() => {
    const container = navRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => updatePill());
    ro.observe(container);
    window.addEventListener('resize', updatePill);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updatePill);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appMode]);

  // Закрытие поповера оформления по клику снаружи или Escape
  useEffect(() => {
    if (!appearanceOpen) return undefined;
    const onDocClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setAppearanceOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setAppearanceOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [appearanceOpen]);

  const currentAccentObj = STUDIO_ACCENTS.find((a) => a.id === accent) || STUDIO_ACCENTS[0];

  return (
    <header
      className={`m-floating-dock sticky top-3 z-40 rounded-[22px] px-3.5 sm:px-5 py-2.5 grid grid-cols-1 lg:flex lg:items-center lg:justify-between xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 ${
        isScrolled ? 'is-scrolled' : ''
      }`}
    >
      {/* Зона 1 (Левая): Постоянный бренд (клик — наверх) + разделитель + живая телеметрия API */}
      <div className="flex items-center justify-between lg:justify-start gap-3 min-w-0">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title="Вернуться в начало страницы"
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center relative shrink-0 select-none transition-transform duration-150 group-hover:scale-[1.04]"
            style={{
              background: 'linear-gradient(180deg, #2F333B 0%, #15171B 100%)',
              border: '1px solid rgba(255,255,255,0.14)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 8px 18px -8px rgba(0,0,0,0.8)',
            }}
          >
            <svg className="w-4 h-4" viewBox="0 0 18 18" fill="none">
              <path
                d="M11.8 2.8C10.1 2.8 9.5 4.2 9.1 6.7L8.2 11.4C7.8 13.8 7.2 15.2 5.5 15.2"
                stroke="#F2F3F5"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <circle cx="13.2" cy="13.2" r="2" fill="var(--m-accent)" />
            </svg>
          </div>

          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-[0.95rem] font-semibold tracking-tight whitespace-nowrap">
                Numerical Studio
              </span>
              <span
                className="hidden sm:inline-flex lg:hidden xl:inline-flex items-center px-1.5 py-0.5 rounded-md font-mono text-[10px] font-medium"
                style={{
                  backgroundColor: 'var(--m-well)',
                  color: 'var(--m-accent-ink)',
                  border: '1px solid rgba(var(--m-accent-rgb), 0.25)',
                }}
              >
                v2.0
              </span>
            </div>
            <div className="m-label truncate mt-0.5">SymPy · FastAPI Engine</div>
          </div>
        </button>

        <span className="m-dock-divider hidden xl:block" aria-hidden="true" />

        {/* Живой индикатор бэкенда с пульсирующим кольцом */}
        <button
          type="button"
          onClick={checkHealth}
          title={
            health.online
              ? `Сервер FastAPI активен на порту ${health.port} (отклик ${health.ms} мс). Нажмите для проверки.`
              : 'Сервер API не отвечает. Нажмите для повторной проверки.'
          }
          className="hidden xl:inline-flex items-center gap-2 px-2.5 h-[1.9rem] rounded-full font-mono text-[11px] cursor-pointer transition-opacity hover:opacity-90 shrink-0"
          style={{
            backgroundColor: 'var(--m-well)',
            border: '1px solid var(--m-border-subtle)',
            boxShadow: 'var(--m-shadow-well)',
            color: health.online === false ? 'var(--m-ember-ink)' : 'var(--m-ink-2)',
          }}
        >
          <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
            {health.online === true && (
              <span
                className="m-led-pulse absolute inline-flex h-full w-full rounded-full"
                style={{ backgroundColor: 'var(--m-ok)' }}
              />
            )}
            <span
              className="relative inline-flex h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor:
                  health.online === true
                    ? 'var(--m-ok)'
                    : health.online === false
                    ? 'var(--m-ember)'
                    : 'var(--m-ink-4)',
                boxShadow:
                  health.online === true
                    ? '0 0 8px var(--m-ok)'
                    : health.online === false
                    ? '0 0 8px var(--m-ember)'
                    : 'none',
              }}
            />
          </span>
          <span className="tabular-nums whitespace-nowrap">
            {health.online === true
              ? `API ${health.ms}ms`
              : health.online === false
              ? 'OFFLINE'
              : 'PING…'}
          </span>
        </button>
      </div>

      {/* Зона 2 (Центр — ЖЁСТКО ПО ЦЕНТРУ, СКОЛЬЗЯЩАЯ ПЛАШКА + ОПТИЧЕСКОЕ СВЕЧЕНИЕ) */}
      <nav
        ref={navRef}
        aria-label="Разделы вычислительного комплекса"
        className="apple-segmented relative flex items-center justify-self-center h-[2.5rem] p-[3px] select-none overflow-hidden shrink-0 max-w-full"
      >
        {/* Мягкое оптическое подсвечивание под активной вкладкой */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 bottom-0"
          style={{
            transform: `translate3d(${pillStyle.left}px, 0, 0)`,
            width: pillStyle.width ? `${pillStyle.width}px` : 0,
            opacity: pillStyle.ready ? 1 : 0,
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(var(--m-accent-rgb), 0.24) 0%, transparent 72%)',
            transition: pillStyle.ready
              ? 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), width 260ms cubic-bezier(0.16, 1, 0.3, 1)'
              : 'none',
          }}
        />

        {/* Плавная металлическая подложка активного пункта */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-[3px] bottom-[3px] rounded-[9px]"
          style={{
            transform: `translate3d(${pillStyle.left}px, 0, 0)`,
            width: pillStyle.width ? `${pillStyle.width}px` : 0,
            opacity: pillStyle.ready ? 1 : 0,
            background: 'var(--m-raised) padding-box, var(--m-rim-gradient) border-box',
            border: '1px solid transparent',
            boxShadow: 'var(--m-shadow-raised)',
            transition: pillStyle.ready
              ? 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1), width 240ms cubic-bezier(0.16, 1, 0.3, 1)'
              : 'none',
          }}
        >
          {/* Тонкая акцентная световая полоска по верхнему краю плашки */}
          <span
            className="block mx-auto mt-[1px] h-[2px] w-7 rounded-full"
            style={{
              backgroundColor: 'var(--m-accent)',
              boxShadow: '0 0 10px rgba(var(--m-accent-rgb), 0.85)',
            }}
          />
        </div>

        {NAV_TABS.map((tab) => {
          const active = appMode === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
              onClick={() => {
                if (appMode !== tab.id) playTick();
                setAppMode(tab.id);
              }}
              className="relative z-10 h-full px-2.5 xl:px-3 2xl:px-3.5 flex items-center gap-1.5 text-xs xl:text-sm font-medium cursor-pointer whitespace-nowrap leading-none transition-colors duration-150"
              style={{
                color: active ? 'var(--m-ink)' : 'var(--m-ink-3)',
              }}
            >
              <span style={{ color: active ? 'var(--m-accent-ink)' : 'currentColor' }}>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className="hidden 2xl:inline-flex items-center justify-center font-mono text-[10px] w-4 h-4 rounded"
                style={{
                  backgroundColor: active ? 'rgba(var(--m-accent-rgb), 0.14)' : 'transparent',
                  color: active ? 'var(--m-accent-ink)' : 'var(--m-ink-4)',
                }}
              >
                {tab.keyHint}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Зона 3 (Правая): Командная палитра ⌘K, Поповер оформления, Справка */}
      <div className="flex items-center justify-end gap-2 shrink-0">
        {/* Командная палитра ⌘K */}
        <button
          type="button"
          onClick={onOpenPalette}
          title="Открыть командную палитру (⌘K / Ctrl+K)"
          className="apple-well h-[2.25rem] px-2.5 sm:px-3 rounded-xl flex items-center gap-2 text-xs cursor-pointer transition-colors hover:border-[var(--m-border-strong)]"
          style={{ color: 'var(--m-ink-3)' }}
        >
          <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5L14 14" strokeLinecap="round" />
          </svg>
          <span className="hidden 2xl:inline whitespace-nowrap">Команды…</span>
          <span className="m-kbd text-[10px] leading-none">⌘K</span>
        </button>

        <span className="m-dock-divider hidden xl:block" aria-hidden="true" />

        {/* Поповер оформления (Graphite/Frost + 4 акцента) */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => {
              playTick();
              setAppearanceOpen((v) => !v);
            }}
            aria-expanded={appearanceOpen}
            title="Настройка темы (Graphite / Frost), акцента, сетки и звука"
            className="apple-btn-secondary h-[2.25rem] px-2.5 flex items-center gap-2 text-xs cursor-pointer shrink-0 leading-none"
          >
            {theme === 'dark' ? (
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M13.2 10.2A5.8 5.8 0 015.8 2.8a5.8 5.8 0 107.4 7.4z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="3" />
                <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" strokeLinecap="round" />
              </svg>
            )}
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: currentAccentObj.swatch,
                boxShadow: `0 0 8px ${currentAccentObj.swatch}88`,
              }}
            />
            <span className="hidden 2xl:inline font-medium">Вид</span>
          </button>

          {appearanceOpen && (
            <div
              className="apple-card absolute right-0 mt-2.5 w-72 rounded-2xl p-4 space-y-4 z-50"
              style={{ boxShadow: 'var(--m-shadow-shell)' }}
            >
              <div>
                <div className="m-label mb-2">Поверхность (Тема)</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'dark', name: 'Graphite', sub: 'Тёмный графит' },
                    { id: 'light', name: 'Frost', sub: 'Алюминий' },
                  ].map((t) => {
                    const active = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          if (theme !== t.id) playSwitch(t.id === 'dark');
                          setTheme(t.id);
                        }}
                        className="rounded-xl p-2.5 text-left border cursor-pointer transition-all"
                        style={
                          active
                            ? {
                                background: 'var(--m-raised)',
                                borderColor: 'rgba(var(--m-accent-rgb), 0.6)',
                                boxShadow: 'var(--m-shadow-raised)',
                              }
                            : {
                                backgroundColor: 'var(--m-well)',
                                borderColor: 'var(--m-border-subtle)',
                              }
                        }
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">{t.name}</span>
                          {active && <span className="m-led" />}
                        </div>
                        <div className="text-[11px] mt-0.5" style={{ color: 'var(--m-ink-3)' }}>
                          {t.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="m-label mb-2">Студийный акцент</div>
                <div className="grid grid-cols-2 gap-2">
                  {STUDIO_ACCENTS.map((ac) => {
                    const active = accent === ac.id;
                    return (
                      <button
                        key={ac.id}
                        type="button"
                        onClick={() => {
                          if (accent !== ac.id) playTick();
                          setAccent(ac.id);
                        }}
                        className="rounded-xl px-2.5 py-2 flex items-center gap-2 border cursor-pointer transition-all"
                        style={
                          active
                            ? {
                                background: 'var(--m-raised)',
                                borderColor: ac.swatch,
                                boxShadow: 'var(--m-shadow-raised)',
                              }
                            : {
                                backgroundColor: 'var(--m-well)',
                                borderColor: 'var(--m-border-subtle)',
                              }
                        }
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            backgroundColor: ac.swatch,
                            boxShadow: active ? `0 0 10px ${ac.swatch}` : 'none',
                          }}
                        />
                        <span className="text-xs font-medium">{ac.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="m-label mb-2">Атмосфера и отклик</div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bgGrid}
                    onClick={() => {
                      const next = !bgGrid;
                      playSwitch(next);
                      setBgGrid(next);
                    }}
                    className="w-full rounded-xl px-3 py-2 flex items-center justify-between gap-2.5 border cursor-pointer transition-colors text-left"
                    style={{
                      backgroundColor: 'var(--m-well)',
                      borderColor: bgGrid ? 'rgba(var(--m-accent-rgb), 0.35)' : 'var(--m-border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-tight">Сетка фона</div>
                      <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
                        Микросетка, визиры + ореол
                      </div>
                    </div>
                    <span className="m-switch" data-on={bgGrid ? 'true' : 'false'}>
                      <span className="m-switch-thumb" />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    onClick={() => {
                      const next = !soundEnabled;
                      setSoundEnabled(next);
                      if (next) playSwitch(true, true);
                    }}
                    className="w-full rounded-xl px-3 py-2 flex items-center justify-between gap-2.5 border cursor-pointer transition-colors text-left"
                    style={{
                      backgroundColor: 'var(--m-well)',
                      borderColor: soundEnabled ? 'rgba(var(--m-accent-rgb), 0.35)' : 'var(--m-border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-tight">Тактильный звук</div>
                      <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
                        Щелчки и отклик расчёта
                      </div>
                    </div>
                    <span className="m-switch" data-on={soundEnabled ? 'true' : 'false'}>
                      <span className="m-switch-thumb" />
                    </span>
                  </button>
                </div>
              </div>

              <div
                className="pt-2.5 border-t flex items-center justify-between text-[11px]"
                style={{ borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}
              >
                <span>Горячие клавиши</span>
                <span className="flex items-center gap-1">
                  <span className="m-kbd">1–5</span>
                  <span className="m-kbd">⌘K</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Справка */}
        <button
          type="button"
          onClick={onOpenDocs}
          aria-label="Справка"
          title="Документация по методам и формулам (?)"
          className="apple-btn-secondary h-[2.25rem] px-2.5 xl:px-3 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0 leading-none"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path
              d="M2.5 3.5A1.5 1.5 0 0 1 4 2h3a1 1 0 0 1 1 1v10.5a.5.5 0 0 1-.8.4A2.99 2.99 0 0 0 5.4 13H3.5a1 1 0 0 1-1-1V3.5Zm11 0A1.5 1.5 0 0 0 12 2H9a1 1 0 0 0-1 1v10.5a.5.5 0 0 0 .8.4a2.99 2.99 0 0 1 1.8-.9h1.9a1 1 0 0 0 1-1V3.5Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="hidden xl:inline">Справка</span>
        </button>
      </div>
    </header>
  );
}
