// Lógica pura para leer y mostrar matrices. No depende de React.
// Los límites replican los del servidor, pero aquí solo sirven para dar
// ayuda inmediata: el servidor siempre valida de nuevo.

export const MAX_DIMENSION = 200;
export const MAX_ABS_VALUE = 1e100;

// El discriminante es una cadena ('ok' | 'error'): TypeScript la reconoce
// siempre, sin depender de strictNullChecks (a diferencia de un booleano).
export type ParseResult =
  | { kind: 'ok'; matrix: number[][] }
  | { kind: 'error'; error: string };

function fail(error: string): ParseResult {
  return { kind: 'error', error };
}

// Número decimal con punto, opcionalmente con signo y notación científica.
const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

// Convierte texto en matriz: una fila por línea; valores separados por
// espacios, comas o punto y coma. Las líneas en blanco se ignoran.
export function parseMatrix(text: string): ParseResult {
  const matrix: number[][] = [];
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') continue;

    const lineNumber = i + 1;
    const tokens = line.split(/[\s,;]+/).filter((token) => token !== '');
    const row: number[] = [];

    for (const token of tokens) {
      if (!NUMBER_PATTERN.test(token)) {
        return fail(`Línea ${lineNumber}: "${token}" no es un número válido.`);
      }
      const value = Number(token);
      if (!Number.isFinite(value) || Math.abs(value) > MAX_ABS_VALUE) {
        return fail(`Línea ${lineNumber}: el valor "${token}" es demasiado grande (máximo 1e100).`);
      }
      row.push(value);
    }

    if (row.length > MAX_DIMENSION) {
      return fail(`Línea ${lineNumber}: máximo ${MAX_DIMENSION} columnas.`);
    }
    if (matrix.length > 0 && row.length !== matrix[0].length) {
      return fail(
        `Línea ${lineNumber}: tiene ${row.length} valores y se esperaban ${matrix[0].length}. Todas las filas deben tener el mismo largo.`,
      );
    }

    matrix.push(row);
    if (matrix.length > MAX_DIMENSION) {
      return fail(`Máximo ${MAX_DIMENSION} filas.`);
    }
  }

  if (matrix.length === 0) {
    return fail('Escribe al menos una fila de números.');
  }
  return { kind: 'ok', matrix };
}

// Formato para mostrar en pantalla: 6 cifras significativas y los residuos
// de punto flotante (como 1e-17) se muestran como 0. El valor completo
// queda disponible en el tooltip de cada celda.
export function formatNumber(value: number): string {
  if (Math.abs(value) < 1e-10) return '0';
  return String(Number(value.toPrecision(6)));
}