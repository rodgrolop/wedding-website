import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installWebAudioMocks, lastContext } from "../test/webAudioMock";
import { useAudioEngine } from "./useAudioEngine";

beforeEach(() => {
  installWebAudioMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useAudioEngine", () => {
  it('defaults to the "files" mode with a single track', async () => {
    const { result } = renderHook(() => useAudioEngine());
    expect(result.current.getMode()).toBe("files");
    expect(result.current.getTrackCount()).toBe(1);
  });

  it("applies the requested mode and playlist on mount", () => {
    const { result } = renderHook(() =>
      useAudioEngine({ mode: "time", files: ["/a.mp3", "/b.mp3"] }),
    );
    expect(result.current.getMode()).toBe("time");
    expect(result.current.getTrackCount()).toBe(2);
  });

  it("does not start playback before an explicit resume", () => {
    const { result } = renderHook(() => useAudioEngine());
    expect(result.current.getMuted()).toBe(false);
    expect(lastContext().resume).not.toHaveBeenCalled();
  });

  it("keeps a stable api object across re-renders", () => {
    const { result, rerender } = renderHook(() => useAudioEngine());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it("forwards calls to the underlying engine", async () => {
    const { result } = renderHook(() => useAudioEngine());

    await result.current.resume();
    expect(lastContext().resume).toHaveBeenCalled();

    result.current.setMuted(true);
    expect(result.current.getMuted()).toBe(true);

    result.current.newFrame();
    expect(result.current.getLevel()).toBe(0);
    expect(result.current.getBands()).toEqual({
      bass: 0,
      mid: 0,
      treble: 0,
    });
    expect(result.current.getSpectrum(4)).toHaveLength(4);

    await result.current.setMode("time");
    expect(result.current.getMode()).toBe("time");
  });

  it("disposes the engine on unmount", () => {
    const { unmount } = renderHook(() => useAudioEngine());
    const context = lastContext();
    unmount();
    expect(context.close).toHaveBeenCalled();
  });
});
