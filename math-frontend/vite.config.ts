import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Lee frontend/.env. El tercer parámetro vacío ('') incluye también las variables
  // sin prefijo VITE_, que solo se usan aquí (en Node) y nunca llegan al navegador.
  // No pases este objeto `env` a `define`: expondría todo al navegador.
  const env = loadEnv(mode, process.cwd(), '');

  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:3000';
  const port = Number(env.FRONTEND_DEV_PORT) || 5173;

  return {
    plugins: [react()], // deja lo que trajo tu plantilla
    server: {
      port,
      strictPort: true, // si el puerto está ocupado, falla en vez de cambiar a otro sin avisar
      // Solo afecta a `npm run dev`: reenvía las llamadas de la API a Go.
      proxy: { '/api': apiTarget, '/auth': apiTarget },
    },
    test: { environment: 'node' },
  };
});