import { describe, expect, it, vi } from "vitest";
import {
  FEATURED_KEY,
  SEEN_KEY,
  loadSet,
  resetGalleryRotation,
  saveSet,
} from "./galleryRotation";

describe("gallery rotation memory", () => {
  it("round-trips a set through storage", () => {
    saveSet(SEEN_KEY, new Set(["a", "b"]));
    expect([...loadSet(SEEN_KEY)].sort()).toEqual(["a", "b"]);
  });

  it("returns an empty set for a missing key", () => {
    expect(loadSet(SEEN_KEY).size).toBe(0);
  });

  it("returns an empty set for malformed or non-array JSON", () => {
    localStorage.setItem(SEEN_KEY, "not json");
    expect(loadSet(SEEN_KEY).size).toBe(0);
    localStorage.setItem(SEEN_KEY, JSON.stringify({ a: 1 }));
    expect(loadSet(SEEN_KEY).size).toBe(0);
  });

  it("returns an empty set when storage reads throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(loadSet(SEEN_KEY).size).toBe(0);
  });

  it("does not throw when storage writes throw", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(() => saveSet(SEEN_KEY, new Set(["a"]))).not.toThrow();
  });

  it("clears both seen and featured memory on reset", () => {
    saveSet(SEEN_KEY, new Set(["a"]));
    saveSet(FEATURED_KEY, new Set(["b"]));
    resetGalleryRotation();
    expect(localStorage.getItem(SEEN_KEY)).toBeNull();
    expect(localStorage.getItem(FEATURED_KEY)).toBeNull();
  });

  it("does not throw when reset cannot access storage", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => resetGalleryRotation()).not.toThrow();
  });
});
