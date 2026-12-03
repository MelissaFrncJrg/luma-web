import { expect, test } from "vitest";
import { defaultDraft } from "../src/state/draft";
import { glyphs } from "../src/display/pixelFont";
import { PICTOGRAMS } from "../src/state/pictograms";
import {
  appearancePages,
  drawingGrid,
  messageGrid,
  normalize,
  pictogramGrid,
  shouldScroll,
  validationError,
} from "../src/display/pixelRenderer";

const isLit = (grid: boolean[][]) => grid.flat().includes(true);

test("met en majuscules et garde les accents", () => {
  expect(normalize("à bientôt")).toBe("À BIENTÔT");
});

test("chaque glyphe fait 5 × 7", () => {
  expect(Object.keys(glyphs)).toHaveLength(58);
  for (const glyph of Object.values(glyphs)) {
    expect(glyph).toMatch(/^([01]{5}\/){6}[01]{5}$/);
  }
});

test("défile au-delà de 5 caractères en mode Auto", () => {
  expect(shouldScroll("AAAAA", "Auto")).toBe(false);
  expect(shouldScroll("AAAAAA", "Auto")).toBe(true);
  expect(shouldScroll("AAAAAA", "Fixe")).toBe(false);
  expect(shouldScroll("A", "Toujours")).toBe(true);
});

test("centre MERCI sur une grille 32 × 8", () => {
  const grid = messageGrid(defaultDraft);
  expect(grid).toHaveLength(8);
  expect(grid.every((row) => row.length === 32)).toBe(true);
  const litColumns = [...Array(32).keys()].filter((x) => grid.some((row) => row[x]));
  expect(litColumns[0]).toBe(1);
  expect(litColumns.at(-1)).toBe(29);
});

test("le panneau éteint n'allume aucune LED", () => {
  expect(isLit(messageGrid({ ...defaultDraft, isOn: false }))).toBe(false);
});

test("le défilement part hors écran puis recommence", () => {
  const draft = { ...defaultDraft, scrollMode: "Toujours" as const };
  expect(isLit(messageGrid(draft, 0))).toBe(false);
  expect(isLit(messageGrid(draft, 12))).toBe(true);
  expect(messageGrid(draft, 12 + 32 + 29 + 6)).toEqual(messageGrid(draft, 12));
});

test("le mode Apparition affiche un mot par écran", () => {
  expect(appearancePages("salut bonjour été")).toEqual(["SALUT", "BONJO", "UR", "ÉTÉ"]);
  expect(appearancePages("   ")).toEqual([]);

  const draft = { ...defaultDraft, message: "SALUT MONDE", scrollMode: "Apparition" as const };
  const fixed = (message: string) => messageGrid({ ...defaultDraft, message, scrollMode: "Fixe" });
  expect(messageGrid(draft, 0)).toEqual(fixed("SALUT"));
  expect(messageGrid(draft, 1)).toEqual(fixed("MONDE"));
});

test("valide le message", () => {
  expect(validationError("À BIENTÔT (A)=B-C_D")).toBeNull();
  expect(validationError("Bonjour 🐈")).not.toBeNull();
  expect(validationError(" \n")).not.toBeNull();
  expect(validationError("A".repeat(60))).toBeNull();
  expect(validationError("A".repeat(61))).not.toBeNull();
});

test("centre les icônes sans les déformer", () => {
  for (const { bits } of Object.values(PICTOGRAMS)) {
    const grid = pictogramGrid(bits);
    const rows = grid.map((row) => row.slice(12, 20).map(Number).join(""));
    expect(rows.join("/")).toBe(bits);
  }
});

test("le dessin couvre tout le panneau", () => {
  const pixels = Array(256).fill(false);
  pixels[8] = pixels[255] = true;
  const grid = drawingGrid(pixels);
  expect(grid[0][8]).toBe(true);
  expect(grid[7][31]).toBe(true);
  expect(grid.flat().filter(Boolean)).toHaveLength(2);
});
