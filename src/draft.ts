import type { Pictogram } from "./pictograms";

export const COLORS = {
  Citron: "#d9ff85",
  Blanc: "#f0f5ed",
  Ambre: "#ffc685",
  Corail: "#ff7669",
  Azur: "#82c8ff",
  Lavande: "#baacff",
};

export const SCROLL_MODES = ["Auto", "Fixe", "Toujours", "Apparition"] as const;
export const SPEEDS = ["Lente", "Normale", "Rapide"] as const;

export type Color = keyof typeof COLORS;
export type ScrollMode = (typeof SCROLL_MODES)[number];
export type Speed = (typeof SPEEDS)[number];

export interface Draft {
  message: string;
  color: Color;
  pictogram: Pictogram;
  brightness: number;
  scrollMode: ScrollMode;
  speed: Speed;
  isOn: boolean;
}

export const defaultDraft: Draft = {
  message: "MERCI",
  color: "Citron",
  pictogram: "Sourire",
  brightness: 40,
  scrollMode: "Auto",
  speed: "Normale",
  isOn: true,
};
