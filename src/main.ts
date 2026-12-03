import { setupControls } from "./components/controls";
import { showMessage } from "./components/dialog";
import { setupNavigation } from "./components/navigation";
import { setupPanel } from "./bluetooth/panel";
import { setupActivities } from "./screens/activities";
import { setupConnection } from "./screens/connection";
import { setupDrawing } from "./screens/drawing";
import { setupIcons } from "./screens/icons";
import { setupMessage } from "./screens/message";
import { setupSettings } from "./screens/settings";
import { restore, setState } from "./state/state";

const restored = restore();

setupNavigation(); // en premier : affiche l'écran avant que son aperçu démarre
setupControls();
setupPanel();
setupConnection();
setupMessage();
setupIcons();
setupDrawing();
setupSettings();
setupActivities();

setState({}); // premier affichage
if (!restored) showMessage("Luma", "Certaines données enregistrées n’ont pas pu être restaurées.");
