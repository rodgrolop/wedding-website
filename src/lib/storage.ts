// Safe `localStorage` access. In Safari private mode (and whenever storage is
// blocked or the quota is full) `localStorage` exists but every get/set THROWS.
// An unguarded throw propagates out of click handlers and effects and takes
// whole features down, so every access goes through these helpers: they degrade
// to a null/false result and log the reason instead of failing silently.
const warn = (op: string, key: string, err: unknown) =>
  console.warn(`[storage] ${op} "${key}" failed:`, err);

export const readStored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    warn("read", key, err);
    return null;
  }
};

/** Returns false when the value could not be persisted. */
export const writeStored = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    warn("write", key, err);
    return false;
  }
};

export const removeStored = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    warn("remove", key, err);
  }
};

/**
 * Read + JSON.parse a stored value. A corrupt entry (from an older schema or a
 * partial write) is dropped so the next write can repopulate it, instead of
 * throwing at the call site.
 */
export const readStoredJson = <T>(key: string): T | null => {
  const raw = readStored(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    warn("parse", key, err);
    removeStored(key);
    return null;
  }
};

/** Returns false when the value could not be serialised or persisted. */
export const writeStoredJson = (key: string, value: unknown): boolean => {
  try {
    return writeStored(key, JSON.stringify(value));
  } catch (err) {
    warn("serialise", key, err);
    return false;
  }
};
