import { createSegments } from "../components/controls";
import { showDialog } from "../components/dialog";
import { byId } from "../utils/dom";
import { SQUARE_SIZE, emptyDrawing, paint, pixelIndex, sameDrawing, type Drawing, type Stroke } from "../state/drawing";
import { COLUMNS, drawingGrid } from "../display/pixelRenderer";
import { createPreview } from "../display/preview";
import { MAX_FAVORITES } from "../state/savedData";
import { onChange, setState, state } from "../state/state";

const SQUARES = COLUMNS / SQUARE_SIZE;

let square = 0; // carré de 8 × 8 en cours de dessin
let stroke: Stroke | null = null;

export function setupDrawing() {
  const preview = createPreview(document.querySelector<HTMLElement>("#drawing [data-preview]")!);
  const grid = byId("drawing-grid");
  const cells = Array.from({ length: SQUARE_SIZE * SQUARE_SIZE }, (_, index) => createCell(index));
  grid.append(...cells);
  setupPointer(grid);

  const squareNames = Array.from({ length: SQUARES }, (_, index) => String(index + 1));
  const showSquare = createSegments(byId("squares"), "Carré à dessiner", squareNames, (index) => {
    square = index;
    setState({});
  });

  const validateButton = byId<HTMLButtonElement>("validate-drawing");
  const favoriteButton = byId<HTMLButtonElement>("favorite-drawing");
  validateButton.addEventListener("click", () => {
    setState({ selectedDrawing: currentDrawing(), screen: "icons" });
  });
  favoriteButton.addEventListener("click", toggleFavorite);
  byId("back-to-icons").addEventListener("click", () => setState({ screen: "icons" }));
  byId("clear-drawing").addEventListener("click", confirmClear);

  onChange(() => {
    if (state.screen !== "drawing") return;
    const { draft, drawing, drawingFavorites } = state;
    const isEmpty = !drawing.includes(true);
    const isFavorite = isCurrentFavorite();
    const isFull = drawingFavorites.length >= MAX_FAVORITES;

    preview.update(draft, { grid: drawingGrid(drawing), label: "Dessin personnalisé" });
    showSquare(square);
    byId("square-label").textContent = `Carré ${square + 1} sur ${SQUARES}`;
    byId("stroke-label").textContent = strokeLabel();

    grid.style.setProperty("--color", draft.color);
    cells.forEach((cell, index) => {
      const pixel = cellPixel(index);
      const row = Math.floor(pixel / COLUMNS) + 1;
      cell.ariaLabel = `Ligne ${row}, colonne ${(pixel % COLUMNS) + 1}`;
      cell.ariaPressed = String(drawing[pixel]);
    });

    validateButton.disabled = isEmpty;
    favoriteButton.textContent = isFavorite ? "★ Retirer des favoris" : "☆ Ajouter aux favoris";
    favoriteButton.disabled = isEmpty || (!isFavorite && isFull);
    byId("drawings-full").hidden = !isFull || isFavorite;
  });
}

function createCell(index: number) {
  const cell = document.createElement("button");
  cell.type = "button";
  // Clavier seulement (detail = 0) : la souris et le doigt passent par setupPointer.
  cell.addEventListener("click", (event) => {
    if (event.detail !== 0) return;
    const drawing = [...state.drawing];
    drawing[cellPixel(index)] = !drawing[cellPixel(index)];
    setState({ drawing });
  });
  return cell;
}

function cellPixel(index: number): number {
  return pixelIndex(square, index % SQUARE_SIZE, Math.floor(index / SQUARE_SIZE));
}

function setupPointer(grid: HTMLElement) {
  const draw = (event: PointerEvent) => {
    if (!stroke) return;
    const box = grid.getBoundingClientRect();
    const point = {
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height,
    };
    setState({ drawing: paint(state.drawing, stroke, point, square) });
  };
  const stop = () => {
    stroke = null;
    setState({});
  };

  grid.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    grid.setPointerCapture(event.pointerId);
    stroke = { mode: null, previous: null };
    draw(event);
  });
  grid.addEventListener("pointermove", draw);
  grid.addEventListener("pointerup", stop);
  grid.addEventListener("pointercancel", stop);
}

function strokeLabel(): string {
  if (stroke?.mode == null) return "Glisse pour dessiner";
  return stroke.mode ? "Ajout" : "Effacement";
}

function currentDrawing(): Drawing {
  return { pixels: state.drawing, color: state.draft.color };
}

function isCurrentFavorite(): boolean {
  return state.drawingFavorites.some((favorite) => sameDrawing(favorite, currentDrawing()));
}

function toggleFavorite() {
  const drawing = currentDrawing();
  const drawingFavorites = isCurrentFavorite()
    ? state.drawingFavorites.filter((favorite) => !sameDrawing(favorite, drawing))
    : [...state.drawingFavorites, drawing];
  setState({ drawingFavorites });
}

function confirmClear() {
  showDialog({
    title: "Effacer le dessin ?",
    text: "La grille sera vidée.",
    confirmLabel: "Effacer le dessin",
    cancelLabel: "Annuler",
    destructive: true,
    onConfirm: () => setState({ drawing: emptyDrawing() }),
  });
}
