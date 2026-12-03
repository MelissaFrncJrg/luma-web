import type { Draft, ScrollMode } from "../state/draft";
import { glyphs } from "./pixelFont";

export const COLUMNS = 32;
export const ROWS = 8;
const LETTER_WIDTH = 6; // 5 colonnes et 1 colonne vide
export const PAGE_LENGTH = 5;
export const MAX_MESSAGE_LENGTH = 60;
const PICTOGRAM_WIDTH = 8;
const SCROLL_GAP = 6;

export type Grid = boolean[][];

export function normalize(message: string): string {
  return message.normalize("NFC").toUpperCase();
}

// Renvoie le texte de l'erreur, ou null si le message peut être affiché.
export function validationError(message: string): string | null {
  const text = normalize(message);
  if (text.trim() === "") return "Écris un message avant de l’afficher.";
  if ([...text].length > MAX_MESSAGE_LENGTH) {
    return `Ton message peut contenir ${MAX_MESSAGE_LENGTH} caractères maximum.`;
  }
  const unsupported = new Set([...text].filter((letter) => !(letter in glyphs)));
  if (unsupported.size > 0) {
    return `Caractères non pris en charge : ${[...unsupported].join("")}`;
  }
  return null;
}

function textWidth(text: string): number {
  return Math.max(0, [...text].length * LETTER_WIDTH - 1);
}

export function shouldScroll(message: string, mode: ScrollMode): boolean {
  if (mode === "Toujours") return true;
  return mode === "Auto" && textWidth(normalize(message)) > COLUMNS;
}

// Mode Apparition : un mot par écran, les mots longs sont découpés.
export function appearancePages(message: string): string[] {
  const pages: string[] = [];
  for (const word of normalize(message).split(" ")) {
    const letters = [...word];
    for (let i = 0; i < letters.length; i += PAGE_LENGTH) {
      pages.push(letters.slice(i, i + PAGE_LENGTH).join(""));
    }
  }
  return pages;
}

// step : nombre de colonnes défilées, ou numéro de l'écran en mode Apparition.
export function messageGrid(draft: Draft, step = 0): Grid {
  const grid = emptyGrid();
  if (!draft.isOn) return grid;

  let text = normalize(draft.message);
  if (draft.scrollMode === "Apparition") {
    const pages = appearancePages(text);
    text = pages.length > 0 ? pages[step % pages.length] : "";
  }

  const width = textWidth(text);
  const left = shouldScroll(text, draft.scrollMode)
    ? COLUMNS - (step % (COLUMNS + width + SCROLL_GAP))
    : Math.max(0, Math.floor((COLUMNS - width) / 2));

  [...text].forEach((letter, index) => {
    drawGlyph(grid, glyphs[letter] ?? glyphs["?"], left + index * LETTER_WIDTH);
  });
  return grid;
}

export function pictogramGrid(bits: string): Grid {
  const grid = emptyGrid();
  drawGlyph(grid, bits, (COLUMNS - PICTOGRAM_WIDTH) / 2);
  return grid;
}

// Un dessin est une liste de 256 LED, ligne par ligne.
export function drawingGrid<Pixel>(pixels: Pixel[]): Pixel[][] {
  return Array.from({ length: ROWS }, (_, y) => pixels.slice(y * COLUMNS, (y + 1) * COLUMNS));
}

// Barres verticales : un niveau de 0 à 8 par colonne.
export function levelsGrid(levels: number[]): Grid {
  return emptyGrid().map((row, y) => row.map((_, x) => levels[x] >= ROWS - y));
}

// Nombre de colonnes parcourues par un message qui défile une fois.
export function scrollLength(message: string): number {
  return COLUMNS + textWidth(message) + SCROLL_GAP;
}

export function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array<boolean>(COLUMNS).fill(false));
}

function drawGlyph(grid: Grid, glyph: string, left: number) {
  glyph.split("/").forEach((row, y) => {
    [...row].forEach((bit, x) => {
      const column = left + x;
      if (column >= 0 && column < COLUMNS) grid[y][column] = bit === "1";
    });
  });
}
