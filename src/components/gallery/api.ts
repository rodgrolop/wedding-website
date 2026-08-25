// Shared API base for the guest-photos feature. Same-origin `/api` in
// production (App Platform ingress). Override for local dev with VITE_GALLERY_API.
const env = import.meta.env as Record<string, string | undefined>;
export const API_BASE = env.VITE_GALLERY_API || "/api";

export type PhotoState = "pending" | "rejected" | "approved";

export type Photo = {
  key: string;
  url: string;
  at: string;
  state?: PhotoState;
};

export type ModerationDecision = "approved" | "rejected" | "manual";

const newestFirst = (a: Photo, b: Photo) =>
  new Date(b.at).getTime() - new Date(a.at).getTime();

/** POSTs a JSON body to a gallery function and parses its JSON response. */
async function postJson<T>(
  path: string,
  body: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  const res = await fetch(`${API_BASE}/gallery/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(path);
  return (await res.json()) as T;
}

/** All approved photos, newest first. */
export async function fetchPhotos(): Promise<Photo[]> {
  const res = await fetch(`${API_BASE}/gallery/photos`);
  const data = await res.json();
  const list: Photo[] = Array.isArray(data.photos) ? data.photos : [];
  // the API already sorts; re-sorted here so callers can rely on the order
  return list.sort(newestFirst);
}

/** Presigned PUT for a direct browser upload into the private pending/ prefix. */
export function signUpload(contentType: string, ext: string) {
  return postJson<{ uploadUrl: string; key: string }>("sign-upload", {
    contentType,
    ext,
  });
}

/** Runs AI moderation on a just-uploaded pending object. */
export async function moderatePhoto(key: string): Promise<ModerationDecision> {
  const res = await fetch(`${API_BASE}/gallery/moderate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key }),
  });
  const data = await res.json().catch(() => ({}));
  return data.decision === "approved" || data.decision === "rejected"
    ? data.decision
    : "manual";
}

/** Thrown when the admin token is rejected by a protected endpoint. */
export class UnauthorizedError extends Error {}

/** Every photo (pending, rejected and approved) for the moderation queue. */
export async function fetchAdminPhotos(token: string): Promise<Photo[]> {
  const res = await fetch(`${API_BASE}/gallery/admin-pending`, {
    headers: { "x-admin-token": token },
  });
  if (res.status === 401) throw new UnauthorizedError();
  const data = await res.json();
  // `items` is the current shape; `pending` kept for backward compatibility
  if (Array.isArray(data.items)) return data.items;
  return Array.isArray(data.pending) ? data.pending : [];
}

/** Approves or rejects a photo as the admin. */
export function resolvePhoto(
  token: string,
  key: string,
  action: "approve" | "reject",
) {
  return postJson<unknown>(`admin-${action}`, { key }, { "x-admin-token": token });
}
