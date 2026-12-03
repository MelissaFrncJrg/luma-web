import { expect, test } from "vitest";
import { toChannels } from "../src/state/color";
import { emptyDrawing, fullPanelColors, paint, sameDrawing, type Drawing, type Stroke } from "../src/state/drawing";

const AZUR = "#82c8ff";
const CORAIL = "#ff7669";
const newStroke = (): Stroke => ({ previous: null });
const litIndexes = (pixels: Drawing) => pixels.flatMap((lit, index) => (lit ? [index] : []));

test("le premier pixel fixe le mode et le trait n'a pas de trou", () => {
  let pixels = emptyDrawing();
  pixels[7] = CORAIL;
  let stroke = newStroke();
  for (const x of [0.06, 0.94, 0.06]) pixels = paint(pixels, stroke, { x, y: 0.06 }, 0, AZUR);
  expect(litIndexes(pixels)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  expect(pixels.slice(0, 8)).toEqual(Array(8).fill(AZUR));

  stroke = newStroke();
  for (const x of [0.06, 0.94]) pixels = paint(pixels, stroke, { x, y: 0.06 }, 0, AZUR);
  expect(litIndexes(pixels)).toEqual([]);
});

test("chaque carré se dessine sans changer les autres", () => {
  let pixels = emptyDrawing();
  for (let square = 0; square < 4; square++) {
    pixels = paint(pixels, newStroke(), { x: 0.06, y: 0.06 }, square, AZUR);
  }
  expect(litIndexes(pixels)).toEqual([0, 8, 16, 24]);
});

test("sortir du carré ne dessine rien et garde le mode", () => {
  let pixels = emptyDrawing();
  const stroke = newStroke();
  pixels = paint(pixels, stroke, { x: -0.1, y: 0.06 }, 0, AZUR);
  expect(stroke.color).toBeUndefined();
  for (const x of [0.06, 1.2]) pixels = paint(pixels, stroke, { x, y: 0.06 }, 0, AZUR);
  pixels = paint(pixels, stroke, { x: 0.94, y: 0.94 }, 0, AZUR);
  expect(litIndexes(pixels)).toEqual([0, 231]);
});

test("recolore le premier pixel et gomme sans modifier le dessin validé", () => {
  const drawing = emptyDrawing();
  drawing[0] = AZUR;
  drawing[1] = CORAIL;
  const point = { x: 0.06, y: 0.06 };
  const recolored = paint(drawing, newStroke(), point, 0, CORAIL);
  expect(recolored.slice(0, 2)).toEqual([CORAIL, CORAIL]);
  expect(sameDrawing(drawing, recolored)).toBe(false);
  expect(drawing.slice(0, 2)).toEqual([AZUR, CORAIL]);
  expect(paint(recolored, newStroke(), point, 0, null).slice(0, 2)).toEqual([null, CORAIL]);
});

test("le mode 256 couleurs attribue une valeur RGB distincte à chaque LED", () => {
  const colors = fullPanelColors();
  expect(colors).toHaveLength(256);
  expect(new Set(colors).size).toBe(256);
  expect(colors[0]).toBe("#000024");
  expect(colors[31]).toBe("#ff00ff");
  expect(colors[32]).toBe("#002424");
  expect(colors[255]).toBe("#ffffff");
  expect(new Set(colors.map((color) => toChannels(color!).map((channel) => Math.round(channel * 0.03)).join(","))).size).toBe(256);
});
