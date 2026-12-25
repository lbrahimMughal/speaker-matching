export function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function seededUnit(input: string): number {
  return fnv1a(input) / 0xffffffff;
}

export function seededInRange(input: string, min: number, max: number, precision = 3): number {
  const raw = min + seededUnit(input) * (max - min);
  const factor = 10 ** precision;
  return Math.round(raw * factor) / factor;
}

export function stablePeaks(seed: string, count = 128): number[] {
  const peaks: number[] = [];
  let state = fnv1a(seed) || 1;
  for (let i = 0; i < count; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const base = state / 0xffffffff;
    const envelope = 0.35 + 0.65 * Math.abs(Math.sin((i / count) * Math.PI * 3.1));
    peaks.push(Math.min(1, Math.max(0.04, base * envelope)));
  }
  return peaks;
}

export function newId(prefix: string, seed: string): string {
  return `${prefix}_${fnv1a(`${seed}:${Date.now()}:${Math.random()}`).toString(36)}`;
}

export function round(value: number, precision = 3): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}
