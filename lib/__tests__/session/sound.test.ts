import { describe, it, expect, vi, afterEach } from "vitest";
import { playCompletionSound } from "@/lib/session/sound";

function installAudioMock() {
  const start = vi.fn();
  const stop = vi.fn();
  const close = vi.fn();
  const oscillator = {
    type: "",
    frequency: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
    start,
    stop,
    onended: null as null | (() => void),
  };
  const gain = {
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
  };
  const instance = {
    currentTime: 0,
    destination: {},
    createGain: () => gain,
    createOscillator: () => oscillator,
    close,
  };
  // Must be a real function (not an arrow) so it can be used with `new`.
  const ctor = vi.fn(function (this: unknown) {
    return instance;
  });
  (window as unknown as { AudioContext: unknown }).AudioContext =
    ctor as unknown as typeof AudioContext;
  return { ctor, start, stop, close, oscillator };
}

afterEach(() => {
  delete (window as unknown as { AudioContext?: unknown }).AudioContext;
  vi.restoreAllMocks();
});

describe("playCompletionSound", () => {
  it("starts and stops an oscillator through the Web Audio API", () => {
    const { ctor, start, stop, oscillator } = installAudioMock();
    playCompletionSound();

    expect(ctor).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalled();
    expect(stop).toHaveBeenCalled();

    // onended should close the context without throwing.
    expect(() => oscillator.onended?.()).not.toThrow();
  });

  it("no-ops silently when Web Audio is unavailable", () => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    expect(() => playCompletionSound()).not.toThrow();
  });

  it("swallows errors thrown while building the audio graph", () => {
    (window as unknown as { AudioContext: unknown }).AudioContext = vi
      .fn()
      .mockImplementation(() => {
        throw new Error("blocked by autoplay policy");
      });
    expect(() => playCompletionSound()).not.toThrow();
  });
});
