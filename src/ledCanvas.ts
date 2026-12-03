import { COLORS, type Color } from "./draft";
import { COLUMNS, ROWS, type Grid } from "./pixelRenderer";

const PIXEL_OFF = "#203022";

export function drawLeds(
  canvas: HTMLCanvasElement,
  grid: Grid,
  color: Color,
  brightness: number,
  visibleColumns = COLUMNS,
  cell = 32, // taille d'une LED dans le canvas, réduite ensuite par le CSS
) {
  canvas.width = COLUMNS * cell;
  canvas.height = ROWS * cell;
  const context = canvas.getContext("2d")!;

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLUMNS; x++) {
      const lit = grid[y][x] && brightness > 0 && x < visibleColumns;
      context.fillStyle = lit ? COLORS[color] : PIXEL_OFF;
      context.globalAlpha = lit ? 0.4 + brightness * 0.006 : 1;
      context.beginPath();
      context.roundRect((x + 0.19) * cell, (y + 0.19) * cell, 0.62 * cell, 0.62 * cell, 0.06 * cell);
      context.fill();
    }
  }
}
