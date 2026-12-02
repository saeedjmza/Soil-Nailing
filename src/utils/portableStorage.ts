/**
 * Portable Desktop & Browser Persistent Storage Helper
 * Syncs seamlessly with localStorage and the standalone Windows EXE disk store (/api/storage).
 */

export function isDesktopExeRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname === '127.0.0.1' &&
    window.location.port !== '3000' &&
    window.location.port !== '5173' &&
    window.location.port !== '4173'
  );
}

export function readLocalJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeLocalJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export async function readPortableJson<T>(key: string): Promise<T | null> {
  if (isDesktopExeRuntime()) {
    try {
      const resp = await fetch(`/api/storage?key=${encodeURIComponent(key)}`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (resp.ok) {
        const parsed = (await resp.json()) as T | null;
        if (parsed !== null && parsed !== undefined) {
          writeLocalJson(key, parsed);
          return parsed;
        }
      }
    } catch {
      // Fallback to localStorage
    }
  }
  return readLocalJson<T>(key);
}

export async function writePortableJson<T>(key: string, value: T): Promise<void> {
  writeLocalJson(key, value);
  if (isDesktopExeRuntime()) {
    try {
      await fetch(`/api/storage?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value),
      });
    } catch {
      // Non-fatal fallback: localStorage still persisted
    }
  }
}
