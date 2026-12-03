const SERVICE = "7a2f0008-cb86-4b6d-8f78-38d24b9e1940";
const COMMANDS = "7a2f0002-cb86-4b6d-8f78-38d24b9e1940";

let device: BluetoothDevice | null = null;
let commands: BluetoothRemoteGATTCharacteristic | null = null;
let queue: Promise<void> = Promise.resolve();
let jobs = 0; // envois en cours ou en attente
let lostHandler = () => {};

export function isSupported(): boolean {
  return "bluetooth" in navigator;
}

export function isConnected(): boolean {
  return commands !== null;
}

export function onConnectionLost(handler: () => void) {
  lostHandler = handler;
}

// Ouvre la fenêtre du navigateur. À appeler directement depuis un clic.
export async function choosePanel() {
  device = await navigator.bluetooth.requestDevice({ filters: [{ services: [SERVICE] }] });
  device.addEventListener("gattserverdisconnected", handleDisconnection);
}

export async function connect() {
  const panel = device;
  if (!panel?.gatt) throw new Error("Aucun panneau choisi");
  const server = await panel.gatt.connect();
  const service = await server.getPrimaryService(SERVICE);
  const characteristic = await service.getCharacteristic(COMMANDS);
  if (panel !== device) throw new Error("Connexion annulée");
  commands = characteristic;
}

export function disconnect() {
  const oldDevice = device;
  device = null; // la coupure est voulue : handleDisconnection l'ignore
  commands = null;
  oldDevice?.gatt?.disconnect();
}

// Les envois passent un par un pour ne pas mélanger leurs paquets.
export function send(packets: number[][]): Promise<void> {
  const job = queue.then(async () => {
    for (const packet of packets) {
      if (!commands) throw new Error("Panneau déconnecté");
      await commands.writeValueWithResponse(new Uint8Array(packet));
    }
  });
  jobs++;
  queue = job.catch(() => {}).then(() => {
    jobs--;
  });
  return job;
}

// Pour un flux rapide : le paquet est ignoré si le précédent n'est pas parti.
export function sendLive(packet: number[]) {
  if (!commands || jobs > 0) return;
  const job = commands.writeValueWithoutResponse(new Uint8Array(packet));
  jobs++;
  queue = job.catch((error) => console.error(error)).then(() => {
    jobs--;
  });
}

function handleDisconnection(event: Event) {
  if (event.target !== device || !commands) return;
  commands = null;
  lostHandler();
}
