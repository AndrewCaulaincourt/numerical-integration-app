import React from 'react';

/**
 * Компактная пронумерованная выноска-маркер (① ② ③...) в стиле Mullion Studio.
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
 * Единая таблица-легенда расшифровки выносок под векторной схемой.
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
 * 1. Карта верхней командной панели (StudioHeader) — для раздела «Студия v2.0».
 */
export function StudioHeaderSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · STUDIO HEADER</span>
        <span className="m-label">Интерактивная карта командной панели</span>
      </div>

      {/* Точная мини-копия парящего дока StudioHeader */}
      <div className="apple-canvas m-scope-frame rounded-xl p-4 sm:p-5 overflow-x-auto apple-scroll">
        <div
          className="min-w-[660px] rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--m-card-solid)',
            borderColor: 'var(--m-border-strong)',
            boxShadow: 'var(--m-shadow-card)',
          }}
        >
          {/* Левая зона: Бренд + API пинг */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative flex items-center gap-2 pr-1">
              <Pin n={1} className="absolute -top-3 -left-1.5 z-10" />
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center font-serif italic text-xs font-semibold"
                style={{ backgroundColor: '#1B1D21', color: '#F2F3F5', border: '1px solid rgba(255,255,255,0.14)' }}
              >
                ∫<span style={{ color: 'var(--m-accent)' }}>.</span>
              </span>
              <div className="leading-tight">
                <div className="text-[11px] font-semibold">
                  Numerical Studio <span className="font-mono text-[9px]" style={{ color: 'var(--m-accent-ink)' }}>v2.0</span>
                </div>
                <div className="text-[8px] font-mono uppercase tracking-wider" style={{ color: 'var(--m-ink-3)' }}>
                  SYMPY · FASTAPI
                </div>
              </div>
            </div>

            <div
              className="relative flex items-center gap-1.5 px-2 py-1 rounded-full border font-mono text-[10px]"
              style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}
            >
              <Pin n={2} className="absolute -top-3 -right-1.5 z-10" />
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--m-ok)' }} />
              <span>API 4ms</span>
            </div>
          </div>

          {/* Центр: 4 вкладки со скользящей плашкой */}
          <div
            className="relative flex items-center gap-1 p-1 rounded-xl border text-[10px] font-medium shrink-0"
            style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}
          >
            <Pin n={3} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
            <span
              className="px-2 py-1 rounded-lg border relative"
              style={{
                backgroundColor: 'var(--m-raised-solid)',
                borderColor: 'var(--m-border-strong)',
                color: 'var(--m-ink)',
              }}
            >
              <span
                className="block mx-auto mb-0.5 h-[2px] w-4 rounded-full"
                style={{ backgroundColor: 'var(--m-accent)' }}
              />
              ЛР №1 <span className="font-mono opacity-70">1</span>
            </span>
            <span className="px-2 py-1" style={{ color: 'var(--m-ink-3)' }}>Интегралы 2</span>
            <span className="px-2 py-1" style={{ color: 'var(--m-ink-3)' }}>ОДУ 3</span>
            <span className="px-2 py-1" style={{ color: 'var(--m-ink-3)' }}>СЛАУ 4</span>
          </div>

          {/* Правая зона: Команды ⌘K, Вид, Справка */}
          <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
            <span
              className="relative px-2 py-1.5 rounded-lg border flex items-center gap-1.5 font-mono"
              style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}
            >
              <Pin n={4} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
              <span>Команды…</span>
              <span className="m-kbd text-[9px] py-0 px-1">⌘K</span>
            </span>
            <span
              className="relative px-2 py-1.5 rounded-lg border flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--m-raised-solid)', borderColor: 'var(--m-border-strong)' }}
            >
              <Pin n={5} className="absolute -top-3 left-1/2 -translate-x-1/2 z-10" />
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--m-accent)' }} />
              <span>Вид</span>
            </span>
            <span
              className="relative px-2 py-1.5 rounded-lg border font-medium"
              style={{ backgroundColor: 'var(--m-raised-solid)', borderColor: 'var(--m-border-strong)' }}
            >
              <Pin n={6} className="absolute -top-3 -right-1 z-10" />
              Справка
            </span>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Логотип Numerical Studio v2.0', desc: 'Клик плавно прокручивает рабочую сцену в самое начало страницы.' },
          { n: 2, title: 'Живой индикатор API (пинг в мс)', desc: 'Каждые 30с опрашивает GET /api/health (зелёный — SymPy активен, красный — OFFLINE). Клик делает внеочередной пинг.' },
          { n: 3, title: 'Переключатель 4 модулей (клавиши 1–4)', desc: 'Плавная скользящая плашка между «ЛР №1», «Интегралы», «ОДУ» и «СЛАУ» без потери введённых данных на других вкладках.' },
          { n: 4, title: 'Командная палитра (⌘K / Ctrl+K)', desc: 'Мгновенный поиск по всем модулям, пресетам ЛР №1, смене темы и студийных акцентов с клавиатуры.' },
          { n: 5, title: 'Поповер «Вид» (Настройки студии)', desc: 'Темы Graphite / Frost, 4 акцента (Lime / Ice / Mint / Amber), тумблеры «Сетка фона» и «Тактильный звук».' },
          { n: 6, title: 'Кнопка «Справка» (клавиша ?)', desc: 'Открывает этот математический справочник сразу на разделе текущего активного модуля.' },
        ]}
      />
    </div>
  );
}

/**
 * 2. Схема устройства экрана ЛР №1 · Задача 1 («Полёт болида»).
 */
export function BolideWorkspaceSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · ЛР №1 · БОЛИД</span>
        <span className="m-label">Расположение блоков, графиков и кнопок</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 space-y-3 overflow-x-auto apple-scroll">
        <div className="min-w-[600px] space-y-3">
          {/* Верхний ряд: 4 KPI */}
          <div className="relative grid grid-cols-4 gap-2">
            <Pin n={1} className="absolute -top-2.5 -left-1.5 z-10" />
            {[
              { lbl: 'ЭТАЛОН', kbd: 't_точн', val: '116.2872 ч', accent: false },
              { lbl: '● СИМПСОН', kbd: 'n = 16', val: '116.2773 ч', accent: true },
              { lbl: 'УДВОЕНИЕ', kbd: 'δS ≤ ε', val: 'N = 16', accent: false },
              { lbl: 'АНАЛИТ. ЧАСТЬ', kbd: 't_ан', val: '122.87 ч', accent: false },
            ].map((k) => (
              <div
                key={k.lbl}
                className="rounded-xl p-2.5 border"
                style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-1 text-[9px] font-mono" style={{ color: 'var(--m-ink-3)' }}>
                  <span>{k.lbl}</span>
                  <span className="m-kbd text-[8px] py-0 px-1">{k.kbd}</span>
                </div>
                <div
                  className="text-xs font-mono font-semibold mt-1"
                  style={{ color: k.accent ? 'var(--m-accent-ink)' : 'var(--m-ink)' }}
                >
                  {k.val}
                </div>
              </div>
            ))}
          </div>

          {/* Средний ряд: CH-01 (слева) + EQ-01 (справа) */}
          <div className="grid grid-cols-12 gap-2.5">
            <div
              className="col-span-7 relative rounded-xl p-3 border space-y-2"
              style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
            >
              <Pin n={3} className="absolute -top-2.5 -left-1.5 z-10" />
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[9px] font-mono font-semibold" style={{ color: 'var(--m-accent-ink)' }}>
                  ● CH-01 · INTEGRAND
                </span>
                <span
                  className="relative text-[9px] font-mono px-1.5 py-0.5 rounded border"
                  style={{ backgroundColor: 'var(--m-ember-soft)', borderColor: 'var(--m-ember)', color: 'var(--m-ember-ink)' }}
                >
                  <Pin n={2} className="absolute -top-2.5 -right-2 z-10" />
                  + Показать 1/√(1−u)
                </span>
              </div>
              <svg viewBox="0 0 320 76" className="w-full h-auto block">
                <line x1="20" y1="62" x2="306" y2="62" stroke="var(--m-ink-4)" strokeOpacity="0.35" />
                <line x1="20" y1="10" x2="20" y2="62" stroke="var(--m-ink-4)" strokeOpacity="0.35" />
                {/* Пунктирная кривая особенности 1/sqrt(1-u) */}
                <path
                  d="M 24 58 Q 210 52, 278 36 T 302 8"
                  fill="none"
                  stroke="var(--m-ember)"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                />
                {/* Гладкая регуляризованная кривая */}
                <path
                  d="M 24 58 Q 110 22, 302 18"
                  fill="none"
                  stroke="var(--m-accent-ink)"
                  strokeWidth="2.2"
                />
                {/* Перекрестие наведения */}
                <line x1="168" y1="10" x2="168" y2="62" stroke="var(--m-accent)" strokeDasharray="2 2" strokeOpacity="0.7" />
                <circle cx="168" cy="24" r="3.5" fill="var(--m-accent)" />
                <text x="168" y="73" textAnchor="middle" fontSize="8" fill="var(--m-ink-3)" className="font-mono">
                  u = r / R → (наведите курсор для высоты r в км)
                </text>
              </svg>
            </div>

            <div
              className="col-span-5 relative rounded-xl p-3 border flex flex-col justify-between"
              style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}
            >
              <Pin n={4} className="absolute -top-2.5 -right-1.5 z-10" />
              <div className="flex items-center justify-between text-[9px] font-mono" style={{ color: 'var(--m-ink-3)' }}>
                <span>РАБОЧАЯ МОДЕЛЬ</span>
                <span style={{ color: 'var(--m-accent-ink)' }}>● EQ-01</span>
              </div>
              <div className="text-center font-serif text-xs py-2">
                t = t<sub>ан,1</sub> − K<sub>t</sub> ∫ g₁(u) du
              </div>
              <div className="text-[9px] font-mono flex justify-between" style={{ color: 'var(--m-ink-3)' }}>
                <span>K_t ≈ 74.1 ч</span>
                <span>u₀ = 0.0166</span>
              </div>
            </div>
          </div>

          {/* Нижний ряд: SIM-01 трек + таблица + мост */}
          <div className="grid grid-cols-12 gap-2.5">
            <div
              className="col-span-7 relative rounded-xl p-3 border space-y-1.5"
              style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
            >
              <Pin n={5} className="absolute -top-2.5 -left-1.5 z-10" />
              <div className="flex items-center justify-between gap-2 text-[9px] font-mono">
                <span style={{ color: 'var(--m-accent-ink)' }}>● SIM-01 · ORBITAL FALL</span>
                <span style={{ color: 'var(--m-ink-3)' }}>[▶ Пуск] [1× 2× 4×] [Финал 96%]</span>
              </div>
              <svg viewBox="0 0 320 38" className="w-full h-auto block">
                <circle cx="28" cy="19" r="10" fill="#2563EB" stroke="#93C5FD" strokeWidth="1" />
                <line x1="42" y1="19" x2="300" y2="19" stroke="var(--m-ink-4)" strokeDasharray="3 3" />
                <line x1="120" y1="19" x2="178" y2="19" stroke="var(--m-accent)" strokeWidth="3" strokeOpacity="0.6" />
                <circle cx="120" cy="19" r="4" fill="var(--m-accent)" />
                <circle cx="300" cy="19" r="3" fill="none" stroke="var(--m-ink-3)" />
                <text x="120" y="9" textAnchor="middle" fontSize="8" fill="var(--m-accent-ink)" className="font-mono">v(t) км/с</text>
              </svg>
            </div>

            <div
              className="col-span-5 relative rounded-xl p-3 border flex flex-col justify-between gap-1.5"
              style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
            >
              <Pin n={6} className="absolute -top-2.5 -right-1.5 z-10" />
              <div className="flex items-center justify-between text-[9px] font-mono">
                <span className="font-semibold">Сравнение 9 методов</span>
                <span style={{ color: 'var(--m-ink-3)' }}>[MD] [CSV]</span>
              </div>
              <div className="space-y-1 text-[9px] font-mono">
                <div className="flex justify-between px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--apple-blue-tint)', color: 'var(--m-accent-ink)' }}>
                  <span>Симпсон (n=16)</span><span>0.0085% · Лучший</span>
                </div>
                <div className="flex justify-between px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--m-well)', color: 'var(--m-ink-3)' }}>
                  <span>Левые (n=16)</span><span>0.8078% · Худший</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: '4 карточки KPI (Эталон, Симпсон, Удвоение, t_ан)', desc: 'Показывают аналитический эталон t_точн = 116.2872 ч, точность Симпсона при n=16, итоговое N по правилу δS ≤ ε и выделенную аналитическую часть.' },
          { n: 2, title: 'Кнопка «+ Показать 1/√(1−u)»', desc: 'Накладывает оранжевую пунктирную кривую исходной особенности поверх регуляризованного остатка — сразу видна разница между сингулярной и гладкой функцией.' },
          { n: 3, title: 'Осциллограф CH-01 · INTEGRAND', desc: 'Отображает подынтегральную функцию текущей стратегии. При наведении мыши рисует перекрестие и выводит u = r/R, высоту r в км и значение f(u).' },
          { n: 4, title: 'Блок «Рабочая математическая модель» (EQ-01)', desc: 'Автоматически перестраивает точную формулу, пределы, константу K_t и аналитическую часть при переключении стратегии в левой панели.' },
          { n: 5, title: 'Симуляция падения болида (SIM-01)', desc: 'Кнопки «▶ Пуск», скорости 1×/2×/4×, «Финал 96%» и ползунок времени. Отображает реальную траекторию к Земле и 4 прибора: r(t), v(t), g(r) и физику особенности.' },
          { n: 6, title: 'Таблица 9 методов + кнопки «Копировать MD» / «CSV»', desc: 'Сравнивает 5 постоянных схем, удвоение Симпсона/трапеций, Рунге и адаптив. Подсвечивает лучший/худший результат и экспортирует таблицу в Markdown или Excel.' },
        ]}
      />
    </div>
  );
}

/**
 * 3. Схема 2D-сечения (CH-02) и 3D-катеноида (3D · CATENOID) — ЛР №1 · Задача 2.
 */
export function Catenary3DSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · 3D CATENOID</span>
        <span className="m-label">Управление 2D-профилем и 3D-моделью вращения</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 overflow-x-auto apple-scroll">
        <div className="min-w-[580px] grid grid-cols-12 gap-3">
          {/* Левая часть: 2D профиль CH-02 */}
          <div
            className="col-span-5 relative rounded-xl p-3 border flex flex-col justify-between"
            style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
          >
            <Pin n={1} className="absolute -top-2.5 -left-1.5 z-10" />
            <div className="text-[9px] font-mono" style={{ color: 'var(--m-accent-ink)' }}>
              ● CH-02 · 3D PROFILE
            </div>
            <svg viewBox="0 0 210 105" className="w-full h-auto block my-1">
              <line x1="14" y1="52" x2="198" y2="52" stroke="var(--m-ink-4)" strokeDasharray="4 3" />
              <path
                d="M 24 30 Q 108 26, 188 12 L 188 92 Q 108 78, 24 74 Z"
                fill="var(--m-accent)"
                fillOpacity="0.14"
                stroke="var(--m-accent-ink)"
                strokeWidth="1.6"
              />
              {/* Живой выделенный диск сечения под курсором */}
              <ellipse cx="112" cy="52" rx="7" ry="27" fill="var(--m-accent)" fillOpacity="0.28" stroke="var(--m-accent)" strokeWidth="1.8" />
              <line x1="112" y1="52" x2="112" y2="25" stroke="var(--m-accent)" strokeWidth="1.5" />
              <circle cx="112" cy="25" r="3" fill="var(--m-accent)" />
              <text x="112" y="102" textAnchor="middle" fontSize="8" fill="var(--m-ink-3)" className="font-mono">
                Q(x) = π·y²(x) под курсором
              </text>
            </svg>
          </div>

          {/* Правая часть: 3D-катеноид и панель его кнопок */}
          <div
            className="col-span-7 relative rounded-xl p-3 border space-y-2"
            style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] font-mono">
              <span
                className="relative px-1.5 py-0.5 rounded-lg border flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}
              >
                <Pin n={2} className="absolute -top-3 left-2 z-10" />
                <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--m-raised-solid)', color: 'var(--m-accent-ink)' }}>
                  Поверхность
                </span>
                <span style={{ color: 'var(--m-ink-3)' }}>Каркас</span>
                <span style={{ color: 'var(--m-ink-3)' }}>Диски (16)</span>
              </span>

              <div className="flex items-center gap-1">
                <span className="relative px-1.5 py-0.5 rounded border" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}>
                  <Pin n={3} className="absolute -top-3 left-1 z-10" />
                  ⏸ Стоп
                </span>
                <span className="relative px-1.5 py-0.5 rounded border" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}>
                  <Pin n={4} className="absolute -top-3 -right-1 z-10" />
                  + − Сброс
                </span>
              </div>
            </div>

            <div className="relative rounded-lg border p-2" style={{ backgroundColor: 'var(--m-canvas-bg)', borderColor: 'var(--m-border-subtle)' }}>
              <Pin n={5} className="absolute top-2 left-2 z-10" />
              <svg viewBox="0 0 260 76" className="w-full h-auto block">
                <line x1="34" y1="38" x2="228" y2="38" stroke="var(--m-ink-4)" strokeDasharray="3 3" />
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const x = 66 + i * 24;
                  const ry = 18 + Math.pow((i - 1.5) * 0.65, 2) * 3.5;
                  return (
                    <ellipse
                      key={i}
                      cx={x}
                      cy="38"
                      rx={ry * 0.36}
                      ry={ry}
                      fill="var(--m-accent)"
                      fillOpacity={0.08 + i * 0.02}
                      stroke="var(--m-accent-ink)"
                      strokeWidth="1.2"
                      strokeOpacity="0.85"
                    />
                  );
                })}
                <text x="234" y="41" fontSize="8" fill="var(--m-ink-3)" className="font-mono">Ox</text>
              </svg>
              <div className="relative flex justify-between text-[8.5px] font-mono pt-1" style={{ color: 'var(--m-ink-3)' }}>
                <Pin n={6} className="absolute -bottom-1.5 right-1/2 translate-x-1/2 z-10" />
                <span>YAW −33° · PITCH 19° · ZOOM 1.00×</span>
                <span style={{ color: 'var(--m-accent-ink)' }}>V = 4.419326 ед³</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: '2D-профиль вращения (CH-02)', desc: 'Показывает верхнюю и зеркальную ветви цепной линии. Наведение мыши выделяет вертикальный диск сечения и считает его радиус y(x) и площадь Q(x) = πy².' },
          { n: 2, title: 'Режимы 3D-рендера (Поверхность / Каркас / Диски)', desc: 'Переключает гладкий катеноид с направленным светом, чертёжную проволочную сетку (Wireframe) и аппроксимацию n цилиндрическими дисками Римана.' },
          { n: 3, title: 'Кнопка «⏸ Стоп / ▶ Вращать»', desc: 'Управляет плавным автоматическим вращением 3D-фигуры вокруг вертикальной оси.' },
          { n: 4, title: 'Масштаб «+ / −» и «Сброс»', desc: 'Приближает или отдаляет камеру (0.65×..1.85×), а «Сброс» или двойной клик по холсту возвращает исходный ракурс.' },
          { n: 5, title: 'Свободное 3D-вращение мышкой (360°)', desc: 'Зажмите левую кнопку мыши (или палец) на 3D-холсте и вращайте катеноид в любую сторону — видно даже внутреннюю полость.' },
          { n: 6, title: 'Нижний HUD углов и объёма', desc: 'Отображает текущие углы камеры YAW / PITCH, масштаб ZOOM и точный объём V (в режиме «Диски» — число цилиндров суммы Римана).' },
        ]}
      />
    </div>
  );
}

/**
 * 4. Схема Log-Log лаборатории сходимости (CH-05) — для «ЛР №1» и «Интегралы».
 */
export function ConvergenceLabSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · CH-05 · LOG-LOG</span>
        <span className="m-label">Как читать график сходимости и порядок точности p</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 space-y-2.5 overflow-x-auto apple-scroll">
        <div className="min-w-[560px] space-y-2.5">
          {/* Бейджи порядка точности p */}
          <div className="relative flex flex-wrap items-center gap-1.5 text-[9.5px] font-mono pt-1">
            <Pin n={1} className="mr-1" />
            {[
              { name: 'Левые', p: '1.00', color: '#F59E0B' },
              { name: 'Средние', p: '2.00', color: '#A78BFA' },
              { name: 'Трапеции', p: '2.00', color: '#38BDF8' },
              { name: 'Симпсон', p: '4.00', color: 'var(--m-accent-ink)' },
            ].map((b) => (
              <span
                key={b.name}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border"
                style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: b.color }} />
                <span>{b.name}:</span>
                <b style={{ color: b.color }}>p ≈ {b.p}</b>
              </span>
            ))}
          </div>

          {/* График наклонов O(h¹), O(h²), O(h⁴) + всплывающий HUD */}
          <div className="relative rounded-lg border p-2" style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}>
            <Pin n={2} className="absolute top-6 left-2 z-10" />
            <Pin n={3} className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10" />
            <Pin n={4} className="absolute top-12 left-[34%] z-10" />
            <Pin n={5} className="absolute top-2 right-2 z-10" />

            <svg viewBox="0 0 540 132" className="w-full h-auto block">
              <line x1="56" y1="14" x2="56" y2="108" stroke="var(--m-ink-4)" strokeOpacity="0.45" />
              <line x1="56" y1="108" x2="518" y2="108" stroke="var(--m-ink-4)" strokeOpacity="0.45" />
              {[24, 52, 80, 106].map((y, idx) => (
                <g key={y}>
                  <line x1="56" y1={y} x2="518" y2={y} stroke="var(--m-ink-4)" strokeOpacity="0.14" strokeDasharray="3 3" />
                  <text x="50" y={y + 3} textAnchor="end" fontSize="8.5" fill="var(--m-ink-3)" className="font-mono">
                    10^−{idx * 3}
                  </text>
                </g>
              ))}
              {[4, 8, 16, 32, 64, 128, 256, 512].map((nVal, i) => {
                const x = 72 + i * 62;
                return (
                  <text key={nVal} x={x} y="122" textAnchor="middle" fontSize="8.5" fill="var(--m-ink-3)" className="font-mono">
                    {nVal}
                  </text>
                );
              })}

              {/* 4 наклонные прямые сходимости */}
              <path d="M 72 24 L 506 48" fill="none" stroke="#F59E0B" strokeWidth="1.7" />
              <path d="M 72 34 L 506 78" fill="none" stroke="#38BDF8" strokeWidth="1.7" />
              <path d="M 72 40 L 506 84" fill="none" stroke="#A78BFA" strokeWidth="1.5" strokeDasharray="4 2" />
              <path d="M 72 46 L 382 104 L 506 105" fill="none" stroke="var(--m-accent-ink)" strokeWidth="2.4" />

              {/* Вертикальный курсор N = 64 */}
              <line x1="320" y1="14" x2="320" y2="108" stroke="var(--m-accent)" strokeDasharray="3 3" strokeOpacity="0.7" />
              <circle cx="320" cy="92" r="4" fill="var(--m-accent)" />

              {/* Мини-HUD справа сверху */}
              <rect x="386" y="16" width="124" height="54" rx="7" fill="var(--m-well)" stroke="var(--m-border-strong)" />
              <text x="394" y="29" fontSize="8.5" fontWeight="700" fill="var(--m-accent-ink)" className="font-mono">Сетка N = 64</text>
              <text x="394" y="42" fontSize="8" fill="var(--m-ink-2)" className="font-mono">Левые: 2.3·10⁻¹</text>
              <text x="394" y="53" fontSize="8" fill="var(--m-ink-2)" className="font-mono">Трап.: 4.5·10⁻³</text>
              <text x="394" y="64" fontSize="8" fill="var(--m-accent-ink)" className="font-mono">Симп.: 8.9·10⁻⁶</text>
            </svg>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Бейджи порядка точности p ≈ …', desc: 'Показывают вычисленный по данным порядок сходимости: p ≈ 1 (левые), p ≈ 2 (средние и трапеции), p ≈ 4 (Симпсон). Упавший p сразу выдаёт негладкость или особенность.' },
          { n: 2, title: 'Ось погрешности |Δ(N)| (log₁₀)', desc: 'Логарифмическая шкала степеней 10 — позволяет на одном графике видеть ошибки от 10⁻¹ до машинного нуля 10⁻¹⁵.' },
          { n: 3, title: 'Ось числа разбиений N = 4..512 (log₂)', desc: '8 последовательных удвоений сетки. При удвоении N ошибка Симпсона падает в 2⁴ = 16 раз, а левых — лишь в 2 раза.' },
          { n: 4, title: 'Угол наклона линий методов', desc: 'Чем круче прямая уходит вниз, тем эффективнее метод. Горизонтальный участок внизу (10⁻¹⁵) — предел точности Float64.' },
          { n: 5, title: 'Живой HUD «Сетка N = …»', desc: 'Наведите мышь на любой столбец N, чтобы увидеть точные погрешности всех 4 методов одновременно.' },
        ]}
      />
    </div>
  );
}

/**
 * 5. Схема тепловой карты матрицы и пошагового плеера Гаусса (MAT-01) — для «СЛАУ».
 */
export function SlaeHeatmapSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · MAT-01 · HEATMAP</span>
        <span className="m-label">Устройство тепловой карты матрицы и плеера Гаусса</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 space-y-3 overflow-x-auto apple-scroll">
        <div className="min-w-[560px] space-y-3">
          {/* Верхняя панель управления плеером */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
            <span style={{ color: 'var(--m-accent-ink)' }}>● MAT-01 · Шаг 1 · Исключение столбца x₁</span>
            <div className="flex items-center gap-1.5">
              <span
                className="relative px-2 py-1 rounded-lg border flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-strong)' }}
              >
                <Pin n={1} className="absolute -top-3 left-2 z-10" />
                <span>⏮</span>
                <span>◀ Шаг</span>
                <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: 'var(--m-accent)', color: 'var(--m-on-accent)' }}>
                  ▶ Авто
                </span>
                <span>Шаг ▶</span>
                <span>⏭</span>
              </span>
              <span className="relative m-kbd">
                <Pin n={2} className="absolute -top-3 -right-1.5 z-10" />
                1 / 3
              </span>
            </div>
          </div>

          {/* Мини-матрица 3x4 с цветами тепловой карты */}
          <div className="grid grid-cols-[2.2rem_1fr_1fr_1fr_8px_1fr] gap-1.5 text-[10px] font-mono text-center">
            <div />
            <div style={{ color: 'var(--m-accent-ink)' }}>x₁</div>
            <div style={{ color: 'var(--m-ink-3)' }}>x₂</div>
            <div style={{ color: 'var(--m-ink-3)' }}>x₃</div>
            <div />
            <div style={{ color: 'var(--m-accent-ink)' }}>B̃</div>

            {/* Строка 1 (ведущая) */}
            <div className="flex items-center justify-center" style={{ color: 'var(--m-accent-ink)' }}>i=1</div>
            <div
              className="relative rounded-lg py-2 border font-bold"
              style={{ backgroundColor: 'rgba(var(--m-accent-rgb), 0.24)', borderColor: 'var(--m-accent)', color: 'var(--m-accent-ink)' }}
            >
              <Pin n={3} className="absolute -top-2.5 -left-1.5 z-10" />
              <span className="block text-[7px] leading-none mb-0.5">PIVOT</span>
              1.000
            </div>
            <div
              className="relative rounded-lg py-2 border"
              style={{ backgroundColor: 'rgba(56, 189, 248, 0.22)', borderColor: 'rgba(var(--m-accent-rgb), 0.3)' }}
            >
              <Pin n={4} className="absolute -top-2.5 right-0 z-10" />
              1.400
            </div>
            <div className="rounded-lg py-2 border" style={{ backgroundColor: 'rgba(255, 91, 61, 0.2)', borderColor: 'rgba(var(--m-accent-rgb), 0.3)' }}>
              −0.800
            </div>
            <div className="flex justify-center"><span className="w-[1px] h-full" style={{ backgroundColor: 'var(--m-border-strong)' }} /></div>
            <div className="rounded-lg py-2 border font-semibold" style={{ backgroundColor: 'rgba(var(--m-accent-rgb), 0.14)', borderColor: 'var(--m-border-strong)', color: 'var(--m-accent-ink)' }}>
              4.600
            </div>

            {/* Строка 2 (обнулённый элемент под диагональю) */}
            <div className="flex items-center justify-center" style={{ color: 'var(--m-ink-3)' }}>i=2</div>
            <div
              className="relative rounded-lg py-2 border"
              style={{ backgroundColor: 'var(--m-well)', borderColor: 'rgba(var(--m-accent-rgb), 0.35)', color: 'var(--m-ink-4)' }}
            >
              <Pin n={5} className="absolute -bottom-2 -left-1.5 z-10" />
              0.000
            </div>
            <div className="rounded-lg py-2 border" style={{ backgroundColor: 'rgba(56, 189, 248, 0.16)', borderColor: 'var(--m-border-subtle)' }}>
              0.200
            </div>
            <div className="rounded-lg py-2 border" style={{ backgroundColor: 'rgba(255, 91, 61, 0.16)', borderColor: 'var(--m-border-subtle)' }}>
              −0.400
            </div>
            <div className="flex justify-center"><span className="w-[1px] h-full" style={{ backgroundColor: 'var(--m-border-strong)' }} /></div>
            <div className="rounded-lg py-2 border font-semibold" style={{ backgroundColor: 'rgba(var(--m-accent-rgb), 0.1)', borderColor: 'var(--m-border-subtle)', color: 'var(--m-accent-ink)' }}>
              −0.200
            </div>
          </div>

          <div className="relative text-[9.5px] font-mono pt-1 flex items-center justify-between" style={{ color: 'var(--m-ink-3)' }}>
            <Pin n={6} className="mr-1.5" />
            <span className="truncate flex-1">Множители: стр.2 = 7.0000 · стр.3 = 6.0000 · стр.4 = 5.0000</span>
            <span className="shrink-0">● Pivot · ● (+) · ● (−) · ● 0</span>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Кнопки плеера «⏮ / ◀ Шаг / ▶ Авто / Шаг ▶ / ⏭»', desc: 'Позволяют вручную прощёлкать каждый шаг прямого хода или включить автоматическое пошаговое проигрывание со звуком.' },
          { n: 2, title: 'Индикатор шага «k / (n−1)»', desc: 'Показывает текущий кадр: 0 — исходная матрица (A | B), шаги 1..n−1 — последовательное исключение столбцов.' },
          { n: 3, title: 'Ведущий элемент (PIVOT)', desc: 'Подсвечивается акцентной рамкой и меткой PIVOT — на него делится ведущая строка (или множители в оптимальном методе).' },
          { n: 4, title: 'Цветовая шкала знаков и величин', desc: 'Голубой цвет — положительные коэффициенты (+), красный — отрицательные (−); яркость зависит от логарифма модуля числа.' },
          { n: 5, title: 'Обнулённые ячейки (0.000)', desc: 'Уже исключённые элементы под диагональю (а в методе Гаусса — Жордана и над диагональю) приглушаются в тёмный фон.' },
          { n: 6, title: 'Строка множителей исключения', desc: 'Показывает точные коэффициенты, с которыми ведущая строка вычиталась из каждой ведомой строки на текущем шаге.' },
        ]}
      />
    </div>
  );
}

/**
 * 6. Схема панели «Интегралы» (режим шага, параметры, график CH-03, журнал).
 */
export function IntegralsControlSchematic() {
  return (
    <div className="apple-well rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="m-ch-tag">UI MAP · ИНТЕГРАЛЫ</span>
        <span className="m-label">Взаимосвязь панели параметров, графика и журнала</span>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl p-4 overflow-x-auto apple-scroll">
        <div className="min-w-[580px] space-y-2.5">
          {/* Подшапка режима шага */}
          <div
            className="rounded-xl px-3 py-2 border flex items-center justify-between text-[10px]"
            style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
          >
            <span className="font-semibold">Численное интегрирование</span>
            <span
              className="relative px-1.5 py-0.5 rounded-lg border flex items-center gap-2 font-mono"
              style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}
            >
              <Pin n={1} className="absolute -top-3 -left-1.5 z-10" />
              <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--m-raised-solid)', color: 'var(--m-accent-ink)' }}>
                Постоянный шаг
              </span>
              <span style={{ color: 'var(--m-ink-3)' }}>Переменный шаг</span>
            </span>
          </div>

          <div className="grid grid-cols-12 gap-2.5">
            {/* Левая панель Menu */}
            <div
              className="col-span-5 rounded-xl p-3 border space-y-2 text-[9.5px] font-mono"
              style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
            >
              <div className="relative flex items-center justify-between">
                <Pin n={2} className="absolute -top-2.5 -left-1.5 z-10" />
                <span style={{ color: 'var(--m-ink-3)' }}>01 · ИНТЕГРАЛ</span>
                <span className="px-1.5 py-0.5 rounded border" style={{ borderColor: 'var(--m-border-strong)' }}>⇅ a ↔ b</span>
              </div>
              <div className="rounded-lg px-2 py-1.5 border" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}>
                ∫ f(x) = sin(x) + 2 · [0; 3.14]
              </div>
              <div className="relative rounded-lg px-2 py-1.5 border" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-subtle)' }}>
                <Pin n={3} className="absolute -top-2 -right-1.5 z-10" />
                02 · 9 пресетов (включая ЛР №1)
              </div>
              <div className="relative rounded-lg px-2 py-1.5 border" style={{ backgroundColor: 'var(--apple-blue-tint)', borderColor: 'var(--apple-blue)', color: 'var(--m-accent-ink)' }}>
                <Pin n={4} className="absolute -top-2 -left-1.5 z-10" />
                ● 03 · Метод + ползунок n (h = 0.1963)
              </div>
              <div className="flex gap-1.5 pt-0.5">
                <span className="flex-1 text-center py-1 rounded-lg font-sans font-semibold" style={{ backgroundColor: 'var(--m-accent)', color: 'var(--m-on-accent)' }}>
                  Рассчитать
                </span>
                <span className="flex-1 text-center py-1 rounded-lg border font-sans" style={{ borderColor: 'var(--m-border-strong)' }}>
                  6 в 1
                </span>
              </div>
            </div>

            {/* Правая область: CH-03 + ResultsTable */}
            <div className="col-span-7 space-y-2.5">
              <div
                className="relative rounded-xl p-2.5 border"
                style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
              >
                <Pin n={5} className="absolute -top-2.5 -right-1.5 z-10" />
                <div className="text-[9px] font-mono mb-1" style={{ color: 'var(--m-accent-ink)' }}>
                  ● CH-03 · QUADRATURE (живое перестроение при изменении n)
                </div>
                <svg viewBox="0 0 280 56" className="w-full h-auto block">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                    const x = 18 + i * 30;
                    const h = 16 + Math.sin(i * 0.55) * 14 + 14;
                    return (
                      <rect
                        key={i}
                        x={x}
                        y={50 - h}
                        width="28"
                        height={h}
                        fill="var(--m-accent)"
                        fillOpacity="0.16"
                        stroke="var(--m-accent-ink)"
                        strokeWidth="0.9"
                      />
                    );
                  })}
                  <path d="M 18 32 Q 110 8, 258 34" fill="none" stroke="var(--m-accent-ink)" strokeWidth="2" />
                </svg>
              </div>

              <div
                className="relative rounded-xl p-2.5 border text-[9px] font-mono"
                style={{ backgroundColor: 'var(--m-card-solid)', borderColor: 'var(--m-border-subtle)' }}
              >
                <Pin n={6} className="absolute -top-2.5 -right-1.5 z-10" />
                <div className="flex items-center justify-between pb-1 border-b" style={{ borderColor: 'var(--m-border-subtle)' }}>
                  <span className="font-sans font-semibold text-[10px]">Журнал вычислений</span>
                  <span style={{ color: 'var(--m-ink-3)' }}>[На весь экран] [Копировать MD] [CSV] [Очистить]</span>
                </div>
                <div className="flex justify-between pt-1.5" style={{ color: 'var(--m-ink-2)' }}>
                  <span>Симпсон · Лучший</span>
                  <span style={{ color: 'var(--m-accent-ink)' }}>8.279999</span>
                  <span>Δ = 4.1·10⁻⁷</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalloutLegend
        items={[
          { n: 1, title: 'Режим «Постоянный шаг / Переменный шаг»', desc: 'Переключает панель между 4 формулами с фиксированным n и 2 автоалгоритмами контроля точности ε (Рунге и адаптивный).' },
          { n: 2, title: 'Секция «01 · Интеграл» и кнопка «⇅ a ↔ b»', desc: 'Поле f(x) и пределы a, b; кнопка ⇅ мгновенно меняет пределы местами для проверки антисимметрии интеграла.' },
          { n: 3, title: 'Секция «02 · Готовые функции» (9 пресетов)', desc: 'Подставляет эталонные функции и пределы одним кликом — верхний ряд содержит задачи ЛР №1 (болид и цепная линия).' },
          { n: 4, title: 'Секция «03 · Метод и сетка» + кнопки расчёта', desc: 'Выбор формулы, ползунок n с расчётом шага h = |b−a|/n и запуск одиночного расчёта или «Сравнить все методы (6 в 1)».' },
          { n: 5, title: 'Интерактивный график CH-03 · QUADRATURE', desc: 'Мгновенно перерисовывает прямоугольники, трапеции, параболы Симпсона или адаптивные подотрезки прямо во время движения ползунка n.' },
          { n: 6, title: 'Журнал вычислений + «Копировать MD» / «CSV»', desc: 'Хранит все прогоны, автоматически проставляет оценки Лучший/Средний/Худший, открывается на весь экран и экспортируется в MD или CSV.' },
        ]}
      />
    </div>
  );
}
