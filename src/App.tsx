import { useEffect } from "react";
import * as Tone from "tone";
import Piano from "./Piano.tsx";
import BeatPads from "./BeatPads.tsx";
import Metronome from "./Metronome.tsx";

// Start the AudioContext on the first user interaction so it's warm before
// any note is played, eliminating per-note await Tone.start() overhead.
function useAudioContextStart() {
  useEffect(() => {
    async function start() {
      await Tone.start();
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    }
    window.addEventListener("pointerdown", start);
    window.addEventListener("keydown", start);
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
  }, []);
}

export default function App() {
  useAudioContextStart();

  return (
    <div style={{ fontFamily: "sans-serif", padding: "24px" }}>
      <h1 style={{ marginTop: 0 }}>Music Playground</h1>
      <Metronome />
      <Piano />
      <BeatPads />
    </div>
  );
}
