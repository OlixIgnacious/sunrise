import * as Location from 'expo-location';

export type Coords = { latitude: number; longitude: number };

export type LocationResult =
  | { ok: true; coords: Coords }
  | { ok: false; reason: 'denied' | 'unavailable' };

/**
 * Request foreground location permission and return the device's coordinates.
 * Prefers a fast last-known fix, falling back to a fresh reading.
 */
export async function getCurrentCoords(): Promise<LocationResult> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return { ok: false, reason: 'denied' };

  try {
    const pos =
      (await Location.getLastKnownPositionAsync()) ??
      (await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }));
    if (!pos) return { ok: false, reason: 'unavailable' };
    return {
      ok: true,
      coords: {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      },
    };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
