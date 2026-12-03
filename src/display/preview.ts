import pauseIcon from "../assets/icons/pause.svg";
import playIcon from "../assets/icons/play.svg";
import { SCROLL_INTERVAL, defaultDraft, type Draft, type Speed } from "../state/draft";
import { drawLeds } from "./ledCanvas";
import type { Drawing } from "../state/drawing";
import { COLUMNS, ROWS, drawingGrid, emptyGrid, messageGrid, shouldScroll, type Grid } from "./pixelRenderer";

const REVEAL_STEP = 100; // Apparition : 4 colonnes toutes les 100 ms

const PAGE_DURATION: Record<Speed, number> = { Lente: 4000, Normale: 3000, Rapide: 2400 };

// Icône ou dessin : remplace le message dans l'aperçu et reste fixe.
export type Picture = { grid: Grid; label: string } | { pixels: Drawing; label: string };

export function createPreview(container: HTMLElement) {
  container.classList.add("preview");
  container.innerHTML = `
    <div class="preview__row preview__heading"><span>APERÇU</span><span>${COLUMNS} × ${ROWS}</span></div>
    <div class="preview__screen">
      <canvas role="img"></canvas>
    </div>
    <div class="preview__row">
      <span class="preview__mode"></span>
      <button class="preview__pause" type="button"><img alt="" /></button>
    </div>`;

  const canvas = container.querySelector("canvas")!;
  const modeLabel = container.querySelector(".preview__mode")!;
  const pauseButton = container.querySelector("button")!;
  const pauseImage = pauseButton.querySelector("img")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let draft = defaultDraft;
  let picture: Picture | null = null;
  let paused = false;
  let elapsed = 0;
  let lastTime = 0;
  let frame = 0;

  function update(newDraft: Draft, newPicture: Picture | null = null) {
    const contentChanged =
      newDraft.message !== draft.message || newDraft.scrollMode !== draft.scrollMode;
    if (contentChanged) elapsed = 0;
    draft = newDraft;
    picture = newPicture;
    modeLabel.textContent = picture ? "Fixe" : draft.scrollMode;
    canvas.ariaLabel = draft.isOn ? `Aperçu : ${picture?.label ?? draft.message}` : "Aperçu éteint";
    restart();
  }

  function restart() {
    cancelAnimationFrame(frame);
    draw();
    const moves =
      !picture &&
      (draft.scrollMode === "Apparition" || shouldScroll(draft.message, draft.scrollMode));
    if (moves && draft.isOn && !paused && !reducedMotion.matches) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  function animate(time: number) {
    if (!container.checkVisibility()) return; // relancé par update() au retour sur l'écran
    // Le maximum évite un saut quand l'onglet redevient visible.
    elapsed += Math.min(Math.max(0, time - lastTime), 100);
    lastTime = time;
    draw();
    frame = requestAnimationFrame(animate);
  }

  function draw() {
    if (picture) {
      const grid = "pixels" in picture ? drawingGrid(picture.pixels) : picture.grid;
      drawLeds(canvas, draft.isOn ? grid : emptyGrid(), draft.color, draft.brightness);
      return;
    }
    const { step, visibleColumns } = animationState();
    drawLeds(canvas, messageGrid(draft, step), draft.color, draft.brightness, visibleColumns);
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
  return { update };
}
