export const COLORS = {
  Citron: "#d9ff85",
  Blanc: "#f0f5ed",
  Ambre: "#ffc685",
  Corail: "#ff7669",
  Azur: "#82c8ff",
  Lavande: "#baacff",
};

export type ScrollMode = "Auto" | "Fixe" | "Toujours" | "Apparition";
export type Speed = "Lente" | "Normale" | "Rapide";

export interface Draft {
  message: string;
  color: keyof typeof COLORS;
  brightness: number;
  scrollMode: ScrollMode;
  speed: Speed;
  isOn: boolean;
}

export const defaultDraft: Draft = {
  message: "MERCI",
  color: "Citron",
  brightness: 40,
  scrollMode: "Auto",
  speed: "Normale",
  isOn: true,
};
