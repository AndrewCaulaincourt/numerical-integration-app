/**
 * Mullion Studio Tactile Sound Engine (Web Audio API)
 * Синтезирует ультра-тихие, сухие приборные микро-щелчки и мягкий гармонический
 * отклик завершения расчёта без внешних аудиофайлов и задержек.
 */

const STORAGE_KEY = 'mullion-sound';

let audioCtx = null;
let enabled = (() => {
  if (typeof window === 'undefined') return true;
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === null ? true : saved === 'on';
})();

let userInteracted = false;
let lastTickAt = 0;
let lastDoneAt = 0;

if (typeof window !== 'undefined') {
  const markGesture = () => {
    userInteracted = true;
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', markGesture, { passive: true, capture: true });
  window.addEventListener('keydown', markGesture, { passive: true, capture: true });
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  return enabled;
}

export function setSoundEnabled(next) {
  enabled = Boolean(next);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  }
}

/**
 * Короткий сухой механический тик (~16 мс) — переключение вкладок, плашек, пресетов.
 */
export function playTick() {
  if (!enabled || !userInteracted) return;
  const nowMs = performance.now();
  if (nowMs - lastTickAt < 30) return;
  lastTickAt = nowMs;

  const ctx = getContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;

    // 1. Точечный высокочастотный импульс (механический щелчок энкодера)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1480, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.015);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.032, t + 0.0018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.02);
  } catch {
    // Ignore audio context edge errors
  }
}

/**
 * Щелчок тумблера (вверх при включении, вниз при выключении).
 */
export function playSwitch(isOn = true, force = false) {
  if ((!enabled && !force) || (!userInteracted && !force)) return;
  const nowMs = performance.now();
  lastTickAt = nowMs;

  const ctx = getContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    if (isOn) {
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(840, t + 0.032);
    } else {
      osc.frequency.setValueAtTime(680, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.032);
    }

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.038, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.045);
  } catch {
    // Ignore
  }
}

/**
 * Тактильное нажатие главной аппаратной кнопки расчёта (~34 мс).
 */
export function playComputeStart() {
  if (!enabled || !userInteracted) return;
  const nowMs = performance.now();
  lastTickAt = nowMs;

  const ctx = getContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;

    // Мягкий низко-средний корпус клавиши
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(240, t);
    bodyOsc.frequency.exponentialRampToValueAtTime(125, t + 0.032);

    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.linearRampToValueAtTime(0.046, t + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(t);
    bodyOsc.stop(t + 0.042);

    // Деликатный верхний клик контакта
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1650, t);
    clickOsc.frequency.exponentialRampToValueAtTime(920, t + 0.012);

    clickGain.gain.setValueAtTime(0.0001, t);
    clickGain.gain.linearRampToValueAtTime(0.022, t + 0.0015);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(t);
    clickOsc.stop(t + 0.018);
  } catch {
    // Ignore
  }
}

/**
 * Мягкий студийный гармонический отклик (квинта D5 → A5) по завершении расчёта.
 */
export function playComputeDone() {
  if (!enabled || !userInteracted) return;
  const nowMs = performance.now();
  if (nowMs - lastDoneAt < 280) return;
  lastDoneAt = nowMs;

  const ctx = getContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const notes = [
      { freq: 587.33, delay: 0, dur: 0.11, peak: 0.028 }, // D5
      { freq: 880.0, delay: 0.052, dur: 0.15, peak: 0.032 }, // A5
    ];

    notes.forEach(({ freq, delay, dur, peak }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);

      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(peak, t + delay + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.01);
    });
  } catch {
    // Ignore
  }
}

/**
 * Короткий светлый двойной отклик при копировании таблицы / значения в буфер.
 */
export function playCopy() {
  if (!enabled || !userInteracted) return;
  const ctx = getContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const notes = [
      { freq: 987.77, delay: 0, dur: 0.065, peak: 0.022 }, // B5
      { freq: 1318.51, delay: 0.042, dur: 0.09, peak: 0.025 }, // E6
    ];

    notes.forEach(({ freq, delay, dur, peak }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);

      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(peak, t + delay + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.01);
    });
  } catch {
    // Ignore
  }
}

/**
 * Мягкий нисходящий сброс («смахивание») для кнопок «Очистить» и удаления строк.
 */
export function playClear() {
  if (!enabled || !userInteracted) return;
  const nowMs = performance.now();
  lastTickAt = nowMs;

  const ctx = getContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;

    // 1. Сухой нисходящий импульс сброса
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.055);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.038, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.062);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.068);

    // 2. Тихий завершающий «хвостик» подтверждения очистки
    const tail = ctx.createOscillator();
    const tailGain = ctx.createGain();
    tail.type = 'sine';
    tail.frequency.setValueAtTime(310, t + 0.036);
    tail.frequency.exponentialRampToValueAtTime(140, t + 0.088);

    tailGain.gain.setValueAtTime(0.0001, t + 0.036);
    tailGain.gain.linearRampToValueAtTime(0.024, t + 0.044);
    tailGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

    tail.connect(tailGain);
    tailGain.connect(ctx.destination);
    tail.start(t + 0.036);
    tail.stop(t + 0.1);
  } catch {
    // Ignore
  }
}
