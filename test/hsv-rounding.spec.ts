import { expect, it } from 'vitest';

import { TinyColor } from '../src/public_api.js';

/** Compute HSV channels in units of 1 / 600000 so exact halves round up */
function hsvToRgbExact(h: number, s: number, v: number): number[] {
  const rest = h % 60;
  const max = v * 6000;
  const min = v * (100 - s) * 60;
  const falling = v * (6000 - rest * s);
  const rising = v * (6000 - (60 - rest) * s);
  const sector = Math.floor(h / 60) % 6;
  return [
    [max, falling, min, min, rising, max][sector],
    [rising, max, max, falling, min, min][sector],
    [min, min, rising, max, max, falling][sector],
  ].map(channel => Math.floor((255 * channel + 300000) / 600000));
}

it('should give the exact rgb for the hsv() of every whole percent', () => {
  const wrong: string[] = [];
  for (let h = 0; h < 360; h += 30) {
    for (let s = 0; s <= 100; s++) {
      for (let v = 0; v <= 100; v++) {
        const { r, g, b } = new TinyColor(`hsv(${h}, ${s}%, ${v}%)`).toRgb();
        const exact = hsvToRgbExact(h, s, v);
        if (r !== exact[0] || g !== exact[1] || b !== exact[2]) {
          wrong.push(`hsv(${h}, ${s}%, ${v}%) gave ${[r, g, b]}, not ${exact}`);
        }
      }
    }
  }

  expect(wrong.slice(0, 10)).toEqual([]);
});
