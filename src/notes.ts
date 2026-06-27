export interface PianoKey {
  note: string;
  isBlack: boolean;
  // For white keys: their index in the sequence of white keys (0-51)
  // For black keys: number of white keys to their left (used for positioning)
  whiteOffset: number;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

export function generateKeys(): PianoKey[] {
  const keys: PianoKey[] = [];
  let whiteCount = 0;

  // Piano range: A0 to C8 (88 keys: 52 white, 36 black)
  for (let octave = 0; octave <= 8; octave++) {
    const startIdx = octave === 0 ? 9 : 0; // A0 is index 9 in the chromatic scale
    const endIdx = octave === 8 ? 0 : 11;  // C8 is index 0

    for (let i = startIdx; i <= endIdx; i++) {
      const noteName = NOTE_NAMES[i]!;
      const isBlack = noteName.includes("#");

      if (isBlack) {
        // whiteOffset = number of white keys to the left, used to center the
        // black key on the boundary between the surrounding white keys
        keys.push({ note: `${noteName}${octave}`, isBlack: true, whiteOffset: whiteCount });
      } else {
        keys.push({ note: `${noteName}${octave}`, isBlack: false, whiteOffset: whiteCount });
        whiteCount++;
      }
    }
  }

  return keys;
}
