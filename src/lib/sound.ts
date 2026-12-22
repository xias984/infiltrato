import { load, save } from './storage.ts';

type SoundName = 'flip' | 'join' | 'timer' | 'reveal';

/** [frequenza Hz, inizio s, durata s, volume] */
type Note = [number, number, number, number];

const MELODIES: Record<Exclude<SoundName, 'flip'>, Note[]> = {
  join: [
    [659, 0, 0.14, 0.16],
    [988, 0.09, 0.24, 0.16],
  ],
  timer: [
    [880, 0, 0.18, 0.22],
    [880, 0.24, 0.18, 0.22],
    [587, 0.48, 0.5, 0.22],
  ],
  reveal: [
    [392, 0, 0.5, 0.12],
    [494, 0.1, 0.5, 0.12],
    [587, 0.2, 0.55, 0.12],
    [784, 0.32, 0.9, 0.16],
  ],
};

let context: AudioContext | null = null;
let muted = load('muted', false);

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  save('muted', value);
}

/** I browser permettono l'audio solo dopo un gesto: prepariamo il contesto al primo tocco. */
export function unlockAudio(): void {
  if (typeof AudioContext === 'undefined') return;
  context ??= new AudioContext();
  if (context.state !== 'running') void context.resume().catch(() => {});
}

export function play(name: SoundName): void {
  if (muted || !context || context.state !== 'running') return;
  if (name === 'flip') {
    playFlip(context);
    return;
  }
  for (const [frequency, start, duration, volume] of MELODIES[name]) {
    const at = context.currentTime + start;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }
}

/** Fruscio di cartoncino: rumore filtrato molto breve. */
function playFlip(ctx: AudioContext): void {
  const length = Math.floor(ctx.sampleRate * 0.12);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  gain.gain.value = 0.35;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}
