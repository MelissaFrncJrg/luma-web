import { contentPackets, framePackets } from "../bluetooth/packets";
import { sendQuietly } from "../bluetooth/panel";
import { emptyGrid, scrollLength } from "../display/pixelRenderer";
import { SCROLL_INTERVAL } from "../state/draft";
import { onChange, state } from "../state/state";
import { byId } from "../utils/dom";
import { startLive, stopLive } from "./live";
import { listen } from "./recognition";
import { cleanWord, splitWord, takeBatch, transcript, trimQueue } from "./speech";

const FLUSH_DELAY = 800; // attente avant d'envoyer le dernier mot entendu
const LATE_QUEUE = 150;
const LISTENING = "À l’écoute";

let session = 0; // change à chaque arrêt : les envois en attente s'arrêtent
let running = false;
let sending = false;
let flushTimer = 0;
let status = "Arrêtée";
let text = "";
let history = ""; // phrases terminées
let words: string[] = []; // phrase en cours
let queuedWords = 0; // mots de cette phrase déjà dans la file
let queue: string[] = []; // mots à afficher

export function setupTranscription() {
  byId("speech-toggle").addEventListener("click", () => {
    if (running) stopLive();
    else start();
  });
  onChange(() => {
    if (state.screen === "activities") render();
  });
}

function start() {
  let stopListening = () => {};
  startLive(() => {
    stopListening();
    stop();
  });
  running = true;
  text = history = "";
  setStatus("Autorisation du micro…");
  stopListening = listen({
    onStart: () => setStatus(LISTENING),
    onPhrase: acceptPhrase,
    onError: fail,
  });
}

function stop() {
  session++;
  running = sending = false;
  clearTimeout(flushTimer);
  words = [];
  queuedWords = 0;
  queue = [];
  clearPanel();
  setStatus("Arrêtée");
}

function fail(message: string) {
  stopLive();
  setStatus(message);
}

function acceptPhrase(phrase: string, isFinal: boolean) {
  clearTimeout(flushTimer);
  text = transcript(history, phrase);
  words = phrase.split(/\s+/).filter(Boolean);
  if (isFinal) {
    queueWords(words.length);
    history = text;
    words = [];
    queuedWords = 0;
  } else {
    queueWords(words.length - 1); // le dernier mot peut encore changer
    flushTimer = window.setTimeout(() => queueWords(words.length), FLUSH_DELAY);
  }
  render();
}

function queueWords(end: number) {
  for (const word of words.slice(queuedWords, end)) queue.push(...splitWord(cleanWord(word)));
  queuedWords = Math.max(queuedWords, end);
  if (trimQueue(queue)) setStatus(`${LISTENING} · certains mots ignorés`);
  else if (queue.join(" ").length > LATE_QUEUE) setStatus(`${LISTENING} · affichage en retard`);
  if (!sending && queue.length > 0) void showQueue();
}

async function showQueue() {
  const currentSession = session;
  sending = true;
  while (queue.length > 0) {
    const message = takeBatch(queue);
    const sent = await sendMessage(message);
    if (session !== currentSession) return;
    if (!sent) return fail("Envoi Bluetooth impossible.");
    await wait(scrollLength(message) * SCROLL_INTERVAL.Rapide);
    if (session !== currentSession) return;
  }
  sending = false;
  clearPanel();
  setStatus(LISTENING);
}

function sendMessage(message: string) {
  const draft = { ...state.draft, message, isOn: true, scrollMode: "Toujours", speed: "Rapide" } as const;
  return sendQuietly(contentPackets(draft, null));
}

function clearPanel() {
  void sendQuietly(framePackets(emptyGrid()));
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function setStatus(newStatus: string) {
  status = newStatus;
  render();
}

function render() {
  byId("speech-toggle").textContent = running ? "Arrêter la transcription" : "Démarrer la transcription";
  byId("speech-status").textContent = status;
  byId("speech-text").textContent = text || "Les paroles reconnues apparaîtront ici.";
}
