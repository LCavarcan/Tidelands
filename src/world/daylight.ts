import { STEP_SECONDS } from '../engine/core/units';

/** Uma hora do jogo dura um minuto real; toda vila começa às 8 h. */
const SECONDS_PER_HOUR = 60;
const FIRST_HOUR = 8;

export function gameTime(step: number): { day: number; hour: number } {
  const hours = (step * STEP_SECONDS) / SECONDS_PER_HOUR + FIRST_HOUR;
  return { day: Math.floor(hours / 24) + 1, hour: hours % 24 };
}

/** 0 de dia, 1 no meio da noite, com transição ao amanhecer (5-7 h) e ao anoitecer (18-20 h). */
export function darkness(hour: number): number {
  const ramp = (from: number, to: number) => Math.min(1, Math.max(0, (hour - from) / (to - from)));
  return hour < 12 ? 1 - ramp(5, 7) : ramp(18, 20);
}
