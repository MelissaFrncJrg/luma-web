import { COLUMNS, ROWS } from "../display/pixelRenderer";
import { fromChannels } from "./color";

export const SQUARE_SIZE = 8;
const STEPS_PER_SQUARE = 32;

export type Drawing = (string | null)[];

export interface Point {
  x: number; // entre 0 et 1, du bord gauche au bord droit du carré
  y: number; // entre 0 et 1, de haut en bas
}

export interface Stroke {
  color?: string | null; // null efface, la valeur est fixée par le premier pixel
  previous: Point | null;
}

export function emptyDrawing(): Drawing {
  return Array<string | null>(COLUMNS * ROWS).fill(null);
}

export function sameDrawing(a: Drawing, b: Drawing): boolean {
  return a.every((pixel, index) => pixel === b[index]);
}

export function fullPanelColors(): Drawing {
  return Array.from({ length: COLUMNS * ROWS }, (_, index) => {
    const x = index % COLUMNS;
    const y = Math.floor(index / COLUMNS);
    return fromChannels([
      Math.floor((x % SQUARE_SIZE) * 255 / 7),
      Math.floor(y * 255 / 7),
      36 + Math.floor(x / SQUARE_SIZE) * 73,
    ]);
  });
}

export function togglePixel(pixel: string | null, color: string | null): string | null {
  return color === "#000000" || pixel === color ? null : color;
}

export function pixelIndex(square: number, column: number, row: number): number {
  return row * COLUMNS + square * SQUARE_SIZE + column;
}

// Prolonge le trait jusqu'au point et renvoie le nouveau dessin.
export function paint(pixels: Drawing, stroke: Stroke, point: Point, square: number, color: string | null): Drawing {
  if (point.x < 0 || point.y < 0 || point.x >= 1 || point.y >= 1) {
    stroke.previous = null;
    return pixels;
  }

  const indexAt = (x: number, y: number) =>
    pixelIndex(square, Math.floor(x * SQUARE_SIZE), Math.floor(y * SQUARE_SIZE));

  if (stroke.color === undefined) stroke.color = togglePixel(pixels[indexAt(point.x, point.y)], color);
  const start = stroke.previous ?? point;
  const distance = Math.max(Math.abs(point.x - start.x), Math.abs(point.y - start.y));
  const steps = Math.max(1, Math.ceil(distance * STEPS_PER_SQUARE));

  // Remplit les pixels entre deux positions pour éviter les trous.
  const result = [...pixels];
  for (let step = 0; step <= steps; step++) {
    const progress = step / steps;
    const x = start.x + (point.x - start.x) * progress;
    const y = start.y + (point.y - start.y) * progress;
    result[indexAt(x, y)] = stroke.color;
  }
  stroke.previous = point;
  return result;
}
