import { expect, test } from "vitest";
import { fromChannels, toChannels } from "../src/state/color";

test("chaque canal garde ses 256 valeurs", () => {
  for (let value = 0; value <= 255; value++) {
    expect(toChannels(fromChannels([value, 255 - value, 0]))).toEqual([value, 255 - value, 0]);
  }
});

test("ramène les valeurs entre 0 et 255", () => {
  expect(toChannels(fromChannels([-5, 300, NaN]))).toEqual([0, 255, 0]);
});
