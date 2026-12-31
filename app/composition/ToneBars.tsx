import { useRef, useState } from "react";

// A pentatonic scale, so any order of bars sounds fine together.
const notes = [
  { name: "C", hz: 261.63, height: 52, color: "ink" },
  { name: "D", hz: 293.66, height: 84, color: "red" },
  { name: "E", hz: 329.63, height: 64, color: "ink" },
  { name: "G", hz: 392.0, height: 100, color: "blue" },
  { name: "A", hz: 440.0, height: 72, color: "ink" },
  { name: "high C", hz: 523.25, height: 92, color: "pink" },
];

/** A small instrument hiding in the artwork. No sound is set up until someone plays it. */
export function ToneBars() {
  const audio = useRef<AudioContext>(null);
  const [plays, setPlays] = useState<Record<string, number>>({});

  function play(name: string, hz: number) {
    const context = (audio.current ??= new AudioContext());
    void context.resume();
    const now = context.currentTime;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = "triangle";
    tone.frequency.value = hz;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.2, now + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    tone.connect(volume).connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.95);
    setPlays((current) => ({ ...current, [name]: (current[name] ?? 0) + 1 }));
  }

  return (
    <div className="tone-bars" role="group" aria-label="Playable bars">
      {notes.map(({ name, hz, height, color }) => (
        <button key={name} type="button" aria-label={`Play ${name}`} style={{ height: `${height}%` }} onClick={() => play(name, hz)}>
          {/* A new key restarts the bounce each time. */}
          <span key={plays[name] ?? 0} data-played={plays[name] ? "" : undefined} style={{ background: `var(--${color})` }} />
        </button>
      ))}
    </div>
  );
}
