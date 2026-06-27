import * as Tone from "tone";

export interface SynthPreset {
  name: string;
  create: () => Tone.PolySynth;
}

export const SYNTH_PRESETS: SynthPreset[] = [
  {
    name: "Piano",
    create: () =>
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.02, decay: 0.3, sustain: 0.4, release: 1.2 },
      }),
  },
  {
    name: "Lead",
    create: () =>
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.05, decay: 0.1, sustain: 0.9, release: 0.4 },
      }),
  },
  {
    name: "Chiptune",
    create: () =>
      new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "square" },
        envelope: { attack: 0.01, decay: 0.05, sustain: 0.8, release: 0.1 },
      }),
  },
  {
    name: "AM Synth",
    create: () => new Tone.PolySynth(Tone.AMSynth),
  },
  {
    name: "FM Synth",
    create: () => new Tone.PolySynth(Tone.FMSynth),
  },
  {
    name: "Duo Synth",
    create: () => new Tone.PolySynth(Tone.DuoSynth),
  },
  {
    name: "Mono Synth",
    create: () =>
      new Tone.PolySynth(Tone.MonoSynth, {
        oscillator: { type: "sawtooth" },
        filter: { Q: 6, type: "lowpass", rolloff: -24 },
        envelope: { attack: 0.04, decay: 0.08, sustain: 0.5, release: 0.8 },
        filterEnvelope: {
          attack: 0.06, decay: 0.2, sustain: 0.5, release: 2,
          baseFrequency: 200, octaves: 3,
        },
      }),
  },
  {
    name: "Membrane",
    create: () =>
      new Tone.PolySynth(Tone.MembraneSynth, {
        pitchDecay: 0.08,
        octaves: 4,
        envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 0.4 },
      }),
  },
];
