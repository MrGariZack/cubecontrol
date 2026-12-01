import { describe, expect, it } from "vitest";
import { alsaClientName, parseAsoundCards } from "./linux-midi-metadata.js";

describe("parseAsoundCards", () => {
  it("reads card indexes and names, including drivers with hyphens", () => {
    const cards = [
      " 0 [NVidia         ]: HDA-Intel - HDA NVidia",
      "                      HDA NVidia at 0x82080000 irq 17",
      " 2 [Device         ]: USB-Audio - USB2.0 Device",
      "                      SmartlinkTechnology USB2.0 Device at usb-0000:00:14.0-3, full speed",
      "",
    ].join("\n");

    expect(parseAsoundCards(cards)).toEqual([
      { index: 0, name: "HDA NVidia" },
      { index: 2, name: "USB2.0 Device" },
    ]);
  });
});

describe("alsaClientName", () => {
  it("extracts the sequencer client from an RtMidi ALSA port name", () => {
    expect(alsaClientName("USB2.0 Device:USB2.0 Device MIDI 1 24:0")).toBe("USB2.0 Device");
  });

  it("returns undefined for names without a client prefix", () => {
    expect(alsaClientName("USB-Midi")).toBeUndefined();
  });
});
