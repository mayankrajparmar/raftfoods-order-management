import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSlowLoad } from "./useSlowLoad";

describe("useSlowLoad", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is false immediately, so a fast load never flashes the message", () => {
    const { result } = renderHook(() => useSlowLoad(true, 3000));
    expect(result.current).toBe(false);
  });

  it("is still false just before the threshold", () => {
    const { result } = renderHook(() => useSlowLoad(true, 3000));

    act(() => {
      vi.advanceTimersByTime(2999);
    });

    expect(result.current).toBe(false);
  });

  it("becomes true once the load has run past the threshold", () => {
    const { result } = renderHook(() => useSlowLoad(true, 3000));

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(result.current).toBe(true);
  });

  it("stays false when the load finishes before the threshold", () => {
    const { result, rerender } = renderHook(
      ({ loading }) => useSlowLoad(loading, 3000),
      { initialProps: { loading: true } }
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    rerender({ loading: false });
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current).toBe(false);
  });

  it("resets when a new load starts", () => {
    const { result, rerender } = renderHook(
      ({ loading }) => useSlowLoad(loading, 3000),
      { initialProps: { loading: true } }
    );

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current).toBe(true);

    // A second load should start from "not slow" again.
    rerender({ loading: false });
    rerender({ loading: true });
    expect(result.current).toBe(false);
  });

  it("never reports slow when nothing is loading", () => {
    const { result } = renderHook(() => useSlowLoad(false, 3000));

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(result.current).toBe(false);
  });
});
