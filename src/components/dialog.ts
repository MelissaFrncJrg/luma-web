import checkIcon from "../assets/icons/check.svg";
import trashIcon from "../assets/icons/trash.svg";
import { byId } from "../utils/dom";
import type { Draft } from "../state/draft";
import { createPreview, type Picture } from "../display/preview";

interface DialogOptions {
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  preview?: { draft: Draft; picture: Picture | null };
  onConfirm?: () => void;
  alternative?: { label: string; onClick: () => void };
}

let preview: ReturnType<typeof createPreview> | null = null;

export function showDialog(options: DialogOptions) {
  const dialog = byId<HTMLDialogElement>("dialog");
  const confirm = byId<HTMLButtonElement>("dialog-confirm");
  const alternative = byId<HTMLButtonElement>("dialog-alternative");
  const cancel = byId<HTMLButtonElement>("dialog-cancel");

  byId<HTMLImageElement>("dialog-icon").src = options.destructive ? trashIcon : checkIcon;
  byId("dialog-title").textContent = options.title;
  byId("dialog-text").textContent = options.text;
  confirm.textContent = options.confirmLabel;
  alternative.textContent = options.alternative?.label ?? "";
  alternative.hidden = !options.alternative;
  cancel.textContent = options.cancelLabel ?? "";
  cancel.hidden = !options.cancelLabel;

  confirm.onclick = () => {
    dialog.close();
    options.onConfirm?.();
  };
  alternative.onclick = () => {
    dialog.close();
    options.alternative?.onClick();
  };
  cancel.onclick = () => dialog.close();
  byId("dialog-preview").hidden = !options.preview;
  if (!dialog.open) dialog.showModal();

  if (options.preview) {
    preview ??= createPreview(byId("dialog-preview"));
    preview.update(options.preview.draft, options.preview.picture);
  }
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
