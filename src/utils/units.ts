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
