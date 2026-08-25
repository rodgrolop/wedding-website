import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Countdown from "./Countdown";

// 20:00 CEST on 1 August 2026 == 18:00 UTC
const TARGET = Date.UTC(2026, 7, 1, 18, 0, 0);

const digits = () =>
  screen
    .getAllByText(/^\d{2}$/)
    .map((el) => el.textContent)
    .join(":");

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Countdown", () => {
  it("renders the remaining days, hours, minutes and seconds", () => {
    vi.setSystemTime(TARGET - ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000);
    render(<Countdown />);
    expect(digits()).toBe("02:03:04:05");
    expect(screen.getByText("D")).toBeTruthy();
    expect(screen.getByText("H")).toBeTruthy();
    expect(screen.getByText("M")).toBeTruthy();
    expect(screen.getByText("S")).toBeTruthy();
  });

  it("ticks once per second", () => {
    vi.setSystemTime(TARGET - 62_000);
    render(<Countdown />);
    expect(digits()).toBe("00:00:01:02");

    act(() => vi.advanceTimersByTime(2000));
    expect(digits()).toBe("00:00:01:00");
  });

  it("clamps to zero once the target has passed", () => {
    vi.setSystemTime(TARGET + 60_000);
    render(<Countdown />);
    expect(digits()).toBe("00:00:00:00");
  });

  it("pads each unit to two digits", () => {
    vi.setSystemTime(TARGET - (9 * 3600 + 9 * 60 + 9) * 1000);
    render(<Countdown />);
    expect(digits()).toBe("00:09:09:09");
  });

  it("stops ticking after unmount", () => {
    vi.setSystemTime(TARGET - 10_000);
    const { unmount } = render(<Countdown />);
    unmount();
    expect(() => act(() => vi.advanceTimersByTime(5000))).not.toThrow();
  });
});
