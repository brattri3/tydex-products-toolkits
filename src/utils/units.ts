export const C_CONST = 299.792458; // um * THz

export function convertToDisplay(value: number, unit: 'um' | 'thz') {
  if (unit === 'um') return value;
  if (value === 0) return 0;
  return C_CONST / value;
}

export function convertToUm(value: number, unit: 'um' | 'thz') {
  if (unit === 'um') return value;
  if (value === 0) return 0;
  return C_CONST / value;
}

export const degToRad = (deg: number): number => deg * (Math.PI / 180);
export const radToDeg = (rad: number): number => rad * (180 / Math.PI);

export const rawToAngle = (raw: number): number => Math.atan(raw) * (180 / Math.PI);
export const angleToRaw = (angle: number): number => Math.tan(angle * (Math.PI / 180));
