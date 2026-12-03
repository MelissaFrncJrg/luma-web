import type { Draft, ScrollMode } from "./draft";
import { glyphs } from "./pixelFont";

export const COLUMNS = 32;
export const ROWS = 8;
const LETTER_WIDTH = 6; // 5 colonnes et 1 colonne vide
const PAGE_LENGTH = 5;
const SCROLL_GAP = 6;

export type Grid = boolean[][];

export function normalize(message: string): string {
  return message.normalize("NFC").toUpperCase();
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

function emptyGrid(): Grid {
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
