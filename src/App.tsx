import Piano from "./Piano.tsx";
import BeatPads from "./BeatPads.tsx";
import Metronome from "./Metronome.tsx";

export default function App() {
  return (
    <div style={{ fontFamily: "sans-serif", padding: "24px" }}>
      <h1 style={{ marginTop: 0 }}>Music Playground</h1>
      <Metronome />
      <Piano />
      <BeatPads />
    </div>
  );
}
