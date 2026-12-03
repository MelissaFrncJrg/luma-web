import { showMessage } from "../components/dialog";
import { byId } from "../utils/dom";
import { schedulePacket } from "../bluetooth/packets";
import { sendCommand } from "../bluetooth/panel";
import { normalize } from "../display/pixelRenderer";
import { settings, updateSettings } from "./settings";

const NAMES = ["Matin", "Soir"];
const VALID_TEXT = /^[A-Z0-9 :/]{0,16}$/;

export function setupSchedules() {
  byId("schedules").append(...NAMES.map(createForm));
}

function createForm(name: string, index: number) {
  const form = document.createElement("form");
  form.className = "schedule";
  form.innerHTML = `
    <div class="row"><span class="label">${name}</span><input class="select" type="time" required aria-label="Heure, ${name}" /></div>
    <div class="field"><input type="text" autocapitalize="characters" autocomplete="off" aria-label="Message, ${name}" /></div>
    <button class="button button--secondary" data-send>Programmer ${name.toLowerCase()}</button>`;

  const time = form.querySelector<HTMLInputElement>("[type=time]")!;
  const text = form.querySelector<HTMLInputElement>("[type=text]")!;
  time.value = settings.schedules[index].time;
  text.value = settings.schedules[index].text;

  const save = () => {
    const schedules = [...settings.schedules];
    schedules[index] = { time: time.value, text: text.value };
    updateSettings({ schedules });
  };
  time.addEventListener("input", save);
  text.addEventListener("input", save);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = normalize(text.value);
    if (!VALID_TEXT.test(message)) {
      showMessage("Message trop long ou invalide", "Utilise 16 lettres sans accents, chiffres ou espaces maximum.");
      return;
    }
    const [hour, minute] = time.value.split(":").map(Number);
    void sendCommand([schedulePacket(index, hour, minute, message)]);
  });
  return form;
}
