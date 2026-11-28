import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, login } from '../api';

interface LoginFormProps {
    notice: string | null;
    onLoggedIn: (token: string) => void;
}

export default function LoginForm({ notice, onLoggedIn }: LoginFormProps) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setLoading(true);
        try {
            const response = await login(username, password);
            onLoggedIn(response.token);
        } catch (err) {
            setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <form className="card login" onSubmit={handleSubmit}>
            <h1>Factorización QR</h1>
            <p className="hint">Inicia sesión para usar la API.</p>

            {notice && <p className="alert" role="status">{notice}</p>}

            <div className="field">
                <label htmlFor="username">Usuario</label>
                <input
                    id="username"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                />
            </div>

            <div className="field">
                <label htmlFor="password">Clave</label>
                <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
            </div>

            {error && <p className="alert" role="alert">{error}</p>}

            <button className="primary" type="submit" disabled={loading}>
                {loading ? 'Ingresando…' : 'Ingresar'}
            </button>
        </form>
    );
}