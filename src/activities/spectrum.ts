import { COLUMNS, ROWS } from "../display/pixelRenderer";

const MIN_HZ = 80;
const MAX_HZ = 10000;
const MIN_DB = -65;
const DB_RANGE = 45;
const WINDOW_CORRECTION = 6; // le navigateur mesure environ 6 dB de moins que l'app iOS
const FALL_PER_FRAME = 0.8; // les barres redescendent doucement

export function silence(): number[] {
  return Array<number>(COLUMNS).fill(0);
}

// Transforme les fréquences du navigateur en 32 niveaux de 0 à 8.
export function spectrumLevels(decibels: Float32Array, sampleRate: number, previous: number[]): number[] {
  const hzPerBin = sampleRate / 2 / decibels.length;
  const ratio = Math.min(MAX_HZ, sampleRate / 2) / MIN_HZ;
  const binAt = (column: number) => (MIN_HZ * ratio ** (column / COLUMNS)) / hzPerBin;

  return previous.map((level, column) => {
    const first = Math.max(1, Math.floor(binAt(column)));
    const end = Math.max(first + 1, Math.ceil(binAt(column + 1)));
    const loudest = Math.max(...decibels.slice(first, end));
    const target = ((loudest + WINDOW_CORRECTION - MIN_DB) * ROWS) / DB_RANGE;
    const clamped = Math.min(ROWS, Math.max(0, target)) || 0;
    return Math.max(clamped, level - FALL_PER_FRAME, 0);
  });
}
