import type { LoginResponse, QrResponse, Statistics } from './types';

// Rutas relativas: en desarrollo las atiende el proxy de Vite y en
// producción el proxy de nginx. El navegador siempre ve un único origen.
const REQUEST_TIMEOUT_MS = 30_000; // la API de Go puede tardar hasta ~20 s con reintentos

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// Lee el formato de error uniforme de las APIs: {"error": {"code", "message"}}.
function extractError(data: unknown, status: number): { code: string; message: string } {
  if (typeof data === 'object' && data !== null && 'error' in data) {
    const err = (data as { error?: { code?: unknown; message?: unknown } }).error;
    if (err && typeof err.code === 'string' && typeof err.message === 'string') {
      return { code: err.code, message: err.message };
    }
  }
  return { code: `HTTP_${status}`, message: `El servidor respondió con un error (${status}).` };
}

async function request(path: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (err) {
    const timedOut = err instanceof DOMException && err.name === 'TimeoutError';
    throw new ApiError(
      0,
      timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
      timedOut ? 'El servidor tardó demasiado en responder.' : 'No se pudo conectar con el servidor.',
    );
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const { code, message } = extractError(data, response.status);
    throw new ApiError(response.status, code, message);
  }
  return data;
}

// ---------- Comprobación del formato de las respuestas ----------
// El servidor es una fuente externa: no se asume su forma, se verifica.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMatrix(value: unknown): value is number[][] {
  return (
    Array.isArray(value) &&
    value.every((row) => Array.isArray(row) && row.every((cell) => typeof cell === 'number'))
  );
}

function isStats(value: unknown): value is Statistics {
  if (!isRecord(value)) return false;
  const diagonal = value.isDiagonal;
  if (!isRecord(diagonal)) return false;
  return (
    typeof value.max === 'number' &&
    typeof value.min === 'number' &&
    typeof value.average === 'number' &&
    typeof value.sum === 'number' &&
    typeof diagonal.q === 'boolean' &&
    typeof diagonal.r === 'boolean' &&
    typeof diagonal.any === 'boolean'
  );
}

function isQrResponse(value: unknown): value is QrResponse {
  return isRecord(value) && isMatrix(value.q) && isMatrix(value.r) && isStats(value.statistics);
}

function isLoginResponse(value: unknown): value is LoginResponse {
  return (
    isRecord(value) &&
    typeof value.token === 'string' &&
    typeof value.tokenType === 'string' &&
    typeof value.expiresIn === 'number'
  );
}

function invalidResponse(): ApiError {
  return new ApiError(0, 'INVALID_RESPONSE', 'La respuesta del servidor no tiene el formato esperado.');
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const data = await request('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!isLoginResponse(data)) throw invalidResponse();
  return data;
}

export async function computeQr(token: string, matrix: number[][]): Promise<QrResponse> {
  const data = await request('/api/v1/qr', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ matrix }),
  });
  if (!isQrResponse(data)) throw invalidResponse();
  return data;
}