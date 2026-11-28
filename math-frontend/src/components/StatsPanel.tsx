import { formatNumber } from '../matrix';
import type { Statistics } from '../types';

function Stat({ label, value }: { label: string; value: number }) {
    return (
        <div className="stat">
            <dt>{label}</dt>
            <dd title={String(value)}>{formatNumber(value)}</dd>
        </div>
    );
}

function Badge({ label, value }: { label: string; value: boolean }) {
    return (
        <span className={value ? 'badge yes' : 'badge'}>
            {label}: {value ? 'sí' : 'no'}
        </span>
    );
}

export default function StatsPanel({ stats }: { stats: Statistics }) {
    return (
        <section className="card">
            <h3>Estadísticas</h3>
            <p className="hint">Calculadas sobre todos los valores de Q y R combinados.</p>
            <dl className="stats">
                <Stat label="Máximo" value={stats.max} />
                <Stat label="Mínimo" value={stats.min} />
                <Stat label="Promedio" value={stats.average} />
                <Stat label="Suma total" value={stats.sum} />
            </dl>
            <div className="badges">
                <Badge label="Q es diagonal" value={stats.isDiagonal.q} />
                <Badge label="R es diagonal" value={stats.isDiagonal.r} />
                <Badge label="Alguna es diagonal" value={stats.isDiagonal.any} />
            </div>
        </section>
    );
}