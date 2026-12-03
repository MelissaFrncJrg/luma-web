import checkIcon from "./assets/icons/check.svg";
import trashIcon from "./assets/icons/trash.svg";
import { byId } from "./dom";

interface DialogOptions {
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
}

export function showDialog(options: DialogOptions) {
  const dialog = byId<HTMLDialogElement>("dialog");
  const confirm = byId<HTMLButtonElement>("dialog-confirm");
  const cancel = byId<HTMLButtonElement>("dialog-cancel");

  byId<HTMLImageElement>("dialog-icon").src = options.destructive ? trashIcon : checkIcon;
  byId("dialog-title").textContent = options.title;
  byId("dialog-text").textContent = options.text;
  confirm.textContent = options.confirmLabel;
  cancel.textContent = options.cancelLabel ?? "";
  cancel.hidden = !options.cancelLabel;

  confirm.onclick = () => {
    dialog.close();
    options.onConfirm?.();
  };
  cancel.onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
}

export function showMessage(title: string, text: string) {
  showDialog({ title, text, confirmLabel: "OK" });
}

export function showHelp(onRetry: () => void) {
  showDialog({
    title: "Panneau introuvable ?",
    text: "Vérifie que le programme Luma est installé sur l’ESP32, que le panneau est alimenté et que le Bluetooth est activé.",
    confirmLabel: "Relancer la recherche",
    cancelLabel: "Fermer",
    onConfirm: onRetry,
  });
}
