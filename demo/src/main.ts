import type { TinyColor } from '../../src/index.js';
import tinycolor from '../../src/umd_api.js';

function requiredElement<T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing demo element: ${selector}`);
  }
  return element;
}

const input = requiredElement<HTMLInputElement>('#color');
const codeOutputEl = requiredElement('#code-output');
const filtersEl = requiredElement('#filter-output');
const colorBoxEl = requiredElement('#colorBox');
const allColors = Object.keys(tinycolor.names);

function setSwatch(selector: string, color: TinyColor | null) {
  const swatch = requiredElement(selector, filtersEl);
  swatch.style.backgroundColor = color?.toHexString() ?? '';
}

function setPalette(selector: string, colors: TinyColor[]) {
  const palette = requiredElement(selector, filtersEl);
  palette.innerHTML = colors
    .map(color => `<div class="sample" style="background:${color.toHexString()}"></div>`)
    .join('');
}

function colorChange(color: string) {
  const tiny = new tinycolor.TinyColor(color);

  const output = [
    'hex:\t' + tiny.toHexString(),
    'hex8:\t' + tiny.toHex8String(),
    'rgb:\t' + tiny.toRgbString(),
    'hsl:\t' + tiny.toHslString(),
    'hsv:\t' + tiny.toHsvString(),
    'oklch:\t' + tiny.toOklchString(),
    'cmyk:\t' + tiny.toCmykString(),
    'name:\t' + (tiny.toName() || 'none'),
    'format:\t' + tiny.format,
    'string:\t' + tiny.toString(),
  ].join('\n');

  codeOutputEl.textContent = output;
  codeOutputEl.style.borderColor = tiny.toHexString();

  filtersEl.classList.toggle('invisible', !tiny.isValid);
  setSwatch('.lighten', tiny.lighten(20));
  setSwatch('.darken', tiny.darken(20));
  setSwatch('.saturate', tiny.saturate(20));
  setSwatch('.desaturate', tiny.desaturate(20));
  setSwatch('.greyscale', tiny.greyscale());
  setSwatch('.brighten', tiny.brighten(20));
  setSwatch('#mostReadable', tinycolor.mostReadable(tiny, allColors));

  setPalette('.triad', tiny.triad());
  setPalette('.tetrad', tiny.tetrad());
  setPalette('.mono', tiny.monochromatic());
  setPalette('.analogous', tiny.analogous());
  setPalette('.sc', tiny.splitcomplement());
}

input.addEventListener('keyup', () => colorChange(input.value));

// Expose the console API and the example links' click handler.
Object.assign(window, {
  tinycolor,
  TinyColor: tinycolor.TinyColor,
  handleChange(color: string) {
    input.value = color;
    colorChange(color);
  },
});
console.log(`try "new TinyColor('blue')" or "tinycolor.random()"`);

const starterColor = tinycolor.random({ luminosity: 'bright' }).toHexString();
colorChange(starterColor);

// Set that box next to the title to a random color
colorBoxEl.style.backgroundColor = starterColor;
