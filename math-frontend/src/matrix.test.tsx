import { describe, expect, it } from 'vitest';
import { formatNumber, parseMatrix } from './matrix';

function errorOf(text: string): string {
    const result = parseMatrix(text);
    return result.kind === 'error' ? result.error : '';
}

describe('parseMatrix', () => {
    it('lee filas separadas por espacios, comas o punto y coma', () => {
        expect(parseMatrix('1 2\n3,4\n5;6')).toEqual({
            kind: 'ok',
            matrix: [[1, 2], [3, 4], [5, 6]],
        });
    });

    it('acepta negativos, decimales y notación científica', () => {
        expect(parseMatrix('-1.5 .5 2e3')).toEqual({ kind: 'ok', matrix: [[-1.5, 0.5, 2000]] });
    });

    it('ignora líneas en blanco y saltos de línea de Windows', () => {
        expect(parseMatrix('1 2\r\n\r\n3 4\r\n')).toEqual({ kind: 'ok', matrix: [[1, 2], [3, 4]] });
    });

    it('rechaza texto vacío', () => {
        expect(errorOf('')).toContain('al menos una fila');
        expect(errorOf('  \n \n')).toContain('al menos una fila');
    });

    it('rechaza filas de distinto largo e indica la línea', () => {
        expect(errorOf('1 2\n3')).toContain('Línea 2');
    });

    it('rechaza valores que no son números', () => {
        expect(errorOf('1 a')).toContain('"a"');
        expect(errorOf('1 0x10')).toContain('"0x10"');
        expect(errorOf('1 Infinity')).toContain('"Infinity"');
    });

    it('rechaza valores demasiado grandes', () => {
        expect(errorOf('1e101 1')).toContain('demasiado grande');
    });

    it('rechaza matrices de más de 200 filas', () => {
        const text = Array.from({ length: 201 }, () => '1').join('\n');
        expect(errorOf(text)).toContain('200 filas');
    });

    it('rechaza más de 200 columnas', () => {
        const text = Array.from({ length: 201 }, () => '1').join(' ');
        expect(errorOf(text)).toContain('200 columnas');
    });
});

describe('formatNumber', () => {
    it('redondea a 6 cifras significativas', () => {
        expect(formatNumber(0.30000000000000004)).toBe('0.3');
        expect(formatNumber(-2)).toBe('-2');
    });

    it('muestra los residuos de punto flotante como 0', () => {
        expect(formatNumber(1e-17)).toBe('0');
        expect(formatNumber(-0)).toBe('0');
    });
});