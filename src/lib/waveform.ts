/** Xabar id'si asosida barqaror (har safar bir xil) to'lqin shakli */
export function waveform(seed: string, count = 40): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const rnd = ((h >>> 0) % 1000) / 1000;
    const envelope = 0.55 + 0.45 * Math.sin((i / count) * Math.PI);
    bars.push(Math.max(0.18, Math.min(1, rnd * envelope + 0.15)));
  }
  return bars;
}
