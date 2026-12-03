import { createSegments } from "../components/controls";
import { showDialog } from "../components/dialog";
import { byId } from "../utils/dom";
import { SQUARE_SIZE, emptyDrawing, paint, pixelIndex, sameDrawing, togglePixel, type Stroke } from "../state/drawing";
import { COLUMNS } from "../display/pixelRenderer";
import { createPreview } from "../display/preview";
import { MAX_FAVORITES } from "../state/savedData";
import { onChange, setState, state } from "../state/state";

const SQUARES = COLUMNS / SQUARE_SIZE;

let square = 0; // carré de 8 × 8 en cours de dessin
let erasing = false;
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
  const showTool = createSegments(byId("drawing-tool"), "Outil de dessin", ["Pinceau", "Gomme"], (index) => {
    erasing = index === 1;
    setState({});
  });

  const validateButton = byId<HTMLButtonElement>("validate-drawing");
  const favoriteButton = byId<HTMLButtonElement>("favorite-drawing");
  validateButton.addEventListener("click", () => {
    setState({ selectedPicture: state.drawing, screen: "icons" });
  });
  favoriteButton.addEventListener("click", toggleFavorite);
  byId("back-to-icons").addEventListener("click", () => setState({ screen: "icons" }));
  byId("clear-drawing").addEventListener("click", confirmClear);

  onChange(() => {
    if (state.screen !== "drawing") return;
    const { draft, drawing, drawingFavorites } = state;
    const isEmpty = drawing.every((pixel) => pixel === null);
    const isFavorite = isCurrentFavorite();
    const isFull = drawingFavorites.length >= MAX_FAVORITES;

    preview.update(draft, { pixels: drawing, label: "Dessin personnalisé" });
    showSquare(square);
    showTool(erasing ? 1 : 0);
    byId("square-label").textContent = `Carré ${square + 1} sur ${SQUARES}`;
    byId("stroke-label").textContent = strokeLabel();

    cells.forEach((cell, index) => {
      const pixel = cellPixel(index);
      const row = Math.floor(pixel / COLUMNS) + 1;
      const color = drawing[pixel];
      cell.ariaLabel = `Ligne ${row}, colonne ${(pixel % COLUMNS) + 1}${color ? `, couleur ${color.toUpperCase()}` : ""}`;
      cell.ariaPressed = String(color !== null);
      cell.style.setProperty("--color", color ?? "");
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
    const pixel = cellPixel(index);
    drawing[pixel] = togglePixel(drawing[pixel], brushColor());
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
    setState({ drawing: paint(state.drawing, stroke, point, square, brushColor()) });
  };
  const stop = () => {
    stroke = null;
    setState({});
  };

  grid.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    grid.setPointerCapture(event.pointerId);
    stroke = { previous: null };
    draw(event);
  });
  grid.addEventListener("pointermove", draw);
  grid.addEventListener("pointerup", stop);
  grid.addEventListener("pointercancel", stop);
}

function strokeLabel(): string {
  if (stroke?.color === undefined) return erasing ? "Glisse pour effacer" : "Glisse pour dessiner";
  return stroke.color === null ? "Effacement" : "Dessin";
}

function brushColor(): string | null {
  return erasing ? null : state.draft.color;
}

function isCurrentFavorite(): boolean {
  return state.drawingFavorites.some((favorite) => sameDrawing(favorite, state.drawing));
}

function toggleFavorite() {
  const { drawing } = state;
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
