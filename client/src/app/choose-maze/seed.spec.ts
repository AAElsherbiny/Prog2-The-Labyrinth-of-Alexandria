import { describe, expect, it } from 'vitest';
import { parseSeed } from './seed';

describe('parseSeed (S12)', () => {
  it('treats a blank field as no seed', () => {
    expect(parseSeed('  ')).toEqual({ ok: true, seed: null });
  });

  it('accepts whole numbers, negative ones too', () => {
    expect(parseSeed('42')).toEqual({ ok: true, seed: 42 });
    expect(parseSeed(' -7 ')).toEqual({ ok: true, seed: -7 });
    expect(parseSeed(String(Number.MAX_SAFE_INTEGER))).toEqual({ ok: true, seed: Number.MAX_SAFE_INTEGER });
  });

  it('refuses fractions, words, exponents and numbers past the safe range', () => {
    for (const bad of ['1.5', 'abc', '1e3', '9007199254740993', '12a']) {
      expect(parseSeed(bad)).toEqual({ ok: false });
    }
  });
});
