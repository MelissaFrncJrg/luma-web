const RESTART_DELAY = 300; // le navigateur coupe l'écoute régulièrement

// Partie utilisée de l'API du navigateur, absente des types TypeScript.
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: () => void;
  onresult: (event: RecognitionEvent) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  abort(): void;
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

interface Listeners {
  onStart: () => void;
  onPhrase: (phrase: string, isFinal: boolean) => void;
  onError: (message: string) => void;
}

const UNAVAILABLE = "Reconnaissance vocale indisponible. Essaie avec Chrome.";
const INTERRUPTED = "La reconnaissance vocale s’est interrompue. Relance-la.";
const IGNORED_ERRORS = ["no-speech", "aborted"];
const ERRORS: Record<string, string> = {
  "not-allowed": "Autorise le micro pour ce site.",
  "service-not-allowed": "La reconnaissance vocale est bloquée dans ce navigateur.",
  "audio-capture": "Aucun micro trouvé.",
  network: "La reconnaissance vocale a besoin d’Internet.",
};

// Écoute jusqu'à l'appel de la fonction renvoyée.
export function listen({ onStart, onPhrase, onError }: Listeners): () => void {
  const recognition = createRecognition();
  if (!recognition) {
    onError(UNAVAILABLE);
    return () => {};
  }

  let stopped = false;
  let restartTimer = 0;
  let unfinished = "";

  recognition.onstart = onStart;
  recognition.onresult = (event) => {
    if (stopped) return;
    unfinished = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const phrase = event.results[i][0].transcript.trim();
      if (event.results[i].isFinal) onPhrase(phrase, true);
      else unfinished = `${unfinished} ${phrase}`.trim();
    }
    if (unfinished) onPhrase(unfinished, false);
  };
  recognition.onerror = ({ error }) => {
    if (!stopped && !IGNORED_ERRORS.includes(error)) onError(ERRORS[error] ?? INTERRUPTED);
  };
  recognition.onend = () => {
    if (stopped) return;
    if (unfinished) onPhrase(unfinished, true);
    unfinished = "";
    restartTimer = window.setTimeout(() => recognition.start(), RESTART_DELAY);
  };
  recognition.start();

  return () => {
    stopped = true;
    clearTimeout(restartTimer);
    recognition.abort();
  };
}

function createRecognition(): Recognition | null {
  const browser = window as unknown as Record<string, (new () => Recognition) | undefined>;
  const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;

  const recognition = new SpeechRecognition();
  recognition.lang = "fr-FR";
  recognition.continuous = true;
  recognition.interimResults = true;
  return recognition;
}
