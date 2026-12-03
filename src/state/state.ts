import { isColor } from "./color";
import { COLORS, SCROLL_MODES, SPEEDS, defaultDraft, type Draft } from "./draft";
import { emptyDrawing, type Drawing } from "./drawing";
import { PICTOGRAMS } from "./pictograms";
import { COLUMNS, ROWS, validationError } from "../display/pixelRenderer";

export type Screen = "connection" | "connecting" | "lost" | "message" | "icons" | "drawing" | "settings" | "activities";

export const MAX_FAVORITES = 20;
const STORAGE_KEY = "luma";
const MAX_SAVED_MESSAGE = 1024;

// Ce qui est gardé dans le navigateur.
export interface SavedData {
  draft: Draft;
  favorites: string[];
  drawing: boolean[];
  drawingFavorites: Drawing[];
}

interface State extends SavedData {
  screen: Screen;
  sending: boolean; // une commande est en cours d'envoi
  selectedDrawing: Drawing | null; // dessin choisi à la place d'une icône
}

function defaultData(): SavedData {
  return {
    draft: defaultDraft,
    favorites: ["MERCI", "BONJOUR", "À BIENTÔT"],
    drawing: emptyDrawing(),
    drawingFavorites: [],
  };
}

export const state: State = { ...defaultData(), screen: "connection", sending: false, selectedDrawing: null };

const listeners: (() => void)[] = [];

// Appelle render à chaque changement.
export function onChange(render: () => void) {
  listeners.push(render);
}

export function setState(changes: Partial<State>) {
  Object.assign(state, changes);
  save();
  listeners.forEach((render) => render());
}

export function setDraft(changes: Partial<Draft>) {
  setState({ draft: { ...state.draft, ...changes } });
}

// Renvoie false si les données enregistrées sont abîmées.
export function restore(): boolean {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return true;
    const data = JSON.parse(text);
    migrateColors(data);
    if (!isValid(data)) return false;
    const { draft, favorites, drawing, drawingFavorites } = data;
    Object.assign(state, { draft, favorites, drawing, drawingFavorites });
    return true;
  } catch {
    return false;
  }
}

function save() {
  const { draft, favorites, drawing, drawingFavorites } = state;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ draft, favorites, drawing, drawingFavorites }),
    );
  } catch (error) {
    console.error("Sauvegarde impossible", error);
  }
}

// Les anciennes sauvegardes gardaient le nom de la couleur.
export function migrateColors(data: SavedData) {
  const names: Record<string, string> = COLORS;
  for (const item of [data.draft, ...data.drawingFavorites]) {
    item.color = names[item.color] ?? item.color;
  }
}

export function isValid(data: SavedData): boolean {
  const { draft, favorites, drawing, drawingFavorites } = data;
  const isDrawing = (pixels: boolean[]) =>
    pixels.length === COLUMNS * ROWS && pixels.every((pixel) => typeof pixel === "boolean");

  return (
    typeof draft.message === "string" &&
    draft.message.length <= MAX_SAVED_MESSAGE &&
    isColor(draft.color) &&
    draft.pictogram in PICTOGRAMS &&
    draft.brightness >= 0 &&
    draft.brightness <= 100 &&
    SCROLL_MODES.includes(draft.scrollMode) &&
    SPEEDS.includes(draft.speed) &&
    typeof draft.isOn === "boolean" &&
    favorites.length <= MAX_FAVORITES &&
    favorites.every((message) => validationError(message) === null) &&
    isDrawing(drawing) &&
    drawingFavorites.length <= MAX_FAVORITES &&
    drawingFavorites.every(({ pixels, color }) => isDrawing(pixels) && pixels.includes(true) && isColor(color))
  );
}
