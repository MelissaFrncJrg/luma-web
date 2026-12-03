// Réglages des activités gardés dans le navigateur.
const STORAGE_KEY = "luma.activities";

export interface Schedule {
  time: string; // HH:MM
  text: string;
}

interface ActivitySettings {
  rpmMaximum: number;
  schedules: Schedule[]; // matin, soir
}

export const settings: ActivitySettings = {
  rpmMaximum: 6000,
  schedules: [
    { time: "08:00", text: "BONJOUR" },
    { time: "20:00", text: "BONNE NUIT" },
  ],
};

export function restoreSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    if (saved.rpmMaximum >= 1000 && saved.rpmMaximum <= 12000) settings.rpmMaximum = saved.rpmMaximum;
    if (saved.schedules?.length === settings.schedules.length) settings.schedules = saved.schedules;
  } catch (error) {
    console.error("Réglages des activités illisibles", error);
  }
}

export function updateSettings(changes: Partial<ActivitySettings>) {
  Object.assign(settings, changes);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("Sauvegarde impossible", error);
  }
}
