import { expect, test } from "vitest";
import { defaultDraft } from "../src/state/draft";
import { controlPacket, modePackets, rpmPacket, schedulePacket, spectrumPacket } from "../src/bluetooth/packets";
import { levelsGrid } from "../src/display/pixelRenderer";
import { silence, spectrumLevels } from "../src/activities/spectrum";
import { cleanWord, splitWord, takeBatch, transcript, trimQueue } from "../src/activities/speech";
import { weatherMessage } from "../src/activities/weather";

test("les paquets des activités suivent le programme Arduino", () => {
  expect(modePackets(defaultDraft, 3, 300)[1]).toEqual([0x40, 3, 0x2c, 0x01, 0, 0]);
  expect(controlPacket(2)).toEqual([0x42, 2]);
  expect(schedulePacket(1, 20, 5, "OK")).toEqual([0x44, 1, 20, 5, 79, 75]);
  expect(schedulePacket(0, 8, 0, "A".repeat(16))).toHaveLength(20);
  expect(rpmPacket(900, 6000)).toEqual([0x60, 0x84, 0x03, 0x70, 0x17]);
  const packet = spectrumPacket([8, 1, ...Array(30).fill(0)]);
  expect(packet).toHaveLength(17);
  expect(packet.slice(0, 2)).toEqual([0x50, 0x81]);
});

test("les barres partent du bas", () => {
  const grid = levelsGrid([1, 8, ...Array(30).fill(0)]);
  expect(grid.map((row) => row[0])).toEqual([false, false, false, false, false, false, false, true]);
  expect(grid.every((row) => row[1])).toBe(true);
});

test("le spectre réagit à la fréquence et au silence", () => {
  const tone = (hz: number) => {
    const decibels = new Float32Array(256).fill(-Infinity);
    decibels[Math.round(hz / (24000 / 256))] = -20;
    return spectrumLevels(decibels, 48000, silence());
  };
  const sum = (levels: number[]) => levels.reduce((total, level) => total + level, 0);
  expect(sum(tone(375).slice(0, 16))).toBeGreaterThan(sum(tone(375).slice(16)));
  expect(sum(tone(6000).slice(16))).toBeGreaterThan(sum(tone(6000).slice(0, 16)));
  expect(tone(375).every((level) => level >= 0 && level <= 8)).toBe(true);

  let levels = tone(375);
  const quiet = new Float32Array(256).fill(-Infinity);
  for (let i = 0; i < 12; i++) levels = spectrumLevels(quiet, 48000, levels);
  expect(levels).toEqual(silence());
});

test("la météo devient un message court", () => {
  expect(weatherMessage(-1.6, 71)).toBe("NEIGE -2C");
  expect(weatherMessage(20.2, 0)).toBe("SOLEIL 20C");
  expect(weatherMessage(-0.2, 3)).toBe("NUAGE 0C");
  expect(weatherMessage(101, 0)).toBeNull();
});

test("les paroles sont adaptées au panneau", () => {
  expect(cleanWord("l’été")).toBe("L'ÉTÉ");
  expect(cleanWord("garçon🙂")).toBe("GARÇON");
  expect(cleanWord("naïve château")).toBe("NAÏVE CHATEAU");
  expect(splitWord("A".repeat(70)).map((part) => part.length)).toEqual([55, 15]);
  expect(transcript("TEST", "1212")).toBe("TEST 1212");
  expect(transcript("A".repeat(500), "B")).toHaveLength(500);
});

test("la file groupe les mots et oublie les plus anciens", () => {
  let queue = Array<string>(50).fill("BONJOUR");
  expect(trimQueue(queue)).toBe(false);
  expect(takeBatch(queue)).toBe(Array(7).fill("BONJOUR").join(" "));
  expect(queue).toHaveLength(43);
  queue = Array<string>(120).fill("BONJOUR");
  expect(trimQueue(queue)).toBe(true);
  expect(queue.join(" ").length).toBeLessThanOrEqual(800);
});
