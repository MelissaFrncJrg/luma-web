import { byId } from "../utils/dom";
import { onChange, setState, state, type Screen } from "../state/state";

const SCREENS_WITH_TABS: Screen[] = ["message", "icons", "drawing", "settings", "activities"];
const SCREENS: Screen[] = ["connection", "connecting", "lost", ...SCREENS_WITH_TABS];

// Écrans ouverts depuis un onglet.
const PARENT_TABS: Partial<Record<Screen, Screen>> = { drawing: "icons", activities: "settings" };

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

    const activeTab = PARENT_TABS[state.screen] ?? state.screen;
    tabs.forEach((tab) => (tab.ariaCurrent = tab.dataset.tab === activeTab ? "page" : null));
    scrollTo(0, 0);
  });
}
