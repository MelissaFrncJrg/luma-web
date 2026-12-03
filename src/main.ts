import { setupControls } from "./controls";
import { showMessage } from "./dialog";
import { setupNavigation } from "./navigation";
import { setupPanel } from "./panel";
import { setupConnection } from "./screens/connection";
import { setupDrawing } from "./screens/drawing";
import { setupIcons } from "./screens/icons";
import { setupMessage } from "./screens/message";
import { setupSettings } from "./screens/settings";
import { restore, setState } from "./state";

const restored = restore();

setupNavigation(); // en premier : affiche l'écran avant que son aperçu démarre
setupControls();
setupPanel();
setupConnection();
setupMessage();
setupIcons();
setupDrawing();
setupSettings();

setState({}); // premier affichage
if (!restored) showMessage("Luma", "Les données enregistrées n’ont pas pu être restaurées.");
