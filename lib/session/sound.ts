/**
 * Plays a short chime marking a *natural* block end. Sound is intentionally
 * generated with the Web Audio API (a two-note blip) so no external asset is
 * required. Never called on pause, skip, or manual advance (section 10.12,
 * business rules): those are silent by design.
 *
 * Safe to call in any environment — it silently no-ops when Web Audio is
 * unavailable (SSR, unsupported browser) or when the context can't start.
 */
export function playCompletionSound(): void {
  if (typeof window === "undefined") return;

  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now); // E5
    osc.frequency.setValueAtTime(880, now + 0.15); // A5
    osc.connect(gain);

    osc.start(now);
    osc.stop(now + 0.6);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // Autoplay policy or unsupported context — fail silently.
  }
}
