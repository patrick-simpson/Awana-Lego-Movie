// Color manipulation utilities with caching for performance

const parseCache = {};

function parseHex(hex) {
  if (parseCache[hex]) return parseCache[hex];
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const result = [r, g, b];
  parseCache[hex] = result;
  return result;
}

const lightenCache = {};
export function lighten(hex, amount) {
  const key = hex + '|' + amount;
  if (lightenCache[key]) return lightenCache[key];
  const [r, g, b] = parseHex(hex);
  const result = `rgb(${Math.min(255, r + amount)},${Math.min(255, g + amount)},${Math.min(255, b + amount)})`;
  lightenCache[key] = result;
  return result;
}

const darkenCache = {};
export function darken(hex, amount) {
  const key = hex + '|' + amount;
  if (darkenCache[key]) return darkenCache[key];
  const [r, g, b] = parseHex(hex);
  const result = `rgb(${Math.max(0, r - amount)},${Math.max(0, g - amount)},${Math.max(0, b - amount)})`;
  darkenCache[key] = result;
  return result;
}

export function lerpColor(colorA, colorB, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(colorA.r + (colorB.r - colorA.r) * clamped);
  const g = Math.round(colorA.g + (colorB.g - colorA.g) * clamped);
  const b = Math.round(colorA.b + (colorB.b - colorA.b) * clamped);
  return `rgb(${r},${g},${b})`;
}
