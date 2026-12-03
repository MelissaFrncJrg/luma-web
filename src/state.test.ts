import { expect, test } from "vitest";
import { defaultDraft } from "./draft";
import { emptyDrawing } from "./drawing";
import { isValid, type SavedData } from "./state";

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
  const emptyFavorite = { pixels: emptyDrawing(), color: "Citron" as const };
  expect(isValid({ ...data(), drawingFavorites: [emptyFavorite] })).toBe(false);
});
