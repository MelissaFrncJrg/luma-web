// Une couleur s'écrit "#rrggbb". Chaque canal va de 0 à 255.
export const MAX_CHANNEL = 255;

export function isColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);
}

export function toChannels(color: string): number[] {
  return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
}

export function fromChannels(channels: number[]): string {
  return "#" + channels.map((value) => clampChannel(value).toString(16).padStart(2, "0")).join("");
}

function clampChannel(value: number): number {
  return Math.min(MAX_CHANNEL, Math.max(0, Math.round(value) || 0));
}
