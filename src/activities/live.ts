// Micro, transcription et compte-tours : un seul fonctionne à la fois.
let stopCurrent: (() => void) | null = null;

export function startLive(stop: () => void) {
  stopLive();
  stopCurrent = stop;
}

export function stopLive() {
  const stop = stopCurrent;
  stopCurrent = null;
  stop?.();
}
