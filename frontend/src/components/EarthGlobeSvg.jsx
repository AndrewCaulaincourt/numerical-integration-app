import React, { useEffect, useId, useMemo, useState } from 'react';

const DEG = Math.PI / 180;

/**
 * Упрощённые, но географически точные контуры материков [lon, lat] (градусы).
 * Подобраны так, чтобы на миниатюрном глобусе r ≈ 24–32 px безошибочно
 * читались Евразия, Африка, обе Америки, Гренландия, Австралия и Антарктида.
 */
const LAND_POLYGONS = [
  // Евразия (от Пиренеев и Скандинавии до Чукотки, Китая, Индии и Аравии)
  {
    id: 'eurasia',
    kind: 'land',
    pts: [
      [-9, 37], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [5, 60],
      [14, 68], [28, 71], [42, 67], [60, 70], [74, 73], [104, 77], [135, 72],
      [165, 69], [176, 65], [162, 58], [156, 51], [141, 54], [135, 43],
      [129, 35], [122, 39], [121, 31], [114, 22], [108, 16], [104, 2],
      [98, 16], [89, 22], [80, 10], [73, 19], [67, 25], [56, 26],
      [59, 22], [44, 13], [35, 29], [36, 36], [27, 37], [23, 38],
      [16, 40], [12, 44], [5, 43], [-5, 36],
    ],
  },
  // Великобритания
  {
    id: 'uk',
    kind: 'land',
    pts: [[-5, 50], [-6, 56], [-2, 58], [2, 53], [1, 51]],
  },
  // Япония
  {
    id: 'japan',
    kind: 'land',
    pts: [[130, 32], [136, 35], [141, 41], [144, 44], [140, 36], [132, 31]],
  },
  // Суматра + Борнео + Новая Гвинея (обобщённые острова архипелага)
  {
    id: 'borneo',
    kind: 'land',
    pts: [[109, 1], [116, 6], [119, 1], [115, -4], [110, -3]],
  },
  {
    id: 'newguinea',
    kind: 'land',
    pts: [[131, -2], [141, -3], [150, -9], [143, -9], [134, -5]],
  },
  // Африка
  {
    id: 'africa',
    kind: 'land',
    pts: [
      [-6, 35], [10, 37], [12, 33], [25, 32], [33, 31], [39, 21],
      [43, 12], [51, 11], [41, -2], [40, -15], [35, -25], [28, -33],
      [18, -34], [14, -22], [12, -6], [9, 4], [2, 6], [-8, 5],
      [-17, 15], [-16, 23], [-10, 30],
    ],
  },
  // Мадагаскар
  {
    id: 'madagascar',
    kind: 'land',
    pts: [[44, -25], [44, -17], [49, -12], [50, -18], [47, -25]],
  },
  // Северная и Центральная Америка
  {
    id: 'namerica',
    kind: 'land',
    pts: [
      [-166, 60], [-162, 70], [-136, 69], [-115, 68], [-94, 69], [-82, 62],
      [-64, 60], [-55, 52], [-66, 44], [-75, 36], [-81, 25], [-83, 30],
      [-97, 26], [-96, 19], [-87, 21], [-83, 10], [-78, 8], [-85, 11],
      [-93, 15], [-105, 20], [-112, 31], [-117, 33], [-124, 41], [-125, 49],
      [-138, 58], [-152, 59],
    ],
  },
  // Гренландия (ледник)
  {
    id: 'greenland',
    kind: 'ice',
    pts: [
      [-44, 60], [-53, 68], [-66, 77], [-46, 83], [-20, 81], [-19, 71], [-36, 65],
    ],
  },
  // Южная Америка
  {
    id: 'samerica',
    kind: 'land',
    pts: [
      [-78, 9], [-72, 12], [-61, 10], [-50, 1], [-35, -6], [-38, -15],
      [-42, -23], [-54, -34], [-65, -42], [-68, -54], [-74, -52], [-73, -38],
      [-71, -18], [-81, -5], [-79, 2],
    ],
  },
  // Австралия
  {
    id: 'australia',
    kind: 'land',
    pts: [
      [114, -22], [123, -16], [136, -12], [142, -11], [153, -26],
      [150, -37], [139, -36], [129, -32], [115, -34], [113, -26],
    ],
  },
  // Антарктида (полярная шапка)
  {
    id: 'antarctica',
    kind: 'ice',
    pts: [
      [-180, -75], [-140, -74], [-100, -72], [-62, -65], [-40, -74],
      [0, -70], [45, -69], [90, -68], [135, -67], [170, -72], [180, -75],
    ],
  },
];

// Пустынные зоны для реалистичной цветовой палитры (Сахара, Аравия, Австралия)
const DESERT_POLYGONS = [
  {
    id: 'sahara',
    pts: [[-15, 20], [-10, 29], [10, 32], [32, 30], [36, 20], [28, 15], [5, 14], [-12, 15]],
  },
  {
    id: 'arabia',
    pts: [[37, 29], [48, 29], [57, 22], [45, 14], [38, 22]],
  },
  {
    id: 'outback',
    pts: [[118, -24], [136, -21], [141, -29], [124, -30]],
  },
];

// Лёгкие облачные полосы (вращаются чуть быстрее суши для эффекта объёма)
const CLOUD_BANDS = [
  { id: 'c1', pts: [[-40, 48], [-15, 53], [12, 47], [24, 38], [5, 36], [-22, 40]] },
  { id: 'c2', pts: [[58, 28], [86, 32], [112, 24], [104, 16], [76, 18], [52, 21]] },
  { id: 'c3', pts: [[-130, 26], [-102, 33], [-76, 26], [-85, 17], [-114, 18]] },
  { id: 'c4', pts: [[-20, -32], [14, -28], [40, -36], [22, -43], [-12, -40]] },
  { id: 'c5', pts: [[126, -16], [156, -12], [174, -22], [154, -28], [124, -24]] },
];

// Крупные агломерации для мягкого ночного свечения городов на теневой стороне
const CITY_LIGHTS = [
  [2, 49], [13, 52], [37, 56], [29, 41], [31, 30],
  [77, 28], [73, 19], [116, 40], [121, 31], [139, 36],
  [-74, 41], [-88, 42], [-118, 34], [-99, 19], [-46, -23], [-58, -35],
];

/**
 * Предварительное разбиение длинных сегментов полигона, чтобы контуры
 * плавно огибали кривизну сферы без резких хорд.
 */
function subdivideGeoRing(pts, maxStepDeg = 7) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [lon1, lat1] = pts[i];
    const [lon2, lat2] = pts[(i + 1) % n];
    const dLon = lon2 - lon1;
    const dLat = lat2 - lat1;
    const dist = Math.hypot(dLon, dLat);
    const steps = Math.max(1, Math.ceil(dist / maxStepDeg));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([lon1 + dLon * t, lat1 + dLat * t]);
    }
  }
  return out;
}

const PRECOMP_LAND = LAND_POLYGONS.map((p) => ({ ...p, ring: subdivideGeoRing(p.pts, 6) }));
const PRECOMP_DESERT = DESERT_POLYGONS.map((p) => ({ ...p, ring: subdivideGeoRing(p.pts, 7) }));
const PRECOMP_CLOUDS = CLOUD_BANDS.map((p) => ({ ...p, ring: subdivideGeoRing(p.pts, 8) }));

// Направление солнечного света (слева сверху на зрителя)
const SUN_X = -0.58;
const SUN_Y = -0.36;
const SUN_Z = 0.73;

function projectPoint(lonDeg, latDeg, rotDeg, viewLatDeg = 16, tiltDeg = -13) {
  const lon = (lonDeg + rotDeg) * DEG;
  const lat = latDeg * DEG;
  const vLat = viewLatDeg * DEG;
  const tilt = tiltDeg * DEG;

  const cosLat = Math.cos(lat);
  const x0 = cosLat * Math.sin(lon);
  const y0 = -Math.sin(lat);
  const z0 = cosLat * Math.cos(lon);

  // Наклон камеры по широте (видим северное полушарие чуть сверху)
  const cosV = Math.cos(vLat);
  const sinV = Math.sin(vLat);
  const y1 = y0 * cosV + z0 * sinV;
  const z1 = -y0 * sinV + z0 * cosV;

  // Космический наклон оси Земли
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const x = x0 * cosT - y1 * sinT;
  const y = x0 * sinT + y1 * cosT;

  return { x, y, z: z1 };
}

/**
 * Ортографическая проекция сферического полигона с аккуратным отсечением по лимбу z >= 0
 * и замыканием вдоль кратчайшей дуги горизонта.
 */
function buildClippedPath(ring, rotDeg, cx, cy, r) {
  const pts = ring.map(([lon, lat]) => projectPoint(lon, lat, rotDeg));
  const n = pts.length;
  let hasFront = false;
  for (let i = 0; i < n; i++) {
    if (pts[i].z >= 0) {
      hasFront = true;
      break;
    }
  }
  if (!hasFront) return null;

  const clipped = [];
  let pendingExit = null;

  const pushLimbArc = (pFrom, pTo) => {
    const a1 = Math.atan2(pFrom.y, pFrom.x);
    const a2 = Math.atan2(pTo.y, pTo.x);
    const dA = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1));
    const steps = Math.max(2, Math.ceil(Math.abs(dA) / 0.18));
    for (let s = 1; s < steps; s++) {
      const a = a1 + (dA * s) / steps;
      clipped.push({ x: Math.cos(a) * 1.01, y: Math.sin(a) * 1.01 });
    }
  };

  // Находим первый индекс на передней полусфере, чтобы корректно замкнуть лимб
  let startIdx = 0;
  for (let i = 0; i < n; i++) {
    if (pts[i].z >= 0) {
      startIdx = i;
      break;
    }
  }

  for (let k = 0; k < n; k++) {
    const a = pts[(startIdx + k) % n];
    const b = pts[(startIdx + k + 1) % n];

    if (a.z >= 0 && b.z >= 0) {
      clipped.push(b);
    } else if (a.z >= 0 && b.z < 0) {
      const t = a.z / (a.z - b.z || 1e-6);
      const ix = a.x + (b.x - a.x) * t;
      const iy = a.y + (b.y - a.y) * t;
      const len = Math.hypot(ix, iy) || 1;
      const exitPt = { x: (ix / len) * 1.01, y: (iy / len) * 1.01 };
      clipped.push(exitPt);
      pendingExit = exitPt;
    } else if (a.z < 0 && b.z >= 0) {
      const t = a.z / (a.z - b.z || 1e-6);
      const ix = a.x + (b.x - a.x) * t;
      const iy = a.y + (b.y - a.y) * t;
      const len = Math.hypot(ix, iy) || 1;
      const enterPt = { x: (ix / len) * 1.01, y: (iy / len) * 1.01 };
      if (pendingExit) {
        pushLimbArc(pendingExit, enterPt);
        pendingExit = null;
      }
      clipped.push(enterPt);
      clipped.push(b);
    }
  }

  if (clipped.length < 3) return null;

  let d = '';
  for (let i = 0; i < clipped.length; i++) {
    const px = (cx + clipped[i].x * r).toFixed(2);
    const py = (cy + clipped[i].y * r).toFixed(2);
    d += i === 0 ? `M${px} ${py}` : `L${px} ${py}`;
  }
  return `${d}Z`;
}

/**
 * Миниатюрная 3D-модель Земли (Blue Marble в чистом SVG):
 * — реальные материки (Евразия, Африка, Америки, Австралия, Гренландия, Антарктида);
 * — пустынные массивы, полярные льды, дрейфующие облака;
 * — терминатор день/ночь, ночные огни городов и релеевское свечение атмосферы.
 *
 * Когда симуляция на паузе в t = 0 — планета плавно вращается сама (~12°/с).
 * Во время полёта болида (progressT > 0) Земля вращается синхронно с реальными
 * звёздными сутками (~4.85 оборота за 116.29 ч падения).
 */
export default function EarthGlobeSvg({
  cx,
  cy,
  r = 26,
  progressT = 0,
  exactHours = 116.2872,
  staticAngle = null,
}) {
  const uid = useId().replace(/:/g, '');
  const [idleAngle, setIdleAngle] = useState(-24);

  // Мягкое живое вращение глобуса, когда ползунок стоит на старте (progressT === 0)
  useEffect(() => {
    if (staticAngle !== null || progressT > 0.0005) return undefined;
    let rafId = null;
    let last = performance.now();
    let acc = 0;

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      acc += dt;
      // ~30 fps достаточно для шелковистого вращения миниатюрного глобуса
      if (acc >= 0.032) {
        const stepDeg = acc * 12; // 12°/сек (полный оборот за 30 сек)
        acc = 0;
        setIdleAngle((prev) => (prev + stepDeg) % 360);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [staticAngle, progressT]);

  // Реальный угол поворота Земли: при progressT > 0 вращается по звёздным суткам (23.9345 ч)
  const rotDeg =
    staticAngle !== null
      ? staticAngle
      : progressT > 0.0005
      ? (-24 + progressT * (exactHours / 23.9345) * 360) % 360
      : idleAngle;

  const cloudRotDeg = (rotDeg * 1.18 + 18) % 360;

  const { landPaths, icePaths, desertPaths, cloudPaths, nightCities } = useMemo(() => {
    const land = [];
    const ice = [];
    for (const p of PRECOMP_LAND) {
      const d = buildClippedPath(p.ring, rotDeg, cx, cy, r);
      if (!d) continue;
      if (p.kind === 'ice') ice.push({ id: p.id, d });
      else land.push({ id: p.id, d });
    }

    const deserts = [];
    for (const p of PRECOMP_DESERT) {
      const d = buildClippedPath(p.ring, rotDeg, cx, cy, r);
      if (d) deserts.push({ id: p.id, d });
    }

    const clouds = [];
    for (const p of PRECOMP_CLOUDS) {
      const d = buildClippedPath(p.ring, cloudRotDeg, cx, cy, r);
      if (d) clouds.push({ id: p.id, d });
    }

    const cities = [];
    for (let i = 0; i < CITY_LIGHTS.length; i++) {
      const [lon, lat] = CITY_LIGHTS[i];
      const pt = projectPoint(lon, lat, rotDeg);
      if (pt.z <= 0.12) continue;
      // Город светится только на ночной стороне (у терминатора и в тени)
      const sunDot = pt.x * SUN_X + pt.y * SUN_Y + pt.z * SUN_Z;
      if (sunDot < 0.08) {
        const glow = Math.min(1, (0.08 - sunDot) / 0.35);
        cities.push({
          id: i,
          x: cx + pt.x * r,
          y: cy + pt.y * r,
          opacity: (0.35 + glow * 0.6).toFixed(2),
        });
      }
    }

    return {
      landPaths: land,
      icePaths: ice,
      desertPaths: deserts,
      cloudPaths: clouds,
      nightCities: cities,
    };
  }, [rotDeg, cloudRotDeg, cx, cy, r]);

  const clipId = `earth-clip-${uid}`;
  const atmoId = `earth-atmo-${uid}`;
  const oceanId = `earth-ocean-${uid}`;
  const landId = `earth-land-${uid}`;
  const shadeId = `earth-shade-${uid}`;
  const rimId = `earth-rim-${uid}`;
  const blurId = `earth-cloud-blur-${uid}`;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>

        {/* Внешнее релеевское свечение атмосферы */}
        <radialGradient id={atmoId} cx="44%" cy="44%" r="56%">
          <stop offset="58%" stopColor="#38BDF8" stopOpacity="0.42" />
          <stop offset="78%" stopColor="#0EA5E9" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>

        {/* Океан с объёмным бликом от Солнца */}
        <radialGradient id={oceanId} cx="32%" cy="30%" r="74%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="28%" stopColor="#1D6FE8" />
          <stop offset="68%" stopColor="#103A8C" />
          <stop offset="100%" stopColor="#071633" />
        </radialGradient>

        {/* Суша с естественной зелёно-оливковой подсветкой */}
        <radialGradient id={landId} cx="32%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#6BBF6A" />
          <stop offset="45%" stopColor="#3C8D50" />
          <stop offset="82%" stopColor="#225738" />
          <stop offset="100%" stopColor="#102C20" />
        </radialGradient>

        {/* Терминатор (ночная тень на правом нижнем краю) */}
        <radialGradient id={shadeId} cx="28%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="46%" stopColor="#000000" stopOpacity="0" />
          <stop offset="76%" stopColor="#020617" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.86" />
        </radialGradient>

        {/* Тонкий голубой ободок атмосферы по солнечному краю (эффект Френеля) */}
        <radialGradient id={rimId} cx="48%" cy="48%" r="52%">
          <stop offset="80%" stopColor="#7DD3FC" stopOpacity="0" />
          <stop offset="94%" stopColor="#7DD3FC" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.72" />
        </radialGradient>

        <filter id={blurId} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="0.85" />
        </filter>
      </defs>

      {/* Внешняя корона атмосферы */}
      <circle cx={cx} cy={cy} r={r + 12} fill={`url(#${atmoId})`} />

      {/* Сфера планеты внутри clipPath */}
      <g clipPath={`url(#${clipId})`}>
        {/* 1. Океан */}
        <circle cx={cx} cy={cy} r={r} fill={`url(#${oceanId})`} />

        {/* 2. Материки */}
        {landPaths.map((p) => (
          <path
            key={p.id}
            d={p.d}
            fill={`url(#${landId})`}
            stroke="#86EFAC"
            strokeOpacity="0.16"
            strokeWidth="0.35"
            strokeLinejoin="round"
          />
        ))}

        {/* 3. Пустыни (Сахара, Аравия, Австралия) */}
        {desertPaths.map((p) => (
          <path
            key={p.id}
            d={p.d}
            fill="#D4B87A"
            fillOpacity="0.58"
            strokeLinejoin="round"
          />
        ))}

        {/* 4. Полярные льды и Гренландия */}
        {icePaths.map((p) => (
          <path
            key={p.id}
            d={p.d}
            fill="#E6F2FA"
            fillOpacity="0.9"
            strokeLinejoin="round"
          />
        ))}

        {/* 5. Дрейфующие облака */}
        <g filter={`url(#${blurId})`}>
          {cloudPaths.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill="#FFFFFF"
              fillOpacity="0.32"
            />
          ))}
        </g>

        {/* 6. Сферическое затенение день / ночь */}
        <circle cx={cx} cy={cy} r={r} fill={`url(#${shadeId})`} />

        {/* 7. Огни крупных городов на ночной стороне */}
        {nightCities.map((c) => (
          <circle
            key={c.id}
            cx={c.x.toFixed(2)}
            cy={c.y.toFixed(2)}
            r="0.85"
            fill="#FDE68A"
            fillOpacity={c.opacity}
          />
        ))}

        {/* 8. Атмосферный ободок Френеля */}
        <circle cx={cx} cy={cy} r={r} fill={`url(#${rimId})`} />
      </g>

      {/* Тончайшая внешняя кромка атмосферы */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="#93C5FD"
        strokeOpacity="0.48"
        strokeWidth="0.85"
      />
    </g>
  );
}
