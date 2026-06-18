export function getTriadColor(
  v: number,
  vmin: number,
  vmax: number,
  isDark: boolean = false,
) {
  let vNorm = vmax <= vmin ? 0.5 : (v - vmin) / (vmax - vmin);
  vNorm = Math.max(0, Math.min(1, vNorm));
  if (!isDark) {
    // Light mode: Blue -> Purple -> Red
    if (vNorm < 0.5) {
      const t = vNorm * 2;
      const r = Math.round(t * 147 + (1 - t) * 29);
      const g = Math.round(t * 51 + (1 - t) * 78);
      const b = Math.round(t * 234 + (1 - t) * 216);
      return `rgb(${r},${g},${b})`;
    } else {
      const t = (vNorm - 0.5) * 2;
      const r = Math.round(t * 220 + (1 - t) * 147);
      const g = Math.round(t * 38 + (1 - t) * 51);
      const b = Math.round(t * 38 + (1 - t) * 234);
      return `rgb(${r},${g},${b})`;
    }
  } else {
    // Dark mode: Cyan -> Magenta -> Yellow
    if (vNorm < 0.5) {
      const t = vNorm * 2;
      const r = Math.round(t * 255);
      const g = Math.round((1 - t) * 255);
      const b = 255;
      return `rgb(${r},${g},${b})`;
    } else {
      const t = (vNorm - 0.5) * 2;
      const r = 255;
      const g = Math.round(t * 255);
      const b = Math.round((1 - t) * 255);
      return `rgb(${r},${g},${b})`;
    }
  }
}
