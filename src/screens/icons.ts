import { byId } from "../utils/dom";
import { fullPanelColors, sameDrawing, type Drawing } from "../state/drawing";
import { drawLeds } from "../display/ledCanvas";
import { PICTOGRAMS, type Pictogram } from "../state/pictograms";
import { COLUMNS, drawingGrid, pictogramGrid } from "../display/pixelRenderer";
import { confirmClear, display } from "../bluetooth/panel";
import { createPreview, type Picture } from "../display/preview";
import { onChange, setState, state } from "../state/state";

const colorPattern = fullPanelColors();

export function setupIcons() {
  const preview = createPreview(document.querySelector<HTMLElement>("#icons [data-preview]")!);
  const tiles = Object.keys(PICTOGRAMS).map((name) => createTile(name as Pictogram));
  byId("pictograms").append(...tiles.map(({ button }) => button));
  const displayButton = byId<HTMLButtonElement>("display-icon");
  const clearButton = byId<HTMLButtonElement>("clear-from-icons");
  const colorsButton = byId<HTMLButtonElement>("select-colors");
  displayButton.addEventListener("click", () => display(currentPicture()));
  clearButton.addEventListener("click", confirmClear);
  colorsButton.addEventListener("click", () => setState({ selectedPicture: "colors" }));
  byId("create-drawing").addEventListener("click", () => setState({ screen: "drawing" }));

  onChange(() => {
    if (state.screen !== "icons") return;
    const { draft, selectedPicture, drawingFavorites } = state;

    preview.update(draft, currentPicture());
    displayButton.disabled = state.sending;
    clearButton.disabled = state.sending;
    tiles.forEach(({ name, button }) => {
      button.ariaPressed = String(!selectedPicture && name === draft.pictogram);
    });
    colorsButton.ariaPressed = String(selectedPicture === "colors");
    byId("icon-palette").hidden = selectedPicture !== null;
    byId("drawing-favorites-group").hidden = drawingFavorites.length === 0;
    byId("drawing-favorites").replaceChildren(...drawingFavorites.map(createFavorite));
  });
}

function currentPicture(): Picture {
  const { draft, selectedPicture } = state;
  if (selectedPicture === "colors") return { pixels: colorPattern, label: "256 couleurs" };
  return selectedPicture
    ? { pixels: selectedPicture, label: "Dessin personnalisé" }
    : { grid: pictogramGrid(PICTOGRAMS[draft.pictogram].bits), label: draft.pictogram };
}

function createTile(name: Pictogram) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tile";
  button.innerHTML = `<img src="${PICTOGRAMS[name].image}" alt="" />${name}`;
  button.addEventListener("click", () => {
    setState({ selectedPicture: null, draft: { ...state.draft, pictogram: name } });
  });
  return { name, button };
}

function createFavorite(favorite: Drawing, index: number) {
  const card = document.createElement("div");
  card.className = "drawing-favorite";
  card.innerHTML = `
    <button class="tile" type="button"><canvas></canvas>Dessin ${index + 1}</button>
    <button class="drawing-favorite__remove" type="button" aria-label="Retirer le dessin ${index + 1} des favoris">×</button>`;

  const [select, remove] = card.querySelectorAll("button");
  const { selectedPicture } = state;
  select.ariaPressed = String(Array.isArray(selectedPicture) && sameDrawing(selectedPicture, favorite));
  select.addEventListener("click", () => {
    setState({ drawing: favorite, selectedPicture: favorite });
  });
  remove.addEventListener("click", () => {
    setState({ drawingFavorites: state.drawingFavorites.filter((other) => other !== favorite) });
  });
  // Petites LED : un grand canvas très réduit deviendrait illisible.
  drawLeds(card.querySelector("canvas")!, drawingGrid(favorite), state.draft.color, 100, COLUMNS, 6);
  return card;
}
