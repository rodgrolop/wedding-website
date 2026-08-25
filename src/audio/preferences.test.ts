import { describe, expect, it, vi } from "vitest";
import { readMode, readMuted, writeMode, writeMuted } from "./preferences";

describe("audio preferences", () => {
  it("round-trips every valid mode", () => {
    for (const mode of ["mic", "time", "files"] as const) {
      writeMode(mode);
      expect(readMode()).toBe(mode);
    }
  });

  it('falls back to "files" when nothing is stored or the value is unknown', () => {
    expect(readMode()).toBe("files");
    localStorage.setItem("wedding.audio.mode", "bogus");
    expect(readMode()).toBe("files");
  });

  it("round-trips the muted flag", () => {
    expect(readMuted()).toBe(false);
    writeMuted(true);
    expect(readMuted()).toBe(true);
    writeMuted(false);
    expect(readMuted()).toBe(false);
  });

  it("degrades silently when storage reads throw (iOS private mode)", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readMode()).toBe("files");
    expect(readMuted()).toBe(false);
  });

  it("degrades silently when storage writes throw", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => writeMode("mic")).not.toThrow();
    expect(() => writeMuted(true)).not.toThrow();
  });
});
