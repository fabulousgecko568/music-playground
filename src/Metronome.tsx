import { useEffect, useRef, useState, useCallback } from "react";
import * as Tone from "tone";

const MIN_BPM = 20;
const MAX_BPM = 300;
const DEFAULT_BPM = 120;
const BEATS = 4;

export default function Metronome() {
  const synthRef = useRef<Tone.Synth | null>(null);
  const loopRef = useRef<Tone.Loop | null>(null);
  const [playing, setPlaying] = useState(false);
  const [bpm, setBpm] = useState(DEFAULT_BPM);
  const [activeBeat, setActiveBeat] = useState(-1);

  useEffect(() => {
    synthRef.current = new Tone.Synth({
      oscillator: { type: "triangle" },
      envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.01 },
    }).toDestination();
    return () => {
      synthRef.current?.dispose();
      loopRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    Tone.getTransport().bpm.value = bpm;
  }, [bpm]);

  const start = useCallback(async () => {
    await Tone.start();
    let beatCount = 0;

    loopRef.current?.dispose();
    loopRef.current = new Tone.Loop((time) => {
      const beat = beatCount % BEATS;
      const accent = beat === 0;
      synthRef.current?.triggerAttackRelease(
        accent ? "A5" : "E5",
        "32n",
        time,
        accent ? 0.8 : 0.4
      );
      Tone.getDraw().schedule(() => setActiveBeat(beat), time);
      beatCount++;
    }, "4n");

    loopRef.current.start(0);
    Tone.getTransport().start();
    setPlaying(true);
  }, []);

  const stop = useCallback(() => {
    Tone.getTransport().stop();
    loopRef.current?.stop();
    setPlaying(false);
    setActiveBeat(-1);
  }, []);

  function handleBpm(raw: number) {
    setBpm(Math.min(MAX_BPM, Math.max(MIN_BPM, raw)));
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
      <button
        onClick={playing ? stop : () => void start()}
        style={{
          padding: "8px 18px",
          fontWeight: 700,
          fontSize: 14,
          background: playing ? "#c0392b" : "#27ae60",
          color: "white",
          border: "none",
          borderRadius: 6,
          cursor: "pointer",
        }}
      >
        {playing ? "Stop" : "Start"} Metronome
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <label style={{ fontWeight: 600, fontSize: 14 }}>BPM:</label>
        <input
          type="range"
          min={MIN_BPM}
          max={MAX_BPM}
          value={bpm}
          onChange={(e) => handleBpm(Number(e.target.value))}
          style={{ width: 160 }}
        />
        <input
          type="number"
          min={MIN_BPM}
          max={MAX_BPM}
          value={bpm}
          onChange={(e) => handleBpm(Number(e.target.value))}
          style={{ width: 56, padding: "4px 6px", fontSize: 14, textAlign: "center" }}
        />
      </div>

      {/* Beat indicator */}
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {Array.from({ length: BEATS }, (_, i) => (
          <div
            key={i}
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: activeBeat === i ? (i === 0 ? "#c0392b" : "#e67e22") : "#ddd",
              transition: "background 0.04s",
            }}
          />
        ))}
      </div>
    </div>
  );
}
