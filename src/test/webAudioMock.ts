import { vi } from "vitest";

// Minimal Web Audio fakes shared by the audio tests. The engine only needs an
// analyser it can read bytes from, a gain node it can ramp/mute, and source
// nodes it can connect; everything else of the real API is unused.

class FakeGain {
  value = 1;
  cancelScheduledValues = vi.fn();
  setValueAtTime = vi.fn((v: number) => {
    this.value = v;
  });
  linearRampToValueAtTime = vi.fn();
}

class FakeGainNode {
  gain = new FakeGain();
  connect = vi.fn();
}

class FakeAnalyser {
  fftSize = 1024;
  smoothingTimeConstant = 0;
  /** Byte value written into every FFT bin on read. */
  fill = 0;
  getByteFrequencyData = vi.fn((out: Uint8Array) => out.fill(this.fill));
  connect = vi.fn();
  disconnect = vi.fn();
  get frequencyBinCount() {
    return this.fftSize / 2;
  }
}

class FakeSourceNode {
  connect = vi.fn();
  disconnect = vi.fn();
}

export class FakeAudioContext {
  static last: FakeAudioContext;
  state: AudioContextState = "suspended";
  currentTime = 0;
  destination = {} as AudioDestinationNode;
  analyser = new FakeAnalyser();
  gain = new FakeGainNode();
  mediaSources: FakeSourceNode[] = [];
  streamSources: FakeSourceNode[] = [];
  resume = vi.fn(async () => {
    this.state = "running";
  });
  close = vi.fn(async () => {});
  constructor() {
    FakeAudioContext.last = this;
  }
  createAnalyser = () => this.analyser;
  createGain = () => this.gain;
  createMediaElementSource = () => {
    const s = new FakeSourceNode();
    this.mediaSources.push(s);
    return s;
  };
  createMediaStreamSource = () => {
    const s = new FakeSourceNode();
    this.streamSources.push(s);
    return s;
  };
}

/** The context created by the code under test (there is only ever one). */
export const lastContext = () => FakeAudioContext.last;

/**
 * Installs the fake AudioContext plus media-element stubs (jsdom has no media
 * stack, so play/pause throw "not implemented" without them).
 * Returns the shared `play` spy.
 */
export const installWebAudioMocks = () => {
  vi.stubGlobal("AudioContext", FakeAudioContext);
  const play = vi.fn(async () => {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  return play;
};
