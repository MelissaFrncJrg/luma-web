const SERVICE = "7a2f0008-cb86-4b6d-8f78-38d24b9e1940";
const COMMANDS = "7a2f0002-cb86-4b6d-8f78-38d24b9e1940";
const RGB_COMMANDS = "7a2f0022-cb86-4b6d-8f78-38d24b9e1940";

export class RgbUnavailableError extends Error {}

let device: BluetoothDevice | null = null;
let connection: { commands: BluetoothRemoteGATTCharacteristic; rgb?: BluetoothRemoteGATTCharacteristic } | null = null;
let queue: Promise<void> = Promise.resolve();
let jobs = 0; // envois en cours ou en attente
let lostHandler = () => {};

export function isSupported(): boolean {
  return "bluetooth" in navigator;
}

export function isConnected(): boolean {
  return connection !== null;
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
  const characteristics = await service.getCharacteristics();
  const commands = characteristics.find(({ uuid }) => uuid === COMMANDS);
  if (!commands) throw new Error("Caractéristique de commande introuvable");
  if (panel !== device || !server.connected) throw new Error("Connexion annulée");
  const rgb = characteristics.find(({ uuid, properties }) => uuid === RGB_COMMANDS && properties.write);
  connection = { commands, rgb };
}

export function disconnect() {
  const oldDevice = device;
  device = null; // la coupure est voulue : handleDisconnection l'ignore
  connection = null;
  oldDevice?.gatt?.disconnect();
}

// Les envois passent un par un pour ne pas mélanger leurs paquets.
export function send(packets: number[][], rgbPackets: number[][] = []): Promise<void> {
  const target = connection;
  const job = queue.then(async () => {
    if (!target || connection !== target) throw new Error("Panneau déconnecté");
    if (rgbPackets.length && !target.rgb) throw new RgbUnavailableError();
    await writePackets(target.commands, packets);
    if (rgbPackets.length && target.rgb) await writePackets(target.rgb, rgbPackets);

    async function writePackets(characteristic: BluetoothRemoteGATTCharacteristic, batch: number[][]) {
      for (const packet of batch) {
        if (connection !== target) throw new Error("Panneau déconnecté");
        await characteristic.writeValueWithResponse(new Uint8Array(packet));
      }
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
  if (!connection || jobs > 0) return;
  const job = connection.commands.writeValueWithoutResponse(new Uint8Array(packet));
  jobs++;
  queue = job.catch((error) => console.error(error)).then(() => {
    jobs--;
  });
}

function handleDisconnection(event: Event) {
  if (event.target !== device || !connection) return;
  connection = null;
  lostHandler();
}
