import type { AudioMode } from "./audioEngine";
import { readStored, writeStored } from "../lib/storage";

// Persisted audio preferences (survive reloads on the same browser). Shared by
// the entry gate (App) and the hero Controls so both agree on a single source.
const STORAGE_MODE = "wedding.audio.mode";
const STORAGE_MUTED = "wedding.audio.muted";

// NOTE: `typeof localStorage !== "undefined"` is NOT enough. In iOS Safari
// private mode (and when storage is blocked) `localStorage` exists but every
// get/set THROWS. An unguarded throw here would propagate out of the entry
// click handler and abort the whole start sequence (no fade, no audio, no
// animation), hence the guarded helpers in lib/storage.
export const readMode = (): AudioMode => {
  const v = readStored(STORAGE_MODE);
  return v === "mic" || v === "time" || v === "files" ? v : "files";
};

export const writeMode = (mode: AudioMode) => {
  writeStored(STORAGE_MODE, mode);
};

export const readMuted = (): boolean => readStored(STORAGE_MUTED) === "1";

export const writeMuted = (muted: boolean) => {
  writeStored(STORAGE_MUTED, muted ? "1" : "0");
};
