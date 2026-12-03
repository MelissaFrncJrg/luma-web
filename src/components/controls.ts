import { setupColorPicker } from "./colorPicker";
import { SCROLL_MODES, type ScrollMode } from "../state/draft";
import { onChange, setDraft, state } from "../state/state";

// Réglages présents sur plusieurs écrans : couleur et mode d'affichage.
export function setupControls() {
  document.querySelectorAll<HTMLElement>("[data-palette]").forEach(setupColorPicker);
  document.querySelectorAll<HTMLSelectElement>("[data-scroll-mode]").forEach(setupScrollMode);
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
