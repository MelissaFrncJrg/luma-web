import { byId } from "../utils/dom";
import { drawLeds } from "../display/ledCanvas";
import { AUDIO_STOP, audioStartPackets, spectrumPacket } from "../bluetooth/packets";
import { sendLive, sendQuietly } from "../bluetooth/panel";
import { COLUMNS, levelsGrid } from "../display/pixelRenderer";
import { onChange, state } from "../state/state";
import { startLive, stopLive } from "./live";
import { silence, spectrumLevels } from "./spectrum";

const FRAME_INTERVAL = 66; // environ 15 images par seconde
const FFT_SIZE = 512;

type Status = "stopped" | "starting" | "running";

let status: Status = "stopped";
let levels = silence();
let error = "";

export function setupVisualizer() {
  byId("audio-toggle").addEventListener("click", () => {
    if (status === "stopped") void start();
    else stopLive();
  });
  onChange(() => {
    if (state.screen === "activities") render();
  });
}

async function start() {
  let stopped = false;
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let timer = 0;

  startLive(() => {
    stopped = true;
    clearInterval(timer);
    stream?.getTracks().forEach((track) => track.stop());
    void context?.close();
    void sendQuietly([AUDIO_STOP]);
    levels = silence();
    setStatus("stopped");
  });
  error = "";
  setStatus("starting");

  try {
    stream = await openMicrophone();
    if (stopped) return stream.getTracks().forEach((track) => track.stop());

    context = new AudioContext();
    const analyser = new AnalyserNode(context, { fftSize: FFT_SIZE, smoothingTimeConstant: 0 });
    context.createMediaStreamSource(stream).connect(analyser);

    const sent = await sendQuietly(audioStartPackets(state.draft));
    if (stopped) return;
    if (!sent) throw new Error("Envoi Bluetooth impossible");

    const decibels = new Float32Array(analyser.frequencyBinCount);
    const sampleRate = context.sampleRate;
    timer = window.setInterval(() => {
      analyser.getFloatFrequencyData(decibels);
      levels = spectrumLevels(decibels, sampleRate, levels);
      sendLive(spectrumPacket(levels.map(Math.round)));
      render();
    }, FRAME_INTERVAL);
    setStatus("running");
  } catch (cause) {
    console.error(cause);
    if (stopped) return;
    stopLive();
    error = "Impossible d’utiliser le micro. Vérifie qu’il est autorisé.";
    render();
  }
}

// Sans traitement de la voix, qui fausserait les barres.
function openMicrophone() {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
}

function setStatus(newStatus: Status) {
  status = newStatus;
  render();
}

function render() {
  const labels = { stopped: "Activer le micro", starting: "Activation…", running: "Arrêter le micro" };
  byId("audio-toggle").textContent = labels[status];
  byId("audio-error").textContent = error;
  const grid = levelsGrid(levels.map(Math.round));
  drawLeds(byId<HTMLCanvasElement>("audio-canvas"), grid, state.draft.color, 100, COLUMNS, 12);
}
