export const service = "d15c0001-9edd-4dc1-9b3b-c0ea93f8f886";
export const statusCharacteristic = "d15c0002-9edd-4dc1-9b3b-c0ea93f8f886";
export const commandCharacteristic = "d15c0003-9edd-4dc1-9b3b-c0ea93f8f886";

type Network = { name: string; password: string };
export type Fallback = "keep" | "remove" | Network;
type Write = (value: Uint8Array<ArrayBuffer>) => Promise<void>;
const encoder = new TextEncoder();

export function validNetwork(network: Network): boolean {
  const { name, password } = network;
  const nameLength = encoder.encode(name).length;
  const passwordLength = encoder.encode(password).length;
  if (/[\x00-\x1f\x7f]/.test(name + password) || !nameLength || nameLength > 32) return false;
  return passwordLength === 0 || (passwordLength >= 8 && passwordLength <= 63) ||
    (passwordLength === 64 && /^[0-9a-f]{64}$/i.test(password));
}

async function writeField(write: Write, field: string, value: string) {
  const bytes = encoder.encode(value);
  try {
    for (let position = 0; position < Math.max(bytes.length, 1); position += 18) {
      const payload = bytes.subarray(position, position + 18);
      const packet = new Uint8Array(2 + payload.length);
      packet[0] = field.charCodeAt(0);
      packet[1] = position ? 43 : 61; // '+' appends; '=' replaces.
      packet.set(payload, 2);
      try {
        await write(packet);
      } finally {
        packet.fill(0);
      }
    }
  } finally {
    bytes.fill(0);
  }
}

export function command(write: Write, value: "TEST" | "SAVE" | "CANCEL" | "KEEP") {
  return write(encoder.encode(value));
}

export async function testNetworks(write: Write, primary: Network, fallback: Fallback) {
  if (!validNetwork(primary) || (typeof fallback === "object" && !validNetwork(fallback))) {
    throw new Error("Invalid Wi-Fi settings");
  }
  await writeField(write, "s", primary.name);
  await writeField(write, "p", primary.password);
  if (fallback === "keep") await command(write, "KEEP");
  if (fallback === "remove") await writeField(write, "h", "");
  if (typeof fallback === "object") {
    await writeField(write, "h", fallback.name);
    await writeField(write, "k", fallback.password);
  }
  await command(write, "TEST");
}
