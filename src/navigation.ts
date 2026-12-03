import { byId } from "./dom";
import { onChange, setState, state, type Screen } from "./state";

const SCREENS: Screen[] = ["connection", "message", "icons", "drawing", "settings"];

export function setupNavigation() {
  const tabs = document.querySelectorAll<HTMLButtonElement>("[data-tab]");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setState({ screen: tab.dataset.tab as Screen }));
  });

  let shownScreen: Screen | null = null;

  onChange(() => {
    if (state.screen === shownScreen) return;
    shownScreen = state.screen;

    SCREENS.forEach((screen) => (byId(screen).hidden = screen !== state.screen));
    byId("tabs").hidden = state.screen === "connection";

    // L'éditeur de dessin fait partie de l'onglet Icônes.
    const activeTab = state.screen === "drawing" ? "icons" : state.screen;
    tabs.forEach((tab) => (tab.ariaCurrent = tab.dataset.tab === activeTab ? "page" : null));
    scrollTo(0, 0);
  });
}
