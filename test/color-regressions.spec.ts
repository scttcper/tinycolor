import { describe, expect, it } from 'vitest';

import {
  cmykToRgb,
  hslToRgb,
  hsvToRgb,
  inputToRGB,
  oklchToRgb,
  rgbToRgb,
  TinyColor,
} from '../src/public_api.js';

it('parses CSS hue angles and exponents', () => {
  expect(new TinyColor('hsl(5e-1turn 100% 50%)').toHexString()).toBe('#00ffff');
  expect(new TinyColor('rgb(0 0 0 / 1e-7)').getAlpha()).toBe(1e-7);
  expect(new TinyColor('rgb(0 0 0 / 1e+)').isValid).toBe(false);
});

it('treats explicit none alpha as transparent', () => {
  expect(new TinyColor('rgb(255 0 0 / none)').toHex8String()).toBe('#ff000000');
  expect(new TinyColor('hsl(0 100% 50% / none)').getAlpha()).toBe(0);
  expect(new TinyColor('hsv(0 100% 100% / none)').getAlpha()).toBe(0);
});

it('clones the exact color and keeps its input independent', () => {
  expect(new TinyColor('#0008').clone().toHex8String()).toBe('#00000088');
  const input = { l: 0, c: 0, h: 17 };
  const clone = new TinyColor(input).clone();
  input.h = 200;
  expect(clone.toOklch().h).toBe(17);
});

it.each([
  ['analogous', 0, 1],
  ['monochromatic', 2.5, 3],
] as const)('%s handles a count of %s', (method, count, length) => {
  const color = new TinyColor('red');
  const push = Array.prototype.push;
  let palette: TinyColor[];
  let unbounded: TinyColor[];
  try {
    // Stop a regressed loop before it can exhaust the test worker's memory.
    Array.prototype.push = function (...items: unknown[]) {
      if (this.length >= 3 && items[0] instanceof TinyColor) {
        throw new Error('Palette grew past the expected length');
      }
      return push.apply(this, items);
    };
    palette = color[method](count);
    unbounded = color[method](Infinity);
  } finally {
    Array.prototype.push = push;
  }
  expect(palette).toHaveLength(length);
  expect(unbounded).toHaveLength(method === 'analogous' ? 1 : 0);
});

it('keeps HSL ratio precision when applying a modification', () => {
  expect(new TinyColor('#123457').greyscale().toHexString()).toBe('#353535');
});

const bounded = (p: number) => Math.min(100, Math.max(0, p));
const degrees = (p: number) => (p / 100) * 360;

// Work in percentages so the same boundary cases exercise every channel.
// The reference conversions take native units and already bounded inputs.
const formats = [
  {
    name: 'rgb',
    numeric: ([r, g, b]: number[]) => ({ r: r * 2.55, g: g * 2.55, b: b * 2.55 }),
    base: [20, 40, 60],
    convert: ([r, g, b]: number[]) =>
      rgbToRgb(bounded(r) * 2.55, bounded(g) * 2.55, bounded(b) * 2.55),
  },
  {
    name: 'hsl',
    numeric: ([h, s, l]: number[]) => ({ h: degrees(h), s: bounded(s) / 100, l: bounded(l) / 100 }),
    base: [25, 60, 40],
    convert: ([h, s, l]: number[]) => hslToRgb(degrees(h), bounded(s), bounded(l)),
  },
  {
    name: 'hsv',
    numeric: ([h, s, v]: number[]) => ({ h: degrees(h), s: bounded(s) / 100, v: bounded(v) / 100 }),
    base: [25, 60, 80],
    convert: ([h, s, v]: number[]) => hsvToRgb(degrees(h), bounded(s), bounded(v)),
  },
  {
    name: 'cmyk',
    numeric: ([c, m, y, k]: number[]) => ({ c, m, y, k }),
    base: [10, 30, 50, 20],
    convert: ([c, m, y, k]: number[]) => cmykToRgb(bounded(c), bounded(m), bounded(y), bounded(k)),
  },
  {
    name: 'oklch',
    numeric: ([l, c, h]: number[]) => ({ l: l / 100, c: c * 0.004, h: degrees(h) }),
    base: [70, 25, 25],
    convert: ([l, c, h]: number[]) =>
      oklchToRgb(bounded(l) / 100, Math.max(0, c) * 0.004, degrees(h)),
  },
];

for (const { name, base, convert, numeric } of formats) {
  const keys = [...(name === 'oklch' ? 'lch' : name)];
  const tokens = base.map((p, i) =>
    name === 'oklch' && keys[i] === 'h' ? degrees(p) + 'deg' : p + '%',
  );
  const object = (parts: string[]) => Object.fromEntries(keys.map((key, i) => [key, parts[i]]));
  const text = (parts: string[]) => `${name}(${parts.join(' ')})`;

  describe(name, () => {
    for (const [i, key] of keys.entries()) {
      it(`parses equivalent ${key} values in strings and objects`, () => {
        for (const p of [-25, 0, 0.5, 1, 12.345, 50, 99.99, 100, 125]) {
          const values = base.map((value, j) => (i === j ? p : value));
          const expected = convert(values);
          const variants =
            name === 'oklch' && key === 'h'
              ? [degrees(p) + 'deg', p / 100 + 'turn']
              : [p + '%', p.toExponential() + '%'];
          const inputs = variants.flatMap(token => {
            const parts = tokens.map((value, j) => (i === j ? token : value));
            return [text(parts), object(parts)];
          });
          for (const input of [...inputs, numeric(values)]) {
            const actual = inputToRGB(input);
            const message = JSON.stringify(input);
            expect(actual.ok, message).toBe(true);
            for (const channel of ['r', 'g', 'b'] as const) {
              expect(actual[channel], message).toBeGreaterThanOrEqual(0);
              expect(actual[channel], message).toBeLessThanOrEqual(255);
              expect(actual[channel], message).toBeCloseTo(expected[channel], 7);
            }
          }
        }
      });

      it(`rejects malformed ${key} values in strings and objects`, () => {
        for (const bad of ['oops1', '10px', '1e+', '1%%', '1.2.3']) {
          const parts = tokens.map((value, j) => (i === j ? bad : value));
          for (const input of [text(parts), object(parts)]) {
            expect(inputToRGB(input).ok, JSON.stringify(input)).toBe(false);
          }
        }
      });
    }

    it('preserves alpha through serialization and comparison', () => {
      const opaque = new TinyColor(text(tokens));
      for (const a of [0, 0.25, 0.5, 1]) {
        const color = new TinyColor({ ...numeric(base), a });
        expect(color.equals(new TinyColor(text(tokens)).setAlpha(a))).toBe(true);
        expect(color.getAlpha()).toBe(a);
        expect(color.equals(opaque)).toBe(a === 1);
        expect(opaque.equals(color)).toBe(a === 1);
        const parsed = new TinyColor(color.toString());
        expect(parsed.isValid).toBe(true);
        expect(parsed.getAlpha()).toBe(a);
        // Formatting rounds percentages to whole numbers.
        const before = color.toRgb();
        const after = parsed.toRgb();
        for (const channel of ['r', 'g', 'b'] as const) {
          expect(Math.abs(after[channel] - before[channel])).toBeLessThanOrEqual(2);
        }
      }
    });
  });
}
