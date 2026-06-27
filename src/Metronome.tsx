import { useEffect, useRef, useState } from "react";
import * as Tone from "tone";

const MIN_BPM = 20;
const MAX_BPM = 300;

const SOUND_PRESETS = [
  { name: "Click",  oscillator: { type: "triangle"  as const }, envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.01 } },
  { name: "Beep",   oscillator: { type: "sine"       as const }, envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.02 } },
  { name: "Buzz",   oscillator: { type: "square"     as const }, envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.01 } },
  { name: "Saw",    oscillator: { type: "sawtooth"   as const }, envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.01 } },
] as const;

const TIME_NUMS = [2, 3, 4, 5, 6, 7, 8, 9];
const TIME_DENS = [4, 8] as const;
type TimeDen = (typeof TIME_DENS)[number];

export default function Metronome() {
  const synthRef = useRef<Tone.Synth | null>(null);
  const loopRef = useRef<Tone.Loop | null>(null);
  const playingRef = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [activeBeat, setActiveBeat] = useState(-1);
  const [soundIndex, setSoundIndex] = useState(0);
  const [timeNum, setTimeNum] = useState(4);
  const [timeDen, setTimeDen] = useState<TimeDen>(4);

  // (Re)build synth when sound preset changes
  useEffect(() => {
    synthRef.current?.dispose();
    const preset = SOUND_PRESETS[soundIndex]!;
    synthRef.current = new Tone.Synth({
      oscillator: preset.oscillator,
      envelope: preset.envelope,
    }).toDestination();
  }, [soundIndex]);

  useEffect(() => {
    return () => {
      synthRef.current?.dispose();
      loopRef.current?.dispose();
      Tone.getTransport().stop();
    };
  }, []);

  useEffect(() => {
    Tone.getTransport().bpm.value = bpm;
  }, [bpm]);

  // Rebuild the loop whenever time signature changes while playing
  useEffect(() => {
    if (!playingRef.current) return;
    rebuildLoop(timeNum, timeDen);
  }, [timeNum, timeDen]);

  function rebuildLoop(beats: number, den: TimeDen) {
    loopRef.current?.dispose();
    let beatCount = 0;
    const interval = `${den}n` as Tone.Unit.Time;
    loopRef.current = new Tone.Loop((time) => {
      const beat = beatCount % beats;
      const accent = beat === 0;
      synthRef.current?.triggerAttackRelease(
        accent ? "A5" : "E5",
        "32n",
        time,
        accent ? 0.8 : 0.4
      );
      Tone.getDraw().schedule(() => setActiveBeat(beat), time);
      beatCount++;
    }, interval);
    loopRef.current.start(0);
  }

  async function start() {
    await Tone.start();
    Tone.getTransport().stop();
    Tone.getTransport().position = 0;
    rebuildLoop(timeNum, timeDen);
    Tone.getTransport().start();
    playingRef.current = true;
    setPlaying(true);
  }

  function stop() {
    Tone.getTransport().stop();
    loopRef.current?.dispose();
    loopRef.current = null;
    playingRef.current = false;
    setPlaying(false);
    setActiveBeat(-1);
  }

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

      {/* BPM */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <label style={{ fontWeight: 600, fontSize: 14 }}>BPM:</label>
        <input
          type="range"
          min={MIN_BPM}
          max={MAX_BPM}
          value={bpm}
          onChange={(e) => handleBpm(Number(e.target.value))}
          style={{ width: 140 }}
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

      {/* Time signature */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <label style={{ fontWeight: 600, fontSize: 14 }}>Time:</label>
        <select
          value={timeNum}
          onChange={(e) => setTimeNum(Number(e.target.value))}
          style={{ padding: "4px 6px", fontSize: 14 }}
        >
          {TIME_NUMS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <span style={{ fontWeight: 700 }}>/</span>
        <select
          value={timeDen}
          onChange={(e) => setTimeDen(Number(e.target.value) as TimeDen)}
          style={{ padding: "4px 6px", fontSize: 14 }}
        >
          {TIME_DENS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Sound */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <label style={{ fontWeight: 600, fontSize: 14 }}>Sound:</label>
        <select
          value={soundIndex}
          onChange={(e) => setSoundIndex(Number(e.target.value))}
          style={{ padding: "4px 6px", fontSize: 14 }}
        >
          {SOUND_PRESETS.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
        </select>
      </div>

      {/* Beat indicator */}
      <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
        {Array.from({ length: timeNum }, (_, i) => (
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
