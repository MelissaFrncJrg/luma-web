import { COLUMNS, ROWS, validationError } from "../display/pixelRenderer";
import { isColor } from "./color";
import { COLORS, SCROLL_MODES, SPEEDS, defaultDraft, type Draft } from "./draft";
import { emptyDrawing, type Drawing } from "./drawing";
import { PICTOGRAMS } from "./pictograms";

export const MAX_FAVORITES = 20;
export const MAX_SAVED_MESSAGE = 1024;

// Ce qui est gardé dans le navigateur.
export interface SavedData {
  draft: Draft;
  favorites: string[];
  drawing: boolean[];
  drawingFavorites: Drawing[];
}

interface Restored {
  data: SavedData;
  complete: boolean; // false si une donnée a été refusée
}

type Fields = Record<string, unknown>;

const DRAFT_CHECKS: Record<keyof Draft, (value: unknown) => boolean> = {
  message: (value) => typeof value === "string" && value.length <= MAX_SAVED_MESSAGE,
  color: isColor,
  pictogram: (value) => typeof value === "string" && Object.hasOwn(PICTOGRAMS, value),
  brightness: (value) => typeof value === "number" && value >= 0 && value <= 100,
  scrollMode: (value) => SCROLL_MODES.some((mode) => mode === value),
  speed: (value) => SPEEDS.some((speed) => speed === value),
  isOn: (value) => typeof value === "boolean",
};

export function defaultData(): SavedData {
  return {
    draft: defaultDraft,
    favorites: ["MERCI", "BONJOUR", "À BIENTÔT"],
    drawing: emptyDrawing(),
    drawingFavorites: [],
  };
}

// Vérifie chaque donnée séparément : une erreur ne fait pas perdre le reste.
export function readSavedData(saved: unknown): Restored {
  const data = defaultData();
  const fields = toFields(saved);
  const draft = readDraft(fields.draft);
  const favorites = readList(fields.favorites, isFavorite);
  const drawings = readList(withColorCodes(fields.drawingFavorites), isDrawingFavorite);
  const drawing = isDrawing(fields.drawing) ? fields.drawing : null;

  return {
    data: {
      draft: draft.value,
      favorites: favorites?.values ?? data.favorites,
      drawing: drawing ?? data.drawing,
      drawingFavorites: drawings?.values ?? data.drawingFavorites,
    },
    complete: draft.complete && drawing !== null && favorites?.complete === true && drawings?.complete === true,
  };
}

function readDraft(saved: unknown): { value: Draft; complete: boolean } {
  const fields = withColorCode(toFields(saved));
  const names = Object.keys(DRAFT_CHECKS) as (keyof Draft)[];
  const valid = names.filter((name) => DRAFT_CHECKS[name](fields[name]));
  const kept = Object.fromEntries(valid.map((name) => [name, fields[name]]));
  return { value: { ...defaultDraft, ...kept }, complete: valid.length === names.length };
}

function readList<T>(saved: unknown, isItem: (item: unknown) => item is T) {
  if (!Array.isArray(saved)) return null;
  const values = saved.filter(isItem).slice(0, MAX_FAVORITES);
  return { values, complete: values.length === saved.length };
}

function isFavorite(value: unknown): value is string {
  return typeof value === "string" && validationError(value) === null;
}

function isDrawing(value: unknown): value is boolean[] {
  return (
    Array.isArray(value) && value.length === COLUMNS * ROWS && value.every((pixel) => typeof pixel === "boolean")
  );
}

function isDrawingFavorite(value: unknown): value is Drawing {
  const { pixels, color } = toFields(value);
  return isDrawing(pixels) && pixels.includes(true) && isColor(color);
}

// Les anciennes sauvegardes gardaient le nom de la couleur.
function withColorCode(fields: Fields): Fields {
  const names: Fields = COLORS;
  const { color } = fields;
  return typeof color === "string" && Object.hasOwn(names, color) ? { ...fields, color: names[color] } : fields;
}

function withColorCodes(list: unknown): unknown {
  return Array.isArray(list) ? list.map((item) => withColorCode(toFields(item))) : list;
}

function toFields(value: unknown): Fields {
  return typeof value === "object" && value !== null ? (value as Fields) : {};
}
