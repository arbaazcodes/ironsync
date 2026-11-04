export type AudioPreferences = { cues: boolean; music: boolean; volume: number };
export const AUDIO_KEY = "ironsync:workout-audio:v1";
export const defaultAudio: AudioPreferences = { cues: true, music: false, volume: 15 };
export function parseAudio(raw: string | null): AudioPreferences {
  try {
    const p = JSON.parse(raw || "null");
    return {
      cues: typeof p?.cues === "boolean" ? p.cues : true,
      music: typeof p?.music === "boolean" ? p.music : false,
      volume: typeof p?.volume === "number" && Number.isFinite(p.volume) ? Math.min(40, Math.max(0, p.volume)) : 15,
    };
  } catch { return { ...defaultAudio }; }
}
export type AudioFrame = { phase: string; step: string; seconds: number; timed: boolean; active: boolean; finished: boolean };
export type Cue = "count" | "go" | "done" | "rest" | "finish";
export function cueBetween(before: AudioFrame | null, next: AudioFrame): Cue | null {
  if (!before) return null;
  if (next.finished && !before.finished) return "finish";
  if (!next.active) return null;
  if (before.phase === "prepare" && next.phase === "work") return "go";
  if (before.phase === "work" && next.phase === "rest") return "rest";
  if (before.step !== next.step || before.phase !== next.phase || !before.active) return null;
  if (next.phase === "work" && !next.timed) return null;
  if (before.seconds > next.seconds && next.seconds > 0 && next.seconds <= 3) return "count";
  if (before.seconds > 0 && next.seconds === 0 && next.phase === "work") return "done";
  return null;
}

/** Original 104 BPM instrumental loop, synthesized locally; no recordings or network. */
function focusLoop(context: AudioContext) {
  const rate = context.sampleRate;
  const beat = 60 / 104;
  const buffer = context.createBuffer(1, Math.ceil(rate * beat * 16), rate);
  const out = buffer.getChannelData(0);
  const roots = [110, 87.307, 130.813, 97.999];
  const add = (at: number, duration: number, frequency: number, gain: number, kind: "note" | "kick" | "hat") => {
    const start = Math.floor(at * rate), length = Math.floor(duration * rate);
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const attack = Math.min(1, t / 0.012);
      const release = Math.min(1, (duration - t) / 0.035);
      const envelope = attack * release * Math.exp(-t * (kind === "hat" ? 65 : kind === "kick" ? 18 : 3));
      const wave = kind === "hat"
        ? Math.sin(i * 145.73) * Math.sin(i * 91.13)
        : kind === "kick" ? Math.sin(2 * Math.PI * (48 * t + 2 * (1 - Math.exp(-30 * t))))
          : Math.sin(2 * Math.PI * frequency * t) + 0.15 * Math.sin(4 * Math.PI * frequency * t);
      out[(start + i) % out.length] += wave * envelope * gain;
    }
  };
  for (let b = 0; b < 16; b++) {
    const root = roots[Math.floor(b / 4)];
    add(b * beat, 0.2, 50, 0.18, "kick");
    add(b * beat, beat * 0.8, root / 2, 0.16, "note");
    for (let h = 0; h < 2; h++) {
      const t = (b + h / 2) * beat;
      const ratios = Math.floor(b / 4) === 0 ? [2, 2.3784, 2.9966, 4] : [2, 2.5198, 2.9966, 4];
      add(t, 0.055, 0, 0.035, "hat");
      add(t, beat * 0.85, root * ratios[(b * 2 + h) % 4], 0.08, "note");
    }
  }
  return buffer;
}

export class WorkoutAudio {
  private context: AudioContext | null = null;
  private music: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private loop: AudioBuffer | null = null;
  private preferences = { ...defaultAudio };
  private active = false;
  private disposed = false;
  private voices = new Set<OscillatorNode>();
  async unlock() {
    if (this.disposed) return false;
    try {
      this.context ??= new AudioContext();
      if (this.context.state === "suspended") await this.context.resume();
      if (this.disposed) return false;
      this.syncMusic();
      return this.context.state === "running";
    } catch { return false; }
  }
  update(preferences: AudioPreferences, active: boolean) {
    this.preferences = preferences;
    this.active = active;
    if (!active || !preferences.cues) this.stopCues();
    this.syncMusic();
  }
  private stopCues() {
    for (const voice of this.voices) { try { voice.stop(); } catch { /* Already ended. */ } }
    this.voices.clear();
  }
  private syncMusic() {
    const ctx = this.context;
    if (!ctx || this.disposed) return;
    if (!this.active || !this.preferences.music || !this.preferences.volume) {
      if (this.music) { this.music.stop(); this.music.disconnect(); this.music = null; }
      this.gain?.disconnect(); this.gain = null;
      return;
    }
    if (ctx.state !== "running") return;
    if (!this.music) {
      this.loop ??= focusLoop(ctx);
      this.music = ctx.createBufferSource();
      this.gain = ctx.createGain();
      this.gain.gain.value = 0;
      this.music.buffer = this.loop;
      this.music.loop = true;
      this.music.connect(this.gain).connect(ctx.destination);
      this.music.start();
    }
    // A cue may have scheduled an older volume to return after ducking. A new
    // user preference takes precedence over that pending automation.
    this.gain!.gain.cancelScheduledValues(ctx.currentTime);
    this.gain!.gain.setTargetAtTime(this.preferences.volume / 100, ctx.currentTime, 0.12);
  }
  cue(kind: Cue) {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running" || !this.preferences.cues || this.disposed) return;
    const notes = kind === "finish" ? [523.25, 659.25, 783.99] : kind === "go" ? [880, 1174.66] : kind === "done" ? [783.99, 1046.5] : kind === "rest" ? [659.25, 523.25] : [880];
    notes.forEach((frequency, i) => {
      const at = ctx.currentTime + i * 0.14;
      const osc = ctx.createOscillator(), envelope = ctx.createGain();
      osc.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(0.12, at + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.13);
      osc.connect(envelope).connect(ctx.destination);
      this.voices.add(osc);
      osc.onended = () => { osc.disconnect(); envelope.disconnect(); this.voices.delete(osc); };
      osc.start(at); osc.stop(at + 0.15);
    });
    if (this.gain) {
      const param = this.gain.gain;
      param.cancelScheduledValues(ctx.currentTime);
      param.setTargetAtTime(this.preferences.volume / 400, ctx.currentTime, 0.02);
      param.setTargetAtTime(this.preferences.volume / 100, ctx.currentTime + 0.65, 0.1);
    }
  }
  stop() { this.active = false; this.stopCues(); this.syncMusic(); }
  dispose() {
    this.stop(); this.disposed = true;
    void this.context?.close().catch(() => {});
    this.context = null; this.loop = null;
  }
}
