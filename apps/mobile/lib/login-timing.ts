export function loginTimingNow(): number {
  return globalThis.performance?.now?.() ?? Date.now();
}

export function recordLoginTiming(phase: string, durationMs: number): void {
  const runtime = globalThis as typeof globalThis & { __DEV__?: boolean };
  if (runtime.__DEV__ !== true) return;
  console.info(`[login-timing] ${phase} ${durationMs.toFixed(1)}ms`);
}

export function finishLoginTiming(phase: string, startedAt: number): void {
  recordLoginTiming(phase, loginTimingNow() - startedAt);
}
