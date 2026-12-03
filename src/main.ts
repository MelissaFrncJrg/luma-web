import { defaultDraft } from "./draft";
import { createPreview } from "./preview";

createPreview(document.querySelector<HTMLElement>("#preview")!, defaultDraft);
