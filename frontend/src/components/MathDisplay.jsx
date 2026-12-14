import React from 'react';

/**
 * Настоящая многоэтажная математическая дробь.
 */
export function Frac({ num, den, compact = false }) {
  return (
    <span
      className={`inline-flex flex-col items-center align-middle mx-0.5 leading-none ${
        compact ? 'text-[0.82em]' : 'text-[0.9em]'
      }`}
      style={{ verticalAlign: 'middle' }}
    >
      <span
        className="px-1 pb-[2px] border-b text-center whitespace-nowrap"
        style={{ borderColor: 'currentColor' }}
      >
        {num}
      </span>
      <span className="px-1 pt-[2px] text-center whitespace-nowrap">{den}</span>
    </span>
  );
}

/**
 * Настоящий высокий знак интеграла с верхним и нижним пределами.
 */
export function Integral({ lower, upper }) {
  return (
    <span className="inline-flex items-center align-middle mr-1 select-none" style={{ verticalAlign: 'middle' }}>
      <span className="font-serif italic text-[1.9em] leading-none font-normal" style={{ lineHeight: 0.9 }}>
        ∫
      </span>
      {(lower != null || upper != null) && (
        <span className="inline-flex flex-col justify-between text-[0.65em] leading-tight -ml-0.5 mr-0.5 self-stretch py-[1px]">
          <span className="leading-none">{upper}</span>
          <span className="leading-none">{lower}</span>
        </span>
      )}
    </span>
  );
}

/**
 * Настоящий знак квадратного корня с SVG-галочкой и верхней чертой (vinculum).
 */
export function Sqrt({ children }) {
  return (
    <span className="inline-flex items-stretch align-middle mx-0.5" style={{ verticalAlign: 'middle' }}>
      <svg
        viewBox="0 0 12 24"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="w-[0.7em] shrink-0 overflow-visible"
        style={{ height: 'auto', minHeight: '1.25em' }}
      >
        <path
          d="M 1 14 L 4 14 L 6.5 22 L 11.5 1 L 12 1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        className="border-t pt-[2px] px-1 inline-flex items-center"
        style={{ borderColor: 'currentColor', borderTopWidth: '1.25px' }}
      >
        {children}
      </span>
    </span>
  );
}

/**
 * Большие масштабируемые скобки или знак модуля.
 */
export function Delim({ left = '(', right = ')', tall = false, children }) {
  return (
    <span className="inline-flex items-center align-middle" style={{ verticalAlign: 'middle' }}>
      <span className={tall ? 'font-serif text-[1.65em] leading-none font-light mx-[1px]' : 'mx-[1px]'}>
        {left}
      </span>
      <span className="inline-flex items-center">{children}</span>
      <span className={tall ? 'font-serif text-[1.65em] leading-none font-light mx-[1px]' : 'mx-[1px]'}>
        {right}
      </span>
    </span>
  );
}

/**
 * Курсивная математическая переменная.
 */
export function V({ children }) {
  return <span className="font-serif italic">{children}</span>;
}

/**
 * Прямой оператор / функция (sin, sh, ch, arcsin, русские индексы).
 */
export function Op({ children }) {
  return <span className="font-serif not-italic">{children}</span>;
}

/**
 * Переменная с нижним/верхним индексом.
 */
export function Sym({ base, sub, sup, uprightBase = false }) {
  return (
    <span className="inline-flex items-baseline whitespace-nowrap">
      <span className={uprightBase ? 'font-serif not-italic' : 'font-serif italic'}>{base}</span>
      {sub != null && (
        <sub className="text-[0.68em] leading-none font-serif not-italic ml-[0.5px]">{sub}</sub>
      )}
      {sup != null && (
        <sup className="text-[0.68em] leading-none font-serif not-italic ml-[0.5px]">{sup}</sup>
      )}
    </span>
  );
}

/**
 * Оформление числа в научной нотации: 9.393 · 10⁻¹ вместо 9.393e-1.
 */
export function SciNum({ value, digits = 3 }) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const [mantissa, expStr] = value.toExponential(digits).split('e');
  const exp = parseInt(expStr, 10);
  const sign = exp < 0 ? '−' : '';
  return (
    <span className="whitespace-nowrap tabular-nums">
      {mantissa}·10<sup className="text-[0.72em]">{sign}{Math.abs(exp)}</sup>
    </span>
  );
}

/**
 * Контейнер для вынесенной математической формулы.
 */
export function FormulaBox({ children, className = '' }) {
  return (
    <div
      className={`apple-well m-scope-frame m-scope-frame-sm rounded-xl px-4 py-3 flex flex-wrap items-center justify-center gap-y-2 text-[0.95rem] font-serif overflow-x-auto apple-scroll ${className}`}
    >
      {children}
    </div>
  );
}
