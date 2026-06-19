export const parseMathExpression = (input: string): number | null => {
  if (!input) return null;
  // Replace pi/Pi
  const expression = input.replace(/pi/gi, Math.PI.toString());
  
  // Basic safety check for allowed characters: numbers, operators, ., (, ), pi, whitespace
  if (!/^[0-9+\-*/().\s]*$/.test(expression)) {
    return null;
  }

  try {
    const result = new Function(`return ${expression}`)();
    return typeof result === 'number' && isFinite(result) ? result : null;
  } catch {
    return null;
  }
};
