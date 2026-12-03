import type { Drawing } from "./drawing";
import { defaultData, readSavedData, type SavedData } from "./savedData";
import type { Draft } from "./draft";

export type Screen = "connection" | "connecting" | "lost" | "message" | "icons" | "drawing" | "settings" | "activities";

const STORAGE_KEY = "luma";
const BACKUP_KEY = "luma.backup"; // dernière sauvegarde refusée, même en partie

interface State extends SavedData {
  screen: Screen;
  sending: boolean; // une commande est en cours d'envoi
  selectedPicture: Drawing | "colors" | null; // dessin ou 256 couleurs à la place d'une icône
}

export const state: State = { ...defaultData(), screen: "connection", sending: false, selectedPicture: null };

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

// Renvoie false si une partie des données enregistrées est abîmée.
export function restore(): boolean {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return true;
    const { data, complete } = readSavedData(parse(text));
    Object.assign(state, data);
    if (!complete) localStorage.setItem(BACKUP_KEY, text); // save() va remplacer l'original
    return complete;
  } catch (error) {
    console.error("Restauration impossible", error);
    return false;
  }
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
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
