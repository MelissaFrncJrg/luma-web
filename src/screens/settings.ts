import { createSegments } from "../controls";
import { showDialog } from "../dialog";
import { byId } from "../dom";
import { SPEEDS } from "../draft";
import { applySettings, closeConnection } from "../panel";
import { onChange, setDraft, state } from "../state";

export function setupSettings() {
  const brightness = byId<HTMLInputElement>("brightness");
  const power = byId<HTMLInputElement>("power");
  const showSpeed = createSegments(byId("speeds"), "Vitesse", SPEEDS, (index) => {
    setDraft({ speed: SPEEDS[index] });
  });

  brightness.addEventListener("input", () => setDraft({ brightness: brightness.valueAsNumber }));
  power.addEventListener("change", () => setDraft({ isOn: power.checked }));
  const applyButton = byId<HTMLButtonElement>("apply");
  applyButton.addEventListener("click", applySettings);
  byId("disconnect").addEventListener("click", confirmDisconnect);

  onChange(() => {
    if (state.screen !== "settings") return;
    const { draft } = state;
    brightness.valueAsNumber = draft.brightness;
    brightness.style.setProperty("--value", `${draft.brightness}%`);
    byId("brightness-value").textContent = `${draft.brightness} %`;
    byId("speed-value").textContent = draft.speed;
    showSpeed(SPEEDS.indexOf(draft.speed));
    power.checked = draft.isOn;
    applyButton.disabled = state.sending;
  });
}

function confirmDisconnect() {
  showDialog({
    title: "Déconnecter le panneau ?",
    text: "Ton contenu reste sur le panneau. Tes réglages sont gardés.",
    confirmLabel: "Déconnecter",
    cancelLabel: "Annuler",
    onConfirm: closeConnection,
  });
}
