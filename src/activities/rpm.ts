import { byId } from "../utils/dom";
import { drawLeds } from "../display/ledCanvas";
import { RPM_STOP, rpmPacket, rpmStartPackets } from "../bluetooth/packets";
import { sendLive, sendQuietly } from "../bluetooth/panel";
import { COLUMNS, ROWS, levelsGrid } from "../display/pixelRenderer";
import { onChange, state } from "../state/state";
import { startLive, stopLive } from "./live";
import { settings, updateSettings } from "./settings";

const SEND_INTERVAL = 200; // le panneau s'efface après 1,5 s sans donnée

let running = false;
let error = "";

export function setupRpm() {
  const slider = byId<HTMLInputElement>("rpm");
  const maximum = byId<HTMLInputElement>("rpm-maximum");
  slider.addEventListener("input", render);
  maximum.addEventListener("input", () => {
    updateSettings({ rpmMaximum: maximum.valueAsNumber });
    render();
  });
  byId("rpm-toggle").addEventListener("click", () => {
    if (running) stopLive();
    else void start();
  });
  onChange(() => {
    if (state.screen === "activities") render();
  });
}

async function start() {
  let stopped = false;
  let timer = 0;
  startLive(() => {
    stopped = true;
    running = false;
    clearInterval(timer);
    void sendQuietly([RPM_STOP]);
    render();
  });
  running = true;
  error = "";
  render();

  const sent = await sendQuietly(rpmStartPackets(state.draft));
  if (stopped) return;
  if (!sent) {
    stopLive();
    error = "Activation Bluetooth impossible.";
    return render();
  }
  timer = window.setInterval(() => sendLive(rpmPacket(currentRpm(), settings.rpmMaximum)), SEND_INTERVAL);
}

function currentRpm(): number {
  return byId<HTMLInputElement>("rpm").valueAsNumber;
}

function render() {
  const rpm = currentRpm();
  const maximum = settings.rpmMaximum;
  const columns = Math.floor((Math.min(rpm, maximum) * COLUMNS) / maximum);
  const grid = levelsGrid(Array.from({ length: COLUMNS }, (_, x) => (x < columns ? ROWS : 0)));

  byId("rpm-value").textContent = `${rpm} tr/min`;
  byId("rpm-maximum-value").textContent = `${maximum} tr/min`;
  byId<HTMLInputElement>("rpm-maximum").valueAsNumber = maximum;
  for (const slider of [byId<HTMLInputElement>("rpm"), byId<HTMLInputElement>("rpm-maximum")]) {
    const progress = (slider.valueAsNumber - Number(slider.min)) / (Number(slider.max) - Number(slider.min));
    slider.style.setProperty("--value", `${progress * 100}%`);
  }
  byId("rpm-toggle").textContent = running ? "Arrêter le compte-tours" : "Démarrer le compte-tours";
  byId("rpm-error").textContent = error;
  drawLeds(byId<HTMLCanvasElement>("rpm-canvas"), grid, state.draft.color, 100, COLUMNS, 12);
}
