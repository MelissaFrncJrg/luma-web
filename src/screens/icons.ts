import { byId } from "../dom";
import { sameDrawing, type Drawing } from "../drawing";
import { drawLeds } from "../ledCanvas";
import { PICTOGRAMS, type Pictogram } from "../pictograms";
import { COLUMNS, drawingGrid, pictogramGrid } from "../pixelRenderer";
import { createPreview } from "../preview";
import { onChange, setDraft, setState, state } from "../state";

export function setupIcons() {
  const preview = createPreview(document.querySelector<HTMLElement>("#icons [data-preview]")!);
  const tiles = Object.keys(PICTOGRAMS).map((name) => createTile(name as Pictogram));
  byId("pictograms").append(...tiles.map(({ button }) => button));
  byId("create-drawing").addEventListener("click", () => setState({ screen: "drawing" }));

  onChange(() => {
    if (state.screen !== "icons") return;
    const { draft, selectedDrawing, drawingFavorites } = state;

    preview.update(
      draft,
      selectedDrawing
        ? { grid: drawingGrid(selectedDrawing.pixels), label: "Dessin personnalisé" }
        : { grid: pictogramGrid(PICTOGRAMS[draft.pictogram].bits), label: draft.pictogram },
    );
    tiles.forEach(({ name, button }) => {
      button.ariaPressed = String(!selectedDrawing && name === draft.pictogram);
    });
    byId("drawing-favorites-group").hidden = drawingFavorites.length === 0;
    byId("drawing-favorites").replaceChildren(...drawingFavorites.map(createFavorite));
  });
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
