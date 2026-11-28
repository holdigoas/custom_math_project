// Tipos del contrato de la API de Go.

export interface DiagonalInfo {
    q: boolean;
    r: boolean;
    any: boolean;
}

export interface Statistics {
    max: number;
    min: number;
    average: number;
    sum: number;
    isDiagonal: DiagonalInfo;
}

export interface QrResponse {
    q: number[][];
    r: number[][];
    statistics: Statistics;
}

export interface LoginResponse {
    token: string;
    tokenType: string;
    expiresIn: number; // segundos
}