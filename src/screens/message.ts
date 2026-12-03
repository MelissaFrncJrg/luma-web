import starFilledIcon from "../assets/icons/star-filled.svg";
import starIcon from "../assets/icons/star.svg";
import { byId } from "../utils/dom";
import { MAX_MESSAGE_LENGTH, PAGE_LENGTH, appearancePages, normalize, validationError } from "../display/pixelRenderer";
import { confirmClear, display } from "../bluetooth/panel";
import { createPreview } from "../display/preview";
import { MAX_FAVORITES, MAX_SAVED_MESSAGE } from "../state/savedData";
import { onChange, setDraft, setState, state } from "../state/state";

export function setupMessage() {
  const preview = createPreview(document.querySelector<HTMLElement>("#message [data-preview]")!);
  const input = byId<HTMLInputElement>("message-input");
  const favoriteButton = byId<HTMLButtonElement>("message-favorite");
  const hint = byId("message-hint");

  input.maxLength = MAX_SAVED_MESSAGE; // au-delà, le message ne serait pas restauré
  input.addEventListener("input", () => setDraft({ message: input.value }));
  const displayButton = byId<HTMLButtonElement>("display-message");
  const clearButton = byId<HTMLButtonElement>("clear-from-message");
  displayButton.addEventListener("click", () => display(null));
  clearButton.addEventListener("click", confirmClear);
  favoriteButton.addEventListener("click", toggleFavorite);

  onChange(() => {
    if (state.screen !== "message") return;
    const { draft, favorites } = state;
    const error = validationError(draft.message);
    const isFavorite = favorites.includes(normalize(draft.message));
    const isFull = favorites.length >= MAX_FAVORITES;

    preview.update(draft);
    if (input.value !== draft.message) input.value = draft.message;
    input.ariaInvalid = String(error !== null);
    byId("message-count").textContent = `${[...normalize(draft.message)].length}/${MAX_MESSAGE_LENGTH}`;
    hint.textContent = error ?? messageHint();
    hint.classList.toggle("error", error !== null);

    favoriteButton.querySelector("img")!.src = isFavorite ? starFilledIcon : starIcon;
    favoriteButton.ariaLabel = isFavorite ? "Retirer des favoris" : "Ajouter aux favoris";
    favoriteButton.disabled = error !== null || (!isFavorite && isFull);

    displayButton.disabled = error !== null || state.sending;
    clearButton.disabled = state.sending;
    byId("no-favorite").hidden = favorites.length > 0;
    byId("favorites-full").hidden = !isFull;
    byId("favorites").replaceChildren(...favorites.map(createFavorite));
  });
}

function toggleFavorite() {
  const message = normalize(state.draft.message);
  const favorites = state.favorites.includes(message)
    ? state.favorites.filter((favorite) => favorite !== message)
    : [...state.favorites, message];
  setState({ favorites });
}

function createFavorite(message: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.textContent = message;
  button.ariaPressed = String(message === state.draft.message);
  button.addEventListener("click", () => setDraft({ message }));
  return button;
}

function messageHint(): string {
  if (state.draft.scrollMode !== "Apparition") return `Auto : défile au-delà de ${PAGE_LENGTH} caractères.`;
  const text = normalize(state.draft.message);
  const currentWord = text.split(" ").at(-1) ?? "";
  const pages = appearancePages(text).length;
  return `Mot actuel : ${[...currentWord].length}/${PAGE_LENGTH} caractères · ${pages} écran(s). Les mots plus longs sont découpés.`;
}
