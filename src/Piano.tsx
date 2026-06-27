import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as Tone from "tone";
import { generateKeys } from "./notes.ts";
import { SYNTH_PRESETS } from "./synths.ts";

const W = 36;    // white key width (px)
const WH = 160;  // white key height (px)
const BW = 22;   // black key width (px)
const BH = 100;  // black key height (px)
const GAP = 1;   // gap between white keys (px)

const KEYS = generateKeys();
const WHITE_KEYS = KEYS.filter((k) => !k.isBlack);
const BLACK_KEYS = KEYS.filter((k) => k.isBlack);
const TOTAL_WIDTH = WHITE_KEYS.length * W;

const MIN_OCTAVE = 1;
const MAX_OCTAVE = 6;

// Regular mode: white keys on home row, black keys on top row
const KEY_MAP: Record<string, readonly [string, number]> = {
  a: ["C", 0],  w: ["C#", 0],
  s: ["D", 0],  e: ["D#", 0],
  d: ["E", 0],
  f: ["F", 0],  t: ["F#", 0],
  g: ["G", 0],  y: ["G#", 0],
  h: ["A", 0],  u: ["A#", 0],
  j: ["B", 0],
  k: ["C", 1],  o: ["C#", 1],
  l: ["D", 1],  p: ["D#", 1],
};

// Freeform mode: same 16 keys mapped chromatically from the chosen starting note
const FREEFORM_KEY_ORDER = ["a", "w", "s", "e", "d", "f", "t", "g", "y", "h", "u", "j", "k", "o", "l", "p"];

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
type NoteName = (typeof NOTE_NAMES)[number];

export default function Piano() {
  const synthRef = useRef<Tone.PolySynth | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const heldNotesRef = useRef(new Set<string>());

  const [activeNotes, setActiveNotes] = useState<ReadonlySet<string>>(new Set());
  const [startOctave, setStartOctave] = useState(4);
  const [presetIndex, setPresetIndex] = useState(0);
  const [freeform, setFreeform] = useState(false);
  const [freeformNote, setFreeformNote] = useState<NoteName>("C");
  const [freeformOctave, setFreeformOctave] = useState(4);

  const freeformStartNote = `${freeformNote}${freeformOctave}`;
  const freeformStartIdx = useMemo(
    () => KEYS.findIndex((k) => k.note === freeformStartNote),
    [freeformStartNote]
  );
  const freeformEndNote = KEYS[freeformStartIdx + FREEFORM_KEY_ORDER.length - 1]?.note ?? "—";

  // Valid octaves for the selected freeform note name
  const validFreeformOctaves = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => i).filter((oct) =>
        KEYS.some((k) => k.note === `${freeformNote}${oct}`)
      ),
    [freeformNote]
  );

  // Snap octave to nearest valid when note name changes
  useEffect(() => {
    if (!validFreeformOctaves.includes(freeformOctave)) {
      const nearest = validFreeformOctaves.reduce((a, b) =>
        Math.abs(a - freeformOctave) <= Math.abs(b - freeformOctave) ? a : b
      );
      if (nearest !== undefined) setFreeformOctave(nearest);
    }
  }, [freeformNote, freeformOctave, validFreeformOctaves]);

  // Swap synth when preset changes, releasing any held notes first
  useEffect(() => {
    const preset = SYNTH_PRESETS[presetIndex];
    if (!preset) return;
    synthRef.current?.releaseAll();
    synthRef.current?.dispose();
    synthRef.current = preset.create().toDestination();
    setActiveNotes(new Set());
    heldNotesRef.current.clear();
  }, [presetIndex]);

  const attack = useCallback(async (note: string) => {
    await Tone.start();
    synthRef.current?.triggerAttack(note, Tone.now());
    setActiveNotes((prev) => new Set([...prev, note]));
  }, []);

  const release = useCallback((note: string) => {
    synthRef.current?.triggerRelease(note, Tone.now());
    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.delete(note);
      return next;
    });
  }, []);

  // note string → keyboard label shown on the key
  const noteToKey = useMemo(() => {
    const map: Record<string, string> = {};
    if (!freeform) {
      for (const [key, [noteName, octaveOffset]] of Object.entries(KEY_MAP)) {
        map[`${noteName}${startOctave + octaveOffset}`] = key.toUpperCase();
      }
    } else {
      FREEFORM_KEY_ORDER.forEach((key, i) => {
        const pianoKey = KEYS[freeformStartIdx + i];
        if (pianoKey) map[pianoKey.note] = key.toUpperCase();
      });
    }
    return map;
  }, [freeform, startOctave, freeformStartIdx]);

  // Keyboard events
  useEffect(() => {
    function noteForKey(key: string): string | undefined {
      if (!freeform) {
        const mapping = KEY_MAP[key];
        if (!mapping) return undefined;
        const [noteName, octaveOffset] = mapping;
        return `${noteName}${startOctave + octaveOffset}`;
      } else {
        const idx = FREEFORM_KEY_ORDER.indexOf(key);
        return idx === -1 ? undefined : KEYS[freeformStartIdx + idx]?.note;
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      const key = e.key.toLowerCase();
      if (heldNotesRef.current.has(key)) return;
      const note = noteForKey(key);
      if (!note) return;
      heldNotesRef.current.add(key);
      void attack(note);
    }

    function onKeyUp(e: KeyboardEvent) {
      const key = e.key.toLowerCase();
      if (!heldNotesRef.current.has(key)) return;
      heldNotesRef.current.delete(key);
      const note = noteForKey(key);
      if (note) release(note);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      // Release any notes still held when mode/octave changes
      for (const key of heldNotesRef.current) {
        const note = noteForKey(key);
        if (note) release(note);
      }
      heldNotesRef.current.clear();
    };
  }, [freeform, startOctave, freeformStartIdx, attack, release]);

  // Scroll to keep the mapped range visible
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let whiteOffset: number;
    if (!freeform) {
      const cKey = WHITE_KEYS.find((k) => k.note === `C${startOctave}`);
      if (!cKey) return;
      whiteOffset = cKey.whiteOffset;
    } else {
      const startKey = KEYS[freeformStartIdx];
      if (!startKey) return;
      whiteOffset = startKey.whiteOffset; // works for both white and black keys
    }
    el.scrollTo({ left: Math.max(0, whiteOffset * W - el.clientWidth / 4), behavior: "smooth" });
  }, [freeform, startOctave, freeformStartIdx]);

  function changeOctave(delta: number) {
    setStartOctave((o) => Math.min(MAX_OCTAVE, Math.max(MIN_OCTAVE, o + delta)));
  }

  return (
    <div>
      {/* Controls row */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label style={{ fontWeight: 600 }}>Synth:</label>
          <select
            value={presetIndex}
            onChange={(e) => setPresetIndex(Number(e.target.value))}
            style={{ padding: "4px 8px", fontSize: 14 }}
          >
            {SYNTH_PRESETS.map((preset, i) => (
              <option key={preset.name} value={i}>{preset.name}</option>
            ))}
          </select>
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={freeform}
            onChange={(e) => setFreeform(e.target.checked)}
          />
          Freeform mode
        </label>

        {!freeform ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 600 }}>Octave: {startOctave}</span>
            <button onClick={() => changeOctave(-1)} disabled={startOctave <= MIN_OCTAVE}>−</button>
            <button onClick={() => changeOctave(+1)} disabled={startOctave >= MAX_OCTAVE}>+</button>
            <span style={{ fontSize: 13, color: "#666" }}>
              C{startOctave}–D#{startOctave + 1} &nbsp;|&nbsp; A–L (white) &nbsp;W E T Y U O P (black)
            </span>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 600 }}>Start note:</span>
            <select
              value={freeformNote}
              onChange={(e) => setFreeformNote(e.target.value as NoteName)}
              style={{ padding: "4px 6px", fontSize: 14 }}
            >
              {NOTE_NAMES.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <select
              value={freeformOctave}
              onChange={(e) => setFreeformOctave(Number(e.target.value))}
              style={{ padding: "4px 6px", fontSize: 14 }}
            >
              {validFreeformOctaves.map((oct) => (
                <option key={oct} value={oct}>{oct}</option>
              ))}
            </select>
            <span style={{ fontSize: 13, color: "#666" }}>
              {freeformStartNote} → {freeformEndNote} (chromatic) &nbsp;|&nbsp; A W S E D F T G Y H U J K O L P
            </span>
          </div>
        )}
      </div>

      {/* Scrollable keyboard */}
      <div ref={scrollRef} style={{ overflowX: "auto", overflowY: "hidden", padding: "4px 0 16px" }}>
        <div style={{ position: "relative", width: TOTAL_WIDTH, height: WH }}>

          {WHITE_KEYS.map((key) => {
            const active = activeNotes.has(key.note);
            const label = noteToKey[key.note];
            return (
              <div
                key={key.note}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); void attack(key.note); }}
                onPointerUp={() => release(key.note)}
                onPointerCancel={() => release(key.note)}
                style={{
                  position: "absolute",
                  left: key.whiteOffset * W,
                  top: 0,
                  width: W - GAP,
                  height: WH,
                  background: active ? "#c8e6ff" : "white",
                  border: "1px solid #aaa",
                  borderTop: "2px solid #888",
                  borderRadius: "0 0 5px 5px",
                  cursor: "pointer",
                  userSelect: "none",
                  touchAction: "none",
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: 6,
                }}
              >
                {label !== undefined && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: active ? "#0060cc" : "#bbb", pointerEvents: "none" }}>
                    {label}
                  </span>
                )}
              </div>
            );
          })}

          {BLACK_KEYS.map((key) => {
            const active = activeNotes.has(key.note);
            const label = noteToKey[key.note];
            return (
              <div
                key={key.note}
                onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); void attack(key.note); }}
                onPointerUp={(e) => { e.stopPropagation(); release(key.note); }}
                onPointerCancel={() => release(key.note)}
                style={{
                  position: "absolute",
                  left: key.whiteOffset * W - BW / 2,
                  top: 0,
                  width: BW,
                  height: BH,
                  background: active ? "#555" : "#1a1a1a",
                  borderRadius: "0 0 4px 4px",
                  border: "1px solid #000",
                  borderTop: "none",
                  cursor: "pointer",
                  zIndex: 1,
                  userSelect: "none",
                  touchAction: "none",
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: 5,
                }}
              >
                {label !== undefined && (
                  <span style={{ fontSize: 9, fontWeight: 700, color: active ? "#ccc" : "#777", pointerEvents: "none" }}>
                    {label}
                  </span>
                )}
              </div>
            );
          })}

        </div>
      </div>
    </div>
  );
}
