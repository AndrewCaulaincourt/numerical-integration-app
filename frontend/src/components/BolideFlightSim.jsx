import React, { useEffect, useMemo, useState } from 'react';

/**
 * Точное аналитическое обращение времени полёта болида t(u) → u(t):
 * t(u) = K_t · (√(u·(1 − u)) + arccos(√u)), где u = r / R ∈ [u0, 1].
 */
function solveUFromTime(tHours, kHours, u0) {
  if (tHours <= 0) return 1;
  const tFn = (u) => kHours * (Math.sqrt(Math.max(0, u * (1 - u))) + Math.acos(Math.sqrt(Math.max(0, Math.min(1, u)))));
  const tMax = tFn(u0);
  if (tHours >= tMax) return u0;

  let lo = u0;
  let hi = 1;
  // t(u) строго убывает с ростом u
  for (let iter = 0; iter < 36; iter++) {
    const mid = (lo + hi) * 0.5;
    if (tFn(mid) > tHours) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) * 0.5;
}

/**
 * Интерактивная физическая симуляция падения болида с расстояния R к Земле
 * с живыми приборами расстояния r(t), скорости v(t) и ускорения g(r).
 */
export default function BolideFlightSim({ bolideData, theme = 'dark' }) {
  const [progressT, setProgressT] = useState(0); // 0..1 от полного времени полёта
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const params = bolideData?.params;
  const exactHours = bolideData?.exact?.hours || 116.2872;
  const kHours = params?.k_hours || 74.0983;
  const u0 = params?.u0 || 1 / 60.27;
  const rEarthKm = params?.r_earth_km || 6377;
  const rRatio = params?.r_ratio || 60.27;
  const g0 = params?.g || 9.81;
  const rMaxKm = rEarthKm * rRatio;

  useEffect(() => {
    if (!playing) return undefined;
    let rafId = null;
    let last = performance.now();
    const durationSec = 9 / speed; // Полный полёт за ~9с при 1×

    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setProgressT((prev) => {
        const next = prev + dt / durationSec;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [playing, speed]);

  const telemetry = useMemo(() => {
    const tCur = progressT * exactHours;
    const u = solveUFromTime(tCur, kHours, u0);
    const rKm = u * rMaxKm;
    const altitudeKm = Math.max(0, rKm - rEarthKm);
    const rEarthUnits = rKm / rEarthKm;
    // v(r) = sqrt(2 * g0 * r_e^2 * (1/r - 1/R)) в м/с → км/с
    const rEarthM = rEarthKm * 1000;
    const vMs = Math.sqrt(Math.max(0, (2 * g0 * rEarthM * (1 / u - 1)) / rRatio));
    const vKmS = vMs / 1000;
    const vMaxKmS = Math.sqrt(Math.max(0, (2 * g0 * rEarthM * (1 / u0 - 1)) / rRatio)) / 1000;
    const gLocal = g0 * Math.pow(u0 / u, 2);
    // Нормированное положение по трассе: 0 = поверхность Земли (слева), 1 = точка старта R (справа)
    const posFrac = (u - u0) / (1 - u0 || 1);
    return { tCur, u, rKm, altitudeKm, rEarthUnits, vKmS, vMaxKmS, gLocal, posFrac };
  }, [progressT, exactHours, kHours, u0, rMaxKm, rEarthKm, g0, rRatio]);

  const handleTogglePlay = () => {
    if (progressT >= 0.999) {
      setProgressT(0);
      setPlaying(true);
    } else {
      setPlaying((v) => !v);
    }
  };

  // Геометрия SVG-трека
  const W = 760;
  const H = 148;
  const earthX = 76;
  const earthR = 26;
  const trackStartX = earthX + earthR + 10;
  const trackEndX = W - 62;
  const trackY = 82;
  const bolideX = trackStartX + telemetry.posFrac * (trackEndX - trackStartX);
  const speedPillDx = Math.max(0, trackStartX + 31 - bolideX);
  const speedRatio = Math.min(1, telemetry.vKmS / (telemetry.vMaxKmS || 11.1));
  const trailLen = 14 + speedRatio * 96;
  const isDark = theme === 'dark';

  return (
    <section className="apple-card rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="m-ch-tag">SIM-01 · ORBITAL FALL</span>
          <h3 className="text-sm sm:text-base font-semibold tracking-tight">
            Симуляция падения болида на Землю
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="apple-btn-primary px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {playing ? '⏸ Пауза' : progressT >= 0.999 ? '↺ Заново' : '▶ Пуск'}
          </button>
          {[1, 2, 4].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className="apple-btn-secondary px-2 py-1.5 text-xs font-mono cursor-pointer"
              style={
                speed === sp
                  ? { color: 'var(--m-accent-ink)', borderColor: 'rgba(var(--m-accent-rgb), 0.5)' }
                  : undefined
              }
            >
              {sp}×
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setProgressT(0.96);
            }}
            title="Перемотать к финальному разгону у Земли (96% времени)"
            className="apple-btn-secondary px-2.5 py-1.5 text-xs font-mono cursor-pointer"
          >
            Финал 96%
          </button>
        </div>
      </div>

      {/* Космический трек полёта */}
      <div className="apple-canvas m-scope-frame rounded-xl overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block select-none">
          <defs>
            <radialGradient id="m-earth-grad" cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="60%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0F172A" />
            </radialGradient>
            <radialGradient id="m-earth-atmo" cx="50%" cy="50%" r="50%">
              <stop offset="62%" stopColor="#38BDF8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="m-bolide-trail" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--m-accent)" stopOpacity="0.92" />
              <stop offset="100%" stopColor="var(--m-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Шкала расстояний в радиусах Земли */}
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const x = trackStartX + frac * (trackEndX - trackStartX);
            const rLabel = (1 + frac * (rRatio - 1)).toFixed(0);
            return (
              <g key={frac}>
                <line
                  x1={x}
                  y1={trackY - 14}
                  x2={x}
                  y2={trackY + 14}
                  stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(19,20,22,0.14)'}
                  strokeDasharray="2 3"
                />
                <text
                  x={x}
                  y={trackY + 32}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill={isDark ? '#858B96' : '#646B74'}
                  className="font-mono"
                >
                  {rLabel}·rₑ
                </text>
              </g>
            );
          })}

          {/* Осевая траектория */}
          <line
            x1={trackStartX}
            y1={trackY}
            x2={trackEndX}
            y2={trackY}
            stroke={isDark ? 'rgba(255,255,255,0.18)' : 'rgba(19,20,22,0.18)'}
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Точка старта R */}
          <circle
            cx={trackEndX}
            cy={trackY}
            r="4"
            fill="none"
            stroke={isDark ? '#858B96' : '#646B74'}
            strokeWidth="1.4"
          />
          <text
            x={trackEndX}
            y="22"
            textAnchor="middle"
            fontSize="9.5"
            fill={isDark ? '#9EA4AE' : '#464B53'}
            className="font-mono"
          >
            Старт R (v=0)
          </text>

          {/* Земля + атмосфера */}
          <circle cx={earthX} cy={trackY} r={earthR + 12} fill="url(#m-earth-atmo)" />
          <circle cx={earthX} cy={trackY} r={earthR} fill="url(#m-earth-grad)" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1" />
          <text
            x={earthX}
            y={trackY + earthR + 18}
            textAnchor="middle"
            fontSize="9.5"
            fill={isDark ? '#B9BEC6' : '#464B53'}
            className="font-mono"
          >
            Земля (rₑ)
          </text>

          {/* Светящийся хвост скорости болида */}
          {telemetry.vKmS > 0.05 && (
            <line
              x1={bolideX}
              y1={trackY}
              x2={Math.min(trackEndX, bolideX + trailLen)}
              y2={trackY}
              stroke="url(#m-bolide-trail)"
              strokeWidth={2.5 + speedRatio * 3.5}
              strokeLinecap="round"
            />
          )}

          {/* Вспышка касания атмосферы при t = t_точн */}
          {progressT >= 0.995 && (
            <circle cx={trackStartX} cy={trackY} r="15" fill="var(--m-ember)" fillOpacity="0.35" />
          )}

          {/* Болид */}
          <g transform={`translate(${bolideX.toFixed(2)}, ${trackY})`}>
            <circle r="11" fill="var(--m-accent)" fillOpacity="0.18" />
            <circle
              r="5.5"
              fill={progressT >= 0.995 ? 'var(--m-ember)' : 'var(--m-accent)'}
              stroke={isDark ? '#111316' : '#ffffff'}
              strokeWidth="1.8"
            />
            <g transform={`translate(${speedPillDx.toFixed(2)}, 0)`}>
              <rect
                x="-39"
                y="-36"
                width="78"
                height="18"
                rx="5"
                fill={isDark ? 'rgba(17,19,22,0.9)' : 'rgba(255,255,255,0.94)'}
                stroke="var(--m-accent)"
                strokeOpacity="0.4"
                strokeWidth="1"
              />
              <text
                y="-23.5"
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="var(--m-accent-ink)"
                className="font-mono"
              >
                {telemetry.vKmS.toFixed(2)} км/с
              </text>
            </g>
          </g>
        </svg>
      </div>

      {/* Временной ползунок + 4 живых прибора телеметрии */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="m-label shrink-0">t = {telemetry.tCur.toFixed(2)} ч</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.001"
            value={progressT}
            onChange={(e) => {
              setPlaying(false);
              setProgressT(Number(e.target.value));
            }}
            className="flex-1 apple-range cursor-pointer"
          />
          <span className="m-kbd shrink-0 tabular-nums">{(progressT * 100).toFixed(1)}%</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="apple-well rounded-xl px-3 py-2 min-w-0">
            <div className="m-label">Расстояние r(t)</div>
            <div className="text-xs sm:text-sm font-mono font-semibold mt-0.5 tabular-nums truncate">
              {Math.round(telemetry.rKm).toLocaleString('ru-RU')} км
            </div>
            <div className="text-[11px] font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
              {telemetry.rEarthUnits.toFixed(2)}·rₑ (u = {telemetry.u.toFixed(4)})
            </div>
          </div>

          <div className="apple-well rounded-xl px-3 py-2 min-w-0">
            <div className="m-label">Скорость v(t)</div>
            <div
              className="text-xs sm:text-sm font-mono font-semibold mt-0.5 tabular-nums truncate"
              style={{ color: 'var(--m-accent-ink)' }}
            >
              {telemetry.vKmS.toFixed(3)} км/с
            </div>
            <div className="text-[11px] font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
              {(telemetry.vKmS * 3600).toFixed(0)} км/ч
            </div>
          </div>

          <div className="apple-well rounded-xl px-3 py-2 min-w-0">
            <div className="m-label">Ускорение g(r)</div>
            <div className="text-xs sm:text-sm font-mono font-semibold mt-0.5 tabular-nums truncate">
              {telemetry.gLocal < 0.1 ? telemetry.gLocal.toFixed(4) : telemetry.gLocal.toFixed(2)} м/с²
            </div>
            <div className="text-[11px] font-mono truncate" style={{ color: 'var(--m-ink-3)' }}>
              {((telemetry.gLocal / g0) * 100).toFixed(2)}% от g₀
            </div>
          </div>

          <div className="apple-well rounded-xl px-3 py-2 min-w-0">
            <div className="m-label">Физика особенности</div>
            <div className="text-xs font-mono font-semibold mt-0.5 truncate">
              {progressT < 0.2
                ? 'v ≈ 0 у старта (r → R)'
                : progressT > 0.92
                ? 'Лавинный разгон к Земле!'
                : 'Ускоренное падение'}
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--m-ink-3)' }}>
              {progressT < 0.2
                ? '1/v(r) → ∞ в точке r = R'
                : `Высота h = ${Math.round(telemetry.altitudeKm).toLocaleString('ru-RU')} км`}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
