import { expect, test } from "vitest";
import { defaultDraft, type Draft } from "../src/state/draft";
import { clockPacket, contentPackets, framePackets, rgbFramePackets, settingsPacket } from "../src/bluetooth/packets";
import { emptyGrid, messageGrid } from "../src/display/pixelRenderer";

const draft = (changes: Partial<Draft>): Draft => ({ ...defaultDraft, ...changes });

// Vérifie l'ordre et la taille des paquets 0x31, puis renvoie leurs colonnes.
function readColumns(packets: number[][]): number[] {
  const columns: number[] = [];
  for (const packet of packets.filter(([command]) => command === 0x31)) {
    expect(packet.length).toBeLessThanOrEqual(20);
    expect(packet[1] + 256 * packet[2]).toBe(columns.length);
    columns.push(...packet.slice(3));
  }
  return columns;
}

test("les réglages contiennent la luminosité et la couleur", () => {
  expect(settingsPacket(defaultDraft)).toEqual([0x0a, 40, 217, 255, 133]);
  expect(settingsPacket(draft({ brightness: 0, color: "#82c8ff" }))).toEqual([0x0a, 0, 130, 200, 255]);
});

test("l'image fixe suit l'ordre des lignes du panneau", () => {
  const grid = emptyGrid();
  grid[0][0] = grid[3][31] = grid[4][8] = grid[7][23] = true;
  const [top, bottom] = framePackets(grid);
  expect([top.length, bottom.length]).toEqual([17, 17]);
  expect([top[0], top[1], top[16]]).toEqual([0x20, 0x80, 0x01]);
  expect([bottom[0], bottom[2], bottom[15]]).toEqual([0x21, 0x80, 0x01]);
});

test("l'image RGB garde l'ordre des LED et des canaux entre les paquets", () => {
  const pixels = Array<string | null>(256).fill(null);
  pixels[0] = "#123456";
  pixels[5] = "#abcdef"; // les canaux sont répartis sur deux paquets
  pixels[32] = "#ff0000";
  pixels[255] = "#00ff80";

  const packets = rgbFramePackets(pixels);
  const bytes: number[] = [];
  expect(packets).toHaveLength(46);
  for (const [command, low, high, ...fragment] of packets) {
    expect(command).toBe(0x22);
    expect(low + 256 * high).toBe(bytes.length);
    expect(fragment.length).toBeGreaterThan(0);
    expect(fragment.length).toBeLessThanOrEqual(17);
    bytes.push(...fragment);
  }
  const expected = Array<number>(768).fill(0);
  expected.splice(0, 3, 0x12, 0x34, 0x56);
  expected.splice(15, 3, 0xab, 0xcd, 0xef);
  expected.splice(96, 3, 0xff, 0, 0);
  expected.splice(765, 3, 0, 0xff, 0x80);
  expect(bytes).toEqual(expected);
});

test("un message court part en image fixe", () => {
  const packets = contentPackets(defaultDraft, null);
  expect(packets.map(([command]) => command)).toEqual([0x0a, 0x46, 0x47, 0x20, 0x21]);
});

test("un message long part en colonnes identiques à l'aperçu", () => {
  for (const message of ["A(B)=C_D", "A".repeat(60)]) {
    const long = draft({ message, scrollMode: "Toujours", speed: "Rapide" });
    const packets = contentPackets(long, null);
    const width = message.length * 6 - 1;
    expect(packets[3]).toEqual([0x30, width & 0xff, width >> 8, 20]);
    expect(packets.at(-1)).toEqual([0x32]);

    const columns = readColumns(packets);
    expect(columns).toHaveLength(width);
    const grid = messageGrid(long, 32); // début du texte à gauche
    for (let x = 0; x < 32; x++) {
      for (let y = 0; y < 8; y++) expect((columns[x] & (0x80 >> y)) !== 0).toBe(grid[y][x]);
    }
  }
});

test("Apparition envoie une page de 32 colonnes par mot", () => {
  const message = Array(30).fill("A").join(" ");
  const packets = contentPackets(draft({ message, scrollMode: "Apparition" }), null);
  expect(packets[2]).toEqual([0x47, 30]);
  expect(packets[3]).toEqual([0x30, 0xc0, 0x03, 50]);
  expect(readColumns(packets)).toHaveLength(960);
});

test("le panneau éteint reçoit une image vide", () => {
  const packets = contentPackets(draft({ isOn: false, message: "BONJOUR" }), null);
  expect(packets.slice(3).flatMap((packet) => packet.slice(1)).every((byte) => byte === 0)).toBe(true);
});

test("l'heure locale part octet faible en premier", () => {
  const now = new Date(2026, 11, 3, 10, 30, 0);
  const [command, a, b, c, d] = clockPacket(now);
  const seconds = a + b * 256 + c * 65536 + d * 16777216;
  expect(command).toBe(0x41);
  expect(new Date(seconds * 1000).toISOString()).toBe("2026-12-03T10:30:00.000Z");
});
