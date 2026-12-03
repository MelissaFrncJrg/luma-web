import { expect, test } from "vitest";
import { defaultDraft } from "../src/state/draft";
import { emptyDrawing } from "../src/state/drawing";
import { isValid, migrateColors, type SavedData } from "../src/state/state";

const data = (): SavedData => ({
  draft: defaultDraft,
  favorites: ["MERCI"],
  drawing: emptyDrawing(),
  drawingFavorites: [],
});

test("accepte des données correctes", () => {
  expect(isValid(data())).toBe(true);
});

test("refuse des données abîmées", () => {
  expect(isValid({ ...data(), draft: { ...defaultDraft, brightness: 101 } })).toBe(false);
  expect(isValid({ ...data(), favorites: ["🐈"] })).toBe(false);
  expect(isValid({ ...data(), favorites: Array(21).fill("MERCI") })).toBe(false);
  expect(isValid({ ...data(), drawing: [true] })).toBe(false);
  const emptyFavorite = { pixels: emptyDrawing(), color: "#d9ff85" };
  expect(isValid({ ...data(), drawingFavorites: [emptyFavorite] })).toBe(false);
});

test("convertit les anciens noms de couleur", () => {
  const old = { ...data(), draft: { ...defaultDraft, color: "Azur" } };
  migrateColors(old);
  expect(old.draft.color).toBe("#82c8ff");
  expect(isValid(old)).toBe(true);
});

test("accepte toutes les couleurs RGB et refuse le reste", () => {
  const withColor = (color: string) => isValid({ ...data(), draft: { ...defaultDraft, color } });
  expect(withColor("#000000")).toBe(true);
  expect(withColor("#0a64ff")).toBe(true);
  expect(withColor("bleu")).toBe(false);
});
