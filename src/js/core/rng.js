// Детерминированный ГПСЧ (mulberry32). Все случайные решения игры идут через него,
// поэтому партия воспроизводима по seed и не зависит от сохранения/загрузки.

/**
 * FNV-1a-хеш строки в 32-битное беззнаковое число.
 * Из одного общего seed так делают независимые подпотоки (см. subRng в state.js).
 */
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Детерминированный генератор (алгоритм mulberry32): один и тот же seed
 * всегда даёт одну и ту же последовательность, поэтому партия воспроизводима.
 * Состояние — только внутреннее поле s; на внешнее не влияет.
 */
export class Rng {
  /** seed приводится к беззнаковому 32-бит; 0 заменяется на 1 (иначе поток вырождается). */
  constructor(seed = 1) {
    this.s = (Number(seed) >>> 0) || 1;
  }
  /** Следующее псевдослучайное число из [0, 1); сдвигает внутреннее состояние. */
  next() {
    let t = (this.s += 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Целое из [0, n); при n ≤ 0 (или не числе) возвращает 0. */
  int(n) {
    if (!(n > 0)) return 0;
    return Math.floor(this.next() * n);
  }
  /** true с вероятностью p (0–1). */
  chance(p) {
    return this.next() < p;
  }
  /** Случайный элемент массива; undefined для пустого массива или undefined. */
  pick(arr) {
    if (!arr || arr.length === 0) return undefined;
    return arr[this.int(arr.length)];
  }
  /**
   * Взвешенный выбор: чем больше вес элемента, тем выше шанс.
   * weightFn по умолчанию берёт e.weight ?? 1; отрицательные веса зажимаются в 0.
   * При нулевой суммарной массе — равномерный выбор; для пустого списка — null.
   */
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
