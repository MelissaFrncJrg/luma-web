import { glyphs } from "../display/pixelFont";
import { normalize } from "../display/pixelRenderer";

const MAX_BATCH = 55;
const MAX_QUEUE = 800;
const MAX_TRANSCRIPT = 500;

// Garde seulement les caractères que le panneau sait afficher.
export function cleanWord(word: string): string {
  const letters = [...normalize(word.replaceAll("’", "'"))].map((letter) => {
    if (letter in glyphs) return letter;
    const withoutAccent = letter.normalize("NFD").replace(/\p{M}/gu, "");
    return withoutAccent in glyphs ? withoutAccent : " ";
  });
  return letters.join("").split(/\s+/).filter(Boolean).join(" ");
}

// Découpe un mot trop long pour un envoi.
export function splitWord(word: string): string[] {
  const parts = [];
  for (let i = 0; i < word.length; i += MAX_BATCH) parts.push(word.slice(i, i + MAX_BATCH));
  return parts;
}

// Retire les mots les plus anciens si l'attente est trop longue.
export function trimQueue(queue: string[]): boolean {
  let dropped = false;
  while (queue.join(" ").length > MAX_QUEUE && queue.length > 1) {
    queue.shift();
    dropped = true;
  }
  return dropped;
}

// Prend assez de mots pour un envoi.
export function takeBatch(queue: string[]): string {
  let batch = queue.shift() ?? "";
  while (queue.length > 0 && batch.length + queue[0].length + 1 <= MAX_BATCH) {
    batch += ` ${queue.shift()}`;
  }
  return batch;
}

export function transcript(history: string, phrase: string): string {
  return [history, phrase].filter(Boolean).join(" ").slice(-MAX_TRANSCRIPT);
}
