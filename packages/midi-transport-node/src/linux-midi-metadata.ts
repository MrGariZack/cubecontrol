import { readFile } from "node:fs/promises";
import type { WindowsMidiMetadata } from "./windows-midi-metadata.js";

/**
 * ALSA names kernel sequencer clients after the card's name, and RtMidi
 * reports ports as "<client>:<port> <client#>:<port#>". Map each USB card's
 * name to the VID/PID in /proc/asound/cardN/usbid.
 */
export function parseAsoundCards(cards: string): readonly { index: number; name: string }[] {
  const result: { index: number; name: string }[] = [];
  for (const line of cards.split("\n")) {
    const match = /^\s*(\d+)\s+\[[^\]]*]:\s*\S+\s+-\s+(.+?)\s*$/.exec(line);
    if (match?.[1] && match[2]) {
      result.push({ index: Number.parseInt(match[1], 10), name: match[2] });
    }
  }
  return result;
}

export async function getLinuxMidiMetadata(): Promise<readonly WindowsMidiMetadata[]> {
  if (process.platform !== "linux") return [];

  try {
    const cards = parseAsoundCards(await readFile("/proc/asound/cards", "utf8"));
    const metadata: WindowsMidiMetadata[] = [];
    for (const card of cards) {
      let usbid: string;
      try {
        usbid = await readFile(`/proc/asound/card${card.index}/usbid`, "utf8");
      } catch {
        continue; // Not a USB card.
      }
      const ids = /^([0-9a-f]{4}):([0-9a-f]{4})/i.exec(usbid.trim());
      if (!ids?.[1] || !ids[2]) continue;
      metadata.push({
        name: card.name,
        vendorId: Number.parseInt(ids[1], 16),
        productId: Number.parseInt(ids[2], 16),
      });
    }
    return metadata;
  } catch {
    return [];
  }
}

/** "USB2.0 Device:USB2.0 Device MIDI 1 24:0" -> "USB2.0 Device" */
export function alsaClientName(portName: string): string | undefined {
  const index = portName.indexOf(":");
  return index > 0 ? portName.slice(0, index) : undefined;
}
