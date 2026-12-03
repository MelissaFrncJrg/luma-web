import { showMessage } from "../components/dialog";
import { byId } from "../utils/dom";
import { display } from "../bluetooth/panel";
import { state } from "../state/state";
import { stopLive } from "./live";

const GRENOBLE =
  "https://api.open-meteo.com/v1/forecast?latitude=45.1885&longitude=5.7245&current=temperature_2m,weather_code";
const TIMEOUT = 8000;

export function setupWeather() {
  const button = byId<HTMLButtonElement>("weather");
  button.addEventListener("click", async () => {
    stopLive();
    button.disabled = true;
    button.textContent = "Chargement…";
    const message = await loadWeather();
    button.disabled = false;
    button.textContent = "Afficher la météo";

    if (state.screen !== "activities") return; // écran quitté pendant le chargement
    if (message) await display(null, { ...state.draft, message, scrollMode: "Apparition" });
    else showMessage("Météo indisponible", "Vérifie la connexion Internet et réessaie.");
  });
}

async function loadWeather(): Promise<string | null> {
  try {
    const response = await fetch(GRENOBLE, { signal: AbortSignal.timeout(TIMEOUT) });
    if (!response.ok) throw new Error(`Réponse ${response.status}`);
    const { current } = await response.json();
    return weatherMessage(current.temperature_2m, current.weather_code);
  } catch (error) {
    console.error(error);
    return null;
  }
}

export function weatherMessage(temperature: number, code: number): string | null {
  if (!(temperature >= -100 && temperature <= 100)) return null;
  return `${condition(code)} ${Math.round(temperature) || 0}C`;
}

// Codes météo WMO, regroupés comme dans l'app iOS.
function condition(code: number): string {
  if (code === 0) return "SOLEIL";
  if (code <= 3 || code === 45 || code === 48) return "NUAGE";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) return "PLUIE";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "NEIGE";
  return "METEO";
}
