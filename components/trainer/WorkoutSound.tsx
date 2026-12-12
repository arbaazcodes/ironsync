"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Music2, Volume2, VolumeX } from "lucide-react";
import { AUDIO_KEY, defaultAudio, parseAudio, cueBetween, WorkoutAudio, type AudioFrame, type AudioPreferences } from "@/lib/trainer/audio";

export function useAudioPreferences() {
  const [preferences, setPreferences] = useState({ ...defaultAudio });
  useEffect(() => {
    const read = () => {
      try { setPreferences(parseAudio(localStorage.getItem(AUDIO_KEY))); } catch { /* Use defaults. */ }
    };
    read();
    const storage = (event: StorageEvent) => { if (event.key === AUDIO_KEY || event.key === null) read(); };
    window.addEventListener("storage", storage);
    window.addEventListener("ironsync:audio-preferences", read);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("ironsync:audio-preferences", read);
    };
  }, []);
  const change = (patch: Partial<AudioPreferences>) => {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    try {
      localStorage.setItem(AUDIO_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("ironsync:audio-preferences"));
    } catch { /* Keep in memory. */ }
  };
  return { preferences, change };
}

export function useWorkoutSound(frame: AudioFrame) {
  const { phase, step, seconds, timed, active, finished } = frame;
  const { preferences, change } = useAudioPreferences();
  const engine = useRef<WorkoutAudio | null>(null);
  const before = useRef<AudioFrame | null>(null);
  const [audioError, setAudioError] = useState("");
  useEffect(() => {
    const audio = new WorkoutAudio();
    engine.current = audio;
    const hide = () => { if (document.hidden) audio.stop(); };
    document.addEventListener("visibilitychange", hide);
    const stop = () => audio.stop();
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      audio.dispose();
      if (engine.current === audio) engine.current = null;
    };
  }, []);
  useEffect(() => {
    engine.current?.update(preferences, active && !document.hidden);
  }, [preferences, active]);
  useEffect(() => {
    const next = { phase, step, seconds, timed, active, finished };
    const cue = cueBetween(before.current, next);
    before.current = next;
    if (cue && !document.hidden) engine.current?.cue(cue);
  }, [phase, step, seconds, timed, active, finished]);
  const unlock = useCallback(() => {
    void engine.current?.unlock().then((ready) => {
      setAudioError(ready ? "" : "Audio is unavailable. Your workout can continue silently.");
    });
  }, []);
  const preview = () => {
    void engine.current?.unlock().then((ready) => {
      if (ready) { setAudioError(""); engine.current?.cue("go"); }
      else setAudioError("Audio is unavailable. Your workout can continue silently.");
    });
  };
  return { preferences, change, unlock, preview, audioError };
}

export function AudioSettings({ preferences, change }: Pick<ReturnType<typeof useAudioPreferences>, "preferences" | "change">) {
  return <div className="space-y-4">
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-5">
      <span><span className="block text-sm font-semibold">Countdown cues</span><span className="mt-1 block text-xs text-primary-muted">Last 3 seconds, start, rest and finish</span></span>
      <input className="h-5 w-5 shrink-0 accent-[var(--brand)]" type="checkbox" checked={preferences.cues} onChange={(e) => change({ cues: e.target.checked })} />
    </label>
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-5 border-t border-border pt-4">
      <span><span className="flex items-center gap-2 text-sm font-semibold"><Music2 size={16} /> Focus music</span><span className="mt-1 block text-xs text-primary-muted">A quiet instrumental loop. No vocals.</span></span>
      <input className="h-5 w-5 shrink-0 accent-[var(--brand)]" type="checkbox" checked={preferences.music} onChange={(e) => change({ music: e.target.checked })} />
    </label>
    <label className="block text-xs font-medium">
      <span className="flex justify-between"><span>Music volume</span><span className="tabular-nums">{preferences.volume}%</span></span>
      <input aria-label="Music volume" className="mt-1 h-11 w-full accent-[var(--brand)]" type="range" min="0" max="40" step="1" value={preferences.volume} onChange={(e) => change({ volume: Number(e.target.value) })} />
    </label>
  </div>;
}
export function WorkoutSound({ sound }: { sound: ReturnType<typeof useWorkoutSound> }) {
  return <details className="relative z-20 text-primary" onKeyDown={(e) => { if (e.key === "Escape") { e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); } }}>
    <summary aria-label="Workout sound settings" className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-full border border-border bg-surface px-3 text-xs font-semibold">
      {sound.preferences.cues || sound.preferences.music ? <Volume2 size={18} /> : <VolumeX size={18} />} Sound
    </summary>
    <div className="absolute right-0 top-14 w-[min(320px,calc(100vw-32px))] rounded-2xl border border-border bg-surface p-5 shadow-xl">
      <h2 className="mb-3 text-lg font-bold">Your workout sound</h2>
      <AudioSettings preferences={sound.preferences} change={(patch) => { sound.change(patch); sound.unlock(); }} />
      <button disabled={!sound.preferences.cues} onClick={sound.preview} className="min-h-11 text-sm font-semibold text-accent disabled:opacity-40">Play a cue</button>
      <p className="text-xs leading-relaxed text-primary-muted">Sound starts with your tap. Music pauses when you pause or leave your workout.</p>
      {sound.audioError && <p role="status" className="mt-3 text-xs">{sound.audioError}</p>}
    </div>
  </details>;
}
