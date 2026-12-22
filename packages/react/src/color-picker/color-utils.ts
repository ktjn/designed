const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_PATTERN = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i;
const RGBA_PATTERN =
  /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(1(?:\.0+)?|0(?:\.\d+)?|\.\d+)\s*\)$/i;
const HSL_PATTERN =
  /^hsl\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%\s*\)$/i;

function isValidByte(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 255;
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, Math.round(value)));
}

function toHexByte(value: number): string {
  return clampByte(value).toString(16).padStart(2, "0");
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(100, Math.max(0, s)) / 100;
  const lightness = Math.min(100, Math.max(0, l)) / 100;

  const c = (1 - Math.abs(2 * lightness - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export function isValidColor(value: string): boolean {
  return normalizeToHex(value) !== null;
}

export function normalizeToHex(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;

  if (HEX_PATTERN.test(trimmed)) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return `#${hex
        .split("")
        .map((char) => char + char)
        .join("")
        .toLowerCase()}`;
    }
    return `#${hex.toLowerCase()}`;
  }

  const rgbMatch = trimmed.match(RGB_PATTERN);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (!isValidByte(r) || !isValidByte(g) || !isValidByte(b)) return null;
    return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
  }

  const rgbaMatch = trimmed.match(RGBA_PATTERN);
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1]);
    const g = Number(rgbaMatch[2]);
    const b = Number(rgbaMatch[3]);
    const a = Number(rgbaMatch[4]);
    if (
      !isValidByte(r) ||
      !isValidByte(g) ||
      !isValidByte(b) ||
      !Number.isFinite(a) ||
      a < 0 ||
      a > 1
    ) {
      return null;
    }
    const alphaByte = toHexByte(a * 255);
    return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}${alphaByte}`;
  }

  const hslMatch = trimmed.match(HSL_PATTERN);
  if (hslMatch) {
    const h = Number(hslMatch[1]);
    const s = Number(hslMatch[2]);
    const l = Number(hslMatch[3]);
    if (h < 0 || h > 360 || s < 0 || s > 100 || l < 0 || l > 100) return null;
    const [r, g, b] = hslToRgb(h, s, l);
    return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
  }

  return null;
}
