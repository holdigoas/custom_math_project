import { useState } from 'react';
import Calculator from './components/Calculator';
import LoginForm from './components/LoginForm';

export default function App() {
  // El token vive solo en memoria: no se guarda en localStorage a propósito,
  // para que un fallo de XSS no pueda robarlo. Al recargar hay que reingresar.
  const [token, setToken] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <main className="container">
      {token === null ? (
        <LoginForm
          notice={notice}
          onLoggedIn={(newToken) => {
            setNotice(null);
            setToken(newToken);
          }}
        />
      ) : (
        <>
          <header className="top">
            <h1>Factorización QR HDS</h1>
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setToken(null);
              }}
            >
              Cerrar sesión
            </button>
          </header>
          <Calculator
            token={token}
            onSessionExpired={() => {
              setToken(null);
              setNotice('Tu sesión venció. Inicia sesión de nuevo.');
            }}
          />
        </>
      )}
    </main>
  );
}