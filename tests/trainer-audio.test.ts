import { afterEach, describe, expect, it, vi } from "vitest";
import { cueBetween, parseAudio, WorkoutAudio, type AudioFrame } from "@/lib/trainer/audio";
import { storedTheme, themeBootstrap } from "@/lib/theme";
const frame = (patch: Partial<AudioFrame> = {}): AudioFrame => ({ phase: "prepare", step: "set1", seconds: 4, timed: true, active: true, finished: false, ...patch });
afterEach(() => vi.unstubAllGlobals());
describe("workout audio transitions", () => {
  it("cues the last seconds once and does not repeat a cue during sync rerenders", () => {
    expect(cueBetween(frame(), frame({ seconds: 3 }))).toBe("count");
    expect(cueBetween(frame({ seconds: 3 }), frame({ seconds: 3 }))).toBeNull();
    expect(cueBetween(frame(), frame({ seconds: 1 }))).toBe("count");
    expect(cueBetween(frame({ seconds: 1 }), frame({ seconds: 21 }))).toBeNull();
  });
  it("distinguishes timed end, next exercise, rest and finish without replaying on recovery", () => {
    expect(cueBetween(frame({ seconds: 1 }), frame({ phase: "work", seconds: 30 }))).toBe("go");
    expect(cueBetween(frame({ phase: "work", seconds: 1 }), frame({ phase: "work", seconds: 0 }))).toBe("done");
    expect(cueBetween(frame({ phase: "work" }), frame({ phase: "rest", seconds: 90 }))).toBe("rest");
    expect(cueBetween(frame(), frame({ phase: "review", active: false, finished: true }))).toBe("finish");
    expect(cueBetween(null, frame({ seconds: 2 }))).toBeNull();
    expect(cueBetween(frame(), frame({ phase: "paused", active: false, seconds: 2 }))).toBeNull();
    expect(cueBetween(frame({ phase: "work", timed: false }), frame({ phase: "work", timed: false, seconds: 2 }))).toBeNull();
    expect(cueBetween(frame(), frame({ step: "set2", seconds: 2 }))).toBeNull();
  });
  it("keeps saved settings bounded and tolerates corrupt storage", () => {
    expect(parseAudio('{"volume":999,"music":true,"cues":false}')).toEqual({ volume: 40, music: true, cues: false });
    expect(parseAudio("broken")).toEqual({ volume: 15, music: false, cues: true });
    expect(storedTheme({ getItem: () => { throw Error("blocked"); } })).toBe("light");
    expect(storedTheme({ getItem: () => "dark" })).toBe("dark");
    const values = new Set(["light"]);
    const root = { classList: { toggle: (name: string, active: boolean) => active ? values.add(name) : values.delete(name) }, style: { colorScheme: "light" } };
    new Function("document", "localStorage", themeBootstrap)({ documentElement: root }, { getItem: () => "dark" });
    expect(values).toEqual(new Set(["dark"]));
    expect(root.style.colorScheme).toBe("dark");
  });
  it("starts music only after a gesture and stops it on pause, mute and disposal", async () => {
    const sources: { stop: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn> }[] = [];
    const close = vi.fn().mockResolvedValue(undefined);
    const parameter = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
    class Context {
      state = "running"; sampleRate = 8000; currentTime = 0; destination = {}; close = close;
      resume = vi.fn().mockResolvedValue(undefined);
      createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
      createGain() { return { gain: parameter(), connect: vi.fn().mockReturnThis(), disconnect: vi.fn() }; }
      createBufferSource() { const source = { start: vi.fn(), stop: vi.fn(), connect: vi.fn().mockReturnThis(), disconnect: vi.fn(), buffer: null, loop: false }; sources.push(source); return source; }
    }
    vi.stubGlobal("AudioContext", Context);
    const audio = new WorkoutAudio();
    audio.update({ cues: true, music: true, volume: 15 }, true);
    expect(sources).toHaveLength(0);
    expect(await audio.unlock()).toBe(true);
    expect(sources).toHaveLength(1);
    audio.update({ cues: true, music: true, volume: 15 }, false);
    expect(sources[0].stop).toHaveBeenCalledOnce();
    audio.update({ cues: true, music: true, volume: 15 }, true);
    expect(sources).toHaveLength(2);
    audio.update({ cues: true, music: false, volume: 15 }, true);
    expect(sources[1].stop).toHaveBeenCalledOnce();
    audio.dispose();
    expect(close).toHaveBeenCalledOnce();
    expect(await audio.unlock()).toBe(false);
  });
  it("does not restore an old music volume after the user changes it during a cue", async () => {
    const gains: { events: { value: number; at: number }[] }[] = [];
    class Context {
      state = "running"; sampleRate = 8000; currentTime = 0; destination = {};
      close = vi.fn().mockResolvedValue(undefined);
      createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
      createGain() {
        const gain = {
          value: 0,
          events: [] as { value: number; at: number }[],
          setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
          setTargetAtTime(value: number, at: number) { this.events.push({ value, at }); },
          cancelScheduledValues(at: number) { this.events = this.events.filter(event => event.at < at); },
        };
        gains.push(gain);
        return { gain, connect: vi.fn().mockReturnThis(), disconnect: vi.fn() };
      }
      createBufferSource() { return { start() {}, stop() {}, connect: vi.fn().mockReturnThis(), disconnect() {} }; }
      createOscillator() { return { frequency: { value: 0 }, start() {}, stop() {}, connect: vi.fn().mockReturnThis(), disconnect() {}, onended: null }; }
    }
    vi.stubGlobal("AudioContext", Context);
    const audio = new WorkoutAudio();
    audio.update({ cues: true, music: true, volume: 30 }, true);
    await audio.unlock();
    audio.cue("go");
    expect(gains[0].events).toContainEqual({ value: 0.3, at: 0.65 });
    audio.update({ cues: true, music: true, volume: 5 }, true);
    expect(gains[0].events).toEqual([{ value: 0.05, at: 0 }]);
    audio.dispose();
  });
});
