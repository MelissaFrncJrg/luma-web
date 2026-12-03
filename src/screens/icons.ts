import { byId } from "../utils/dom";
import { sameDrawing, type Drawing } from "../state/drawing";
import { drawLeds } from "../display/ledCanvas";
import { PICTOGRAMS, type Pictogram } from "../state/pictograms";
import { COLUMNS, drawingGrid, pictogramGrid } from "../display/pixelRenderer";
import { confirmClear, display } from "../bluetooth/panel";
import { createPreview, type Picture } from "../display/preview";
import { onChange, setDraft, setState, state } from "../state/state";

export function setupIcons() {
  const preview = createPreview(document.querySelector<HTMLElement>("#icons [data-preview]")!);
  const tiles = Object.keys(PICTOGRAMS).map((name) => createTile(name as Pictogram));
  byId("pictograms").append(...tiles.map(({ button }) => button));
  const displayButton = byId<HTMLButtonElement>("display-icon");
  const clearButton = byId<HTMLButtonElement>("clear-from-icons");
  displayButton.addEventListener("click", () => display(currentPicture()));
  clearButton.addEventListener("click", confirmClear);
  byId("create-drawing").addEventListener("click", () => setState({ screen: "drawing" }));

  onChange(() => {
    if (state.screen !== "icons") return;
    const { draft, selectedDrawing, drawingFavorites } = state;

    preview.update(draft, currentPicture());
    displayButton.disabled = state.sending;
    clearButton.disabled = state.sending;
    tiles.forEach(({ name, button }) => {
      button.ariaPressed = String(!selectedDrawing && name === draft.pictogram);
    });
    byId("drawing-favorites-group").hidden = drawingFavorites.length === 0;
    byId("drawing-favorites").replaceChildren(...drawingFavorites.map(createFavorite));
  });
}

function currentPicture(): Picture {
  const { draft, selectedDrawing } = state;
  return selectedDrawing
    ? { grid: drawingGrid(selectedDrawing.pixels), label: "Dessin personnalisé" }
    : { grid: pictogramGrid(PICTOGRAMS[draft.pictogram].bits), label: draft.pictogram };
}

function createTile(name: Pictogram) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tile";
  button.innerHTML = `<img src="${PICTOGRAMS[name].image}" alt="" />${name}`;
  button.addEventListener("click", () => {
    setState({ selectedDrawing: null, draft: { ...state.draft, pictogram: name } });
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
  const { selectedDrawing } = state;
  select.ariaPressed = String(selectedDrawing !== null && sameDrawing(selectedDrawing, favorite));
  select.addEventListener("click", () => {
    setState({ drawing: favorite.pixels, selectedDrawing: favorite });
    setDraft({ color: favorite.color });
  });
  remove.addEventListener("click", () => {
    setState({ drawingFavorites: state.drawingFavorites.filter((other) => other !== favorite) });
  });
  // Petites LED : un grand canvas très réduit deviendrait illisible.
  drawLeds(card.querySelector("canvas")!, drawingGrid(favorite.pixels), favorite.color, 100, COLUMNS, 6);
  return card;
}
