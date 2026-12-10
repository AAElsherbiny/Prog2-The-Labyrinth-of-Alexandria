import { describe, expect, it } from 'vitest';
import { alpha, mix } from './color';

describe('colour helpers', () => {
  it('blends two hex colours', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('rgb(128, 128, 128)');
  });

  it('accepts a blend as input, so blends can be blended or made see-through', () => {
    const grey = mix('#000000', '#ffffff', 0.5);
    expect(mix(grey, '#ffffff', 1)).toBe('rgb(255, 255, 255)');
    expect(alpha(grey, 0.5)).toBe('rgba(128, 128, 128, 0.5)');
  });

  it('refuses a colour it cannot read instead of producing an invalid one', () => {
    expect(() => alpha('teal', 0.5)).toThrowError(/Unreadable colour/);
  });
});
