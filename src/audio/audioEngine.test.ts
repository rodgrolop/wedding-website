import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  installWebAudioMocks,
  lastContext as ctx,
} from "../test/webAudioMock";
import { AudioEngine } from "./audioEngine";

let play: ReturnType<typeof vi.fn>;

beforeEach(() => {
  play = installWebAudioMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Runs a frame with the given FFT byte value and returns the engine reads. */
const frame = (engine: AudioEngine, fill: number) => {
  ctx().analyser.fill = fill;
  engine.newFrame();
};

describe("AudioEngine modes", () => {
  it('starts in "time" mode with no context created', () => {
    const engine = new AudioEngine();
    expect(engine.getMode()).toBe("time");
    expect(engine.getLevel()).toBe(0);
    expect(engine.getBands()).toEqual({ bass: 0, mid: 0, treble: 0 });
  });

  it('reads silence in "time" mode even after the graph exists', async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("time");
    frame(engine, 255);
    expect(engine.getLevel()).toBe(0);
    expect(engine.getBands()).toEqual({ bass: 0, mid: 0, treble: 0 });
    expect(engine.getSpectrum(4)).toEqual([0, 0, 0, 0]);
  });

  it('wires the element into the analyser and the song gain in "files" mode', async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");
    expect(engine.getMode()).toBe("files");
    expect(ctx().mediaSources).toHaveLength(1);
    expect(ctx().mediaSources[0].connect).toHaveBeenCalledTimes(2);
    // nothing plays before an explicit resume() (autoplay policy + entry gate)
    expect(play).not.toHaveBeenCalled();
  });

  it('never routes the microphone to the speakers in "mic" mode', async () => {
    const stop = vi.fn();
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop }] }));
    vi.stubGlobal("navigator", { ...navigator, mediaDevices: { getUserMedia } });

    const engine = new AudioEngine();
    await engine.setMode("mic");

    expect(engine.getMode()).toBe("mic");
    expect(ctx().streamSources[0].connect).toHaveBeenCalledTimes(1);
    expect(ctx().streamSources[0].connect).toHaveBeenCalledWith(ctx().analyser);

    // switching away releases the microphone
    await engine.setMode("time");
    expect(stop).toHaveBeenCalled();
  });

  it("replaces the playlist when files are passed to setMode", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files", { files: ["/a.mp3", "/b.mp3", "/c.mp3"] });
    expect(engine.getTrackCount()).toBe(3);
  });
});

describe("AudioEngine playback control", () => {
  it("plays and fades the volume in on the first resume only", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");
    await engine.resume();

    expect(play).toHaveBeenCalledTimes(1);
    expect(ctx().resume).toHaveBeenCalled();
    expect(ctx().gain.gain.linearRampToValueAtTime).toHaveBeenCalledTimes(1);

    await engine.resume();
    expect(ctx().gain.gain.linearRampToValueAtTime).toHaveBeenCalledTimes(1);
  });

  it("retries playback once when the first play() is blocked", async () => {
    play.mockRejectedValueOnce(new Error("NotAllowedError"));
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");
    await expect(engine.resume()).resolves.toBeUndefined();
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("skips the fade-in when starting muted", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    engine.setMuted(true);
    await engine.setMode("files");
    await engine.resume();
    expect(ctx().gain.gain.linearRampToValueAtTime).not.toHaveBeenCalled();
  });

  it("mutes the song output without silencing the analyser", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");

    engine.setMuted(true);
    expect(engine.getMuted()).toBe(true);
    expect(ctx().gain.gain.value).toBe(0);

    frame(engine, 255);
    expect(engine.getLevel()).toBeGreaterThan(0);

    engine.setMuted(false);
    expect(ctx().gain.gain.value).toBe(1);
  });

  it("restarts the only track instead of advancing", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");
    await engine.resume();
    play.mockClear();

    await engine.next();

    expect(engine.getTrackCount()).toBe(1);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("advances through the playlist and wraps after the last track", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3", "/b.mp3"] });
    await engine.setMode("files");
    await engine.resume();

    await engine.next();
    await engine.next();

    // two tracks -> b, then back to a (plus the initial resume)
    expect(play).toHaveBeenCalledTimes(3);
  });

  it('ignores next() outside "files" mode', async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("time");
    play.mockClear();
    await engine.next();
    expect(play).not.toHaveBeenCalled();
  });
});

describe("AudioEngine analysis", () => {
  it("reads the FFT at most once per frame no matter how many consumers read", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");

    frame(engine, 128);
    engine.getLevel();
    engine.getLevel();
    engine.getBands();
    engine.getSpectrum(8);
    expect(ctx().analyser.getByteFrequencyData).toHaveBeenCalledTimes(1);

    frame(engine, 128);
    engine.getLevel();
    expect(ctx().analyser.getByteFrequencyData).toHaveBeenCalledTimes(2);
  });

  it("smooths the level towards the input over several frames", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"], smoothing: 0.5 });
    await engine.setMode("files");

    frame(engine, 255);
    const first = engine.getLevel();
    frame(engine, 255);
    const second = engine.getLevel();

    expect(first).toBeCloseTo(0.5, 5);
    expect(second).toBeGreaterThan(first);
    expect(second).toBeLessThanOrEqual(1);
  });

  it("keeps every band inside 0..1 and punches on rising energy", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");

    frame(engine, 0);
    engine.getBands();
    frame(engine, 255);
    const hit = { ...engine.getBands() };

    expect(hit.bass).toBeGreaterThan(0);
    expect(hit.mid).toBeGreaterThan(0);
    expect(hit.treble).toBeGreaterThan(0);
    for (const v of Object.values(hit)) expect(v).toBeLessThanOrEqual(1);
  });

  it("decays the punch when the energy stops rising", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");

    frame(engine, 0);
    engine.getBands();
    frame(engine, 255);
    const hit = engine.getBands().bass;

    for (let i = 0; i < 5; i++) {
      frame(engine, 0);
      engine.getBands();
    }
    expect(engine.getBands().bass).toBeLessThan(hit);
  });

  it("returns one smoothed 0..1 value per requested spectrum band", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");

    frame(engine, 200);
    const spectrum = engine.getSpectrum(6);
    expect(spectrum).toHaveLength(6);
    for (const v of spectrum) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(1);
    }

    frame(engine, 200);
    expect(engine.getSpectrum(3)).toHaveLength(3);
  });
});

describe("AudioEngine dispose", () => {
  it("tears down the graph and closes the context", async () => {
    const engine = new AudioEngine({ files: ["/a.mp3"] });
    await engine.setMode("files");
    const context = ctx();

    engine.dispose();

    expect(context.mediaSources[0].disconnect).toHaveBeenCalled();
    expect(context.analyser.disconnect).toHaveBeenCalled();
    expect(context.close).toHaveBeenCalled();
    // reads after dispose are silent rather than throwing
    expect(engine.getLevel()).toBe(0);
  });
});
