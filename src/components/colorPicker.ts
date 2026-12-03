import { MAX_CHANNEL, fromChannels, toChannels } from "../state/color";
import { COLORS } from "../state/draft";
import { onChange, setDraft, state } from "../state/state";

const CHANNELS = ["Rouge", "Vert", "Bleu"];
const TRACK_COLORS = ["#ff4d4d", "#4dff6a", "#4d8dff"];

export function setupColorPicker(container: HTMLElement, index: number) {
  container.innerHTML = `
    <legend class="visually-hidden">Couleur</legend>
    <div class="row">
      <span class="label">Couleur</span>
      <span class="caption muted" data-color-name></span>
    </div>
    <div class="palette">${Object.entries(COLORS).map(swatchHtml(index)).join("")}</div>
    <details class="rgb">
      <summary class="label">Couleur personnalisée</summary>
      <label class="row">Choisir sur une palette <input class="rgb__palette" type="color" /></label>
      ${CHANNELS.map(channelHtml).join("")}
    </details>`;

  const name = container.querySelector("[data-color-name]")!;
  const swatches = container.querySelectorAll<HTMLInputElement>("[type=radio]");
  const palette = container.querySelector<HTMLInputElement>("[type=color]")!;
  const sliders = container.querySelectorAll<HTMLInputElement>("[type=range]");
  const numbers = container.querySelectorAll<HTMLInputElement>("[type=number]");

  const setChannel = (channel: number, value: number) => {
    const channels = toChannels(state.draft.color);
    channels[channel] = value;
    setDraft({ color: fromChannels(channels) });
  };

  swatches.forEach((swatch) => {
    swatch.addEventListener("change", () => setDraft({ color: swatch.value }));
  });
  palette.addEventListener("input", () => setDraft({ color: palette.value }));
  sliders.forEach((slider, channel) => {
    slider.addEventListener("input", () => setChannel(channel, slider.valueAsNumber));
  });
  numbers.forEach((number, channel) => {
    number.addEventListener("change", () => setChannel(channel, number.valueAsNumber));
  });

  onChange(() => {
    const { color } = state.draft;
    name.textContent = colorName(color);
    palette.value = color;
    swatches.forEach((swatch) => (swatch.checked = swatch.value === color));
    toChannels(color).forEach((value, channel) => {
      sliders[channel].valueAsNumber = value;
      sliders[channel].style.setProperty("--value", `${(value / MAX_CHANNEL) * 100}%`);
      numbers[channel].valueAsNumber = value;
    });
  });
}

function swatchHtml(index: number) {
  return ([name, color]: [string, string]) => `
    <label class="swatch" style="--color: ${color}">
      <input type="radio" name="color-${index}" value="${color}" aria-label="${name}" />
    </label>`;
}

function channelHtml(label: string, channel: number): string {
  return `
    <div class="rgb__channel" style="--track: ${TRACK_COLORS[channel]}">
      <span>${label}</span>
      <input class="slider" type="range" min="0" max="${MAX_CHANNEL}" aria-label="${label}" />
      <input class="number-field" type="number" min="0" max="${MAX_CHANNEL}" aria-label="${label}, valeur de 0 à ${MAX_CHANNEL}" />
    </div>`;
}

function colorName(color: string): string {
  const preset = Object.entries(COLORS).find(([, value]) => value === color);
  return preset ? preset[0] : color.toUpperCase();
}
