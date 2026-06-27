import { useEffect, useRef, useState } from "react";
import * as Tone from "tone";
import { PAD_DEFS, PAD_KEYS, createDrumTriggers, type DrumTriggers, type PadKey } from "./drums.ts";

export default function BeatPads() {
  const triggersRef = useRef<DrumTriggers | null>(null);
  const [activePads, setActivePads] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    triggersRef.current = createDrumTriggers();
    return () => {
      triggersRef.current?.dispose();
    };
  }, []);

  async function fire(key: string) {
    await Tone.start();
    triggersRef.current?.trigger(key as PadKey);
    setActivePads((prev) => new Set([...prev, key]));
    setTimeout(() => {
      setActivePads((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }, 120);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      const key = e.key.toLowerCase();
      if (PAD_KEYS.has(key)) void fire(key);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div style={{ display: "flex", gap: 8, marginTop: 24, flexWrap: "wrap" }}>
      {PAD_DEFS.map((pad) => {
        const active = activePads.has(pad.key);
        return (
          <div
            key={pad.key}
            onPointerDown={() => void fire(pad.key)}
            style={{
              width: 84,
              height: 84,
              background: active ? pad.color : "#1e1e1e",
              border: `2px solid ${pad.color}`,
              borderRadius: 8,
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              userSelect: "none",
              touchAction: "none",
              transition: "background 0.05s",
              boxSizing: "border-box",
            }}
          >
            <span style={{ color: active ? "#fff" : pad.color, fontSize: 12, fontWeight: 700 }}>
              {pad.label}
            </span>
            <span style={{ color: "#666", fontSize: 11 }}>{pad.key.toUpperCase()}</span>
          </div>
        );
      })}
    </div>
  );
}
