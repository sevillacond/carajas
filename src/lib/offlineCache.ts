import type { Booking } from '../types/domain';

const PUBLIC_CACHE_KEY = 'cc_public_cache_v1';
const BOOKINGS_CACHE_PREFIX = 'cc_private_bookings_v1_';

export interface CachedSnapshot<T> {
  updatedAtIso: string;
  data: T;
}

export function savePublicCache<T>(key: string, data: T): void {
  try {
    const raw = localStorage.getItem(PUBLIC_CACHE_KEY);
    const bag = raw ? (JSON.parse(raw) as Record<string, CachedSnapshot<unknown>>) : {};
    bag[key] = { updatedAtIso: new Date().toISOString(), data };
    localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(bag));
  } catch {
    // ignore quota errors
  }
}

export function loadPublicCache<T>(key: string): CachedSnapshot<T> | null {
  try {
    const raw = localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const bag = JSON.parse(raw) as Record<string, CachedSnapshot<T>>;
    return bag[key] ?? null;
  } catch {
    return null;
  }
}

export function saveUserBookingsCache(userId: string, bookings: Booking[]): void {
  try {
    const payload: CachedSnapshot<Booking[]> = {
      updatedAtIso: new Date().toISOString(),
      data: bookings,
    };
    localStorage.setItem(`${BOOKINGS_CACHE_PREFIX}${userId}`, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function loadUserBookingsCache(userId: string): CachedSnapshot<Booking[]> | null {
  try {
    const raw = localStorage.getItem(`${BOOKINGS_CACHE_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as CachedSnapshot<Booking[]>;
  } catch {
    return null;
  }
}

// PRD §11: Limpar dados privados locais no logout
export function clearPrivateOfflineData(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(BOOKINGS_CACHE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}
