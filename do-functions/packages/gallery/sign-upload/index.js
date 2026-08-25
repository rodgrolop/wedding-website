const crypto = require("crypto");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// Public endpoint. Given a content type, returns a short-lived presigned PUT
// URL so the guest's browser uploads the file DIRECTLY to the Space, into the
// private `pending/` prefix (nothing is public until it is approved).

// Only the configured site origin(s) may call this from a browser. When none is
// configured no CORS header is sent at all (never a `*` wildcard).
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const cors = (args) => {
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
  const origin = (args && args.__ow_headers && args.__ow_headers.origin) || "";
  const allowed = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0];
  if (allowed) headers["Access-Control-Allow-Origin"] = allowed;
  return headers;
};

// Extension is derived from this allowlist, never from client input: an
// attacker-chosen type such as image/svg+xml would otherwise be served from
// the CDN origin and execute script there.
const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

const s3 = new S3Client({
  region: process.env.SPACES_REGION || "us-east-1",
  endpoint: process.env.SPACES_ENDPOINT,
  forcePathStyle: false,
  credentials: {
    accessKeyId: process.env.SPACES_KEY,
    secretAccessKey: process.env.SPACES_SECRET,
  },
});

// Web functions receive JSON fields directly on args; fall back to __ow_body.
function readBody(args) {
  if (args.contentType) return args;
  if (args.__ow_body) {
    try {
      return JSON.parse(Buffer.from(args.__ow_body, "base64").toString("utf8"));
    } catch {
      try {
        return JSON.parse(args.__ow_body);
      } catch {
        return {};
      }
    }
  }
  return {};
}

exports.main = async (args) => {
  if ((args.__ow_method || "").toLowerCase() === "options") {
    return { statusCode: 204, headers: cors(args), body: "" };
  }
  const { contentType } = readBody(args);
  const safeType = String(contentType || "").toLowerCase();
  const safeExt = ALLOWED_TYPES[safeType];
  if (!safeExt) {
    return {
      statusCode: 400,
      headers: { ...cors(args), "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Solo se permiten imágenes" }),
    };
  }
  const key = `pending/${crypto.randomUUID()}.${safeExt}`;

  const cmd = new PutObjectCommand({
    Bucket: process.env.SPACES_BUCKET,
    Key: key,
    ContentType: safeType,
    ACL: "private",
  });
  const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 300 });

  return {
    statusCode: 200,
    headers: { ...cors(args), "Content-Type": "application/json" },
    body: JSON.stringify({ uploadUrl, key }),
  };
};
