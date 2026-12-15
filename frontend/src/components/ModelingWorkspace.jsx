import React, { useState, useEffect, useCallback } from 'react';
import {
  solveModelingBolide,
  solveModelingCatenary,
  getStatusMeta,
  computeStatusMap,
  exportRowsToCsv,
  copyMarkdownTable,
} from '../api';
import {
  Frac,
  Integral,
  Sqrt,
  Delim,
  V,
  Op,
  Sym,
  SciNum,
  FormulaBox,
} from './MathDisplay';
import SlidingSegmented from './SlidingSegmented';
import BolideFlightSim from './BolideFlightSim';
import Catenary3DViewer from './Catenary3DViewer';
import ConvergenceLab from './ConvergenceLab';
import { useViewportSidebarMaxHeight } from '../utils/useViewportSidebarMaxHeight';

const BOLIDE_STRATEGIES = [
  {
    id: 'regularization_1',
    name: 'Регуляризация 1-го пор.',
    badge: 'Тейлор φ₁',
    renderDesc: () => (
      <span>
        <Sym base="φ" sub="1" uprightBase />(<V>r</V>) = <V>f</V>(<V>R</V>) + <V>f</V>′(<V>R</V>)(<V>r</V> − <V>R</V>),{' '}
        <Sym base="g" sub="1" />(<V>R</V>) = <Sym base="g" sub="1" sup="′" />(<V>R</V>) = 0
      </span>
    ),
  },
  {
    id: 'regularization_0',
    name: 'Регуляризация 0-го пор.',
    badge: 'φ₀ = √R',
    renderDesc: () => (
      <span>
        <Sym base="φ" sub="0" uprightBase />(<V>u</V>) = 1,{' '}
        <Sym base="g" sub="0" />(<V>u</V>) = −√(1 − <V>u</V>) / (1 + √<V>u</V>)
      </span>
    ),
  },
  {
    id: 'cutoff',
    name: 'Отсечение особенности',
    badge: 'R·(1 − δ)',
    renderDesc: () => (
      <span>
        Усечение верхнего предела до <V>R</V>·(1 − δ)
      </span>
    ),
  },
  {
    id: 'substitution',
    name: 'Тригонометрическая замена',
    badge: 'r = R·sin²φ',
    renderDesc: () => (
      <span>
        Замена <V>r</V> = <V>R</V>·<Op>sin</Op>
        <sup>2</sup>φ на [<Sym base="φ" sub="1" uprightBase />; π/2]
      </span>
    ),
  },
];

const CATENARY_PRESETS = [
  { label: 'a = 1, b = 1', a: 1, b: 1 },
  { label: 'a = 1, b = 2', a: 1, b: 2 },
  { label: 'a = 2, b = 2', a: 2, b: 2 },
  { label: 'a = 0.5, b = 1', a: 0.5, b: 1 },
];

function BolideChart({ plotPoints, strategy, rKm, theme }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [showSingularity, setShowSingularity] = useState(false);

  if (!plotPoints || plotPoints.length < 2) return null;
  const W = 720;
  const H = 235;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 32;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const canOverlaySingularity = strategy === 'regularization_1' || strategy === 'regularization_0';
  const overlayOn = canOverlaySingularity && showSingularity;

  const xs = plotPoints.map((p) => p.x);
  const ys = plotPoints.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);

  const rawCap = 160;
  const yPool = overlayOn
    ? [...ys, ...plotPoints.map((p) => Math.min(p.y_raw, rawCap)), 0]
    : [...ys, 0];
  const rawMinY = Math.min(...yPool);
  const rawMaxY = Math.max(...yPool);
  const spanY = rawMaxY - rawMinY || 1;
  const minY = rawMinY - spanY * 0.08;
  const maxY = rawMaxY + spanY * 0.08;

  const mapX = (x) => padL + ((x - minX) / (maxX - minX || 1)) * innerW;
  const mapY = (y) => padT + innerH - ((y - minY) / (maxY - minY || 1)) * innerH;

  const pathD = plotPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(2)} ${mapY(p.y).toFixed(2)}`)
    .join(' ');
  const yZero = mapY(0);
  const areaD = `${pathD} L ${mapX(maxX).toFixed(2)} ${yZero.toFixed(2)} L ${mapX(minX).toFixed(2)} ${yZero.toFixed(2)} Z`;

  const singularD = overlayOn
    ? plotPoints
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(p.u_raw).toFixed(2)} ${mapY(Math.min(p.y_raw, rawCap)).toFixed(2)}`)
        .join(' ')
    : '';

  const gridStroke = theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(19,20,22,0.07)';
  const axisText = theme === 'dark' ? '#858B96' : '#646B74';

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const t = Math.max(0, Math.min(1, (relX - padL) / innerW));
    const idx = Math.round(t * (plotPoints.length - 1));
    setHoverIdx(idx);
  };

  const hovered = hoverIdx != null ? plotPoints[hoverIdx] : null;

  return (
    <div className="apple-canvas m-scope-frame rounded-2xl p-4 h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="m-ch-tag">CH-01 · INTEGRAND</span>
          <span className="text-xs font-medium min-w-0 truncate" style={{ color: 'var(--m-ink-2)' }}>
            {hovered ? (
              <span className="font-mono text-[11px] flex items-center gap-2">
                <span style={{ color: 'var(--m-accent-ink)' }}>
                  {strategy === 'substitution'
                    ? `φ = ${hovered.x.toFixed(4)} рад (${((hovered.x * 180) / Math.PI).toFixed(1)}°)`
                    : `u = ${hovered.x.toFixed(4)} (r = ${Math.round(hovered.x * (rKm || 384342)).toLocaleString('ru-RU')} км)`}
                </span>
                <span style={{ color: 'var(--m-ink-3)' }}>•</span>
                <span>f = {hovered.y.toFixed(3)} ч/ед.</span>
              </span>
            ) : (
              <>
                Подынтегральная функция (
                {strategy === 'substitution' ? (
                  <>по φ</>
                ) : (
                  <>
                    по <V>u</V> = <V>r</V>/<V>R</V>
                  </>
                )}
                , ч/ед.)
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {canOverlaySingularity && (
            <button
              type="button"
              onClick={() => setShowSingularity((v) => !v)}
              className="px-2 py-0.5 rounded-lg text-[11px] font-mono border cursor-pointer transition-colors"
              style={
                overlayOn
                  ? {
                      backgroundColor: 'var(--m-ember-soft)',
                      borderColor: 'var(--m-ember)',
                      color: 'var(--m-ember-ink)',
                    }
                  : {
                      backgroundColor: 'var(--m-well)',
                      borderColor: 'var(--m-border-subtle)',
                      color: 'var(--m-ink-3)',
                    }
              }
            >
              {overlayOn ? '− Скрыть особенность' : '+ Показать 1/√(1−u)'}
            </button>
          )}
          <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--m-accent-ink)' }}>
            [{minX.toFixed(4)}; {maxX.toFixed(4)}]
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full max-h-[260px] 2xl:max-h-[300px] h-auto block cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="m-bolide-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--m-accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--m-accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const yPos = padT + t * innerH;
          const val = maxY - t * (maxY - minY);
          return (
            <g key={t}>
              <line x1={padL} y1={yPos} x2={W - padR} y2={yPos} stroke={gridStroke} strokeDasharray="3 3" />
              <line x1={padL - 4} y1={yPos} x2={padL} y2={yPos} stroke={axisText} strokeOpacity="0.55" />
              <text x={padL - 8} y={yPos + 4} textAnchor="end" fontSize="10" fill={axisText} className="font-mono">
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}
        {/* Приборная рамка осей и микро-тики по X */}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke={axisText} strokeOpacity="0.28" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke={axisText} strokeOpacity="0.28" />
        {[0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map((t) => {
          const xPos = padL + t * innerW;
          const major = t * 4 === Math.round(t * 4);
          return (
            <line
              key={`xt-${t}`}
              x1={xPos}
              y1={H - padB}
              x2={xPos}
              y2={H - padB + (major ? 5 : 3)}
              stroke={axisText}
              strokeOpacity={major ? 0.6 : 0.32}
            />
          );
        })}
        <text x={padL + 6} y={padT + 10} fontSize="9" fill={axisText} fillOpacity="0.72" className="font-mono">
          {strategy === 'substitution' ? 'g(φ) · ч/рад' : 'f(u) · ч/ед.'}
        </text>
        <line x1={padL} y1={yZero} x2={W - padR} y2={yZero} stroke={axisText} strokeOpacity="0.45" />
        <path d={areaD} fill="url(#m-bolide-grad)" />
        {overlayOn && (
          <path
            d={singularD}
            fill="none"
            stroke="var(--m-ember)"
            strokeWidth="1.8"
            strokeDasharray="5 4"
            strokeOpacity="0.85"
          />
        )}
        <path d={pathD} fill="none" stroke="var(--m-accent-ink)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={mapX(plotPoints[0].x)} cy={mapY(plotPoints[0].y)} r="3.5" fill="var(--m-accent)" />
        <circle cx={mapX(plotPoints[plotPoints.length - 1].x)} cy={mapY(plotPoints[plotPoints.length - 1].y)} r="3.5" fill="var(--m-accent)" />

        {/* Интерактивное перекрестие (crosshair) */}
        {hovered && (
          <g>
            <line
              x1={mapX(hovered.x)}
              y1={padT}
              x2={mapX(hovered.x)}
              y2={H - padB}
              stroke="var(--m-accent)"
              strokeWidth="1"
              strokeDasharray="3 3"
              strokeOpacity="0.7"
            />
            <line
              x1={padL}
              y1={mapY(hovered.y)}
              x2={W - padR}
              y2={mapY(hovered.y)}
              stroke="var(--m-accent)"
              strokeWidth="1"
              strokeDasharray="3 3"
              strokeOpacity="0.4"
            />
            <circle cx={mapX(hovered.x)} cy={mapY(hovered.y)} r="8" fill="var(--m-accent)" fillOpacity="0.2" />
            <circle
              cx={mapX(hovered.x)}
              cy={mapY(hovered.y)}
              r="4.2"
              fill="var(--m-accent)"
              stroke={theme === 'dark' ? '#111316' : '#ffffff'}
              strokeWidth="1.8"
            />
          </g>
        )}

        <text x={padL} y={H - 8} fontSize="10" fill={axisText} className="font-mono">
          {minX.toFixed(4)}
        </text>
        <text x={padL + innerW / 2} y={H - 8} textAnchor="middle" fontSize="9.5" fill={axisText} fillOpacity="0.75" className="font-mono">
          {strategy === 'substitution' ? 'φ (рад) →' : 'u = r / R →'}
        </text>
        <text x={W - padR} y={H - 8} textAnchor="end" fontSize="10" fill={axisText} className="font-mono">
          {maxX.toFixed(4)}
        </text>
      </svg>
    </div>
  );
}

function CatenarySolidChart({ profilePoints, aParam, bLimit, theme }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!profilePoints || profilePoints.length < 2) return null;
  const W = 720;
  const H = 235;
  const padL = 52;
  const padR = 24;
  const padT = 18;
  const padB = 32;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxY = Math.max(...profilePoints.map((p) => p.y)) * 1.15;
  const minY = -maxY;

  const mapX = (x) => padL + (x / (bLimit || 1)) * innerW;
  const mapY = (y) => padT + innerH - ((y - minY) / (maxY - minY || 1)) * innerH;

  const upperPath = profilePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(2)} ${mapY(p.y).toFixed(2)}`)
    .join(' ');
  const lowerPath = [...profilePoints]
    .reverse()
    .map((p) => `L ${mapX(p.x).toFixed(2)} ${mapY(-p.y).toFixed(2)}`)
    .join(' ');
  const solidPath = `${upperPath} ${lowerPath} Z`;
  const lowerCurve = profilePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(2)} ${mapY(-p.y).toFixed(2)}`)
    .join(' ');

  const gridStroke = theme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(19,20,22,0.07)';
  const axisText = theme === 'dark' ? '#858B96' : '#646B74';
  const yAxis0 = mapY(0);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const t = Math.max(0, Math.min(1, (relX - padL) / innerW));
    setHoverIdx(Math.round(t * (profilePoints.length - 1)));
  };

  const hovered = hoverIdx != null ? profilePoints[hoverIdx] : null;

  return (
    <div className="apple-canvas m-scope-frame rounded-2xl p-4 h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="m-ch-tag">CH-02 · 3D PROFILE</span>
          <span className="text-xs font-medium min-w-0 truncate" style={{ color: 'var(--m-ink-2)' }}>
            {hovered ? (
              <span className="font-mono text-[11px] flex items-center gap-2">
                <span style={{ color: 'var(--m-accent-ink)' }}>x = {hovered.x.toFixed(3)}</span>
                <span>• y(x) = {hovered.y.toFixed(4)}</span>
                <span>• Q(x) = πy² = {hovered.area.toFixed(4)}</span>
              </span>
            ) : (
              <>
                Профиль тела вращения вокруг оси <V>Ox</V>
              </>
            )}
          </span>
        </div>
        <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--m-accent-ink)' }}>
          <V>a</V> = {aParam}, <V>x</V> ∈ [0; {bLimit}]
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full max-h-[260px] 2xl:max-h-[300px] h-auto block cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          {/* Объёмная 3D-подсветка тела вращения со световым бликом */}
          <linearGradient id="m-catenary-vol" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--m-accent)" stopOpacity="0.28" />
            <stop offset="28%" stopColor="#ffffff" stopOpacity={theme === 'dark' ? '0.16' : '0.45'} />
            <stop offset="52%" stopColor="var(--m-accent)" stopOpacity="0.06" />
            <stop offset="82%" stopColor="var(--m-accent)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--m-accent)" stopOpacity="0.32" />
          </linearGradient>
        </defs>
        {[-1, -0.5, 0, 0.5, 1].map((k) => {
          const val = k * (maxY / 1.15);
          const yPos = mapY(val);
          return (
            <g key={k}>
              <line x1={padL} y1={yPos} x2={W - padR} y2={yPos} stroke={gridStroke} strokeDasharray={k === 0 ? undefined : '3 3'} />
              <line x1={padL - 4} y1={yPos} x2={padL} y2={yPos} stroke={axisText} strokeOpacity="0.55" />
              <text x={padL - 8} y={yPos + 4} textAnchor="end" fontSize="10" fill={axisText} className="font-mono">
                {val.toFixed(2)}
              </text>
            </g>
          );
        })}
        {/* Приборная рамка осей и микро-тики по X */}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke={axisText} strokeOpacity="0.28" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke={axisText} strokeOpacity="0.28" />
        {[0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map((t) => {
          const xPos = padL + t * innerW;
          const major = t * 4 === Math.round(t * 4);
          return (
            <line
              key={`cxt-${t}`}
              x1={xPos}
              y1={H - padB}
              x2={xPos}
              y2={H - padB + (major ? 5 : 3)}
              stroke={axisText}
              strokeOpacity={major ? 0.6 : 0.32}
            />
          );
        })}
        <text x={padL + 6} y={padT + 10} fontSize="9" fill={axisText} fillOpacity="0.72" className="font-mono">
          ±y(x) · радиус
        </text>
        <path d={solidPath} fill="url(#m-catenary-vol)" />
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const idx = Math.min(profilePoints.length - 1, Math.round(frac * (profilePoints.length - 1)));
          const pt = profilePoints[idx];
          const cx = mapX(pt.x);
          const ry = Math.abs(mapY(pt.y) - yAxis0);
          return (
            <ellipse
              key={frac}
              cx={cx}
              cy={yAxis0}
              rx={Math.min(11, ry * 0.22)}
              ry={ry}
              fill="none"
              stroke="var(--m-accent-ink)"
              strokeOpacity="0.35"
              strokeWidth="1.15"
              strokeDasharray={frac === 0 || frac === 1 ? undefined : '3 3'}
            />
          );
        })}
        <path d={upperPath} fill="none" stroke="var(--m-accent-ink)" strokeWidth="2.5" strokeLinecap="round" />
        <path d={lowerCurve} fill="none" stroke="var(--m-accent-ink)" strokeWidth="1.7" strokeOpacity="0.6" strokeDasharray="5 3" />
        <line x1={padL} y1={yAxis0} x2={W - padR} y2={yAxis0} stroke={axisText} strokeWidth="1.1" strokeDasharray="6 4" />

        {/* Живой поперечный диск сечения под курсором */}
        {hovered && (() => {
          const cx = mapX(hovered.x);
          const ry = Math.abs(mapY(hovered.y) - yAxis0);
          const rx = Math.min(13, ry * 0.24);
          return (
            <g>
              <ellipse
                cx={cx}
                cy={yAxis0}
                rx={rx}
                ry={ry}
                fill="var(--m-accent)"
                fillOpacity="0.22"
                stroke="var(--m-accent)"
                strokeWidth="2"
              />
              <line x1={cx} y1={yAxis0} x2={cx} y2={mapY(hovered.y)} stroke="var(--m-accent)" strokeWidth="1.5" />
              <circle
                cx={cx}
                cy={mapY(hovered.y)}
                r="4"
                fill="var(--m-accent)"
                stroke={theme === 'dark' ? '#111316' : '#ffffff'}
                strokeWidth="1.6"
              />
            </g>
          );
        })()}

        <text x={padL} y={H - 8} fontSize="10" fill={axisText} className="font-mono">
          x = 0
        </text>
        <text x={padL + innerW / 2} y={H - 8} textAnchor="middle" fontSize="9.5" fill={axisText} fillOpacity="0.75" className="font-mono">
          ось вращения x →
        </text>
        <text x={W - padR} y={H - 8} textAnchor="end" fontSize="10" fill={axisText} className="font-mono">
          x = {bLimit}
        </text>
      </svg>
    </div>
  );
}

function BolideActiveFormulaCard({ bolideData }) {
  const st = bolideData.params.strategy;
  return (
    <div className="apple-well m-scope-frame rounded-2xl p-4 h-full flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="m-label">Рабочая математическая модель</div>
          <span className="m-ch-tag">EQ-01 · MODEL</span>
        </div>
        <p className="text-xs mt-1 font-medium" style={{ color: 'var(--m-ink-2)' }}>
          {bolideData.params.strategy_title}
        </p>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 py-1 font-serif text-[0.95rem] overflow-x-auto apple-scroll">
        {st === 'regularization_1' && (
          <>
            <div className="flex items-center whitespace-nowrap">
              <V>t</V>
              <span className="mx-1.5">=</span>
              <Sym base="t" sub="ан,1" />
              <span className="mx-1.5">−</span>
              <Sym base="K" sub="t" />
              <span className="ml-1" />
              <Integral lower={<Sym base="u" sub="0" />} upper="1" />
              <Frac
                num={
                  <>
                    (1 − <V>u</V>)
                    <sup className="text-[0.72em]">3/2</sup>
                  </>
                }
                den={
                  <>
                    2(1 + <Sqrt><V>u</V></Sqrt>)
                    <sup className="text-[0.72em]">2</sup>
                  </>
                }
              />
              <span className="ml-1">
                <V>du</V>
              </span>
            </div>
            <div className="text-xs flex items-center whitespace-nowrap" style={{ color: 'var(--m-ink-3)' }}>
              <Sym base="t" sub="ан,1" />
              <span className="mx-1">=</span>
              <Sym base="K" sub="t" />
              <Delim left="(" right=")">
                <span>
                  2<Sqrt>1 − <Sym base="u" sub="0" /></Sqrt> −{' '}
                  <Frac
                    compact
                    num={
                      <>
                        (1 − <Sym base="u" sub="0" />)
                        <sup className="text-[0.72em]">3/2</sup>
                      </>
                    }
                    den="3"
                  />
                </span>
              </Delim>
              <span className="ml-1.5 font-mono">≈ {bolideData.exact.analytical_part_hours.toFixed(4)} ч</span>
            </div>
          </>
        )}

        {st === 'regularization_0' && (
          <>
            <div className="flex items-center whitespace-nowrap">
              <V>t</V>
              <span className="mx-1.5">=</span>
              <Sym base="t" sub="ан,0" />
              <span className="mx-1.5">−</span>
              <Sym base="K" sub="t" />
              <span className="ml-1" />
              <Integral lower={<Sym base="u" sub="0" />} upper="1" />
              <Frac
                num={<Sqrt>1 − <V>u</V></Sqrt>}
                den={
                  <>
                    1 + <Sqrt><V>u</V></Sqrt>
                  </>
                }
              />
              <span className="ml-1">
                <V>du</V>
              </span>
            </div>
            <div className="text-xs flex items-center whitespace-nowrap" style={{ color: 'var(--m-ink-3)' }}>
              <Sym base="t" sub="ан,0" />
              <span className="mx-1">= 2</span>
              <Sym base="K" sub="t" />
              <Sqrt>1 − <Sym base="u" sub="0" /></Sqrt>
              <span className="ml-1.5 font-mono">≈ {bolideData.exact.analytical_part_hours.toFixed(4)} ч</span>
            </div>
          </>
        )}

        {st === 'cutoff' && (
          <div className="flex items-center whitespace-nowrap">
            <V>t</V>
            <span className="mx-1.5">≈</span>
            <Sym base="K" sub="t" />
            <span className="ml-1" />
            <Integral lower={<Sym base="u" sub="0" />} upper="1 − δ" />
            <Sqrt>
              <Frac num={<V>u</V>} den={<>1 − <V>u</V></>} />
            </Sqrt>
            <span className="ml-1">
              <V>du</V>
            </span>
          </div>
        )}

        {st === 'substitution' && (
          <>
            <div className="flex items-center whitespace-nowrap">
              <V>t</V>
              <span className="mx-1.5">=</span>
              <Sym base="K" sub="t" />
              <span className="ml-1" />
              <Integral lower={<Sym base="φ" sub="1" uprightBase />} upper={<Frac compact num="π" den="2" />} />
              <span>
                2<Op>sin</Op>
                <sup className="text-[0.72em]">2</sup>φ <V>d</V>φ
              </span>
            </div>
            <div className="text-xs flex items-center whitespace-nowrap" style={{ color: 'var(--m-ink-3)' }}>
              <Sym base="φ" sub="1" uprightBase />
              <span className="mx-1">=</span>
              <Op>arcsin</Op>
              <Sqrt>
                <Frac compact num={<Sym base="r" sub="зем" />} den={<V>R</V>} />
              </Sqrt>
              <span className="ml-1.5 font-mono">≈ {bolideData.params.phi1_rad.toFixed(6)} рад</span>
            </div>
          </>
        )}
      </div>

      <div
        className="text-[11px] flex flex-wrap items-center justify-between gap-2 pt-2 border-t font-serif"
        style={{ borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}
      >
        <span>
          <Sym base="K" sub="t" /> = <Frac compact num={<V>R</V>} den={<Sym base="r" sub="зем" />} />
          <Sqrt>
            <Frac compact num={<V>R</V>} den={<>2<V>g</V></>} />
          </Sqrt>{' '}
          ≈ <span className="font-mono">{bolideData.params.k_hours.toFixed(4)} ч</span>
        </span>
        <span className="font-mono">
          <Sym base="u" sub="0" /> = {bolideData.params.u0.toFixed(6)}
        </span>
      </div>
    </div>
  );
}

function CatenaryActiveFormulaCard({ catData }) {
  return (
    <div className="apple-well m-scope-frame rounded-2xl p-4 h-full flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="m-label">Аналитическая модель вращения</div>
          <span className="m-ch-tag">EQ-02 · SOLID</span>
        </div>
        <p className="text-xs mt-1 font-medium" style={{ color: 'var(--m-ink-2)' }}>
          Гладкий интеграл без особенностей (символьная проверка SymPy)
        </p>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 py-1 font-serif text-[0.95rem] overflow-x-auto apple-scroll">
        <div className="flex items-center whitespace-nowrap">
          <V>y</V>(<V>x</V>)
          <span className="mx-1.5">=</span>
          <Frac num={<V>a</V>} den="2" />
          <Delim left="(" right=")" tall>
            <span>
              <V>e</V>
              <sup className="text-[0.75em]">
                <V>x</V>/<V>a</V>
              </sup>
              <span className="mx-1">+</span>
              <V>e</V>
              <sup className="text-[0.75em]">
                −<V>x</V>/<V>a</V>
              </sup>
            </span>
          </Delim>
          <span className="mx-1.5">=</span>
          <V>a</V>
          <span className="ml-1">
            <Op>ch</Op>
          </span>
          <Delim left="(" right=")">
            <Frac compact num={<V>x</V>} den={<V>a</V>} />
          </Delim>
        </div>

        <div className="flex items-center whitespace-nowrap">
          <Sym base="V" sub="точн" />
          <span className="mx-1.5">=</span>
          <Frac
            num={
              <>
                π<V>a</V>
                <sup className="text-[0.72em]">2</sup>
              </>
            }
            den="4"
          />
          <Delim left="(" right=")" tall>
            <span>
              2<V>b</V> + <V>a</V> <Op>sh</Op>
              <Delim left="(" right=")">
                <Frac compact num={<>2<V>b</V></>} den={<V>a</V>} />
              </Delim>
            </span>
          </Delim>
        </div>
      </div>

      <div
        className="text-[11px] flex flex-wrap items-center justify-between gap-2 pt-2 border-t font-mono"
        style={{ borderColor: 'var(--m-border-subtle)', color: 'var(--m-ink-3)' }}
      >
        <span>
          y(0) = {catData.params.y_at_0.toFixed(4)} → y({catData.params.b_limit}) = {catData.params.y_at_b.toFixed(4)}
        </span>
        <span>V = {catData.exact.volume.toFixed(6)} ед.³</span>
      </div>
    </div>
  );
}

export default function ModelingWorkspace({ theme, onOpenInIntegrator }) {
  const [subTask, setSubTask] = useState('bolide');
  const { asideRef, maxHeight: sidebarMaxH } = useViewportSidebarMaxHeight(84, 16, subTask);

  const [rEarthKm, setREarthKm] = useState(6377);
  const [rRatio, setRRatio] = useState(60.27);
  const [gVal, setGVal] = useState(9.81);
  const [bolideN, setBolideN] = useState(16);
  const [bolideEps, setBolideEps] = useState(0.001);
  const [strategy, setStrategy] = useState('regularization_1');
  const [cutoffRel, setCutoffRel] = useState(0.0001);
  const [bolideData, setBolideData] = useState(null);

  const [catA, setCatA] = useState(1);
  const [catB, setCatB] = useState(1);
  const [catN, setCatN] = useState(16);
  const [catEps, setCatEps] = useState(0.001);
  const [catData, setCatData] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [calcTick, setCalcTick] = useState(0);
  const [copiedMd, setCopiedMd] = useState(false);

  const runBolide = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await solveModelingBolide({
        r_earth_km: rEarthKm,
        r_ratio: rRatio,
        g: gVal,
        n: bolideN,
        eps: bolideEps,
        strategy,
        cutoff_rel: cutoffRel,
      });
      setBolideData(res);
      setCalcTick((t) => t + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [rEarthKm, rRatio, gVal, bolideN, bolideEps, strategy, cutoffRel]);

  const runCatenary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await solveModelingCatenary({
        a_param: catA,
        b_limit: catB,
        n: catN,
        eps: catEps,
      });
      setCatData(res);
      setCalcTick((t) => t + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [catA, catB, catN, catEps]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (subTask === 'bolide' && !bolideData) {
        runBolide();
      } else if (subTask === 'catenary' && !catData) {
        runCatenary();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [subTask, bolideData, catData, runBolide, runCatenary]);

  const activeData = subTask === 'bolide' ? bolideData : catData;
  const activeMethods = activeData?.methods || [];
  const rankedRows = activeMethods.map((m) => ({
    ...m,
    rawAbsErr: m.abs_error,
  }));
  const statusMap = computeStatusMap(
    rankedRows,
    () => subTask,
    (r) => (r.rel_error != null && r.rel_error < 0.05 ? 'best' : 'medium')
  );

  const buildTableExport = () => {
    const unit = subTask === 'bolide' ? 'ч' : 'ед.^3';
    const headers = ['Алгоритм', 'Метод', 'Шаг / n', `Значение (${unit})`, `Эталон (${unit})`, 'Абс. погр.', 'Отн. погр. (%)'];
    const rows = activeMethods.map((m) => [
      m.algo,
      m.methodName,
      m.step,
      m.result != null ? m.result.toFixed(8) : '—',
      m.exact != null ? m.exact.toFixed(8) : '—',
      m.abs_error != null ? m.abs_error.toExponential(4) : '—',
      m.rel_error != null ? m.rel_error.toFixed(6) : '—',
    ]);
    return { headers, rows };
  };

  const handleExportMethodsCsv = () => {
    if (!activeMethods.length) return;
    const { headers, rows } = buildTableExport();
    exportRowsToCsv(`lab1_${subTask}_methods`, headers, rows);
  };

  const handleCopyMarkdown = async () => {
    if (!activeMethods.length) return;
    const { headers, rows } = buildTableExport();
    const ok = await copyMarkdownTable(headers, rows);
    if (ok) {
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    }
  };

  const simpsonRow = activeMethods.find((m) => m.id === 'simpson');
  const doublingRow = activeMethods.find((m) => m.id === 'doubling_simpson');

  return (
    <div className="space-y-5 sm:space-y-6 m-fade-in">
      {/* Переключатель задач ЛР №1 со скользящей плашкой */}
      <div className="apple-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-semibold tracking-tight truncate">
            Лабораторная работа №1 — Численное интегрирование в моделировании
          </h2>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
            Задача 1 (интеграл с особенностью) • Задача 2 (объём тела вращения цепной линии)
          </p>
        </div>
        <SlidingSegmented
          ariaLabel="Выбор задачи ЛР №1"
          value={subTask}
          onChange={setSubTask}
          options={[
            { value: 'bolide', label: 'Задача 1: Полёт болида' },
            { value: 'catenary', label: 'Задача 2: Объём тела вращения' },
          ]}
        />
      </div>

      <div key={subTask} className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start m-fade-in">
        {/* Левая панель параметров (4/12 на lg, 3/12 на 2xl, с внутренней прокруткой без скроллбара и мягким размытием краёв) */}
        <div ref={asideRef} className="lg:col-span-4 2xl:col-span-3 lg:sticky lg:top-[5.25rem] min-w-0">
          <section
            className="apple-card rounded-2xl flex flex-col overflow-hidden min-w-0"
            style={sidebarMaxH ? { maxHeight: `${sidebarMaxH}px` } : undefined}
          >
            <div className="relative flex-1 min-h-0 overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain m-scroll-hidden m-scroll-fade-y">
              <div className="m-scroll-blur-top" aria-hidden="true" />
              <div className="px-5 pt-6 pb-8 space-y-5 min-w-0">
          {subTask === 'bolide' ? (
            <>
              <div>
                <h3 className="text-base font-semibold tracking-tight">Задача 1: Падение тела на Землю</h3>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--m-ink-3)' }}>
                  Падение с расстояния <V>R</V> = 60,27·<Sym base="r" sub="зем" /> при ускорении{' '}
                  <V>k</V>/<V>r</V>
                  <sup>2</sup>. В точке <V>r</V> = <V>R</V> интеграл имеет особенность.
                </p>
              </div>

              <FormulaBox>
                <span className="inline-flex items-center whitespace-nowrap">
                  <V>t</V>
                  <span className="mx-1.5">=</span>
                  <Integral lower={<Sym base="r" sub="зем" />} upper={<V>R</V>} />
                  <Sqrt>
                    <Frac
                      num={
                        <>
                          <V>r</V>·<V>R</V>
                        </>
                      }
                      den={
                        <>
                          2<V>g</V>
                          <Sym base="r" sub="зем" sup="2" />(<V>R</V> − <V>r</V>)
                        </>
                      }
                    />
                  </Sqrt>
                  <span className="ml-1">
                    <V>dr</V>
                  </span>
                </span>
              </FormulaBox>

              {/* Секция 01 */}
              <div className="space-y-3">
                <div className="m-section-head">
                  <span className="m-label">01 · Физические параметры</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      <Sym base="r" sub="земли" /> (км)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={rEarthKm}
                      onChange={(e) => setREarthKm(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      <V>R</V> / <Sym base="r" sub="земли" />
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={rRatio}
                      onChange={(e) => setRRatio(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      <V>g</V> (м/с²)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={gVal}
                      onChange={(e) => setGVal(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      Разбиений <V>n</V>
                    </label>
                    <input
                      type="number"
                      min="2"
                      step="2"
                      value={bolideN}
                      onChange={(e) => setBolideN(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Секция 02 */}
              <div className="space-y-2.5">
                <div className="m-section-head">
                  <span className="m-label">02 · Точность удвоения</span>
                </div>
                <input
                  type="number"
                  step="0.0001"
                  value={bolideEps}
                  onChange={(e) => setBolideEps(e.target.value)}
                  className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                />
                <div className="grid grid-cols-3 gap-2">
                  {[0.01, 0.001, 0.0001].map((v) => {
                    const active = Number(bolideEps) === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setBolideEps(v)}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--apple-blue-tint)',
                                borderColor: 'var(--apple-blue)',
                                color: 'var(--apple-blue)',
                              }
                            : {
                                backgroundColor: 'var(--m-well)',
                                borderColor: 'var(--m-border-subtle)',
                                color: 'var(--m-ink-3)',
                              }
                        }
                        className="px-2 py-1.5 rounded-xl text-xs font-mono border font-medium cursor-pointer transition-colors"
                      >
                        ε = {v}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Секция 03 */}
              <div className="space-y-2.5">
                <div className="m-section-head">
                  <span className="m-label">03 · Обработка особенности</span>
                </div>
                <div className="space-y-2">
                  {BOLIDE_STRATEGIES.map((st) => {
                    const active = strategy === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStrategy(st.id)}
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
                        className="w-full text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 min-w-0">
                            {active && <span className="m-led" />}
                            <span
                              className="text-xs sm:text-sm font-medium truncate"
                              style={{ color: active ? 'var(--m-ink)' : 'var(--m-ink-2)' }}
                            >
                              {st.name}
                            </span>
                          </span>
                          <span
                            className="text-[11px] font-mono px-2 py-0.5 rounded-md shrink-0 font-medium"
                            style={
                              active
                                ? { backgroundColor: 'var(--m-accent)', color: 'var(--m-on-accent)' }
                                : { backgroundColor: 'var(--m-panel-solid)', color: 'var(--m-ink-3)', border: '1px solid var(--m-border-subtle)' }
                            }
                          >
                            {st.badge}
                          </span>
                        </div>
                        <div className="text-[11px] mt-1 truncate" style={{ color: 'var(--m-ink-3)' }}>
                          {st.renderDesc()}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {strategy === 'cutoff' && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium" style={{ color: 'var(--m-ink-3)' }}>
                    Относительное отсечение δ (предел 1 − δ)
                  </label>
                  <input
                    type="number"
                    step="0.00001"
                    value={cutoffRel}
                    onChange={(e) => setCutoffRel(e.target.value)}
                    className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { val: 1e-3, label: '10⁻³' },
                      { val: 1e-4, label: '10⁻⁴' },
                      { val: 1e-6, label: '10⁻⁶' },
                    ].map((opt) => {
                      const active = Number(cutoffRel) === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setCutoffRel(opt.val)}
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--apple-blue-tint)',
                                  borderColor: 'var(--apple-blue)',
                                  color: 'var(--apple-blue)',
                                }
                              : {
                                  backgroundColor: 'var(--m-well)',
                                  borderColor: 'var(--m-border-subtle)',
                                  color: 'var(--m-ink-3)',
                                }
                          }
                          className="px-2 py-1.5 rounded-xl text-xs font-mono border font-medium cursor-pointer transition-colors"
                        >
                          δ = {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl p-3 text-xs" style={{ backgroundColor: 'var(--m-ember-soft)', color: 'var(--m-ember-ink)' }}>
                  {error}
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={runBolide}
                  className="apple-btn-primary w-full py-2.5 px-4 text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {loading ? 'Вычисление…' : 'Рассчитать «Полёт болида»'}
                </button>
                {bolideData?.integrator_bridge && onOpenInIntegrator && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenInIntegrator({
                        func: bolideData.integrator_bridge.func,
                        a: Number(bolideData.integrator_bridge.a.toFixed(8)),
                        b: Number(bolideData.integrator_bridge.b.toFixed(8)),
                        n: bolideN,
                        eps: bolideEps,
                      })
                    }
                    className="apple-btn-secondary w-full py-2 px-4 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    Открыть в «∫ Интегралы» →
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="text-base font-semibold tracking-tight">Задача 2: Объём тела вращения</h3>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--m-ink-3)' }}>
                  Вращение цепной линии вокруг оси <V>Ox</V> на [0; <V>b</V>]. Параметры <V>a</V> и <V>b</V> можно задать произвольно.
                </p>
              </div>

              <FormulaBox className="flex-col gap-2">
                <div className="flex items-center whitespace-nowrap">
                  <V>y</V>(<V>x</V>)
                  <span className="mx-1.5">=</span>
                  <Frac num={<V>a</V>} den="2" />
                  <Delim left="(" right=")" tall>
                    <span>
                      <V>e</V>
                      <sup className="text-[0.74em]">
                        <V>x</V>/<V>a</V>
                      </sup>
                      <span className="mx-1">+</span>
                      <V>e</V>
                      <sup className="text-[0.74em]">
                        −<V>x</V>/<V>a</V>
                      </sup>
                    </span>
                  </Delim>
                </div>
                <div className="flex items-center whitespace-nowrap">
                  <V>V</V>
                  <span className="mx-1.5">= π</span>
                  <Integral lower="0" upper={<V>b</V>} />
                  <span>
                    [<V>y</V>(<V>x</V>)]
                    <sup className="text-[0.72em]">2</sup> <V>dx</V>
                  </span>
                </div>
              </FormulaBox>

              <div className="space-y-2.5">
                <div className="m-section-head">
                  <span className="m-label">01 · Наборы параметров</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {CATENARY_PRESETS.map((p) => {
                    const active = Number(catA) === p.a && Number(catB) === p.b;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setCatA(p.a);
                          setCatB(p.b);
                        }}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--apple-blue-tint)',
                                borderColor: 'var(--apple-blue)',
                                color: 'var(--apple-blue)',
                              }
                            : {
                                backgroundColor: 'var(--m-well)',
                                borderColor: 'var(--m-border-subtle)',
                                color: 'var(--m-ink-3)',
                              }
                        }
                        className="px-3 py-2 rounded-xl text-xs font-mono border font-medium cursor-pointer transition-colors truncate"
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="m-section-head">
                  <span className="m-label">02 · Геометрия и сетка</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      Параметр <V>a</V> (&gt; 0)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.05"
                      value={catA}
                      onChange={(e) => setCatA(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      Предел <V>b</V> (&gt; 0)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.05"
                      value={catB}
                      onChange={(e) => setCatB(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      Разбиений <V>n</V>
                    </label>
                    <input
                      type="number"
                      min="2"
                      step="2"
                      value={catN}
                      onChange={(e) => setCatN(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--m-ink-3)' }}>
                      Точность ε
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={catEps}
                      onChange={(e) => setCatEps(e.target.value)}
                      className="w-full min-w-0 apple-input px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="rounded-xl p-3 text-xs" style={{ backgroundColor: 'var(--m-ember-soft)', color: 'var(--m-ember-ink)' }}>
                  {error}
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={runCatenary}
                  className="apple-btn-primary w-full py-2.5 px-4 text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {loading ? 'Вычисление…' : 'Рассчитать объём'}
                </button>
                {catData?.integrator_bridge && onOpenInIntegrator && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenInIntegrator({
                        func: catData.integrator_bridge.func,
                        a: catData.integrator_bridge.a,
                        b: catData.integrator_bridge.b,
                        n: catN,
                        eps: catEps,
                      })
                    }
                    className="apple-btn-secondary w-full py-2 px-4 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    Открыть в «∫ Интегралы» →
                  </button>
                )}
              </div>
            </>
          )}
              </div>
              <div className="m-scroll-blur-bottom" aria-hidden="true" />
            </div>
          </section>
        </div>

        {/* Правая колонка результатов (8/12 на lg, 9/12 на 2xl) */}
        <div className="lg:col-span-8 2xl:col-span-9 space-y-5 sm:space-y-6 min-w-0">
          {/* Карточки KPI с мягким импульсом обновления */}
          {subTask === 'bolide' && bolideData && (
            <div key={`kpi-b-${calcTick}`} className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="m-label truncate">Эталон</span>
                  <span className="m-kbd shrink-0"><Sym base="t" sub="точн" /></span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate">
                  {bolideData.exact.hours.toFixed(4)} ч
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  ≈ {bolideData.exact.days.toFixed(3)} сут
                </div>
              </div>

              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="m-led" />
                    <span className="m-label truncate">Симпсон</span>
                  </span>
                  <span className="m-kbd shrink-0"><V>n</V> = {simpsonRow?.n}</span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate" style={{ color: 'var(--m-accent-ink)' }}>
                  {simpsonRow?.result != null ? `${simpsonRow.result.toFixed(4)} ч` : '—'}
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  δ = {simpsonRow?.rel_error != null ? `${simpsonRow.rel_error.toFixed(4)}%` : '—'}
                </div>
              </div>

              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="m-label truncate">Удвоение</span>
                  <span className="m-kbd shrink-0">δ<V>S</V> ≤ ε</span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate">
                  <V>N</V> = {doublingRow?.n ?? '—'}
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  {doublingRow?.result != null ? `${doublingRow.result.toFixed(4)} ч` : '—'}
                </div>
              </div>

              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="m-label truncate">Аналит. часть</span>
                  <span className="m-kbd shrink-0"><Sym base="t" sub="ан" /></span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate">
                  {bolideData.exact.analytical_part_hours.toFixed(2)} ч
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  <Sym base="φ" sub="1" uprightBase /> = {bolideData.params.phi1_deg.toFixed(2)}°
                </div>
              </div>
            </div>
          )}

          {subTask === 'catenary' && catData && (
            <div key={`kpi-c-${calcTick}`} className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="m-label truncate">Точный объём</span>
                  <span className="m-kbd shrink-0"><Sym base="V" sub="точн" /></span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate">
                  {catData.exact.volume.toFixed(6)}
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  SymPy: {catData.exact.sympy_volume.toFixed(6)}
                </div>
              </div>

              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="m-led" />
                    <span className="m-label truncate">Симпсон</span>
                  </span>
                  <span className="m-kbd shrink-0"><V>n</V> = {simpsonRow?.n}</span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate" style={{ color: 'var(--m-accent-ink)' }}>
                  {simpsonRow?.result != null ? simpsonRow.result.toFixed(6) : '—'}
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  δ = {simpsonRow?.rel_error != null ? `${simpsonRow.rel_error.toFixed(6)}%` : '—'}
                </div>
              </div>

              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="m-label truncate">Удвоение</span>
                  <span className="m-kbd shrink-0">δ<V>S</V> ≤ ε</span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate">
                  <V>N</V> = {catData.doubling_simpson.final_n}
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  <V>V</V> = {catData.doubling_simpson.final_value.toFixed(6)}
                </div>
              </div>

              <div className="apple-kpi-card m-kpi-flash rounded-2xl p-4 flex flex-col justify-between min-w-0">
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="m-label truncate">Радиусы</span>
                  <span className="m-kbd shrink-0"><V>y</V>(<V>x</V>)</span>
                </div>
                <div className="text-lg sm:text-xl font-semibold font-mono mt-2 tabular-nums truncate">
                  {catData.params.y_at_0.toFixed(2)} → {catData.params.y_at_b.toFixed(2)}
                </div>
                <div className="text-xs mt-1 font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
                  <V>a</V> = {catData.params.a_param}, <V>b</V> = {catData.params.b_limit}
                </div>
              </div>
            </div>
          )}

          {/* График + Рабочая математическая модель (на 2xl — в две колонки!) */}
          {subTask === 'bolide' && bolideData && (
            <>
              <section className="apple-card rounded-2xl p-5 grid grid-cols-1 2xl:grid-cols-12 gap-4 items-stretch">
                <div className="2xl:col-span-7 min-w-0">
                  <BolideChart
                    plotPoints={bolideData.plot_points}
                    strategy={bolideData.params.strategy}
                    rKm={bolideData.params.R_km}
                    theme={theme}
                  />
                </div>
                <div className="2xl:col-span-5 min-w-0">
                  <BolideActiveFormulaCard bolideData={bolideData} />
                </div>
              </section>

              {/* Интерактивная физическая симуляция падения болида */}
              <BolideFlightSim bolideData={bolideData} theme={theme} />
            </>
          )}

          {subTask === 'catenary' && catData && (
            <>
              <section className="apple-card rounded-2xl p-5 grid grid-cols-1 2xl:grid-cols-12 gap-4 items-stretch">
                <div className="2xl:col-span-7 min-w-0">
                  <CatenarySolidChart
                    profilePoints={catData.profile_points}
                    aParam={catData.params.a_param}
                    bLimit={catData.params.b_limit}
                    theme={theme}
                  />
                </div>
                <div className="2xl:col-span-5 min-w-0">
                  <CatenaryActiveFormulaCard catData={catData} />
                </div>
              </section>

              {/* Интерактивная 3D-модель тела вращения (360° мышкой + диски Римана) */}
              <Catenary3DViewer
                aParam={catData.params.a_param}
                bLimit={catData.params.b_limit}
                nSlices={catN}
                exactVolume={catData.exact.volume}
                theme={theme}
              />
            </>
          )}

          {/* Таблица 1: Сравнение всех численных методов */}
          {activeData && (
            <section className="apple-card rounded-2xl overflow-hidden">
              <div
                className="px-5 py-4 border-b flex flex-wrap items-start justify-between gap-3"
                style={{ borderColor: 'var(--m-border-subtle)' }}
              >
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold tracking-tight">
                    Сравнение численных методов
                  </h3>
                  <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
                    {subTask === 'bolide'
                      ? bolideData.params.strategy_title
                      : `Цепная линия: a = ${catData.params.a_param}, b = ${catData.params.b_limit}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
                    style={copiedMd ? { color: 'var(--m-accent-ink)' } : undefined}
                  >
                    {copiedMd ? 'Скопировано ✓' : 'Копировать MD'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMethodsCsv}
                    className="apple-btn-secondary px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
                  >
                    Экспорт CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto apple-scroll">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr
                      className="border-b text-left text-xs"
                      style={{
                        borderColor: 'var(--m-border-subtle)',
                        backgroundColor: 'var(--apple-kpi-bg)',
                        color: 'var(--m-ink-3)',
                      }}
                    >
                      <th className="px-4 py-2.5 font-medium whitespace-nowrap">Метод / Алгоритм</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Шаг / <V>n</V></th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">
                        Результат ({subTask === 'bolide' ? 'ч' : <>ед.<sup>3</sup></>})
                      </th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Абс. погр. (Δ)</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Отн. погр. (δ)</th>
                      <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Оценка</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {activeMethods.map((m) => {
                      const status = statusMap[m.id] || 'medium';
                      const meta = getStatusMeta(status);
                      return (
                        <tr
                          key={m.id}
                          className="border-b last:border-b-0 transition-colors"
                          style={{
                            borderColor: 'var(--m-border-subtle)',
                            backgroundColor: meta.rowBg,
                            boxShadow: status === 'best' ? 'inset 3px 0 0 var(--m-accent)' : 'none',
                          }}
                        >
                          <td className="px-4 py-2.5">
                            <div className="font-medium leading-snug">{m.methodName}</div>
                            <div className="text-[11px]" style={{ color: 'var(--m-ink-3)' }}>
                              {m.algo}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap">{m.step}</td>
                          <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">
                            {m.result != null ? m.result.toFixed(6) : '—'}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">
                            <SciNum value={m.abs_error} digits={3} />
                          </td>
                          <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">
                            {m.rel_error != null ? `${m.rel_error.toFixed(4)}%` : '—'}
                          </td>
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium" style={meta.badgeStyle}>
                              {meta.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Таблица 2 (только для Задачи 1): Сравнение стратегий обработки особенности */}
          {/* Log-Log лаборатория сходимости и эмпирического порядка точности p */}
          {subTask === 'bolide' && bolideData && (
            <ConvergenceLab mode="bolide" bolideData={bolideData} theme={theme} />
          )}
          {subTask === 'catenary' && catData && (
            <ConvergenceLab
              mode="catenary"
              catA={catData.params.a_param}
              catB={catData.params.b_limit}
              theme={theme}
            />
          )}

          {subTask === 'bolide' && bolideData?.strategy_comparison && (
            <section className="apple-card rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--m-border-subtle)' }}>
                <h3 className="text-sm sm:text-base font-semibold tracking-tight">
                  Сравнение способов обработки особенности в точке <V>r</V> = <V>R</V>
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--m-ink-3)' }}>
                  Формула Симпсона: регуляризация против отсечения особенности и тригонометрической замены
                </p>
              </div>
              <div className="overflow-x-auto apple-scroll">
                <table className="w-full text-xs sm:text-sm border-collapse tabular-nums">
                  <thead>
                    <tr
                      className="border-b text-left text-xs"
                      style={{
                        borderColor: 'var(--m-border-subtle)',
                        backgroundColor: 'var(--apple-kpi-bg)',
                        color: 'var(--m-ink-3)',
                      }}
                    >
                      <th className="px-4 py-2.5 font-medium">Способ</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">
                        <V>t</V> (<V>n</V> = {bolideData.strategy_comparison[0]?.simpson_n})
                      </th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Погр. (<V>n</V>)</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap"><V>N</V> (δ<V>S</V> ≤ ε)</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap"><V>t</V> (удв.)</th>
                      <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Итог. погр.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bolideData.strategy_comparison.map((sc) => (
                      <tr key={sc.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--m-border-subtle)' }}>
                        <td className="px-4 py-2.5 font-medium">{sc.label}</td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">{sc.value_at_n.toFixed(4)}</td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">{sc.rel_error_at_n.toFixed(4)}%</td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">{sc.doubling_n}</td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">{sc.doubling_value.toFixed(4)}</td>
                        <td className="px-4 py-2.5 font-mono text-right whitespace-nowrap">{sc.doubling_rel_error.toFixed(4)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Таблица удвоения сетки по лекции (Симпсон) */}
          {activeData?.doubling_simpson && (
            <section className="apple-card rounded-2xl overflow-hidden">
              <div
                className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3"
                style={{ borderColor: 'var(--m-border-subtle)' }}
              >
                <div>
                  <h3 className="text-sm sm:text-base font-semibold tracking-tight">
                    Контроль точности методом удвоения сетки — Симпсон (ε = {activeData.doubling_simpson.eps})
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--m-ink-3)' }}>
                    Практический критерий остановки по лекции
                  </p>
                </div>
                <div className="text-xs sm:text-sm font-serif flex items-center whitespace-nowrap px-3 py-1 rounded-xl apple-well">
                  <span>
                    δ<V>S</V> ={' '}
                  </span>
                  <Delim left="|" right="|" tall>
                    <Frac
                      compact
                      num={
                        <>
                          <Sym base="S" sub="2N" /> − <Sym base="S" sub="N" />
                        </>
                      }
                      den={<Sym base="S" sub="2N" />}
                    />
                  </Delim>
                  <span className="ml-1">≤ ε</span>
                </div>
              </div>
              <div className="overflow-x-auto apple-scroll">
                <table className="w-full text-xs sm:text-sm border-collapse tabular-nums">
                  <thead>
                    <tr
                      className="border-b text-left text-xs"
                      style={{
                        borderColor: 'var(--m-border-subtle)',
                        backgroundColor: 'var(--apple-kpi-bg)',
                        color: 'var(--m-ink-3)',
                      }}
                    >
                      <th className="px-4 py-2.5 font-medium whitespace-nowrap"><V>N</V></th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Шаг <V>h</V></th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">
                        <Sym base="S" sub="N" /> ({subTask === 'bolide' ? 'ч' : <>ед.<sup>3</sup></>})
                      </th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">δ<V>S</V></th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Погр. к эталону</th>
                      <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Статус</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeData.doubling_simpson.rows.map((row) => (
                      <tr key={row.n} className="border-b last:border-b-0" style={{ borderColor: 'var(--m-border-subtle)' }}>
                        <td className="px-4 py-2.5 font-mono">{row.n}</td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">
                          <SciNum value={row.h} digits={3} />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">{row.value.toFixed(6)}</td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">
                          <SciNum value={row.delta_s} digits={3} />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-right whitespace-nowrap">
                          {row.rel_error != null ? `${row.rel_error.toFixed(5)}%` : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs whitespace-nowrap">
                          {row.reached ? '✓ δS ≤ ε' : row.delta_s != null ? 'δS > ε' : 'база'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
