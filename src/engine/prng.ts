export const DEFAULT_SIM_SEED = 491337;

export function nextSeededRandom(state: { rngState: number }): number {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function generateRandomSeed(): number {
  return Math.max(1, Math.floor(Math.random() * 0x7fffffff) | 1);
}
