import { command, commandCharacteristic, service, statusCharacteristic, testNetworks, validNetwork } from "./protocol";
import type { Fallback } from "./protocol";

type Characteristic = {
  readValue(): Promise<DataView>;
  writeValueWithResponse(value: Uint8Array<ArrayBuffer>): Promise<void>;
};
type Device = EventTarget & {
  gatt?: {
    connect(): Promise<{ getPrimaryService(uuid: string): Promise<{ getCharacteristic(uuid: string): Promise<Characteristic> }> }>;
    disconnect(): void;
  };
};
type BluetoothNavigator = Navigator & {
  bluetooth?: { requestDevice(options: { filters: { services: string[] }[] }): Promise<Device> };
};

const message: Record<string, string> = {
  ready: "Verbonden. Vul de nieuwe wifi-instellingen in.",
  invalid: "Controleer de wifi-naam en het wachtwoord.",
  queued: "Het scherm maakt de testverbinding klaar.",
  joining: "Het scherm maakt verbinding met de nieuwe wifi.",
  checking: "Wifi werkt. Het scherm haalt de agenda op.",
  preview: "De agenda is opgehaald. Wacht tot het scherm hem toont. Dat kan een paar minuten duren.",
  confirm: "De opgehaalde agenda staat op het scherm. Bekijk hem en sla daarna de wifi op.",
  "wifi-failed": "Het scherm krijgt geen verbinding met de nieuwe wifi. Controleer de naam en het wachtwoord.",
  "agenda-failed": "Het scherm kon geen actuele agenda tonen via deze wifi. Controleer de internetverbinding en probeer opnieuw.",
  saving: "Het scherm slaat de wifi-instellingen op.",
  "save-failed": "Opslaan is mislukt. De vorige wifi-instellingen zijn behouden.",
  saved: "Opgeslagen. Het scherm gebruikt de nieuwe wifi als eerste keuze.",
  closed: "De installatie is gesloten. Start Bluetooth opnieuw op het scherm.",
};
const watching = new Set(["queued", "joining", "checking", "preview", "saving"]);
const decoder = new TextDecoder();
const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const connectButton = element<HTMLButtonElement>("connect");
const testButton = element<HTMLButtonElement>("test");
const saveButton = element<HTMLButtonElement>("save");
const cancelButton = element<HTMLButtonElement>("cancel");
const statusElement = element("status");
const setup = element("setup");
const networkForm = element<HTMLFieldSetElement>("networks");
const ssid = element<HTMLInputElement>("ssid");
const password = element<HTMLInputElement>("password");
const fallbackMode = element<HTMLSelectElement>("fallback");
const hotspotFields = element("hotspot");
const hotspotSsid = element<HTMLInputElement>("hotspot-ssid");
const hotspotPassword = element<HTMLInputElement>("hotspot-password");

let connection: { device: Device; status: Characteristic; command: Characteristic } | undefined;
let saveRequested = false;
let action = false;
let timer: ReturnType<typeof setTimeout>;
let state = "";

function show(text: string) {
  statusElement.textContent = text;
}

function erasePasswords() {
  password.value = "";
  hotspotPassword.value = "";
}

function close(text: string) {
  clearTimeout(timer);
  erasePasswords();
  const device = connection?.device;
  connection = undefined;
  device?.gatt?.disconnect();
  setup.hidden = true;
  connectButton.disabled = false;
  action = false;
  saveRequested = false;
  state = "";
  show(text);
}

function render(next: string) {
  if (!Object.hasOwn(message, next)) throw new Error("Unrecognized device status");
  state = next;
  if (next === "saved" || next === "closed") {
    close(message[next]);
    return;
  }
  show(message[next]);
  networkForm.disabled = ["queued", "joining", "checking", "preview", "confirm", "saving"].includes(next);
  saveButton.disabled = next !== "confirm";
}

async function poll() {
  const observed = connection;
  if (!observed || action) return;
  try {
    const next = decoder.decode(await observed.status.readValue());
    if (connection !== observed || action) return;
    render(next);
    if (connection && watching.has(next)) timer = setTimeout(() => void poll(), 1000);
  } catch {
    if (connection === observed) close("Bluetooth is verbroken. Maak opnieuw verbinding met het scherm.");
  }
}

connectButton.addEventListener("click", async () => {
  const bluetooth = (navigator as BluetoothNavigator).bluetooth;
  if (!bluetooth) {
    show("Deze browser heeft geen toegang tot Bluetooth. Gebruik een browser met Web Bluetooth op een beveiligde verbinding.");
    return;
  }
  connectButton.disabled = true;
  show("Kies DailyMum en voer de code in die op het scherm staat.");
  let device: Device | undefined;
  try {
    device = await bluetooth.requestDevice({ filters: [{ services: [service] }] });
    const gatt = await device.gatt?.connect();
    if (!gatt) throw new Error("No GATT connection");
    const provision = await gatt.getPrimaryService(service);
    const control = await provision.getCharacteristic(commandCharacteristic);
    const status = await provision.getCharacteristic(statusCharacteristic);
    connection = { device, status, command: control };
    device.addEventListener("gattserverdisconnected", () => {
      if (connection?.device === device) {
        close(saveRequested
          ? "Bluetooth is verbroken voordat de opslagstatus binnenkwam."
          : "Bluetooth is verbroken. Maak opnieuw verbinding met het scherm.");
      }
    }, { once: true });
    setup.hidden = false;
    await poll();
  } catch {
    device?.gatt?.disconnect();
    close("Verbinding maken is mislukt. Controleer of de Bluetooth-code nog op het scherm staat.");
  }
});

fallbackMode.addEventListener("change", () => {
  hotspotFields.hidden = fallbackMode.value !== "replace";
  if (hotspotFields.hidden) hotspotPassword.value = "";
});

async function act(send: (link: Characteristic) => Promise<void>) {
  const active = connection;
  if (!active || action) return;
  clearTimeout(timer);
  action = true;
  networkForm.disabled = true;
  saveButton.disabled = true;
  try {
    await send(active.command);
  } catch {
    if (connection === active) close("De Bluetooth-opdracht is onderbroken. Maak opnieuw verbinding met het scherm.");
  } finally {
    if (connection === active) {
      action = false;
      await poll();
    }
  }
}

testButton.addEventListener("click", () => {
  const primary = { name: ssid.value, password: password.value };
  const fallback: Fallback = fallbackMode.value === "replace"
    ? { name: hotspotSsid.value, password: hotspotPassword.value }
    : fallbackMode.value === "remove" ? "remove" : "keep";
  if (!validNetwork(primary) || (typeof fallback === "object" && !validNetwork(fallback))) {
    show(message.invalid);
    return;
  }
  erasePasswords();
  void act((link) => testNetworks((bytes) => link.writeValueWithResponse(bytes), primary, fallback));
});

saveButton.addEventListener("click", () => {
  if (state !== "confirm") return;
  saveRequested = true;
  void act((link) => command((bytes) => link.writeValueWithResponse(bytes), "SAVE"));
});

cancelButton.addEventListener("click", () => {
  close(saveRequested ? "Bluetooth is gesloten. Het scherm rondt een eventuele opslag af." : "Installatie geannuleerd.");
});
