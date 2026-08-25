import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LazyMount from "./LazyMount";

type Callback = (entries: { isIntersecting: boolean }[]) => void;

let observers: {
  callback: Callback;
  options?: IntersectionObserverInit;
  observe: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}[];

beforeEach(() => {
  observers = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: Callback, options?: IntersectionObserverInit) {
        observers.push({
          callback,
          options,
          observe: vi.fn(),
          disconnect: vi.fn(),
        });
      }
      observe = (...args: unknown[]) =>
        observers[observers.length - 1].observe(...args);
      disconnect = () => observers[observers.length - 1].disconnect();
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const intersect = (isIntersecting: boolean) =>
  act(() => observers[0].callback([{ isIntersecting }]));

describe("LazyMount", () => {
  it("renders a spacer instead of the children until they come into view", () => {
    const { container } = render(
      <LazyMount minHeight="400px">
        <p>heavy</p>
      </LazyMount>,
    );

    expect(screen.queryByText("heavy")).toBeNull();
    expect(container.firstElementChild).toHaveProperty(
      "style.minHeight",
      "400px",
    );
    expect(observers[0].observe).toHaveBeenCalled();
  });

  it("mounts the children and disconnects once intersecting", () => {
    const { container } = render(
      <LazyMount>
        <p>heavy</p>
      </LazyMount>,
    );

    intersect(true);

    expect(screen.getByText("heavy")).toBeTruthy();
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(container.firstElementChild).toHaveProperty("style.minHeight", "");
  });

  it("keeps the children mounted after they leave the viewport again", () => {
    render(
      <LazyMount>
        <p>heavy</p>
      </LazyMount>,
    );

    intersect(true);
    intersect(false);

    expect(screen.getByText("heavy")).toBeTruthy();
  });

  it("passes rootMargin through so children mount early", () => {
    render(
      <LazyMount rootMargin="900px">
        <p>heavy</p>
      </LazyMount>,
    );

    expect(observers[0].options).toEqual({ rootMargin: "900px" });
  });
});
