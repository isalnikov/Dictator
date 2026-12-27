// Детерминированный ГПСЧ (mulberry32). Все случайные решения игры идут через него,
// поэтому партия воспроизводима по seed и не зависит от сохранения/загрузки.

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Rng {
  constructor(seed = 1) {
    this.s = (Number(seed) >>> 0) || 1;
  }
  next() {
    let t = (this.s += 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(n) {
    if (!(n > 0)) return 0;
    return Math.floor(this.next() * n);
  }
  chance(p) {
    return this.next() < p;
  }
  pick(arr) {
    if (!arr || arr.length === 0) return undefined;
    return arr[this.int(arr.length)];
  }
  weighted(items, weightFn = (x) => x.weight ?? 1) {
    if (!items || items.length === 0) return null;
    let total = 0;
    const ws = items.map((it) => {
      const w = Math.max(0, Number(weightFn(it)) || 0);
      total += w;
      return w;
    });
    if (total <= 0) return items[this.int(items.length)];
    let r = this.next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= ws[i];
      if (r < 0) return items[i];
    }
    return items[items.length - 1];
  }
}
