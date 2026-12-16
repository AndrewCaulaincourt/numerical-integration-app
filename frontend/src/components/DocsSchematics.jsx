import React from 'react';
import { Frac, Integral, Sqrt, V, Sym } from './MathDisplay';
import EarthGlobeSvg from './EarthGlobeSvg';

/**
 * Пронумерованная выноска-маркер (① ② ③...) в едином стиле Mullion Studio.
 */
function Pin({ n, className = '' }) {
  return (
    <span
      className={`inline-flex items-center justify-center w-[18px] h-[18px] rounded-full font-mono text-[10px] font-bold leading-none shrink-0 select-none ${className}`}
      style={{
        backgroundColor: 'var(--m-accent)',
        color: 'var(--m-on-accent)',
        boxShadow: '0 0 0 2px var(--m-canvas-bg), 0 0 10px rgba(var(--m-accent-rgb), 0.55)',
      }}
    >
      {n}
    </span>
  );
}

/**
 * Легенда подробной расшифровки каждой выноски под схемой.
 */
function CalloutLegend({ items }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
      {items.map((item) => (
        <div
          key={item.n}
          className="rounded-xl p-2.5 border flex items-start gap-2.5 text-xs"
          style={{
            backgroundColor: 'var(--m-well)',
            borderColor: 'var(--m-border-subtle)',
          }}
        >
          <Pin n={item.n} className="mt-0.5" />
          <div className="min-w-0">
            <div className="font-semibold leading-snug" style={{ color: 'var(--m-ink)' }}>
              {item.title}
            </div>
            <div className="mt-0.5 leading-relaxed" style={{ color: 'var(--m-ink-3)' }}>
              {item.desc}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Мини-копия скользящего переключателя с верхней акцентной подсветкой (100% как SlidingSegmented).
 */
function MiniSegmented({ items, activeIdx = 0, className = '' }) {
  return (
    <span
      className={`apple-segmented inline-flex items-center p-[2px] text-[9.5px] font-medium select-none ${className}`}
    >
      {items.map((label, idx) => {
        const active = idx === activeIdx;
        return (
          <span
            key={label}
            className="relative px-2 py-1 rounded-[7px] whitespace-nowrap leading-none"
            style={
              active
                ? {
                    background: 'var(--m-raised)',
                    border: '1px solid var(--m-border-strong)',
                    color: 'var(--m-ink)',
                    boxShadow: 'var(--m-shadow-raised)',
                  }
                : { color: 'var(--m-ink-3)' }
            }
          >
            {active && (
              <span
                className="absolute top-[1px] left-1/2 -translate-x-1/2 h-[2px] w-4 rounded-full"
                style={{ backgroundColor: 'var(--m-accent)', boxShadow: '0 0 6px rgba(var(--m-accent-rgb), 0.85)' }}
              />
            )}
            {label}
          </span>
        );
      })}
    </span>
  );
}

/**
 * 1. Карта верхней командной панели (100% копия StudioHeader.jsx) — для раздела «Студия v2.0».
 */
export function StudioHeaderSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · STUDIO HEADER</span>
        <span className="m-label">Точная карта командной панели</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 sm:p-5 overflow-x-auto apple-scroll">
        <div
          className="min-w-[700px] m-floating-dock rounded-[18px] px-3.5 py-2 flex items-center justify-between gap-3"
          style={{ position: 'static' }}
        >
          {/* Зона 1: Бренд + разделитель + API пинг */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative flex items-center gap-2">
              <Pin n={1} className="absolute -top-3 -left-1.5 z-10" />
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  background: 'linear-gradient(180deg, #2F333B 0%, #15171B 100%)',
                  border: '1px solid rgba(255,255,255,0.14)',
                }}
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 18 18" fill="none">
                  <path
                    d="M11.8 2.8C10.1 2.8 9.5 4.2 9.1 6.7L8.2 11.4C7.8 13.8 7.2 15.2 5.5 15.2"
                    stroke="#F2F3F5"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <circle cx="13.2" cy="13.2" r="2" fill="var(--m-accent)" />
                </svg>
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold whitespace-nowrap">Numerical Studio</span>
                  <span
                    className="px-1 py-[1px] rounded font-mono text-[8.5px] font-medium"
                    style={{
                      backgroundColor: 'var(--m-well)',
                      color: 'var(--m-accent-ink)',
                      border: '1px solid rgba(var(--m-accent-rgb), 0.28)',
                    }}
                  >
                    v2.0
                  </span>
                </div>
                <div className="text-[7.5px] font-mono uppercase tracking-[0.12em] mt-0.5" style={{ color: 'var(--m-ink-3)' }}>
                  SYMPY · FASTAPI ENGINE
                </div>
              </div>
            </div>

            <span className="m-dock-divider" aria-hidden="true" />

            <div
              className="relative inline-flex items-center gap-1.5 px-2.5 h-6 rounded-full font-mono text-[9.5px]"
              style={{
                backgroundColor: 'var(--m-well)',
                border: '1px solid var(--m-border-subtle)',
                color: 'var(--m-ink-2)',
              }}
            >
              <Pin n={2} className="absolute -top-3 -right-1.5 z-10" />
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--m-ok)', boxShadow: '0 0 6px var(--m-ok)' }} />
              <span>API 4ms</span>
            </div>
          </div>

          {/* Зона 2: 5 вкладок с иконками, клавишами и верхней акцентной полоской */}
          <div className="relative apple-segmented inline-flex items-center p-[2.5px] text-[10px] font-medium shrink-0">
            <Pin n={3} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
            <span
              className="relative px-2.5 py-1 rounded-[7px] inline-flex items-center gap-1"
              style={{
                background: 'var(--m-raised)',
                border: '1px solid var(--m-border-strong)',
                color: 'var(--m-ink)',
                boxShadow: 'var(--m-shadow-raised)',
              }}
            >
              <span
                className="absolute top-[1px] left-1/2 -translate-x-1/2 h-[2px] w-5 rounded-full"
                style={{ backgroundColor: 'var(--m-accent)', boxShadow: '0 0 8px rgba(var(--m-accent-rgb), 0.85)' }}
              />
              <svg className="w-3 h-3" style={{ color: 'var(--m-accent-ink)' }} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2.5 12.5C4.5 12.5 5.5 3.5 8 3.5C10.5 3.5 11.5 12.5 13.5 12.5" strokeLinecap="round" />
              </svg>
              <span>ЛР №1</span>
              <span className="font-mono text-[8.5px] px-1 rounded" style={{ backgroundColor: 'rgba(var(--m-accent-rgb), 0.16)', color: 'var(--m-accent-ink)' }}>1</span>
            </span>
            <span className="px-2 py-1 inline-flex items-center gap-1" style={{ color: 'var(--m-ink-3)' }}>
              <span>∫ Интегралы</span><span className="font-mono text-[8.5px] opacity-60">2</span>
            </span>
            <span className="px-2 py-1 inline-flex items-center gap-1" style={{ color: 'var(--m-ink-3)' }}>
              <span>↗ ОДУ</span><span className="font-mono text-[8.5px] opacity-60">3</span>
            </span>
            <span className="px-2 py-1 inline-flex items-center gap-1" style={{ color: 'var(--m-ink-3)' }}>
              <span>[::] СЛАУ</span><span className="font-mono text-[8.5px] opacity-60">4</span>
            </span>
            <span className="px-2 py-1 inline-flex items-center gap-1" style={{ color: 'var(--m-ink-3)' }}>
              <span>ƒ Нелинейные</span><span className="font-mono text-[8.5px] opacity-60">5</span>
            </span>
          </div>

          {/* Зона 3: Команды ⌘K, разделитель, Вид, Справка */}
          <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
            <span
              className="relative apple-well h-7 px-2 rounded-lg inline-flex items-center gap-1.5"
              style={{ color: 'var(--m-ink-3)' }}
            >
              <Pin n={4} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" strokeLinecap="round" />
              </svg>
              <span>Команды…</span>
              <span className="m-kbd text-[8.5px] py-0 px-1">⌘K</span>
            </span>

            <span className="m-dock-divider" aria-hidden="true" />

            <span className="relative apple-btn-secondary h-7 px-2 inline-flex items-center gap-1.5">
              <Pin n={5} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M13.2 10.2A5.8 5.8 0 015.8 2.8a5.8 5.8 0 107.4 7.4z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--m-accent)', boxShadow: '0 0 6px var(--m-accent)' }} />
              <span>Вид</span>
            </span>

            <span className="relative apple-btn-secondary h-7 px-2.5 inline-flex items-center gap-1.5">
              <Pin n={6} className="absolute -top-3 -right-1 z-10" />
              <svg className="w-3 h-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2.5 3.5A1.5 1.5 0 0 1 4 2h3a1 1 0 0 1 1 1v10.5a.5.5 0 0 1-.8.4A2.99 2.99 0 0 0 5.4 13H3.5a1 1 0 0 1-1-1V3.5Zm11 0A1.5 1.5 0 0 0 12 2H9a1 1 0 0 0-1 1v10.5a.5.5 0 0 0 .8.4a2.99 2.99 0 0 1 1.8-.9h1.9a1 1 0 0 0 1-1V3.5Z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Справка</span>
            </span>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Логотип Numerical Studio v2.0', desc: 'Клик плавно прокручивает рабочую сцену в самое начало страницы.' },
          { n: 2, title: 'Живой индикатор API (пинг в мс)', desc: 'Каждые 30с опрашивает GET /api/health (зелёный — SymPy активен, красный — OFFLINE). Клик делает внеочередной пинг.' },
          { n: 3, title: 'Навигация 5 модулей (клавиши 1–5)', desc: 'Плавная скользящая плашка с акцентной полоской между «ЛР №1», «Интегралы», «ОДУ», «СЛАУ» и «Нелинейные уравнения» без потери состояния на скрытых вкладках.' },
          { n: 4, title: 'Командная палитра (⌘K / Ctrl+K)', desc: 'Мгновенный поиск по всем 5 модулям, пресетам ЛР №1, темам и акцентам с клавиатуры.' },
          { n: 5, title: 'Поповер «Вид» (Настройки студии)', desc: 'Темы Graphite / Frost, 4 акцента (Lime / Ice / Mint / Amber), тумблеры «Сетка фона» и «Тактильный звук».' },
          { n: 6, title: 'Кнопка «Справка» (клавиша ?)', desc: 'Открывает этот справочник сразу на разделе активного модуля.' },
        ]}
      />
    </div>
  );
}

/**
 * 2. Схема устройства экрана ЛР №1 · Задача 1 («Полёт болида») — 100% копия ModelingWorkspace + BolideFlightSim.
 */
export function BolideWorkspaceSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · ЛР №1 · БОЛИД</span>
        <span className="m-label">Точная схема всех блоков Задачи 1</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 space-y-3 overflow-x-auto apple-scroll">
        <div className="min-w-[640px] space-y-3">
          {/* 1. 4 KPI-карточки в точности как в ModelingWorkspace */}
          <div className="relative grid grid-cols-4 gap-2">
            <Pin n={1} className="absolute -top-2.5 -left-1.5 z-10" />
            <div className="apple-kpi-card rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-1">
                <span className="m-label text-[8.5px]">Эталон</span>
                <span className="m-kbd text-[8px] py-0 px-1"><Sym base="t" sub="точн" /></span>
              </div>
              <div className="text-xs font-mono font-semibold mt-1">116.2872 ч</div>
              <div className="text-[9px] font-mono mt-0.5" style={{ color: 'var(--m-ink-3)' }}>≈ 4.845 сут</div>
            </div>

            <div className="apple-kpi-card rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1"><span className="m-led !w-[5px] !h-[5px]" /><span className="m-label text-[8.5px]">Симпсон</span></span>
                <span className="m-kbd text-[8px] py-0 px-1"><V>n</V> = 16</span>
              </div>
              <div className="text-xs font-mono font-semibold mt-1" style={{ color: 'var(--m-accent-ink)' }}>116.2773 ч</div>
              <div className="text-[9px] font-mono mt-0.5" style={{ color: 'var(--m-ink-3)' }}>δ = 0.0085%</div>
            </div>

            <div className="apple-kpi-card rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-1">
                <span className="m-label text-[8.5px]">Удвоение</span>
                <span className="m-kbd text-[8px] py-0 px-1">δ<V>S</V> ≤ ε</span>
              </div>
              <div className="text-xs font-mono font-semibold mt-1"><V>N</V> = 16</div>
              <div className="text-[9px] font-mono mt-0.5" style={{ color: 'var(--m-ink-3)' }}>116.2773 ч</div>
            </div>

            <div className="apple-kpi-card rounded-xl p-2.5">
              <div className="flex items-center justify-between gap-1">
                <span className="m-label text-[8.5px]">Аналит. часть</span>
                <span className="m-kbd text-[8px] py-0 px-1"><Sym base="t" sub="ан" /></span>
              </div>
              <div className="text-xs font-mono font-semibold mt-1">122.87 ч</div>
              <div className="text-[9px] font-mono mt-0.5" style={{ color: 'var(--m-ink-3)' }}>φ₁ = 7.40°</div>
            </div>
          </div>

          {/* 2. Объединённая карточка CH-01 · INTEGRAND + EQ-01 · MODEL (в точности как в ЛР №1!) */}
          <div className="apple-card rounded-xl p-3 grid grid-cols-12 gap-2.5 items-stretch">
            <div className="col-span-7 relative">
              <Pin n={3} className="absolute -top-2.5 -left-1.5 z-20" />
              <div className="apple-canvas m-scope-frame rounded-xl p-2.5 h-full flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">CH-01 · INTEGRAND</span>
                    <span className="text-[9.5px]" style={{ color: 'var(--m-ink-2)' }}>Подынтегральная функция</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1">
                      <Pin n={2} />
                      <span
                        className="px-1.5 py-0.5 rounded-md text-[8.5px] font-mono border"
                        style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}
                      >
                        + Показать 1/√(1−u)
                      </span>
                    </span>
                    <span className="text-[9px] font-mono" style={{ color: 'var(--m-accent-ink)' }}>[0.0166; 1.0000]</span>
                  </div>
                </div>
                {/* Реальная форма регуляризованной кривой болида: отрицательная (-30.6 → 0.0) с градиентом к y=0 */}
                <svg viewBox="0 0 340 88" className="w-full h-auto block">
                  <defs>
                    <linearGradient id="doc-bolide-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--m-accent)" stopOpacity="0.26" />
                      <stop offset="100%" stopColor="var(--m-accent)" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {/* Оси и нулевая линия y = 0 наверху */}
                  <line x1="30" y1="16" x2="326" y2="16" stroke="var(--m-ink-3)" strokeOpacity="0.45" />
                  <line x1="30" y1="10" x2="30" y2="70" stroke="var(--m-ink-4)" strokeOpacity="0.3" />
                  <line x1="30" y1="70" x2="326" y2="70" stroke="var(--m-ink-4)" strokeOpacity="0.3" />
                  <text x="26" y="18" textAnchor="end" fontSize="7.5" fill="var(--m-ink-3)" className="font-mono">0.0</text>
                  <text x="26" y="70" textAnchor="end" fontSize="7.5" fill="var(--m-ink-3)" className="font-mono">−30.6</text>
                  {/* Заливка от кривой к оси y=0 */}
                  <path d="M 32 66 C 85 28, 175 18, 324 16 L 324 16 L 32 16 Z" fill="url(#doc-bolide-fill)" />
                  {/* Пунктирная оверлей-кривая особенности (при нажатии кнопки) */}
                  <path d="M 32 66 C 170 60, 275 46, 322 10" fill="none" stroke="var(--m-ember)" strokeWidth="1.2" strokeDasharray="4 3" strokeOpacity="0.75" />
                  {/* Гладкая кривая регуляризации 1-го порядка (-30.6 → 0) */}
                  <path d="M 32 66 C 85 28, 175 18, 324 16" fill="none" stroke="var(--m-accent-ink)" strokeWidth="2.2" strokeLinecap="round" />
                  <circle cx="32" cy="66" r="2.8" fill="var(--m-accent)" />
                  <circle cx="324" cy="16" r="2.8" fill="var(--m-accent)" />
                  {/* Перекрестие при наведении */}
                  <line x1="168" y1="10" x2="168" y2="70" stroke="var(--m-accent)" strokeDasharray="2 2" strokeOpacity="0.65" />
                  <circle cx="168" cy="24" r="3.4" fill="var(--m-accent)" />
                  <text x="32" y="82" fontSize="7.5" fill="var(--m-ink-3)" className="font-mono">0.0166</text>
                  <text x="178" y="82" textAnchor="middle" fontSize="7.5" fill="var(--m-ink-3)" className="font-mono">u = r / R →</text>
                  <text x="324" y="82" textAnchor="end" fontSize="7.5" fill="var(--m-ink-3)" className="font-mono">1.0000</text>
                </svg>
              </div>
            </div>

            <div className="col-span-5 relative">
              <Pin n={4} className="absolute -top-2.5 -right-1.5 z-20" />
              <div className="apple-well m-scope-frame rounded-xl p-2.5 h-full flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="m-label text-[8px]">Рабочая математическая модель</span>
                  <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">EQ-01 · MODEL</span>
                </div>
                <div className="text-center font-serif text-[11px] flex items-center justify-center py-1">
                  <V>t</V>
                  <span className="mx-1">=</span>
                  <Sym base="t" sub="ан,1" />
                  <span className="mx-1">−</span>
                  <Sym base="K" sub="t" />
                  <span className="mx-0.5"><Integral lower={<Sym base="u" sub="0" />} upper="1" /></span>
                  <Frac compact num={<>(1−<V>u</V>)<sup>3/2</sup></>} den={<>2(1+<Sqrt><V>u</V></Sqrt>)<sup>2</sup></>} />
                  <span className="ml-0.5"><V>du</V></span>
                </div>
                <div className="text-[8.5px] font-mono flex justify-between pt-1 border-t" style={{ borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}>
                  <span><Sym base="K" sub="t" /> ≈ 74.0983 ч</span>
                  <span><Sym base="u" sub="0" /> = 0.016592</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Полноширинная карточка SIM-01 · ORBITAL FALL (100% как BolideFlightSim.jsx) */}
          <div className="relative apple-card rounded-xl p-3 space-y-2">
            <Pin n={5} className="absolute -top-2.5 -left-1.5 z-10" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">SIM-01 · ORBITAL FALL</span>
                <span className="text-[11px] font-semibold">Симуляция падения болида на Землю</span>
              </div>
              <div className="flex items-center gap-1 text-[9px]">
                <span className="apple-btn-primary px-2 py-0.5 font-semibold">▶ Пуск</span>
                <span className="apple-btn-secondary px-1.5 py-0.5 font-mono" style={{ color: 'var(--m-accent-ink)', borderColor: 'rgba(var(--m-accent-rgb), 0.45)' }}>1×</span>
                <span className="apple-btn-secondary px-1.5 py-0.5 font-mono">2×</span>
                <span className="apple-btn-secondary px-1.5 py-0.5 font-mono">4×</span>
                <span className="apple-btn-secondary px-2 py-0.5 font-mono">Финал 96%</span>
              </div>
            </div>
            <div className="apple-canvas rounded-lg px-2 py-1">
              <svg viewBox="0 0 580 42" className="w-full h-auto block">
                <EarthGlobeSvg cx={38} cy={21} r={11} staticAngle={-24} />
                <line x1="56" y1="21" x2="546" y2="21" stroke="var(--m-ink-4)" strokeDasharray="4 4" />
                <line x1="192" y1="21" x2="262" y2="21" stroke="var(--m-accent)" strokeWidth="3.5" strokeOpacity="0.65" strokeLinecap="round" />
                <circle cx="192" cy="21" r="4.2" fill="var(--m-accent)" />
                <circle cx="546" cy="21" r="3" fill="none" stroke="var(--m-ink-3)" />
                <text x="192" y="10" textAnchor="middle" fontSize="8.5" fill="var(--m-accent-ink)" className="font-mono">2.87 км/с</text>
                <text x="546" y="10" textAnchor="middle" fontSize="8" fill="var(--m-ink-3)" className="font-mono">Старт R (v=0)</text>
              </svg>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-[8.5px] font-mono">
              <div className="apple-well rounded-lg px-2 py-1"><span style={{ color: 'var(--m-ink-3)' }}>РАССТОЯНИЕ r(t)</span><div className="font-semibold">49 120 км</div></div>
              <div className="apple-well rounded-lg px-2 py-1"><span style={{ color: 'var(--m-ink-3)' }}>СКОРОСТЬ v(t)</span><div className="font-semibold" style={{ color: 'var(--m-accent-ink)' }}>2.872 км/с</div></div>
              <div className="apple-well rounded-lg px-2 py-1"><span style={{ color: 'var(--m-ink-3)' }}>УСКОРЕНИЕ g(r)</span><div className="font-semibold">0.165 м/с²</div></div>
              <div className="apple-well rounded-lg px-2 py-1"><span style={{ color: 'var(--m-ink-3)' }}>ФИЗИКА</span><div className="font-semibold">Лавинный разгон</div></div>
            </div>
          </div>

          {/* 4. Полноширинная таблица сравнения 9 методов */}
          <div className="relative apple-card rounded-xl p-3 space-y-1.5">
            <Pin n={6} className="absolute -top-2.5 -right-1.5 z-10" />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold">Сравнение численных методов (9 алгоритмов)</span>
              <div className="flex items-center gap-1.5 text-[9px]">
                <span className="apple-btn-secondary px-2 py-0.5">Копировать MD</span>
                <span className="apple-btn-secondary px-2 py-0.5">Экспорт CSV</span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-2 text-[8.5px] font-mono px-2 py-1 border-b" style={{ borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}>
              <span className="col-span-2">Метод / Алгоритм</span><span>Шаг / n</span><span className="text-right">Результат (ч)</span><span className="text-right">Отн. погр. (δ)</span><span className="text-right">Оценка</span>
            </div>
            <div className="grid grid-cols-6 gap-2 text-[9px] font-mono px-2 py-1 rounded-lg" style={{ backgroundColor: 'var(--apple-blue-tint)' }}>
              <span className="col-span-2 font-sans font-medium">Метод Симпсона (парабол)</span><span>n=16</span><span className="text-right font-semibold">116.277334</span><span className="text-right">0.0085%</span><span className="text-right font-semibold" style={{ color: 'var(--m-accent-ink)' }}>Лучший</span>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: '4 карточки KPI (Эталон, Симпсон, Удвоение, t_ан)', desc: 'Показывают аналитический эталон 116.2872 ч (≈ 4.845 сут), результат Симпсона при n=16 (с LED-индикатором), итоговое N по правилу δS ≤ ε и выделенную аналитическую часть t_ан.' },
          { n: 2, title: 'Кнопка «+ Показать 1/√(1−u)»', desc: 'Накладывает оранжевую пунктирную кривую исходной особенности поверх гладкой регуляризованной функции (при включении подсвечивается оранжевым и меняется на «− Скрыть особенность»).' },
          { n: 3, title: 'Осциллограф CH-01 · INTEGRAND', desc: 'График текущей подынтегральной функции (для регуляризации — отрицательный гладкий остаток от −30.6 до 0). Наведение мыши включает перекрестие с выводом u, высоты r в км и f(u).' },
          { n: 4, title: 'Карточка EQ-01 · MODEL', desc: 'Отображает точную формулу, пределы, константу Kₜ и u₀ активной стратегии (обновляется мгновенно при смене способа в левой панели).' },
          { n: 5, title: 'Симуляция падения болида (SIM-01)', desc: 'Кнопки «▶ Пуск», скорости 1×/2×/4×, быстрый прыжок «Финал 96%», ползунок времени и 4 живых прибора телеметрии: r(t), v(t), g(r) и физика особенности.' },
          { n: 6, title: 'Таблица «Сравнение численных методов» + MD / CSV', desc: 'Все 9 алгоритмов с оценками Лучший / Средний / Худший, типографической записью погрешностей (9.83·10⁻³), копированием в Markdown и выгрузкой CSV.' },
        ]}
      />
    </div>
  );
}

/**
 * 3. Схема 2D-профиля (CH-02) и 3D-катеноида (3D · CATENOID) — 100% копия CatenarySolidChart + Catenary3DViewer.
 */
export function Catenary3DSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · 3D CATENOID</span>
        <span className="m-label">Точная схема 2D-профиля и 3D-просмотрщика</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 space-y-3 overflow-x-auto apple-scroll">
        <div className="min-w-[620px] space-y-3">
          {/* Верхняя карточка: CH-02 · 3D PROFILE + EQ-02 · SOLID */}
          <div className="apple-card rounded-xl p-3 grid grid-cols-12 gap-2.5 items-stretch">
            <div className="col-span-7 relative">
              <Pin n={1} className="absolute -top-2.5 -left-1.5 z-20" />
              <div className="apple-canvas m-scope-frame rounded-xl p-2.5 h-full">
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">CH-02 · 3D PROFILE</span>
                  <span className="text-[9px] font-mono" style={{ color: 'var(--m-accent-ink)' }}>a = 1, x ∈ [0; 1]</span>
                </div>
                <svg viewBox="0 0 320 92" className="w-full h-auto block">
                  <defs>
                    <linearGradient id="doc-cat-vol" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--m-accent)" stopOpacity="0.28" />
                      <stop offset="30%" stopColor="#ffffff" stopOpacity="0.18" />
                      <stop offset="55%" stopColor="var(--m-accent)" stopOpacity="0.06" />
                      <stop offset="100%" stopColor="var(--m-accent)" stopOpacity="0.3" />
                    </linearGradient>
                  </defs>
                  <line x1="22" y1="46" x2="306" y2="46" stroke="var(--m-ink-3)" strokeDasharray="5 3" strokeOpacity="0.55" />
                  <path d="M 32 27 Q 168 24, 298 11 L 298 81 Q 168 68, 32 65 Z" fill="url(#doc-cat-vol)" />
                  {/* 5 опорных эллипсов сечений */}
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const cx = 32 + f * 266;
                    const ry = 19 + f * f * 16;
                    return (
                      <ellipse
                        key={f}
                        cx={cx}
                        cy="46"
                        rx={Math.min(9, ry * 0.22)}
                        ry={ry}
                        fill="none"
                        stroke="var(--m-accent-ink)"
                        strokeOpacity="0.35"
                        strokeWidth="1"
                        strokeDasharray={f === 0 || f === 1 ? undefined : '2 2'}
                      />
                    );
                  })}
                  <path d="M 32 27 Q 168 24, 298 11" fill="none" stroke="var(--m-accent-ink)" strokeWidth="2.1" />
                  <path d="M 32 65 Q 168 68, 298 81" fill="none" stroke="var(--m-accent-ink)" strokeWidth="1.4" strokeDasharray="4 3" strokeOpacity="0.6" />
                  {/* Живой диск сечения под курсором */}
                  <ellipse cx="176" cy="46" rx="7" ry="24" fill="var(--m-accent)" fillOpacity="0.24" stroke="var(--m-accent)" strokeWidth="1.8" />
                  <line x1="176" y1="46" x2="176" y2="22" stroke="var(--m-accent)" strokeWidth="1.4" />
                  <circle cx="176" cy="22" r="3" fill="var(--m-accent)" />
                </svg>
              </div>
            </div>

            <div className="col-span-5 apple-well m-scope-frame rounded-xl p-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1">
                <span className="m-label text-[8px]">Аналитическая модель</span>
                <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">EQ-02 · SOLID</span>
              </div>
              <div className="text-center font-serif text-[11px] space-y-1 py-1">
                <div>y(x) = a·ch(x/a)</div>
                <div>V<sub>точн</sub> = (πa²/4)·(2b + a·sh(2b/a))</div>
              </div>
              <div className="text-[8.5px] font-mono flex justify-between pt-1 border-t" style={{ borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}>
                <span>y(0)=1 → y(1)=1.54</span>
                <span style={{ color: 'var(--m-accent-ink)' }}>V = 4.419326</span>
              </div>
            </div>
          </div>

          {/* Нижняя полноширинная карточка: 3D · CATENOID (100% как Catenary3DViewer.jsx) */}
          <div className="apple-card rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">3D · CATENOID</span>
                <span className="text-[11px] font-semibold">Интерактивная 3D-модель тела вращения</span>
              </div>

              <div className="flex items-center gap-1.5 text-[9px]">
                <span className="relative inline-flex">
                  <Pin n={2} className="absolute -top-3 left-2 z-10" />
                  <MiniSegmented items={['Поверхность', 'Каркас', 'Диски (16)']} activeIdx={0} />
                </span>
                <span
                  className="relative apple-btn-secondary px-2 py-1 font-mono"
                  style={{ color: 'var(--m-accent-ink)', borderColor: 'rgba(var(--m-accent-rgb), 0.45)' }}
                >
                  <Pin n={3} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
                  ⏸ Стоп
                </span>
                <span className="relative inline-flex items-center gap-1">
                  <Pin n={4} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
                  <span className="apple-btn-secondary px-1.5 py-1 font-mono">+</span>
                  <span className="apple-btn-secondary px-1.5 py-1 font-mono">−</span>
                  <span className="apple-btn-secondary px-2 py-1">Сброс</span>
                </span>
              </div>
            </div>

            <div className="relative apple-canvas m-scope-frame rounded-xl px-4 py-3">
              <Pin n={5} className="absolute top-2.5 left-3 z-10" />
              {/* 3D затененный конус-катеноид с торцевыми кольцами и осью Ox */}
              <svg viewBox="0 0 560 96" className="w-full h-auto block">
                <defs>
                  <linearGradient id="doc-3d-body" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--m-accent)" stopOpacity="0.72" />
                    <stop offset="32%" stopColor="#ffffff" stopOpacity="0.34" />
                    <stop offset="68%" stopColor="var(--m-accent)" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="var(--m-accent)" stopOpacity="0.22" />
                  </linearGradient>
                </defs>
                <line x1="150" y1="48" x2="415" y2="48" stroke="var(--m-ink-3)" strokeDasharray="4 4" strokeOpacity="0.45" />
                <text x="420" y="51" fontSize="9" fill="var(--m-ink-3)" className="font-mono">Ox →</text>
                {/* Задний торцевой эллипс (x = 0) */}
                <ellipse cx="235" cy="48" rx="14" ry="26" fill="var(--m-accent)" fillOpacity="0.16" stroke="var(--m-accent)" strokeWidth="1.4" />
                {/* Тело катеноида (3D-поверхность) */}
                <path d="M 235 22 Q 285 20, 336 10 A 19 38 0 0 1 336 86 Q 285 76, 235 74 A 14 26 0 0 1 235 22 Z" fill="url(#doc-3d-body)" stroke="var(--m-accent)" strokeWidth="1.2" strokeOpacity="0.7" />
                {/* Внутренняя полость переднего торца (x = b) */}
                <ellipse cx="336" cy="48" rx="19" ry="38" fill="var(--m-canvas-bg)" fillOpacity="0.65" stroke="var(--m-accent)" strokeWidth="1.8" />
                {/* Тонкая сетка меридианов */}
                <path d="M 235 34 Q 285 33, 336 28" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
                <path d="M 235 62 Q 285 63, 336 68" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
              </svg>
              <div className="relative flex justify-between text-[9px] font-mono pt-1" style={{ color: 'var(--m-ink-3)' }}>
                <Pin n={6} className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-10" />
                <span>YAW −33° · PITCH 19° · ZOOM 1.00×</span>
                <span style={{ color: 'var(--m-accent-ink)' }}>V = 4.419326 ед³</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: '2D-профиль вращения (CH-02)', desc: 'Показывает цепную линию с 5 опорными сечениями и объёмным бликом. Наведение мыши подсвечивает вертикальный диск и выводит x, радиус y(x) и площадь Q(x) = πy².' },
          { n: 2, title: 'Переключатель режимов 3D-рендера', desc: 'Скользящая плашка: «Поверхность» (гладкий 3D-катеноид со светом), «Каркас» (CAD-сетка меридианов/параллелей) и «Диски (n)» (сумма Римана из n цилиндров).' },
          { n: 3, title: 'Кнопка «⏸ Стоп / ▶ Вращать»', desc: 'Включает или останавливает плавное автоматическое вращение 3D-тела.' },
          { n: 4, title: 'Кнопки «+», «−» и «Сброс»', desc: 'Приближение и отдаление камеры (0.65×..1.85×), а «Сброс» (или двойной клик по холсту) возвращает исходный ракурс.' },
          { n: 5, title: 'Свободное 3D-вращение мышкой (360°)', desc: 'Зажмите левую кнопку мыши прямо на 3D-холсте и вращайте катеноид под любым углом — прорисовывается даже внутренняя полость.' },
          { n: 6, title: 'Нижний HUD углов и объёма', desc: 'В реальном времени показывает углы камеры YAW / PITCH, масштаб ZOOM и точный объём V (либо число цилиндров суммы Римана).' },
        ]}
      />
    </div>
  );
}

/**
 * 4. Схема Log-Log лаборатории сходимости (100% копия ConvergenceLab.jsx).
 */
export function ConvergenceLabSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · CH-05 · LOG-LOG</span>
        <span className="m-label">Точная схема лаборатории сходимости</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 space-y-2.5 overflow-x-auto apple-scroll">
        <div className="min-w-[600px] apple-card rounded-xl p-3 space-y-2.5">
          {/* Точная шапка: CH-05 + заголовок + 4 бейджа эмпирического порядка p */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">CH-05 · LOG-LOG CONVERGENCE</span>
              <span className="text-[11px] font-semibold">Лаборатория сходимости</span>
            </div>
            <div className="relative flex flex-wrap items-center gap-1 text-[9px] font-mono">
              <Pin n={1} className="mr-0.5" />
              {[
                { name: 'Левые прям.', p: '1.00', color: '#F59E0B' },
                { name: 'Средние прям.', p: '2.00', color: '#A78BFA' },
                { name: 'Трапеции', p: '2.00', color: '#38BDF8' },
                { name: 'Симпсон', p: '4.00', color: 'var(--m-accent-ink)' },
              ].map((b) => (
                <span
                  key={b.name}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border"
                  style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: b.color }} />
                  <span>{b.name}:</span>
                  <b style={{ color: b.color }}>p ≈ {b.p}</b>
                </span>
              ))}
            </div>
          </div>

          {/* Точный Log-Log SVG холст со всеми узловыми точками и 4-строчным HUD */}
          <div className="relative apple-canvas m-scope-frame rounded-xl p-2">
            <Pin n={2} className="absolute top-6 left-2 z-10" />
            <Pin n={3} className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10" />
            <Pin n={4} className="absolute top-12 left-[31%] z-10" />
            <Pin n={5} className="absolute top-2.5 right-3 z-10" />

            <svg viewBox="0 0 560 144" className="w-full h-auto block">
              <line x1="56" y1="14" x2="56" y2="116" stroke="var(--m-ink-4)" strokeOpacity="0.4" />
              <line x1="56" y1="116" x2="540" y2="116" stroke="var(--m-ink-4)" strokeOpacity="0.4" />
              {[22, 52, 82, 112].map((y, idx) => (
                <g key={y}>
                  <line x1="56" y1={y} x2="540" y2={y} stroke="var(--m-ink-4)" strokeOpacity="0.14" strokeDasharray="3 3" />
                  <text x="50" y={y + 3} textAnchor="end" fontSize="8.5" fill="var(--m-ink-3)" className="font-mono">
                    10
                    <tspan dy="-3.2" fontSize="6.5">
                      {idx === 0 ? '0' : `−${idx * 4}`}
                    </tspan>
                  </text>
                </g>
              ))}
              {[4, 8, 16, 32, 64, 128, 256, 512].map((nVal, i) => {
                const x = 74 + i * 64;
                return (
                  <g key={nVal}>
                    <line x1={x} y1="14" x2={x} y2="116" stroke="var(--m-ink-4)" strokeOpacity="0.1" />
                    <text x={x} y="130" textAnchor="middle" fontSize="8.5" fill={nVal === 64 ? 'var(--m-accent-ink)' : 'var(--m-ink-3)'} fontWeight={nVal === 64 ? '700' : '400'} className="font-mono">
                      {nVal}
                    </text>
                  </g>
                );
              })}

              <text x="64" y="24" fontSize="8" fill="var(--m-ink-3)" className="font-mono">|Δ(N)| (log₁₀)</text>
              <text x="536" y="110" textAnchor="end" fontSize="8" fill="var(--m-ink-3)" className="font-mono">разбиений N (log₂) →</text>

              {/* 4 сплошные линии + узловые точки как в реальном ConvergenceLab */}
              {[
                { color: '#F59E0B', w: 1.7, ys: [24, 28, 32, 36, 40, 44, 48, 52] },
                { color: '#38BDF8', w: 1.7, ys: [32, 39, 46, 53, 60, 67, 74, 81] },
                { color: '#A78BFA', w: 1.7, ys: [37, 44, 51, 58, 65, 72, 79, 86] },
                { color: 'var(--m-accent-ink)', w: 2.3, ys: [44, 58, 72, 86, 100, 111, 112, 112] },
              ].map((s, si) => {
                const d = s.ys.map((y, i) => `${i === 0 ? 'M' : 'L'} ${74 + i * 64} ${y}`).join(' ');
                return (
                  <g key={si}>
                    <path d={d} fill="none" stroke={s.color} strokeWidth={s.w} strokeLinecap="round" />
                    {s.ys.map((y, i) => (
                      <circle key={i} cx={74 + i * 64} cy={y} r={i === 4 ? 3.8 : 2.3} fill={s.color} />
                    ))}
                  </g>
                );
              })}

              {/* Вертикальный курсор N = 64 */}
              <line x1={74 + 4 * 64} y1="14" x2={74 + 4 * 64} y2="116" stroke="var(--m-accent)" strokeDasharray="3 3" strokeOpacity="0.65" />

              {/* 4-строчный HUD справа сверху */}
              <rect x="392" y="16" width="142" height="66" rx="8" fill="var(--m-well)" stroke="var(--m-border-strong)" />
              <text x="401" y="29" fontSize="8.5" fontWeight="700" fill="var(--m-accent-ink)" className="font-mono">Сетка N = 64</text>
              <text x="401" y="42" fontSize="8" fill="var(--m-ink-2)" className="font-mono">● Левые прям.   2.31·10⁻¹</text>
              <text x="401" y="53" fontSize="8" fill="var(--m-ink-2)" className="font-mono">● Средние прям. 1.12·10⁻³</text>
              <text x="401" y="64" fontSize="8" fill="var(--m-ink-2)" className="font-mono">● Трапеции      2.24·10⁻³</text>
              <text x="401" y="75" fontSize="8" fill="var(--m-accent-ink)" className="font-mono">● Симпсон       1.48·10⁻⁸</text>
            </svg>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: '4 бейджа эмпирического порядка p ≈ …', desc: 'Показывают реальный порядок точности каждой квадратуры: p ≈ 1 (левые), p ≈ 2 (средние и трапеции), p ≈ 4 (Симпсон). Просадка p сразу выявляет негладкость или особенность.' },
          { n: 2, title: 'Ось погрешности |Δ(N)| (log₁₀)', desc: 'Логарифмическая шкала степеней 10 — охватывает ошибки от 10⁰ до машинного порога Float64 (10⁻¹⁵).' },
          { n: 3, title: 'Ось разбиений N = 4..512 (log₂)', desc: '8 удвоений сетки. При удвоении N ошибка Симпсона падает в 2⁴ = 16 раз, а левых прямоугольников — в 2 раза.' },
          { n: 4, title: '4 сплошные линии методов с узлами', desc: 'Чем круче прямая уходит вниз, тем выше скорость сходимости. Выход в горизонтальную полку на 10⁻¹⁵ — предел точности double.' },
          { n: 5, title: 'Живой 4-строчный HUD «Сетка N = …»', desc: 'При наведении курсора на любую вертикаль N выводит точные абсолютные ошибки всех 4 методов в научной нотации.' },
        ]}
      />
    </div>
  );
}

/**
 * 5. Схема тепловой карты матрицы 4×4 Уилсона и плеера Гаусса (100% копия SlaeHeatmapPlayer.jsx).
 */
export function SlaeHeatmapSchematic() {
  const wilsonStep1 = [
    [1.0, 1.4, 1.2, 1.0, 4.6],
    [0.0, 0.2, -0.4, 0.0, -0.2],
    [0.0, -0.4, 2.8, 3.0, 5.4],
    [0.0, 0.0, 3.0, 5.0, 8.0],
  ];

  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · MAT-01 · HEATMAP</span>
        <span className="m-label">Точная схема тепловой карты (4×4 Уилсон) и плеера Гаусса</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 overflow-x-auto apple-scroll">
        <div className="min-w-[600px] apple-card rounded-xl p-3 space-y-2.5">
          {/* Точная шапка плеера с раздельными аппаратными кнопками */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">MAT-01 · HEATMAP PLAYER</span>
                <span className="text-[11px] font-semibold">Тепловая карта матрицы и плеер шагов Гаусса</span>
              </div>
              <div className="text-[9.5px] mt-0.5" style={{ color: 'var(--m-ink-3)' }}>
                Шаг 1 · Исключение столбца x₁ (ведущий элемент a₁₁ = 5.0000)
              </div>
            </div>

            <div className="flex items-center gap-1 text-[9.5px]">
              <span className="relative inline-flex items-center gap-1">
                <Pin n={1} className="absolute -top-3 left-2 z-10" />
                <span className="apple-btn-secondary px-1.5 py-1 font-mono">⏮</span>
                <span className="apple-btn-secondary px-2 py-1 font-mono">◀ Шаг</span>
                <span className="apple-btn-primary px-2.5 py-1 font-semibold">▶ Авто</span>
                <span className="apple-btn-secondary px-2 py-1 font-mono">Шаг ▶</span>
                <span className="apple-btn-secondary px-1.5 py-1 font-mono">⏭</span>
              </span>
              <span className="relative m-kbd ml-0.5">
                <Pin n={2} className="absolute -top-3 -right-1.5 z-10" />
                1 / 3
              </span>
            </div>
          </div>

          {/* Настоящая матрица Уилсона 4×5 после 1-го шага */}
          <div className="apple-canvas m-scope-frame rounded-xl p-3">
            <div className="grid grid-cols-[2.3rem_repeat(4,1fr)_8px_1.05fr] gap-1.5 text-[10px] font-mono text-center">
              <div className="text-[9px] flex items-center justify-center" style={{ color: 'var(--m-ink-4)' }}>i \ j</div>
              {['x₁', 'x₂', 'x₃', 'x₄'].map((col, j) => (
                <div
                  key={col}
                  className="py-0.5 rounded"
                  style={{
                    color: j === 0 ? 'var(--m-accent-ink)' : 'var(--m-ink-3)',
                    backgroundColor: j === 0 ? 'rgba(var(--m-accent-rgb), 0.1)' : 'transparent',
                  }}
                >
                  {col}
                </div>
              ))}
              <div />
              <div className="py-0.5 font-semibold" style={{ color: 'var(--m-accent-ink)' }}>B̃</div>

              {wilsonStep1.map((row, i) => (
                <React.Fragment key={i}>
                  <div
                    className="flex items-center justify-center rounded text-[9px]"
                    style={{
                      color: i === 0 ? 'var(--m-accent-ink)' : 'var(--m-ink-3)',
                      backgroundColor: i === 0 ? 'rgba(var(--m-accent-rgb), 0.1)' : 'transparent',
                    }}
                  >
                    i={i + 1}
                  </div>
                  {row.slice(0, 4).map((val, j) => {
                    const isPivot = i === 0 && j === 0;
                    const isZero = Math.abs(val) < 1e-9;
                    const style = isPivot
                      ? { backgroundColor: 'rgba(var(--m-accent-rgb), 0.24)', borderColor: 'var(--m-accent)', color: 'var(--m-accent-ink)', boxShadow: '0 0 12px -4px rgba(var(--m-accent-rgb), 0.65)' }
                      : isZero
                      ? { backgroundColor: 'var(--m-well)', borderColor: j === 0 ? 'rgba(var(--m-accent-rgb), 0.35)' : 'var(--m-border-subtle)', color: 'var(--m-ink-4)' }
                      : val < 0
                      ? { backgroundColor: 'rgba(255, 91, 61, 0.18)', borderColor: i === 0 ? 'rgba(var(--m-accent-rgb), 0.3)' : 'var(--m-border-subtle)' }
                      : { backgroundColor: 'rgba(56, 189, 248, 0.2)', borderColor: i === 0 ? 'rgba(var(--m-accent-rgb), 0.3)' : 'var(--m-border-subtle)' };
                    return (
                      <div key={j} className="relative rounded-lg py-1.5 border tabular-nums" style={style}>
                        {isPivot && <Pin n={3} className="absolute -top-2.5 -left-1.5 z-10" />}
                        {i === 0 && j === 1 && <Pin n={4} className="absolute -top-2.5 right-0 z-10" />}
                        {i === 1 && j === 0 && <Pin n={5} className="absolute -top-2 -left-1.5 z-10" />}
                        {isPivot && (
                          <span className="absolute top-0.5 right-1 text-[6.5px] font-semibold tracking-wider uppercase" style={{ color: 'var(--m-accent-ink)' }}>
                            PIVOT
                          </span>
                        )}
                        <span className={isPivot ? 'font-bold' : isZero ? 'opacity-65' : ''}>{val.toFixed(3)}</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-center"><span className="w-[1px] h-full" style={{ backgroundColor: 'var(--m-border-strong)' }} /></div>
                  <div
                    className="rounded-lg py-1.5 border font-semibold tabular-nums"
                    style={{
                      backgroundColor: row[4] < 0 ? 'rgba(255, 91, 61, 0.14)' : 'rgba(var(--m-accent-rgb), 0.14)',
                      borderColor: i === 0 ? 'rgba(var(--m-accent-rgb), 0.45)' : 'var(--m-border-strong)',
                      color: 'var(--m-accent-ink)',
                    }}
                  >
                    {row[4].toFixed(3)}
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[9.5px]">
            <span className="inline-flex items-center gap-1.5 font-mono" style={{ color: 'var(--m-ink-2)' }}>
              <Pin n={6} />
              <span>Множители: стр.2 = 7.0000 · стр.3 = 6.0000 · стр.4 = 5.0000</span>
            </span>
            <div className="flex items-center gap-2.5 text-[9px]" style={{ color: 'var(--m-ink-3)' }}>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm border" style={{ backgroundColor: 'rgba(var(--m-accent-rgb), 0.25)', borderColor: 'var(--m-accent)' }} />Ведущий</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ backgroundColor: 'rgba(56, 189, 248, 0.35)' }} />Полож. (+)</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ backgroundColor: 'rgba(255, 91, 61, 0.35)' }} />Отриц. (−)</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm border" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-strong)' }} />Обнулено (0)</span>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Кнопки плеера «⏮ / ◀ Шаг / ▶ Авто / Шаг ▶ / ⏭»', desc: 'Пошаговое управление прямым ходом Гаусса вручную или в режиме автопроигрывания (1.15с на шаг со звуковым тиком).' },
          { n: 2, title: 'Счётчик кадров «k / (n−1)»', desc: 'Текущий шаг преобразования: 0 — исходная (A | B), далее исключение столбцов x₁, x₂… до итоговой (Ã | B̃).' },
          { n: 3, title: 'Ячейка PIVOT (акцентная рамка)', desc: 'Текущий ведущий диагональный элемент aᵢᵢ — с меткой PIVOT в правом верхнем углу и подсветкой строки/столбца.' },
          { n: 4, title: 'Тепловая шкала знаков (+ синий / − красный)', desc: 'Интенсивность заливки пропорциональна log(1 + |aᵢⱼ|), что мгновенно показывает порядок величин в матрице.' },
          { n: 5, title: 'Обнулённые ячейки 0.000', desc: 'Исключённые элементы под диагональю (а в Гауссе — Жордане и над диагональю) приглушаются в тёмный фон.' },
          { n: 6, title: 'Строка множителей исключения', desc: 'Показывает точные коэффициенты, с которыми ведущая строка вычиталась из ведомых строк на данном шаге.' },
        ]}
      />
    </div>
  );
}

/**
 * 6. Схема вкладки «Интегралы» (100% копия App.jsx + Menu.jsx + VisualCard.jsx + ResultsTable.jsx).
 */
export function IntegralsControlSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · ИНТЕГРАЛЫ</span>
        <span className="m-label">Точная карта панели, KPI, графика и журнала</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 overflow-x-auto apple-scroll">
        <div className="min-w-[640px] space-y-2.5">
          {/* Подшапка режима шага */}
          <div className="apple-card rounded-xl px-3.5 py-2 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold">Численное интегрирование определённого интеграла</div>
              <div className="text-[9px]" style={{ color: 'var(--m-ink-3)' }}>Квадратурные формулы Ньютона — Котеса • Рунге и адаптивный шаг</div>
            </div>
            <span className="relative inline-flex">
              <Pin n={1} className="absolute -top-3 -left-1.5 z-10" />
              <MiniSegmented items={['Постоянный шаг', 'Переменный шаг']} activeIdx={0} />
            </span>
          </div>

          <div className="grid grid-cols-12 gap-2.5 items-start">
            {/* Левая панель Menu.jsx */}
            <div className="col-span-5 apple-card rounded-xl p-3 space-y-2 text-[9px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[10.5px]">Параметры расчёта</span>
                <span className="relative apple-btn-secondary px-2 py-0.5 font-mono">
                  <Pin n={2} className="absolute -top-3 -right-1 z-10" />
                  ⇅ a ↔ b
                </span>
              </div>

              <div className="m-section-head"><span className="m-label text-[7.5px]">01 · Интеграл и пределы</span></div>
              <div className="apple-well rounded-lg p-2 space-y-1.5 font-mono">
                <div className="flex items-center gap-2">
                  <div className="flex flex-col items-center leading-none text-[8px]" style={{ color: 'var(--m-ink-3)' }}>
                    <span>3.14</span>
                    <span className="font-serif italic text-xl leading-none" style={{ color: 'var(--m-accent-ink)' }}>∫</span>
                    <span>0</span>
                  </div>
                  <div className="flex-1 apple-input px-2 py-1 text-[9.5px]">sin(x) + 2</div>
                  <span className="font-serif italic" style={{ color: 'var(--m-ink-3)' }}>dx</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t text-[8px]" style={{ borderColor: 'var(--m-border-subtle)' }}>
                  <div className="apple-input px-1.5 py-0.5 flex justify-between"><span style={{ color: 'var(--m-ink-3)' }}>a</span><span>0</span></div>
                  <div className="apple-input px-1.5 py-0.5 flex justify-between"><span style={{ color: 'var(--m-ink-3)' }}>b</span><span>3.14</span></div>
                </div>
              </div>

              <div className="relative">
                <Pin n={3} className="absolute -top-2 -right-1 z-10" />
                <div className="m-section-head mb-1"><span className="m-label text-[7.5px]">02 · Готовые функции (9)</span></div>
                <div className="grid grid-cols-3 gap-1 font-mono text-[7.5px] text-center">
                  {['Болид (φ)', 'Болид (рег.)', 'Цепная', 'sin(x)+2', 'x² + 1', 'e⁻ˣ²'].map((p, idx) => (
                    <span
                      key={p}
                      className="px-1 py-1 rounded border truncate"
                      style={
                        idx === 3
                          ? { backgroundColor: 'var(--apple-blue-tint)', borderColor: 'var(--apple-blue)', color: 'var(--m-accent-ink)' }
                          : { backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }
                      }
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              <div className="relative space-y-1.5">
                <Pin n={4} className="absolute -top-2 -left-1.5 z-10" />
                <div className="m-section-head"><span className="m-label text-[7.5px]">03 · Численный метод и сетка</span></div>
                <div className="rounded-lg px-2 py-1.5 border flex items-center justify-between" style={{ backgroundColor: 'var(--apple-blue-tint)', borderColor: 'var(--apple-blue)' }}>
                  <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--m-accent-ink)' }}>
                    <span className="m-led !w-[5px] !h-[5px]" />Метод Симпсона
                  </span>
                  <span className="px-1.5 py-0.5 rounded font-mono text-[8px] font-semibold" style={{ backgroundColor: 'var(--m-accent)', color: 'var(--m-on-accent)' }}>
                    O(h⁴)
                  </span>
                </div>
                <div className="flex items-center justify-between font-mono text-[8px]" style={{ color: 'var(--m-ink-3)' }}>
                  <span>n = 16</span>
                  <span>h = 0.1963</span>
                </div>
                <div className="space-y-1 pt-0.5">
                  <div className="apple-btn-primary py-1.5 text-center text-[9.5px] font-semibold">Рассчитать интеграл</div>
                  <div className="apple-btn-secondary py-1 text-center text-[9px]">Сравнить все методы (6 в 1)</div>
                </div>
              </div>
            </div>

            {/* Правая область: 4 KPI + CH-03 + ResultsTable */}
            <div className="col-span-7 space-y-2">
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { lbl: '● РЕЗУЛЬТАТ', kbd: '∫ f(x)', val: '8.28000', accent: true },
                  { lbl: 'ТОЧНОЕ', kbd: 'I*', val: '8.28000', accent: false },
                  { lbl: 'АБС. ПОГР.', kbd: '|Δ|', val: '4.1·10⁻⁷', accent: false },
                  { lbl: 'ОТН. ПОГР.', kbd: 'δ, %', val: '0.0000%', accent: false },
                ].map((k) => (
                  <div key={k.lbl} className="apple-kpi-card rounded-lg p-1.5">
                    <div className="flex justify-between text-[7px] font-mono" style={{ color: 'var(--m-ink-3)' }}>
                      <span className="truncate">{k.lbl}</span>
                      <span className="m-kbd text-[6.5px] py-0 px-0.5">{k.kbd}</span>
                    </div>
                    <div className="text-[10px] font-mono font-semibold mt-0.5" style={{ color: k.accent ? 'var(--m-accent-ink)' : 'var(--m-ink)' }}>
                      {k.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="relative apple-card rounded-xl p-2.5 space-y-1.5">
                <Pin n={5} className="absolute -top-2.5 -right-1.5 z-10" />
                <div className="flex items-center justify-between gap-1">
                  <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">CH-03 · QUADRATURE</span>
                  <span className="text-[8.5px] font-mono" style={{ color: 'var(--m-accent-ink)' }}>f(x) = sin(x) + 2</span>
                </div>
                <div className="apple-canvas m-scope-frame rounded-lg px-2 py-1">
                  <svg viewBox="0 0 300 72" className="w-full h-auto block">
                    {/* Плашки пределов a и b */}
                    <rect x="22" y="4" width="32" height="12" rx="4" fill="var(--m-raised-solid)" stroke="var(--m-border-strong)" />
                    <text x="38" y="13" textAnchor="middle" fontSize="7.5" fill="var(--m-ink)" className="font-mono">a = 0</text>
                    <line x1="38" y1="16" x2="38" y2="62" stroke="var(--m-ink-3)" strokeDasharray="3 3" strokeOpacity="0.55" />
                    <rect x="236" y="4" width="44" height="12" rx="4" fill="var(--m-raised-solid)" stroke="var(--m-border-strong)" />
                    <text x="258" y="13" textAnchor="middle" fontSize="7.5" fill="var(--m-ink)" className="font-mono">b = 3.14</text>
                    <line x1="258" y1="16" x2="258" y2="62" stroke="var(--m-ink-3)" strokeDasharray="3 3" strokeOpacity="0.55" />
                    {/* Фигуры разбиения + узлы */}
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                      const x = 38 + i * 27.5;
                      const h = 22 + Math.sin(((i + 0.5) / 8) * Math.PI) * 20;
                      return (
                        <rect key={i} x={x} y={62 - h} width="27.5" height={h} fill="var(--m-accent)" fillOpacity="0.16" stroke="var(--m-accent-ink)" strokeOpacity="0.55" strokeWidth="0.9" />
                      );
                    })}
                    <path d="M 38 40 Q 148 12, 258 40" fill="none" stroke="var(--m-accent-ink)" strokeWidth="2" />
                    {[0, 2, 4, 6, 8].map((i) => {
                      const x = 38 + i * 27.5;
                      const y = 40 - Math.sin((i / 8) * Math.PI) * 14;
                      return <circle key={i} cx={x} cy={y} r="2.2" fill="var(--m-canvas-bg)" stroke="var(--m-accent-ink)" strokeWidth="1.2" />;
                    })}
                  </svg>
                </div>
              </div>

              <div className="relative apple-card rounded-xl p-2.5 text-[8.5px] font-mono space-y-1">
                <Pin n={6} className="absolute -top-2.5 -right-1.5 z-10" />
                <div className="flex flex-wrap items-center justify-between gap-1 pb-1 border-b" style={{ borderColor: 'var(--m-border-subtle)' }}>
                  <span className="font-sans font-semibold text-[10px]">Журнал вычислений</span>
                  <div className="flex items-center gap-1 text-[8px] font-sans">
                    <span className="apple-btn-secondary px-1.5 py-0.5">На весь экран</span>
                    <span className="apple-btn-secondary px-1.5 py-0.5">Копировать MD</span>
                    <span className="apple-btn-secondary px-1.5 py-0.5">CSV</span>
                    <span className="apple-btn-secondary px-1.5 py-0.5">Очистить</span>
                  </div>
                </div>
                <div className="flex justify-between pt-0.5" style={{ color: 'var(--m-ink-2)' }}>
                  <span>Параболы (Симпсон) · Лучший</span>
                  <span style={{ color: 'var(--m-accent-ink)' }}>8.279999</span>
                  <span>4.1·10⁻⁷</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Режим «Постоянный шаг / Переменный шаг»', desc: 'Скользящая плашка переключает панель между 4 формулами фиксированной сетки (n) и 2 автоалгоритмами точности ε (Рунге и локально-адаптивный).' },
          { n: 2, title: 'Секция «01 · Интеграл» и кнопка «⇅ a ↔ b»', desc: 'Символьная запись интеграла с полем f(x) и пределами a, b; кнопка ⇅ мгновенно меняет пределы местами для проверки антисимметрии.' },
          { n: 3, title: 'Секция «02 · Готовые функции» (9 пресетов)', desc: 'Сетка 3×3: верхний ряд содержит задачи ЛР №1 (болид и цепная линия), ниже — 6 классических тестовых интегралов.' },
          { n: 4, title: 'Секция «03 · Метод и сетка» + кнопки запуска', desc: 'Выбор формулы (с LED-точкой), ползунок n с авторасчётом шага h = |b−a|/n и две кнопки: «Рассчитать интеграл» и «Сравнить все методы (6 в 1)».' },
          { n: 5, title: '4 KPI + интерактивный график CH-03 · QUADRATURE', desc: 'Мгновенно перерисовывает фигуры разбиения, узлы и плашки пределов a, b прямо во время движения ползунка n.' },
          { n: 6, title: 'Журнал вычислений («На весь экран», «Копировать MD», «CSV», «Очистить»)', desc: 'Автоматически ранжирует записи (Лучший / Средний / Худший), поддерживает полноэкранный режим, копирование Markdown и экспорт CSV.' },
        ]}
      />
    </div>
  );
}

/**
 * 7. Схема вкладки «ОДУ» (100% копия OdeWorkspace.jsx).
 */
export function OdeWorkspaceSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · ОДУ · ЗАДАЧА КОШИ</span>
        <span className="m-label">Точная карта классов ОДУ, графика траекторий и таблицы узлов</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 overflow-x-auto apple-scroll">
        <div className="min-w-[640px] grid grid-cols-12 gap-2.5 items-start">
          {/* Левая панель ОДУ */}
          <div className="col-span-5 apple-card rounded-xl p-3 space-y-2 text-[9px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[10.5px]">Задача Коши для ОДУ</span>
              <Pin n={1} />
            </div>
            <MiniSegmented items={['ОДУ 1-го пор.', 'ОДУ 2-го пор.', 'Система 3-х']} activeIdx={0} className="w-full justify-between" />
            <div className="m-section-head"><span className="m-label text-[7.5px]">01 · Численный метод</span></div>
            <div className="relative space-y-1">
              <Pin n={2} className="absolute -top-2.5 -right-1.5 z-10" />
              <div className="rounded-lg px-2 py-1 border flex justify-between items-center" style={{ backgroundColor: 'var(--apple-blue-tint)', borderColor: 'var(--apple-blue)' }}>
                <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--m-accent-ink)' }}><span className="m-led !w-[5px] !h-[5px]" />Метод Эйлера</span>
                <span className="px-1.5 py-0.5 rounded font-mono text-[7.5px] font-semibold" style={{ backgroundColor: 'var(--m-accent)', color: 'var(--m-on-accent)' }}>O(h)</span>
              </div>
              <div className="rounded-lg px-2 py-1 border flex justify-between items-center" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}>
                <span>Метод Рунге — Кутта 4</span>
                <span className="font-mono text-[7.5px]">O(h⁴)</span>
              </div>
            </div>
            <div className="relative space-y-1 pt-0.5">
              <Pin n={3} className="absolute -top-2 -left-1.5 z-10" />
              <div className="apple-btn-primary py-1 text-center font-semibold">Решить задачу Коши</div>
              <div className="apple-btn-secondary py-1 text-center">Сравнить Эйлера и Рунге — Кутта</div>
              <div className="apple-btn-secondary py-1 text-center">Подобрать шаг метода Эйлера</div>
            </div>
          </div>

          {/* Правая область ОДУ */}
          <div className="col-span-7 space-y-2">
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { lbl: '● ЧИСЛ.', kbd: 'y(b)', val: '1.6018', accent: true },
                { lbl: 'ЭТАЛОН', kbd: 'y*', val: '1.6487', accent: false },
                { lbl: 'МАКС. ПОГР.', kbd: '|Δ|', val: '5.3·10⁻²', accent: false },
                { lbl: 'ШАГ СЕТКИ', kbd: 'h, n', val: '0.1000', accent: false },
              ].map((k) => (
                <div key={k.lbl} className="apple-kpi-card rounded-lg p-1.5">
                  <div className="flex justify-between text-[7px] font-mono" style={{ color: 'var(--m-ink-3)' }}>
                    <span className="truncate">{k.lbl}</span>
                    <span className="m-kbd text-[6.5px] py-0 px-0.5">{k.kbd}</span>
                  </div>
                  <div className="text-[10px] font-mono font-semibold mt-0.5" style={{ color: k.accent ? 'var(--m-accent-ink)' : 'var(--m-ink)' }}>{k.val}</div>
                </div>
              ))}
            </div>

            {/* CH-04 · TRAJECTORY с 3 кривыми (Эталон зелёный, Эйлер янтарный пунктир, РК4 голубой) */}
            <div className="relative apple-card rounded-xl p-2.5 space-y-1.5">
              <Pin n={4} className="absolute -top-2.5 -right-1.5 z-10" />
              <div className="flex items-center justify-between gap-1 text-[8.5px]">
                <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8.5px]">CH-04 · TRAJECTORY</span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-0.5 bg-emerald-500 inline-block" />Эталон</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-0.5 bg-amber-500 inline-block" />Эйлер</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-0.5 bg-sky-500 inline-block" />РК4</span>
                </div>
              </div>
              <div className="apple-canvas m-scope-frame rounded-lg px-2 py-1">
                <svg viewBox="0 0 300 72" className="w-full h-auto block">
                  <line x1="22" y1="10" x2="22" y2="60" stroke="var(--m-ink-4)" strokeOpacity="0.35" />
                  <line x1="22" y1="60" x2="286" y2="60" stroke="var(--m-ink-4)" strokeOpacity="0.35" />
                  <path d="M 24 54 Q 145 14, 282 18" fill="none" stroke="#10b981" strokeWidth="2.1" />
                  <path d="M 24 54 Q 145 16, 282 19" fill="none" stroke="#0ea5e9" strokeWidth="1.6" />
                  <path d="M 24 54 Q 152 24, 282 29" fill="none" stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="4 3" />
                  {[0, 1, 2, 3, 4, 5].map((i) => {
                    const x = 24 + i * 51.6;
                    const yR = 54 - Math.sin((i / 5) * 1.9) * 35;
                    const yE = 54 - Math.sin((i / 5) * 1.75) * 26;
                    return (
                      <g key={i}>
                        <circle cx={x} cy={yR} r="2.4" fill="#0ea5e9" />
                        <circle cx={x} cy={yE} r="2.4" fill="#f59e0b" />
                      </g>
                    );
                  })}
                  <line x1="178.8" y1="10" x2="178.8" y2="60" stroke="#38bdf8" strokeDasharray="3 2" strokeOpacity="0.65" />
                </svg>
              </div>
            </div>

            <div className="relative apple-card rounded-xl p-2 text-[8.5px] font-mono flex items-center justify-between">
              <Pin n={5} className="absolute -top-2.5 -right-1.5 z-10" />
              <span className="font-sans font-semibold text-[10px]">Таблица узлов решения</span>
              <div className="flex items-center gap-1 font-sans text-[8px]">
                <span className="apple-well px-1.5 py-0.5 rounded font-mono">Узлов: 11</span>
                <span className="apple-btn-secondary px-1.5 py-0.5">Копировать MD</span>
                <span className="apple-btn-secondary px-1.5 py-0.5">На весь экран</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Переключатель класса задачи Коши', desc: 'Скользящая плашка между ОДУ 1-го порядка (y′ = f(x,y)), ОДУ 2-го порядка (y″ = f(x,y,z)) и Системой 3-х ОДУ (x′, y′, z′).' },
          { n: 2, title: 'Выбор схемы: Эйлер O(h) / Рунге — Кутта O(h⁴)', desc: 'Мгновенно пересчитывает узлы на сетках h и h/2 и обновляет правило Рунге и все 4 KPI-карточки.' },
          { n: 3, title: '3 кнопки расчёта и автоподбора шага', desc: 'Одиночное решение, одновременное сравнение Эйлера и РК4 в журнале, либо автоматический подбор шага Эйлера до сближения с РК4.' },
          { n: 4, title: 'Осциллограф CH-04 · TRAJECTORY', desc: 'На одном поле рисует Эталон SymPy (зелёная), метод РК4 (голубая) и метод Эйлера (янтарный пунктир) с двусторонней подсветкой узлов.' },
          { n: 5, title: 'Таблица узлов + Журнал расчётов ОДУ', desc: 'Синхронизирована с наведением по графику, выводит оценку Рунге и |Δᵢ| в научной нотации, поддерживает «Копировать MD», «CSV» и «На весь экран».' },
        ]}
      />
    </div>
  );
}

/**
 * 8. Схема вкладки «Нелинейные уравнения» (100% копия NonlinearWorkspace.jsx + NonlinearChart.jsx).
 */
export function NonlinearWorkspaceSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · ЛР №4 · НЕЛИНЕЙНЫЕ УРАВНЕНИЯ</span>
        <span className="m-label">Точная карта панели параметров, графиков CH-06 / CH-07 и таблиц</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 overflow-x-auto apple-scroll">
        <div className="min-w-[660px] space-y-2.5">
          {/* Подшапка с 5 режимами */}
          <div className="relative apple-card rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[9px]">
            <Pin n={1} className="absolute -top-2.5 -right-1.5 z-10" />
            <div>
              <div className="font-semibold text-[10.5px]">Численные методы решения нелинейных уравнений f(x) = 0</div>
              <div className="text-[8px]" style={{ color: 'var(--m-ink-3)' }}>ЛР №4 • Отделение корней • Касательных • Дихотомии • Хорд</div>
            </div>
            <MiniSegmented items={['Отделение', 'Касательных', 'Дихотомии', 'Хорд', 'Сравнение']} activeIdx={1} />
          </div>

          <div className="grid grid-cols-12 gap-2.5 items-start">
            {/* Левая панель параметров */}
            <div className="col-span-5 apple-card rounded-xl p-3 space-y-2 text-[9px]">
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-[10.5px]">Параметры расчёта</span>
                <span className="apple-btn-secondary px-1.5 py-0.5 text-[8px] font-mono">⇅ a ↔ b</span>
              </div>

              <div className="relative space-y-1">
                <Pin n={2} className="absolute -top-2 -right-1.5 z-10" />
                <div className="m-section-head"><span className="m-label text-[7.5px]">01 · Примеры · 02 · f(x) = 0</span></div>
                <div className="grid grid-cols-2 gap-1 font-mono text-[8px]">
                  <div className="rounded-lg px-2 py-1 border" style={{ background: 'var(--m-raised)', borderColor: 'rgba(var(--m-accent-rgb), 0.55)' }}>
                    <div className="text-[7px]" style={{ color: 'var(--m-accent-ink)' }}>КОНТР. №1</div>
                    <div>x³ − 12x − 8 = 0</div>
                  </div>
                  <div className="rounded-lg px-2 py-1 border" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}>
                    <div className="text-[7px]">КОНТР. №2</div>
                    <div>x³ + 4x − 6 = 0</div>
                  </div>
                </div>
                <div className="apple-well rounded-lg px-2 py-1 font-mono text-[8px] flex justify-between">
                  <span>x^3 - 12*x - 8</span>
                  <span style={{ color: 'var(--m-ink-3)' }}>f′ = 3x²−12</span>
                </div>
              </div>

              <div className="relative space-y-1">
                <Pin n={3} className="absolute -top-2 -right-1.5 z-10" />
                <div className="m-section-head"><span className="m-label text-[7.5px]">03 · [a; b], ε · 04 · x₀</span></div>
                <div className="grid grid-cols-3 gap-1 font-mono text-[8px]">
                  <span className="apple-well rounded px-1.5 py-0.5">a = −1</span>
                  <span className="apple-well rounded px-1.5 py-0.5">b = 1</span>
                  <span className="apple-well rounded px-1.5 py-0.5">ε = 10⁻⁶</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[8px]">
                  <span className="rounded px-1.5 py-0.5 border text-center" style={{ borderColor: 'rgba(var(--m-accent-rgb), 0.55)', color: 'var(--m-accent-ink)' }}>Оба конца (a и b)</span>
                  <span className="apple-well rounded px-1.5 py-0.5 text-center" style={{ color: 'var(--m-ink-3)' }}>Своё x₀</span>
                </div>
              </div>

              <div className="relative pt-1 border-t space-y-1" style={{ borderColor: 'var(--m-border-subtle)' }}>
                <Pin n={4} className="absolute -top-2 -left-1.5 z-10" />
                <div className="apple-btn-primary py-1 text-center font-semibold">Вычислить корень</div>
                <div className="grid grid-cols-2 gap-1 text-[8px]">
                  <div className="apple-btn-secondary py-1 text-center">Сравнить (3 в 1)</div>
                  <div className="apple-btn-secondary py-1 text-center">Отделить корни</div>
                </div>
              </div>
            </div>

            {/* Правая рабочая область */}
            <div className="col-span-7 space-y-2">
              <div className="relative grid grid-cols-4 gap-1.5">
                <Pin n={5} className="absolute -top-2.5 -right-1.5 z-10" />
                {[
                  { lbl: '● КОРЕНЬ', kbd: 'x*', val: '-0.69459', accent: true },
                  { lbl: 'ИТЕРАЦИЙ', kbd: 'N', val: 'a: 4 · b: 5', accent: false },
                  { lbl: 'НЕВЯЗКА', kbd: '|f|', val: '1.78·10⁻¹⁵', accent: false },
                  { lbl: 'ПОГРЕШН.', kbd: 'Δx', val: '2.22·10⁻¹⁶', accent: false },
                ].map((k) => (
                  <div key={k.lbl} className="apple-kpi-card rounded-lg p-1.5">
                    <div className="flex justify-between text-[7px] font-mono" style={{ color: 'var(--m-ink-3)' }}>
                      <span className="truncate">{k.lbl}</span>
                      <span className="m-kbd text-[6.5px] py-0 px-0.5">{k.kbd}</span>
                    </div>
                    <div className="text-[9.5px] font-mono font-semibold mt-0.5 truncate" style={{ color: k.accent ? 'var(--m-accent-ink)' : 'var(--m-ink)' }}>{k.val}</div>
                  </div>
                ))}
              </div>

              {/* CH-06 · TANGENT (NEWTON) */}
              <div className="relative apple-card rounded-xl p-2.5 space-y-1.5">
                <Pin n={6} className="absolute -top-2.5 -right-1.5 z-10" />
                <div className="flex items-center justify-between gap-1 text-[8px]">
                  <span className="m-ch-tag !min-h-[20px] !py-0.5 !px-2 !text-[8px]">CH-06 · TANGENT</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />от a</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />от b</span>
                    <MiniSegmented items={['Весь отрезок', 'У корня']} activeIdx={0} />
                  </div>
                </div>
                <div className="apple-canvas m-scope-frame rounded-lg px-2 py-1">
                  <svg viewBox="0 0 300 72" className="w-full h-auto block">
                    <line x1="16" y1="30" x2="288" y2="30" stroke="var(--m-ink-4)" strokeOpacity="0.45" />
                    <path d="M 20 12 Q 150 38, 282 64" fill="none" stroke="var(--m-accent-ink)" strokeWidth="2" />
                    <line x1="252" y1="58" x2="54" y2="30" stroke="#fb7185" strokeWidth="1.4" />
                    <line x1="78" y1="22" x2="114" y2="30" stroke="#38bdf8" strokeWidth="1.5" />
                    <circle cx="110" cy="30" r="3.4" fill="var(--m-accent)" />
                    <circle cx="54" cy="30" r="2.2" fill="#fb7185" />
                    <circle cx="114" cy="30" r="2.2" fill="#38bdf8" />
                  </svg>
                </div>
              </div>

              {/* Сравнение 4.1 / 4.2 + Таблица итераций + Журнал */}
              <div className="relative apple-card rounded-xl p-2 text-[8.5px] flex items-center justify-between gap-2">
                <Pin n={7} className="absolute -top-2.5 -right-1.5 z-10" />
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[9.5px] truncate">Карточки 4.1/4.2 · Таблица · Журнал</span>
                </div>
                <div className="flex items-center gap-1 text-[8px] shrink-0">
                  <span className="apple-btn-secondary px-1.5 py-0.5">Шаг 5/5</span>
                  <span className="apple-btn-secondary px-1.5 py-0.5">MD</span>
                  <span className="apple-btn-secondary px-1.5 py-0.5">На весь экран</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Переключатель 5 режимов ЛР №4', desc: 'Отделение корней (модуль 3.1), Метод касательных (Часть 1), Метод дихотомии (Часть 2), Метод хорд (Часть 3) и Сравнение всех методов.' },
          { n: 2, title: '6 редактируемых пресетов и ввод f(x) = 0', desc: '2 контрольных примера из «Постановки задачи» + 4 собственных. После расчёта ниже сразу отображаются символьные производные f′(x) и f″(x).' },
          { n: 3, title: 'Границы [a; b], точность ε и выбор x₀', desc: 'Редактируемые границы, быстрые кнопки ε (10⁻³..10⁻¹²) и выбор начальной точки Ньютона (оба конца сразу, левый a, правый b или своё x₀).' },
          { n: 4, title: 'Закреплённый футер с кнопками расчёта', desc: 'Не уходит за экран: статус готовности и 3 кнопки («Вычислить корень», «Сравнить (3 в 1)», «Отделить корни») всегда под рукой без скролла страницы.' },
          { n: 5, title: '4 аппаратные KPI-карточки', desc: 'Вспыхивают импульсом при каждом расчёте и показывают корень x*, итерации (для Ньютона сразу от a и от b), невязку |f(x*)| и погрешность Δx.' },
          { n: 6, title: 'Осциллографы CH-06 и CH-07', desc: 'На CH-06 рисуются касательные, вложенные отрезки или хорды с масштабом «Весь отрезок / У корня» и HUD координат; в «Сравнении» добавляется график сходимости CH-07.' },
          { n: 7, title: 'Пошаговый слайдер, таблицы и Журнал', desc: 'Ползунок «Шаг на графике», карточки 4.1/4.2 (клик переключает таблицу итераций), Журнал с оценками Лучший/Средний/Худший и экспорт MD / CSV / «На весь экран».' },
        ]}
      />
    </div>
  );
}
