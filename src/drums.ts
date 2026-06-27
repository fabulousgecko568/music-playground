import * as Tone from "tone";

export const PAD_DEFS = [
  { key: "z", label: "Kick",     color: "#c0392b" },
  { key: "x", label: "Snare",    color: "#e67e22" },
  { key: "c", label: "HH Close", color: "#f39c12" },
  { key: "v", label: "HH Open",  color: "#27ae60" },
  { key: "b", label: "Clap",     color: "#16a085" },
  { key: "n", label: "Tom",      color: "#2980b9" },
  { key: "m", label: "Cowbell",  color: "#8e44ad" },
] as const;

export type PadKey = typeof PAD_DEFS[number]["key"];
export const PAD_KEYS = new Set<string>(PAD_DEFS.map((p) => p.key));

export interface DrumTriggers {
  trigger(key: PadKey): void;
  dispose(): void;
}

export function createDrumTriggers(): DrumTriggers {
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.1, octaves: 6,
    envelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.4 },
  }).toDestination();

  const snare = new Tone.NoiseSynth({
    noise: { type: "white" },
    envelope: { attack: 0.001, decay: 0.13, sustain: 0, release: 0.03 },
  }).toDestination();

  const hhClose = new Tone.MetalSynth({
    frequency: 400, harmonicity: 5.1, modulationIndex: 32,
    resonance: 4000, octaves: 1.5,
    envelope: { attack: 0.001, decay: 0.04, release: 0.01 },
  }).toDestination();

  const hhOpen = new Tone.MetalSynth({
    frequency: 400, harmonicity: 5.1, modulationIndex: 32,
    resonance: 4000, octaves: 1.5,
    envelope: { attack: 0.001, decay: 0.3, release: 0.1 },
  }).toDestination();

  const clap = new Tone.NoiseSynth({
    noise: { type: "pink" },
    envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.05 },
  }).toDestination();

  const tom = new Tone.MembraneSynth({
    pitchDecay: 0.08, octaves: 4,
    envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.3 },
  }).toDestination();

  const cowbell = new Tone.MetalSynth({
    frequency: 540, harmonicity: 5.1, modulationIndex: 16,
    resonance: 3500, octaves: 0.5,
    envelope: { attack: 0.001, decay: 0.4, release: 0.2 },
  }).toDestination();

  const now = () => Tone.now();

  const map: Record<PadKey, () => void> = {
    z: () => kick.triggerAttackRelease("C1", "8n", now()),
    x: () => snare.triggerAttackRelease("16n", now()),
    c: () => hhClose.triggerAttackRelease("32n", now()),
    v: () => hhOpen.triggerAttackRelease("8n", now()),
    b: () => clap.triggerAttackRelease("16n", now()),
    n: () => tom.triggerAttackRelease("G2", "8n", now()),
    m: () => cowbell.triggerAttackRelease("32n", now()),
  };

  return {
    trigger: (key) => map[key]?.(),
    dispose: () => {
      [kick, snare, hhClose, hhOpen, clap, tom, cowbell].forEach((s) => s.dispose());
    },
  };
}
