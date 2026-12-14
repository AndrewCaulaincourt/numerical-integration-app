import React, { useState, useEffect } from 'react';
import { integrateConst, integrateVariable, integrateCompare } from './api';
import Menu from './components/Menu';
import VisualCard from './components/VisualCard';
import ResultsTable from './components/ResultsTable';
import DocsModal from './components/DocsModal';
import OdeWorkspace from './components/OdeWorkspace';
import SlaeWorkspace from './components/SlaeWorkspace';
import ModelingWorkspace from './components/ModelingWorkspace';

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

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('apple-ui-theme', theme);
  }, [theme]);

  const [appMode, setAppMode] = useState('modeling'); // 'modeling' | 'integral' | 'ode' | 'slae'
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
    <div className="min-h-screen w-full flex flex-col py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-[1760px] mx-auto flex-1 flex flex-col space-y-5 sm:space-y-6">
        <header className="apple-card rounded-2xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-serif italic text-white shrink-0 shadow-sm"
              style={{
                background: 'linear-gradient(180deg, #2997ff 0%, #0071e3 100%)',
              }}
            >
              {appMode === 'modeling' ? 'М1' : appMode === 'ode' ? "y'" : appMode === 'slae' ? 'Ax' : '∫'}
            </div>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight truncate">
                {appMode === 'modeling'
                  ? 'Моделирование (ЛР №1)'
                  : appMode === 'ode'
                  ? 'Задача Коши для ОДУ'
                  : appMode === 'slae'
                  ? 'СЛАУ методом Гаусса'
                  : 'Численное интегрирование'}
              </h1>
              <p className="text-xs truncate" style={{ color: 'var(--apple-text-secondary)' }}>
                Аналитика и численное моделирование • SymPy
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDocsOpen(true)}
              title="Открыть подробную документацию по всем методам, числам и функциям"
              className="apple-btn-secondary px-3 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shrink-0 leading-none h-[2.25rem]"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path
                  d="M2.5 3.5A1.5 1.5 0 0 1 4 2h3a1 1 0 0 1 1 1v10.5a.5.5 0 0 1-.8.4A2.99 2.99 0 0 0 5.4 13H3.5a1 1 0 0 1-1-1V3.5Zm11 0A1.5 1.5 0 0 0 12 2H9a1 1 0 0 0-1 1v10.5a.5.5 0 0 0 .8.4a2.99 2.99 0 0 1 1.8-.9h1.9a1 1 0 0 0 1-1V3.5Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Справка</span>
            </button>

            <div className="apple-segmented flex items-center shrink-0 h-[2.25rem]">
              <button
                type="button"
                onClick={() => setAppMode('modeling')}
                className={`h-full px-3 text-xs sm:text-sm flex items-center cursor-pointer whitespace-nowrap leading-none ${
                  appMode === 'modeling'
                    ? 'apple-segmented-item apple-segmented-item-active'
                    : 'apple-segmented-item'
                }`}
              >
                ЛР №1
              </button>
              <button
                type="button"
                onClick={() => setAppMode('integral')}
                className={`h-full px-3 text-xs sm:text-sm flex items-center cursor-pointer whitespace-nowrap leading-none ${
                  appMode === 'integral'
                    ? 'apple-segmented-item apple-segmented-item-active'
                    : 'apple-segmented-item'
                }`}
              >
                Интегралы
              </button>
              <button
                type="button"
                onClick={() => setAppMode('ode')}
                className={`h-full px-3 text-xs sm:text-sm flex items-center cursor-pointer whitespace-nowrap leading-none ${
                  appMode === 'ode'
                    ? 'apple-segmented-item apple-segmented-item-active'
                    : 'apple-segmented-item'
                }`}
              >
                ОДУ
              </button>
              <button
                type="button"
                onClick={() => setAppMode('slae')}
                className={`h-full px-3 text-xs sm:text-sm flex items-center cursor-pointer whitespace-nowrap leading-none ${
                  appMode === 'slae'
                    ? 'apple-segmented-item apple-segmented-item-active'
                    : 'apple-segmented-item'
                }`}
              >
                СЛАУ
              </button>
            </div>

            {appMode === 'integral' && (
              <div className="apple-segmented flex items-center shrink-0 h-[2.25rem]">
                <button
                  type="button"
                  onClick={() => setAlgo('const')}
                  className={`h-full px-2.5 text-xs sm:text-sm flex items-center cursor-pointer whitespace-nowrap leading-none ${
                    algo === 'const'
                      ? 'apple-segmented-item apple-segmented-item-active'
                      : 'apple-segmented-item'
                  }`}
                >
                  Пост. шаг
                </button>
                <button
                  type="button"
                  onClick={() => setAlgo('var')}
                  className={`h-full px-2.5 text-xs sm:text-sm flex items-center cursor-pointer whitespace-nowrap leading-none ${
                    algo === 'var'
                      ? 'apple-segmented-item apple-segmented-item-active'
                      : 'apple-segmented-item'
                  }`}
                >
                  Перем. шаг
                </button>
              </div>
            )}

            <div className="apple-segmented flex items-center shrink-0 h-[2.25rem]" role="group" aria-label="Тема оформления">
              <button
                type="button"
                onClick={() => setTheme('light')}
                title="Светлая тема"
                className={`h-full px-2.5 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer leading-none ${
                  theme === 'light'
                    ? 'apple-segmented-item apple-segmented-item-active'
                    : 'apple-segmented-item'
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="8" cy="8" r="3" />
                  <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" strokeLinecap="round" />
                </svg>
                <span className="hidden 2xl:inline">Светлая</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                title="Тёмная тема"
                className={`h-full px-2.5 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer leading-none ${
                  theme === 'dark'
                    ? 'apple-segmented-item apple-segmented-item-active'
                    : 'apple-segmented-item'
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M13.2 10.2A5.8 5.8 0 015.8 2.8a5.8 5.8 0 107.4 7.4z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="hidden 2xl:inline">Тёмная</span>
              </button>
            </div>
          </div>
        </header>

        <div className={appMode === 'modeling' ? 'block' : 'hidden'}>
          <ModelingWorkspace theme={theme} onOpenInIntegrator={handleOpenInIntegrator} />
        </div>

        <div className={appMode === 'integral' ? 'block' : 'hidden'}>
          <main className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
            <div className="lg:col-span-4 2xl:col-span-3 lg:sticky lg:top-6">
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
      </div>

      <DocsModal isOpen={isDocsOpen} onClose={() => setIsDocsOpen(false)} appMode={appMode} />
    </div>
  );
}
