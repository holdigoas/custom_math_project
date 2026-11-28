import { formatNumber } from '../matrix';

interface MatrixTableProps {
    title: string;
    matrix: number[][];
}

export default function MatrixTable({ title, matrix }: MatrixTableProps) {
    const cols = matrix[0]?.length ?? 0;

    return (
        <section className="card">
            <h3>
                {title} <small className="hint">({matrix.length}×{cols})</small>
            </h3>
            <div className="scroll">
                <table>
                    <tbody>
                        {matrix.map((row, i) => (
                            <tr key={i}>
                                {row.map((value, j) => (
                                    <td key={j} title={String(value)}>
                                        {formatNumber(value)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}