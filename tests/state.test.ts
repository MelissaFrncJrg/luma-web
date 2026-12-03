import { beforeEach, expect, test, vi } from "vitest";
import { defaultDraft } from "../src/state/draft";
import { emptyDrawing } from "../src/state/drawing";
import { MAX_SAVED_MESSAGE, defaultData, readSavedData, type SavedData } from "../src/state/savedData";

const pixels = ["#82c8ff", "#ff7669", ...emptyDrawing().slice(2)];
const data = (): SavedData => ({
  draft: { ...defaultDraft, message: "SALUT", brightness: 70 },
  favorites: ["COUCOU"],
  drawing: pixels,
  drawingFavorites: [pixels],
});

test("accepte des données correctes", () => {
  expect(readSavedData(data())).toEqual({ data: data(), complete: true });
});

test("un message trop long ne fait pas perdre le reste", () => {
  const draft = { ...data().draft, message: "A".repeat(MAX_SAVED_MESSAGE + 1) };
  const restored = readSavedData({ ...data(), draft });
  expect(restored.complete).toBe(false);
  expect(restored.data).toEqual({ ...data(), draft: { ...data().draft, message: "MERCI" } });
});

test("garde un message de la taille maximale", () => {
  const saved = { ...data(), draft: { ...defaultDraft, message: "A".repeat(MAX_SAVED_MESSAGE) } };
  expect(readSavedData(saved)).toEqual({ data: saved, complete: true });
});

test.each([
  ["message", 12],
  ["color", "bleu"],
  ["pictogram", "toString"],
  ["brightness", 101],
  ["brightness", "50"],
  ["scrollMode", "Autre"],
  ["speed", "Autre"],
  ["isOn", "oui"],
] as const)("remplace seulement le réglage abîmé : %s = %s", (name, value) => {
  const restored = readSavedData({ ...data(), draft: { ...data().draft, [name]: value } });
  expect(restored.complete).toBe(false);
  expect(restored.data).toEqual({ ...data(), draft: { ...data().draft, [name]: defaultDraft[name] } });
});

test("retire seulement les favoris abîmés", () => {
  const emptyFavorite = emptyDrawing();
  const restored = readSavedData({
    ...data(),
    favorites: ["🐈", null, "COUCOU"],
    drawingFavorites: [emptyFavorite, null, ...data().drawingFavorites],
  });
  expect(restored).toEqual({ data: data(), complete: false });
});

test("garde vingt favoris au maximum", () => {
  const restored = readSavedData({ ...data(), favorites: Array(21).fill("MERCI") });
  expect(restored.complete).toBe(false);
  expect(restored.data.favorites).toHaveLength(20);
});

test("accepte des listes de favoris vides", () => {
  const saved = { ...data(), favorites: [], drawingFavorites: [] };
  expect(readSavedData(saved)).toEqual({ data: saved, complete: true });
});

test("un dessin abîmé ne fait pas perdre le reste", () => {
  const restored = readSavedData({ ...data(), drawing: [true] });
  expect(restored).toEqual({ data: { ...data(), drawing: emptyDrawing() }, complete: false });
});

test.each([null, 12, "texte", [], {}])("des données illisibles donnent les valeurs de départ : %j", (saved) => {
  expect(readSavedData(saved)).toEqual({ data: defaultData(), complete: false });
});

test("convertit les anciens masques avec la couleur du brouillon ou du favori", () => {
  const legacyPixels = [true, ...Array(255).fill(false)];
  const restored = readSavedData({
    ...data(),
    draft: { ...data().draft, color: "Azur" },
    drawing: legacyPixels,
    drawingFavorites: [{ pixels: legacyPixels, color: "Corail" }, { pixels: legacyPixels, color: "#000000" }],
  });
  expect(restored.complete).toBe(true);
  expect(restored.data.draft.color).toBe("#82c8ff");
  expect(restored.data.drawing).toEqual(["#82c8ff", ...emptyDrawing().slice(1)]);
  expect(restored.data.drawingFavorites).toEqual([
    ["#ff7669", ...emptyDrawing().slice(1)],
    ["#d9ff85", ...emptyDrawing().slice(1)],
  ]);
});

test("accepte toutes les couleurs RGB", () => {
  for (const color of ["#000000", "#0a64ff"]) {
    expect(readSavedData({ ...data(), draft: { ...defaultDraft, color } }).complete).toBe(true);
  }
});

// Restauration et sauvegarde, avec un faux localStorage.
const storage = new Map<string, string>();
const loadState = () => import("../src/state/state");

beforeEach(() => {
  storage.clear();
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});

test("une première visite n'est pas une erreur", async () => {
  const { restore, state } = await loadState();
  expect(restore()).toBe(true);
  expect(state).toMatchObject(defaultData());
  expect(storage.size).toBe(0);
});

test("retrouve ce qui a été enregistré", async () => {
  (await loadState()).setState(data());
  vi.resetModules();
  const { restore, state } = await loadState();
  expect(restore()).toBe(true);
  expect(state).toMatchObject(data());
  expect(storage.has("luma.backup")).toBe(false);
});

test("garde les favoris et une copie de la sauvegarde refusée", async () => {
  const text = JSON.stringify({ ...data(), draft: { ...defaultDraft, message: "A".repeat(2000) } });
  storage.set("luma", text);
  const { restore, setState } = await loadState();
  expect(restore()).toBe(false);
  setState({}); // premier affichage : remplace la sauvegarde
  expect(JSON.parse(storage.get("luma")!).favorites).toEqual(["COUCOU"]);
  expect(storage.get("luma.backup")).toBe(text);

  vi.resetModules();
  expect((await loadState()).restore()).toBe(true); // le message ne revient pas à chaque visite
  expect(storage.get("luma.backup")).toBe(text);
});

test("garde une copie d'une sauvegarde illisible", async () => {
  storage.set("luma", "{abîmé");
  const { restore, state } = await loadState();
  expect(restore()).toBe(false);
  expect(state).toMatchObject(defaultData());
  expect(storage.get("luma.backup")).toBe("{abîmé");
});

test("démarre même si le stockage est bloqué", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const blocked = () => {
    throw new Error("bloqué");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  const { restore, setState } = await loadState();
  expect(restore()).toBe(false);
  expect(() => setState({})).not.toThrow();
});
