import { toChannels } from "../state/color";
import { SCROLL_INTERVAL, type Draft, type Speed } from "../state/draft";
import { glyphs } from "../display/pixelFont";
import {
  COLUMNS,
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
const COLUMNS_START = 0x30;
const COLUMNS_DATA = 0x31;
const COLUMNS_END = 0x32;
const CLOCK = 0x41;
const REVEAL = 0x46;
const PAGES = 0x47;

const COLUMNS_PER_PACKET = 17;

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
  return [CLOCK, ...[0, 8, 16, 24].map((shift) => (seconds >>> shift) & 0xff)];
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

function appearancePackets(draft: Draft): number[][] {
  const pages = appearancePages(draft.message);
  const columns = pages.flatMap((message) =>
    gridColumns(messageGrid({ ...draft, message, scrollMode: "Fixe" })),
  );
  return [[PAGES, pages.length], ...columnPackets(columns, draft.speed)];
}

function columnPackets(columns: number[], speed: Speed): number[][] {
  const packets = [[COLUMNS_START, ...twoBytes(columns.length), SCROLL_INTERVAL[speed]]];
  for (let i = 0; i < columns.length; i += COLUMNS_PER_PACKET) {
    packets.push([COLUMNS_DATA, ...twoBytes(i), ...columns.slice(i, i + COLUMNS_PER_PACKET)]);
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
