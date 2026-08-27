/** No-op on platforms without a native alarm engine (web, iOS until Phase 8). */
export function registerBackgroundHandler(): void {}
