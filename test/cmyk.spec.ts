import { describe, expect, it } from 'vitest';

import { cmykToRgb, inputToRGB, TinyColor } from '../src/public_api.js';

describe('CMYK', () => {
  it.each([
    ['cmyk(0%, 100%, 100%, 0%)', '#ff0000', 'cmyk(0, 100, 100, 0)'],
    ['cmyk(25%, 0%, 93%, 46%)', '#678a0a', 'cmyk(25, 0, 93, 46)'],
    ['cmyk(0% 0% 0% 100%)', '#000000', 'cmyk(0, 0, 0, 100)'],
    ['cmyk 0% 0% 0% 0%', '#ffffff', 'cmyk(0, 0, 0, 0)'],
    ['cmyk(0, 100%, 100%, 0)', '#ff0000', 'cmyk(0, 100, 100, 0)'],
    ['cmyk(0%, 1.0%, 0%, 0%)', '#fffcff', 'cmyk(0, 1, 0, 0)'],
    ['cmyk(1e2%, 0%, 0%, 0%)', '#00ffff', 'cmyk(100, 0, 0, 0)'],
    ['cmyk(0%, 0%, 0%, 90%)', '#1a1a1a', 'cmyk(0, 0, 0, 90)'],
  ])('should parse percentage string %s', (input, hex, cmyk) => {
    const color = new TinyColor(input);
    expect(color.isValid).toBe(true);
    expect(color.format).toBe('cmyk');
    expect(color.toHexString()).toBe(hex);
    expect(color.toCmykString()).toBe(cmyk);
  });

  it('should parse percentage CMYK objects', () => {
    const red = new TinyColor({ c: '0%', m: '100%', y: '100%', k: '0%' });
    expect(red.isValid).toBe(true);
    expect(red.format).toBe('cmyk');
    expect(red.toRgb()).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(red.toHexString()).toBe('#ff0000');

    const translucent = new TinyColor({ c: '25%', m: '0%', y: '93%', k: '46%', a: 0.5 });
    expect(translucent.isValid).toBe(true);
    expect(translucent.toRgb()).toEqual({ r: 103, g: 138, b: 10, a: 0.5 });
  });

  it('should preserve object channels with a trailing decimal point', () => {
    const color = new TinyColor({ c: '10.', m: '0', y: '0', k: '0' });
    expect(color.isValid).toBe(true);
    expect(color.toHexString()).toBe('#e6ffff');
  });

  it.each([
    { c: '0px' },
    { m: 'oops0' },
    { y: '10%%' },
    { k: '1e' },
    { c: NaN },
    { m: null },
    { y: '0px', k: 100 },
  ])('should reject invalid CMYK object channels %j', channels => {
    const color = inputToRGB({ c: 0, m: 100, y: 100, k: 0, ...channels });
    expect(color).toMatchObject({ ok: false, r: 0, g: 0, b: 0 });
  });

  it('should compare percentage CMYK colors accurately', () => {
    expect(new TinyColor('cmyk(0%, 100%, 100%, 0%)').equals('red')).toBe(true);
    expect(new TinyColor('cmyk(0%, 100%, 100%, 0%)').equals('cmyk(0, 100, 100, 0)')).toBe(true);
    expect(new TinyColor('cmyk(0%, 100%, 100%, 0%)').equals('cmyk(100%, 0%, 0%, 0%)')).toBe(false);
  });

  it('should support string inputs in cmykToRgb directly', () => {
    expect(cmykToRgb('0%', '100%', '100%', '0%')).toEqual({ r: 255, g: 0, b: 0 });
    expect(cmykToRgb('0', '0', '0', '90%')).toEqual({ r: 25.5, g: 25.5, b: 25.5 });
  });

  it('should clamp out-of-range CMYK channels without sign inversion or NaN', () => {
    expect(new TinyColor('cmyk(200, 200, 200, 200)').toHexString()).toBe('#000000');
    expect(new TinyColor('cmyk(150%, 0%, 0%, 150%)').toHexString()).toBe('#000000');
    expect(new TinyColor('cmyk(-50%, 0%, 0%, 50%)').toHexString()).toBe('#808080');
    expect(cmykToRgb(-50, 150, 50, -10)).toEqual({ r: 255, g: 0, b: 127.5 });
    expect(new TinyColor({ c: Infinity, m: 0, y: 0, k: 100 }).toHexString()).toBe('#000000');
  });

  it('should preserve decimal unitless CMYK channels and reject invalid units', () => {
    expect(new TinyColor('cmyk(0, 1.0, 0, 0)').toRgb()).toEqual({ r: 255, g: 252, b: 255, a: 1 });
    expect(new TinyColor('cmyk(0px, 100%, 100%, 0%)').isValid).toBe(false);
  });
});
