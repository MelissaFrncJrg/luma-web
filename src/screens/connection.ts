import { isConnected } from "../bluetooth";
import offlineIcon from "../assets/icons/status-offline.svg";
import onlineIcon from "../assets/icons/status-online.svg";
import { showHelp } from "../dialog";
import { byId } from "../dom";
import { defaultDraft } from "../draft";
import { closeConnection, openConnection, searchPanel } from "../panel";
import { createPreview } from "../preview";
import { onChange, setState, state } from "../state";

export function setupConnection() {
  const preview = createPreview(document.querySelector<HTMLElement>("#connection [data-preview]")!);
  const openHelp = () => showHelp(closeConnection);

  byId("connect").addEventListener("click", searchPanel);
  byId("reconnect").addEventListener("click", openConnection);
  byId("cancel-connection").addEventListener("click", closeConnection);
  byId("back-home").addEventListener("click", closeConnection);
  byId("help").addEventListener("click", openHelp);
  byId("connection-status").addEventListener("click", () => {
    if (isConnected()) setState({ screen: "settings" });
    else openHelp();
  });

  onChange(() => {
    const connected = isConnected();
    byId<HTMLImageElement>("status-icon").src = connected ? onlineIcon : offlineIcon;
    byId("status-text").textContent = connected ? "Luma" : "Hors ligne";
    if (state.screen === "connection") preview.update(defaultDraft);
  });
}
