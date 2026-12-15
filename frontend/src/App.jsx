import React, { useState, useEffect } from 'react';
import { integrateConst, integrateVariable, integrateCompare } from './api';
import Menu from './components/Menu';
import VisualCard from './components/VisualCard';
import ResultsTable from './components/ResultsTable';
import DocsModal from './components/DocsModal';
import OdeWorkspace from './components/OdeWorkspace';
import SlaeWorkspace from './components/SlaeWorkspace';
import ModelingWorkspace from './components/ModelingWorkspace';
import NonlinearWorkspace from './components/NonlinearWorkspace';
import StudioHeader from './components/StudioHeader';
import CommandPalette from './components/CommandPalette';
import { useSmartStickyTop } from './utils/useSmartStickyTop';
import SlidingSegmented from './components/SlidingSegmented';
import ConvergenceLab from './components/ConvergenceLab';
import { initSpotlightTracker } from './utils/spotlightTracker';
import {
  isSoundEnabled,
  setSoundEnabled as persistSoundEnabled,
  playTick,
  playComputeStart,
  playClear,
} from './utils/studioAudio';

const METHODS_CONST = {
  1: 'Левые прямоугольники',
  2: 'Правые прямоугольники',
  3: 'Трапеции',
  4: 'Параболы (Симпсон)',
};

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('apple-ui-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });

  const [accent, setAccent] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mullion-accent');
      if (['lime', 'ice', 'mint', 'amber'].includes(saved)) return saved;
    }
    return 'lime';
  });

  const [bgGrid, setBgGrid] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mullion-bg-grid');
      if (saved === 'off') return false;
    }
    return true;
  });

  const [soundEnabled, setSoundState] = useState(() => isSoundEnabled());

  const handleSetSoundEnabled = (next) => {
    persistSoundEnabled(next);
    setSoundState(Boolean(next));
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('apple-ui-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
    localStorage.setItem('mullion-accent', accent);
  }, [accent]);

  useEffect(() => {
    document.documentElement.dataset.bgGrid = bgGrid ? 'on' : 'off';
    localStorage.setItem('mullion-bg-grid', bgGrid ? 'on' : 'off');
  }, [bgGrid]);

  // Динамический блик по курсору на металлических гранях карточек
  useEffect(() => initSpotlightTracker(), []);

  // Глобальный тактильный отклик для аппаратных кнопок и карточек выбора
  // Используем capture-фазу (true), чтобы звук успевал сработать до того,
  // как React очистит список и выставит disabled на кнопке «Очистить» или размонтирует «✕».
  useEffect(() => {
    const onButtonClick = (e) => {
      const btn = e.target?.closest?.('button');
      if (!btn || btn.disabled) return;
      if (btn.getAttribute('role') === 'switch' || btn.getAttribute('role') === 'tab') return;
      const label = btn.textContent?.trim();
      if (label === 'Очистить' || btn.title === 'Удалить строку') {
        playClear();
      } else if (btn.classList.contains('apple-btn-primary')) {
        playComputeStart();
      } else {
        playTick();
      }
    };
    document.addEventListener('click', onButtonClick, true);
    return () => document.removeEventListener('click', onButtonClick, true);
  }, []);

  const [appMode, setAppMode] = useState('modeling'); // 'modeling' | 'integral' | 'ode' | 'slae' | 'nonlinear'
  const [odeMethod, setOdeMethod] = useState('euler'); // 'euler' | 'rk4'
  const [slaeMethod, setSlaeMethod] = useState('gauss_seq'); // 'gauss_seq' | 'gauss_opt' | 'gauss_jordan'
  const [algo, setAlgo] = useState('const');
  const [method, setMethod] = useState(1);
  const [varAlgo, setVarAlgo] = useState(1);
  const [func, setFunc] = useState('sin(x) + 2');
  const [a, setA] = useState(0);
  const [b, setB] = useState(3.14);
  const [n, setN] = useState(16);
  const [eps, setEps] = useState(0.001);
  const [results, setResults] = useState([]);
  const [adaptiveMeta, setAdaptiveMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState({ message: null, key: '' });
  const [isDocsOpen, setIsDocsOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const { stickyRef: integralStickyRef, stickyTop: integralStickyTop } = useSmartStickyTop(84, 20, `${appMode}-${algo}`);

  // Горячие клавиши студии: ⌘K / Ctrl+K (палитра), 1-4 (модули), ? (справка)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((v) => !v);
        return;
      }
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (isPaletteOpen || isDocsOpen) return;
      if (e.key === '1') setAppMode('modeling');
      else if (e.key === '2') setAppMode('integral');
      else if (e.key === '3') setAppMode('ode');
      else if (e.key === '4') setAppMode('slae');
      else if (e.key === '5') setAppMode('nonlinear');
      else if (e.key === '?') setIsDocsOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPaletteOpen, isDocsOpen]);

  const currentInputKey = `${appMode}|${algo}|${method}|${varAlgo}|${func}|${a}|${b}|${n}|${eps}`;
  const error = errorState.key === currentInputKey ? errorState.message : null;
  const setError = (msg) => setErrorState({ message: msg, key: currentInputKey });

  const activeAdaptiveSegments =
    adaptiveMeta &&
    adaptiveMeta.func === func &&
    Number(adaptiveMeta.a) === Number(a) &&
    Number(adaptiveMeta.b) === Number(b) &&
    Number(adaptiveMeta.eps) === Number(eps)
      ? adaptiveMeta.segments
      : [];

  const calculate = async () => {
    setLoading(true);
    setError(null);
    try {
      if (algo === 'const') {
        const data = await integrateConst({ func, a, b, n, method });
        const actualN = data.n ?? n;
        const newRow = {
          id: Date.now() + Math.random(),
          func,
          a,
          b,
          n: actualN,
          algo: 'Постоянный шаг',
          methodName: METHODS_CONST[method],
          step: `n=${actualN}`,
          calcVal: data.result.toFixed(8),
          exactVal: data.exact.toFixed(8),
          absErr: data.abs_error.toExponential(4),
          relErr: `${data.rel_error.toFixed(4)}%`,
          rawAbsErr: data.abs_error,
          rawRelErr: data.rel_error,
        };
        setResults((prev) => [newRow, ...prev]);
      } else {
        const data = await integrateVariable({ func, a, b, eps, algo_type: varAlgo });
        if (data.segments && data.segments.length > 0) {
          setAdaptiveMeta({ func, a, b, eps, segments: data.segments });
        } else {
          setAdaptiveMeta(null);
        }
        const algoName =
          Number(varAlgo) === 1 ? 'Переменный (Рунге)' : 'Переменный (Адаптивный)';
        const newRow = {
          id: Date.now() + Math.random(),
          func,
          a,
          b,
          n: data.n,
          algo: algoName,
          methodName: 'Прямоугольники (Левые)',
          step: data.info,
          calcVal: data.result.toFixed(8),
          exactVal: data.exact.toFixed(8),
          absErr: data.abs_error.toExponential(4),
          relErr: `${data.rel_error.toFixed(4)}%`,
          rawAbsErr: data.abs_error,
          rawRelErr: data.rel_error,
        };
        setResults((prev) => [newRow, ...prev]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const compareAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await integrateCompare({ func, a, b, n, eps });
      const itemWithSegs = data.items.find(
        (item) => item.segments && item.segments.length > 0
      );
      if (itemWithSegs) {
        setAdaptiveMeta({ func, a, b, eps, segments: itemWithSegs.segments });
      }
      const batchRows = data.items.map((item, idx) => ({
        id: Date.now() + idx + Math.random(),
        func,
        a,
        b,
        n: item.n,
        algo: item.algo,
        methodName: item.methodName,
        step: item.step,
        calcVal: item.result.toFixed(8),
        exactVal: item.exact.toFixed(8),
        absErr: item.abs_error.toExponential(4),
        relErr: `${item.rel_error.toFixed(4)}%`,
        rawAbsErr: item.abs_error,
        rawRelErr: item.rel_error,
      }));
      setResults((prev) => [...batchRows, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveRow = (id) => {
    setResults((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearResults = () => {
    setResults([]);
    setAdaptiveMeta(null);
  };

  const handleOpenInIntegrator = ({ func: nextFunc, a: nextA, b: nextB, n: nextN, eps: nextEps }) => {
    setFunc(nextFunc);
    setA(nextA);
    setB(nextB);
    if (nextN != null) setN(nextN);
    if (nextEps != null) setEps(nextEps);
    setAppMode('integral');
  };

  return (
    <div className="min-h-screen w-full flex flex-col py-3 sm:py-4 px-3 sm:px-5 lg:px-7">
      <div className="w-full max-w-[1760px] mx-auto flex-1 flex flex-col gap-3.5 sm:gap-4">
        {/* Независимая парящая верхняя командная панель */}
        <StudioHeader
          appMode={appMode}
          setAppMode={setAppMode}
          theme={theme}
          setTheme={setTheme}
          accent={accent}
          setAccent={setAccent}
          bgGrid={bgGrid}
          setBgGrid={setBgGrid}
          soundEnabled={soundEnabled}
          setSoundEnabled={handleSetSoundEnabled}
          onOpenDocs={() => setIsDocsOpen(true)}
          onOpenPalette={() => setIsPaletteOpen(true)}
        />

        {/* Основная рабочая сцена (отделена от верхней панели) */}
        <div className="relative flex-1 flex flex-col m-stage rounded-[28px] p-3.5 sm:p-5 lg:p-6">
          {/* 1.5px лазерный луч вычисления по верхнему краю сцены */}
          <div className="m-stage-scan-track" aria-hidden="true">
            <div className="m-stage-scan-beam" />
          </div>
        <div className={appMode === 'modeling' ? 'block' : 'hidden'}>
          <ModelingWorkspace theme={theme} onOpenInIntegrator={handleOpenInIntegrator} />
        </div>

        <div className={appMode === 'integral' ? 'block space-y-5 sm:space-y-6 m-fade-in' : 'hidden'}>
          {/* Подшапка режима «Интегралы» — выбор постоянного/переменного шага живёт здесь, не сдвигая верхнюю панель */}
          <div className="apple-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold tracking-tight truncate">
                Численное интегрирование определённого интеграла
              </h2>
              <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
                Квадратурные формулы Ньютона — Котеса • Правило Рунге и локально-адаптивный шаг
              </p>
            </div>
            <SlidingSegmented
              ariaLabel="Режим шага интегрирования"
              value={algo}
              onChange={setAlgo}
              options={[
                { value: 'const', label: 'Постоянный шаг' },
                { value: 'var', label: 'Переменный шаг' },
              ]}
            />
          </div>

          <main className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div
              ref={integralStickyRef}
              className="lg:col-span-4 2xl:col-span-3 lg:sticky"
              style={{ top: `${integralStickyTop}px` }}
            >
              <Menu
                algo={algo}
                method={method}
                setMethod={setMethod}
                varAlgo={varAlgo}
                setVarAlgo={setVarAlgo}
                func={func}
                setFunc={setFunc}
                a={a}
                setA={setA}
                b={b}
                setB={setB}
                n={n}
                setN={setN}
                eps={eps}
                setEps={setEps}
                loading={loading}
                error={error}
                onCalculate={calculate}
                onCompareAll={compareAll}
              />
            </div>

            <div className="lg:col-span-8 2xl:col-span-9 space-y-5 sm:space-y-6 min-w-0">
              <VisualCard
                theme={theme}
                func={func}
                a={a}
                b={b}
                n={n}
                eps={eps}
                algo={algo}
                method={method}
                varAlgo={varAlgo}
                latestResult={results[0] || null}
                adaptiveSegments={activeAdaptiveSegments}
              />

              <ConvergenceLab
                mode="custom"
                customFunc={func}
                customA={a}
                customB={b}
                customExact={
                  results[0] &&
                  results[0].func === func &&
                  Number(results[0].a) === Number(a) &&
                  Number(results[0].b) === Number(b)
                    ? results[0].exactVal
                    : null
                }
                theme={theme}
              />

              <ResultsTable
                results={results}
                onClear={handleClearResults}
                onRemoveRow={handleRemoveRow}
              />
            </div>
          </main>
        </div>

        <div className={appMode === 'ode' ? 'block' : 'hidden'}>
          <OdeWorkspace theme={theme} odeMethod={odeMethod} setOdeMethod={setOdeMethod} />
        </div>

        <div className={appMode === 'slae' ? 'block' : 'hidden'}>
          <SlaeWorkspace slaeMethod={slaeMethod} setSlaeMethod={setSlaeMethod} />
        </div>

        <div className={appMode === 'nonlinear' ? 'block' : 'hidden'}>
          <NonlinearWorkspace theme={theme} />
        </div>
        </div>
      </div>

      <DocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} appMode={appMode} />
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelectMode={setAppMode}
        onOpenIntegralPreset={handleOpenInIntegrator}
        theme={theme}
        setTheme={setTheme}
        setAccent={setAccent}
        onOpenDocs={() => setIsDocsOpen(true)}
      />
    </div>
  );
}
