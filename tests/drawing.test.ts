import { expect, test } from "vitest";
import { emptyDrawing, paint, type Stroke } from "../src/state/drawing";

const newStroke = (): Stroke => ({ mode: null, previous: null });
const litIndexes = (pixels: boolean[]) => pixels.flatMap((lit, index) => (lit ? [index] : []));

test("le premier pixel fixe le mode et le trait n'a pas de trou", () => {
  let pixels = emptyDrawing();
  pixels[7] = true;
  let stroke = newStroke();
  for (const x of [0.06, 0.94, 0.06]) pixels = paint(pixels, stroke, { x, y: 0.06 }, 0);
  expect(litIndexes(pixels)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);

  stroke = newStroke();
  for (const x of [0.06, 0.94]) pixels = paint(pixels, stroke, { x, y: 0.06 }, 0);
  expect(litIndexes(pixels)).toEqual([]);
});

test("chaque carré se dessine sans changer les autres", () => {
  let pixels = emptyDrawing();
  for (let square = 0; square < 4; square++) {
    pixels = paint(pixels, newStroke(), { x: 0.06, y: 0.06 }, square);
  }
  expect(litIndexes(pixels)).toEqual([0, 8, 16, 24]);
});

test("sortir du carré ne dessine rien et garde le mode", () => {
  let pixels = emptyDrawing();
  const stroke = newStroke();
  pixels = paint(pixels, stroke, { x: -0.1, y: 0.06 }, 0);
  expect(stroke.mode).toBeNull();
  for (const x of [0.06, 1.2]) pixels = paint(pixels, stroke, { x, y: 0.06 }, 0);
  pixels = paint(pixels, stroke, { x: 0.94, y: 0.94 }, 0);
  expect(litIndexes(pixels)).toEqual([0, 231]);
});
