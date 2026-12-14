import React, { useEffect, useRef, useState } from 'react';
import SlidingSegmented from './SlidingSegmented';

/**
 * Интерактивный 3D-просмотрщик тела вращения цепной линии y(x) = a·ch(x/a)
 * на чистом HTML5 HiDPI Canvas с Z-сортировкой, направленным освещением,
 * вращением мышкой в 360°, зумом и режимами: Поверхность / Каркас / Диски Римана (n слоёв).
 */
export default function Catenary3DViewer({ aParam = 1, bLimit = 1, nSlices = 16, exactVolume, theme = 'dark' }) {
  const canvasRef = useRef(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const rotRef = useRef({ yaw: -0.58, pitch: 0.34, zoom: 1.0 });

  const [renderMode, setRenderMode] = useState('surface'); // 'surface' | 'wireframe' | 'disks'
  const [autoSpin, setAutoSpin] = useState(true);
  const [hudAngles, setHudAngles] = useState({ yaw: -33, pitch: 19, zoom: 1.0 });

  const aVal = Math.max(0.05, Number(aParam) || 1);
  const bVal = Math.max(0.05, Number(bLimit) || 1);
  const diskCount = Math.min(Math.max(parseInt(nSlices, 10) || 16, 2), 48);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let rafId = null;
    let lastTime = performance.now();

    const getAccentRgb = () => {
      const raw = getComputedStyle(document.documentElement)
        .getPropertyValue('--m-accent-rgb')
        .trim();
      const parts = raw.split(',').map((s) => parseInt(s.trim(), 10));
      if (parts.length === 3 && parts.every(Number.isFinite)) return parts;
      return theme === 'dark' ? [212, 245, 74] : [110, 143, 0];
    };

    const yCat = (x) => aVal * Math.cosh(x / aVal);

    // Оцениваем масштаб, чтобы фигура всегда идеально вписывалась в область
    const maxR = yCat(bVal);
    const boundingRadius = Math.max(bVal * 0.62, maxR * 1.18, 0.5);

    const drawFrame = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (autoSpin && !dragRef.current.active) {
        rotRef.current.yaw += dt * 0.42;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 640;
      const cssH = canvas.clientHeight || 280;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      const [ar, ag, ab] = getAccentRgb();
      const isDark = theme === 'dark';
      const { yaw, pitch, zoom } = rotRef.current;

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const scale = (Math.min(cssW, cssH) * 0.38 * zoom) / boundingRadius;
      const cx = cssW * 0.5;
      const cy = cssH * 0.51;
      const fov = 5.2 * boundingRadius;

      const project = (x, y, z) => {
        // Центрируем вдоль оси X
        const xc = x - bVal * 0.5;
        // Поворот вокруг вертикальной оси Y (yaw)
        const x1 = xc * cosY + z * sinY;
        const z1 = -xc * sinY + z * cosY;
        // Наклон вокруг оси X (pitch)
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;

        const persp = fov / (fov + z2 + boundingRadius * 1.6);
        return {
          sx: cx + x1 * scale * persp,
          sy: cy - y2 * scale * persp,
          z: z2,
          x3: x1,
          y3: y2,
          z3: z2,
        };
      };

      // Ось вращения Ox (пунктир)
      const axisA = project(-bVal * 0.25, 0, 0);
      const axisB = project(bVal * 1.28, 0, 0);
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(19,20,22,0.24)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(axisA.sx, axisA.sy);
      ctx.lineTo(axisB.sx, axisB.sy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(19,20,22,0.58)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('Ox →', axisB.sx + 4, axisB.sy + 3);
      ctx.restore();

      // Источник света (нормированный вектор)
      const lx = -0.45;
      const ly = 0.72;
      const lz = -0.52;

      const quads = [];

      if (renderMode === 'disks') {
        // Режим «Диски Римана»: n ступенчатых цилиндрических дисков
        const segTheta = 28;
        const dx = bVal / diskCount;
        for (let i = 0; i < diskCount; i++) {
          const x0 = i * dx;
          const x1 = (i + 1) * dx;
          const xMid = (x0 + x1) * 0.5;
          const r = yCat(xMid);

          for (let j = 0; j < segTheta; j++) {
            const t0 = (j / segTheta) * Math.PI * 2;
            const t1 = ((j + 1) / segTheta) * Math.PI * 2;
            const p00 = project(x0, r * Math.cos(t0), r * Math.sin(t0));
            const p10 = project(x1, r * Math.cos(t0), r * Math.sin(t0));
            const p11 = project(x1, r * Math.cos(t1), r * Math.sin(t1));
            const p01 = project(x0, r * Math.cos(t1), r * Math.sin(t1));

            const ux = p10.x3 - p00.x3;
            const uy = p10.y3 - p00.y3;
            const uz = p10.z3 - p00.z3;
            const vx = p01.x3 - p00.x3;
            const vy = p01.y3 - p00.y3;
            const vz = p01.z3 - p00.z3;
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            nx /= nLen;
            ny /= nLen;
            nz /= nLen;

            const diff = Math.abs(nx * lx + ny * ly + nz * lz);
            const zAvg = (p00.z + p10.z + p11.z + p01.z) * 0.25;
            quads.push({
              pts: [p00, p10, p11, p01],
              z: zAvg,
              diff,
              edge: true,
              ring: i % 2 === 0,
            });
          }
        }
      } else {
        // Режимы «Поверхность» и «Каркас» — гладкий катеноид
        const segX = 24;
        const segTheta = 32;
        const grid = [];

        for (let i = 0; i <= segX; i++) {
          const x = (i / segX) * bVal;
          const r = yCat(x);
          const row = [];
          for (let j = 0; j <= segTheta; j++) {
            const th = (j / segTheta) * Math.PI * 2;
            row.push(project(x, r * Math.cos(th), r * Math.sin(th)));
          }
          grid.push(row);
        }

        for (let i = 0; i < segX; i++) {
          for (let j = 0; j < segTheta; j++) {
            const p00 = grid[i][j];
            const p10 = grid[i + 1][j];
            const p11 = grid[i + 1][j + 1];
            const p01 = grid[i][j + 1];

            const ux = p10.x3 - p00.x3;
            const uy = p10.y3 - p00.y3;
            const uz = p10.z3 - p00.z3;
            const vx = p01.x3 - p00.x3;
            const vy = p01.y3 - p00.y3;
            const vz = p01.z3 - p00.z3;
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            const nLen = Math.hypot(nx, ny, nz) || 1;
            nx /= nLen;
            ny /= nLen;
            nz /= nLen;

            const diff = Math.abs(nx * lx + ny * ly + nz * lz);
            const spec = Math.pow(Math.max(0, -nz), 5) * 0.4;
            const zAvg = (p00.z + p10.z + p11.z + p01.z) * 0.25;
            quads.push({
              pts: [p00, p10, p11, p01],
              z: zAvg,
              diff,
              spec,
              meridian: j % 4 === 0,
              parallel: i % 4 === 0,
            });
          }
        }
      }

      // Painter's algorithm: сортировка от дальних граней к ближним
      quads.sort((q1, q2) => q2.z - q1.z);

      for (let i = 0; i < quads.length; i++) {
        const q = quads[i];
        const [a, b, c, d] = q.pts;

        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.lineTo(c.sx, c.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.closePath();

        if (renderMode === 'wireframe') {
          const depthAlpha = Math.max(0.14, Math.min(0.85, 0.55 - q.z / (boundingRadius * 4)));
          ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(depthAlpha * 0.09).toFixed(3)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${(depthAlpha * (q.meridian || q.parallel ? 0.92 : 0.34)).toFixed(3)})`;
          ctx.lineWidth = q.meridian || q.parallel ? 1.1 : 0.55;
          ctx.stroke();
        } else if (renderMode === 'disks') {
          const shade = 0.28 + q.diff * 0.62;
          const tint = q.ring ? 1.0 : 0.82;
          const fr = Math.min(255, Math.round(ar * shade * tint + (isDark ? 12 : 42)));
          const fg = Math.min(255, Math.round(ag * shade * tint + (isDark ? 14 : 44)));
          const fb = Math.min(255, Math.round(ab * shade * tint + (isDark ? 18 : 48)));
          ctx.fillStyle = `rgba(${fr}, ${fg}, ${fb}, ${isDark ? 0.78 : 0.72})`;
          ctx.fill();
          ctx.strokeStyle = isDark
            ? `rgba(${ar}, ${ag}, ${ab}, 0.28)`
            : `rgba(19, 20, 22, 0.16)`;
          ctx.lineWidth = 0.65;
          ctx.stroke();
        } else {
          const shade = 0.24 + q.diff * 0.68;
          const sp = q.spec || 0;
          const fr = Math.min(255, Math.round(ar * shade + sp * 210 + (isDark ? 10 : 35)));
          const fg = Math.min(255, Math.round(ag * shade + sp * 210 + (isDark ? 12 : 38)));
          const fb = Math.min(255, Math.round(ab * shade + sp * 210 + (isDark ? 16 : 42)));
          ctx.fillStyle = `rgba(${fr}, ${fg}, ${fb}, ${isDark ? 0.84 : 0.78})`;
          ctx.fill();
          ctx.strokeStyle = isDark
            ? `rgba(255, 255, 255, ${q.meridian || q.parallel ? 0.14 : 0.04})`
            : `rgba(19, 20, 22, ${q.meridian || q.parallel ? 0.12 : 0.03})`;
          ctx.lineWidth = 0.55;
          ctx.stroke();
        }
      }

      // Торцевые кольца (x = 0 и x = b) для визуальной чёткости краёв
      [0, bVal].forEach((xEnd) => {
        const rEnd = yCat(xEnd);
        ctx.beginPath();
        for (let j = 0; j <= 48; j++) {
          const th = (j / 48) * Math.PI * 2;
          const pt = project(xEnd, rEnd * Math.cos(th), rEnd * Math.sin(th));
          if (j === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.92)`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });

      ctx.restore();

      if (autoSpin) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    const onResize = () => {
      if (!autoSpin) window.requestAnimationFrame(drawFrame);
    };
    window.addEventListener('resize', onResize);

    // Сохраняем перерисовку по требованию для drag/zoom при остановленном autoSpin
    canvas._redraw = () => window.requestAnimationFrame(drawFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [aVal, bVal, diskCount, renderMode, autoSpin, theme]);

  const syncHud = () => {
    const yawDeg = Math.round(((rotRef.current.yaw * 180) / Math.PI) % 360);
    const pitchDeg = Math.round((rotRef.current.pitch * 180) / Math.PI);
    setHudAngles({ yaw: yawDeg, pitch: pitchDeg, zoom: Number(rotRef.current.zoom.toFixed(2)) });
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    rotRef.current.yaw += dx * 0.009;
    rotRef.current.pitch = Math.max(-1.35, Math.min(1.35, rotRef.current.pitch + dy * 0.008));
    syncHud();
    if (!autoSpin) canvasRef.current?._redraw?.();
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleZoom = (delta) => {
    rotRef.current.zoom = Math.max(0.65, Math.min(1.85, rotRef.current.zoom + delta));
    syncHud();
    if (!autoSpin) canvasRef.current?._redraw?.();
  };

  const handleReset = () => {
    rotRef.current = { yaw: -0.58, pitch: 0.34, zoom: 1.0 };
    syncHud();
    if (!autoSpin) canvasRef.current?._redraw?.();
  };

  return (
    <section className="apple-card rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="m-ch-tag">3D · CATENOID</span>
          <h3 className="text-sm sm:text-base font-semibold tracking-tight">
            Интерактивная 3D-модель тела вращения
          </h3>
          <span className="text-xs hidden sm:inline" style={{ color: 'var(--m-ink-3)' }}>
            (крутите мышкой в 360°)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SlidingSegmented
            size="sm"
            ariaLabel="Режим 3D-отрисовки катеноида"
            value={renderMode}
            onChange={setRenderMode}
            options={[
              { value: 'surface', label: 'Поверхность' },
              { value: 'wireframe', label: 'Каркас' },
              { value: 'disks', label: `Диски (${diskCount})` },
            ]}
          />
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className="apple-btn-secondary px-2.5 py-1.5 text-xs font-mono cursor-pointer inline-grid place-items-center whitespace-nowrap"
            style={autoSpin ? { color: 'var(--m-accent-ink)', borderColor: 'rgba(var(--m-accent-rgb), 0.45)' } : undefined}
          >
            <span className="col-start-1 row-start-1 invisible select-none" aria-hidden="true">
              ▶ Вращать
            </span>
            <span className="col-start-1 row-start-1">
              {autoSpin ? '⏸ Стоп' : '▶ Вращать'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleZoom(0.18)}
            title="Приблизить"
            className="apple-btn-secondary w-8 px-0 py-1.5 text-xs font-mono cursor-pointer inline-flex items-center justify-center"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-0.18)}
            title="Отдалить"
            className="apple-btn-secondary w-8 px-0 py-1.5 text-xs font-mono cursor-pointer inline-flex items-center justify-center"
          >
            −
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="apple-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer"
          >
            Сброс
          </button>
        </div>
      </div>

      <div className="apple-canvas m-scope-frame rounded-xl relative overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={handleReset}
          className="w-full h-[270px] sm:h-[300px] block cursor-grab active:cursor-grabbing touch-none select-none"
        />

        {/* Инженерный HUD внизу 3D-вьюпорта */}
        <div
          className="pointer-events-none absolute bottom-2.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
          style={{ color: 'var(--m-ink-3)' }}
        >
          <span>
            YAW {hudAngles.yaw}° · PITCH {hudAngles.pitch}° · ZOOM {hudAngles.zoom.toFixed(2)}×
          </span>
          <span style={{ color: 'var(--m-accent-ink)' }}>
            {renderMode === 'disks'
              ? `Сумма Римана: ${diskCount} цилиндров`
              : exactVolume != null
              ? `V = ${exactVolume.toFixed(6)} ед³`
              : `a = ${aVal}, b = ${bVal}`}
          </span>
        </div>
      </div>
    </section>
  );
}
