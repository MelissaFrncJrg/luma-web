import { beforeEach, expect, test, vi } from "vitest";
import { send } from "../src/bluetooth/bluetooth";
import { contentPackets } from "../src/bluetooth/packets";
import { applySettings, closeConnection, confirmClear, display } from "../src/bluetooth/panel";
import { showDialog, showMessage } from "../src/components/dialog";
import { emptyGrid } from "../src/display/pixelRenderer";
import { defaultDraft } from "../src/state/draft";
import { setDraft, setState, state } from "../src/state/state";

vi.mock("../src/bluetooth/bluetooth", () => ({ send: vi.fn(), sendLive: vi.fn(), disconnect: vi.fn() }));
vi.mock("../src/components/dialog", () => ({ showDialog: vi.fn(), showMessage: vi.fn() }));

const picture = { grid: emptyGrid(), label: "Test" };
picture.grid[0][0] = true;

beforeEach(() => {
  vi.stubGlobal("localStorage", { setItem: () => {} });
  vi.spyOn(console, "error").mockImplementation(() => {});
  closeConnection(); // oublie le contenu affiché
  vi.mocked(send).mockReset().mockResolvedValue();
  vi.mocked(showDialog).mockReset();
  vi.mocked(showMessage).mockReset();
  setState({ draft: defaultDraft });
});

const failNextSend = () => vi.mocked(send).mockRejectedValueOnce(new Error("coupure"));
const lastPackets = () => vi.mocked(send).mock.lastCall![0];

async function confirmAndClear() {
  confirmClear();
  vi.mocked(showDialog).mock.lastCall![0].onConfirm!();
  await vi.waitFor(() => expect(state.sending).toBe(false));
}

test("un envoi raté ne remplace pas le contenu affiché", async () => {
  await display(picture);
  failNextSend();
  await display(null, { ...defaultDraft, message: "RATÉ" });
  setDraft({ brightness: 80 });
  await applySettings();
  expect(lastPackets()).toEqual(contentPackets({ ...defaultDraft, brightness: 80 }, picture.grid));
});

test("un envoi réussi remplace le contenu affiché", async () => {
  await display(picture);
  await display(null);
  await applySettings();
  expect(lastPackets()).toEqual(contentPackets(defaultDraft, null));
});

test("un envoi raté ne change pas Panneau allumé", async () => {
  setDraft({ isOn: false });
  failNextSend();
  await display(null);
  expect(state.draft.isOn).toBe(false);
  expect(showDialog).not.toHaveBeenCalled();
  expect(showMessage).toHaveBeenCalledWith("Luma", "Envoi Bluetooth impossible.");
});

test("un envoi réussi allume le panneau", async () => {
  setDraft({ isOn: false });
  await display(null);
  expect(state.draft.isOn).toBe(true);
  expect(lastPackets()).toEqual(contentPackets(defaultDraft, null));
});

test("garde le texte modifié pendant l'envoi", async () => {
  let finish = () => {};
  vi.mocked(send).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  const sending = display(null);
  setDraft({ message: "NOUVEAU" });
  finish();
  await sending;
  expect(state.draft.message).toBe("NOUVEAU");
});

test("un effacement raté garde le contenu affiché", async () => {
  await display(picture);
  failNextSend();
  await confirmAndClear();
  expect(state.draft.isOn).toBe(true);
  await applySettings();
  expect(lastPackets()).toEqual(contentPackets(defaultDraft, picture.grid));
});

test("un effacement réussi oublie le contenu affiché", async () => {
  await display(picture);
  await confirmAndClear();
  expect(state.draft.isOn).toBe(false);
  expect(lastPackets()).toEqual(contentPackets({ ...defaultDraft, isOn: false }, null));
  setDraft({ isOn: true });
  await applySettings();
  expect(lastPackets()).toEqual(contentPackets(defaultDraft, null));
});

test("on peut réessayer des réglages qui n'ont pas été transmis", async () => {
  await display(picture);
  setDraft({ brightness: 90 });
  failNextSend();
  await applySettings();
  await applySettings();
  expect(lastPackets()).toEqual(contentPackets({ ...defaultDraft, brightness: 90 }, picture.grid));
});
