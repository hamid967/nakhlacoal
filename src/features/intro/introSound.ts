/**
 * Quiet, synthesised intro sound (no audio files): ember crackle over a low
 * bed, a soft thump as the cube opens, and a deep chord when the logo lands.
 * Create it from a user gesture; browsers block audio otherwise.
 */
import { CINEMATIC as T } from './cinematicTimeline';

export type IntroSound = { setOn: (on: boolean) => void; stop: () => void };

export function startIntroSound(elapsedMs: number): IntroSound | null {
  if (typeof AudioContext === 'undefined') return null;
  const ctx = new AudioContext();
  void ctx.resume();
  const t0 = ctx.currentTime - elapsedMs / 1000;
  const now = ctx.currentTime;
  const at = (ms: number) => t0 + ms / 1000;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(0.8, now + 0.4);
  master.connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // Low warm bed of the fire
  const bed = ctx.createBufferSource();
  bed.buffer = noise;
  bed.loop = true;
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 170;
  const bedGain = ctx.createGain();
  bedGain.gain.setValueAtTime(0.16, now);
  const fade = Math.max(now + 0.1, at(T.textStart));
  bedGain.gain.setValueAtTime(0.16, fade);
  bedGain.gain.linearRampToValueAtTime(0, Math.max(fade + 0.5, at(T.logoMs)));
  bed.connect(low).connect(bedGain).connect(master);
  bed.start(now);
  bed.stop(Math.max(now + 1, at(T.totalMs)));

  // Crackles: very short filtered bursts, densest around the break
  for (let ms = T.igniteStart; ms < T.textEnd; ms += 40 + Math.random() * (ms > 3000 && ms < 6000 ? 90 : 260)) {
    const when = at(ms);
    if (when <= now) continue;
    const pop = ctx.createBufferSource();
    pop.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1400 + Math.random() * 4200;
    band.Q.value = 2.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05 + Math.random() ** 3 * 0.4, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.012 + Math.random() * 0.05);
    pop.connect(band).connect(g).connect(master);
    pop.start(when, Math.random() * 1.8, 0.09);
  }

  const tone = (ms: number, freq: number, peak: number, attack: number, decay: number, glideTo?: number) => {
    const when = at(ms);
    if (when <= now) return;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(freq, when);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, when + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
    osc.connect(g).connect(master);
    osc.start(when);
    osc.stop(when + attack + decay + 0.05);
  };
  tone(T.crackStart + 350, 95, 0.55, 0.02, 0.9, 38);
  // Deep open fifth that swells into the finished logo
  [73.42, 110, 146.83, 220].forEach((f, i) => tone(T.ringStart + 300 + i * 90, f, 0.2 / (1 + i * 0.5), 1.5, 3.4));
  [587.33, 880].forEach((f, i) => tone(T.morphStart + 250 + i * 140, f, 0.045, 0.02, 2.6));

  return {
    setOn: (on) => master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.08),
    stop: () => {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      window.setTimeout(() => void ctx.close().catch(() => undefined), 400);
    },
  };
}
