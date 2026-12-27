/**
 * Take input from [0, n] and return it as [0, 1]
 * @hidden
 */
export function bound01(n: number | string, max: number): number {
  if (isOnePointZero(n)) {
    return 1;
  }

  const value = typeof n === 'number' ? n : parseFloat(n);
  const scaled = isPercentage(n) ? (value / 100) * max : value;
  if (Math.abs(scaled - max) < 0.000001) {
    return 1;
  }

  if (max !== 360) {
    return clamp01(scaled / max);
  }

  // Hue wraps instead of clamping.
  if (!Number.isFinite(scaled)) {
    return 0;
  }

  return (scaled < 0 ? (scaled % 360) + 360 : scaled % 360) / 360;
}

/**
 * Force a number between 0 and 1
 * @hidden
 */
export function clamp01(val: number): number {
  return Math.min(1, Math.max(0, val));
}

/**
 * Need to handle unitless 1.0 as 100%, since once it is a number, there is no difference between it and 1
 * <http://stackoverflow.com/questions/7422072/javascript-how-to-detect-number-as-a-decimal-including-1-0>
 * @hidden
 */
export function isOnePointZero(n: string | number): boolean {
  return typeof n === 'string' && n.includes('.') && !/[%e]/i.test(n) && parseFloat(n) === 1;
}

/**
 * Check to see if string passed in is a percentage
 * @hidden
 */
export function isPercentage(n: string | number): boolean {
  return typeof n === 'string' && n.indexOf('%') !== -1;
}

/**
 * Return a valid alpha value [0,1] with all invalid values being set to 1
 * @hidden
 */
export function boundAlpha(a?: number | string): number {
  // percentage alpha, e.g. `50%`
  a =
    typeof a === 'string' && a.trim().endsWith('%') ? parseFloat(a) / 100 : parseFloat(a as string);

  if (isNaN(a) || a < 0 || a > 1) {
    a = 1;
  }

  return a;
}

/**
 * Replace a decimal with it's percentage value
 * @hidden
 */
export function convertToPercentage(n: number | string): number | string {
  if (Number(n) <= 1) {
    return `${Number(n) * 100}%`;
  }

  return n;
}

/**
 * Scale HSL and HSV ratios to 0-100 without truncating through a percentage string.
 * @hidden
 */
export function convertToPercentageNumber(n: number | string): number | string {
  const value = Number(n);
  return value <= 1 ? value * 100 : n;
}

/**
 * Remove the floating point noise from a channel in [0, 255]. A channel that is exactly half,
 * like 127.5, often comes out of a conversion as 127.49999999999999 and is rounded down
 * @hidden
 */
export function removeNoise(n: number): number {
  return Math.round(n * 1e9) / 1e9;
}

/**
 * Force a hex value to have 2 characters
 * @hidden
 */
export function pad2(c: string): string {
  return c.length === 1 ? '0' + c : String(c);
}

// Accept leading and trailing decimal points, e.g. ".5" and "10.".
export const CSS_NUMBER = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?';
const CSS_UNIT = new RegExp(`^${CSS_NUMBER}%?$`, 'i');

export function isValidCSSUnit(value: string | number): boolean {
  if (typeof value === 'number') {
    return !Number.isNaN(value);
  }

  return typeof value === 'string' && CSS_UNIT.test(value.trim());
}
