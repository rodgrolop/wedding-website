import { describe, expect, it } from "vitest";
import { API_BASE } from "./api";

describe("API_BASE", () => {
  it("falls back to the same-origin /api ingress path", () => {
    expect(API_BASE).toBe(import.meta.env.VITE_GALLERY_API || "/api");
  });

  it("has no trailing slash so endpoints can be appended directly", () => {
    expect(API_BASE.endsWith("/")).toBe(false);
  });
});
