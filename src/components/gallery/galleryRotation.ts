// Persisted rotation memory for the projected gallery (localStorage, per
// browser). `seen` = shown in any slot; `featured` = shown in the big 2x2 slot.
// Used to prioritise photos that haven't appeared yet so, with many uploads,
// (almost) everyone gets airtime.
//
// Lives in its own module (not PhotoGrid.tsx) so both the grid component and the
// /admin panel can share it without tripping React Fast Refresh, which degrades
// to a full reload when a component file also exports non-component values.
export const SEEN_KEY = "gallery_seen_keys";
export const FEATURED_KEY = "gallery_featured_keys";

export function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function saveSet(key: string, set: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // storage full / unavailable: rotation just won't persist
  }
}

// Clears the persisted rotation memory. Exposed so the /admin panel can reset
// the projected gallery (same browser). An open /galeria tab reacts live via
// the window 'storage' event in PhotoGrid.
export function resetGalleryRotation() {
  try {
    localStorage.removeItem(SEEN_KEY);
    localStorage.removeItem(FEATURED_KEY);
  } catch {
    /* storage unavailable */
  }
}
