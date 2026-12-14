import React, { useMemo, useState } from 'react';
import { createMathEvaluator } from '../api';
import { SciNum } from './MathDisplay';

const GRID_NS = [4, 8, 16, 32, 64, 128, 256, 512];

const SERIES_META = [
  { id: 'left', name: 'Левые прям.', theory: 'O(h¹)', color: '#F59E0B' },
  { id: 'mid', name: 'Средние прям.', theory: 'O(h²)', color: '#A78BFA' },
  { id: 'trap', name: 'Трапеции', theory: 'O(h²)', color: '#38BDF8' },
  { id: 'simpson', name: 'Симпсон', theory: 'O(h⁴)', color: 'var(--m-accent-ink)' },
];

function integrateFourMethods(fn, low, high, n) {
  const h = (high - low) / n;
  let sumLeft = 0;
  let sumMid = 0;
  let sumTrap = 0.5 * ((fn(low) ?? 0) + (fn(high) ?? 0));
  let sumSimp = (fn(low) ?? 0) + (fn(high) ?? 0);

  for (let i = 0; i < n; i++) {
    const xL = low + i * h;
    const xM = xL + 0.5 * h;
    const fL = fn(xL) ?? 0;
    const fM = fn(xM) ?? 0;
    sumLeft += fL;
    sumMid += fM;
    if (i > 0) {
      sumTrap += fL;
      sumSimp += (i % 2 === 0 ? 2 : 4) * fL;
    }
  }

  return {
    left: sumLeft * h,
    mid: sumMid * h,
    trap: sumTrap * h,
    simpson: (sumSimp * h) / 3,
  };
}

/**
 * Вычисляет эмпирический порядок точности p = −Δlog10(|Δ|) / Δlog10(N)
 * по невырожденному диапазону выше машинного порога (1e-13).
 */
function estimateOrder(points) {
  const valid = points.filter((p) => p.err > 1e-13 && Number.isFinite(p.err));
  if (valid.length < 2) return null;
  const slopes = [];
  for (let i = 1; i < valid.length; i++) {
    const prev = valid[i - 1];
    const cur = valid[i];
    if (cur.err >= prev.err * 0.999) {
      slopes.push(0);
    } else {
      const p = Math.log2(prev.err / cur.err) / Math.log2(cur.n / prev.n);
      if (Number.isFinite(p) && p >= 0 && p <= 8) {
        slopes.push(p);
      }
    }
  }
  if (slopes.length === 0) return null;
  // Берём последние 3 перехода (асимптотический режим)
  const tail = slopes.slice(-3);
  return tail.reduce((s, v) => s + v, 0) / tail.length;
}

/**
 * Лаборатория сходимости: Log-Log график падения ошибки log10(|Δ|) от log10(N)
 * и автоматический расчёт эмпирического порядка точности p для 4 квадратур.
 */
export default function ConvergenceLab({
  mode = 'bolide', // 'bolide' | 'catenary' | 'custom'
  bolideData,
  catA,
  catB,
  customFunc,
  customA,
  customB,
  customExact,
  theme = 'dark',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const analysis = useMemo(() => {
    let fn;
    let low;
    let high;
    let exactVal;
    let additiveOffset = 0;
    let subtitle;

    if (mode === 'bolide' && bolideData?.params && bolideData?.exact) {
      const { u0, k_hours: kH, phi1_rad: phi1, strategy, cutoff_rel: delta } = bolideData.params;
      exactVal = bolideData.exact.hours;
      const tAn = bolideData.exact.analytical_part_hours || 0;

      if (strategy === 'regularization_1') {
        low = u0;
        high = 1;
        additiveOffset = tAn;
        fn = (u) => {
          if (u >= 1) return 0;
          const om = Math.max(0, 1 - u);
          const su = Math.sqrt(Math.max(0, u));
          return -kH * (Math.pow(om, 1.5) / (2 * Math.pow(1 + su, 2)));
        };
        subtitle = 'Регуляризация 1-го порядка (Тейлор φ₁)';
      } else if (strategy === 'regularization_0') {
        low = u0;
        high = 1;
        additiveOffset = tAn;
        fn = (u) => {
          if (u >= 1) return 0;
          const om = Math.max(0, 1 - u);
          const su = Math.sqrt(Math.max(0, u));
          return -kH * (Math.sqrt(om) / (1 + su));
        };
        subtitle = 'Регуляризация 0-го порядка (φ₀ = √R)';
      } else if (strategy === 'cutoff') {
        const d = Number(delta) || 1e-4;
        low = u0;
        high = Math.max(u0 + 1e-6, 1 - d);
        additiveOffset = 0;
        fn = (u) => kH * Math.sqrt(Math.max(0, u) / Math.max(1e-12, 1 - u));
        subtitle = `Отсечение особенности (δ = ${d})`;
      } else {
        low = phi1;
        high = Math.PI / 2;
        additiveOffset = 0;
        fn = (phi) => kH * 2 * Math.pow(Math.sin(phi), 2);
        subtitle = 'Тригонометрическая замена r = R·sin²φ';
      }
    } else if (mode === 'catenary') {
      const a = Math.max(0.05, Number(catA) || 1);
      const b = Math.max(0.05, Number(catB) || 1);
      low = 0;
      high = b;
      exactVal = ((Math.PI * a * a) / 4) * (2 * b + a * Math.sinh((2 * b) / a));
      fn = (x) => Math.PI * Math.pow(a * Math.cosh(x / a), 2);
      subtitle = `Цепная линия (a = ${a}, b = ${b})`;
    } else if (mode === 'custom') {
      const evalFn = createMathEvaluator(customFunc);
      const aNum = parseFloat(customA);
      const bNum = parseFloat(customB);
      if (!evalFn || !Number.isFinite(aNum) || !Number.isFinite(bNum) || Math.abs(bNum - aNum) < 1e-9) {
        return null;
      }
      fn = evalFn;
      low = aNum;
      high = bNum;
      const parsedExact = parseFloat(customExact);
      if (Number.isFinite(parsedExact)) {
        exactVal = parsedExact;
      } else {
        // Высокоточный эталон Симпсона на 2048 шагах, если SymPy ещё не запускался
        exactVal = integrateFourMethods(fn, low, high, 2048).simpson;
      }
      subtitle = `f(x) = ${customFunc} на [${aNum}; ${bNum}]`;
    } else {
      return null;
    }

    const series = {
      left: [],
      mid: [],
      trap: [],
      simpson: [],
    };

    for (const n of GRID_NS) {
      const res = integrateFourMethods(fn, low, high, n);
      for (const key of ['left', 'mid', 'trap', 'simpson']) {
        const val = additiveOffset + res[key];
        const err = Math.max(1e-15, Math.abs(val - exactVal));
        series[key].push({ n, err, logN: Math.log10(n), logE: Math.log10(err) });
      }
    }

    const orders = {
      left: estimateOrder(series.left),
      mid: estimateOrder(series.mid),
      trap: estimateOrder(series.trap),
      simpson: estimateOrder(series.simpson),
    };

    const allLogE = Object.values(series)
      .flat()
      .map((p) => p.logE)
      .filter(Number.isFinite);

    const maxLogE = Math.ceil(Math.max(...allLogE, -1));
    const minLogE = Math.max(-15, Math.floor(Math.min(...allLogE, -6)));

    return { series, orders, minLogE, maxLogE, subtitle };
  }, [mode, bolideData, catA, catB, customFunc, customA, customB, customExact]);

  if (!analysis) return null;

  const W = 760;
  const H = 250;
  const padL = 62;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const minLogN = Math.log10(GRID_NS[0]);
  const maxLogN = Math.log10(GRID_NS[GRID_NS.length - 1]);
  const mapX = (logN) => padL + ((logN - minLogN) / (maxLogN - minLogN || 1)) * innerW;
  const mapY = (logE) =>
    padT + innerH - ((logE - analysis.minLogE) / (analysis.maxLogE - analysis.minLogE || 1)) * innerH;

  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(19,20,22,0.075)';
  const axisText = isDark ? '#858B96' : '#646B74';

  const ySpanInt = Math.max(1, analysis.maxLogE - analysis.minLogE);
  const yStep = ySpanInt > 10 ? 3 : ySpanInt > 6 ? 2 : 1;
  const yTicks = [];
  for (let e = analysis.maxLogE; e >= analysis.minLogE; e -= yStep) {
    yTicks.push(e);
  }
  if (yTicks[yTicks.length - 1] !== analysis.minLogE) {
    yTicks.push(analysis.minLogE);
  }

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const t = Math.max(0, Math.min(1, (relX - padL) / innerW));
    const idx = Math.round(t * (GRID_NS.length - 1));
    setHoverIdx(idx);
  };

  const hoveredN = hoverIdx != null ? GRID_NS[hoverIdx] : null;

  return (
    <section className="apple-card rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="m-ch-tag">CH-05 · LOG-LOG CONVERGENCE</span>
            <h3 className="text-sm sm:text-base font-semibold tracking-tight">
              Лаборатория сходимости (порядок точности p)
            </h3>
          </div>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
            {analysis.subtitle} · Зависимость log₁₀|Δ| от числа разбиений N ∈ [4; 512]
          </p>
        </div>

        {/* Эмпирические порядки сходимости p для каждого метода */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SERIES_META.map((m) => {
            const pVal = analysis.orders[m.id];
            return (
              <span
                key={m.id}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-mono border whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--m-well)',
                  borderColor: 'var(--m-border-subtle)',
                  color: 'var(--m-ink-2)',
                }}
                title={`${m.name} (теория ${m.theory})`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                <span>{m.name}:</span>
                <span className="font-semibold" style={{ color: m.color }}>
                  p ≈ {pVal != null ? pVal.toFixed(2) : '—'}
                </span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Интерактивный SVG Log-Log график */}
      <div className="apple-canvas m-scope-frame rounded-xl relative overflow-hidden">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block cursor-crosshair select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Горизонтальная логарифмическая сетка по степеням 10 */}
          {yTicks.map((exp) => {
            const y = mapY(exp);
            return (
              <g key={exp}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={gridStroke} strokeDasharray="3 3" />
                <line x1={padL - 4} y1={y} x2={padL} y2={y} stroke={axisText} strokeOpacity="0.55" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill={axisText} className="font-mono">
                  10
                  <tspan dy="-3.8" fontSize="7.5">
                    {exp < 0 ? `−${Math.abs(exp)}` : exp}
                  </tspan>
                </text>
              </g>
            );
          })}

          {/* Вертикальная логарифмическая сетка по N */}
          {GRID_NS.map((nVal, idx) => {
            const x = mapX(Math.log10(nVal));
            return (
              <g key={nVal}>
                <line x1={x} y1={padT} x2={x} y2={H - padB} stroke={gridStroke} />
                <line x1={x} y1={H - padB} x2={x} y2={H - padB + 5} stroke={axisText} strokeOpacity="0.6" />
                <text
                  x={x}
                  y={H - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill={hoverIdx === idx ? 'var(--m-accent-ink)' : axisText}
                  fontWeight={hoverIdx === idx ? '700' : '400'}
                  className="font-mono"
                >
                  {nVal}
                </text>
              </g>
            );
          })}

          {/* Приборная рамка осей */}
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke={axisText} strokeOpacity="0.3" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke={axisText} strokeOpacity="0.3" />
          <text x={padL + 8} y={padT + 11} fontSize="9.5" fill={axisText} fillOpacity="0.72" className="font-mono">
            |Δ(N)| (log₁₀)
          </text>
          <text x={W - padR - 4} y={H - padB - 6} textAnchor="end" fontSize="9.5" fill={axisText} fillOpacity="0.72" className="font-mono">
            разбиений N (log₂) →
          </text>

          {/* Вертикальный курсор выбранного N */}
          {hoverIdx != null && (
            <line
              x1={mapX(Math.log10(hoveredN))}
              y1={padT}
              x2={mapX(Math.log10(hoveredN))}
              y2={H - padB}
              stroke="var(--m-accent)"
              strokeWidth="1.1"
              strokeDasharray="3 3"
              strokeOpacity="0.65"
            />
          )}

          {/* 4 кривые сходимости */}
          {SERIES_META.map((m) => {
            const pts = analysis.series[m.id];
            const pathD = pts
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.logN).toFixed(2)} ${mapY(p.logE).toFixed(2)}`)
              .join(' ');
            const isPrimary = m.id === 'simpson';
            return (
              <g key={m.id}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={m.color}
                  strokeWidth={isPrimary ? '2.4' : '1.7'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeOpacity={isPrimary ? '1' : '0.88'}
                />
                {pts.map((p, i) => (
                  <circle
                    key={p.n}
                    cx={mapX(p.logN)}
                    cy={mapY(p.logE)}
                    r={hoverIdx === i ? 4.8 : isPrimary ? 3 : 2.3}
                    fill={m.color}
                    stroke={isDark ? '#111316' : '#ffffff'}
                    strokeWidth={hoverIdx === i ? '1.6' : '1'}
                  />
                ))}
              </g>
            );
          })}
        </svg>

        {/* Живой HUD сравнения всех 4 методов при наведении на N */}
        {hoverIdx != null && (
          <div
            className="pointer-events-none absolute top-2.5 right-3 rounded-xl px-3 py-2 text-[11px] font-mono tabular-nums space-y-1 border"
            style={{
              backgroundColor: isDark ? 'rgba(17, 19, 22, 0.92)' : 'rgba(255, 255, 255, 0.94)',
              borderColor: 'var(--m-border-strong)',
              backdropFilter: 'blur(10px)',
            }}
          >
            <div className="font-semibold pb-0.5 border-b" style={{ borderColor: 'var(--m-border-subtle)', color: 'var(--m-accent-ink)' }}>
              Сетка N = {hoveredN}
            </div>
            {SERIES_META.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5" style={{ color: 'var(--m-ink-2)' }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: m.color }} />
                  {m.name}
                </span>
                <span className="font-semibold">
                  <SciNum value={analysis.series[m.id][hoverIdx].err} digits={2} />
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
