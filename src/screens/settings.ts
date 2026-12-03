import { createSegments } from "../components/controls";
import { showDialog } from "../components/dialog";
import { byId } from "../utils/dom";
import { SPEEDS } from "../state/draft";
import { applySettings, clearAndDisconnect, closeConnection } from "../bluetooth/panel";
import { onChange, setDraft, state } from "../state/state";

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
  const disconnectButton = byId<HTMLButtonElement>("disconnect");
  disconnectButton.addEventListener("click", confirmDisconnect);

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
    disconnectButton.disabled = state.sending;
  });
}

function confirmDisconnect() {
  showDialog({
    title: "Déconnecter le panneau ?",
    text: "Sans effacement, ton contenu reste sur le panneau. Tes réglages sont gardés.",
    confirmLabel: "Effacer et déconnecter",
    cancelLabel: "Annuler",
    onConfirm: clearAndDisconnect,
    alternative: { label: "Déconnecter sans effacer", onClick: closeConnection },
  });
}
