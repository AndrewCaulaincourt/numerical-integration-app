import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import SlidingSegmented from './SlidingSegmented';
import StudioScrollArea from './StudioScrollArea';
import { Frac, Integral, Sqrt, Delim, V, Op, Sym, FormulaBox } from './MathDisplay';
import {
  StudioHeaderSchematic,
  BolideWorkspaceSchematic,
  Catenary3DSchematic,
  ConvergenceLabSchematic,
  SlaeHeatmapSchematic,
  IntegralsControlSchematic,
  OdeWorkspaceSchematic,
  NonlinearWorkspaceSchematic,
} from './DocsSchematics';

const MODELING_SECTIONS = [
  { id: 'mod-overview', title: '1. Обзор ЛР №1 и модели', short: 'Задачи болида и цепной линии, SymPy + mpmath' },
  { id: 'mod-bolide', title: '2. Задача 1: Полёт болида', short: 'Особенность r = R и 4 стратегии регуляризации' },
  { id: 'mod-catenary', title: '3. Задача 2: Цепная линия и 3D', short: 'Объём тела вращения и 3D-катеноид в 360°' },
  { id: 'mod-labs', title: '4. Симуляция (SIM-01) и Log-Log', short: 'Физика падения и порядок точности p' },
  { id: 'mod-workflow', title: '5. Удвоение сетки, мост и экспорт', short: 'Правило δS ≤ ε, перенос в Интегралы, MD / CSV' },
  { id: 'mod-backend', title: '6. Реализация (modeling_engine)', short: 'Python-движок, mpmath и REST API' },
];

const INTEGRAL_SECTIONS = [
  { id: 'overview', title: '1. Обзор системы', short: 'Архитектура, SymPy и Log-Log сходимость' },
  { id: 'syntax', title: '2. Блок «Параметры расчёта» и синтаксис', short: 'Все поля, 9 пресетов, ползунки, n, h, ε' },
  { id: 'const-methods', title: '3. Методы с постоянным шагом', short: '5 классических формул' },
  { id: 'var-methods', title: '4. Алгоритмы с переменным шагом', short: 'Двойной пересчёт и адаптивный' },
  { id: 'metrics', title: '5. Выводимые числа и погрешности', short: 'Карточки KPI, Δ, δ, SymPy' },
  { id: 'journal', title: '6. График, Log-Log и Журнал', short: 'CH-03, CH-05, оценки, MD и CSV' },
  { id: 'backend', title: '7. Программная реализация (Backend / API)', short: 'Функции Python и эндпоинты' },
];

const ODE_SECTIONS = [
  { id: 'ode-overview', title: '1. Обзор системы', short: 'Архитектура и возможности (ОДУ)' },
  { id: 'ode-syntax', title: '2. Блок «Задача Коши» и синтаксис', short: 'Все поля, пресеты, начальные условия, n, h' },
  { id: 'ode-methods', title: '3. Методы с постоянным шагом', short: 'Методы Эйлера O(h) и Рунге — Кутта O(h⁴)' },
  { id: 'ode-higher', title: '4. ОДУ 2-го порядка и системы ОДУ', short: 'Сведение к системе и автоподбор шага' },
  { id: 'ode-metrics', title: '5. Выводимые числа и погрешности', short: 'Карточки KPI, Δ, правило Рунге, SymPy' },
  { id: 'ode-journal', title: '6. График и Журнал расчётов ОДУ', short: 'CH-04, узлы, оценки, MD и CSV' },
  { id: 'ode-backend', title: '7. Программная реализация (Backend / API)', short: 'Функции Python и эндпоинты ОДУ' },
];

const SLAE_SECTIONS = [
  { id: 'slae-overview', title: '1. Обзор СЛАУ и Heatmap-плеер', short: 'A·X = B, 3 этапа и MAT-01 плеер Гаусса' },
  { id: 'slae-syntax', title: '2. Панель управления и пресеты', short: 'Размерность 2×2..5×5, Уилсон, возмущения B' },
  { id: 'slae-methods', title: '3. Схемы метода Гаусса', short: 'Последовательное (ãᵢᵢ=1) и оптимальное (ãᵢᵢ≠1)' },
  { id: 'slae-jordan', title: '4. Метод Гаусса — Жордана', short: 'Приведение к диагональной матрице diag[ãᵢᵢ]' },
  { id: 'slae-metrics', title: '5. Выводимые числа и обусловленность', short: 'Карточки KPI, cond(A), det(A), невязка r' },
  { id: 'slae-perturbation', title: '6. Исследование возмущений столбца B', short: 'Матрица Уилсона, Δb = 0.1; 0.01; 0.001, MD/CSV' },
  { id: 'slae-backend', title: '7. Программная реализация (Backend / API)', short: 'Функции Python и эндпоинты СЛАУ' },
];

const NONLINEAR_SECTIONS = [
  { id: 'nl-overview', title: '1. Обзор ЛР №4 и карта интерфейса', short: 'Этапы решения f(x)=0, 5 режимов и UI-схема' },
  { id: 'nl-controls', title: '2. Панель «Параметры расчёта», кнопки и синтаксис', short: '6 пресетов, ⇅ a↔b, поля, ε, x₀ и кнопки запуска' },
  { id: 'nl-isolate', title: '3. Модуль «Отделение корней» и Декарт', short: 'Сканирование [A; B], монотонность, Коши и клик по полосе' },
  { id: 'nl-newton', title: '4. Метод касательных (Ньютона)', short: 'Формула, условие Фурье, карточки 4.1/4.2 и траектории' },
  { id: 'nl-bracket', title: '5. Метод дихотомии и метод хорд', short: 'Деление пополам, ⌈log₂((b−a)/ε)⌉ и секущие хорды' },
  { id: 'nl-visuals', title: '6. KPI, графики CH-06 / CH-07, таблицы и Журнал', short: 'Зум «У корня», слайдер шагов, HUD, оценки, MD/CSV' },
  { id: 'nl-backend', title: '7. Программная реализация (Backend / API)', short: 'nonlinear_engine.py, SymPy, mpmath и 5 эндпоинтов' },
];

const STUDIO_SECTIONS = [
  { id: 'studio-nav', title: '1. Командная палитра (⌘K) и клавиши', short: 'Быстрая навигация 1–5, ⌘K, ?, Esc' },
  { id: 'studio-theme', title: '2. Оформление: Graphite, Frost и сетка', short: '4 акцента, визиры фона и Spotlight-блик' },
  { id: 'studio-scope', title: '3. Осциллографные графики и лазер', short: 'Каналы CH-01..05, угловые визиры, Scanline' },
  { id: 'studio-audio', title: '4. Тактильный звук и экспорт MD/CSV', short: 'Web Audio синтезатор и таблицы для отчётов' },
];

export default function DocsModal({ isOpen, onClose, appMode = 'modeling' }) {
  const [docsModeOverride, setDocsModeOverride] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const defaultDocsMode =
    appMode === 'modeling'
      ? 'modeling'
      : appMode === 'ode'
      ? 'ode'
      : appMode === 'slae'
      ? 'slae'
      : appMode === 'nonlinear'
      ? 'nonlinear'
      : 'integral';

  const docsMode = docsModeOverride || defaultDocsMode;
  const activeSections =
    docsMode === 'modeling'
      ? MODELING_SECTIONS
      : docsMode === 'ode'
      ? ODE_SECTIONS
      : docsMode === 'slae'
      ? SLAE_SECTIONS
      : docsMode === 'nonlinear'
      ? NONLINEAR_SECTIONS
      : docsMode === 'studio'
      ? STUDIO_SECTIONS
      : INTEGRAL_SECTIONS;
  const activeTab = activeSections[activeIdx]?.id || activeSections[0].id;

  const handleSelectDocsMode = (nextMode) => {
    setDocsModeOverride(nextMode);
    setActiveIdx(0);
  };

  const handleClose = () => {
    setDocsModeOverride(null);
    setActiveIdx(0);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDocsModeOverride(null);
        setActiveIdx(0);
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 lg:p-10"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Справочная документация Numerical Studio"
        className="apple-kpi-card rounded-2xl w-full max-w-[1480px] h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Шапка окна документации в стиле Mullion Studio v2.0 */}
        <div
          className="px-5 sm:px-7 py-4 border-b flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--apple-border)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center relative shrink-0 select-none"
              style={{
                background: 'linear-gradient(180deg, #2F333B 0%, #15171B 100%)',
                border: '1px solid rgba(255,255,255,0.14)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18), 0 8px 18px -8px rgba(0,0,0,0.75)',
              }}
            >
              <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="#F2F3F5" strokeWidth="1.5">
                <path
                  d="M2.5 3.5A1.5 1.5 0 0 1 4 2h3a1 1 0 0 1 1 1v10.5a.5.5 0 0 1-.8.4A2.99 2.99 0 0 0 5.4 13H3.5a1 1 0 0 1-1-1V3.5Zm11 0A1.5 1.5 0 0 0 12 2H9a1 1 0 0 0-1 1v10.5a.5.5 0 0 0 .8.4a2.99 2.99 0 0 1 1.8-.9h1.9a1 1 0 0 0 1-1V3.5Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--m-accent)', boxShadow: '0 0 8px var(--m-accent)' }}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-semibold tracking-tight truncate">
                  Справочник Numerical Studio
                </h2>
                <span className="m-ch-tag hidden sm:inline-flex">DOCS · v2.0</span>
              </div>
              <p className="text-xs truncate" style={{ color: 'var(--apple-text-secondary)' }}>
                Теория, формулы, интерактивные лаборатории и управление студией
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <SlidingSegmented
              size="sm"
              ariaLabel="Раздел документации"
              value={docsMode}
              onChange={handleSelectDocsMode}
              options={[
                { value: 'modeling', label: 'ЛР №1' },
                { value: 'integral', label: 'Интегралы' },
                { value: 'ode', label: 'ОДУ' },
                { value: 'slae', label: 'СЛАУ' },
                { value: 'nonlinear', label: 'Нелинейные' },
                { value: 'studio', label: 'Студия v2.0' },
              ]}
            />

            <button
              type="button"
              onClick={handleClose}
              className="apple-btn-primary px-4 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>Закрыть</span>
              <span className="font-mono opacity-80">Esc</span>
            </button>
          </div>
        </div>

        {/* Основная область: слева навигация по разделам, справа подробное описание */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Боковое меню разделов */}
          <StudioScrollArea
            className="lg:w-80 border-b lg:border-b-0 lg:border-r shrink-0 flex flex-col min-h-0"
            viewportClassName="p-3 sm:p-4 overflow-x-auto lg:overflow-y-auto flex-1 min-h-0 flex lg:flex-col gap-1.5"
            viewportStyle={{
              backgroundColor: 'var(--apple-well)',
            }}
          >
            {activeSections.map((sec, idx) => {
              const active = activeIdx === idx;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--apple-blue)',
                          color: 'var(--m-on-accent)',
                        }
                      : {
                          color: 'var(--apple-text)',
                        }
                  }
                  className={`text-left px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer shrink-0 lg:shrink ${
                    active ? 'shadow-sm' : 'hover:opacity-80'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-medium whitespace-nowrap lg:whitespace-normal">
                    {sec.title}
                  </div>
                  <div
                    className="text-xs mt-0.5 hidden lg:block"
                    style={{
                      color: active ? 'var(--m-on-accent)' : 'var(--apple-text-secondary)',
                      opacity: active ? 0.82 : 1,
                    }}
                  >
                    {sec.short}
                  </div>
                </button>
              );
            })}
          </StudioScrollArea>

          {/* Контент выбранного раздела с мягким размытием сверху и снизу и парящей полосой прокрутки */}
          <StudioScrollArea
            className="flex-1 min-h-0 flex flex-col"
            viewportClassName="relative flex-1 min-h-0 overflow-y-auto m-scroll-fade-y px-5 sm:px-8 text-sm leading-relaxed"
            showHorizontal={false}
          >
            <div className="m-scroll-blur-top" aria-hidden="true" />
            <div className="pt-5 pb-12 space-y-6">

            {/* ==================== РАЗДЕЛЫ ЛР №1 (МОДЕЛИРОВАНИЕ) ==================== */}
            {activeTab === 'mod-overview' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <span className="m-ch-tag mb-2">ЛР №1 · МОДЕЛИРОВАНИЕ</span>
                  <h3 className="text-xl font-semibold tracking-tight">
                    1. Обзор модуля «Лабораторная работа №1»
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Модуль решает две классические задачи компьютерного моделирования с использованием численного интегрирования, контроля точности удвоением сетки (<code className="font-mono">δS ≤ ε</code>), аналитической проверки и интерактивной визуализации.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Задача 1: «Полёт болида» (несобственный интеграл)
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Расчёт времени падения тела на Землю с расстояния орбиты Луны (<code className="font-mono">R = 60,27·r_зем</code>) при переменном ускорении <code className="font-mono">k / r²</code>. В точке старта <code className="font-mono">r = R</code> подынтегральная функция уходит в бесконечность — реализованы 4 способа обработки особенности и физическая симуляция падения.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Задача 2: «Объём тела вращения» (цепная линия)
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Вычисление объёма катеноида, образованного вращением цепной линии <code className="font-mono">y(x) = a·ch(x/a)</code> вокруг оси <code className="font-mono">Ox</code> на <code className="font-mono">[0; b]</code>. Включает 2D-профиль с живым сечением <code className="font-mono">Q(x) = πy²</code> и интерактивную 3D-модель с вращением мышкой в 360°.
                    </p>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Двойная верификация эталона (SymPy + mpmath)
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Вычислительное ядро <code className="font-mono">backend/modeling_engine.py</code> и <code className="font-mono">parser.py</code> проверяет символьные первообразные <b>SymPy</b> численным интегратором высокой точности <b>mpmath</b>, что исключает ошибки выбора ветви корня на сложных регуляризованных выражениях.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'mod-bolide' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    2. Задача 1: «Полёт болида» и устранение особенности в точке r = R
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Время падения из состояния покоя (<code className="font-mono">v(R) = 0</code>) описывается несобственным интегралом со слабой корневой особенностью на верхнем пределе:
                  </p>
                </div>

                <FormulaBox className="py-4">
                  <span className="inline-flex items-center whitespace-nowrap">
                    <V>t</V>
                    <span className="mx-1.5">=</span>
                    <Integral lower={<Sym base="r" sub="зем" />} upper={<V>R</V>} />
                    <Sqrt>
                      <Frac
                        num={<><V>r</V>·<V>R</V></>}
                        den={<>2<V>g</V><Sym base="r" sub="зем" sup="2" />(<V>R</V> − <V>r</V>)</>}
                      />
                    </Sqrt>
                    <span className="ml-1.5"><V>dr</V></span>
                    <span className="mx-2">=</span>
                    <Sym base="K" sub="t" />
                    <span className="ml-1" />
                    <Integral lower={<Sym base="u" sub="0" />} upper="1" />
                    <Sqrt>
                      <Frac num={<V>u</V>} den={<>1 − <V>u</V></>} />
                    </Sqrt>
                    <span className="ml-1.5"><V>du</V></span>
                    <span className="mx-2 font-mono text-xs" style={{ color: 'var(--m-accent-ink)' }}>≈ 116.2872 ч</span>
                  </span>
                </FormulaBox>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      1. Регуляризация 1-го порядка (ряд Тейлора φ₁)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Вычитается линейное разложение числителя <code className="font-mono">φ₁(u) = 1 + (u − 1)/2</code>. Особенность интегрируется аналитически (<code className="font-mono">t_ан,1 ≈ 122.8747 ч</code>), а гладкий остаток имеет производную <code className="font-mono">g₁(1) = g₁&apos;(1) = 0</code>. На <code className="font-mono">n = 16</code> Симпсон даёт ошибку всего <code className="font-mono">0.0085%</code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      2. Регуляризация 0-го порядка (φ₀ = √R)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Вычитается константа <code className="font-mono">φ₀(u) = 1</code> (<code className="font-mono">t_ан,0 ≈ 146.9619 ч</code>). Остаток ограничен в <code className="font-mono">u = 1</code>, но его производная остаётся бесконечной, поэтому точность на <code className="font-mono">n = 16</code> ниже (<code className="font-mono">0.031%</code>).
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      3. Отсечение особенности (u ≤ 1 − δ)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Усечение верхнего предела даёт неустранимую систематическую погрешность и огромный пик на правом конце <code className="font-mono">1/√δ</code> — наглядно демонстрируется в таблице сравнения и на Log-Log графике сходимости.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      4. Тригонометрическая замена r = R·sin²φ
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Полностью устраняет корень в знаменателе: интеграл сводится к бесконечно гладкой функции <code className="font-mono">2·K_t·sin²φ</code> на <code className="font-mono">[φ₁; π/2]</code>. Симпсон достигает точности <code className="font-mono">&lt; 0.0001%</code> уже при <code className="font-mono">n = 8</code>.
                    </p>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-4 text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                  <b style={{ color: 'var(--apple-text)' }}>Совет по графику CH-01 · INTEGRAND:</b> нажмите кнопку <code className="font-mono">+ Показать 1/√(1−u)</code> на графике, чтобы наложить оранжевую пунктирную кривую исходной особенности поверх гладкой регуляризованной функции, и наведите курсор для инспекции высоты <code className="font-mono">r</code> в км.
                </div>

                <BolideWorkspaceSchematic />
              </div>
            )}

            {activeTab === 'mod-catenary' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    3. Задача 2: Объём тела вращения цепной линии и 3D-катеноид
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Кривая <code className="font-mono">y(x) = (a/2)(e^(x/a) + e^(−x/a)) = a·ch(x/a)</code> вращается вокруг оси <code className="font-mono">Ox</code>. Интеграл объёма является гладким и не имеет особенностей:
                  </p>
                </div>

                <FormulaBox className="py-4">
                  <span className="inline-flex items-center whitespace-nowrap">
                    <V>V</V>
                    <span className="mx-1.5">= π</span>
                    <Integral lower="0" upper={<V>b</V>} />
                    <span>[<V>y</V>(<V>x</V>)]<sup className="text-[0.72em]">2</sup> <V>dx</V></span>
                    <span className="mx-2">=</span>
                    <Frac num={<>π<V>a</V><sup className="text-[0.72em]">2</sup></>} den="4" />
                    <Delim left="(" right=")" tall>
                      <span>
                        2<V>b</V> + <V>a</V> <Op>sh</Op>
                        <Delim left="(" right=")"><Frac compact num={<>2<V>b</V></>} den={<V>a</V>} /></Delim>
                      </span>
                    </Delim>
                  </span>
                </FormulaBox>

                <div className="apple-well rounded-2xl p-5 space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="m-ch-tag">3D · CATENOID</span>
                    <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Интерактивный 3D-просмотрщик тела вращения
                    </h4>
                  </div>
                  <ul className="list-disc pl-5 space-y-1.5" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Управление камерой:</b> зажмите левую кнопку мыши и вращайте катеноид в 360° (<code className="font-mono">YAW / PITCH</code>), изменяйте масштаб кнопками <code className="font-mono">+ / −</code> или двойным кликом возвращайте исходный ракурс.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Режим «Поверхность»:</b> гладкая Z-сортированная 3D-поверхность с направленным освещением и бликами в цвет выбранного студийного акцента.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Режим «Каркас»:</b> чертёжная сетка меридианов и параллелей (CAD Wireframe) с осью вращения <code className="font-mono">Ox</code>.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Режим «Диски (n)»:</b> наглядная геометрическая сумма Римана из <code className="font-mono">n</code> цилиндрических дисков — изменяйте <code className="font-mono">n</code> в левой панели и наблюдайте, как ступенчатая фигура приближается к гладкому телу.
                    </li>
                  </ul>
                </div>

                <Catenary3DSchematic />
              </div>
            )}

            {activeTab === 'mod-labs' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    4. Симуляция полёта (SIM-01) и Лаборатория сходимости (CH-05)
                  </h3>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="m-ch-tag">SIM-01 · ORBITAL FALL</span>
                    <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Физическая симуляция падения болида
                    </h4>
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    По текущему времени <code className="font-mono">t</code> численно обращается точная формула <code className="font-mono">t(u) = K_t·(√(u(1−u)) + arccos√u)</code> и вычисляются мгновенные расстояние <code className="font-mono">r(t)</code>, скорость <code className="font-mono">v(t)</code> и ускорение <code className="font-mono">g(r) = g₀(r_зем/r)²</code>.
                  </p>
                  <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>Кнопка <b style={{ color: 'var(--apple-text)' }}>«Финал 96%»</b> мгновенно перематывает полёт к последним часам перед Землёй, где скорость взлетает до <code className="font-mono">11.09 км/с</code>.</li>
                    <li>У старта (<code className="font-mono">r → R</code>) скорость <code className="font-mono">v → 0</code>, поэтому время на единицу пути <code className="font-mono">dt/dr = 1/v → ∞</code> — это и есть физическая причина особенности в интеграле.</li>
                  </ul>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="m-ch-tag">CH-05 · LOG-LOG CONVERGENCE</span>
                    <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Лаборатория сходимости и эмпирический порядок точности p
                    </h4>
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Автоматически выполняет серию прогонов на сетках <code className="font-mono">N ∈ {'{4, 8, 16, 32, 64, 128, 256, 512}'}</code> для 4 квадратур (левые, средние, трапеции, Симпсон), строит логарифмический график <code className="font-mono">log₁₀|Δ|</code> от <code className="font-mono">log₂ N</code> и оценивает реальный порядок точности <code className="font-mono">p = log₂(|Δ_N| / |Δ_2N|)</code>.
                  </p>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    На гладких функциях и цепной линии Симпсон показывает <code className="font-mono">p ≈ 4.00</code>, трапеции и средние — <code className="font-mono">p ≈ 2.00</code>, левые — <code className="font-mono">p ≈ 1.00</code>. При наведении на любое <code className="font-mono">N</code> всплывает HUD со всеми погрешностями.
                  </p>
                </div>

                <ConvergenceLabSchematic />
              </div>
            )}

            {activeTab === 'mod-workflow' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    5. Удвоение сетки (δS ≤ ε), перенос в «∫ Интегралы» и экспорт
                  </h3>
                </div>
                <div className="space-y-3.5 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Правило удвоения сетки по лекции (δS ≤ ε)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Начиная с <code className="font-mono">N = 2</code>, сетка удваивается (<code className="font-mono">N → 2N</code>) до выполнения критерия относительной разности <code className="font-mono">δS = |S_2N − S_N| / |S_2N| ≤ ε</code>. Полная пошаговая трассировка выводится в таблице «Трассировка удвоения сетки».
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Кнопка «Открыть в «∫ Интегралы» →»
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Переносит точную рабочую формулу текущей задачи (с учётом выбранной стратегии болида или параметров цепной линии <code className="font-mono">a, b</code>) вместе с пределами и шагом прямо в универсальный модуль «Интегралы» для дальнейшего исследования.
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Копировать MD и Экспорт CSV
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Кнопка <code className="font-mono">Копировать MD</code> копирует таблицу методов в виде готовой Markdown-таблицы в буфер обмена (для отчётов и Word/Notion), а <code className="font-mono">Экспорт CSV</code> выгружает файл в UTF-8 с BOM для Excel.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'mod-backend' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    6. Программная реализация модуля ЛР №1 (Backend / API)
                  </h3>
                </div>
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      1. Вычислительное ядро — backend/modeling_engine.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>solve_bolide(r_earth_km, r_ratio, g, n, eps, strategy, cutoff_rel) — точное решение, 9 методов, трассировка удвоения, сравнение стратегий и точки графика</li>
                      <li>solve_catenary_volume(a_param, b_limit, n, eps) — аналитический объём, проверка SymPy, 9 методов и профиль вращения</li>
                      <li>_doubling_accuracy_table(...) — итеративное удвоение сетки по правилу δS ≤ ε</li>
                    </ul>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      2. HTTP Эндпоинты FastAPI — backend/main.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>GET /api/health — проверка живости сервера и движка (sympy+mpmath) для индикатора пинга в шапке</li>
                      <li>POST /api/modeling/bolide — полный расчёт Задачи 1 («Полёт болида»)</li>
                      <li>POST /api/modeling/catenary — полный расчёт Задачи 2 («Объём тела вращения»)</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== РАЗДЕЛЫ СТУДИИ v2.0 (ИНТЕРФЕЙС) ==================== */}
            {activeTab === 'studio-nav' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <span className="m-ch-tag mb-2">MULLION STUDIO · v2.0</span>
                  <h3 className="text-xl font-semibold tracking-tight">
                    1. Командная палитра (⌘K) и горячие клавиши
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Верхняя парящая панель <code className="font-mono">StudioHeader</code> объединяет живой индикатор API, переключение модулей со скользящей плашкой, командную палитру и настройки вида.
                  </p>
                </div>

                <StudioHeaderSchematic />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  {[
                    { key: '1 · 2 · 3 · 4 · 5', title: 'Переключение модулей', desc: 'Мгновенный переход между «ЛР №1», «Интегралы», «ОДУ», «СЛАУ» и «Нелинейные уравнения» без клика мышкой.' },
                    { key: '⌘K / Ctrl+K', title: 'Командная палитра', desc: 'Быстрый поиск по всем 5 модулям, пресетам ЛР №1, темам и студийным акцентам.' },
                    { key: '?', title: 'Открыть Справку', desc: 'Открывает документацию ровно на том модуле, в котором вы сейчас работаете.' },
                    { key: 'Esc', title: 'Закрыть окно', desc: 'Закрывает Справку, Командную палитру, поповер «Вид» или полноэкранную таблицу.' },
                  ].map((item) => (
                    <div key={item.key} className="apple-well rounded-2xl p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{item.title}</span>
                        <span className="m-kbd">{item.key}</span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'studio-theme' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    2. Оформление: темы Graphite / Frost, акценты, сетка и блик
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Все настройки внешнего вида собраны в поповере <b>«Вид»</b> в правом верхнем углу и сохраняются в <code className="font-mono">localStorage</code>.
                  </p>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Поверхности Graphite (тёмная) и Frost (светлый алюминий) + 4 акцента
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Доступны 4 студийных акцента: <b>Lime</b> (лайм), <b>Ice</b> (ледяной циан), <b>Mint</b> (изумрудный) и <b>Amber</b> (янтарный осциллограф). Контраст текста на акцентных кнопках и бейджах подбирается автоматически (<code className="font-mono">--m-on-accent</code>).
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Инженерная сетка фона и Spotlight Border Glow
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Тумблер <b>«Сетка фона»</b> включает координатную микросетку с визирными крестиками <code className="font-mono">+</code> и мягким верхним ореолом. При движении курсора по карточкам KPI и панелям их металлическая кромка плавно подсвечивается в точке указателя.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'studio-scope' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    3. Осциллографные графики, визиры и Compute Scanline
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Все вычислительные холсты оформлены в единой приборной системе каналов:
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1">
                    <span className="m-ch-tag">CH-01 · INTEGRAND</span>
                    <p className="pt-1" style={{ color: 'var(--apple-text-secondary)' }}>Подынтегральная функция болида с перекрестием и оверлеем особенности.</p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1">
                    <span className="m-ch-tag">CH-02 / 3D · CATENOID</span>
                    <p className="pt-1" style={{ color: 'var(--apple-text-secondary)' }}>2D-сечение тела вращения и интерактивный 3D-катеноид (Surface / Wireframe / Disks).</p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1">
                    <span className="m-ch-tag">CH-03 / CH-04</span>
                    <p className="pt-1" style={{ color: 'var(--apple-text-secondary)' }}>Квадратуры определённого интеграла и интегральные кривые ОДУ (Эйлер / РК4 / SymPy).</p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1">
                    <span className="m-ch-tag">CH-05 / MAT-01</span>
                    <p className="pt-1" style={{ color: 'var(--apple-text-secondary)' }}>Log-Log лаборатория сходимости (порядок p) и тепловая карта матрицы СЛАУ с плеером Гаусса.</p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1 md:col-span-2">
                    <span className="m-ch-tag">CH-06 / CH-07 · NONLINEAR</span>
                    <p className="pt-1" style={{ color: 'var(--apple-text-secondary)' }}>Геометрия методов касательных, дихотомии и хорд с 16× зумом «У корня», верхним слоем подписей и графиком скорости сходимости log₁₀|xᵢ − x*|.</p>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-4 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                  <b style={{ color: 'var(--apple-text)' }}>Compute Scanline (1.5px):</b> при каждом запросе к вычислительному ядру по верхнему краю рабочей сцены и всех видимых осциллографов пробегает тонкий световой луч в цвет акцента.
                </div>
              </div>
            )}

            {activeTab === 'studio-audio' && (
              <div className="space-y-5 m-fade-in">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    4. Тактильный Web Audio звук и экспорт для отчётов
                  </h3>
                </div>

                <div className="space-y-3.5 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Синтезатор микро-звуков (Web Audio API)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Работает без аудиофайлов и задержек: короткий механический тик на вкладках и плашках, тумблерный щелчок на переключателях, нажатие главной кнопки расчёта, мягкая студийная квинта <code className="font-mono">D5 → A5</code> по завершении расчёта, нисходящий сброс на кнопке «Очистить» и двойной отклик при копировании. Отключается в 1 клик в поповере <b>«Вид»</b>.
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Двунаправленный умный sticky и парящие полосы прокрутки
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Левая панель параметров во всех 5 модулях отображается целиком без обрезания: при прокрутке вниз сразу подтягивает кнопку расчёта к нижнему краю экрана, а при прокрутке вверх из любого места возвращает шапку и верхние поля. В таблицах, журналах и Справке работают собственные парящие полосы прокрутки (<code className="font-mono">StudioScrollArea</code>) поверх контента с поддержкой перетаскивания, клика по дорожке и акцентной подсветкой.
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Быстрый экспорт таблиц: Копировать MD и CSV
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Во всех журналах и сводных таблицах комплекса доступны кнопки <b>«Копировать MD»</b> (мгновенное копирование Markdown-таблицы с подтверждением <code className="font-mono">Скопировано ✓</code>) и <b>«CSV»</b> (выгрузка файла для Excel / LibreOffice).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'overview' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    1. Назначение и архитектура программного комплекса
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Программный комплекс предназначен для численного вычисления определённых интегралов вида{' '}
                    <span className="font-mono font-medium whitespace-nowrap" style={{ color: 'var(--apple-text)' }}>
                      I = ∫<sub>a</sub><sup>b</sup> f(x) dx
                    </span>
                    , сопоставления численных методов с аналитическим эталоном SymPy и визуального анализа разбиения области интегрирования.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Символьное ядро (SymPy Engine)
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Выполняет безопасный разбор математической строки, компилирует быструю функцию вычисления{' '}
                      <code className="font-mono">lambdify</code> и находит точное аналитическое значение определённого интеграла{' '}
                      <code className="font-mono">sympy.integrate(expr, (x, a, b))</code> для расчёта истинной погрешности.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      6 численных схем интегрирования
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Реализованы 4 квадратурные формулы с постоянным шагом (левые и правые прямоугольники, трапеции, параболы Симпсона) и 2 автоматических алгоритма с переменным шагом (правило Рунге двойного пересчёта и локально-адаптивное дробление).
                    </p>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold">Что происходит при нажатии кнопок расчёта:</h4>
                  <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>«Рассчитать интеграл»</b> — отправляет запрос{' '}
                      <code className="font-mono">POST /api/integrate</code> с выбранным режимом и параметрами, обновляет 4 верхние карточки метрик, строит геометрическую интерпретацию на графике и добавляет строку в «Журнал вычислений».
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>«Сравнить все методы (6 в 1)»</b> — отправляет запрос{' '}
                      <code className="font-mono">POST /api/integrate/compare</code>, одновременно вычисляя интеграл всеми 6 реализованными методами при текущих{' '}
                      <code className="font-mono">n</code> и <code className="font-mono">ε</code>, чтобы наглядно сравнить их точность и скорость сходимости в журнале.
                    </li>
                  </ul>
                </div>
              </div>
            )}
            {activeTab === 'syntax' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    2. Полное устройство блока «Параметры расчёта» и синтаксис функций
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Левая панель <b>«Параметры расчёта»</b> управляет постановкой задачи интегрирования, выбором численной схемы и дискретизацией сетки. Ниже подробно описан каждый элемент этого блока сверху вниз.
                  </p>
                </div>

                <IntegralsControlSchematic />

                {/* 1. Шапка и формула */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    1. Математическая запись интеграла и пределы [a; b]:
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm">
                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>Кнопка <code className="font-mono">⇅ a ↔ b</code></b> (в правом верхнем углу блока) — мгновенно меняет местами значения нижнего (<code className="font-mono">a</code>) и верхнего (<code className="font-mono">b</code>) пределов интегрирования для проверки свойства антисимметрии{' '}
                      <code className="font-mono whitespace-nowrap">
                        ∫<sub>a</sub><sup>b</sup> f(x) dx = −∫<sub>b</sub><sup>a</sup> f(x) dx
                      </code>
                      .
                    </div>
                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>Визуальный символ интеграла <code className="font-mono">∫</code> с подписями <code className="font-mono">b</code> и <code className="font-mono">a</code></b> — в реальном времени отображает введённые значения верхнего (над знаком <code className="font-mono">∫</code>) и нижнего (под знаком <code className="font-mono">∫</code>) пределов. Справа от поля ввода функции стоит символ дифференциала <code className="font-mono">dx</code>, образуя классическую запись определённого интеграла.
                    </div>
                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>Поле «Функция f(x)»</b> — текстовое поле ввода аналитического выражения одной независимой переменной <code className="font-mono">x</code>. При изменении формулы интерактивный график справа перестраивается мгновенно без необходимости нажимать кнопку расчёта.
                    </div>
                    <div>
                      <b>Поля «Нижний предел (a)» и «Верхний предел (b)»</b> — числовые поля ввода границ интегрирования (поддерживают целые и дробные вещественные числа):
                      <ul className="list-disc pl-5 mt-1 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                        <li>При <code className="font-mono">a &lt; b</code> — стандартное интегрирование слева направо.</li>
                        <li>При <code className="font-mono">a == b</code> — отрезок нулевой длины, численный и точный интегралы строго равны <code className="font-mono">0</code>.</li>
                        <li>При <code className="font-mono">a &gt; b</code> — под полями автоматически появляется информационная плашка: <i>«Нижний предел a = ... больше верхнего b = ... (знак интеграла инвертирован)»</i>, а все алгоритмы учитывают отрицательное направление обхода.</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 2. Готовые функции (пресеты) */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    2. Секция «Готовые функции» (9 эталонных тестовых пресетов, включая ЛР №1):
                  </h4>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    Кнопки быстрого выбора автоматически подставляют функцию <code className="font-mono">f(x)</code> и пределы <code className="font-mono">[a; b]</code> — в верхнем ряду добавлены пресеты из ЛР №1 (<b>Болид (φ)</b>, <b>Болид (рег.)</b>, <b>Цепная (a=1)</b>):
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>Болид (φ)</span> на <code className="font-mono">[0.1292; π/2]</code> — Задача 1 ЛР №1 после тригонометрической замены <code className="font-mono">r = R·sin²φ</code>.
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>Болид (рег.)</span> на <code className="font-mono">[0.0166; 1]</code> — регулярная часть интеграла болида после регуляризации 1-го порядка.
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>Цепная (a=1)</span> на <code className="font-mono">[0; 1]</code> — Задача 2 ЛР №1: объём тела вращения <code className="font-mono">π·ch²(x)</code>.
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>sin(x) + 2</span> на <code className="font-mono">[0; 3.14]</code> — гладкая положительная тригонометрическая полуволна.
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>x² + 1</span> на <code className="font-mono">[0; 3]</code> — квадратичная парабола (на ней метод Симпсона даёт 0% погрешности даже при минимальном <code className="font-mono">n = 2</code>).
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>e<sup>−x²</sup></span> (<code className="font-mono">exp(−x²)</code>) на <code className="font-mono">[−2; 2]</code> — кривая Гаусса (интеграл Пуассона / функция ошибок <code className="font-mono">erf</code>, не берущийся в элементарных функциях).
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>1 / (1 + x²)</span> на <code className="font-mono">[−2; 2]</code> — классическая функция Рунге (производная <code className="font-mono">atan(x)</code>).
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>x · sin(x)</span> на <code className="font-mono">[0; 6.28]</code> — знакопеременная функция с растущей амплитудой.
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                      <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>cos(2·x) + x / 2</span> на <code className="font-mono">[0; 4]</code> — наложение быстрой косинусоиды на линейный рост.
                    </div>
                  </div>
                </div>

                {/* 3. Настройки режима Постоянный шаг */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    3. Элементы управления в режиме «Постоянный шаг»:
                  </h4>
                  <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Карточки «Численный метод» (4 варианта)</b> — переключают формулу интегрирования. На каждой карточке указано название метода, краткая математическая запись аппроксимации на шаге (<code className="font-mono">yᵢ = f(xᵢ)</code>, <code className="font-mono">yᵢ = f(xᵢ₊₁)</code>, <code className="font-mono">(f(xᵢ) + f(xᵢ₊₁)) / 2</code>, <code className="font-mono">Параболическая интерполяция</code>) и плашка теоретического порядка точности (<code className="font-mono">O(h)</code>, <code className="font-mono">O(h²)</code>, <code className="font-mono">O(h⁴)</code>).
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Индикатор шага интегрирования <code className="font-mono">h = 0.1570</code> (плашка над полем ввода <code className="font-mono">n</code>)</b> — автоматически вычисляет и в реальном времени отображает длину (ширину по оси <code className="font-mono">X</code>) одного элементарного участка разбиения по формуле <code className="font-mono">h = |b - a| / n</code> с точностью до 4 знаков после запятой (<code className="font-mono">toFixed(4)</code>). Например, при <code className="font-mono">a = 0</code>, <code className="font-mono">b = 3.14</code> и <code className="font-mono">n = 20</code> шаг равен <code className="font-mono">h = |3.14 - 0| / 20 = 0.1570</code>. Геометрически <code className="font-mono">h</code> — это основание каждого прямоугольника или трапеции на графике; чем меньше <code className="font-mono">h</code>, тем выше точность численного метода.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Интерактивный ползунок и поле ввода <code className="font-mono">Разбиения (n)</code></b> — ползунок позволяет плавно менять <code className="font-mono">n</code> от <code className="font-mono">2</code> до <code className="font-mono">100</code>, наблюдая за перестроением прямоугольников/трапеций/парабол на графике в реальном времени, а числовое поле справа позволяет ввести любое значение <code className="font-mono">n</code> вплоть до <code className="font-mono">1 000 000</code>.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Быстрые кнопки выбора <code className="font-mono">n</code> (<code className="font-mono">4, 10, 20, 50, 100, 500</code>)</b> — позволяют в один клик задать типовую густоту сетки для исследования сходимости метода.
                    </li>
                  </ul>
                </div>

                {/* 4. Настройки режима Переменный шаг и кнопки запуска */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    4. Элементы управления в режиме «Переменный шаг» и кнопки действий:
                  </h4>
                  <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Карточки «Алгоритм контроля шага»</b> — выбор между <b>«Метод Рунге (Автошаг)»</b> (бейдж <code className="font-mono">|I₂ₙ − Iₙ| &lt; ε</code>, равномерное удвоение сетки <code className="font-mono">n → 2n</code>) и <b>«Адаптивный шаг»</b> (бейдж <code className="font-mono">Локальный h</code>, независимое дробление на участках большой кривизны).
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Поле «Требуемая точность (ε)» и кнопки пресетов (<code className="font-mono">0.01, 0.001, 0.0001, 0.00001</code>)</b> — задают целевую погрешность <code className="font-mono">ε</code>.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Блок диагностики ошибок</b> — если введена синтаксически неверная функция или функция терпит разрыв/неопределённость на отрезке <code className="font-mono">[a; b]</code> (например, корень из отрицательного числа или деление на ноль), над кнопками расчёта появляется красное уведомление с точным описанием причины.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Кнопки «Рассчитать интеграл» и «Сравнить все методы (6 в 1)»</b> — запускают одиночный расчёт выбранным методом либо одновременное сравнение всех 6 методов комплекса.
                    </li>
                  </ul>
                </div>

                {/* 5. Таблица синтаксиса */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    5. Справочник поддерживаемого математического синтаксиса f(x):
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm font-mono">
                    <div>• <b>+, -, *, /</b> — арифметические операции</div>
                    <div>• <b>x^2</b> или <b>x**2</b> — возведение в степень</div>
                    <div>• <b>sin(x), cos(x), tan(x)</b> — тригонометрия</div>
                    <div>• <b>asin(x), acos(x), atan(x)</b> — аркфункции</div>
                    <div>• <b>exp(x)</b> или <b>e^x</b> — экспонента</div>
                    <div>• <b>ln(x)</b> или <b>log(x)</b> — натуральный логарифм</div>
                    <div>• <b>sqrt(x)</b> — квадратный корень</div>
                    <div>• <b>pi</b> (π ≈ 3.14159265), <b>e</b> (≈ 2.7182818)</div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'const-methods' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    3. Методы численного интегрирования с постоянным шагом
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Отрезок <code className="font-mono">[a, b]</code> делится на <code className="font-mono">n</code> равных частей с постоянным шагом{' '}
                    <code className="font-mono font-semibold">h = (b − a) / n</code> и узлами{' '}
                    <code className="font-mono">xᵢ = a + i·h</code>.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                        1. Метод левых прямоугольников (left_rect)
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}>
                        Порядок точности O(h)
                      </span>
                    </div>
                    <div className="font-mono text-xs sm:text-sm py-1">
                      I ≈ h · ∑<sub>i=0</sub><sup>n−1</sup> f(x<sub>i</sub>),   где x<sub>i</sub> = a + i·h
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      На каждом элементарном участке функция заменяется константой, равной её значению в левой границе участка <code className="font-mono">x<sub>i</sub></code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                        2. Метод правых прямоугольников (right_rect)
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}>
                        Порядок точности O(h)
                      </span>
                    </div>
                    <div className="font-mono text-xs sm:text-sm py-1">
                      I ≈ h · ∑<sub>i=1</sub><sup>n</sup> f(x<sub>i</sub>),   где x<sub>i</sub> = a + i·h
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Высота каждого прямоугольника берётся в правой точке элементарного отрезка <code className="font-mono">x<sub>i+1</sub></code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                        3. Метод трапеций (trapezoid)
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}>
                        Порядок точности O(h²)
                      </span>
                    </div>
                    <div className="font-mono text-xs sm:text-sm py-1">
                      I ≈ h · [ (f(a) + f(b)) / 2 + ∑<sub>i=1</sub><sup>n−1</sup> f(x<sub>i</sub>) ]
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Дуга графика на каждом шаге аппроксимируется хордой (прямолинейной трапецией), соединяющей точки <code className="font-mono">(x<sub>i</sub>, f(x<sub>i</sub>))</code> и <code className="font-mono">(x<sub>i+1</sub>, f(x<sub>i+1</sub>))</code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                        4. Метод парабол / Формула Симпсона (simpson)
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}>
                        Порядок точности O(h⁴)
                      </span>
                    </div>
                    <div className="font-mono text-xs sm:text-sm py-1">
                      I ≈ (h / 3) · [ f(a) + f(b) + 4·∑<sub>нечёт</sub> f(x<sub>i</sub>) + 2·∑<sub>чёт</sub> f(x<sub>i</sub>) ]
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      На каждой паре соседних участков функция приближается квадратичной параболой Лагранжа по трём узлам. Обладает наивысшей точностью <code className="font-mono">O(h⁴)</code> среди методов постоянного шага.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                        5. Метод средних прямоугольников (mid_rect — в вычислительном ядре API)
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}>
                        Порядок точности O(h²)
                      </span>
                    </div>
                    <div className="font-mono text-xs sm:text-sm py-1">
                      I ≈ h · ∑<sub>i=0</sub><sup>n−1</sup> f(x<sub>i</sub> + h / 2),   где x<sub>i</sub> = a + i·h
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Функция на каждом шаге аппроксимируется значением в центральной точке подотрезка <code className="font-mono">x<sub>i</sub> + h/2</code> (доступен через эндпоинт <code className="font-mono">POST /api/integrate/const</code> при <code className="font-mono">method=5</code>, а также используется внутри шага удвоения локально-адаптивного алгоритма).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'var-methods' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    4. Алгоритмы с переменным шагом (автоматический контроль точности ε)
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    В режиме <b>«Переменный шаг»</b> пользователь задаёт желаемую точность <code className="font-mono">ε</code>, а программа автоматически подбирает густоту сетки.
                  </p>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    1. Алгоритм двойного пересчёта (правило Рунге)
                  </div>
                  <div className="font-mono text-xs sm:text-sm">
                    Условие остановки: |I₂ₙ − Iₙ| ≤ ε
                  </div>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    Расчёт начинается с <code className="font-mono">n = 4</code> и шага <code className="font-mono">h = (b − a) / 4</code>. На каждой итерации шаг делится пополам (<code className="font-mono">n ← 2n</code>, <code className="font-mono">h ← h/2</code>), вычисляется новое приближение <code className="font-mono">I₂ₙ</code> по формуле левых прямоугольников и сравнивается с предыдущим <code className="font-mono">Iₙ</code>. Как только разница становится не больше <code className="font-mono">ε</code>, алгоритм возвращает достигнутое значение и итоговое число разбиений <code className="font-mono">n</code>.
                  </p>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    2. Локально-адаптивный алгоритм (адаптивное дробление)
                  </div>
                  <div className="font-mono text-xs sm:text-sm">
                    Локальный критерий на отрезке [x, x+h]: |I₁ − I₂| ≤ ε · (h / (b − a))
                  </div>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    На каждом текущем участке <code className="font-mono">[x, x+h]</code> сравниваются площадь одного прямоугольника <code className="font-mono">I₁ = f(x)·h</code> и сумма двух половинных прямоугольников <code className="font-mono">I₂ = (f(x) + f(x + h/2))·(h/2)</code>:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      Если погрешность превышает локальный допуск, шаг <code className="font-mono">h</code> уменьшается вдвое ровно на этом сложном участке.
                    </li>
                    <li>
                      Если условие выполнено, площадь <code className="font-mono">I₂</code> добавляется в общую сумму, а отрезок сохраняется для отрисовки на графике.
                    </li>
                    <li>
                      Дополнительно программа считает точное <b>число участков</b> и <b>число вызовов функции f(x)</b> (например: <code className="font-mono">eps=0.001 (уч=46, f()=118)</code>).
                    </li>
                  </ul>
                </div>
              </div>
            )}
            {activeTab === 'metrics' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    5. Подробное описание всех выводимых чисел и показателей
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    В верхней части рабочей области расположены 4 сводных блока ключевых показателей (KPI), а также строка параметров под ними.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-sm font-serif italic shrink-0"
                        style={{ background: 'linear-gradient(180deg, #38a1ff 0%, #0071e3 100%)' }}
                      >
                        ∫
                      </span>
                      <span className="font-semibold">
                        1. Численный результат (I<sub>числ</sub>)
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Приближённое значение определённого интеграла, вычисленное выбранным численным методом с точностью до 8 знаков после запятой. Под числом выводится название применённого метода.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-sm font-mono font-semibold shrink-0"
                        style={{ background: 'linear-gradient(180deg, #7d7aff 0%, #5856d6 100%)' }}
                      >
                        =
                      </span>
                      <span className="font-semibold">
                        2. Точное (SymPy) (I<sub>точн</sub>)
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Эталонное аналитическое значение интеграла по формуле Ньютона — Лейбница, найденное символьным ядром <code className="font-mono">SymPy</code>. Под числом отображаются пределы интегрирования <code className="font-mono">[a; b]</code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-xs font-mono font-semibold shrink-0"
                        style={{ background: 'linear-gradient(180deg, #34d058 0%, #248a3d 100%)' }}
                      >
                        Δ
                      </span>
                      <span className="font-semibold">3. Абсолютная погрешность (Δ)</span>
                    </div>
                    <div className="font-mono text-xs">
                      Δ = |I<sub>точн</sub> − I<sub>числ</sub>|
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Модуль разности между точным аналитическим и численным значениями в экспоненциальной записи (например, <code className="font-mono">1.0327e-5</code>). В подписи выводится использованный шаг (<code className="font-mono">n=...</code> или статистика <code className="font-mono">eps=... (уч=..., f()=...)</code>).
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-xs font-mono font-semibold shrink-0"
                        style={{ background: 'linear-gradient(180deg, #ffab2e 0%, #ef8600 100%)' }}
                      >
                        %
                      </span>
                      <span className="font-semibold">4. Относительная погрешность (δ)</span>
                    </div>
                    <div className="font-mono text-xs">
                      δ = ( |I<sub>точн</sub> − I<sub>числ</sub>| / |I<sub>точн</sub>| ) · 100%
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Отношение абсолютной погрешности к модулю точного значения, выраженное в процентах с точностью до 4 знаков (<code className="font-mono">toFixed(4)%</code>). При <code className="font-mono">I<sub>точн</sub> = 0</code> полагается равным <code className="font-mono">0.0000%</code>. В нижней строке карточки выводится тип алгоритма шага.
                    </p>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Нижняя информационная панель графика (4 блока под холстом SVG):
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Метод</b> — текущая выбранная схема численного интегрирования, которая в данный момент визуализируется на графике.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Параметр сетки</b> — активный параметр дискретизации: <code className="font-mono">n = ...</code> (при постоянном шаге), <code className="font-mono">ε = ...</code> (при двойном пересчёте) или <code className="font-mono">Участков: ...</code> (фактическое количество адаптивных подотрезков, полученных от сервера).
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Отрезок [a, b]</b> — текущие числовые границы интегрирования и длина интервала <code className="font-mono">L = |b - a|</code>.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Состояние</b> — индикатор корректности математического выражения (<code className="font-mono">Готово к расчёту</code> с зелёным индикатором или предупреждение о некорректном синтаксисе).
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'journal' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    6. Интерактивный график и полный справочник «Журнала вычислений»
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Подробное описание каждого столбца, числа, алгоритма ранжирования и кнопок управления журнала.
                  </p>
                </div>

                {/* Все столбцы таблицы */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Все столбцы и числа таблицы «Журнал вычислений»:
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm">
                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>1. Метод / Алгоритм</b> — состоит из двух строк:
                      <ul className="list-disc pl-5 mt-1 space-y-0.5" style={{ color: 'var(--apple-text-secondary)' }}>
                        <li>Верхняя строка (<code className="font-mono">methodName</code>): название квадратурной формулы (<i>Левые прямоугольники, Правые прямоугольники, Средние прямоугольники, Трапеции, Параболы (Симпсон), Двойной пересчет, Адаптивный (лев. прям.)</i>).</li>
                        <li>Нижняя подпись (<code className="font-mono">algo</code>): режим сетки — <code className="font-mono">Постоянный шаг</code>, <code className="font-mono">Переменный (Двойной пересчет)</code> или <code className="font-mono">Переменный (Адаптивный)</code>.</li>
                      </ul>
                    </div>

                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>2. Оценка</b> — выровненный в единый вертикальный столбик цветной бейдж (<code className="font-mono">Лучший</code>, <code className="font-mono">Средний</code>, <code className="font-mono">Худший</code>), автоматически присваиваемый каждой записи при любом изменении журнала.
                    </div>

                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>3. Интеграл</b> — содержит:
                      <ul className="list-disc pl-5 mt-1 space-y-0.5" style={{ color: 'var(--apple-text-secondary)' }}>
                        <li>Верхняя строка (<code className="font-mono">func</code>): символьная запись функции <code className="font-mono">f(x)</code>, для которой проводился расчёт.</li>
                        <li>Нижняя строка (<code className="font-mono">[a; b]</code>): точные пределы интегрирования на момент расчёта.</li>
                      </ul>
                    </div>

                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>4. Шаг / Точность (<code className="font-mono">step</code>)</b> — детальная телеметрия разбиения в зависимости от выбранного алгоритма:
                      <ul className="list-disc pl-5 mt-1 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                        <li>Для постоянного шага: <code className="font-mono">n=16</code> — фактическое количество равных подотрезков (с учётом автокоррекции чётности для метода Симпсона).</li>
                        <li>Для двойного пересчёта (Рунге): <code className="font-mono">eps=0.001 (n=1024)</code> — заданная точность <code className="font-mono">ε</code> и итоговое число разбиений <code className="font-mono">n = 2ᵏ</code>, на котором сработало условие остановки <code className="font-mono">|I₂ₙ − Iₙ| ≤ ε</code>.</li>
                        <li>Для локально-адаптивного алгоритма: <code className="font-mono">eps=0.001 (уч=46, f()=118)</code> — где <code className="font-mono">eps</code> — заданный допуск, <code className="font-mono">уч</code> (<code className="font-mono">segments</code>) — итоговое число принятых элементарных отрезков разной длины, <code className="font-mono">f()</code> (<code className="font-mono">func_evals</code>) — общее количество обращений к подынтегральной функции <code className="font-mono">f(x)</code> за время работы алгоритма.</li>
                      </ul>
                    </div>

                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>5. Вычисленное (<code className="font-mono">calcVal</code>)</b> — итоговое численное значение интеграла, отформатированное с фиксированной точностью <b>8 знаков после запятой</b> (<code className="font-mono">toFixed(8)</code>).
                    </div>

                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>6. Точное (<code className="font-mono">exactVal</code>)</b> — аналитическое значение интеграла, вычисленное символьным ядром SymPy и отформатированное до <b>8 знаков после запятой</b> (<code className="font-mono">toFixed(8)</code>).
                    </div>

                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>7. Абс. погр. (Δ, <code className="font-mono">absErr</code>)</b> — абсолютная погрешность <code className="font-mono">|I* − Iч|</code> в научной экспоненциальной форме с 4 значащими цифрами мантиссы (<code className="font-mono">toExponential(4)</code>, например <code className="font-mono">1.7290e-7</code> = <code className="font-mono">1.7290 × 10⁻⁷</code>).
                    </div>

                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>8. Отн. погр. (δ, <code className="font-mono">relErr</code>)</b> — относительная погрешность в процентах (<code className="font-mono">toFixed(4)%</code>) внутри цветной плашки, соответствующей оценке строки.
                    </div>

                    <div>
                      <b>9. Кнопка удаления строки (<code className="font-mono">✕</code>)</b> — удаляет конкретный эксперимент из журнала, после чего ранги (<code className="font-mono">Лучший / Средний / Худший</code>) и верхние KPI-карточки мгновенно пересчитываются.
                    </div>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="m-ch-tag">CH-05 · LOG-LOG CONVERGENCE</span>
                    <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Лаборатория сходимости и копирование в Markdown
                    </h4>
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Между графиком разбиения (<code className="font-mono">CH-03</code>) и журналом расположена Log-Log лаборатория сходимости: она автоматически строит падение ошибки <code className="font-mono">|Δ(N)|</code> на сетках <code className="font-mono">N = 4..512</code> и оценивает порядок точности <code className="font-mono">p</code> для всех 4 квадратур. В шапке журнала рядом с <code className="font-mono">CSV</code> добавлена кнопка <b>«Копировать MD»</b>.
                  </p>
                </div>

                <ConvergenceLabSchematic />

                {/* Правила расчёта оценки */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Математическое правило присвоения оценок («Лучший», «Средний», «Худший»):
                  </h4>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    Алгоритм классификации (<code className="font-mono">statusMap</code>) работает в двух режимах:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b>Если для данной задачи (f(x), a, b) в журнале всего 1 запись:</b> оценка ставится по порогу относительной погрешности <code className="font-mono">δ</code>: при <code className="font-mono">δ &lt; 0.05%</code> — <b>Лучший</b>, при <code className="font-mono">0.05% ≤ δ &lt; 1.5%</code> — <b>Средний</b>, при <code className="font-mono">δ ≥ 1.5%</code> — <b>Худший</b>.
                    </li>
                    <li>
                      <b>Если для одной и той же задачи (f(x), a, b) в журнале 2 и более записей:</b> записи группируются по ключу <code className="font-mono">func|a|b</code>, и внутри каждой задачи находятся минимальная <code className="font-mono">minErr = min(Δ)</code> и максимальная <code className="font-mono">maxErr = max(Δ)</code> абсолютные погрешности:
                    </li>
                  </ul>
                  <ul className="space-y-2 pt-1 text-xs sm:text-sm">
                    <li className="flex items-center gap-2.5">
                      <span
                        className="inline-flex items-center justify-center min-w-[5.25rem] text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--apple-blue)', color: 'var(--m-on-accent)' }}
                      >
                        Лучший
                      </span>
                      <span style={{ color: 'var(--apple-text-secondary)' }}>
                        Присваивается всем строкам, у которых <code className="font-mono">|Δ - minErr| ≤ 10⁻¹⁵</code> (наименьшая абсолютная погрешность в выборке). Строка подсвечивается синим тоном.
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span
                        className="inline-flex items-center justify-center min-w-[5.25rem] text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--apple-amber-badge)', color: 'var(--apple-amber)' }}
                      >
                        Средний
                      </span>
                      <span style={{ color: 'var(--apple-text-secondary)' }}>
                        Присваивается всем промежуточным результатам (<code className="font-mono">minErr &lt; Δ &lt; maxErr</code>). Строка подсвечивается янтарным тоном.
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span
                        className="inline-flex items-center justify-center min-w-[5.25rem] text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--apple-red-badge)', color: 'var(--apple-red)' }}
                      >
                        Худший
                      </span>
                      <span style={{ color: 'var(--apple-text-secondary)' }}>
                        Присваивается строкам с максимальной погрешностью <code className="font-mono">|Δ - maxErr| ≤ 10⁻¹⁵</code> (при условии <code className="font-mono">maxErr &gt; minErr</code>). Строка подсвечивается красным тоном.
                      </span>
                    </li>
                  </ul>
                </div>

                {/* Функционал кнопок и полноэкранного режима журнала */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Кнопки управления и полноэкранный режим журнала:
                  </h4>
                  <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Счётчик записей</b> — круглая плашка рядом с заголовком «Журнал вычислений», отображающая общее число строк в таблице.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Кнопка «На весь экран»</b> — открывает широкоформатное модальное окно детального просмотра (<code className="font-mono">max-w-[1720px]</code>) с закреплённой шапкой таблицы и дополнительной <b>сводной аналитической полосой</b>:
                      <ul className="list-disc pl-5 mt-1 space-y-0.5">
                        <li><i>Наиболее точный метод</i> — название лучшего метода и его относительная погрешность <code className="font-mono">δ (%)</code>.</li>
                        <li><i>Мин. абс. погрешность (Δ)</i> — минимальное достигнутое абсолютное отклонение в выборке.</li>
                        <li><i>Макс. абс. погрешность (Δ)</i> — максимальное абсолютное отклонение и название метода, давшего его.</li>
                      </ul>
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Кнопка «Копировать MD»</b> — копирует таблицу журнала в буфер обмена в формате Markdown с подтверждением <code className="font-mono">Скопировано ✓</code> и звуковым откликом.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Кнопка «CSV» / «Скачать CSV»</b> — экспортирует весь журнал в табличный файл <code className="font-mono">numerical_integration_YYYY-MM-DD.csv</code> в кодировке <code className="font-mono">UTF-8 с BOM (\uFEFF)</code> с разделителем точка с запятой (<code className="font-mono">;</code>) для прямого открытия в Excel / Numbers. Выгружаются все 11 столбцов: <i>Оценка, Функция, Предел A, Предел B, Алгоритм, Метод, Шаг / Точность, Вычисленное, Точное, Абс. погрешность, Отн. погрешность (%)</i>.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Кнопка «Очистить»</b> — удаляет все накопленные записи журнала и сбрасывает верхние индикаторы в состояние ожидания.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Горизонтальная и вертикальная прокрутка</b> — таблица имеет защиту от переноса строк (<code className="font-mono">whitespace-nowrap</code>) и плавный скролл слева направо на любых разрешениях экрана.
                    </li>
                  </ul>
                </div>

                {/* Элементы интерактивного графика */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Элементы интерактивного графика:
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b>Синяя гладкая кривая</b> — точный график подынтегральной функции <code className="font-mono">y = f(x)</code> (360 точек семплирования).
                    </li>
                    <li>
                      <b>Закрашенные фигуры разбиения</b> — прямоугольники (левые, правые, средние), трапеции, квадратичные параболы Лагранжа (для Симпсона) или подотрезки переменной ширины (для адаптивного алгоритма).
                    </li>
                    <li>
                      <b>Вертикальные пунктирные линии a и b</b> — границы отрезка интегрирования.
                    </li>
                    <li>
                      <b>Центральный инспектор координат</b> — при наведении курсора вверху по центру показывает точные координаты <code className="font-mono">x</code> и <code className="font-mono">f(x)</code> с перекрестием на кривой.
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'backend' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    7. Программная реализация модуля интегрирования (Backend / API)
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Серверная часть реализована на Python (<code className="font-mono">FastAPI + SymPy</code>) и разделена на аналитический парсер и вычислительное ядро квадратурных формул:
                  </p>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      backend/parser.py — parse_and_evaluate(func_str, a, b)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Нормализует синтаксис (<code className="font-mono">^ → **</code>, <code className="font-mono">ln → log</code>, <code className="font-mono">log10</code>, <code className="font-mono">cbrt</code>, неявное умножение <code className="font-mono">2x → 2*x</code> без искажения научной нотации <code className="font-mono">1e-3</code>), строит символьное дерево SymPy, проверяет отсутствие посторонних переменных, компилирует быструю функцию <code className="font-mono">f(x)</code> с проверкой области определения (<code className="font-mono">math.isfinite</code>) и вычисляет точный интеграл <code className="font-mono">sympy.integrate</code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      backend/math_engine.py — Численные методы интегрирования
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>left_rect(f, a, b, n), right_rect(f, a, b, n), mid_rect(f, a, b, n), trapezoid(f, a, b, n), simpson(f, a, b, n) — 5 квадратурных формул с постоянным шагом</li>
                      <li>runge_algorithm_left_rect(f, a, b, eps) — правило Рунге двойного пересчёта с удвоением сетки n → 2n и возвратом кортежа (res, final_n, runge_err)</li>
                      <li>adaptive_algorithm_left_rect(f, a, b, eps, return_segments=True) — локально-адаптивное интегрирование с пропорциональным масштабированием допуска ε · (h / (b - a)) и возвратом списка подотрезков [x0, x1]</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      backend/main.py — HTTP Эндпоинты численного интегрирования
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>POST /api/integrate/const — расчёт выбранной квадратурной формулой с постоянным шагом h = (b - a) / n</li>
                      <li>POST /api/integrate/variable — расчёт алгоритмом двойного пересчёта (Рунге) или локально-адаптивным дроблением</li>
                      <li>POST /api/integrate/compare — пакетное сравнение всех 6 методов при одинаковых параметрах n и ε</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================== */}
            {/* ПОЛНАЯ 7-РАЗДЕЛЬНАЯ ДОКУМЕНТАЦИЯ ДЛЯ МОДУЛЯ РЕШЕНИЯ ЗАДАЧИ КОШИ ОДУ */}
            {/* =================================================================== */}

            {activeTab === 'ode-overview' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    1. Назначение и архитектура модуля решения задачи Коши для ОДУ
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Модуль <b>«y&apos; ОДУ»</b> предназначен для численного и аналитического решения начальной задачи (задачи Коши) для обыкновенных дифференциальных уравнений 1-го и 2-го порядков, а также нормальных систем из 3-х дифференциальных уравнений на заданном отрезке с равномерным шагом{' '}
                    <span className="font-mono font-medium" style={{ color: 'var(--apple-text)' }}>
                      h = (b − x₀) / n
                    </span>
                    .
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Символьный решатель (SymPy dsolve) + эталон РК4
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Для ОДУ 1-го порядка сервер автоматически обращается к символьному решателю{' '}
                      <code className="font-mono">sympy.dsolve(ode_eq, y(x), ics=...)</code>, находит точную аналитическую формулу интегральной кривой (например,{' '}
                      <code className="font-mono">y(x) = exp(−x·(x − 2)/2)</code>) и вычисляет истинную погрешность в каждом узле сетки. Если уравнение не интегрируется в элементарных функциях (а также для ОДУ 2-го порядка и систем), эталонное решение строится методом Рунге — Кутта 4-го порядка на сверхмелкой сетке (до <code className="font-mono">60 000</code> шагов).
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Два одношаговых метода и двойной пересчёт на сетке h/2
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Каждая задача одновременно просчитывается <b>явным методом Эйлера</b> 1-го порядка точности{' '}
                      <code className="font-mono">O(h)</code> и <b>классическим методом Рунге — Кутта 4-го порядка</b>{' '}
                      <code className="font-mono">O(h⁴)</code> как на основной сетке с шагом <code className="font-mono">h</code> (<code className="font-mono">n</code> частей), так и на сгущённой сетке с половинным шагом <code className="font-mono">h/2</code> (<code className="font-mono">2n</code> частей) для вычисления апостериорной оценки погрешности по правилу Рунге.
                    </p>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold">Что происходит при нажатии трёх кнопок расчёта:</h4>
                  <ul className="list-disc pl-5 space-y-2.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>«Решить задачу Коши»</b> — отправляет запрос к соответствующему эндпоинту (<code className="font-mono">/api/ode/first</code>, <code className="font-mono">/api/ode/second</code> или <code className="font-mono">/api/ode/system</code>) с выбранным методом (<code className="font-mono">euler</code> или <code className="font-mono">rk4</code>), обновляет 4 верхние карточки KPI, строит на графике 3 интегральные кривые (Эталон, Эйлер, РК4), заполняет «Таблицу узлов решения» и добавляет запись в «Журнал расчётов ОДУ».
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>«Сравнить Эйлера и Рунге — Кутта»</b> — за один клик выполняет расчёт текущей задачи обоими методами на одной и той же сетке <code className="font-mono">n</code> и одновременно записывает обе строки в «Журнал расчётов ОДУ», где они автоматически ранжируются бейджами <code className="font-mono">Лучший</code> и <code className="font-mono">Худший</code> с подсчётом минимальной и максимальной погрешностей.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>«Подобрать шаг метода Эйлера»</b> — автоматически уменьшает шаг <code className="font-mono">h</code> (удваивая число разбиений <code className="font-mono">n = 10, 20, 40, 80, ...</code> для ОДУ 1-го порядка или увеличивая <code className="font-mono">n</code> в 10–20 раз для ОДУ 2-го порядка и систем), пока решение методом Эйлера не сблизится с решением методом Рунге — Кутта до требуемой точности, и выводит подробный отчёт в строке статуса.
                    </li>
                  </ul>
                </div>

                <OdeWorkspaceSchematic />
              </div>
            )}

            {activeTab === 'ode-syntax' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    2. Устройство панели «Задача Коши для ОДУ», пресеты и синтаксис
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Левая панель управляет выбором класса дифференциальной задачи, численного метода, контрольных примеров и начальных условий. Ниже подробно описан каждый элемент сверху вниз.
                  </p>
                </div>

                {/* 1. Переключатель типа задачи и метода */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    1. Переключатель класса задачи и карточки «Численный метод»:
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm">
                    <div className="border-b pb-2.5" style={{ borderColor: 'var(--apple-border)' }}>
                      <b>Сегментированный переключатель класса задачи (3 вкладки):</b>
                      <ul className="list-disc pl-5 mt-1 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                        <li><b>«ОДУ 1-го пор.»</b> — скалярное уравнение <code className="font-mono">y&apos; = f(x, y)</code> с одним начальным условием <code className="font-mono">y(x₀) = y₀</code>.</li>
                        <li><b>«ОДУ 2-го пор.»</b> — уравнение второго порядка <code className="font-mono">y&apos;&apos; = f(x, y, z)</code>, где <code className="font-mono">z = y&apos;</code>, с двумя начальными условиями <code className="font-mono">y(x₀) = y₀</code> и <code className="font-mono">y&apos;(x₀) = z₀</code>.</li>
                        <li><b>«Система 3-х»</b> — нормальная система трёх уравнений <code className="font-mono">dx/dt = f₁(t, x, y, z)</code>, <code className="font-mono">dy/dt = f₂(t, x, y, z)</code>, <code className="font-mono">dz/dt = f₃(t, x, y, z)</code> с начальным вектором <code className="font-mono">x(t₀), y(t₀), z(t₀)</code>.</li>
                      </ul>
                    </div>
                    <div>
                      <b>Карточки секции «01 · Численный метод» (с LED-индикатором активной схемы):</b>
                      <ul className="list-disc pl-5 mt-1 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                        <li><b>Метод Эйлера</b> (бейдж <code className="font-mono">O(h)</code>) — явная схема 1-го порядка <code className="font-mono">yᵢ₊₁ = yᵢ + h·f(xᵢ, yᵢ)</code>.</li>
                        <li><b>Метод Рунге — Кутта 4</b> (бейдж <code className="font-mono">O(h⁴)</code>) — классическая четырёхэтапная схема 4-го порядка <code className="font-mono">yᵢ₊₁ = yᵢ + (k₁ + 2k₂ + 2k₃ + k₄) / 6</code>.</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 2. Полный справочник 10 контрольных примеров */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    2. Секция «Контрольные примеры» (10 встроенных задач):
                  </h4>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    При клике по любому примеру автоматически заполняются все поля уравнений, начальных условий и числа шагов <code className="font-mono">n</code>, подсвечивается активная карточка пресета и мгновенно обновляется график и таблица узлов:
                  </p>

                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="font-medium" style={{ color: 'var(--apple-text)' }}>Для ОДУ 1-го порядка (5 пресетов):</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>y·(1 − x)</span> — задача Коши на <code className="font-mono">[0; 1]</code>, <code className="font-mono">y(0) = 1</code>, <code className="font-mono">n = 10</code> (<code className="font-mono">h = 0.1</code>). Точное аналитическое решение: <code className="font-mono">y(x) = exp(x − x²/2)</code>, в конце отрезка <code className="font-mono">y<sub>точн</sub>(1) = √e ≈ 1.648721</code>.
                      </div>
                      <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>x + y</span> — линейное уравнение на <code className="font-mono">[0; 0.4]</code>, <code className="font-mono">y(0) = 1</code>, <code className="font-mono">n = 4</code> (<code className="font-mono">h = 0.1</code>). Точное решение: <code className="font-mono">y(x) = 2·exp(x) − x − 1</code>.
                      </div>
                      <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>y + x²</span> — задача Коши на <code className="font-mono">[0; 0.5]</code>, <code className="font-mono">y(0) = 1</code>, <code className="font-mono">n = 5</code> (<code className="font-mono">h = 0.1</code>). Точное решение: <code className="font-mono">y(x) = 3·exp(x) − x² − 2·x − 2</code>.
                      </div>
                      <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>y − x²</span> — задача Коши на <code className="font-mono">[1; 2]</code>, <code className="font-mono">y(1) = 0</code>, <code className="font-mono">n = 10</code> (<code className="font-mono">h = 0.1</code>).
                      </div>
                      <div className="p-3 rounded-xl border md:col-span-2" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>−y / x</span> — уравнение с разделяющимися переменными на <code className="font-mono">[2; 4]</code>, <code className="font-mono">y(2) = 1</code>, <code className="font-mono">n = 10</code> (<code className="font-mono">h = 0.2</code>). Точное решение: гипербола <code className="font-mono">y(x) = 2 / x</code>, <code className="font-mono">y<sub>точн</sub>(4) = 0.5</code>.
                      </div>
                    </div>

                    <div className="font-medium pt-2" style={{ color: 'var(--apple-text)' }}>Для ОДУ 2-го порядка и системы 3-х ОДУ (5 пресетов):</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>y&apos;&apos; + y&apos;/x + y = 0 (n = 10 и n = 5)</span> — уравнение Бесселя в виде <code className="font-mono">y&apos;&apos; = −z / x − y</code> на <code className="font-mono">[1; 1.5]</code> при <code className="font-mono">y(1) = 0.77</code>, <code className="font-mono">y&apos;(1) = −0.44</code> с шагами <code className="font-mono">h = 0.05</code> и <code className="font-mono">h = 0.1</code>.
                      </div>
                      <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>Осциллятор: y&apos;&apos; + y = 0</span> — гармонические колебания <code className="font-mono">y&apos;&apos; = −y</code> на <code className="font-mono">[0; 3.14]</code> при <code className="font-mono">y(0) = 1</code>, <code className="font-mono">y&apos;(0) = 0</code> (точное решение <code className="font-mono">y(x) = cos(x)</code>).
                      </div>
                      <div className="p-3 rounded-xl border md:col-span-2" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                        <span className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>Система 3-х ОДУ (n = 10 и n = 100)</span> — нормальная система:{' '}
                        <code className="font-mono">dx/dt = −2·x + 5·z</code>,{' '}
                        <code className="font-mono">dy/dt = sin(t − 1)·x − y + 3·z</code>,{' '}
                        <code className="font-mono">dz/dt = −x + 2·z</code> на <code className="font-mono">[0; 0.3]</code> при <code className="font-mono">x(0) = 2, y(0) = 1, z(0) = 1</code> с базовым шагом <code className="font-mono">h = 0.03</code> (<code className="font-mono">n = 10</code>) и уменьшенным в 10 раз шагом <code className="font-mono">h = 0.003</code> (<code className="font-mono">n = 100</code>).
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Поля ввода и допустимые переменные */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    3. Поля ввода правых частей, начальных условий и разрешённые переменные:
                  </h4>
                  <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>В режиме «ОДУ 1-го пор.»</b> разрешены только переменные <code className="font-mono">x</code> и <code className="font-mono">y</code>. Поля: <code className="font-mono">x₀</code> (начальная абсцисса), <code className="font-mono">y(x₀)</code> (начальная ордината), <code className="font-mono">Конец b</code> (правая граница отрезка, <code className="font-mono">b ≠ x₀</code>), <code className="font-mono">Шагов n</code> (число разбиений от <code className="font-mono">1</code> до <code className="font-mono">100 000</code>).
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>В режиме «ОДУ 2-го пор.»</b> разрешены переменные <code className="font-mono">x</code>, <code className="font-mono">y</code> и <code className="font-mono">z</code> (где <code className="font-mono">z = y&apos;</code> — первая производная). Дополнительно вводится начальный наклон <code className="font-mono">y&apos;(x₀) = z₀</code>.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>В режиме «Система 3-х»</b> разрешены независимая переменная времени <code className="font-mono">t</code> и три фазовые координаты <code className="font-mono">x</code>, <code className="font-mono">y</code>, <code className="font-mono">z</code>. При попытке ввести посторонний символ парсер вернёт диагностическое сообщение со списком разрешённых переменных.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Поддерживаемые математические функции и операции:</b> <code className="font-mono">+, -, *, /, ^ (**), sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, exp, ln, log, log10, sqrt, cbrt, abs, pi, e</code>, а также неявное умножение (<code className="font-mono">2x</code>, <code className="font-mono">y(1-x)</code>) и научная запись чисел (<code className="font-mono">1e-3</code>).
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'ode-methods' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    3. Одношаговые численные методы Эйлера и Рунге — Кутта 4-го порядка
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Для численного интегрирования задачи Коши <code className="font-mono">y&apos; = f(x, y), y(x₀) = y₀</code> на отрезке <code className="font-mono">[x₀; b]</code> строится равномерная сетка узлов{' '}
                    <code className="font-mono font-semibold">xᵢ = x₀ + i·h</code> (<code className="font-mono">i = 0, 1, ..., n</code>) с постоянным шагом{' '}
                    <code className="font-mono font-semibold">h = (b − x₀) / n</code>.
                  </p>
                </div>

                {/* Метод Эйлера */}
                <div className="apple-well rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      1. Явный метод Эйлера (euler_ode1)
                    </span>
                    <span
                      className="text-xs font-mono px-2.5 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}
                    >
                      Порядок точности O(h)
                    </span>
                  </div>
                  <div className="font-mono text-xs sm:text-sm py-1">
                    xᵢ₊₁ = xᵢ + h,   yᵢ₊₁ = yᵢ + h · f(xᵢ, yᵢ)
                  </div>
                  <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                    На каждом элементарном участке <code className="font-mono">[xᵢ; xᵢ₊₁]</code> неизвестная интегральная кривая заменяется отрезком касательной, проведённой в левом узле <code className="font-mono">(xᵢ, yᵢ)</code> с угловым коэффициентом <code className="font-mono">tg αᵢ = f(xᵢ, yᵢ)</code>. Локальная погрешность на одном шаге имеет порядок <code className="font-mono">O(h²)</code>, а глобальная накопленная погрешность на всём отрезке — <code className="font-mono">O(h)</code>.
                  </p>
                </div>

                {/* Метод Рунге — Кутта 4 */}
                <div className="apple-well rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      2. Классический метод Рунге — Кутта 4-го порядка (rk4_ode1)
                    </span>
                    <span
                      className="text-xs font-mono px-2.5 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}
                    >
                      Порядок точности O(h⁴)
                    </span>
                  </div>
                  <div className="font-mono text-xs sm:text-sm space-y-1 py-1">
                    <div>k₁ = h · f(xᵢ, yᵢ)</div>
                    <div>k₂ = h · f(xᵢ + h/2, yᵢ + k₁/2)</div>
                    <div>k₃ = h · f(xᵢ + h/2, yᵢ + k₂/2)</div>
                    <div>k₄ = h · f(xᵢ + h, yᵢ + k₃)</div>
                    <div className="font-semibold pt-0.5">yᵢ₊₁ = yᵢ + (k₁ + 2k₂ + 2k₃ + k₄) / 6</div>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                    На каждом шаге вычисляются четыре пробных приращения <code className="font-mono">k₁..k₄</code> (в начале, дважды в середине и в конце шага) и усредняются с весами параболической формулы Симпсона <code className="font-mono">(1, 2, 2, 1) / 6</code>. Локальная погрешность на шаге равна <code className="font-mono">O(h⁵)</code>, а глобальная на всём отрезке — <code className="font-mono">O(h⁴)</code>.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'ode-higher' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    4. Сведение ОДУ 2-го порядка к системе и решение систем 3-х ОДУ
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Любое дифференциальное уравнение высшего порядка сводится к нормальной системе уравнений 1-го порядка введением дополнительных фазовых переменных, после чего вектор состояния интегрируется синхронно.
                  </p>
                </div>

                {/* ОДУ 2-го порядка */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    1. Задача Коши для ОДУ 2-го порядка (euler_ode2, rk4_ode2)
                  </div>
                  <div className="font-mono text-xs sm:text-sm">
                    Замена y&apos; = z  ⇒  система:  y&apos; = z,   z&apos; = f(x, y, z)
                  </div>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    Уравнение <code className="font-mono">y&apos;&apos; = f(x, y, y&apos;)</code> с начальными условиями <code className="font-mono">y(x₀) = y₀</code> и <code className="font-mono">y&apos;(x₀) = z₀</code> сводится к замкнутой системе двух ОДУ 1-го порядка:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b>Шаг метода Эйлера:</b> <code className="font-mono">yᵢ₊₁ = yᵢ + h·zᵢ</code>, <code className="font-mono">zᵢ₊₁ = zᵢ + h·f(xᵢ, yᵢ, zᵢ)</code>.
                    </li>
                    <li>
                      <b>Шаг метода Рунге — Кутта 4:</b> синхронно вычисляются пары коэффициентов <code className="font-mono">(k₁, l₁)</code>, <code className="font-mono">(k₂, l₂)</code>, <code className="font-mono">(k₃, l₃)</code>, <code className="font-mono">(k₄, l₄)</code>, после чего <code className="font-mono">yᵢ₊₁ = yᵢ + (k₁ + 2k₂ + 2k₃ + k₄)/6</code> и <code className="font-mono">zᵢ₊₁ = zᵢ + (l₁ + 2l₂ + 2l₃ + l₄)/6</code>.
                    </li>
                  </ul>
                </div>

                {/* Система 3-х ОДУ */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    2. Нормальная система 3-х ОДУ 1-го порядка (euler_system3, rk4_system3)
                  </div>
                  <div className="font-mono text-xs sm:text-sm">
                    dx/dt = f₁(t, x, y, z),   dy/dt = f₂(t, x, y, z),   dz/dt = f₃(t, x, y, z)
                  </div>
                  <p className="text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    Векторная система интегрируется на отрезке времени <code className="font-mono">t ∈ [t₀; b]</code> с шагом <code className="font-mono">h = (b − t₀) / n</code>. На каждом полушаге метода Рунге — Кутта 4 сначала вычисляются все три компоненты текущего этапа{' '}
                    <code className="font-mono whitespace-nowrap">
                      (k<sub>1x</sub>, k<sub>1y</sub>, k<sub>1z</sub>)
                    </code>
                    , и только затем они одновременно подставляются во все три функции для расчёта следующих этапов{' '}
                    <code className="font-mono whitespace-nowrap">
                      (k<sub>2x</sub>, k<sub>2y</sub>, k<sub>2z</sub>)
                    </code>
                    ,{' '}
                    <code className="font-mono whitespace-nowrap">
                      (k<sub>3x</sub>, k<sub>3y</sub>, k<sub>3z</sub>)
                    </code>{' '}
                    и{' '}
                    <code className="font-mono whitespace-nowrap">
                      (k<sub>4x</sub>, k<sub>4y</sub>, k<sub>4z</sub>)
                    </code>
                    .
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'ode-metrics' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    5. Подробное описание всех выводимых чисел и показателей (ОДУ)
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    В верхней части рабочей области расположены 4 сводных блока ключевых показателей (KPI), а также система контроля погрешности по правилу Рунге.
                  </p>
                </div>

                {/* 4 карточки KPI */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-sm font-serif italic shrink-0"
                        style={{ background: 'linear-gradient(180deg, #38a1ff 0%, #0071e3 100%)' }}
                      >
                        y
                      </span>
                      <span className="font-semibold">
                        1. Численное в b (y<sub>числ</sub>(b))
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Значение численного решения в конечной точке отрезка <code className="font-mono">x = b</code> (или выбранной компоненты <code className="font-mono">x(b), y(b), z(b)</code> для системы 3-х ОДУ) с точностью до 6 знаков после запятой (<code className="font-mono">toFixed(6)</code>). В нижней подписи отображается активный метод.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-xs font-serif italic shrink-0"
                        style={{ background: 'linear-gradient(180deg, #a970ff 0%, #7d3aed 100%)' }}
                      >
                        y*
                      </span>
                      <span className="font-semibold">
                        2. Эталон (SymPy / РК4) (y<sub>точн</sub>(b))
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Точное эталонное значение в правом конце отрезка <code className="font-mono">b</code>. Если <code className="font-mono">sympy.dsolve</code> нашёл замкнутое аналитическое решение, под числом выводится символьная формула <code className="font-mono">y(x) = ...</code>; иначе — границы отрезка <code className="font-mono">[x₀; b]</code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-xs font-mono font-semibold shrink-0"
                        style={{ background: 'linear-gradient(180deg, #34d058 0%, #248a3d 100%)' }}
                      >
                        Δ
                      </span>
                      <span className="font-semibold">3. Макс. погр. |Δ|</span>
                    </div>
                    <div className="font-mono text-xs overflow-x-auto whitespace-nowrap">
                      max |Δ| = max<sub>0 ≤ i ≤ n</sub> |y<sub>точн</sub>(x<sub>i</sub>) − y<sub>числ</sub>(x<sub>i</sub>)|
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Максимальное по модулю отклонение численного решения от эталонного по всем узлам сетки <code className="font-mono">i = 0, …, n</code> (для системы 3-х ОДУ — максимум чебышёвской нормы <code className="font-mono">max(|Δxᵢ|, |Δyᵢ|, |Δzᵢ|)</code>). В подписи под числом выводится максимальная апостериорная оценка по правилу Рунге.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="apple-squircle-icon w-7 h-7 flex items-center justify-center text-xs font-mono font-semibold shrink-0"
                        style={{ background: 'linear-gradient(180deg, #ffab2e 0%, #ef8600 100%)' }}
                      >
                        h
                      </span>
                      <span className="font-semibold">4. Шаг сетки h и число разбиений n</span>
                    </div>
                    <div className="font-mono text-xs">
                      h = (b − x₀) / n
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Отображает величину шага интегрирования <code className="font-mono">h</code> с точностью до 5 знаков после запятой и общее число шагов <code className="font-mono">n</code> (включая автоматически подобранное <code className="font-mono">n</code>).
                    </p>
                  </div>
                </div>

                {/* Правило Рунге и автоподбор шага */}
                <div className="apple-well rounded-2xl p-5 space-y-3">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Апостериорная оценка погрешности по правилу Рунге и автоподбор шага:
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Правило Рунге на сетках h и h/2:</b> одновременно с основным расчётом (на <code className="font-mono">n</code> шагах с шагом <code className="font-mono">h</code>) сервер выполняет контрольный расчёт с половинным шагом <code className="font-mono">h/2</code> (на <code className="font-mono">2n</code> шагах). В каждом основном узле <code className="font-mono">x<sub>i</sub></code> оценка погрешности вычисляется по формуле{' '}
                      <code className="font-mono whitespace-nowrap">
                        R<sub>i</sub> = |y<sub>i</sub><sup>(h)</sup> − y<sub>2i</sub><sup>(h/2)</sup>| / (2<sup>p</sup> − 1)
                      </code>
                      , где <code className="font-mono whitespace-nowrap">2<sup>p</sup> − 1 = 1</code> для Эйлера (<code className="font-mono">p = 1</code>) и <code className="font-mono whitespace-nowrap">2<sup>p</sup> − 1 = 15</code> для Рунге — Кутта 4 (<code className="font-mono">p = 4</code>).
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Алгоритм автоматического подбора шага Эйлера:</b> при нажатии кнопки <b>«Подобрать шаг метода Эйлера»</b> для ОДУ 1-го порядка число разбиений последовательно удваивается (<code className="font-mono whitespace-nowrap">n = 10 · 2<sup>k</sup> = 10, 20, 40, 80, 160, 320, 640…</code>), пока максимальное расхождение в контрольных узлах{' '}
                      <code className="font-mono whitespace-nowrap">
                        max<sub>i</sub> |y<sub>Эйлер</sub>(x<sub>i</sub>) − y<sub>РК4</sub>(x<sub>i</sub>)|
                      </code>{' '}
                      не станет меньше <code className="font-mono">0.001</code>.
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'ode-journal' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    6. График интегральных кривых, Таблица узлов и Журнал расчётов ОДУ
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Описание всех визуальных элементов графика, столбцов таблицы узлов решения и журнала экспериментов.
                  </p>
                </div>

                {/* График интегральных кривых */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    1. Интерактивный SVG-график интегральных кривых:
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b>Изумрудная сплошная кривая (Эталон)</b> — гладкая траектория точного аналитического решения SymPy (или эталонного решения РК4 из 200 плотных точек).
                    </li>
                    <li>
                      <b>Янтарная пунктирная ломаная с узлами (Эйлер)</b> — приближённое решение методом Эйлера 1-го порядка, наглядно демонстрирующее накопление погрешности при крупном шаге <code className="font-mono">h</code>.
                    </li>
                    <li>
                      <b>Голубая сплошная кривая с узлами (РК4)</b> — приближённое решение методом Рунге — Кутта 4-го порядка, практически сливающееся с эталонной кривой даже при <code className="font-mono">n = 10</code>.
                    </li>
                    <li>
                      <b>Переключатель <code className="font-mono">x(t) / y(t) / z(t)</code></b> — появляется в шапке графика при решении системы 3-х ОДУ и позволяет поочерёдно исследовать каждую из трёх фазовых координат.
                    </li>
                    <li>
                      <b>Двусторонняя синхронизация с таблицей узлов</b> — при наведении мыши на узел графика или строку таблицы на графике появляется вертикальная линия сечения <code className="font-mono">x = xᵢ</code>, а активные точки Эйлера и РК4 увеличиваются в размере.
                    </li>
                  </ul>
                </div>

                {/* Таблица узлов решения */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    2. Все столбцы «Таблицы узлов решения» (с кнопкой «На весь экран»):
                  </h4>
                  <div className="space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <div>• <b><code className="font-mono">i</code></b> — порядковый номер узла сетки (<code className="font-mono">0, 1, …, n</code>).</div>
                    <div>• <b><code className="font-mono">xᵢ</code> (или <code className="font-mono">tᵢ</code>)</b> — координата узла независимой переменной <code className="font-mono">x₀ + i·h</code>.</div>
                    <div>• <b><code className="font-mono">yᵢ (шаг h)</code></b> — численное значение выбранного метода на основной сетке с шагом <code className="font-mono">h</code> (выделено синим цветом).</div>
                    <div>• <b><code className="font-mono">yᵢ (шаг h/2)</code></b> — уточнённое численное значение в том же узле <code className="font-mono">xᵢ</code>, полученное при прогоне с половинным шагом <code className="font-mono">h/2</code>.</div>
                    <div>• <b><code className="font-mono">y&apos;ᵢ = zᵢ</code></b> (для ОДУ 2-го порядка) — численное значение первой производной в узле <code className="font-mono">xᵢ</code>.</div>
                    <div>• <b><code className="font-mono">yᵢ (Эйлер)</code> и <code className="font-mono">yᵢ (РК4)</code></b> (или <code className="font-mono">xᵢ, yᵢ, zᵢ</code> для системы 3-х ОДУ) — значения обоих методов в узле для прямого сопоставления.</div>
                    <div>• <b><code className="font-mono">Эталон</code></b> — точное значение <code className="font-mono">y<sub>точн</sub>(x<sub>i</sub>)</code> в узле.</div>
                    <div>• <b><code className="font-mono">Рунге</code></b> — апостериорная оценка погрешности{' '}
                      <code className="font-mono whitespace-nowrap">
                        |y<sub>i</sub><sup>(h)</sup> − y<sub>2i</sub><sup>(h/2)</sup>| / (2<sup>p</sup> − 1)
                      </code>{' '}
                      в экспоненциальной форме.
                    </div>
                    <div>• <b><code className="font-mono">|Δᵢ|</code></b> — истинная абсолютная погрешность{' '}
                      <code className="font-mono whitespace-nowrap">
                        |y<sub>точн</sub>(x<sub>i</sub>) − y<sub>i</sub>|
                      </code>{' '}
                      в данном узле.
                    </div>
                  </div>
                </div>

                {/* Журнал расчётов ОДУ */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    3. «Журнал расчётов ОДУ», полоса «Лучший результат», CSV и полноэкранный режим:
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b>Автоматическая классификация (<code className="font-mono">Лучший / Средний / Худший</code>):</b> внутри каждой задачи (одинаковый тип, уравнение и интервал) строка с наименьшей максимальной погрешностью <code className="font-mono">max |Δ|</code> получает синий бейдж <b>«Лучший»</b>, с наибольшей — красный бейдж <b>«Худший»</b>, промежуточные — янтарный <b>«Средний»</b>.
                    </li>
                    <li>
                      <b>Сводная полоса «Лучший результат»:</b> постоянно отображает наиболее точный метод и сетку, минимальную достигнутую погрешность <code className="font-mono">Мин. абс. погр. |Δ|</code> и максимальную погрешность <code className="font-mono">Макс. абс. погр. |Δ|</code>.
                    </li>
                    <li>
                      <b>Кнопки «Копировать MD», «На весь экран», «CSV» и «Очистить»:</b> позволяют в один клик скопировать таблицу узлов или журнал в Markdown (для вставки в отчёт), развернуть таблицу в модальное окно (<code className="font-mono">max-w-[1720px]</code>), выгрузить эксперименты в <code className="font-mono">ode_calculations_YYYY-MM-DD.csv</code> (<code className="font-mono">UTF-8 с BOM</code>) или очистить историю. Все малые погрешности выводятся в типографической научной нотации (<code className="font-mono">5.31·10⁻²</code>).
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'ode-backend' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    7. Программная реализация модуля ОДУ (Функции Backend и REST API)
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Все алгоритмы численного и символьного интегрирования задач Коши сосредоточены в модуле <code className="font-mono">backend/ode_engine.py</code> и доступны через REST-эндпоинты в <code className="font-mono">backend/main.py</code>:
                  </p>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      1. Парсер и символьный решатель — backend/ode_engine.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>_normalize_ode_expression(expr_str) — нормализация ^ → **, типографских минусов и неявного умножения с сохранением научной нотации (1e-3)</li>
                      <li>compile_ode_function(expr_str, allowed_vars) — проверка разрешённых переменных (x,y), (x,y,z) или (t,x,y,z) и компиляция безопасной функции с контролем math.isfinite</li>
                      <li>try_symbolic_exact_ode1(expr, sym_vars, x0, y0) — аналитическое решение задачи Коши через sympy.dsolve с подстановкой начального условия y(x0) = y0</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      2. Вычислительные функции Эйлера и Рунге — Кутта 4 — backend/ode_engine.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>euler_ode1(f, x0, y0, b, n) и rk4_ode1(f, x0, y0, b, n) — базовые решатели ОДУ 1-го порядка</li>
                      <li>solve_ode1(func_str, x0, y0, b, n, method) — полный расчёт на сетках h и h/2, аналитический эталон SymPy / РК4, правило Рунге и плотная кривая dense_curve (201 точка)</li>
                      <li>match_euler_to_rk4_ode1(func_str, x0, y0, b, n_rk4=10, target_diff=0.001) — итеративное удвоение сетки Эйлера n = 10·2^k до сближения с РК4</li>
                      <li>euler_ode2, rk4_ode2, solve_ode2(func_str, x0, y0, z0, b, n, method) — решение ОДУ 2-го порядка сведением к системе y&apos; = z, z&apos; = f(x, y, z)</li>
                      <li>euler_system3, rk4_system3, solve_system3(f1, f2, f3, t0, x0, y0, z0, b, n, method) — синхронное векторное интегрирование системы 3-х ОДУ</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      3. HTTP Эндпоинты FastAPI — backend/main.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>POST /api/ode/first — решение задачи Коши для ОДУ 1-го порядка</li>
                      <li>POST /api/ode/first/match — автоматический подбор шага h метода Эйлера под точность РК4</li>
                      <li>POST /api/ode/second — решение задачи Коши для ОДУ 2-го порядка</li>
                      <li>POST /api/ode/system — решение задачи Коши для системы 3-х ОДУ 1-го порядка</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================== */}
            {/* ПОЛНАЯ 7-РАЗДЕЛЬНАЯ ДОКУМЕНТАЦИЯ ДЛЯ МОДУЛЯ РЕШЕНИЯ СЛАУ (Ax = B)   */}
            {/* =================================================================== */}

            {activeTab === 'slae-overview' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    1. Назначение и архитектура модуля решения СЛАУ методом Гаусса
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Модуль <b>«Ax=B СЛАУ»</b> предназначен для численного и аналитического решения систем линейных алгебраических уравнений вида{' '}
                    <span className="font-mono font-medium whitespace-nowrap" style={{ color: 'var(--apple-text)' }}>
                      A · X = B
                    </span>{' '}
                    размерности от <code className="font-mono">2×2</code> до <code className="font-mono">5×5</code> тремя модификациями метода Гаусса (последовательное исключение по столбцам, оптимальное исключение и метод Гаусса — Жордана), а также исследования устойчивости плохо обусловленной матрицы Уилсона при возмущениях столбца свободных членов <code className="font-mono">B</code>.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Трёхэтапный протокол решения
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Программа последовательно выполняет и распечатывает: <b>1) исходные данные</b> (расширенную матрицу <code className="font-mono">(A | B)</code>), <b>2) результат этапа прямого хода</b> (преобразованную матрицу <code className="font-mono">(Ã | B̃)</code> и промежуточные шаги по столбцам), <b>3) результат этапа обратного хода</b> (формулы вычисления корней <code className="font-mono">x<sub>i</sub></code> и вектор невязки <code className="font-mono">R = B − A·X</code>).
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Символьный эталон SymPy и анализ обусловленности
                    </div>
                    <p className="text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      Одновременно с численным решением в числах с плавающей точкой сервер вычисляет точное решение в рациональных дробях через <code className="font-mono">sympy.Matrix.LUsolve</code>, находит точный определитель <code className="font-mono">det(A)</code>, обратную матрицу <code className="font-mono">A<sup>−1</sup></code> и число обусловленности <code className="font-mono">cond<sub>∞</sub>(A) = ‖A‖<sub>∞</sub> · ‖A<sup>−1</sup>‖<sub>∞</sub></code>.
                    </p>
                  </div>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="m-ch-tag">MAT-01 · HEATMAP PLAYER</span>
                    <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Тепловая карта матрицы и пошаговый плеер Гаусса
                    </h4>
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Над текстовым протоколом расположен визуализатор расширенной матрицы <code className="font-mono">(A | B)</code> с кнопками плеера <code className="font-mono">⏮ / ◀ Шаг / ▶ Авто / Шаг ▶ / ⏭</code>: подсвечивается ведущий элемент (<b>PIVOT</b>), цветами кодируются знаки (<code className="font-mono">+</code> синий, <code className="font-mono">−</code> красный) и амплитуды коэффициентов, а обнулённые поддиагональные ячейки (<code className="font-mono">0.000</code>) наглядно показывают ход триангуляции / диагонализации.
                  </p>
                </div>
                <SlaeHeatmapSchematic />
              </div>
            )}

            {activeTab === 'slae-syntax' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    2. Устройство панели «Решение СЛАУ (A·X = B)» и контрольные примеры
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Левая панель управляет размерностью матрицы, выбором одной из трёх модификаций метода Гаусса, подстановкой контрольных примеров и редактированием коэффициентов <code className="font-mono">a<sub>ij</sub></code> и <code className="font-mono">b<sub>i</sub></code>.
                  </p>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3 text-xs sm:text-sm">
                  <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Встроенные контрольные примеры:
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Матрица Уилсона (Δb = 0)</b> — система <code className="font-mono">4×4</code> с матрицей <code className="font-mono">A = [[5, 7, 6, 5], [7, 10, 8, 7], [6, 8, 10, 9], [5, 7, 9, 10]]</code> и столбцом <code className="font-mono">B = (23, 32, 33, 31)<sup>T</sup></code>. Точное решение: <code className="font-mono">X = (1, 1, 1, 1)<sup>T</sup></code>.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Возмущения Δb = 0.1; 0.01; 0.001 (b<sub>1</sub> = 23.1; 23.01; 23.001)</b> — изменение первого элемента столбца свободных членов на заданную величину.
                    </li>
                    <li>
                      <b style={{ color: 'var(--apple-text)' }}>Знакопеременное Δb = ±0.1</b> — столбец <code className="font-mono">B = (23.1, 31.9, 33.1, 30.9)<sup>T</sup></code>, демонстрирующий максимальное усиление погрешности.
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'slae-methods' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    3. Математические модели схем метода Гаусса
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Оба метода приводят расширенную матрицу <code className="font-mono">(A | B)</code> (где столбец <code className="font-mono">B</code> присоединён как <code className="font-mono">(n+1)</code>-й столбец <code className="font-mono">a<sub>i,n+1</sub></code>) к верхнетреугольному виду, но отличаются нормировкой ведущей строки и балансом операций деления между I и II этапами.
                  </p>
                </div>

                {/* 1. Последовательное исключение */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      1. Метод Гаусса последовательного исключения по столбцам (схема единственного деления)
                    </span>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}>
                      Диагональ: ã<sub>ii</sub> = 1 (кроме ã<sub>nn</sub>)
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm space-y-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    <div>
                      <b>I этап (Прямой ход):</b> для каждого ведущего шага <code className="font-mono">i = 1 ÷ (n − 1)</code> все элементы <code className="font-mono">i</code>-й ведущей строки делятся на диагональный ведущий элемент <code className="font-mono">a<sub>ii</sub></code>, а затем из каждой <code className="font-mono">k</code>-й ведомой строки вычитаются элементы преобразованной ведущей строки, кратные коэффициенту <code className="font-mono">a<sub>ki</sub></code>:
                    </div>
                    <div className="font-mono text-xs sm:text-sm p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)', color: 'var(--apple-text)' }}>
                      <div>1) ã<sub>ij</sub> = a<sub>ij</sub> / a<sub>ii</sub>, &nbsp;&nbsp; j = i ÷ (n + 1) &nbsp;&nbsp; (при j = i получаем ã<sub>ii</sub> = 1)</div>
                      <div className="mt-1">2) ã<sub>kj</sub> = a<sub>kj</sub> − ã<sub>ij</sub> · a<sub>ki</sub>, &nbsp;&nbsp; k = (i + 1) ÷ n, &nbsp; j = i ÷ (n + 1) &nbsp;&nbsp; (при j = i получаем ã<sub>ki</sub> = 0)</div>
                    </div>
                    <div>
                      <b>II этап (Обратный ход):</b> так как диагональные элементы для <code className="font-mono">i = 1 ÷ (n − 1)</code> уже равны <code className="font-mono">1</code>, деление требуется только один раз (для <code className="font-mono">x<sub>n</sub></code>):
                    </div>
                    <div className="font-mono text-xs sm:text-sm p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)', color: 'var(--apple-text)' }}>
                      <div>x<sub>n</sub> = ã<sub>n, n+1</sub> / ã<sub>nn</sub></div>
                      <div className="mt-1">x<sub>i</sub> = ã<sub>i, n+1</sub> − ∑<sub>j=i+1</sub><sup>n</sup> ã<sub>ij</sub> · x<sub>j</sub>, &nbsp;&nbsp; i = (n − 1) ÷ 1</div>
                    </div>
                  </div>
                </div>

                {/* 2. Оптимальное исключение */}
                <div className="apple-well rounded-2xl p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      2. Метод оптимального исключения Гаусса (с неединичной диагональю)
                    </span>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--apple-card)', color: 'var(--apple-text-secondary)' }}>
                      Диагональ: ã<sub>ii</sub> ≠ 1
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm space-y-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    <div>
                      <b>I этап (Прямой ход):</b> ведущая <code className="font-mono">i</code>-я строка <b>не делится</b> на ведущий элемент <code className="font-mono">a<sub>ii</sub></code>. Вместо этого для каждой ведомой <code className="font-mono">k</code>-й строки вычисляется новый коэффициент преобразования <code className="font-mono">ã<sub>ki</sub> = a<sub>ki</sub> / a<sub>ii</sub></code> (на этапе прямого хода выполняется на <code className="font-mono">n − 1</code> операций деления меньше):
                    </div>
                    <div className="font-mono text-xs sm:text-sm p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)', color: 'var(--apple-text)' }}>
                      <div>1) ã<sub>ki</sub> = a<sub>ki</sub> / a<sub>ii</sub></div>
                      <div className="mt-1">2) ã<sub>kj</sub> = a<sub>kj</sub> − ã<sub>ki</sub> · a<sub>ij</sub>, &nbsp;&nbsp; i = 1 ÷ (n − 1), &nbsp; k = (i + 1) ÷ n, &nbsp; j = i ÷ (n + 1)</div>
                    </div>
                    <div>
                      <b>II этап (Обратный ход):</b> поскольку диагональные элементы треугольной матрицы не равны единице, на обратном ходе выполняется деление на <code className="font-mono">ã<sub>ii</sub></code> для каждого корня (суммарное число делений в обоих методах одинаково):
                    </div>
                    <div className="font-mono text-xs sm:text-sm p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)', color: 'var(--apple-text)' }}>
                      <div>x<sub>n</sub> = ã<sub>n, n+1</sub> / ã<sub>nn</sub></div>
                      <div className="mt-1">x<sub>i</sub> = ( ã<sub>i, n+1</sub> − ∑<sub>j=i+1</sub><sup>n</sup> ã<sub>ij</sub> · x<sub>j</sub> ) / ã<sub>ii</sub>, &nbsp;&nbsp; i = (n − 1) ÷ 1</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'slae-jordan' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    4. Метод Гаусса — Жордана (приведение к диагональной матрице)
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    В модификации Гаусса — Жордана матрица <code className="font-mono">A</code> приводится не к треугольному, а к <b>диагональному виду</b>{' '}
                    <code className="font-mono">Ã = diag[ã<sub>11</sub>, ã<sub>22</sub>, …, ã<sub>nn</sub>]</code>.
                  </p>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3 text-xs sm:text-sm">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Алгоритм прямого (АПХ) и обратного (АОХ) хода:
                  </div>
                  <div style={{ color: 'var(--apple-text-secondary)' }}>
                    В каждом цикле преобразования <code className="font-mono">i</code>-го столбца преобразуются элементы всех ведомых <code className="font-mono">k</code>-х строк, расположенных <b>и над, и под главной диагональю</b> (<code className="font-mono">k = 1 ÷ n, k ≠ i</code>), по формуле метода оптимального исключения:
                  </div>
                  <div className="font-mono text-xs sm:text-sm p-3.5 rounded-xl border space-y-1.5" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)', color: 'var(--apple-text)' }}>
                    <div>I этап (АПХ): &nbsp; ã<sub>kj</sub> = a<sub>kj</sub> − (a<sub>ki</sub> / a<sub>ii</sub>) · a<sub>ij</sub> = a<sub>kj</sub> − ã<sub>ki</sub> · a<sub>ij</sub></div>
                    <div>Индексы: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; i = 1 ÷ n; &nbsp; k = 1 ÷ n (k ≠ i); &nbsp; j = (i + 1) ÷ (n + 1), &nbsp; а в столбец j = i записывается 0</div>
                    <div className="pt-1 border-t" style={{ borderColor: 'var(--apple-border)' }}>
                      II этап (АОХ): &nbsp; x<sub>i</sub> = ã<sub>i, n+1</sub> / ã<sub>ii</sub>, &nbsp;&nbsp; i = 1 ÷ n &nbsp; (непосредственное деление без обратной подстановки)
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'slae-metrics' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    5. Выводимые показатели KPI, невязка и число обусловленности
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>1. Корни системы X и эталон X*</div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Вектор найденных неизвестных <code className="font-mono">(x<sub>1</sub>, …, x<sub>n</sub>)</code> и его отклонение <code className="font-mono">max |x<sub>i</sub> − x<sub>i</sub>*|</code> от точного рационального решения SymPy.
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>2. Число обусловленности cond<sub>∞</sub>(A) и det(A)</div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Показывает максимальный коэффициент усиления относительной погрешности правой части <code className="font-mono">B</code>: <code className="font-mono">cond<sub>∞</sub>(A) = ‖A‖<sub>∞</sub> · ‖A<sup>−1</sup>‖<sub>∞</sub></code>. Для матрицы Уилсона <code className="font-mono">det(A) = 1</code>, но <code className="font-mono">cond<sub>∞</sub>(A) = 4488</code>.
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>3. Вектор невязки R = B − A·X</div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Проверка подстановкой найденных корней в исходные уравнения: <code className="font-mono">r<sub>i</sub> = b<sub>i</sub> − ∑ a<sub>ij</sub> x<sub>j</sub></code>. Норма невязки <code className="font-mono">‖r‖<sub>∞</sub> = max |r<sub>i</sub>| ≈ 10<sup>−15</sup></code> подтверждает точность прямого и обратного хода.
                    </p>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>4. Счётчик операций деления (I + II этап)</div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Для матрицы <code className="font-mono">4×4</code> метод последовательного исключения выполняет <code className="font-mono">12 + 1 = 13</code> делений, а метод оптимального исключения — <code className="font-mono">6 + 4 = 10</code> делений.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'slae-perturbation' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    6. Исследование возмущений столбца свободных членов B
                  </h3>
                  <p className="mt-2" style={{ color: 'var(--apple-text-secondary)' }}>
                    Исследование устойчивости системы с <b>матрицей Уилсона</b> при изменении элементов столбца свободных членов <code className="font-mono">B = (23, 32, 33, 31)<sup>T</sup></code> на <code className="font-mono">0.1</code>, <code className="font-mono">0.01</code> и <code className="font-mono">0.001</code>.
                  </p>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-3 text-xs sm:text-sm">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Математическая причина резкого скачка корней (обратная матрица A<sup>−1</sup>):
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Хотя элементы исходной матрицы <code className="font-mono">A</code> невелики (<code className="font-mono">5..10</code>) и <code className="font-mono">det(A) = 1</code>, обратная к ней матрица <code className="font-mono">A<sup>−1</sup></code> содержит огромные по модулю числа знакопеременного знака:
                  </p>
                  <div className="font-mono text-xs p-3 rounded-xl border" style={{ borderColor: 'var(--apple-border)', backgroundColor: 'var(--apple-card)' }}>
                    <div>A<sup>−1</sup> = [ [ &nbsp;68, −41, −17, &nbsp;10 ],</div>
                    <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[ −41, &nbsp;25, &nbsp;10, &nbsp;−6 ],</div>
                    <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[ −17, &nbsp;10, &nbsp;&nbsp;5, &nbsp;−3 ],</div>
                    <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[ &nbsp;10, &nbsp;−6, &nbsp;−3, &nbsp;&nbsp;2 ] ]</div>
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Из соотношения <code className="font-mono">ΔX = A<sup>−1</sup> · ΔB</code> следует:
                  </p>
                  <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>
                      При изменении только первого элемента <code className="font-mono">b<sub>1</sub> = 23 → 23 + Δb</code> вектор поправок равен первому столбцу <code className="font-mono">A<sup>−1</sup></code>, умноженному на <code className="font-mono">Δb</code>: <code className="font-mono">ΔX = (68·Δb, −41·Δb, −17·Δb, 10·Δb)<sup>T</sup></code> (при <code className="font-mono">Δb = 0.1</code> корни становятся <code className="font-mono">x<sub>1</sub> = 7.8, x<sub>2</sub> = −3.1, x<sub>3</sub> = −0.7, x<sub>4</sub> = 2.0</code>, т.е. погрешность составляет <code className="font-mono">680%</code>).
                    </li>
                    <li>
                      При знакопеременном изменении всех элементов <code className="font-mono">ΔB = (+Δb, −Δb, +Δb, −Δb)<sup>T</sup></code> возмущения складываются: <code className="font-mono">ΔX = (82·Δb, −50·Δb, −19·Δb, 11·Δb)<sup>T</sup></code> (при <code className="font-mono">Δb = 0.1</code> корень <code className="font-mono">x<sub>1</sub></code> вырастает с <code className="font-mono">1.0</code> до <code className="font-mono">9.2</code>, а <code className="font-mono">x<sub>2</sub></code> падает до <code className="font-mono">−4.0</code>).
                    </li>
                  </ul>
                </div>
                <div className="apple-well rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="m-ch-tag">MAT-01 · HEATMAP PLAYER</span>
                    <h4 className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Тепловая карта матрицы и пошаговый плеер Гаусса
                    </h4>
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Над текстовым протоколом выводится интерактивная цветовая матрица <code className="font-mono">(A | B)</code> с кнопками плеера <code className="font-mono">⏮ / ◀ Шаг / ▶ Авто / Шаг ▶ / ⏭</code>: подсвечивается текущий ведущий элемент (<b>PIVOT</b>), знаки и относительные величины коэффициентов, а обнулённые поддиагональные ячейки (<code className="font-mono">0.000</code>) постепенно «гаснут» на каждом шаге.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'slae-backend' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    7. Программная реализация модуля СЛАУ (Функции Backend и REST API)
                  </h3>
                </div>
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      1. Вычислительное ядро СЛАУ — backend/slae_engine.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>_forward_gauss_seq(aug, n) и _backward_gauss_seq(m, n) — метод последовательного исключения по столбцам с единичной диагональю</li>
                      <li>_forward_gauss_opt(aug, n) и _backward_gauss_opt(m, n) — метод оптимального исключения Гаусса с неединичной диагональю</li>
                      <li>_forward_gauss_jordan(aug, n) и _backward_gauss_jordan(m, n) — метод Гаусса — Жордана (приведение к диагональной матрице diag[ã_ii])</li>
                      <li>solve_slae(a_mat, b_vec, method) — полный 3-этапный расчёт, невязка r = B − A·X, точное решение SymPy и число обусловленности cond_∞(A)</li>
                      <li>study_wilson_perturbations(a_mat, b_vec, method) — автоматический расчёт таблицы возмущений Δb = 0.1; 0.01; 0.001</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      2. HTTP Эндпоинты FastAPI — backend/main.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>POST /api/slae/solve — решение СЛАУ выбранной модификацией метода Гаусса с возвратом всех 3 этапов</li>
                      <li>POST /api/slae/compare — одновременное сравнение всех 3 методов Гаусса</li>
                      <li>POST /api/slae/perturbation — пакетное исследование возмущений столбца свободных членов B</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'nl-overview' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    1. Обзор модуля «Нелинейные уравнения» (ЛР №4) и карта интерфейса
                  </h3>
                  <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--apple-text-secondary)' }}>
                    Модуль реализует полный цикл приближённого решения нелинейных уравнений <code className="font-mono">f(x) = 0</code> с заданной точностью <code className="font-mono">ε</code> (клавиша быстрого перехода <span className="m-kbd">5</span>): от автоматического отделения корней до уточнения тремя классическими численными методами (<b>Касательных / Ньютона</b>, <b>Дихотомии</b> и <b>Хорд</b>) и наглядного сравнения скорости их сходимости.
                  </p>
                </div>

                <NonlinearWorkspaceSchematic />

                <div className="apple-well rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Три этапа решения и условия единственности корня на [a; b]
                  </div>
                  <p style={{ color: 'var(--apple-text-secondary)' }}>
                    Приближённое решение любого уравнения <code className="font-mono">f(x) = 0</code> выполняется в 3 шага: <b>1) отделение корней</b> (нахождение интервала изоляции <code className="font-mono">[a; b]</code>); <b>2) выбор начального приближения</b> <code className="font-mono">x₀</code>; <b>3) итерационное уточнение корня</b> до достижения точности <code className="font-mono">ε</code>. На отрезке <code className="font-mono">[a; b]</code> существует <b>один и только один</b> действительный корень, если одновременно выполнены три условия:
                  </p>
                  <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li>функция <code className="font-mono">f(x)</code> <b>непрерывна</b> на <code className="font-mono">[a; b]</code>;</li>
                    <li>функция <code className="font-mono">f(x)</code> <b>монотонна</b> на <code className="font-mono">[a; b]</code> (производная <code className="font-mono">f′(x)</code> сохраняет постоянный знак);</li>
                    <li>значения функции на концах отрезка имеют <b>разные знаки</b>: <code className="font-mono">f(a)·f(b) &lt; 0</code>.</li>
                  </ul>
                </div>

                <div className="apple-well rounded-2xl p-5 space-y-2 text-xs sm:text-sm">
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    5 режимов в верхней подшапке модуля
                  </div>
                  <ul className="list-disc pl-5 space-y-1.5" style={{ color: 'var(--apple-text-secondary)' }}>
                    <li><b>Отделение корней</b> — табулирует <code className="font-mono">f(x)</code> на <code className="font-mono">[A; B]</code> с шагом <code className="font-mono">h</code>, находит все интервалы смены знака, проверяет монотонность, условие Фурье и теорему Декарта.</li>
                    <li><b>Касательных</b> — метод Ньютона с одновременным запуском от <code className="font-mono">a</code> и <code className="font-mono">b</code> (или своего <code className="font-mono">x₀</code>), карточками сравнения 4.1/4.2 и отображением касательных на <code className="font-mono">CH-06</code>.</li>
                    <li><b>Дихотомии</b> — деление отрезка пополам до <code className="font-mono">|b − a| ≤ ε</code> с визуализацией вложенных отрезков и сравнением с теоретическим числом шагов <code className="font-mono">⌈log₂((b−a)/ε)⌉</code>.</li>
                    <li><b>Хорд</b> — метод линейной интерполяции через концы отрезка с отображением секущих прямых и определением неподвижного конца.</li>
                    <li><b>Сравнение</b> — запускает сразу все 4 расчёта (Ньютон от <code className="font-mono">a</code>, Ньютон от <code className="font-mono">b</code>, Дихотомия, Хорды), строит график сходимости <code className="font-mono">CH-07 (log₁₀)</code> и сводную таблицу с оценками.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'nl-controls' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    2. Панель «Параметры расчёта»: все блоки, поля, кнопки и синтаксис
                  </h3>
                  <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--apple-text-secondary)' }}>
                    Левая панель отображается целиком без обрезания и работает с двунаправленным умным <code className="font-mono">sticky</code>: при лёгкой прокрутке страницы вниз кнопка расчёта сразу фиксируется у нижнего края экрана, а при прокрутке вверх из любого места панель плавно возвращает шапку и верхние параметры.
                  </p>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Шапка панели и кнопка «⇅ a ↔ b» / «⇅ A ↔ B»
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Кнопка <span className="m-kbd">⇅ a ↔ b</span> (в режиме отделения корней — <span className="m-kbd">⇅ A ↔ B</span>) мгновенно меняет местами левую и правую границы отрезка.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      01 · Примеры уравнений (6 редактируемых пресетов)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Клик по любой карточке заполняет формулу <code className="font-mono">f(x)</code>, интервал изоляции <code className="font-mono">[a; b]</code>, область поиска <code className="font-mono">[A; B]</code>, шаг <code className="font-mono">h</code> и точность <code className="font-mono">ε = 10⁻⁶</code>. После выбора любое поле можно свободно изменять вручную:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li><b>Контр. №1:</b> x³ − 12x − 8 = 0 на [−1; 1] (постановка задачи; всего 3 корня на [−4; 5])</li>
                      <li><b>Контр. №2:</b> x³ + 4x − 6 = 0 на [−0.1; 1.2] (постановка задачи; единственный корень)</li>
                      <li><b>Свой №1:</b> cos(x) − x = 0 на [0; 1] (трансцендентное уравнение, число Дотти)</li>
                      <li><b>Свой №2:</b> eˣ − 3x − 2 = 0 на [1.5; 2.5] (экспоненциальное; 2 корня на [−2; 3])</li>
                      <li><b>Свой №3:</b> x·ln(x + 2) − 1 = 0 на [0.5; 1.5] (логарифмическое уравнение)</li>
                      <li><b>Свой №4:</b> sin(2x) + 0.3x − 0.5 = 0 на [0; 0.7] (многокорневое тригонометрическое)</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      02 · Уравнение f(x) = 0 и символьные производные SymPy
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Можно вводить как левую часть (<code className="font-mono">x^3 - 12*x - 8</code>), так и полное уравнение со знаком равно (<code className="font-mono">x^3 - 12x - 8 = 0</code> или <code className="font-mono">cos(x) = x</code> — парсер автоматически перенесёт правую часть влево). Поддерживаются степени <code className="font-mono">^</code> / <code className="font-mono">**</code>, неявное умножение (<code className="font-mono">12x</code>, <code className="font-mono">2sin(x)</code>), функции <code className="font-mono">sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, exp, ln, log, log10, sqrt, cbrt, abs</code> и константы <code className="font-mono">pi, e</code>. Сразу под полем после расчёта выводятся автоматически найденные через SymPy производные <code className="font-mono">f′(x)</code> и <code className="font-mono">f″(x)</code>.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      03 · Интервал и точность / Область поиска и шаг
                    </div>
                    <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li><b>В режимах решения (Касательных, Дихотомии, Хорд, Сравнение):</b> вводятся левый конец <code className="font-mono">a</code>, правый конец <code className="font-mono">b</code> и точность <code className="font-mono">ε (h)</code>. Над полем точности расположены 4 кнопки быстрого выбора: <span className="m-kbd">10⁻³</span>, <span className="m-kbd">10⁻⁶</span>, <span className="m-kbd">10⁻⁹</span>, <span className="m-kbd">10⁻¹²</span>.</li>
                      <li><b>В режиме «Отделение корней»:</b> вводятся широкие границы сканирования <code className="font-mono">A</code> и <code className="font-mono">B</code> и шаг сетки <code className="font-mono">h</code> с быстрыми кнопками <span className="m-kbd">0.1</span>, <span className="m-kbd">0.25</span>, <span className="m-kbd">0.5</span>, <span className="m-kbd">1</span>.</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      04 · Начальное приближение x₀ (для метода касательных, п. 4 ЛР №4)
                    </div>
                    <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li><b>Оба конца (a и b)</b> — режим по умолчанию: выполняет два независимых прогона от <code className="font-mono">x₀ = a</code> и от <code className="font-mono">x₀ = b</code>, выводя сравнительные карточки 4.1 и 4.2 и обе траектории на графике.</li>
                      <li><b>Левый (x₀ = a)</b> или <b>Правый (x₀ = b)</b> — одиночный запуск от выбранной границы отрезка.</li>
                      <li><b>Своё x₀</b> — открывает дополнительное числовое поле для проверки сходимости из произвольной точки.</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-2">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Нижний блок панели: полоса статуса и кнопки действий
                    </div>
                    <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li><b>Индикатор статуса</b> — зелёная точка означает готовность к расчёту; при ошибке (например, если на <code className="font-mono">[a; b]</code> не выполнено <code className="font-mono">f(a)·f(b) &lt; 0</code>) появляется красное пояснение и кнопка <b>«Найти [a; b]»</b>, мгновенно запускающая модуль отделения корней.</li>
                      <li><b>«Вычислить корень»</b> (или «Найти интервалы изоляции» / «Сравнить все 3 метода») — главная кнопка запуска активного режима; записывает результат в Журнал.</li>
                      <li><b>«Сравнить (3 в 1)»</b> — одним кликом переключает на вкладку «Сравнение» и запускает сразу все методы на текущем уравнении и отрезке <code className="font-mono">[a; b]</code>.</li>
                      <li><b>«Отделить корни»</b> — быстро переходит в модуль отделения корней и сканирует область <code className="font-mono">[A; B]</code>.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'nl-isolate' && (
              <div className="space-y-5">
                <h3 className="text-xl font-semibold tracking-tight">
                  3. Модуль «Отделение корней» и теорема Декарта
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--apple-text-secondary)' }}>
                  Модуль реализует п. 3.1 Части 2 ЛР №4: разбивает отрезок <code className="font-mono">[A; B]</code> с шагом <code className="font-mono">h</code> (до 20 000 точек), вычисляет <code className="font-mono">f(xₖ)</code> и находит все подотрезки <code className="font-mono">[xₖ; xₖ₊₁]</code> со сменой знака <code className="font-mono">f(xₖ)·f(xₖ₊₁) &lt; 0</code> (а также точные попадания <code className="font-mono">f(xₖ) = 0</code>).
                </p>
                <div className="apple-well rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Теорема Декарта и кольцо Коши (для многочленов)
                  </div>
                  <p>
                    Если введено алгебраическое уравнение <code className="font-mono">P(x) = a₀xⁿ + a₁xⁿ⁻¹ + … + aₙ = 0</code>, под графиком появляется карточка анализа: подсчитывается число перемен знаков коэффициентов <code className="font-mono">P(x)</code> (оценка числа положительных корней) и <code className="font-mono">P(−x)</code> (оценка числа отрицательных корней), а также радиус кольца Коши <code className="font-mono">|x| ≤ 1 + max|aₖ / a₀|</code>, внутри которого гарантированно лежат все корни.
                  </p>
                </div>
                <div className="apple-well rounded-2xl p-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Таблица найденных интервалов и быстрый переход в решатель
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><b>Монотонность</b> — проверяет постоянство знака <code className="font-mono">f′(x)</code> в 17 точках внутри подотрезка («Возрастает ↗», «Убывает ↘» или подсказка «Уменьшить шаг», если внутри есть экстремум).</li>
                    <li><b>Фурье</b> — рекомендует оптимальный стартовый конец (<code className="font-mono">x₀ = a</code> или <code className="font-mono">x₀ = b</code>) для метода Ньютона.</li>
                    <li><b>Кнопки «Ньютон», «Дихотомия», «Хорды»</b> (и клик прямо по подсвеченной полосе <code className="font-mono">#1, #2…</code> на графике <code className="font-mono">CH-06</code>) — мгновенно подставляют выбранный интервал <code className="font-mono">[aₖ; bₖ]</code> в поля <code className="font-mono">a, b</code> и сразу запускают уточнение корня.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'nl-newton' && (
              <div className="space-y-5">
                <h3 className="text-xl font-semibold tracking-tight">
                  4. Метод касательных (метод Ньютона)
                </h3>
                <FormulaBox label="Рекуррентная формула метода Ньютона и критерий останова">
                  <V>x</V><sub>i+1</sub> <Op>=</Op> <V>x</V><sub>i</sub> <Op>−</Op>{' '}
                  <Frac num={<><V>f</V>(<V>x</V><sub>i</sub>)</>} den={<><V>f</V>′(<V>x</V><sub>i</sub>)</>} />
                  <span className="mx-3 opacity-40">|</span>
                  |<V>x</V><sub>i+1</sub> <Op>−</Op> <V>x</V><sub>i</sub>| ≤ ε
                </FormulaBox>
                <div className="apple-well rounded-2xl p-5 space-y-2.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                  <p>
                    На каждом шаге кривая <code className="font-mono">y = f(x)</code> в точке <code className="font-mono">(xᵢ, f(xᵢ))</code> заменяется касательной, а следующее приближение <code className="font-mono">xᵢ₊₁</code> находится как абсцисса пересечения касательной с осью <code className="font-mono">Ox</code>. Метод обладает <b>квадратичной скоростью сходимости</b> (число верных знаков удваивается почти на каждом шаге).
                  </p>
                  <p>
                    <b>Условие сходимости Фурье:</b> для монотонного приближения без выхода за границы <code className="font-mono">[a; b]</code> выбирают конец <code className="font-mono">x₀ ∈ &#123;a, b&#125;</code>, в котором <code className="font-mono">f(x₀)·f″(x₀) &gt; 0</code>.
                  </p>
                </div>
                <div className="apple-well rounded-2xl p-5 space-y-2 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                  <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                    Карточки сравнения 4.1 (от a) и 4.2 (от b) и цвета на графике
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>В режиме <b>«Оба конца (a и b)»</b> под графиком появляются две интерактивные карточки: <b>4.1 Запуск от левого конца</b> (голубой индикатор) и <b>4.2 Запуск от правого конца</b> (розовый индикатор).</li>
                    <li>На каждой карточке выводятся: число итераций, корень <code className="font-mono">x*</code>, невязка <code className="font-mono">|f(x*)|</code>, значение произведения <code className="font-mono">f(x₀)·f″(x₀)</code> и счётчик <b>«Выходов за [a; b]»</b> (строки с выходом за пределы интервала в таблице дополнительно подсвечены янтарным с меткой <code className="font-mono">вне [a; b]</code>).</li>
                    <li><b>Клик по карточке 4.1 или 4.2</b> переключает подробную таблицу итераций ниже на выбранный запуск.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'nl-bracket' && (
              <div className="space-y-5">
                <h3 className="text-xl font-semibold tracking-tight">
                  5. Метод дихотомии и метод хорд
                </h3>

                <div className="space-y-3">
                  <FormulaBox label="Метод дихотомии (деления отрезка пополам)">
                    <V>x</V><sub>0</sub> <Op>=</Op> <Frac num={<><V>a</V> <Op>+</Op> <V>b</V></>} den="2" />
                    <span className="mx-3 opacity-40">|</span>
                    <V>N</V><sub>теор</sub> <Op>=</Op> ⌈log₂(<Frac num={<><V>b</V> <Op>−</Op> <V>a</V></>} den="ε" />)⌉
                  </FormulaBox>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>Алгоритм метода дихотомии (Часть 2, модуль 3.2)</div>
                    <p>
                      При выполнении <code className="font-mono">f(a)·f(b) &lt; 0</code> вычисляется середина <code className="font-mono">x₀</code>. Если <code className="font-mono">f(a)·f(x₀) &lt; 0</code>, оставляем левую половину <code className="font-mono">[a; x₀]</code>, иначе — правую <code className="font-mono">[x₀; b]</code>. Процесс повторяется до <code className="font-mono">|b − a| ≤ ε</code>. В KPI-карточке автоматически сравниваются фактическое и теоретическое число итераций.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <FormulaBox label="Метод хорд (линейной интерполяции)">
                    <V>x</V><sub>i</sub> <Op>=</Op> <V>a</V><sub>i</sub> <Op>−</Op>{' '}
                    <Frac
                      num={<><V>f</V>(<V>a</V><sub>i</sub>)·(<V>b</V><sub>i</sub> <Op>−</Op> <V>a</V><sub>i</sub>)</>}
                      den={<><V>f</V>(<V>b</V><sub>i</sub>) <Op>−</Op> <V>f</V>(<V>a</V><sub>i</sub>)</>}
                    />
                    <span className="mx-3 opacity-40">|</span>
                    |<V>x</V><sub>i</sub> <Op>−</Op> <V>x</V><sub>i−1</sub>| ≤ ε
                  </FormulaBox>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5 text-xs sm:text-sm" style={{ color: 'var(--apple-text-secondary)' }}>
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>Алгоритм метода хорд (Часть 3)</div>
                    <p>
                      Через точки <code className="font-mono">(aᵢ, f(aᵢ))</code> и <code className="font-mono">(bᵢ, f(bᵢ))</code> проводится секущая прямая (хорда), и находится точка её пересечения <code className="font-mono">xᵢ</code> с осью <code className="font-mono">Ox</code>. По знаку <code className="font-mono">f(aᵢ)·f(xᵢ)</code> отрезок сужается к <code className="font-mono">[aᵢ; xᵢ]</code> или <code className="font-mono">[xᵢ; bᵢ]</code>. Программа автоматически определяет, какой конец отрезка оставался неподвижным (отображается в KPI-карточке «Число итераций»).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'nl-visuals' && (
              <div className="space-y-5">
                <h3 className="text-xl font-semibold tracking-tight">
                  6. Карточки KPI, осциллографы CH-06 / CH-07, таблицы и Журнал
                </h3>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      4 аппаратные KPI-карточки (вспыхивают импульсом при каждом расчёте)
                    </div>
                    <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li><b><span className="m-kbd">x*</span> Найденный корень</b> — значение корня до 10 знаков после запятой и высокоточный эталон <code className="font-mono">mpmath</code> для контроля.</li>
                      <li><b><span className="m-kbd">N</span> Число итераций</b> — для Ньютона показывает оба конца сразу (<code className="font-mono">a: 4 · b: 5</code>) и статус Фурье; для дихотомии — факт/теорию; для хорд — неподвижный конец.</li>
                      <li><b><span className="m-kbd">|f|</span> Невязка</b> (или <span className="m-kbd">|b−a|</span> длина отрезка для дихотомии) — точность подстановки найденного корня в исходное уравнение.</li>
                      <li><b><span className="m-kbd">Δx</span> Погрешность</b> — фактическое отклонение <code className="font-mono">|x* − x_точн|</code> от эталона в научной нотации.</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Осциллограф CH-06 — управление масштабом, шагами и траекториями
                    </div>
                    <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li><b>Переключатель «Весь отрезок / У корня»</b> — многократно увеличивает окрестность корня <code className="font-mono">x*</code> (исключая далёкие вылеты 1-го шага), чтобы чётко рассмотреть все близкие касательные, вертикали и подписи (которые выводятся поверх линий на аккуратных плашках).</li>
                      <li><b>Плавающий HUD при наведении</b> — в правом верхнем углу графика показывает точные координаты <code className="font-mono">x</code> и <code className="font-mono">f(x)</code> под курсором, не сдвигая кнопки интерфейса.</li>
                      <li><b>Строка расшифровки активного шага</b> — под шапкой графика в текстовом виде поясняет текущую итерацию (например, <code className="font-mono">От b · Шаг 1: x₀ = 1.0000 → x₁ = -1.1111 (вне [a; b])</code>).</li>
                      <li><b>Ползунок «Шаг на графике»</b> — позволяет просматривать построение касательных, вложенных отрезков дихотомии или хорд по одной итерации (<code className="font-mono">1 / N … N / N</code>).</li>
                      <li><b>Переключатель «Обе траектории / Только от a / Только от b»</b> — синхронно фильтрует касательные на <code className="font-mono">CH-06</code>, подстраивает масштаб оси <code className="font-mono">Ox</code>, обновляет счётчик шагов ползунка, подсветку карточек 4.1/4.2 и таблицу итераций ниже.</li>
                    </ul>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Осциллограф CH-07 · LOG₁₀ CONVERGENCE (в режиме «Сравнение»)
                    </div>
                    <p style={{ color: 'var(--apple-text-secondary)' }}>
                      Строит зависимость <code className="font-mono">log₁₀|xᵢ − x*|</code> от номера итерации для всех 4 прогонов на одной сетке (с пунктирной линией допуска <code className="font-mono">ε</code>). При наведении на любую итерацию <code className="font-mono">i</code> в правом верхнем углу появляется HUD с точными погрешностями каждого метода на этом шаге.
                    </p>
                  </div>

                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      Таблицы итераций, Журнал вычислений и кнопки экспорта
                    </div>
                    <ul className="list-disc pl-5 space-y-1" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li><b>Журнал вычислений</b> автоматически накапливает все расчёты сессии и классифицирует их внутри одной задачи на <b>Лучший</b> (минимум итераций), <b>Средний</b> и <b>Худший</b>.</li>
                      <li><b>«Копировать MD»</b> — копирует таблицу в буфер обмена в формате Markdown (удобно вставлять в отчёт).</li>
                      <li><b>«CSV»</b> — скачивает таблицу с разделителем <code className="font-mono">;</code> и UTF-8 BOM для открытия в Excel.</li>
                      <li><b>«На весь экран»</b> — раскрывает любую таблицу в модальном окне на всю ширину экрана (закрытие по <span className="m-kbd">Esc</span>).</li>
                      <li><b>«Очистить»</b> / <b>«✕»</b> — очищает весь журнал или удаляет отдельную строку.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'nl-backend' && (
              <div className="space-y-5">
                <h3 className="text-xl font-semibold tracking-tight">
                  7. Программная реализация модуля ЛР №4 (Backend / REST API)
                </h3>
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      1. Вычислительное ядро — backend/nonlinear_engine.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>parse_nonlinear_equation(func_str) — парсинг f(x) = 0 и lhs = rhs, символьные производные f′(x), f″(x) через SymPy, анализ Декарта и Коши</li>
                      <li>isolate_roots(func_str, scan_a, scan_b, step) — табулирование [A; B], выделение интервалов смены знака, проверка монотонности и условия Фурье</li>
                      <li>solve_newton(...) — метод касательных (от a, от b, оба конца сразу или произвольное x₀) с подсчётом выходов за [a; b]</li>
                      <li>solve_bisection(...) — метод дихотомии с теоретической оценкой ⌈log₂((b − a)/ε)⌉</li>
                      <li>solve_chord(...) — метод хорд с фиксацией неподвижного конца и шаговой разности</li>
                      <li>compare_nonlinear_methods(...) — пакетное сравнение всех 4 запусков и генерация серий сходимости для CH-07</li>
                    </ul>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      2. HTTP Эндпоинты FastAPI — backend/main.py
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>POST /api/nonlinear/isolate — отделение корней на [A; B] с шагом h</li>
                      <li>POST /api/nonlinear/newton — метод касательных (Ньютона)</li>
                      <li>POST /api/nonlinear/bisection — метод дихотомии (деления отрезка пополам)</li>
                      <li>POST /api/nonlinear/chord — метод хорд</li>
                      <li>POST /api/nonlinear/compare — сравнительный расчёт всех методов ЛР №4</li>
                    </ul>
                  </div>
                  <div className="apple-well rounded-2xl p-4 space-y-1.5">
                    <div className="font-mono font-semibold" style={{ color: 'var(--apple-blue)' }}>
                      3. Клиентский интерфейс — frontend/src/components/
                    </div>
                    <ul className="list-disc pl-5 space-y-1 font-mono text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                      <li>NonlinearWorkspace.jsx — 5 режимов ЛР №4, 6 пресетов, двунаправленный sticky (useSmartStickyTop.js), парящие полосы прокрутки (StudioScrollArea.jsx), KPI, таблицы и Журнал</li>
                      <li>NonlinearChart.jsx — SVG-осциллографы CH-06 (геометрия + усиленный зум «У корня» + верхний слой подписей + HUD) и CH-07 (скорость сходимости log₁₀ с легендой 2×2)</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
            </div>
            <div className="m-scroll-blur-bottom" aria-hidden="true" />
          </StudioScrollArea>
        </div>
      </div>
    </div>,
    document.body
  );
}
