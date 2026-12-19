function getCrypto(): Crypto {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    return globalThis.crypto;
  }
  throw new Error('Secure RNG unavailable');
}

export function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  getCrypto().getRandomValues(bytes);
  return bytes;
}

export function randomUint32(): number {
  const bytes = randomBytes(4);
  return ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
}

/** Unbiased integer in [0, maxExclusive). */
export function randomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) throw new Error('maxExclusive must be positive');
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  let value = randomUint32();
  while (value >= limit) value = randomUint32();
  return value % maxExclusive;
}

export function randomFloat(): number {
  return randomUint32() / 0x100000000;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const next = items.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function randomId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${randomUint32().toString(16)}`;
}

export function hashSeed(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
