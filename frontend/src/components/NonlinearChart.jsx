import React, { useMemo, useState } from 'react';
import { createMathEvaluator, formatMathFormula } from '../api';
import SlidingSegmented from './SlidingSegmented';

function normalizeForClientEval(funcStr) {
  if (!funcStr || !String(funcStr).trim()) return '';
  const raw = String(funcStr).trim();
  if (raw.includes('=')) {
    const parts = raw.split('=');
    if (parts.length === 2) {
      const lhs = parts[0].trim();
      const rhs = parts[1].trim();
      if (!rhs || rhs === '0' || rhs === '0.0') return lhs;
      return `(${lhs}) - (${rhs})`;
    }
  }
  return raw;
}

const SUP_MAP = {
  '-': '⁻',
  0: '⁰',
  1: '¹',
  2: '²',
  3: '³',
  4: '⁴',
  5: '⁵',
  6: '⁶',
  7: '⁷',
  8: '⁸',
  9: '⁹',
};
const toSup = (n) =>
  String(n)
    .split('')
    .map((ch) => SUP_MAP[ch] ?? ch)
    .join('');

const SUB_MAP = {
  0: '₀',
  1: '₁',
  2: '₂',
  3: '₃',
  4: '₄',
  5: '₅',
  6: '₆',
  7: '₇',
  8: '₈',
  9: '₉',
};
const toSub = (n) =>
  String(n)
    .split('')
    .map((ch) => SUB_MAP[ch] ?? ch)
    .join('');

const fmtAxis = (v) => {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) < 1e-12) return '0';
  if (Math.abs(v) >= 1000 || Math.abs(v) < 0.005) return v.toExponential(1);
  return Number(v.toFixed(3)).toString();
};

export function NonlinearConvergenceChart({ theme = 'dark', summary = [], eps = 1e-6 }) {
  const [hoverIter, setHoverIter] = useState(null);
  const isDark = theme === 'dark';
  const width = 860;
  const height = 275;
  const margin = { top: 34, right: 32, bottom: 38, left: 62 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const chart = useMemo(() => {
    const seriesColors = {
      newton_a: isDark ? '#38BDF8' : '#0284C7',
      newton_b: isDark ? '#FB7185' : '#E11D48',
      chord: 'var(--m-accent-ink)',
      bisection: isDark ? '#C084FC' : '#7E22CE',
    };
    const activeSeries = (summary || []).filter(
      (s) => Array.isArray(s.convergence_series) && s.convergence_series.length > 0
    );
    if (activeSeries.length === 0) return null;

    let maxIter = 1;
    let minLog = Math.log10(Math.max(eps || 1e-6, 1e-16)) - 1;
    let maxLog = 0.5;

    const prepared = activeSeries.map((s) => {
      const pts = s.convergence_series.map((p) => {
        if (p.iter > maxIter) maxIter = p.iter;
        const rawErr = Math.max(Number(p.error) || 1e-16, 1e-16);
        const logErr = Math.max(-16, Math.log10(rawErr));
        if (logErr < minLog) minLog = logErr;
        if (logErr > maxLog) maxLog = logErr;
        return { iter: p.iter, logErr, rawErr };
      });
      return {
        id: s.id,
        label: s.short_name,
        color: seriesColors[s.id] || 'var(--m-accent-ink)',
        pts,
      };
    });

    minLog = Math.floor(Math.max(-16, minLog - 0.5));
    maxLog = Math.ceil(maxLog + 0.5);
    const iterSpan = Math.max(maxIter - 1, 1);

    const toX = (it) => margin.left + ((it - 1) / iterSpan) * plotW;
    const toY = (lv) => margin.top + plotH - ((lv - minLog) / (maxLog - minLog || 1)) * plotH;

    const yTicks = [];
    const stepY = Math.max(1, Math.ceil((maxLog - minLog) / 6));
    for (let v = minLog; v <= maxLog; v += stepY) {
      yTicks.push(v);
    }

    const xTicks = [];
    const stepX = Math.max(1, Math.ceil(maxIter / 10));
    for (let i = 1; i <= maxIter; i += stepX) {
      xTicks.push(i);
    }
    if (xTicks[xTicks.length - 1] !== maxIter) xTicks.push(maxIter);

    return {
      prepared,
      maxIter,
      toX,
      toY,
      yTicks,
      xTicks,
      epsLog: Math.log10(Math.max(eps || 1e-6, 1e-16)),
      minLog,
      maxLog,
    };
  }, [summary, eps, isDark, plotW, plotH, margin.left, margin.top]);

  if (!chart) return null;

  const gridStroke = isDark ? 'rgba(255,255,255,0.065)' : 'rgba(19,20,22,0.08)';
  const axisText = isDark ? '#858B96' : '#646B74';

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    if (relX < margin.left || relX > width - margin.right) {
      setHoverIter(null);
      return;
    }
    const frac = (relX - margin.left) / plotW;
    const it = Math.max(1, Math.min(chart.maxIter, Math.round(1 + frac * Math.max(chart.maxIter - 1, 1))));
    setHoverIter(it);
  };

  const hoverDetails = hoverIter
    ? chart.prepared
        .map((s) => {
          const found = s.pts.find((p) => p.iter === hoverIter);
          return found ? { id: s.id, label: s.label, color: s.color, err: found.rawErr } : null;
        })
        .filter(Boolean)
    : [];

  return (
    <div className="apple-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="m-ch-tag">CH-07 · LOG₁₀ CONVERGENCE</span>
            <h3 className="text-base font-semibold tracking-tight">Скорость сходимости методов</h3>
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--m-ink-3)' }}>
            Зависимость log₁₀|xᵢ − x*| от номера итерации — квадратичная сходимость Ньютона против линейной дихотомии и хорд
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs sm:text-[13px] font-medium shrink-0 apple-well px-3.5 py-2 rounded-xl">
          {chart.prepared.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              <span style={{ color: 'var(--m-ink)' }}>{s.label}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl overflow-hidden">
        {hoverIter && hoverDetails.length > 0 && (
          <div
            className="pointer-events-none absolute top-2.5 right-3 z-10 px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums flex flex-wrap items-center gap-2.5 border"
            style={{
              backgroundColor: isDark ? 'rgba(18, 20, 23, 0.88)' : 'rgba(255, 255, 255, 0.92)',
              borderColor: 'var(--m-border-strong)',
              color: 'var(--m-ink)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <span style={{ color: 'var(--m-ink-3)' }}>i = {hoverIter}:</span>
            {hoverDetails.map((d) => (
              <span key={d.id} className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                <span>{d.err.toExponential(1)}</span>
              </span>
            ))}
          </div>
        )}
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIter(null)}
        >
          {/* Горизонтальная сетка */}
          {chart.yTicks.map((lv) => {
            const y = chart.toY(lv);
            return (
              <g key={`yl-${lv}`}>
                <line x1={margin.left} y1={y} x2={width - margin.right} y2={y} stroke={gridStroke} strokeWidth="1" />
                <text x={margin.left - 10} y={y + 3.5} textAnchor="end" fontSize="10" fontFamily="var(--m-font-mono)" fill={axisText}>
                  10{toSup(lv)}
                </text>
              </g>
            );
          })}

          {/* Вертикальная сетка */}
          {chart.xTicks.map((it) => {
            const x = chart.toX(it);
            return (
              <g key={`xl-${it}`}>
                <line x1={x} y1={margin.top} x2={x} y2={height - margin.bottom} stroke={gridStroke} strokeWidth="1" />
                <text x={x} y={height - margin.bottom + 16} textAnchor="middle" fontSize="10" fontFamily="var(--m-font-mono)" fill={axisText}>
                  {it}
                </text>
              </g>
            );
          })}

          {/* Порог точности ε */}
          {chart.epsLog >= chart.minLog && chart.epsLog <= chart.maxLog && (
            <g>
              <line
                x1={margin.left}
                y1={chart.toY(chart.epsLog)}
                x2={width - margin.right}
                y2={chart.toY(chart.epsLog)}
                stroke="var(--m-ember)"
                strokeWidth="1.2"
                strokeDasharray="5 4"
                opacity="0.75"
              />
              <text
                x={width - margin.right - 4}
                y={chart.toY(chart.epsLog) - 5}
                textAnchor="end"
                fontSize="10"
                fontFamily="var(--m-font-mono)"
                fill="var(--m-ember-ink)"
              >
                ε = {eps}
              </text>
            </g>
          )}

          {/* Интерактивная вертикаль итерации */}
          {hoverIter !== null && (
            <line
              x1={chart.toX(hoverIter)}
              y1={margin.top}
              x2={chart.toX(hoverIter)}
              y2={height - margin.bottom}
              stroke="rgba(var(--m-accent-rgb), 0.45)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Кривые сходимости */}
          {chart.prepared.map((s) => {
            const d = s.pts
              .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${chart.toX(p.iter).toFixed(2)} ${chart.toY(p.logErr).toFixed(2)}`)
              .join(' ');
            return (
              <g key={s.id}>
                <path d={d} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                {s.pts.map((p) => (
                  <circle
                    key={`${s.id}-${p.iter}`}
                    cx={chart.toX(p.iter)}
                    cy={chart.toY(p.logErr)}
                    r={hoverIter === p.iter ? '4.8' : '3.2'}
                    fill={isDark ? '#121417' : '#FFFFFF'}
                    stroke={s.color}
                    strokeWidth="1.8"
                  />
                ))}
              </g>
            );
          })}

          <text x={width / 2} y={height - 6} textAnchor="middle" fontSize="10" fontFamily="var(--m-font-mono)" fill={axisText}>
            Номер итерации i
          </text>
        </svg>
      </div>
    </div>
  );
}

export default function NonlinearChart({
  theme = 'dark',
  mode = 'newton',
  func = '',
  a,
  b,
  scanA,
  scanB,
  data = null,
  newtonTrack = 'both',
  inspectStep = null,
  onSelectInterval = null,
}) {
  const [hoverX, setHoverX] = useState(null);
  const [zoomMode, setZoomMode] = useState('full'); // 'full' | 'focus'
  const isDark = theme === 'dark';

  const clientEvaluator = useMemo(() => {
    const norm = normalizeForClientEval(func);
    return createMathEvaluator(norm);
  }, [func]);

  const numA = parseFloat(a);
  const numB = parseFloat(b);
  const numScanA = parseFloat(scanA);
  const numScanB = parseFloat(scanB);

  // Проверяем, относятся ли вычисленные данные именно к текущим введённым параметрам
  const isDataFresh = useMemo(() => {
    if (!data) return false;
    if (String(data.func || '').trim() !== String(func || '').trim()) return false;
    if (mode === 'isolate') {
      return (
        Number.isFinite(numScanA) &&
        Number.isFinite(numScanB) &&
        Math.abs(Number(data.scan_a) - numScanA) < 1e-9 &&
        Math.abs(Number(data.scan_b) - numScanB) < 1e-9
      );
    }
    if (!Number.isFinite(numA) || !Number.isFinite(numB)) return false;
    const lo = Math.min(numA, numB);
    const hi = Math.max(numA, numB);
    return Math.abs(Number(data.a) - lo) < 1e-9 && Math.abs(Number(data.b) - hi) < 1e-9;
  }, [data, func, mode, numA, numB, numScanA, numScanB]);

  const effectiveData = isDataFresh ? data : null;
  const canZoomFocus = Boolean(effectiveData && mode !== 'isolate');
  const activeZoom = canZoomFocus ? zoomMode : 'full';

  const width = 860;
  const height = activeZoom === 'focus' ? 440 : 390;
  const margin = { top: 40, right: 32, bottom: 42, left: 62 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  // Цветовая схема, где кривая f(x) и обе траектории гарантированно различимы при любом акценте студии
  const colors = useMemo(
    () => ({
      grid: isDark ? 'rgba(255, 255, 255, 0.065)' : 'rgba(19, 20, 22, 0.075)',
      zeroLine: isDark ? 'rgba(255, 255, 255, 0.30)' : 'rgba(19, 20, 22, 0.30)',
      axisText: isDark ? '#858B96' : '#646B74',
      curve: 'var(--m-accent-ink)',
      trackA: isDark ? '#38BDF8' : '#0284C7',
      trackB: isDark ? '#FB7185' : '#E11D48',
      chord: isDark ? '#38BDF8' : '#0284C7',
      bisect: isDark ? '#C084FC' : '#7E22CE',
      limitStroke: isDark ? 'rgba(242, 243, 245, 0.36)' : 'rgba(19, 20, 22, 0.30)',
      nodeBg: isDark ? '#121417' : '#ffffff',
      labelBg: isDark ? 'rgba(18, 20, 23, 0.88)' : 'rgba(255, 255, 255, 0.92)',
    }),
    [isDark]
  );

  // Вычисляем окно [xMin, xMax] с поддержкой режима «У корня» (Focus Zoom)
  const chartData = useMemo(() => {
    let xMin;
    let xMax;

    if (effectiveData && activeZoom === 'focus') {
      const rootRef =
        effectiveData.exact_root ??
        effectiveData.root ??
        effectiveData.runs?.[effectiveData.primary_key]?.root;

      if (mode === 'bisection' && Array.isArray(effectiveData.iterations) && effectiveData.iterations.length > 0) {
        const idx = inspectStep
          ? Math.min(inspectStep, effectiveData.iterations.length) - 1
          : Math.min(effectiveData.iterations.length - 1, 5);
        const st = effectiveData.iterations[idx];
        const halfW = Math.max((st.b - st.a) * 0.9, 1e-5);
        const mid = 0.5 * (st.a + st.b);
        xMin = mid - halfW;
        xMax = mid + halfW;
      } else if (mode === 'chord' && Array.isArray(effectiveData.iterations) && effectiveData.iterations.length > 0) {
        const idx = inspectStep
          ? Math.min(inspectStep, effectiveData.iterations.length) - 1
          : effectiveData.iterations.length - 1;
        const st = effectiveData.iterations[idx];
        const cx = Number.isFinite(rootRef) ? rootRef : st.x_chord;
        const halfW = Math.max(Math.abs(st.x_chord - cx) * 1.8, (effectiveData.b - effectiveData.a) * 0.04);
        xMin = cx - halfW;
        xMax = cx + halfW;
      } else if (mode === 'newton' && effectiveData.runs) {
        const cx = Number.isFinite(rootRef) ? rootRef : 0.5 * (effectiveData.a + effectiveData.b);
        const intervalLen = Math.max(Math.abs(effectiveData.b - effectiveData.a), 1e-6);
        const visibleRuns = [];
        if (newtonTrack === 'custom' && effectiveData.runs.custom) {
          visibleRuns.push(effectiveData.runs.custom);
        } else {
          if ((newtonTrack === 'both' || newtonTrack === 'from_a') && effectiveData.runs.from_a) {
            visibleRuns.push(effectiveData.runs.from_a);
          }
          if ((newtonTrack === 'both' || newtonTrack === 'from_b') && effectiveData.runs.from_b) {
            visibleRuns.push(effectiveData.runs.from_b);
          }
        }

        const allDists = [];
        const nearbyDists = [];
        visibleRuns.forEach((run) => {
          const iters = run.iterations || [];
          const slice = inspectStep
            ? [iters[Math.min(inspectStep, iters.length) - 1]].filter(Boolean)
            : iters;
          slice.forEach((it) => {
            const candidates = inspectStep ? [it.x_next] : [it.x_next];
            candidates.forEach((xv) => {
              if (!Number.isFinite(xv)) return;
              const d = Math.abs(xv - cx);
              if (d > 1e-6) {
                allDists.push(d);
                if (d <= intervalLen * 0.16) {
                  nearbyDists.push(d);
                }
              }
            });
          });
        });

        let halfW;
        if (inspectStep) {
          const dMax = nearbyDists.length > 0 ? Math.max(...nearbyDists) : allDists.length > 0 ? Math.min(...allDists) : intervalLen * 0.02;
          halfW = Math.min(intervalLen * 0.18, Math.max(dMax * 1.65, intervalLen * 0.004));
        } else if (nearbyDists.length > 0) {
          halfW = Math.min(intervalLen * 0.14, Math.max(Math.max(...nearbyDists) * 1.45, intervalLen * 0.02));
        } else if (allDists.length > 0) {
          halfW = Math.min(intervalLen * 0.14, Math.max(Math.min(...allDists) * 1.3, intervalLen * 0.02));
        } else {
          halfW = intervalLen * 0.04;
        }
        xMin = cx - halfW;
        xMax = cx + halfW;
      } else if (Number.isFinite(rootRef)) {
        const halfW = Math.max((effectiveData.b - effectiveData.a) * 0.05, 0.02);
        xMin = rootRef - halfW;
        xMax = rootRef + halfW;
      }
    }

    let useCustomNewtonRange = false;
    if (xMin === undefined || xMax === undefined) {
      if (mode === 'newton' && effectiveData?.runs && newtonTrack !== 'both' && effectiveData.runs[newtonTrack]) {
        const run = effectiveData.runs[newtonTrack];
        const xs = [effectiveData.a, effectiveData.b];
        if (Number.isFinite(run.x0)) xs.push(run.x0);
        (run.iterations || []).forEach((it) => {
          if (Number.isFinite(it.x_prev)) xs.push(it.x_prev);
          if (Number.isFinite(it.x_next)) xs.push(it.x_next);
        });
        const lo = Math.min(...xs);
        const hi = Math.max(...xs);
        const pad = Math.max((hi - lo) * 0.14, 0.1);
        xMin = lo - pad;
        xMax = hi + pad;
        useCustomNewtonRange = true;
      } else if (effectiveData && Array.isArray(effectiveData.curve) && effectiveData.curve.length >= 2) {
        if (mode === 'isolate') {
          xMin = Number(effectiveData.scan_a);
          xMax = Number(effectiveData.scan_b);
        } else if (Array.isArray(effectiveData.plot_range) && effectiveData.plot_range.length === 2) {
          xMin = Number(effectiveData.plot_range[0]);
          xMax = Number(effectiveData.plot_range[1]);
        } else {
          xMin = Number(effectiveData.curve[0].x);
          xMax = Number(effectiveData.curve[effectiveData.curve.length - 1].x);
        }
      } else if (clientEvaluator) {
        const lo = mode === 'isolate' ? numScanA : numA;
        const hi = mode === 'isolate' ? numScanB : numB;
        const valid = Number.isFinite(lo) && Number.isFinite(hi) && Math.abs(hi - lo) > 1e-9;
        const low = valid ? Math.min(lo, hi) : -2;
        const high = valid ? Math.max(lo, hi) : 2;
        const pad = mode === 'isolate' ? 0 : (high - low) * 0.18;
        xMin = low - pad;
        xMax = high + pad;
      } else {
        return null;
      }
    }

    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMax <= xMin) return null;

    // Для зума или изолированной траектории пересэмплируем кривую через clientEvaluator для идеальной гладкости
    const rawCurve = [];
    if (
      activeZoom === 'full' &&
      !useCustomNewtonRange &&
      effectiveData &&
      Array.isArray(effectiveData.curve) &&
      effectiveData.curve.length >= 2
    ) {
      effectiveData.curve.forEach((p) => {
        if (p && Number.isFinite(p.x)) {
          rawCurve.push({ x: p.x, y: p.y === null || !Number.isFinite(p.y) ? null : p.y });
        }
      });
    } else if (clientEvaluator) {
      const samples = 260;
      for (let i = 0; i <= samples; i++) {
        const xv = xMin + (i / samples) * (xMax - xMin);
        const yv = clientEvaluator(xv);
        rawCurve.push({ x: xv, y: yv !== null && Math.abs(yv) < 1e6 ? yv : null });
      }
    } else if (effectiveData && Array.isArray(effectiveData.curve)) {
      effectiveData.curve.forEach((p) => {
        if (p && Number.isFinite(p.x) && p.x >= xMin && p.x <= xMax) {
          rawCurve.push({ x: p.x, y: p.y === null || !Number.isFinite(p.y) ? null : p.y });
        }
      });
    } else {
      return null;
    }

    const validY = rawCurve.filter((p) => p.y !== null).map((p) => p.y);
    if (validY.length < 2) return null;

    const minY = Math.min(0, ...validY);
    const maxY = Math.max(0, ...validY);
    const ySpan = maxY - minY || 1;
    const yLow = minY - ySpan * 0.14;
    const yHigh = maxY + ySpan * 0.16;

    const toSvgX = (x) => margin.left + ((x - xMin) / (xMax - xMin)) * plotW;
    const toSvgY = (y) => margin.top + plotH - ((y - yLow) / (yHigh - yLow)) * plotH;

    const cmds = [];
    let penDown = false;
    for (const pt of rawCurve) {
      if (pt.y === null) {
        penDown = false;
        continue;
      }
      const sx = toSvgX(pt.x);
      const sy = toSvgY(pt.y);
      if (Number.isFinite(sx) && Number.isFinite(sy)) {
        cmds.push(`${penDown ? 'L' : 'M'} ${sx.toFixed(2)} ${sy.toFixed(2)}`);
        penDown = true;
      } else {
        penDown = false;
      }
    }

    const xTicks = Array.from({ length: 7 }, (_, i) => xMin + (i / 6) * (xMax - xMin));
    const yTicks = Array.from({ length: 6 }, (_, i) => yLow + (i / 5) * (yHigh - yLow));

    return {
      xMin,
      xMax,
      yLow,
      yHigh,
      toSvgX,
      toSvgY,
      zeroY: toSvgY(0),
      zeroX: xMin <= 0 && xMax >= 0 ? toSvgX(0) : null,
      pathD: cmds.join(' '),
      xTicks,
      yTicks,
      rawCurve,
    };
  }, [effectiveData, activeZoom, clientEvaluator, mode, newtonTrack, inspectStep, numA, numB, numScanA, numScanB, plotW, plotH, margin.left, margin.top]);

  const handleMouseMove = (e) => {
    if (!chartData) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    if (relX < margin.left || relX > width - margin.right) {
      setHoverX(null);
      return;
    }
    const worldX = chartData.xMin + ((relX - margin.left) / plotW) * (chartData.xMax - chartData.xMin);
    setHoverX(worldX);
  };

  const hoverPoint = useMemo(() => {
    if (hoverX === null || !chartData) return null;
    let yVal = clientEvaluator ? clientEvaluator(hoverX) : null;
    if (yVal === null && chartData.rawCurve.length > 1) {
      let best = null;
      let bestDist = Infinity;
      for (const p of chartData.rawCurve) {
        if (p.y === null) continue;
        const d = Math.abs(p.x - hoverX);
        if (d < bestDist) {
          bestDist = d;
          best = p.y;
        }
      }
      yVal = best;
    }
    if (yVal === null || !Number.isFinite(yVal)) return null;
    return {
      x: hoverX,
      y: yVal,
      sx: chartData.toSvgX(hoverX),
      sy: Math.max(margin.top, Math.min(height - margin.bottom, chartData.toSvgY(yVal))),
    };
  }, [hoverX, chartData, clientEvaluator, height, margin.top, margin.bottom]);

  const hasInterval = mode !== 'isolate' && Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB;
  const intLo = hasInterval ? Math.min(numA, numB) : null;
  const intHi = hasInterval ? Math.max(numA, numB) : null;

  // Геометрические оверлеи + текстовая расшифровка активного шага
  const { overlays, stepReadouts } = useMemo(() => {
    if (!chartData || !effectiveData) return { overlays: null, stepReadouts: [] };
    const { toSvgX, toSvgY, zeroY } = chartData;
    const clampY = (y) => Math.max(margin.top - 10, Math.min(height - margin.bottom + 10, toSvgY(y)));

    if (mode === 'isolate' && Array.isArray(effectiveData.intervals)) {
      return {
        overlays: {
          type: 'isolate',
          bands: effectiveData.intervals.map((iv) => ({
            ...iv,
            x1: toSvgX(iv.a),
            x2: toSvgX(iv.b),
            rx: toSvgX(iv.approx_root),
          })),
        },
        stepReadouts: [],
      };
    }

    if (mode === 'newton' && effectiveData.runs) {
      const tracks = [];
      const readouts = [];
      const addTrack = (key, color, label) => {
        const run = effectiveData.runs[key];
        if (!run || !Array.isArray(run.iterations) || run.iterations.length === 0) return;
        const limit = inspectStep ? Math.min(inspectStep, run.iterations.length) : run.iterations.length;
        const visibleIters = run.iterations.slice(0, limit);
        const activeIt = visibleIters[visibleIters.length - 1];
        readouts.push({
          key,
          color,
          text: `${label} · Шаг ${activeIt.iter}: x${toSub(activeIt.iter - 1)} = ${activeIt.x_prev.toFixed(4)} → x${toSub(activeIt.iter)} = ${activeIt.x_next.toFixed(6)}${
            !activeIt.in_interval ? ' (вне [a; b])' : ''
          }`,
        });

        // Де-клаттеринг: пропускаем микроскопические шаги < 1.5px, кроме последнего активного шага
        const segs = visibleIters.map((it, idx) => {
          const sxPrev = toSvgX(it.x_prev);
          const syPrev = clampY(it.fx);
          const sxNext = toSvgX(it.x_next);
          const pixelLen = Math.hypot(sxNext - sxPrev, zeroY - syPrev);
          const isCurrent = idx === visibleIters.length - 1;
          return {
            iter: it.iter,
            xPrev: it.x_prev,
            fx: it.fx,
            xNext: it.x_next,
            sxPrev,
            syPrev,
            sxNext,
            pixelLen,
            isCurrent,
            inInterval: it.in_interval,
          };
        });

        // Подбираем подписи точек x₀, x₁, x₂... без наложения на точки и другие подписи
        const labels = [];
        const usedX = [];
        const sxRootVal = toSvgX(run.root);
        const tryPushLabel = (sx, text, above, curveDotY = null) => {
          if (sx < margin.left + 16 || sx > width - margin.right - 16) return;
          if (usedX.some((ux) => Math.abs(ux - sx) < 36)) return;
          usedX.push(sx);
          const nearRoot = Number.isFinite(sxRootVal) && Math.abs(sx - sxRootVal) < 14;
          const baseOffset = nearRoot ? 22 : 18;
          let yCenter = above ? zeroY - baseOffset : zeroY + baseOffset;
          if (curveDotY !== null && Number.isFinite(curveDotY) && Math.abs(curveDotY - yCenter) < 15) {
            yCenter = above ? Math.min(yCenter, curveDotY - 16) : Math.max(yCenter, curveDotY + 16);
          }
          yCenter = Math.max(margin.top + 12, Math.min(height - margin.bottom - 12, yCenter));
          labels.push({ sx, yCenter, text, color });
        };
        if (segs.length > 0) {
          tryPushLabel(segs[0].sxPrev, `x₀`, key === 'from_b', segs[0].syPrev);
          segs.forEach((sg, idx) => {
            if (sg.pixelLen >= 4 || sg.isCurrent) {
              const nextSeg = segs[idx + 1];
              tryPushLabel(sg.sxNext, `x${toSub(sg.iter)}`, key === 'from_b', nextSeg ? nextSeg.syPrev : null);
            }
          });
        }

        tracks.push({
          key,
          color,
          label,
          root: run.root,
          sxRoot: sxRootVal,
          startPt: segs.length > 0 ? { sx: segs[0].sxPrev, sy: segs[0].syPrev } : null,
          segs,
          labels,
        });
      };

      if (newtonTrack === 'custom' && effectiveData.runs.custom) {
        addTrack('custom', colors.trackA, 'От x₀');
      } else {
        if ((newtonTrack === 'both' || newtonTrack === 'from_a') && effectiveData.runs.from_a) {
          addTrack('from_a', colors.trackA, 'От a');
        }
        if ((newtonTrack === 'both' || newtonTrack === 'from_b') && effectiveData.runs.from_b) {
          addTrack('from_b', colors.trackB, 'От b');
        }
      }
      return { overlays: { type: 'newton', tracks, zeroY }, stepReadouts: readouts };
    }

    if (mode === 'bisection' && Array.isArray(effectiveData.iterations) && effectiveData.iterations.length > 0) {
      const limit = inspectStep ? Math.min(inspectStep, effectiveData.iterations.length) : effectiveData.iterations.length;
      const visible = effectiveData.iterations.slice(0, limit);
      const active = visible[visible.length - 1];
      const steps = visible.map((it, idx) => ({
        iter: it.iter,
        sxA: toSvgX(it.a),
        sxB: toSvgX(it.b),
        sxMid: toSvgX(it.x_mid),
        syMid: clampY(it.fx),
        xMid: it.x_mid,
        isCurrent: idx === visible.length - 1,
      }));
      return {
        overlays: {
          type: 'bisection',
          steps,
          activeStep: steps[steps.length - 1],
          sxRoot: toSvgX(effectiveData.root),
          root: effectiveData.root,
          zeroY,
        },
        stepReadouts: [
          {
            key: 'bi',
            color: colors.bisect,
            text: `Шаг ${active.iter}: [${active.a.toFixed(5)}; ${active.b.toFixed(5)}] → середина x${toSub(active.iter)} = ${active.x_mid.toFixed(6)} (длина ${active.interval_len.toExponential(2)})`,
          },
        ],
      };
    }

    if (mode === 'chord' && Array.isArray(effectiveData.iterations) && effectiveData.iterations.length > 0) {
      const limit = inspectStep ? Math.min(inspectStep, effectiveData.iterations.length) : effectiveData.iterations.length;
      const visible = effectiveData.iterations.slice(0, limit);
      const active = visible[visible.length - 1];
      const chords = visible.map((it, idx) => ({
        iter: it.iter,
        sxA: toSvgX(it.a),
        syA: clampY(it.fa),
        sxB: toSvgX(it.b),
        syB: clampY(it.fb),
        sxCross: toSvgX(it.x_chord),
        syCross: clampY(it.fx),
        xChord: it.x_chord,
        isCurrent: idx === visible.length - 1,
      }));
      return {
        overlays: {
          type: 'chord',
          chords,
          sxRoot: toSvgX(effectiveData.root),
          root: effectiveData.root,
          zeroY,
        },
        stepReadouts: [
          {
            key: 'ch',
            color: colors.chord,
            text: `Шаг ${active.iter}: хорда [${active.a.toFixed(4)}; ${active.b.toFixed(4)}] → пересечение x${toSub(active.iter)} = ${active.x_chord.toFixed(6)}`,
          },
        ],
      };
    }

    if (mode === 'compare' && effectiveData.exact_root != null) {
      return {
        overlays: {
          type: 'compare',
          sxRoot: toSvgX(effectiveData.exact_root),
          root: effectiveData.exact_root,
          zeroY,
        },
        stepReadouts: [],
      };
    }

    return { overlays: null, stepReadouts: [] };
  }, [chartData, effectiveData, mode, newtonTrack, inspectStep, colors, height, width, margin.left, margin.right, margin.top, margin.bottom]);

  const channelLabel =
    mode === 'isolate'
      ? 'CH-06 · ROOT ISOLATION'
      : mode === 'newton'
      ? 'CH-06 · TANGENT (NEWTON)'
      : mode === 'bisection'
      ? 'CH-06 · BISECTION'
      : mode === 'chord'
      ? 'CH-06 · CHORD (REGULA FALSI)'
      : 'CH-06 · COMPARE METHODS';

  return (
    <div className="apple-card rounded-2xl p-5 sm:p-6 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="m-ch-tag">{channelLabel}</span>
            <h3 className="text-base font-semibold tracking-tight truncate">
              График y = {formatMathFormula(effectiveData?.f_str || normalizeForClientEval(func) || 'f(x)')}
            </h3>
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--m-ink-3)' }}>
            {mode === 'isolate'
              ? 'Наведите курсор для просмотра f(x) • Нажмите на выделенный интервал, чтобы передать его в решатель'
              : mode === 'newton'
              ? 'Кривая f(x) и касательные из (xᵢ, f(xᵢ)) к оси Ox • Ползунок ниже показывает шаги по очереди'
              : mode === 'bisection'
              ? 'Последовательное сужение отрезка [aᵢ; bᵢ] делением пополам с проверкой знака f(a)·f(x₀) < 0'
              : mode === 'chord'
              ? 'Секущие хорды через концы отрезка (aᵢ, f(aᵢ)) и (bᵢ, f(bᵢ)) до пересечения с осью Ox'
              : 'Положение найденного корня x* на интервале изоляции [a; b]'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
          {mode === 'newton' && (
            <span className="flex items-center gap-3 font-mono whitespace-nowrap" style={{ color: 'var(--m-ink-3)' }}>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full" style={{ backgroundColor: colors.curve }} />
                f(x)
              </span>
              {(newtonTrack === 'both' || newtonTrack === 'from_a' || newtonTrack === 'custom') && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.trackA }} />
                  {newtonTrack === 'custom' ? 'от x₀' : 'от a'}
                </span>
              )}
              {(newtonTrack === 'both' || newtonTrack === 'from_b') && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.trackB }} />
                  от b
                </span>
              )}
            </span>
          )}

          {canZoomFocus && (
            <SlidingSegmented
              size="sm"
              ariaLabel="Масштаб графика"
              value={activeZoom}
              onChange={setZoomMode}
              options={[
                { value: 'full', label: 'Весь отрезок' },
                { value: 'focus', label: 'У корня' },
              ]}
            />
          )}
        </div>
      </div>

      {/* Пояснительная строка текущего шага (фиксированная сетка — не прыгает по высоте) */}
      {stepReadouts.length > 0 && (
        <div
          className={`grid gap-2 text-[11px] font-mono tabular-nums ${
            stepReadouts.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {stepReadouts.map((r) => (
            <div
              key={r.key}
              className="apple-well px-3 py-1.5 rounded-lg flex items-center gap-2 min-w-0"
              style={{ color: 'var(--m-ink-2)' }}
              title={r.text}
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
              <span className="truncate">{r.text}</span>
            </div>
          ))}
        </div>
      )}

      {!chartData ? (
        <div
          className="h-64 rounded-xl flex items-center justify-center text-xs apple-well"
          style={{ color: 'var(--m-ink-3)' }}
        >
          Введите корректное уравнение f(x) = 0 и границы отрезка для построения графика
        </div>
      ) : (
        <div className="apple-canvas m-scope-frame rounded-xl overflow-hidden">
          {/* Плавающий HUD координат при наведении — никогда не сдвигает кнопки и вёрстку */}
          {hoverPoint && (
            <div
              className="pointer-events-none absolute top-2.5 right-3 z-10 px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums border whitespace-nowrap"
              style={{
                backgroundColor: colors.labelBg,
                borderColor: 'var(--m-border-strong)',
                color: 'var(--m-ink)',
                backdropFilter: 'blur(8px)',
              }}
            >
              x = {hoverPoint.x.toFixed(4)} · f(x) = {hoverPoint.y.toFixed(4)}
            </div>
          )}
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto block select-none cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverX(null)}
          >
            <defs>
              <clipPath id="nl-plot-clip">
                <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {/* Сетка и подписи осей */}
            {chartData.yTicks.map((yv, idx) => {
              const sy = chartData.toSvgY(yv);
              return (
                <g key={`gy-${idx}`}>
                  <line x1={margin.left} y1={sy} x2={width - margin.right} y2={sy} stroke={colors.grid} strokeWidth="1" />
                  <text x={margin.left - 8} y={sy + 3.5} textAnchor="end" fontSize="10" fontFamily="var(--m-font-mono)" fill={colors.axisText}>
                    {fmtAxis(yv)}
                  </text>
                </g>
              );
            })}
            {chartData.xTicks.map((xv, idx) => {
              const sx = chartData.toSvgX(xv);
              return (
                <g key={`gx-${idx}`}>
                  <line x1={sx} y1={margin.top} x2={sx} y2={height - margin.bottom} stroke={colors.grid} strokeWidth="1" />
                  <text x={sx} y={height - margin.bottom + 16} textAnchor="middle" fontSize="10" fontFamily="var(--m-font-mono)" fill={colors.axisText}>
                    {fmtAxis(xv)}
                  </text>
                </g>
              );
            })}

            {/* Оси координат y = 0 и x = 0 */}
            <line
              x1={margin.left}
              y1={chartData.zeroY}
              x2={width - margin.right}
              y2={chartData.zeroY}
              stroke={colors.zeroLine}
              strokeWidth="1.4"
            />
            {chartData.zeroX !== null && (
              <line
                x1={chartData.zeroX}
                y1={margin.top}
                x2={chartData.zeroX}
                y2={height - margin.bottom}
                stroke={colors.zeroLine}
                strokeWidth="1"
                strokeDasharray="3 4"
              />
            )}

            {/* Подсветка исходного отрезка [a; b] */}
            {hasInterval && (
              <g clipPath="url(#nl-plot-clip)">
                <rect
                  x={chartData.toSvgX(intLo)}
                  y={margin.top}
                  width={Math.max(1, chartData.toSvgX(intHi) - chartData.toSvgX(intLo))}
                  height={plotH}
                  fill="rgba(var(--m-accent-rgb), 0.045)"
                />
                <line
                  x1={chartData.toSvgX(intLo)}
                  y1={margin.top}
                  x2={chartData.toSvgX(intLo)}
                  y2={height - margin.bottom}
                  stroke={colors.limitStroke}
                  strokeWidth="1.1"
                  strokeDasharray="4 4"
                />
                <line
                  x1={chartData.toSvgX(intHi)}
                  y1={margin.top}
                  x2={chartData.toSvgX(intHi)}
                  y2={height - margin.bottom}
                  stroke={colors.limitStroke}
                  strokeWidth="1.1"
                  strokeDasharray="4 4"
                />
              </g>
            )}

            {/* Подписи границ a и b (если попадают в текущее окно зума) */}
            {hasInterval && (
              <g>
                {intLo >= chartData.xMin && intLo <= chartData.xMax && (
                  <text x={chartData.toSvgX(intLo)} y={margin.top - 10} textAnchor="middle" fontSize="10.5" fontFamily="var(--m-font-mono)" fill={colors.axisText}>
                    a = {fmtAxis(intLo)}
                  </text>
                )}
                {intHi >= chartData.xMin && intHi <= chartData.xMax && (
                  <text x={chartData.toSvgX(intHi)} y={margin.top - 10} textAnchor="middle" fontSize="10.5" fontFamily="var(--m-font-mono)" fill={colors.axisText}>
                    b = {fmtAxis(intHi)}
                  </text>
                )}
              </g>
            )}

            {/* 1. Фоновые зоны (интервалы изоляции / полосы дихотомии) и кривая y = f(x) */}
            <g clipPath="url(#nl-plot-clip)">
              {overlays?.type === 'isolate' &&
                overlays.bands.map((band) => (
                  <g
                    key={`iso-${band.index}`}
                    className={onSelectInterval ? 'cursor-pointer' : ''}
                    onClick={() => onSelectInterval && onSelectInterval(band)}
                  >
                    <rect
                      x={band.x1}
                      y={margin.top}
                      width={Math.max(4, band.x2 - band.x1)}
                      height={plotH}
                      fill="rgba(var(--m-accent-rgb), 0.16)"
                      stroke="rgba(var(--m-accent-rgb), 0.55)"
                      strokeWidth="1"
                    />
                    <text
                      x={band.rx}
                      y={margin.top + 16}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fontFamily="var(--m-font-mono)"
                      fill="var(--m-accent-ink)"
                    >
                      #{band.index}
                    </text>
                  </g>
                ))}

              {overlays?.type === 'bisection' &&
                overlays.steps.map((st) => (
                  <rect
                    key={`bi-rect-${st.iter}`}
                    x={st.sxA}
                    y={margin.top}
                    width={Math.max(1.5, st.sxB - st.sxA)}
                    height={plotH}
                    fill={colors.bisect}
                    opacity={st.isCurrent ? 0.22 : 0.045}
                  />
                ))}

              {/* Основная кривая y = f(x) — рисуется ПОД касательными и хордами, чтобы не перекрывать их */}
              <path
                d={chartData.pathD}
                fill="none"
                stroke={colors.curve}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 2. Поверх кривой: точки корней в режиме «Отделение корней» */}
              {overlays?.type === 'isolate' &&
                overlays.bands.map((band) => (
                  <g
                    key={`iso-pt-${band.index}`}
                    className={onSelectInterval ? 'cursor-pointer' : ''}
                    onClick={() => onSelectInterval && onSelectInterval(band)}
                  >
                    <circle cx={band.rx} cy={chartData.zeroY} r="8" fill="rgba(var(--m-accent-rgb), 0.22)" />
                    <circle cx={band.rx} cy={chartData.zeroY} r="4.2" fill="var(--m-accent)" stroke={colors.nodeBg} strokeWidth="2" />
                  </g>
                ))}

              {/* 3. Поверх кривой: Дихотомия — границы текущего отрезка и середина xₘ */}
              {overlays?.type === 'bisection' && (
                <g>
                  {overlays.steps.map((st) => (
                    <g key={`bi-cut-${st.iter}`}>
                      {st.isCurrent && (
                        <>
                          <line x1={st.sxA} y1={margin.top} x2={st.sxA} y2={height - margin.bottom} stroke={colors.bisect} strokeWidth="1.5" opacity="0.85" />
                          <line x1={st.sxB} y1={margin.top} x2={st.sxB} y2={height - margin.bottom} stroke={colors.bisect} strokeWidth="1.5" opacity="0.85" />
                        </>
                      )}
                      <line
                        x1={st.sxMid}
                        y1={overlays.zeroY}
                        x2={st.sxMid}
                        y2={st.syMid}
                        stroke={colors.bisect}
                        strokeWidth={st.isCurrent ? '2' : '1'}
                        strokeDasharray="3 3"
                        opacity={st.isCurrent ? 0.95 : 0.35}
                      />
                      {st.isCurrent && (
                        <>
                          <circle cx={st.sxMid} cy={st.syMid} r="3.2" fill={colors.nodeBg} stroke={colors.bisect} strokeWidth="1.8" />
                          <circle cx={st.sxMid} cy={overlays.zeroY} r="4.2" fill={colors.bisect} stroke={colors.nodeBg} strokeWidth="1.5" />
                        </>
                      )}
                    </g>
                  ))}
                </g>
              )}

              {/* 4. Поверх кривой: Метод хорд — секущие линии */}
              {overlays?.type === 'chord' &&
                overlays.chords.map((ch) => (
                  <g key={`ch-${ch.iter}`}>
                    <line
                      x1={ch.sxA}
                      y1={ch.syA}
                      x2={ch.sxB}
                      y2={ch.syB}
                      stroke={colors.chord}
                      strokeWidth={ch.isCurrent ? '2.1' : '1.15'}
                      opacity={ch.isCurrent ? 0.95 : 0.32}
                    />
                    <line
                      x1={ch.sxCross}
                      y1={overlays.zeroY}
                      x2={ch.sxCross}
                      y2={ch.syCross}
                      stroke={colors.chord}
                      strokeWidth="1.1"
                      strokeDasharray="3 3"
                      opacity={ch.isCurrent ? 0.85 : 0.25}
                    />
                    {ch.isCurrent ? (
                      <>
                        <circle cx={ch.sxA} cy={ch.syA} r="3.2" fill={colors.nodeBg} stroke={colors.chord} strokeWidth="1.8" />
                        <circle cx={ch.sxB} cy={ch.syB} r="3.2" fill={colors.nodeBg} stroke={colors.chord} strokeWidth="1.8" />
                        <circle cx={ch.sxCross} cy={overlays.zeroY} r="4.2" fill={colors.chord} stroke={colors.nodeBg} strokeWidth="1.5" />
                      </>
                    ) : (
                      <circle cx={ch.sxCross} cy={overlays.zeroY} r="2.2" fill={colors.chord} opacity="0.55" />
                    )}
                  </g>
                ))}

              {/* 5. Поверх кривой: Метод касательных (Ньютона) — контрастные касательные и подписи x₀, x₁... */}
              {overlays?.type === 'newton' &&
                overlays.tracks.map((tr) => (
                  <g key={`tr-${tr.key}`}>
                    {/* Выделение стартовой точки x₀ (вертикаль + свечение) */}
                    {tr.startPt && (
                      <g>
                        <line
                          x1={tr.startPt.sx}
                          y1={overlays.zeroY}
                          x2={tr.startPt.sx}
                          y2={tr.startPt.sy}
                          stroke={colors.nodeBg}
                          strokeWidth="3.6"
                          opacity="0.7"
                        />
                        <line
                          x1={tr.startPt.sx}
                          y1={overlays.zeroY}
                          x2={tr.startPt.sx}
                          y2={tr.startPt.sy}
                          stroke={tr.color}
                          strokeWidth="1.7"
                          strokeDasharray="4 3"
                          opacity="0.95"
                        />
                        <circle cx={tr.startPt.sx} cy={tr.startPt.sy} r="8" fill={tr.color} opacity="0.22" />
                        <circle cx={tr.startPt.sx} cy={overlays.zeroY} r="3.4" fill={tr.color} opacity="0.9" />
                      </g>
                    )}

                    {tr.segs.map((seg, idx) => {
                      if (!seg.isCurrent && seg.pixelLen < 2) return null;
                      const isFeatured = seg.isCurrent || idx === 0;
                      return (
                        <g key={`nt-${tr.key}-${seg.iter}`}>
                          {/* Вертикаль от (xᵢ, 0) до (xᵢ, f(xᵢ)) */}
                          {idx > 0 && (
                            <line
                              x1={seg.sxPrev}
                              y1={overlays.zeroY}
                              x2={seg.sxPrev}
                              y2={seg.syPrev}
                              stroke={tr.color}
                              strokeWidth={seg.isCurrent ? '1.6' : '1.2'}
                              strokeDasharray="3 3"
                              opacity={seg.isCurrent ? 0.95 : 0.65}
                            />
                          )}
                          {/* Контрастная подложка под касательной, чтобы линия не сливалась с f(x) */}
                          <line
                            x1={seg.sxPrev}
                            y1={seg.syPrev}
                            x2={seg.sxNext}
                            y2={overlays.zeroY}
                            stroke={colors.nodeBg}
                            strokeWidth={isFeatured ? '4.4' : '3.4'}
                            strokeLinecap="round"
                            opacity="0.72"
                          />
                          {/* Сама касательная от (xᵢ, f(xᵢ)) до (xᵢ₊₁, 0) */}
                          <line
                            x1={seg.sxPrev}
                            y1={seg.syPrev}
                            x2={seg.sxNext}
                            y2={overlays.zeroY}
                            stroke={tr.color}
                            strokeWidth={isFeatured ? '2.4' : '1.75'}
                            strokeLinecap="round"
                            opacity={isFeatured ? 1 : 0.82}
                          />
                          <circle
                            cx={seg.sxPrev}
                            cy={seg.syPrev}
                            r={isFeatured ? '4' : '3'}
                            fill={colors.nodeBg}
                            stroke={tr.color}
                            strokeWidth="2"
                            opacity={isFeatured ? 1 : 0.88}
                          />
                          <circle
                            cx={seg.sxNext}
                            cy={overlays.zeroY}
                            r={seg.isCurrent ? '4.5' : '3.2'}
                            fill={tr.color}
                            stroke={colors.nodeBg}
                            strokeWidth="1.4"
                            opacity={isFeatured ? 1 : 0.88}
                          />
                        </g>
                      );
                    })}

                  </g>
                ))}

              {/* Маркер найденного корня x* */}
              {(() => {
                const sxRoot =
                  overlays?.type === 'newton'
                    ? overlays.tracks[0]?.sxRoot
                    : overlays?.type === 'bisection' || overlays?.type === 'chord' || overlays?.type === 'compare'
                    ? overlays.sxRoot
                    : null;
                if (sxRoot === null || sxRoot === undefined || !Number.isFinite(sxRoot)) return null;
                return (
                  <g>
                    <circle cx={sxRoot} cy={chartData.zeroY} r="9" fill="rgba(var(--m-accent-rgb), 0.24)" />
                    <circle cx={sxRoot} cy={chartData.zeroY} r="4.5" fill="var(--m-accent)" stroke={colors.nodeBg} strokeWidth="2" />
                  </g>
                );
              })()}

              {/* Верхний слой подписей x₀, x₁, ... с подложкой — всегда поверх всех линий и точек */}
              {overlays?.type === 'newton' &&
                overlays.tracks.map((tr) =>
                  tr.labels.map((lb, idx) => (
                    <g key={`lb-${tr.key}-${idx}`} pointerEvents="none">
                      <rect
                        x={lb.sx - 13}
                        y={lb.yCenter - 8.5}
                        width="26"
                        height="17"
                        rx="4.5"
                        fill={colors.labelBg}
                        stroke={lb.color}
                        strokeOpacity="0.4"
                        strokeWidth="0.9"
                      />
                      <text
                        x={lb.sx}
                        y={lb.yCenter + 3.5}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="var(--m-font-mono)"
                        fill={lb.color}
                      >
                        {lb.text}
                      </text>
                    </g>
                  ))
                )}
            </g>

            {/* Интерактивный визир при наведении */}
            {hoverPoint && (
              <g pointerEvents="none">
                <line
                  x1={hoverPoint.sx}
                  y1={margin.top}
                  x2={hoverPoint.sx}
                  y2={height - margin.bottom}
                  stroke="rgba(var(--m-accent-rgb), 0.45)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={hoverPoint.sx}
                  cy={hoverPoint.sy}
                  r="4.5"
                  fill={colors.nodeBg}
                  stroke="var(--m-accent)"
                  strokeWidth="2"
                />
              </g>
            )}
          </svg>
        </div>
      )}
    </div>
  );
}
