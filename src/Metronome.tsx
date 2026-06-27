import { useEffect, useRef, useState } from "react";
import * as Tone from "tone";
import { PAD_DEFS, createDrumTriggers, type DrumTriggers, type PadKey } from "./drums.ts";

const MIN_BPM = 20;
const MAX_BPM = 300;
const TIME_NUMS = [2, 3, 4, 5, 6, 7, 8, 9];
const TIME_DENS = [4, 8] as const;
type TimeDen = (typeof TIME_DENS)[number];
type BeatSound = PadKey | "none";

// Default: kick on beat 1, closed HH on the rest
const DEFAULT_SOUNDS: BeatSound[] = ["z", "c", "c", "c"];

export default function Metronome() {
  const triggersRef = useRef<DrumTriggers | null>(null);
  const loopRef = useRef<Tone.Loop | null>(null);
  const playingRef = useRef(false);
  const beatSoundsRef = useRef<BeatSound[]>(DEFAULT_SOUNDS);

  const [playing, setPlaying] = useState(false);
  const [bpm, setBpm] = useState(120);
  const [activeBeat, setActiveBeat] = useState(-1);
  const [timeNum, setTimeNum] = useState(4);
  const [timeDen, setTimeDen] = useState<TimeDen>(4);
  const [beatSounds, setBeatSounds] = useState<BeatSound[]>(DEFAULT_SOUNDS);

  // Keep ref in sync so loop closure always reads latest sounds
  useEffect(() => { beatSoundsRef.current = beatSounds; }, [beatSounds]);

  useEffect(() => {
    triggersRef.current = createDrumTriggers();
    return () => {
      triggersRef.current?.dispose();
      loopRef.current?.dispose();
      Tone.getTransport().stop();
    };
  }, []);

  useEffect(() => { Tone.getTransport().bpm.value = bpm; }, [bpm]);

  // Resize beat sounds array when timeNum changes
  useEffect(() => {
    setBeatSounds((prev) => {
      if (prev.length === timeNum) return prev;
      if (prev.length > timeNum) return prev.slice(0, timeNum);
      return [...prev, ...Array<BeatSound>(timeNum - prev.length).fill("c")];
    });
  }, [timeNum]);

  // Rebuild loop live when time signature changes while playing
  useEffect(() => {
    if (playingRef.current) rebuildLoop(timeNum, timeDen);
  }, [timeNum, timeDen]);

  function rebuildLoop(beats: number, den: TimeDen) {
    loopRef.current?.dispose();
    let beatCount = 0;
    loopRef.current = new Tone.Loop((time) => {
      const beat = beatCount % beats;
      const sound = beatSoundsRef.current[beat];
      if (sound && sound !== "none") triggersRef.current?.trigger(sound);
      Tone.getDraw().schedule(() => setActiveBeat(beat), time);
      beatCount++;
    }, `${den}n` as Tone.Unit.Time);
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

  function setBeatSound(i: number, sound: BeatSound) {
    setBeatSounds((prev) => {
      const next = [...prev];
      next[i] = sound;
      return next;
    });
  }

  return (
    <div style={{ marginBottom: 24 }}>
      {/* Controls row */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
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
          <input type="range" min={MIN_BPM} max={MAX_BPM} value={bpm}
            onChange={(e) => handleBpm(Number(e.target.value))} style={{ width: 140 }} />
          <input type="number" min={MIN_BPM} max={MAX_BPM} value={bpm}
            onChange={(e) => handleBpm(Number(e.target.value))}
            style={{ width: 56, padding: "4px 6px", fontSize: 14, textAlign: "center" }} />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <label style={{ fontWeight: 600, fontSize: 14 }}>Time:</label>
          <select value={timeNum} onChange={(e) => setTimeNum(Number(e.target.value))}
            style={{ padding: "4px 6px", fontSize: 14 }}>
            {TIME_NUMS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span style={{ fontWeight: 700 }}>/</span>
          <select value={timeDen} onChange={(e) => setTimeDen(Number(e.target.value) as TimeDen)}
            style={{ padding: "4px 6px", fontSize: 14 }}>
            {TIME_DENS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      {/* Per-beat sound pickers + indicator dots */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
        {Array.from({ length: timeNum }, (_, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: i === 0 ? "#c0392b" : "#999" }}>
              {i + 1}
            </span>
            <select
              value={beatSounds[i] ?? "none"}
              onChange={(e) => setBeatSound(i, e.target.value as BeatSound)}
              style={{ padding: "3px 4px", fontSize: 12, maxWidth: 90 }}
            >
              <option value="none">—</option>
              {PAD_DEFS.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </select>
            <div style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: activeBeat === i ? (i === 0 ? "#c0392b" : "#e67e22") : "#ddd",
              transition: "background 0.04s",
            }} />
          </div>
        ))}
      </div>
    </div>
  );
}
