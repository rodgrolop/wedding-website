import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useBreakpoint } from "./useBreakpoint";

const resizeTo = (width: number) => {
  window.innerWidth = width;
  window.dispatchEvent(new Event("resize"));
};

describe("useBreakpoint", () => {
  it.each([
    [320, "mobile"],
    [640, "mobile"],
    [641, "tablet"],
    [1024, "tablet"],
    [1025, "desktop"],
    [1920, "desktop"],
  ])("maps a width of %ipx to %s", (width, expected) => {
    window.innerWidth = width;
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe(expected);
  });

  it("updates on resize", () => {
    window.innerWidth = 1200;
    const { result } = renderHook(() => useBreakpoint());
    expect(result.current).toBe("desktop");

    act(() => resizeTo(500));
    expect(result.current).toBe("mobile");

    act(() => resizeTo(800));
    expect(result.current).toBe("tablet");
  });

  it("stops reacting after unmount", () => {
    window.innerWidth = 1200;
    const { result, unmount } = renderHook(() => useBreakpoint());
    unmount();
    act(() => resizeTo(400));
    expect(result.current).toBe("desktop");
  });
});
