import { stopLive } from "../activities/live";
import { setupRpm } from "../activities/rpm";
import { setupSchedules } from "../activities/schedules";
import { restoreSettings } from "../activities/settings";
import { setupTranscription } from "../activities/transcription";
import { setupVisualizer } from "../activities/visualizer";
import { setupWeather } from "../activities/weather";
import { byId } from "../utils/dom";
import { controlPacket, modePackets } from "../bluetooth/packets";
import { sendCommand } from "../bluetooth/panel";
import { onChange, setState, state } from "../state/state";

const POMODORO_SECONDS = 25 * 60;

export function setupActivities() {
  restoreSettings();
  setupVisualizer();
  setupTranscription();
  setupRpm();
  setupWeather();
  setupSchedules();
  setupModes();

  byId("open-activities").addEventListener("click", () => setState({ screen: "activities" }));
  byId("back-to-settings").addEventListener("click", () => setState({ screen: "settings" }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLive();
  });

  const sendButtons = document.querySelectorAll<HTMLButtonElement>("#activities [data-send]");
  onChange(() => {
    if (state.screen !== "activities") stopLive();
    sendButtons.forEach((button) => (button.disabled = state.sending));
  });
}

function setupModes() {
  const minutes = byId<HTMLInputElement>("timer-minutes");
  const animation = byId<HTMLSelectElement>("animation");

  byId("clock").addEventListener("click", () => launch(1));
  byId("stopwatch").addEventListener("click", () => launch(2));
  byId("timer-form").addEventListener("submit", (event) => {
    event.preventDefault();
    launch(3, minutes.valueAsNumber * 60);
  });
  byId("pomodoro").addEventListener("click", () => launch(4, POMODORO_SECONDS));
  byId("show-animation").addEventListener("click", () => launch(Number(animation.value)));

  document.querySelectorAll<HTMLButtonElement>("[data-control]").forEach((button) => {
    button.addEventListener("click", () => sendCommand([controlPacket(Number(button.dataset.control))]));
  });
}

function launch(mode: number, seconds = 0) {
  stopLive();
  void sendCommand(modePackets(state.draft, mode, seconds));
}
