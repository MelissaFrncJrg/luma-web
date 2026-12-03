import { COLORS, SCROLL_MODES, type Color, type ScrollMode } from "./draft";
import { onChange, setDraft, state } from "./state";

// Réglages présents sur plusieurs écrans : couleur et mode d'affichage.
export function setupControls() {
  document.querySelectorAll<HTMLElement>("[data-palette]").forEach(setupPalette);
  document.querySelectorAll<HTMLSelectElement>("[data-scroll-mode]").forEach(setupScrollMode);
}

function setupPalette(container: HTMLElement, index: number) {
  const swatches = Object.entries(COLORS).map(
    ([name, value]) => `
      <label class="swatch" style="--color: ${value}">
        <input type="radio" name="color-${index}" value="${name}" aria-label="${name}" />
      </label>`,
  );
  container.innerHTML = `
    <legend class="visually-hidden">Couleur</legend>
    <div class="row">
      <span class="label">Couleur</span>
      <span class="caption muted" data-color-name></span>
    </div>
    <div class="palette">${swatches.join("")}</div>`;

  const colorName = container.querySelector("[data-color-name]")!;
  const inputs = container.querySelectorAll("input");
  inputs.forEach((input) => {
    input.addEventListener("change", () => setDraft({ color: input.value as Color }));
  });

  onChange(() => {
    colorName.textContent = state.draft.color;
    inputs.forEach((input) => (input.checked = input.value === state.draft.color));
  });
}

function setupScrollMode(select: HTMLSelectElement) {
  SCROLL_MODES.forEach((mode) => select.add(new Option(mode)));
  select.addEventListener("change", () => setDraft({ scrollMode: select.value as ScrollMode }));
  onChange(() => (select.value = state.draft.scrollMode));
}

// Choix parmi plusieurs boutons côte à côte. Renvoie une fonction qui affiche le choix actif.
export function createSegments(
  container: HTMLElement,
  label: string,
  options: readonly string[],
  onSelect: (index: number) => void,
) {
  container.role = "group";
  container.ariaLabel = label;
  const buttons = options.map((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option;
    button.addEventListener("click", () => onSelect(index));
    return button;
  });
  container.append(...buttons);

  return (selected: number) => {
    buttons.forEach((button, index) => (button.ariaPressed = String(index === selected)));
  };
}
