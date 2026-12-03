import * as bluetooth from "./bluetooth";
import { showDialog, showMessage } from "../components/dialog";
import type { Draft } from "../state/draft";
import { clockPacket, contentPackets } from "./packets";
import type { Picture } from "../display/preview";
import { setState, state } from "../state/state";

interface Content {
  draft: Draft;
  picture: Picture | null;
}

const APPLE_HELP =
  "Le Bluetooth web ne marche pas sur iPhone ni iPad, même avec Chrome. Utilise l’app Luma, un ordinateur ou un téléphone Android.";
const BROWSER_HELP =
  "Utilise Chrome ou Edge, en HTTPS ou sur localhost. Sous Linux, active d’abord chrome://flags/#enable-experimental-web-platform-features.";

// Dernier contenu envoyé pendant cette visite.
let displayed: Content | null = null;

// À appeler directement depuis un clic : le navigateur l'exige.
export async function searchPanel() {
  if (!bluetooth.isSupported()) {
    showMessage("Bluetooth indisponible", isApplePhoneOrTablet() ? APPLE_HELP : BROWSER_HELP);
    return;
  }
  try {
    await bluetooth.choosePanel();
  } catch (error) {
    // NotFoundError : la personne a fermé la fenêtre sans choisir.
    if ((error as DOMException).name !== "NotFoundError") {
      console.error(error);
      showMessage("Recherche impossible", "Vérifie que le Bluetooth est activé et autorisé.");
    }
    return;
  }
  await openConnection();
}

// Un iPad peut se présenter comme un Mac, mais un Mac n'a pas d'écran tactile.
function isApplePhoneOrTablet(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
}

export async function openConnection() {
  setState({ screen: "connecting" });
  try {
    await bluetooth.connect();
  } catch (error) {
    if (state.screen !== "connecting") return; // annulé entre-temps
    console.error(error);
    setState({ screen: "lost" });
    showMessage("Connexion impossible", "Vérifie que le panneau est allumé et que son programme est à jour.");
    return;
  }
  if (state.screen !== "connecting") return;
  setState({ screen: "message" });
  await trySend([clockPacket(new Date())], "Synchronisation de l’heure impossible.");
}

export function closeConnection() {
  bluetooth.disconnect();
  displayed = null;
  setState({ screen: "connection" });
}

// Reste connecté si l'effacement échoue. Ne change pas le réglage « Panneau allumé ».
export async function clearAndDisconnect() {
  const draft = { ...state.draft, isOn: false };
  if (await sendContent({ draft, picture: null }, "Effacement Bluetooth impossible.")) closeConnection();
}

export function setupPanel() {
  bluetooth.onConnectionLost(() => setState({ screen: "lost" }));
}

export async function display(picture: Picture | null, draft = state.draft) {
  setState({ draft: { ...state.draft, isOn: true } });
  displayed = { draft: { ...draft, isOn: true }, picture };
  if (!(await sendContent(displayed, "Envoi Bluetooth impossible."))) return;
  showDialog({
    title: "Commande transmise",
    text: "La commande Bluetooth a été transmise. Vérifie le résultat sur le panneau.",
    confirmLabel: "OK",
    preview: displayed,
  });
}

// Garde le contenu affiché et change seulement ses réglages.
export async function applySettings() {
  const { brightness, scrollMode, speed, isOn } = state.draft;
  if (displayed) displayed = { ...displayed, draft: { ...displayed.draft, brightness, scrollMode, speed, isOn } };
  const content = displayed ?? { draft: state.draft, picture: null };
  if (await sendContent(content, "Envoi Bluetooth impossible.")) {
    showMessage("Réglages appliqués", "La commande Bluetooth a été transmise.");
  }
}

export function confirmClear() {
  showDialog({
    title: "Effacer le panneau ?",
    text: "Le panneau sera effacé. Ton message et tes favoris sont gardés.",
    confirmLabel: "Effacer le panneau",
    cancelLabel: "Annuler",
    destructive: true,
    onConfirm: clear,
  });
}

async function clear() {
  setState({ draft: { ...state.draft, isOn: false } });
  displayed = null;
  await sendContent({ draft: state.draft, picture: null }, "Effacement Bluetooth impossible.");
}

function sendContent({ draft, picture }: Content, errorText: string) {
  return trySend(contentPackets(draft, picture?.grid ?? null), errorText);
}

// Lance une activité du panneau.
export async function sendCommand(packets: number[][]) {
  if (await trySend(packets, "Envoi Bluetooth impossible.")) {
    showMessage("Commande transmise", "Vérifie le résultat sur le panneau.");
  }
}

export const sendLive = bluetooth.sendLive;

// Sans fenêtre de confirmation ni d'erreur.
export async function sendQuietly(packets: number[][]): Promise<boolean> {
  if (!bluetooth.isConnected()) return false;
  try {
    await bluetooth.send(packets);
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

// Renvoie true si le panneau a reçu les commandes.
async function trySend(packets: number[][], errorText: string): Promise<boolean> {
  setState({ sending: true });
  try {
    await bluetooth.send(packets);
    return true;
  } catch (error) {
    console.error(error);
    showMessage("Luma", errorText);
    return false;
  } finally {
    setState({ sending: false });
  }
}
