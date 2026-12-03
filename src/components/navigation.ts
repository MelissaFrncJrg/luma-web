import { byId } from "../utils/dom";
import { onChange, setState, state, type Screen } from "../state/state";

const SCREENS_WITH_TABS: Screen[] = ["message", "icons", "drawing", "settings"];
const SCREENS: Screen[] = ["connection", "connecting", "lost", ...SCREENS_WITH_TABS];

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
    byId("tabs").hidden = !SCREENS_WITH_TABS.includes(state.screen);

    // L'éditeur de dessin fait partie de l'onglet Icônes.
    const activeTab = state.screen === "drawing" ? "icons" : state.screen;
    tabs.forEach((tab) => (tab.ariaCurrent = tab.dataset.tab === activeTab ? "page" : null));
    scrollTo(0, 0);
  });
}
