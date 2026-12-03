import pauseIcon from "./assets/icons/pause.svg";
import playIcon from "./assets/icons/play.svg";
import { COLORS, type Draft, type Speed } from "./draft";
import { COLUMNS, ROWS, messageGrid, shouldScroll } from "./pixelRenderer";

const CELL = 32; // taille d'une LED dans le canvas, réduite ensuite par le CSS
const PIXEL_OFF = "#203022";
const REVEAL_STEP = 100; // Apparition : 4 colonnes toutes les 100 ms

const SCROLL_INTERVAL: Record<Speed, number> = { Lente: 100, Normale: 50, Rapide: 20 };
const PAGE_DURATION: Record<Speed, number> = { Lente: 4000, Normale: 3000, Rapide: 2400 };

export function createPreview(container: HTMLElement, initialDraft: Draft) {
  container.classList.add("preview");
  container.innerHTML = `
    <div class="preview__row preview__heading"><span>APERÇU</span><span>${COLUMNS} × ${ROWS}</span></div>
    <div class="preview__screen">
      <canvas width="${COLUMNS * CELL}" height="${ROWS * CELL}" role="img"></canvas>
    </div>
    <div class="preview__row">
      <span class="preview__mode"></span>
      <button class="preview__pause" type="button"><img alt="" /></button>
    </div>`;

  const canvas = container.querySelector("canvas")!;
  const context = canvas.getContext("2d")!;
  const modeLabel = container.querySelector(".preview__mode")!;
  const pauseButton = container.querySelector("button")!;
  const pauseImage = pauseButton.querySelector("img")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let draft = initialDraft;
  let paused = false;
  let elapsed = 0;
  let lastTime = 0;
  let frame = 0;

  function update(newDraft: Draft) {
    const contentChanged =
      newDraft.message !== draft.message || newDraft.scrollMode !== draft.scrollMode;
    if (contentChanged) elapsed = 0;
    draft = { ...newDraft };
    modeLabel.textContent = draft.scrollMode;
    canvas.ariaLabel = draft.isOn ? `Aperçu : ${draft.message}` : "Aperçu éteint";
    restart();
  }

  function restart() {
    cancelAnimationFrame(frame);
    draw();
    const moves =
      draft.scrollMode === "Apparition" || shouldScroll(draft.message, draft.scrollMode);
    if (moves && draft.isOn && !paused && !reducedMotion.matches) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  function animate(time: number) {
    // Le maximum évite un saut quand l'onglet redevient visible.
    elapsed += Math.min(Math.max(0, time - lastTime), 100);
    lastTime = time;
    draw();
    frame = requestAnimationFrame(animate);
  }

  function draw() {
    const { step, visibleColumns } = animationState();
    const grid = messageGrid(draft, step);

    context.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLUMNS; x++) {
        const lit = grid[y][x] && draft.brightness > 0 && x < visibleColumns;
        context.fillStyle = lit ? COLORS[draft.color] : PIXEL_OFF;
        context.globalAlpha = lit ? 0.4 + draft.brightness * 0.006 : 1;
        context.beginPath();
        context.roundRect((x + 0.19) * CELL, (y + 0.19) * CELL, 0.62 * CELL, 0.62 * CELL, 0.06 * CELL);
        context.fill();
      }
    }
  }

  function animationState() {
    if (draft.scrollMode === "Apparition") {
      if (reducedMotion.matches) return { step: 0, visibleColumns: COLUMNS };
      const duration = PAGE_DURATION[draft.speed];
      const time = elapsed % duration;
      const revealed = Math.floor(time / REVEAL_STEP) * 4;
      const remaining = Math.ceil((duration - time) / REVEAL_STEP) * 4;
      return {
        step: Math.floor(elapsed / duration),
        visibleColumns: Math.min(COLUMNS, revealed, remaining),
      };
    }
    // Sans animation, le début du texte reste visible à gauche.
    const step = reducedMotion.matches
      ? COLUMNS
      : Math.floor(elapsed / SCROLL_INTERVAL[draft.speed]);
    return { step, visibleColumns: COLUMNS };
  }

  function updatePauseButton() {
    pauseImage.src = paused ? playIcon : pauseIcon;
    pauseButton.ariaLabel = paused ? "Reprendre l’aperçu" : "Mettre l’aperçu en pause";
  }

  pauseButton.addEventListener("click", () => {
    paused = !paused;
    updatePauseButton();
    restart();
  });
  reducedMotion.addEventListener("change", restart);

  updatePauseButton();
  update(initialDraft);
  return { update };
}
