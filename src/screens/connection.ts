import { showHelp } from "../dialog";
import { byId } from "../dom";
import { defaultDraft } from "../draft";
import { createPreview } from "../preview";
import { onChange, setState, state } from "../state";

export function setupConnection() {
  const preview = createPreview(document.querySelector<HTMLElement>("#connection [data-preview]")!);
  const openHelp = () => showHelp(() => setState({ screen: "connection" }));

  // Provisoire : ouvre les écrans sans panneau, en attendant le Bluetooth.
  byId("connect").addEventListener("click", () => setState({ screen: "message" }));
  byId("help").addEventListener("click", openHelp);
  byId("connection-status").addEventListener("click", openHelp);

  onChange(() => {
    if (state.screen === "connection") preview.update(defaultDraft);
  });
}
