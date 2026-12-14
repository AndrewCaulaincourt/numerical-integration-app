import React, { useEffect, useMemo, useState } from 'react';
import { playTick } from '../utils/studioAudio';

/**
 * Тепловая карта расширенной матрицы (A | B) + пошаговый плеер исключения Гаусса.
 * Показывает ведущий элемент (PIVOT), ведущую строку, обнуляемые ячейки столбца
 * и логарифмическую цветовую карту знаков и величин элементов матрицы на каждом шаге.
 */
export default function SlaeHeatmapPlayer({ currentSolution }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Собираем последовательность кадров: Шаг 0 (исходная A|B) + все шаги прямого хода
  const frames = useMemo(() => {
    if (!currentSolution?.initial_augmented) return [];
    const list = [
      {
        title: 'Шаг 0 · Исходная расширенная матрица (A | B)',
        desc: 'Начальная система до начала прямого хода. Подготовлен выбор первого ведущего элемента a₁₁.',
        matrix: currentSolution.initial_augmented,
        pivotIdx: 0,
        isInitial: true,
        multipliers: [],
      },
    ];
    (currentSolution.forward_steps || []).forEach((st, idx) => {
      list.push({
        title: `Шаг ${idx + 1} · ${st.action}`,
        desc:
          st.multipliers && st.multipliers.length > 0
            ? `Множители: ${st.multipliers
                .map((m) => `${m.label || `стр.${m.row}`} = ${Number(m.factor).toFixed(4)}`)
                .join(' · ')}`
            : 'Нормировка ведущей строки и обнуление столбца.',
        matrix: st.matrix,
        pivotIdx: idx,
        isInitial: false,
        multipliers: st.multipliers || [],
      });
    });
    return list;
  }, [currentSolution]);

  // Автопроигрывание шагов (сброс при смене матрицы обеспечивается key в родителе)
  useEffect(() => {
    if (!playing || frames.length <= 1) return undefined;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        playTick();
        return prev + 1;
      });
    }, 1150);
    return () => clearInterval(timer);
  }, [playing, frames.length]);

  const safeIdx = Math.min(stepIdx, Math.max(0, frames.length - 1));
  const activeFrame = frames[safeIdx];

  const maxAbs = useMemo(() => {
    if (!activeFrame?.matrix) return 1;
    let m = 1e-9;
    activeFrame.matrix.forEach((row) =>
      row.forEach((v) => {
        const av = Math.abs(Number(v) || 0);
        if (av > m) m = av;
      })
    );
    return m;
  }, [activeFrame]);

  if (!currentSolution || !activeFrame) return null;

  const n = activeFrame.matrix.length;
  const isJordan = currentSolution.method === 'gauss_jordan';

  const getCellStyle = (val, i, j) => {
    const absV = Math.abs(Number(val) || 0);
    const isPivot = i === activeFrame.pivotIdx && j === activeFrame.pivotIdx;
    const isZero = absV < 1e-12;
    const isEliminatedTarget =
      !activeFrame.isInitial &&
      j === activeFrame.pivotIdx &&
      ((isJordan && i !== activeFrame.pivotIdx) || (!isJordan && i > activeFrame.pivotIdx));
    const isPivotRow = i === activeFrame.pivotIdx;
    const isBCol = j === n;

    if (isPivot) {
      return {
        backgroundColor: 'rgba(var(--m-accent-rgb), 0.24)',
        borderColor: 'var(--m-accent)',
        color: 'var(--m-accent-ink)',
        boxShadow: '0 0 14px -4px rgba(var(--m-accent-rgb), 0.65)',
      };
    }

    if (isZero) {
      return {
        backgroundColor: 'var(--m-well)',
        borderColor: isEliminatedTarget ? 'rgba(var(--m-accent-rgb), 0.35)' : 'var(--m-border-subtle)',
        color: 'var(--m-ink-4)',
      };
    }

    // Логарифмическая шкала интенсивности тепловой карты
    const norm = Math.min(1, Math.log1p(absV) / Math.log1p(maxAbs));
    const alpha = (0.07 + norm * 0.24).toFixed(3);

    if (val < 0) {
      return {
        backgroundColor: `rgba(255, 91, 61, ${alpha})`,
        borderColor: isPivotRow ? 'rgba(var(--m-accent-rgb), 0.32)' : 'var(--m-border-subtle)',
        color: 'var(--m-ink)',
      };
    }

    if (isBCol) {
      return {
        backgroundColor: `rgba(var(--m-accent-rgb), ${(0.08 + norm * 0.16).toFixed(3)})`,
        borderColor: isPivotRow ? 'rgba(var(--m-accent-rgb), 0.45)' : 'var(--m-border-strong)',
        color: 'var(--m-accent-ink)',
      };
    }

    return {
      backgroundColor: `rgba(56, 189, 248, ${alpha})`,
      borderColor: isPivotRow ? 'rgba(var(--m-accent-rgb), 0.32)' : 'var(--m-border-subtle)',
      color: 'var(--m-ink)',
    };
  };

  const handleStep = (next) => {
    setPlaying(false);
    setStepIdx(Math.max(0, Math.min(frames.length - 1, next)));
  };

  const handleTogglePlay = () => {
    if (safeIdx >= frames.length - 1) {
      setStepIdx(0);
      setPlaying(true);
    } else {
      setPlaying((v) => !v);
    }
  };

  return (
    <section className="apple-card rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="m-ch-tag">MAT-01 · HEATMAP PLAYER</span>
            <h3 className="text-sm sm:text-base font-semibold tracking-tight">
              Тепловая карта матрицы и плеер шагов Гаусса
            </h3>
          </div>
          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--m-ink-3)' }}>
            {activeFrame.title}
          </p>
        </div>

        {/* Транспортные кнопки плеера */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleStep(0)}
            disabled={safeIdx === 0}
            title="К исходной матрице"
            className="apple-btn-secondary px-2 py-1.5 text-xs font-mono cursor-pointer disabled:opacity-40"
          >
            ⏮
          </button>
          <button
            type="button"
            onClick={() => handleStep(safeIdx - 1)}
            disabled={safeIdx === 0}
            title="Предыдущий шаг"
            className="apple-btn-secondary px-2.5 py-1.5 text-xs font-mono cursor-pointer disabled:opacity-40"
          >
            ◀ Шаг
          </button>
          <button
            type="button"
            onClick={handleTogglePlay}
            className="apple-btn-primary px-3 py-1.5 text-xs font-semibold cursor-pointer inline-grid place-items-center whitespace-nowrap"
          >
            <span className="col-start-1 row-start-1 invisible select-none" aria-hidden="true">
              ↺ Повтор
            </span>
            <span className="col-start-1 row-start-1">
              {playing ? '⏸ Стоп' : safeIdx >= frames.length - 1 ? '↺ Повтор' : '▶ Авто'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleStep(safeIdx + 1)}
            disabled={safeIdx >= frames.length - 1}
            title="Следующий шаг"
            className="apple-btn-secondary px-2.5 py-1.5 text-xs font-mono cursor-pointer disabled:opacity-40"
          >
            Шаг ▶
          </button>
          <button
            type="button"
            onClick={() => handleStep(frames.length - 1)}
            disabled={safeIdx >= frames.length - 1}
            title="К финальной матрице прямого хода"
            className="apple-btn-secondary px-2 py-1.5 text-xs font-mono cursor-pointer disabled:opacity-40"
          >
            ⏭
          </button>
          <span className="m-kbd ml-1 tabular-nums">
            {safeIdx} / {frames.length - 1}
          </span>
        </div>
      </div>

      {/* Тепловая сетка расширенной матрицы (A | B) */}
      <div className="apple-canvas m-scope-frame rounded-xl p-3.5 sm:p-4 overflow-x-auto apple-scroll">
        <div
          className="grid gap-2 min-w-[26rem]"
          style={{
            gridTemplateColumns: `3rem repeat(${n}, minmax(4.5rem, 1fr)) 10px minmax(5rem, 1.1fr)`,
          }}
        >
          {/* Заголовки столбцов */}
          <div className="text-[11px] font-mono flex items-center justify-center" style={{ color: 'var(--m-ink-4)' }}>
            i \ j
          </div>
          {Array.from({ length: n }, (_, j) => (
            <div
              key={`h-${j}`}
              className="text-[11px] font-mono text-center py-0.5 rounded-md"
              style={{
                color: j === activeFrame.pivotIdx ? 'var(--m-accent-ink)' : 'var(--m-ink-3)',
                backgroundColor: j === activeFrame.pivotIdx ? 'rgba(var(--m-accent-rgb), 0.1)' : 'transparent',
              }}
            >
              x<sub>{j + 1}</sub>
            </div>
          ))}
          <div />
          <div className="text-[11px] font-mono text-center py-0.5 font-semibold" style={{ color: 'var(--m-accent-ink)' }}>
            {activeFrame.isInitial ? 'B' : 'B̃'}
          </div>

          {/* Строки матрицы */}
          {activeFrame.matrix.map((row, i) => (
            <React.Fragment key={`r-${i}`}>
              <div
                className="text-[11px] font-mono flex items-center justify-center rounded-lg"
                style={{
                  color: i === activeFrame.pivotIdx ? 'var(--m-accent-ink)' : 'var(--m-ink-3)',
                  backgroundColor: i === activeFrame.pivotIdx ? 'rgba(var(--m-accent-rgb), 0.1)' : 'transparent',
                }}
              >
                i={i + 1}
              </div>

              {row.slice(0, n).map((val, j) => {
                const isPivot = i === activeFrame.pivotIdx && j === activeFrame.pivotIdx;
                const absV = Math.abs(Number(val) || 0);
                return (
                  <div
                    key={`c-${i}-${j}`}
                    className="relative rounded-xl border px-2 py-2.5 text-center font-mono text-xs tabular-nums transition-all duration-300"
                    style={getCellStyle(val, i, j)}
                    title={`a[${i + 1},${j + 1}] = ${Number(val).toFixed(6)}`}
                  >
                    {isPivot && (
                      <span
                        className="absolute top-1 right-1.5 text-[8px] font-semibold tracking-wider uppercase"
                        style={{ color: 'var(--m-accent-ink)' }}
                      >
                        PIVOT
                      </span>
                    )}
                    <span className={isPivot ? 'font-bold' : absV < 1e-12 ? 'opacity-65' : 'font-medium'}>
                      {absV < 1e-12 ? '0.000' : Number(val).toFixed(3)}
                    </span>
                  </div>
                );
              })}

              {/* Вертикальный разделитель A | B */}
              <div className="flex items-center justify-center">
                <span className="w-[1px] h-full block" style={{ backgroundColor: 'var(--m-border-strong)' }} />
              </div>

              {/* Столбец B */}
              <div
                className="rounded-xl border px-2 py-2.5 text-center font-mono text-xs font-semibold tabular-nums transition-all duration-300"
                style={getCellStyle(row[n], i, n)}
                title={`b[${i + 1}] = ${Number(row[n]).toFixed(6)}`}
              >
                {Number(row[n]).toFixed(3)}
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Пояснение шага и легенда тепловой карты */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono truncate max-w-full" style={{ color: 'var(--m-ink-2)' }}>
          {activeFrame.desc}
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] shrink-0" style={{ color: 'var(--m-ink-3)' }}>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm border" style={{ backgroundColor: 'rgba(var(--m-accent-rgb), 0.25)', borderColor: 'var(--m-accent)' }} />
            Ведущий (Pivot)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'rgba(56, 189, 248, 0.35)' }} />
            Полож. (+)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'rgba(255, 91, 61, 0.35)' }} />
            Отриц. (−)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm border" style={{ backgroundColor: 'var(--m-well)', borderColor: 'var(--m-border-strong)' }} />
            Обнулено (0)
          </span>
        </div>
      </div>
    </section>
  );
}
