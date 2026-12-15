import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  isolateNonlinearRoots,
  solveNonlinearNewton,
  solveNonlinearBisection,
  solveNonlinearChord,
  compareNonlinearMethods,
  formatMathFormula,
  getStatusMeta,
  computeStatusMap,
  exportRowsToCsv,
  copyMarkdownTable,
} from '../api';
import SlidingSegmented from './SlidingSegmented';
import { SciNum } from './MathDisplay';
import NonlinearChart, { NonlinearConvergenceChart } from './NonlinearChart';
import { useViewportSidebarMaxHeight } from '../utils/useViewportSidebarMaxHeight';

const NONLINEAR_PRESETS = [
  {
    id: 'ctrl_1',
    badge: 'Контр. №1',
    label: 'x³ − 12x − 8 = 0',
    desc: 'Постановка задачи №1 • [−1; 1], ε = 10⁻⁶ (всего 3 корня на [−4; 5])',
    func: 'x^3 - 12*x - 8',
    a: -1,
    b: 1,
    eps: 1e-6,
    scanA: -4,
    scanB: 5,
    scanStep: 0.25,
  },
  {
    id: 'ctrl_2',
    badge: 'Контр. №2',
    label: 'x³ + 4x − 6 = 0',
    desc: 'Постановка задачи №2 • [−0.1; 1.2], ε = 10⁻⁶ (единственный корень)',
    func: 'x^3 + 4*x - 6',
    a: -0.1,
    b: 1.2,
    eps: 1e-6,
    scanA: -2,
    scanB: 3,
    scanStep: 0.25,
  },
  {
    id: 'custom_1',
    badge: 'Свой №1',
    label: 'cos(x) − x = 0',
    desc: 'Трансцендентное уравнение (число Дотти) • [0; 1], ε = 10⁻⁶',
    func: 'cos(x) - x',
    a: 0,
    b: 1,
    eps: 1e-6,
    scanA: -2,
    scanB: 2,
    scanStep: 0.2,
  },
  {
    id: 'custom_2',
    badge: 'Свой №2',
    label: 'eˣ − 3x − 2 = 0',
    desc: 'Показательно-линейное уравнение • [1.5; 2.5], ε = 10⁻⁶ (2 корня на [−2; 3])',
    func: 'exp(x) - 3*x - 2',
    a: 1.5,
    b: 2.5,
    eps: 1e-6,
    scanA: -2,
    scanB: 3,
    scanStep: 0.25,
  },
  {
    id: 'custom_3',
    badge: 'Свой №3',
    label: 'x·ln(x + 2) − 1 = 0',
    desc: 'Логарифмическое уравнение • [0.5; 1.5], ε = 10⁻⁶',
    func: 'x*ln(x + 2) - 1',
    a: 0.5,
    b: 1.5,
    eps: 1e-6,
    scanA: -1.5,
    scanB: 3,
    scanStep: 0.25,
  },
  {
    id: 'custom_4',
    badge: 'Свой №4',
    label: 'sin(2x) + 0.3x − 0.5 = 0',
    desc: 'Многокорневое тригонометрическое уравнение • [0; 0.7], несколько корней на [−4; 4]',
    func: 'sin(2*x) + 0.3*x - 0.5',
    a: 0,
    b: 0.7,
    eps: 1e-6,
    scanA: -4,
    scanB: 4,
    scanStep: 0.2,
  },
];

const MODE_OPTIONS = [
  { value: 'isolate', label: 'Отделение корней' },
  { value: 'newton', label: 'Касательных' },
  { value: 'bisection', label: 'Дихотомии' },
  { value: 'chord', label: 'Хорд' },
  { value: 'compare', label: 'Сравнение' },
];

const MODE_LABELS = {
  isolate: 'Отделение корней',
  newton: 'Метод касательных (Ньютона)',
  bisection: 'Метод дихотомии',
  chord: 'Метод хорд',
  compare: 'Сравнение всех 3 методов',
};

const EPS_CHIPS = [
  { label: '10⁻³', val: 1e-3 },
  { label: '10⁻⁶', val: 1e-6 },
  { label: '10⁻⁹', val: 1e-9 },
  { label: '10⁻¹²', val: 1e-12 },
];

const fmtNum = (val, digits = 8) => {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  return Number(val).toFixed(digits);
};

const ExpandIcon = () => (
  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path
      d="M6 2.5H3.5a1 1 0 0 0-1 1V6M10 2.5h2.5a1 1 0 0 1 1 1V6M6 13.5H3.5a1 1 0 0 1-1-1V10M10 13.5h2.5a1 1 0 0 0 1-1V10"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function NonlinearWorkspace({ theme = 'dark' }) {
  const isDark = theme === 'dark';
  const trackAColor = isDark ? '#38BDF8' : '#0284C7';
  const trackBColor = isDark ? '#FB7185' : '#E11D48';

  const [mode, setMode] = useState('newton'); // 'isolate' | 'newton' | 'bisection' | 'chord' | 'compare'
  const [activePresetId, setActivePresetId] = useState('ctrl_1');

  const [func, setFunc] = useState(NONLINEAR_PRESETS[0].func);
  const [a, setA] = useState(String(NONLINEAR_PRESETS[0].a));
  const [b, setB] = useState(String(NONLINEAR_PRESETS[0].b));
  const [eps, setEps] = useState(String(NONLINEAR_PRESETS[0].eps));

  // Параметры отделения корней
  const [scanA, setScanA] = useState(String(NONLINEAR_PRESETS[0].scanA));
  const [scanB, setScanB] = useState(String(NONLINEAR_PRESETS[0].scanB));
  const [scanStep, setScanStep] = useState(String(NONLINEAR_PRESETS[0].scanStep));

  // Параметры метода Ньютона
  const [startMode, setStartMode] = useState('both'); // 'both' | 'a' | 'b' | 'custom'
  const [customX0, setCustomX0] = useState('0');
  const [newtonTableTab, setNewtonTableTab] = useState('from_a'); // 'from_a' | 'from_b' | 'custom'
  const [newtonChartTrack, setNewtonChartTrack] = useState('both'); // 'both' | 'from_a' | 'from_b' | 'custom'

  // Шаг-инспектор для графика (null = все шаги)
  const [inspectStep, setInspectStep] = useState(null);

  // Результаты по режимам
  const [isolateData, setIsolateData] = useState(null);
  const [newtonData, setNewtonData] = useState(null);
  const [bisectionData, setBisectionData] = useState(null);
  const [chordData, setChordData] = useState(null);
  const [compareData, setCompareData] = useState(null);

  // Журнал вычислений и визуальный тик подсветки KPI-карточек (как в СЛАУ / ОДУ / ЛР №1)
  const [history, setHistory] = useState([]);
  const [calcTick, setCalcTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  // Полноэкранные модалки таблиц
  const [isActiveTableExpanded, setIsActiveTableExpanded] = useState(false);
  const [isJournalExpanded, setIsJournalExpanded] = useState(false);

  const didAutoInitRef = useRef(false);
  const { asideRef, maxHeight: sidebarMaxH } = useViewportSidebarMaxHeight();

  useEffect(() => {
    if (!isActiveTableExpanded && !isJournalExpanded) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsActiveTableExpanded(false);
        setIsJournalExpanded(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActiveTableExpanded, isJournalExpanded]);

  const activeData =
    mode === 'isolate'
      ? isolateData
      : mode === 'newton'
      ? newtonData
      : mode === 'bisection'
      ? bisectionData
      : mode === 'chord'
      ? chordData
      : compareData;

  const markCopied = (key) => {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
  };

  const handleSwapLimits = () => {
    if (mode === 'isolate') {
      setScanA(scanB);
      setScanB(scanA);
    } else {
      setA(b);
      setB(a);
    }
  };

  const applyPreset = (preset) => {
    setActivePresetId(preset.id);
    setFunc(preset.func);
    setA(String(preset.a));
    setB(String(preset.b));
    setEps(String(preset.eps));
    setScanA(String(preset.scanA));
    setScanB(String(preset.scanB));
    setScanStep(String(preset.scanStep));
    setCustomX0(String(((preset.a + preset.b) / 2).toFixed(2)));
    setError(null);
    setInspectStep(null);
  };

  const pushHistoryEntries = (entries) => {
    setHistory((prev) => [...entries, ...prev]);
  };

  const runCalculation = async (override = {}) => {
    const targetMode = override.mode || mode;
    const targetFunc = override.func ?? func;
    const targetA = override.a ?? a;
    const targetB = override.b ?? b;
    const targetEps = override.eps ?? eps;
    const targetStartMode = override.startMode ?? startMode;
    const recordToHistory = override.recordToHistory !== false;

    setLoading(true);
    setError(null);
    setInspectStep(null);

    try {
      if (targetMode === 'isolate') {
        const res = await isolateNonlinearRoots({
          func: targetFunc,
          scan_a: override.scanA ?? scanA,
          scan_b: override.scanB ?? scanB,
          step: override.scanStep ?? scanStep,
        });
        setIsolateData(res);
      } else if (targetMode === 'newton') {
        const res = await solveNonlinearNewton({
          func: targetFunc,
          a: targetA,
          b: targetB,
          eps: targetEps,
          start_mode: targetStartMode,
          custom_x0: customX0,
        });
        setNewtonData(res);
        if (targetStartMode === 'custom') {
          setNewtonTableTab('custom');
          setNewtonChartTrack('custom');
        } else if (targetStartMode === 'b') {
          setNewtonTableTab('from_b');
          setNewtonChartTrack('from_b');
        } else if (targetStartMode === 'a') {
          setNewtonTableTab('from_a');
          setNewtonChartTrack('from_a');
        } else {
          setNewtonTableTab('from_a');
          setNewtonChartTrack('both');
        }

        if (recordToHistory) {
          const newRows = [];
          if (res.runs.from_a) {
            const r = res.runs.from_a;
            newRows.push({
              id: Date.now() + Math.random(),
              func: targetFunc,
              interval: `[${res.a}; ${res.b}]`,
              eps: res.eps,
              methodName: `Касательных (x₀ = a = ${res.a})`,
              root: r.root,
              residual: r.residual,
              absError: r.abs_error,
              iters: r.iterations_count,
              rawAbsErr: r.converged ? r.iterations_count : 1e9,
              converged: r.converged,
            });
          }
          if (res.runs.from_b) {
            const r = res.runs.from_b;
            newRows.push({
              id: Date.now() + Math.random() + 1,
              func: targetFunc,
              interval: `[${res.a}; ${res.b}]`,
              eps: res.eps,
              methodName: `Касательных (x₀ = b = ${res.b})`,
              root: r.root,
              residual: r.residual,
              absError: r.abs_error,
              iters: r.iterations_count,
              rawAbsErr: r.converged ? r.iterations_count : 1e9,
              converged: r.converged,
            });
          }
          if (res.runs.custom) {
            const r = res.runs.custom;
            newRows.push({
              id: Date.now() + Math.random() + 2,
              func: targetFunc,
              interval: `[${res.a}; ${res.b}]`,
              eps: res.eps,
              methodName: `Касательных (x₀ = ${r.x0})`,
              root: r.root,
              residual: r.residual,
              absError: r.abs_error,
              iters: r.iterations_count,
              rawAbsErr: r.converged ? r.iterations_count : 1e9,
              converged: r.converged,
            });
          }
          pushHistoryEntries(newRows);
        }
      } else if (targetMode === 'bisection') {
        const res = await solveNonlinearBisection({
          func: targetFunc,
          a: targetA,
          b: targetB,
          eps: targetEps,
        });
        setBisectionData(res);
        if (recordToHistory) {
          pushHistoryEntries([
            {
              id: Date.now() + Math.random(),
              func: targetFunc,
              interval: `[${res.a}; ${res.b}]`,
              eps: res.eps,
              methodName: 'Метод дихотомии',
              root: res.root,
              residual: res.residual,
              absError: res.abs_error,
              iters: res.iterations_count,
              rawAbsErr: res.converged ? res.iterations_count : 1e9,
              converged: res.converged,
            },
          ]);
        }
      } else if (targetMode === 'chord') {
        const res = await solveNonlinearChord({
          func: targetFunc,
          a: targetA,
          b: targetB,
          eps: targetEps,
        });
        setChordData(res);
        if (recordToHistory) {
          pushHistoryEntries([
            {
              id: Date.now() + Math.random(),
              func: targetFunc,
              interval: `[${res.a}; ${res.b}]`,
              eps: res.eps,
              methodName: 'Метод хорд',
              root: res.root,
              residual: res.residual,
              absError: res.abs_error,
              iters: res.iterations_count,
              rawAbsErr: res.converged ? res.iterations_count : 1e9,
              converged: res.converged,
            },
          ]);
        }
      } else if (targetMode === 'compare') {
        const res = await compareNonlinearMethods({
          func: targetFunc,
          a: targetA,
          b: targetB,
          eps: targetEps,
        });
        setCompareData(res);
        if (res.newton) setNewtonData(res.newton);
        if (res.bisection) setBisectionData(res.bisection);
        if (res.chord) setChordData(res.chord);

        if (recordToHistory) {
          const batch = res.summary
            .filter((item) => item.root !== null)
            .map((item, idx) => ({
              id: Date.now() + idx + Math.random(),
              func: targetFunc,
              interval: `[${res.a}; ${res.b}]`,
              eps: res.eps,
              methodName: item.short_name,
              root: item.root,
              residual: item.residual,
              absError: item.abs_error,
              iters: item.iterations,
              rawAbsErr: item.converged ? item.iterations : 1e9,
              converged: item.converged,
            }));
          pushHistoryEntries(batch);
        }
      }

      setCalcTick((t) => t + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Первичный расчёт контрольного примера при открытии (как в СЛАУ / ОДУ / ЛР №1)
  useEffect(() => {
    if (didAutoInitRef.current) return;
    didAutoInitRef.current = true;
    runCalculation({ mode: 'newton', recordToHistory: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUseIntervalInSolver = (interval, targetMode) => {
    const nextA = String(interval.a);
    const nextB = String(interval.b);
    setA(nextA);
    setB(nextB);
    setMode(targetMode);
    runCalculation({ mode: targetMode, a: nextA, b: nextB });
  };

  // Максимальное число итераций для ползунка пошагового просмотра графика
  const maxInspectSteps = useMemo(() => {
    if (mode === 'newton' && newtonData?.runs) {
      if (newtonChartTrack !== 'both' && newtonData.runs[newtonChartTrack]) {
        return newtonData.runs[newtonChartTrack].iterations?.length || 0;
      }
      const counts = Object.values(newtonData.runs).map((r) => r.iterations?.length || 0);
      return Math.max(0, ...counts);
    }
    if (mode === 'bisection' && bisectionData?.iterations) {
      return bisectionData.iterations.length;
    }
    if (mode === 'chord' && chordData?.iterations) {
      return chordData.iterations.length;
    }
    return 0;
  }, [mode, newtonData, newtonChartTrack, bisectionData, chordData]);

  const effectiveInspectStep =
    inspectStep === null ? null : maxInspectSteps > 0 ? Math.min(inspectStep, maxInspectSteps) : null;

  const handleNewtonTrackChange = (nextTrack) => {
    setNewtonChartTrack(nextTrack);
    if (nextTrack === 'from_a' || nextTrack === 'from_b' || nextTrack === 'custom') {
      setNewtonTableTab(nextTrack);
    }
    setInspectStep((prev) => {
      if (prev === null || !newtonData?.runs) return null;
      const nextMax =
        nextTrack === 'both'
          ? Math.max(0, ...Object.values(newtonData.runs).map((r) => r.iterations?.length || 0))
          : newtonData.runs[nextTrack]?.iterations?.length || 0;
      return nextMax > 0 ? Math.min(prev, nextMax) : null;
    });
  };

  // Статусы в таблице сравнения (по числу итераций среди сошедшихся методов)
  const compareStatusMap = useMemo(() => {
    if (!compareData?.summary) return {};
    const valid = compareData.summary.filter((s) => s.converged && s.iterations > 0);
    if (valid.length === 0) return {};
    const minIt = Math.min(...valid.map((s) => s.iterations));
    const maxIt = Math.max(...valid.map((s) => s.iterations));
    const map = {};
    for (const s of compareData.summary) {
      if (!s.converged) map[s.id] = 'worst';
      else if (s.iterations === minIt) map[s.id] = 'best';
      else if (s.iterations === maxIt && maxIt > minIt) map[s.id] = 'worst';
      else map[s.id] = 'medium';
    }
    return map;
  }, [compareData]);

  // Классификация строк журнала по числу итераций внутри одной задачи (f(x), отрезок, ε)
  const historyStatusMap = useMemo(
    () =>
      computeStatusMap(
        history,
        (r) => `${(r.func || '').trim()}|${r.interval}|${Number(r.eps)}`,
        (r) => {
          if (!r.converged) return 'worst';
          return r.iters <= 6 ? 'best' : r.iters <= 12 ? 'medium' : 'worst';
        }
      ),
    [history]
  );

  // Текущий просматриваемый прогон Ньютона для таблицы итераций
  const activeNewtonRun = useMemo(() => {
    if (!newtonData?.runs) return null;
    if (newtonData.runs[newtonTableTab]) return newtonData.runs[newtonTableTab];
    return newtonData.runs[newtonData.primary_key] || Object.values(newtonData.runs)[0] || null;
  }, [newtonData, newtonTableTab]);

  // Экспорт таблицы итераций / сравнения активного метода
  const handleExportActiveTable = async (format) => {
    let headers = [];
    let rows = [];
    let prefix = 'nonlinear';

    if (mode === 'newton' && activeNewtonRun) {
      prefix = `newton_${newtonTableTab}`;
      headers = ['i', 'x_i', 'f(x_i)', "f'(x_i)", 'x_{i+1}', '|x_{i+1}-x_i|', '|f(x_{i+1})|'];
      rows = activeNewtonRun.iterations.map((r) => [
        r.iter,
        r.x_prev.toFixed(10),
        r.fx.toExponential(4),
        r.dfx.toExponential(4),
        r.x_next.toFixed(10),
        r.step_diff.toExponential(4),
        Math.abs(r.f_next).toExponential(4),
      ]);
    } else if (mode === 'bisection' && bisectionData) {
      prefix = 'bisection';
      headers = ['i', 'a_i', 'b_i', 'x_i', 'f(x_i)', 'Выбор', '|b_i-a_i|'];
      rows = bisectionData.iterations.map((r) => [
        r.iter,
        r.a.toFixed(8),
        r.b.toFixed(8),
        r.x_mid.toFixed(10),
        r.fx.toExponential(4),
        r.chosen_half === 'left' ? '[a; x₀]' : r.chosen_half === 'right' ? '[x₀; b]' : 'Точно',
        r.interval_len.toExponential(4),
      ]);
    } else if (mode === 'chord' && chordData) {
      prefix = 'chord';
      headers = ['i', 'a_i', 'b_i', 'x_i', 'f(x_i)', '|x_i-x_{i-1}|', 'Сужение'];
      rows = chordData.iterations.map((r) => [
        r.iter,
        r.a.toFixed(8),
        r.b.toFixed(8),
        r.x_chord.toFixed(10),
        r.fx.toExponential(4),
        r.step_diff.toExponential(4),
        r.chosen_half === 'left' ? '[a; xᵢ]' : r.chosen_half === 'right' ? '[xᵢ; b]' : 'Точно',
      ]);
    } else if (mode === 'compare' && compareData) {
      prefix = 'nonlinear_compare';
      headers = ['Метод', 'Оценка', 'Корень x*', 'Итераций', '|f(x*)|', '|x* - x_точн|', 'Примечание'];
      rows = compareData.summary.map((r) => [
        r.name,
        getStatusMeta(compareStatusMap[r.id] || 'medium').label,
        r.root !== null ? r.root.toFixed(10) : '—',
        r.iterations,
        r.residual !== null ? r.residual.toExponential(3) : '—',
        r.abs_error !== null ? r.abs_error.toExponential(3) : '—',
        r.note,
      ]);
    }

    if (rows.length === 0) return;
    if (format === 'csv') {
      exportRowsToCsv(prefix, headers, rows);
    } else {
      const ok = await copyMarkdownTable(headers, rows);
      if (ok) markCopied('active-table');
    }
  };

  const handleExportHistory = async (format) => {
    if (history.length === 0) return;
    const headers = ['Оценка', 'Уравнение', 'Отрезок', 'Точность ε', 'Метод', 'Корень x*', 'Итераций', '|f(x*)|', '|x* - x_точн|'];
    const rows = history.map((h) => [
      getStatusMeta(historyStatusMap[h.id]).label,
      `${h.func} = 0`,
      h.interval,
      h.eps,
      h.methodName,
      fmtNum(h.root, 10),
      h.iters,
      h.residual != null ? Number(h.residual).toExponential(3) : '—',
      h.absError != null ? Number(h.absError).toExponential(3) : '—',
    ]);
    if (format === 'csv') {
      exportRowsToCsv('nonlinear_journal', headers, rows);
    } else {
      const ok = await copyMarkdownTable(headers, rows);
      if (ok) markCopied('history');
    }
  };

  // 4 KPI-карточки в точном стиле Mullion Studio (.m-led + .m-kbd + .m-kpi-flash)
  const kpiCards = useMemo(() => {
    if (mode === 'isolate') {
      const count = isolateData?.intervals?.length ?? null;
      return [
        {
          label: 'Интервалы изоляции',
          kbd: '#',
          value: count !== null ? `${count} шт.` : '—',
          sub: isolateData ? `на [${isolateData.scan_a}; ${isolateData.scan_b}]` : 'Нажмите «Найти интервалы»',
          primary: true,
        },
        {
          label: 'Шаг сканирования',
          kbd: 'h',
          value: isolateData ? String(isolateData.step) : scanStep,
          sub: isolateData ? `Проверено точек: ${isolateData.points_checked}` : 'Сетка проверки знака f(x)',
        },
        {
          label: 'Производная',
          kbd: 'f′',
          value: isolateData ? formatMathFormula(isolateData.df_str) : '—',
          sub: isolateData ? `f″(x) = ${formatMathFormula(isolateData.ddf_str)}` : 'Символьно (SymPy)',
          monoSm: true,
        },
        {
          label: 'Граница Коши',
          kbd: 'R',
          value: isolateData?.poly_info ? `|x| ≤ ${isolateData.poly_info.cauchy_bound}` : '—',
          sub: isolateData?.poly_info
            ? `n = ${isolateData.poly_info.degree} · Декарт: +[${isolateData.poly_info.positive_roots_possible.join(',')}], −[${isolateData.poly_info.negative_roots_possible.join(',')}]`
            : 'Для многочленов',
        },
      ];
    }

    if (mode === 'newton') {
      const runA = newtonData?.runs?.from_a;
      const runB = newtonData?.runs?.from_b;
      const runPrimary = newtonData?.runs?.[newtonData.primary_key];
      const iterSummary =
        runA && runB
          ? `a: ${runA.iterations_count} · b: ${runB.iterations_count}`
          : runPrimary
          ? `${runPrimary.iterations_count} итер.`
          : '—';
      return [
        {
          label: 'Найденный корень',
          kbd: 'x*',
          value: runPrimary ? fmtNum(runPrimary.root, 10) : '—',
          sub: newtonData?.exact_root != null ? `Эталон: ${fmtNum(newtonData.exact_root, 10)}` : 'Метод касательных',
          primary: true,
        },
        {
          label: 'Число итераций',
          kbd: 'N',
          value: iterSummary,
          sub:
            runA && runB
              ? `Фурье: a ${runA.fourier_satisfied ? '✓' : '✕'} · b ${runB.fourier_satisfied ? '✓' : '✕'}`
              : runPrimary
              ? `x₀ = ${runPrimary.x0} · Фурье ${runPrimary.fourier_satisfied ? '✓' : '✕'}`
              : 'Критерий |xᵢ₊₁ − xᵢ| ≤ ε',
        },
        {
          label: 'Невязка',
          kbd: '|f|',
          value: runPrimary ? <SciNum value={runPrimary.residual} digits={2} /> : '—',
          sub: runPrimary?.stop_reason || 'Подстановка в f(x*)',
        },
        {
          label: 'Погрешность',
          kbd: 'Δx',
          value: runPrimary?.abs_error != null ? <SciNum value={runPrimary.abs_error} digits={2} /> : '—',
          sub: newtonData ? `f′(x) = ${formatMathFormula(newtonData.df_str)}` : '|x* − x_точн|',
        },
      ];
    }

    if (mode === 'bisection') {
      return [
        {
          label: 'Найденный корень',
          kbd: 'x*',
          value: bisectionData ? fmtNum(bisectionData.root, 10) : '—',
          sub: bisectionData?.exact_root != null ? `Эталон: ${fmtNum(bisectionData.exact_root, 10)}` : 'Середина отрезка',
          primary: true,
        },
        {
          label: 'Итерации (факт / теор.)',
          kbd: 'N',
          value: bisectionData ? `${bisectionData.iterations_count} / ${bisectionData.theoretical_iters}` : '—',
          sub: '⌈log₂((b − a) / ε)⌉ шагов',
        },
        {
          label: 'Длина отрезка',
          kbd: '|b−a|',
          value: bisectionData ? <SciNum value={bisectionData.final_length} digits={2} /> : '—',
          sub: bisectionData ? `|f(x*)| = ${bisectionData.residual.toExponential(2)}` : 'Условие |b − a| ≤ ε',
        },
        {
          label: 'Погрешность',
          kbd: 'Δx',
          value: bisectionData?.abs_error != null ? <SciNum value={bisectionData.abs_error} digits={2} /> : '—',
          sub: 'Гарантированно ≤ ε / 2',
        },
      ];
    }

    if (mode === 'chord') {
      const fixedText =
        chordData?.fixed_endpoint === 'a'
          ? 'Неподвижный конец: a'
          : chordData?.fixed_endpoint === 'b'
          ? 'Неподвижный конец: b'
          : chordData?.fixed_endpoint === 'alternating'
          ? 'Двустороннее сужение'
          : 'Линейная интерполяция';
      return [
        {
          label: 'Найденный корень',
          kbd: 'x*',
          value: chordData ? fmtNum(chordData.root, 10) : '—',
          sub: chordData?.exact_root != null ? `Эталон: ${fmtNum(chordData.exact_root, 10)}` : 'Метод хорд',
          primary: true,
        },
        {
          label: 'Число итераций',
          kbd: 'N',
          value: chordData ? `${chordData.iterations_count} итер.` : '—',
          sub: fixedText,
        },
        {
          label: 'Невязка',
          kbd: '|f|',
          value: chordData ? <SciNum value={chordData.residual} digits={2} /> : '—',
          sub: chordData ? `Последний шаг: ${chordData.last_step_diff.toExponential(2)}` : '|xᵢ − xᵢ₋₁| ≤ ε',
        },
        {
          label: 'Погрешность',
          kbd: 'Δx',
          value: chordData?.abs_error != null ? <SciNum value={chordData.abs_error} digits={2} /> : '—',
          sub: chordData?.stop_reason || '|x* − x_точн|',
        },
      ];
    }

    const convergedItems = (compareData?.summary || []).filter((s) => s.converged && s.iterations > 0);
    const fastest = convergedItems.length
      ? convergedItems.reduce((best, cur) => (cur.iterations < best.iterations ? cur : best), convergedItems[0])
      : null;
    const slowest = convergedItems.length
      ? convergedItems.reduce((worst, cur) => (cur.iterations > worst.iterations ? cur : worst), convergedItems[0])
      : null;

    return [
      {
        label: 'Эталонный корень',
        kbd: 'x*',
        value: compareData?.exact_root != null ? fmtNum(compareData.exact_root, 10) : '—',
        sub: compareData ? `[${compareData.a}; ${compareData.b}] · ε = ${compareData.eps}` : 'Сравнение 3 методов',
        primary: true,
      },
      {
        label: 'Быстрее всех',
        kbd: 'min',
        value: fastest ? `${fastest.short_name} (${fastest.iterations})` : '—',
        sub: fastest ? `|f(x*)| = ${fastest.residual.toExponential(2)}` : 'Минимум итераций',
      },
      {
        label: 'Медленнее всех',
        kbd: 'max',
        value: slowest ? `${slowest.short_name} (${slowest.iterations})` : '—',
        sub:
          fastest && slowest && fastest.iterations > 0
            ? `Ускорение в ${(slowest.iterations / fastest.iterations).toFixed(1)}× раз`
            : 'Обычно дихотомия',
      },
      {
        label: 'Монотонность',
        kbd: 'f′',
        value: compareData
          ? compareData.is_monotonic
            ? compareData.monotonicity === 'increasing'
              ? 'Возрастает ↗'
              : 'Убывает ↘'
            : 'Не монотонна'
          : '—',
        sub: compareData ? `f(a)·f(b) = ${(compareData.fa * compareData.fb).toExponential(2)}` : 'Единственность корня',
      },
    ];
  }, [mode, isolateData, newtonData, bisectionData, chordData, compareData, scanStep]);

  // Рендереры таблиц (общие для карточки и полноэкранного режима)
  const renderNewtonTable = (inModal = false) => {
    if (!activeNewtonRun) return null;
    return (
      <div
        className={`relative overflow-x-auto overflow-y-auto apple-scroll m-scroll-fade-bottom pb-6 ${
          inModal ? 'flex-1' : 'max-h-[24rem] rounded-b-2xl'
        }`}
      >
        <table className="w-full min-w-[44rem] text-xs font-mono text-left border-collapse tabular-nums">
          <thead
            className="border-b sticky top-0 z-10 m-glass-thead"
            style={{ borderColor: 'var(--apple-border)', color: 'var(--apple-text-secondary)' }}
          >
            <tr>
              <th className="px-5 py-3 font-medium whitespace-nowrap">i</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">xᵢ</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">f(xᵢ)</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">f′(xᵢ)</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">xᵢ₊₁</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">|xᵢ₊₁ − xᵢ|</th>
              <th className="px-5 py-3 font-medium whitespace-nowrap">|f(xᵢ₊₁)|</th>
            </tr>
          </thead>
          <tbody>
            {activeNewtonRun.iterations.map((row) => (
              <tr
                key={row.iter}
                className="border-b last:border-b-0 transition-colors"
                style={{
                  borderColor: 'var(--apple-border)',
                  backgroundColor: !row.in_interval ? 'var(--m-amber-soft)' : 'transparent',
                }}
              >
                <td className="px-5 py-2.5 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                  {row.iter}
                </td>
                <td className="px-3.5 py-2.5">{row.x_prev.toFixed(9)}</td>
                <td className="px-3.5 py-2.5">
                  <SciNum value={row.fx} digits={3} />
                </td>
                <td className="px-3.5 py-2.5">{row.dfx.toFixed(6)}</td>
                <td className="px-3.5 py-2.5 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                  {row.x_next.toFixed(9)}
                  {!row.in_interval && (
                    <span className="ml-2 text-[10px] font-sans px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--m-amber-soft)', color: 'var(--m-amber-ink)' }}>
                      вне [a; b]
                    </span>
                  )}
                </td>
                <td className="px-3.5 py-2.5">
                  <SciNum value={row.step_diff} digits={3} />
                </td>
                <td className="px-5 py-2.5">
                  <SciNum value={Math.abs(row.f_next)} digits={3} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderBisectionTable = (inModal = false) => {
    if (!bisectionData) return null;
    return (
      <div
        className={`relative overflow-x-auto overflow-y-auto apple-scroll m-scroll-fade-bottom pb-6 ${
          inModal ? 'flex-1' : 'max-h-[24rem] rounded-b-2xl'
        }`}
      >
        <table className="w-full min-w-[44rem] text-xs font-mono text-left border-collapse tabular-nums">
          <thead
            className="border-b sticky top-0 z-10 m-glass-thead"
            style={{ borderColor: 'var(--apple-border)', color: 'var(--apple-text-secondary)' }}
          >
            <tr>
              <th className="px-5 py-3 font-medium whitespace-nowrap">i</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">aᵢ</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">bᵢ</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">x₀ = (aᵢ+bᵢ)/2</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">f(x₀)</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">Выбранная половина</th>
              <th className="px-5 py-3 font-medium whitespace-nowrap">|bₙ − aₙ|</th>
            </tr>
          </thead>
          <tbody>
            {bisectionData.iterations.map((row) => (
              <tr key={row.iter} className="border-b last:border-b-0" style={{ borderColor: 'var(--apple-border)' }}>
                <td className="px-5 py-2.5 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                  {row.iter}
                </td>
                <td className="px-3.5 py-2.5">{row.a.toFixed(8)}</td>
                <td className="px-3.5 py-2.5">{row.b.toFixed(8)}</td>
                <td className="px-3.5 py-2.5 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                  {row.x_mid.toFixed(9)}
                </td>
                <td className="px-3.5 py-2.5">
                  <SciNum value={row.fx} digits={3} />
                </td>
                <td className="px-3.5 py-2.5 font-sans">
                  {row.chosen_half === 'left'
                    ? 'Левая [a; x₀]'
                    : row.chosen_half === 'right'
                    ? 'Правая [x₀; b]'
                    : 'Точный корень'}
                </td>
                <td className="px-5 py-2.5">
                  <SciNum value={row.interval_len} digits={3} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderChordTable = (inModal = false) => {
    if (!chordData) return null;
    return (
      <div
        className={`relative overflow-x-auto overflow-y-auto apple-scroll m-scroll-fade-bottom pb-6 ${
          inModal ? 'flex-1' : 'max-h-[24rem] rounded-b-2xl'
        }`}
      >
        <table className="w-full min-w-[44rem] text-xs font-mono text-left border-collapse tabular-nums">
          <thead
            className="border-b sticky top-0 z-10 m-glass-thead"
            style={{ borderColor: 'var(--apple-border)', color: 'var(--apple-text-secondary)' }}
          >
            <tr>
              <th className="px-5 py-3 font-medium whitespace-nowrap">i</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">aᵢ</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">bᵢ</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">xᵢ (хорда)</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">f(xᵢ)</th>
              <th className="px-3.5 py-3 font-medium whitespace-nowrap">|xᵢ − xᵢ₋₁|</th>
              <th className="px-5 py-3 font-medium whitespace-nowrap">Новый отрезок</th>
            </tr>
          </thead>
          <tbody>
            {chordData.iterations.map((row) => (
              <tr key={row.iter} className="border-b last:border-b-0" style={{ borderColor: 'var(--apple-border)' }}>
                <td className="px-5 py-2.5 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                  {row.iter}
                </td>
                <td className="px-3.5 py-2.5">{row.a.toFixed(8)}</td>
                <td className="px-3.5 py-2.5">{row.b.toFixed(8)}</td>
                <td className="px-3.5 py-2.5 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                  {row.x_chord.toFixed(9)}
                </td>
                <td className="px-3.5 py-2.5">
                  <SciNum value={row.fx} digits={3} />
                </td>
                <td className="px-3.5 py-2.5">
                  <SciNum value={row.step_diff} digits={3} />
                </td>
                <td className="px-5 py-2.5 font-sans">
                  {row.chosen_half === 'left'
                    ? '[aᵢ; xᵢ]'
                    : row.chosen_half === 'right'
                    ? '[xᵢ; bᵢ]'
                    : 'Точный корень'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderCompareTable = (inModal = false) => {
    if (!compareData) return null;
    return (
      <div
        className={`relative overflow-x-auto overflow-y-auto apple-scroll m-scroll-fade-bottom pb-6 ${
          inModal ? 'flex-1' : 'rounded-b-2xl'
        }`}
      >
        <table className="w-full min-w-[48rem] text-sm text-left border-collapse tabular-nums">
          <thead
            className="text-xs font-medium border-b sticky top-0 z-10 m-glass-thead"
            style={{ borderColor: 'var(--apple-border)', color: 'var(--apple-text-secondary)' }}
          >
            <tr>
              <th className="px-5 py-3.5 whitespace-nowrap">Метод</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap">Оценка</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap">Корень x*</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap">Итераций</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap">|f(x*)|</th>
              <th className="px-3.5 py-3.5 whitespace-nowrap">|x* − x_точн|</th>
              <th className="px-5 py-3.5 whitespace-nowrap">Примечание</th>
            </tr>
          </thead>
          <tbody>
            {compareData.summary.map((row) => {
              const status = compareStatusMap[row.id] || 'medium';
              const meta = getStatusMeta(status);
              return (
                <tr
                  key={row.id}
                  className="border-b last:border-b-0 transition-colors"
                  style={{ borderColor: 'var(--apple-border)', backgroundColor: meta.rowBg }}
                >
                  <td className="px-5 py-3 font-medium whitespace-nowrap">{row.name}</td>
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <span
                      className="inline-flex items-center justify-center min-w-[5.25rem] text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap"
                      style={meta.badgeStyle}
                    >
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-3.5 py-3 font-mono font-semibold whitespace-nowrap" style={{ color: 'var(--apple-blue)' }}>
                    {fmtNum(row.root, 10)}
                  </td>
                  <td className="px-3.5 py-3 font-mono font-semibold whitespace-nowrap">{row.iterations}</td>
                  <td className="px-3.5 py-3 font-mono text-xs whitespace-nowrap">
                    {row.residual != null ? <SciNum value={row.residual} digits={2} /> : '—'}
                  </td>
                  <td className="px-3.5 py-3 font-mono text-xs whitespace-nowrap">
                    {row.abs_error != null ? <SciNum value={row.abs_error} digits={2} /> : '—'}
                  </td>
                  <td className="px-5 py-3 text-xs whitespace-nowrap" style={{ color: 'var(--apple-text-secondary)' }}>
                    {row.note}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  const renderJournalTable = (inModal = false) => (
    <div
      className={`relative overflow-x-auto overflow-y-auto apple-scroll m-scroll-fade-bottom pb-6 ${
        inModal ? 'flex-1' : 'h-72 rounded-b-2xl'
      }`}
    >
      <table className="w-full min-w-[52rem] text-sm text-left border-collapse">
        <thead
          className="text-xs font-medium border-b sticky top-0 z-10 m-glass-thead"
          style={{ borderColor: 'var(--apple-border)', color: 'var(--apple-text-secondary)' }}
        >
          <tr>
            <th className="px-5 py-3.5 whitespace-nowrap">Метод</th>
            <th className="px-4 py-3.5 whitespace-nowrap">Оценка</th>
            <th className="px-4 py-3.5 whitespace-nowrap">Уравнение и отрезок</th>
            <th className="px-4 py-3.5 whitespace-nowrap">Точность ε</th>
            <th className="px-4 py-3.5 whitespace-nowrap">Корень x*</th>
            <th className="px-4 py-3.5 whitespace-nowrap">Итераций</th>
            <th className="px-4 py-3.5 whitespace-nowrap">|f(x*)|</th>
            <th className="px-4 py-3.5 w-10 whitespace-nowrap"></th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {history.map((h) => {
            const meta = getStatusMeta(historyStatusMap[h.id]);
            return (
              <tr
                key={h.id}
                className="border-b last:border-b-0 transition-colors"
                style={{ borderColor: 'var(--apple-border)', backgroundColor: meta.rowBg }}
              >
                <td className="px-5 py-3 font-medium whitespace-nowrap">{h.methodName}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className="inline-flex items-center justify-center min-w-[5.25rem] text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap"
                    style={meta.badgeStyle}
                  >
                    {meta.label}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                  <div>{formatMathFormula(h.func)} = 0</div>
                  <div style={{ color: 'var(--apple-text-secondary)' }}>{h.interval}</div>
                </td>
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap" style={{ color: 'var(--apple-text-secondary)' }}>
                  {h.eps}
                </td>
                <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap" style={{ color: 'var(--apple-blue)' }}>
                  {fmtNum(h.root, 10)}
                </td>
                <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">{h.iters}</td>
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap" style={{ color: 'var(--apple-text-secondary)' }}>
                  {h.residual != null ? <SciNum value={h.residual} digits={2} /> : '—'}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    title="Удалить строку"
                    onClick={() => setHistory((prev) => prev.filter((item) => item.id !== h.id))}
                    className="px-1.5 py-0.5 rounded hover:opacity-75 cursor-pointer"
                    style={{ color: 'var(--apple-text-secondary)' }}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const activeTableTitle =
    mode === 'newton' && activeNewtonRun
      ? `Таблица итераций метода касательных (x₀ = ${activeNewtonRun.x0})`
      : mode === 'bisection'
      ? 'Таблица итераций метода дихотомии'
      : mode === 'chord'
      ? 'Таблица итераций метода хорд'
      : 'Сводная таблица сравнения методов ЛР №4';

  return (
    <div className="space-y-5 sm:space-y-6 m-fade-in">
      {/* Подшапка модуля ЛР №4 */}
      <div className="apple-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-semibold tracking-tight truncate">
            Численные методы решения нелинейных уравнений f(x) = 0
          </h2>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
            ЛР №4 • Отделение корней • Метод касательных (Ньютона) • Метод дихотомии • Метод хорд
          </p>
        </div>

        <SlidingSegmented
          ariaLabel="Метод решения нелинейного уравнения"
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError(null);
            setInspectStep(null);
          }}
          options={MODE_OPTIONS}
        />
      </div>

      {/* Основная 12-колоночная сетка */}
      <main className="w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Левая панель управления: строго помещается в экран, параметры скроллятся внутри без ползунка, кнопки вычисления всегда на виду */}
        <aside ref={asideRef} className="lg:col-span-4 2xl:col-span-3 lg:sticky lg:top-[5.25rem]">
          <section
            className="apple-card rounded-2xl flex flex-col overflow-hidden"
            style={sidebarMaxH ? { maxHeight: `${sidebarMaxH}px` } : undefined}
          >
            {/* Шапка инспектора (закреплена сверху карточки) */}
            <div
              className="px-5 sm:px-6 pt-5 pb-3.5 border-b flex items-center justify-between gap-2 shrink-0"
              style={{ borderColor: 'var(--apple-border)' }}
            >
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight truncate">
                  Параметры расчёта
                </h2>
                <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--apple-text-secondary)' }}>
                  Уравнение f(x) = 0 и границы
                </p>
              </div>
              <button
                type="button"
                onClick={handleSwapLimits}
                title="Поменять местами границы отрезка"
                className="apple-btn-secondary px-3 py-1.5 text-xs font-mono flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{mode === 'isolate' ? '⇅ A ↔ B' : '⇅ a ↔ b'}</span>
              </button>
            </div>

            {/* Прокручиваемая область параметров 01–04 (без видимого скроллбара, с мягким размытием краёв) */}
            <div className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain m-scroll-hidden m-scroll-fade-y">
              <div className="m-scroll-blur-top" aria-hidden="true" />
              <div className="px-5 sm:px-6 pt-5 pb-7 space-y-4">

            {/* 01 · Контрольные и собственные примеры */}
            <div className="space-y-2.5">
              <div className="m-section-head">
                <span className="m-label">01 · Примеры уравнений</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {NONLINEAR_PRESETS.map((p) => {
                  const active = activePresetId === p.id && func === p.func;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p)}
                      title={p.desc}
                      className="rounded-xl px-2.5 py-2 text-left border cursor-pointer transition-all"
                      style={
                        active
                          ? {
                              background: 'var(--m-raised)',
                              borderColor: 'rgba(var(--m-accent-rgb), 0.55)',
                              boxShadow: 'var(--m-shadow-raised)',
                            }
                          : {
                              backgroundColor: 'var(--m-well)',
                              borderColor: 'var(--m-border-subtle)',
                            }
                      }
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-mono text-[10px] font-semibold uppercase"
                          style={{ color: active ? 'var(--m-accent-ink)' : 'var(--m-ink-3)' }}
                        >
                          {p.badge}
                        </span>
                        {active && <span className="m-led" />}
                      </div>
                      <div className="text-xs font-mono truncate mt-0.5">{p.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 02 · Уравнение f(x) = 0 */}
            <div className="space-y-2.5">
              <div className="m-section-head">
                <span className="m-label">02 · Уравнение f(x) = 0</span>
              </div>
              <div className="space-y-2">
                <input
                  id="nl-func-input"
                  type="text"
                  value={func}
                  onChange={(e) => {
                    setFunc(e.target.value);
                    setActivePresetId(null);
                    setError(null);
                  }}
                  placeholder="Например: x^3 - 12*x - 8"
                  className="apple-input w-full px-3 py-2 text-sm font-mono"
                />
                {activeData?.df_str && (
                  <div
                    className="apple-well rounded-xl px-3 py-2 text-[11px] font-mono space-y-0.5"
                    style={{ color: 'var(--m-ink-2)' }}
                  >
                    <div className="truncate">
                      <span style={{ color: 'var(--m-ink-3)' }}>f′(x) = </span>
                      {formatMathFormula(activeData.df_str)}
                    </div>
                    <div className="truncate">
                      <span style={{ color: 'var(--m-ink-3)' }}>f″(x) = </span>
                      {formatMathFormula(activeData.ddf_str)}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 03 · Интервал и точность / Область поиска */}
            <div className="space-y-2.5">
              <div className="m-section-head">
                <span className="m-label">
                  {mode === 'isolate' ? '03 · Область поиска и шаг' : '03 · Интервал и точность'}
                </span>
              </div>

              {mode === 'isolate' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs block mb-1" style={{ color: 'var(--apple-text-secondary)' }} htmlFor="nl-scan-a">
                        Левая граница A
                      </label>
                      <input
                        id="nl-scan-a"
                        type="number"
                        step="any"
                        value={scanA}
                        onChange={(e) => setScanA(e.target.value)}
                        className="apple-input w-full px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs block mb-1" style={{ color: 'var(--apple-text-secondary)' }} htmlFor="nl-scan-b">
                        Правая граница B
                      </label>
                      <input
                        id="nl-scan-b"
                        type="number"
                        step="any"
                        value={scanB}
                        onChange={(e) => setScanB(e.target.value)}
                        className="apple-input w-full px-3 py-2 text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs" style={{ color: 'var(--apple-text-secondary)' }} htmlFor="nl-scan-step">
                        Шаг сканирования h
                      </label>
                      <div className="flex gap-1">
                        {[0.1, 0.25, 0.5, 1].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setScanStep(String(st))}
                            className="px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer border"
                            style={{
                              backgroundColor: Number(scanStep) === st ? 'rgba(var(--m-accent-rgb), 0.16)' : 'var(--m-well)',
                              borderColor: Number(scanStep) === st ? 'rgba(var(--m-accent-rgb), 0.5)' : 'var(--m-border-subtle)',
                              color: Number(scanStep) === st ? 'var(--m-accent-ink)' : 'var(--m-ink-3)',
                            }}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      id="nl-scan-step"
                      type="number"
                      step="any"
                      min="0.001"
                      value={scanStep}
                      onChange={(e) => setScanStep(e.target.value)}
                      className="apple-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs block mb-1" style={{ color: 'var(--apple-text-secondary)' }} htmlFor="nl-a">
                        Левый конец a
                      </label>
                      <input
                        id="nl-a"
                        type="number"
                        step="any"
                        value={a}
                        onChange={(e) => setA(e.target.value)}
                        className="apple-input w-full px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs block mb-1" style={{ color: 'var(--apple-text-secondary)' }} htmlFor="nl-b">
                        Правый конец b
                      </label>
                      <input
                        id="nl-b"
                        type="number"
                        step="any"
                        value={b}
                        onChange={(e) => setB(e.target.value)}
                        className="apple-input w-full px-3 py-2 text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs" style={{ color: 'var(--apple-text-secondary)' }} htmlFor="nl-eps">
                        Точность ε (h)
                      </label>
                      <div className="flex gap-1">
                        {EPS_CHIPS.map((c) => (
                          <button
                            key={c.label}
                            type="button"
                            onClick={() => setEps(String(c.val))}
                            className="px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer border"
                            style={{
                              backgroundColor: Number(eps) === c.val ? 'rgba(var(--m-accent-rgb), 0.16)' : 'var(--m-well)',
                              borderColor: Number(eps) === c.val ? 'rgba(var(--m-accent-rgb), 0.5)' : 'var(--m-border-subtle)',
                              color: Number(eps) === c.val ? 'var(--m-accent-ink)' : 'var(--m-ink-3)',
                            }}
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      id="nl-eps"
                      type="text"
                      value={eps}
                      onChange={(e) => setEps(e.target.value)}
                      placeholder="1e-6"
                      className="apple-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 04 · Начальное приближение x₀ (только для метода касательных, п. 4 ЛР №4) */}
            {mode === 'newton' && (
              <div className="space-y-2.5">
                <div className="m-section-head">
                  <span className="m-label">04 · Начальное x₀ (п. 4)</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'both', label: 'Оба конца (a и b)' },
                    { id: 'a', label: `Левый (x₀ = ${a})` },
                    { id: 'b', label: `Правый (x₀ = ${b})` },
                    { id: 'custom', label: 'Своё x₀' },
                  ].map((opt) => {
                    const active = startMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStartMode(opt.id)}
                        className="rounded-xl px-2.5 py-1.5 text-xs font-medium border cursor-pointer transition-all truncate"
                        style={
                          active
                            ? {
                                background: 'var(--m-raised)',
                                borderColor: 'rgba(var(--m-accent-rgb), 0.55)',
                                color: 'var(--m-accent-ink)',
                                boxShadow: 'var(--m-shadow-raised)',
                              }
                            : {
                                backgroundColor: 'var(--m-well)',
                                borderColor: 'var(--m-border-subtle)',
                                color: 'var(--m-ink-2)',
                              }
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {startMode === 'custom' && (
                  <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--apple-text-secondary)' }} htmlFor="nl-custom-x0">
                      Значение x₀
                    </label>
                    <input
                      id="nl-custom-x0"
                      type="number"
                      step="any"
                      value={customX0}
                      onChange={(e) => setCustomX0(e.target.value)}
                      className="apple-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            </div>
            <div className="m-scroll-blur-bottom" aria-hidden="true" />
            </div>

            {/* Закреплённый нижний футер со статусом и кнопками расчёта (всегда доступен без прокрутки всей страницы) */}
            <div
              className="px-5 sm:px-6 py-3.5 border-t space-y-2.5 shrink-0"
              style={{ borderColor: 'var(--apple-border)' }}
            >
              {/* Постоянный блок статуса фиксированной высоты (как в СЛАУ / ОДУ) */}
              <div
                className={`min-h-[2.5rem] px-3 py-1.5 rounded-xl text-xs flex items-center justify-between gap-2 border overflow-hidden ${
                  error ? 'bg-red-500/10 border-red-500/25 text-red-500' : ''
                }`}
                style={
                  error
                    ? undefined
                    : {
                        backgroundColor: 'var(--apple-well)',
                        borderColor: 'var(--apple-border)',
                        color: 'var(--apple-text-secondary)',
                      }
                }
                title={error || ''}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: error ? '#ef4444' : 'var(--apple-green)' }}
                  />
                  <span className={error ? 'line-clamp-2' : 'truncate'}>
                    {error ? error : `Готово • ${MODE_LABELS[mode]}`}
                  </span>
                </span>
                {error && mode !== 'isolate' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('isolate');
                      runCalculation({ mode: 'isolate' });
                    }}
                    className="underline font-medium shrink-0 cursor-pointer"
                  >
                    Найти [a; b]
                  </button>
                )}
              </div>

              {/* Кнопки действий */}
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runCalculation()}
                  className="apple-btn-primary w-full py-2.5 px-4 text-sm cursor-pointer disabled:opacity-50"
                >
                  {loading
                    ? 'Вычисление…'
                    : mode === 'isolate'
                    ? 'Найти интервалы изоляции'
                    : mode === 'compare'
                    ? 'Сравнить все 3 метода'
                    : 'Вычислить корень'}
                </button>

                {mode !== 'isolate' && (
                  <div className={`grid gap-2 ${mode !== 'compare' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {mode !== 'compare' && (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => {
                          setMode('compare');
                          runCalculation({ mode: 'compare' });
                        }}
                        className="apple-btn-secondary w-full py-2 px-2.5 text-xs cursor-pointer disabled:opacity-50 truncate"
                        title="Сравнить все методы (3 в 1)"
                      >
                        Сравнить (3 в 1)
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setMode('isolate');
                        runCalculation({ mode: 'isolate' });
                      }}
                      className="apple-btn-secondary w-full py-2 px-2.5 text-xs cursor-pointer disabled:opacity-50 truncate"
                      title={`Отделить корни на [${scanA}; ${scanB}]`}
                    >
                      Отделить корни
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        </aside>

        {/* Правая рабочая сцена */}
        <section className="lg:col-span-8 2xl:col-span-9 space-y-5 sm:space-y-6 min-w-0">
          {/* 4 карточки KPI с пульсацией m-kpi-flash при каждом расчёте */}
          <div
            key={`nl-kpi-${calcTick}`}
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4"
          >
            {kpiCards.map((card, idx) => (
              <div
                key={idx}
                className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0"
              >
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 min-w-0">
                    {card.primary && <span className="m-led" />}
                    <span className="m-label truncate">{card.label}</span>
                  </span>
                  <span className="m-kbd shrink-0">{card.kbd}</span>
                </div>
                <div className="mt-2.5">
                  <div
                    className={`font-mono font-semibold tabular-nums tracking-tight truncate ${
                      card.monoSm ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
                    }`}
                    style={{ color: card.primary ? 'var(--m-accent-ink)' : 'var(--m-ink)' }}
                  >
                    {card.value}
                  </div>
                  <div
                    className="text-xs font-mono mt-1 truncate"
                    style={{ color: 'var(--m-ink-3)' }}
                    title={card.sub}
                  >
                    {card.sub}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* График y = f(x) с геометрической интерпретацией метода */}
          <NonlinearChart
            theme={theme}
            mode={mode}
            func={func}
            a={a}
            b={b}
            scanA={scanA}
            scanB={scanB}
            data={activeData}
            newtonTrack={newtonChartTrack}
            inspectStep={effectiveInspectStep}
            onSelectInterval={
              mode === 'isolate' ? (iv) => handleUseIntervalInSolver(iv, 'newton') : null
            }
          />

          {/* Панель пошагового просмотра итераций на графике (для Ньютона, Дихотомии и Хорд) */}
          {maxInspectSteps > 1 && (mode === 'newton' || mode === 'bisection' || mode === 'chord') && (
            <div className="apple-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-[260px]">
                <span className="m-label shrink-0">Шаг на графике</span>
                <input
                  type="range"
                  min={1}
                  max={maxInspectSteps}
                  value={effectiveInspectStep ?? maxInspectSteps}
                  onChange={(e) => setInspectStep(Number(e.target.value))}
                  className="apple-range flex-1 min-w-[70px] w-full"
                />
                <span className="m-kbd tabular-nums shrink-0 min-w-[3.5rem] text-center" style={{ color: 'var(--m-accent-ink)' }}>
                  {effectiveInspectStep ?? maxInspectSteps} / {maxInspectSteps}
                </span>
              </div>

              {mode === 'newton' && newtonData?.runs?.from_a && newtonData?.runs?.from_b && (
                <SlidingSegmented
                  size="sm"
                  ariaLabel="Отображаемые траектории Ньютона"
                  value={newtonChartTrack}
                  onChange={handleNewtonTrackChange}
                  options={[
                    {
                      value: 'both',
                      label: (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center -space-x-0.5">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: trackAColor }} />
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: trackBColor }} />
                          </span>
                          <span>Обе траектории</span>
                        </span>
                      ),
                    },
                    {
                      value: 'from_a',
                      label: (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: trackAColor }} />
                          <span>Только от a</span>
                        </span>
                      ),
                    },
                    {
                      value: 'from_b',
                      label: (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: trackBColor }} />
                          <span>Только от b</span>
                        </span>
                      ),
                    },
                  ]}
                />
              )}
            </div>
          )}

          {/* ================= РЕЖИМ 1: ОТДЕЛЕНИЕ КОРНЕЙ ================= */}
          {mode === 'isolate' && isolateData && (
            <div className="space-y-5">
              {/* Правило знаков Декарта для многочленов */}
              {isolateData.poly_info && (
                <div
                  key={`nl-descartes-${calcTick}`}
                  className="apple-kpi-card m-kpi-flash rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="m-label">
                      Теорема Декарта и оценка границ корней (многочлен степени {isolateData.poly_info.degree})
                    </div>
                    <p className="text-xs sm:text-sm" style={{ color: 'var(--m-ink-2)' }}>
                      Перемен знаков в P(x): <strong>{isolateData.poly_info.positive_sign_changes}</strong> → положительных корней:{' '}
                      <span className="font-mono font-semibold" style={{ color: 'var(--m-accent-ink)' }}>
                        {isolateData.poly_info.positive_roots_possible.join(' или ')}
                      </span>
                      . Перемен знаков в P(−x): <strong>{isolateData.poly_info.negative_sign_changes}</strong> → отрицательных корней:{' '}
                      <span className="font-mono font-semibold" style={{ color: 'var(--m-accent-ink)' }}>
                        {isolateData.poly_info.negative_roots_possible.join(' или ')}
                      </span>
                      .
                    </p>
                  </div>
                  <span className="m-kbd text-xs px-3 py-1.5 shrink-0">
                    Кольцо Коши: |x| ≤ {isolateData.poly_info.cauchy_bound}
                  </span>
                </div>
              )}

              {/* Таблица найденных интервалов изоляции */}
              <section className="apple-card rounded-2xl overflow-hidden">
                <div
                  className="px-5 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3"
                  style={{ borderColor: 'var(--apple-border)' }}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-semibold tracking-tight">
                        Найденные интервалы изоляции [aₖ; bₖ]
                      </h3>
                      <span
                        className="text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-full font-medium"
                        style={{ backgroundColor: 'var(--apple-well)', color: 'var(--apple-text-secondary)' }}
                      >
                        {isolateData.intervals.length}
                      </span>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--apple-text-secondary)' }}>
                      Условия единственности: непрерывность, монотонность и смена знака f(aₖ)·f(bₖ) &lt; 0
                    </p>
                  </div>
                </div>

                {isolateData.intervals.length === 0 ? (
                  <div className="p-8 text-center text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                    На отрезке [{isolateData.scan_a}; {isolateData.scan_b}] с шагом {isolateData.step} смена знака f(x) не обнаружена.
                    Попробуйте расширить диапазон [A; B] или уменьшить шаг h.
                  </div>
                ) : (
                  <div className="overflow-x-auto apple-scroll">
                    <table className="w-full min-w-[46rem] text-xs border-collapse">
                      <thead
                        className="border-b m-glass-thead"
                        style={{ borderColor: 'var(--apple-border)', color: 'var(--apple-text-secondary)' }}
                      >
                        <tr>
                          <th className="px-5 py-3 text-left font-medium">#</th>
                          <th className="px-3.5 py-3 text-left font-medium">Интервал [a; b]</th>
                          <th className="px-3.5 py-3 text-left font-medium">f(a)</th>
                          <th className="px-3.5 py-3 text-left font-medium">f(b)</th>
                          <th className="px-3.5 py-3 text-left font-medium">Монотонность</th>
                          <th className="px-3.5 py-3 text-left font-medium">Фурье</th>
                          <th className="px-3.5 py-3 text-left font-medium">Корень ≈</th>
                          <th className="px-5 py-3 text-right font-medium">Передать в метод</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono tabular-nums">
                        {isolateData.intervals.map((iv) => (
                          <tr key={iv.index} className="border-b last:border-b-0" style={{ borderColor: 'var(--apple-border)' }}>
                            <td className="px-5 py-3 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                              {iv.index}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              [{iv.a}; {iv.b}]
                            </td>
                            <td className="px-3.5 py-3">{iv.fa.toFixed(4)}</td>
                            <td className="px-3.5 py-3">{iv.fb.toFixed(4)}</td>
                            <td className="px-3.5 py-3 font-sans">
                              {iv.is_monotonic ? (
                                <span style={{ color: 'var(--m-ok)' }}>
                                  {iv.monotonicity === 'increasing' ? 'Возрастает ↗' : 'Убывает ↘'}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--m-amber-ink)' }}>Уменьшить шаг</span>
                              )}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              <span className="m-kbd">x₀ = {iv.recommended_x0}</span>
                            </td>
                            <td className="px-3.5 py-3 font-semibold" style={{ color: 'var(--apple-blue)' }}>
                              {fmtNum(iv.approx_root, 6)}
                            </td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex gap-1.5 font-sans">
                                <button
                                  type="button"
                                  onClick={() => handleUseIntervalInSolver(iv, 'newton')}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer border"
                                  style={{
                                    backgroundColor: 'rgba(var(--m-accent-rgb), 0.14)',
                                    borderColor: 'rgba(var(--m-accent-rgb), 0.4)',
                                    color: 'var(--m-accent-ink)',
                                  }}
                                >
                                  Ньютон
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUseIntervalInSolver(iv, 'bisection')}
                                  className="apple-btn-secondary px-2.5 py-1 text-[11px] cursor-pointer"
                                >
                                  Дихотомия
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUseIntervalInSolver(iv, 'chord')}
                                  className="apple-btn-secondary px-2.5 py-1 text-[11px] cursor-pointer"
                                >
                                  Хорды
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ================= РЕЖИМ 2: МЕТОД КАСАТЕЛЬНЫХ (НЬЮТОНА) ================= */}
          {mode === 'newton' && newtonData && (
            <div className="space-y-5">
              {/* Сравнение запусков от a и от b (Часть 1, п. 4.1–4.3) */}
              {newtonData.runs.from_a && newtonData.runs.from_b && (
                <div key={`nl-ab-${calcTick}`} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      key: 'from_a',
                      title: `4.1 Запуск от левого конца (x₀ = a = ${newtonData.a})`,
                      run: newtonData.runs.from_a,
                      color: trackAColor,
                    },
                    {
                      key: 'from_b',
                      title: `4.2 Запуск от правого конца (x₀ = b = ${newtonData.b})`,
                      run: newtonData.runs.from_b,
                      color: trackBColor,
                    },
                  ].map(({ key, title, run, color }) => {
                    const selected = newtonTableTab === key;
                    const isHiddenOnChart = newtonChartTrack !== 'both' && newtonChartTrack !== key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setNewtonTableTab(key);
                          if (newtonChartTrack !== 'both') {
                            handleNewtonTrackChange(key);
                          }
                        }}
                        className="apple-kpi-card m-kpi-flash rounded-2xl p-4 sm:p-5 text-left space-y-2.5 cursor-pointer transition-opacity duration-200"
                        style={{
                          ...(selected
                            ? {
                                boxShadow: '0 0 0 1.5px rgba(var(--m-accent-rgb), 0.55), var(--m-shadow-raised)',
                              }
                            : {}),
                          opacity: isHiddenOnChart ? 0.55 : 1,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-semibold flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                            <span className="truncate">{title}</span>
                          </span>
                          <span
                            className="m-kbd shrink-0"
                            style={{ color: run.converged ? 'var(--m-accent-ink)' : 'var(--m-ember-ink)' }}
                          >
                            {run.iterations_count} итер.
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                          <div>
                            <span style={{ color: 'var(--m-ink-3)' }}>Корень x*: </span>
                            <span className="font-semibold" style={{ color: 'var(--apple-blue)' }}>
                              {fmtNum(run.root, 9)}
                            </span>
                          </div>
                          <div>
                            <span style={{ color: 'var(--m-ink-3)' }}>|f(x*)|: </span>
                            <SciNum value={run.residual} digits={2} />
                          </div>
                          <div>
                            <span style={{ color: 'var(--m-ink-3)' }}>f(x₀)·f″(x₀): </span>
                            <span style={{ color: run.fourier_satisfied ? 'var(--m-ok)' : 'var(--m-amber-ink)' }}>
                              {run.fourier_product.toFixed(3)} ({run.fourier_satisfied ? '> 0 ✓' : '≤ 0'})
                            </span>
                          </div>
                          <div>
                            <span style={{ color: 'var(--m-ink-3)' }}>Выходов за [a; b]: </span>
                            <span style={{ color: run.left_interval_steps > 0 ? 'var(--m-amber-ink)' : 'var(--m-ok)' }}>
                              {run.left_interval_steps}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Детальная таблица итераций Ньютона */}
              {activeNewtonRun && (
                <section className="apple-card rounded-2xl overflow-hidden">
                  <div
                    className="px-5 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3"
                    style={{ borderColor: 'var(--apple-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-base font-semibold tracking-tight truncate">
                          {activeTableTitle}
                        </h3>
                        <span
                          className="text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-full font-medium shrink-0"
                          style={{ backgroundColor: 'var(--apple-well)', color: 'var(--apple-text-secondary)' }}
                        >
                          {activeNewtonRun.iterations.length}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--apple-text-secondary)' }}>
                        xᵢ₊₁ = xᵢ − f(xᵢ) / f′(xᵢ) • {activeNewtonRun.stop_reason}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleExportActiveTable('md')}
                        className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                      >
                        {copiedKey === 'active-table' ? 'Скопировано ✓' : 'Копировать MD'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportActiveTable('csv')}
                        className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                      >
                        CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsActiveTableExpanded(true)}
                        className="apple-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExpandIcon />
                        <span className="hidden sm:inline">На весь экран</span>
                      </button>
                    </div>
                  </div>
                  {renderNewtonTable(false)}
                </section>
              )}
            </div>
          )}

          {/* ================= РЕЖИМ 3: МЕТОД ДИХОТОМИИ ================= */}
          {mode === 'bisection' && bisectionData && (
            <section className="apple-card rounded-2xl overflow-hidden">
              <div
                className="px-5 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3"
                style={{ borderColor: 'var(--apple-border)' }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-semibold tracking-tight">
                      Таблица итераций метода дихотомии
                    </h3>
                    <span
                      className="text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-full font-medium shrink-0"
                      style={{ backgroundColor: 'var(--apple-well)', color: 'var(--apple-text-secondary)' }}
                    >
                      {bisectionData.iterations.length}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--apple-text-secondary)' }}>
                    Финальный отрезок [{fmtNum(bisectionData.final_interval[0], 8)}; {fmtNum(bisectionData.final_interval[1], 8)}] • {bisectionData.stop_reason}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExportActiveTable('md')}
                    className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                  >
                    {copiedKey === 'active-table' ? 'Скопировано ✓' : 'Копировать MD'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportActiveTable('csv')}
                    className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                  >
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsActiveTableExpanded(true)}
                    className="apple-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExpandIcon />
                    <span className="hidden sm:inline">На весь экран</span>
                  </button>
                </div>
              </div>
              {renderBisectionTable(false)}
            </section>
          )}

          {/* ================= РЕЖИМ 4: МЕТОД ХОРД ================= */}
          {mode === 'chord' && chordData && (
            <section className="apple-card rounded-2xl overflow-hidden">
              <div
                className="px-5 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3"
                style={{ borderColor: 'var(--apple-border)' }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-semibold tracking-tight">
                      Таблица итераций метода хорд
                    </h3>
                    <span
                      className="text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-full font-medium shrink-0"
                      style={{ backgroundColor: 'var(--apple-well)', color: 'var(--apple-text-secondary)' }}
                    >
                      {chordData.iterations.length}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--apple-text-secondary)' }}>
                    xᵢ = aᵢ − f(aᵢ)·(bᵢ − aᵢ) / (f(bᵢ) − f(aᵢ)) • {chordData.stop_reason}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExportActiveTable('md')}
                    className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                  >
                    {copiedKey === 'active-table' ? 'Скопировано ✓' : 'Копировать MD'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportActiveTable('csv')}
                    className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                  >
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsActiveTableExpanded(true)}
                    className="apple-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExpandIcon />
                    <span className="hidden sm:inline">На весь экран</span>
                  </button>
                </div>
              </div>
              {renderChordTable(false)}
            </section>
          )}

          {/* ================= РЕЖИМ 5: СРАВНЕНИЕ ВСЕХ МЕТОДОВ ================= */}
          {mode === 'compare' && compareData && (
            <div className="space-y-5">
              <NonlinearConvergenceChart theme={theme} summary={compareData.summary} eps={compareData.eps} />

              <section className="apple-card rounded-2xl overflow-hidden">
                <div
                  className="px-5 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3"
                  style={{ borderColor: 'var(--apple-border)' }}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <div>
                      <h3 className="text-base font-semibold tracking-tight">
                        Сводная таблица сравнения методов ЛР №4
                      </h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--apple-text-secondary)' }}>
                        Уравнение {formatMathFormula(compareData.f_str)} = 0 на [{compareData.a}; {compareData.b}], ε = {compareData.eps}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExportActiveTable('md')}
                      className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                    >
                      {copiedKey === 'active-table' ? 'Скопировано ✓' : 'Копировать MD'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportActiveTable('csv')}
                      className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                    >
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsActiveTableExpanded(true)}
                      className="apple-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExpandIcon />
                      <span className="hidden sm:inline">На весь экран</span>
                    </button>
                  </div>
                </div>
                {renderCompareTable(false)}
              </section>
            </div>
          )}

          {/* ================= ЖУРНАЛ ВЫЧИСЛЕНИЙ СЕССИИ (в точном стиле ResultsTable.jsx) ================= */}
          <section className="apple-card rounded-2xl overflow-hidden">
            <div
              className="px-5 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3"
              style={{ borderColor: 'var(--apple-border)' }}
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-semibold tracking-tight">
                    Журнал вычислений
                  </h3>
                  <span
                    className="text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-full font-medium"
                    style={{ backgroundColor: 'var(--apple-well)', color: 'var(--apple-text-secondary)' }}
                  >
                    {history.length}
                  </span>
                </div>

                <div
                  className="hidden sm:flex items-center gap-3 text-xs pl-2 border-l"
                  style={{ borderColor: 'var(--apple-border)', color: 'var(--apple-text-secondary)' }}
                >
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--apple-blue)' }} />
                    Лучший
                  </span>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--apple-amber)' }} />
                    Средний
                  </span>
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--apple-red)' }} />
                    Худший
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={() => handleExportHistory('md')}
                  className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer disabled:opacity-40"
                >
                  {copiedKey === 'history' ? 'Скопировано ✓' : 'Копировать MD'}
                </button>
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={() => handleExportHistory('csv')}
                  className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer disabled:opacity-40"
                >
                  CSV
                </button>
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={() => setIsJournalExpanded(true)}
                  className="apple-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <ExpandIcon />
                  <span className="hidden sm:inline">На весь экран</span>
                </button>
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={() => setHistory([])}
                  className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer disabled:opacity-40"
                >
                  Очистить
                </button>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs" style={{ color: 'var(--apple-text-secondary)' }}>
                Выполните расчёт, чтобы добавить результаты в журнал вычислений
              </div>
            ) : (
              renderJournalTable(false)
            )}
          </section>
        </section>
      </main>

      {/* Полноэкранная модалка активной таблицы итераций / сравнения */}
      {isActiveTableExpanded &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 lg:p-10"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsActiveTableExpanded(false);
            }}
          >
            <div className="apple-kpi-card rounded-2xl w-full max-w-[1400px] h-[84vh] flex flex-col overflow-hidden">
              <div
                className="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
                style={{ borderColor: 'var(--apple-border)' }}
              >
                <h3 className="text-base sm:text-lg font-semibold tracking-tight truncate">{activeTableTitle}</h3>
                <button
                  type="button"
                  onClick={() => setIsActiveTableExpanded(false)}
                  className="apple-btn-primary px-4 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <span>Закрыть</span>
                  <span className="font-mono opacity-80">Esc</span>
                </button>
              </div>
              {mode === 'newton'
                ? renderNewtonTable(true)
                : mode === 'bisection'
                ? renderBisectionTable(true)
                : mode === 'chord'
                ? renderChordTable(true)
                : renderCompareTable(true)}
            </div>
          </div>,
          document.body
        )}

      {/* Полноэкранная модалка журнала вычислений */}
      {isJournalExpanded &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 lg:p-10"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsJournalExpanded(false);
            }}
          >
            <div className="apple-kpi-card rounded-2xl w-full max-w-[1400px] h-[84vh] flex flex-col overflow-hidden">
              <div
                className="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
                style={{ borderColor: 'var(--apple-border)' }}
              >
                <h3 className="text-base sm:text-lg font-semibold tracking-tight">
                  Журнал вычислений — Нелинейные уравнения ({history.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setIsJournalExpanded(false)}
                  className="apple-btn-primary px-4 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <span>Закрыть</span>
                  <span className="font-mono opacity-80">Esc</span>
                </button>
              </div>
              {renderJournalTable(true)}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
