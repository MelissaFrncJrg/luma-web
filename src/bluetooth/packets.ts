import { toChannels } from "../state/color";
import { SCROLL_INTERVAL, type Draft, type Speed } from "../state/draft";
import { glyphs } from "../display/pixelFont";
import {
  COLUMNS,
  ROWS,
  appearancePages,
  emptyGrid,
  messageGrid,
  normalize,
  shouldScroll,
  validationError,
  type Grid,
} from "../display/pixelRenderer";

// Commandes du programme Arduino (voir le tableau Bluetooth de CLAUDE.md).
const SETTINGS = 0x0a;
const FRAME = 0x20;
const RGB_FRAME = 0x22;
const COLUMNS_START = 0x30;
const COLUMNS_DATA = 0x31;
const COLUMNS_END = 0x32;
const MODE = 0x40;
const CLOCK = 0x41;
const CONTROL = 0x42;
const SCHEDULE = 0x44;
const REVEAL = 0x46;
const PAGES = 0x47;
const AUDIO = 0x50;
const AUDIO_STATE = 0x51;
const RPM = 0x60;
const RPM_STATE = 0x61;

export const AUDIO_STOP = [AUDIO_STATE, 0];
export const RPM_STOP = [RPM_STATE, 0];

const DATA_BYTES_PER_PACKET = 17;

// picture : icône ou dessin à envoyer à la place du message.
export function contentPackets(draft: Draft, picture: Grid | null): number[][] {
  const start = [settingsPacket(draft), [REVEAL, 0]];
  const canAnimate = draft.isOn && !picture && validationError(draft.message) === null;

  if (canAnimate && draft.scrollMode === "Apparition") {
    return [...start, ...appearancePackets(draft)];
  }
  if (canAnimate && shouldScroll(draft.message, draft.scrollMode)) {
    return [...start, [PAGES, 0], ...columnPackets(messageColumns(draft.message), draft.speed)];
  }
  const grid = draft.isOn ? (picture ?? messageGrid(draft)) : emptyGrid();
  return [...start, [PAGES, 0], ...framePackets(grid)];
}

export function settingsPacket(draft: Draft): number[] {
  return [SETTINGS, draft.brightness, ...toChannels(draft.color)];
}

// Heure locale en secondes, sur 4 octets.
export function clockPacket(now: Date): number[] {
  const seconds = Math.floor(now.getTime() / 1000) - now.getTimezoneOffset() * 60;
  return [CLOCK, ...fourBytes(seconds)];
}

export function modePackets(draft: Draft, mode: number, seconds: number): number[][] {
  return [settingsPacket(draft), [MODE, mode, ...fourBytes(seconds)]];
}

// 0 pause, 1 reprise, 2 remise à zéro.
export function controlPacket(action: number): number[] {
  return [CONTROL, action];
}

export function schedulePacket(index: number, hour: number, minute: number, text: string): number[] {
  return [SCHEDULE, index, hour, minute, ...new TextEncoder().encode(text)];
}

export function audioStartPackets(draft: Draft): number[][] {
  return [settingsPacket(draft), [AUDIO_STATE, 1]];
}

// Deux niveaux de 0 à 8 par octet.
export function spectrumPacket(levels: number[]): number[] {
  const packet = [AUDIO];
  for (let i = 0; i < levels.length; i += 2) packet.push((levels[i] << 4) | levels[i + 1]);
  return packet;
}

export function rpmStartPackets(draft: Draft): number[][] {
  return [settingsPacket(draft), [RPM_STATE, 1]];
}

export function rpmPacket(rpm: number, maximum: number): number[] {
  return [RPM, ...twoBytes(rpm), ...twoBytes(maximum)];
}

// Image fixe en deux paquets : lignes 0 à 3, puis 4 à 7.
export function framePackets(grid: Grid): number[][] {
  const bytes = grid.flatMap((row) =>
    [0, 8, 16, 24].map((start) => toByte(row.slice(start, start + 8))),
  );
  return [
    [FRAME, ...bytes.slice(0, 16)],
    [FRAME + 1, ...bytes.slice(16)],
  ];
}

// Image RGB : trois octets par LED, ligne par ligne.
export function rgbFramePackets(pixels: readonly (string | null)[]): number[][] {
  if (pixels.length !== COLUMNS * ROWS) throw new RangeError("Dimension de l’image RGB invalide");
  const bytes = pixels.flatMap((pixel) => toChannels(pixel ?? "#000000"));
  const packets: number[][] = [];
  for (let offset = 0; offset < bytes.length; offset += DATA_BYTES_PER_PACKET) {
    packets.push([RGB_FRAME, ...twoBytes(offset), ...bytes.slice(offset, offset + DATA_BYTES_PER_PACKET)]);
  }
  return packets;
}

function appearancePackets(draft: Draft): number[][] {
  const pages = appearancePages(draft.message);
  const columns = pages.flatMap((message) =>
    gridColumns(messageGrid({ ...draft, message, scrollMode: "Fixe" })),
  );
  return [[PAGES, pages.length], ...columnPackets(columns, draft.speed)];
}

function columnPackets(columns: number[], speed: Speed): number[][] {
  const packets = [[COLUMNS_START, ...twoBytes(columns.length), SCROLL_INTERVAL[speed]]];
  for (let i = 0; i < columns.length; i += DATA_BYTES_PER_PACKET) {
    packets.push([COLUMNS_DATA, ...twoBytes(i), ...columns.slice(i, i + DATA_BYTES_PER_PACKET)]);
  }
  return [...packets, [COLUMNS_END]];
}

// Chaque lettre fait 5 colonnes, suivies d'une colonne vide sauf à la fin.
function messageColumns(message: string): number[] {
  const columns = [...normalize(message)].flatMap((letter) => {
    const rows = glyphs[letter].split("/");
    const letterColumns = [0, 1, 2, 3, 4].map((x) => toByte(rows.map((row) => row[x] === "1")));
    return [...letterColumns, 0];
  });
  return columns.slice(0, -1);
}

function gridColumns(grid: Grid): number[] {
  return Array.from({ length: COLUMNS }, (_, x) => toByte(grid.map((row) => row[x])));
}

// Le premier élément devient le bit de gauche.
function toByte(bits: boolean[]): number {
  return bits.reduce((byte, lit, index) => (lit ? byte | (0x80 >> index) : byte), 0);
}

function twoBytes(value: number): number[] {
  return [value & 0xff, value >> 8];
}

function fourBytes(value: number): number[] {
  return [0, 8, 16, 24].map((shift) => (value >>> shift) & 0xff);
}
