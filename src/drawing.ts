import type { Color } from "./draft";
import { COLUMNS, ROWS } from "./pixelRenderer";

export const SQUARE_SIZE = 8;
const STEPS_PER_SQUARE = 32;

export interface Drawing {
  pixels: boolean[];
  color: Color;
}

export interface Point {
  x: number; // entre 0 et 1, du bord gauche au bord droit du carré
  y: number; // entre 0 et 1, de haut en bas
}

export interface Stroke {
  mode: boolean | null; // true ajoute, false efface ; fixé par le premier pixel
  previous: Point | null;
}

export function emptyDrawing(): boolean[] {
  return Array<boolean>(COLUMNS * ROWS).fill(false);
}

export function sameDrawing(a: Drawing, b: Drawing): boolean {
  return a.color === b.color && a.pixels.every((pixel, index) => pixel === b.pixels[index]);
}

export function pixelIndex(square: number, column: number, row: number): number {
  return row * COLUMNS + square * SQUARE_SIZE + column;
}

// Prolonge le trait jusqu'au point et renvoie le nouveau dessin.
export function paint(pixels: boolean[], stroke: Stroke, point: Point, square: number): boolean[] {
  if (point.x < 0 || point.y < 0 || point.x >= 1 || point.y >= 1) {
    stroke.previous = null;
    return pixels;
  }

  const indexAt = (x: number, y: number) =>
    pixelIndex(square, Math.floor(x * SQUARE_SIZE), Math.floor(y * SQUARE_SIZE));

  stroke.mode ??= !pixels[indexAt(point.x, point.y)];
  const start = stroke.previous ?? point;
  const distance = Math.max(Math.abs(point.x - start.x), Math.abs(point.y - start.y));
  const steps = Math.max(1, Math.ceil(distance * STEPS_PER_SQUARE));

  // Remplit les pixels entre deux positions pour éviter les trous.
  const result = [...pixels];
  for (let step = 0; step <= steps; step++) {
    const progress = step / steps;
    const x = start.x + (point.x - start.x) * progress;
    const y = start.y + (point.y - start.y) * progress;
    result[indexAt(x, y)] = stroke.mode;
  }
  stroke.previous = point;
  return result;
}
