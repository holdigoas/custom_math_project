import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, computeQr } from '../api';
import { parseMatrix } from '../matrix';
import type { QrResponse } from '../types';
import MatrixTable from './MatrixTable';
import StatsPanel from './StatsPanel';

const EXAMPLES = [
    { label: 'Alta 3×2', text: '1 2\n3 4\n5 6' },
    { label: 'Ancha 2×3', text: '1 2 3\n4 5 6' },
    { label: 'Cuadrada 3×3', text: '12 -51 4\n6 167 -68\n-4 24 -41' },
];

interface CalculatorProps {
    token: string;
    onSessionExpired: () => void;
}

export default function Calculator({ token, onSessionExpired }: CalculatorProps) {
    const [text, setText] = useState(EXAMPLES[0].text);
    const [result, setResult] = useState<QrResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Se recalcula en cada cambio del texto para dar ayuda inmediata.
    const parsed = parseMatrix(text);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (parsed.kind !== 'ok') return;

        setLoading(true);
        setError(null);
        try {
            setResult(await computeQr(token, parsed.matrix));
        } catch (err) {
            setResult(null);
            if (err instanceof ApiError && err.status === 401) {
                onSessionExpired();
                return;
            }
            setError(
                err instanceof ApiError ? `${err.message} (${err.code})` : 'Ocurrió un error inesperado.',
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <form className="card" onSubmit={handleSubmit}>
                <h2>Matriz de entrada</h2>

                <label htmlFor="matrix">Una fila por línea; valores separados por espacios o comas</label>
                <textarea
                    id="matrix"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    spellCheck={false}
                    rows={6}
                />

                <p className="hint" role="status">
                    {parsed.kind === 'ok'
                        ? `Matriz de ${parsed.matrix.length}×${parsed.matrix[0].length}`
                        : text.trim() !== ''
                            ? parsed.error
                            : 'Escribe una matriz o carga un ejemplo.'}
                </p>

                <div className="row">
                    <button className="primary" type="submit" disabled={parsed.kind !== 'ok' || loading}>
                        {loading ? 'Calculando…' : 'Calcular QR'}
                    </button>
                    {EXAMPLES.map((example) => (
                        <button key={example.label} type="button" onClick={() => setText(example.text)}>
                            {example.label}
                        </button>
                    ))}
                </div>

                {loading && (
                    <p className="hint">
                        Si el servicio estaba en reposo, la primera consulta puede tardar unos segundos.
                    </p>
                )}
                {error && <p className="alert" role="alert">{error}</p>}
            </form>

            {result && (
                <>
                    <div className="matrices">
                        <MatrixTable title="Q" matrix={result.q} />
                        <MatrixTable title="R" matrix={result.r} />
                    </div>
                    <StatsPanel stats={result.statistics} />
                </>
            )}
        </>
    );
}