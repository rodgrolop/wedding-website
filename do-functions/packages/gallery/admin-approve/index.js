const crypto = require("crypto");
const {
  S3Client,
  CopyObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

// PROTECTED endpoint (x-admin-token header). Approves a photo from any state
// (pending/ or rejected/) by copying it to `approved/` with a public-read ACL
// (so the CDN serves it), then deleting the original. If the object is already
// under approved/ it just re-asserts the public ACL (no-op move).

// Only the configured site origin(s) may call this from a browser. When none is
// configured no CORS header is sent at all (never a `*` wildcard).
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const cors = (args) => {
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-admin-token",
    Vary: "Origin",
  };
  const origin = (args && args.__ow_headers && args.__ow_headers.origin) || "";
  const allowed = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0];
  if (allowed) headers["Access-Control-Allow-Origin"] = allowed;
  return headers;
};

// Exactly the shape sign-upload mints, under one of the three known prefixes.
// Prevents this endpoint from being used to touch arbitrary objects.
const KEY_RE =
  /^(pending|rejected|approved)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{1,5}$/;

const s3 = new S3Client({
  region: process.env.SPACES_REGION || "us-east-1",
  endpoint: process.env.SPACES_ENDPOINT,
  forcePathStyle: false,
  credentials: {
    accessKeyId: process.env.SPACES_KEY,
    secretAccessKey: process.env.SPACES_SECRET,
  },
});

// Constant-time comparison so the token cannot be recovered byte by byte from
// response timings, and a short/placeholder token is treated as "unconfigured".
function authed(args) {
  const expected = process.env.ADMIN_TOKEN || "";
  if (expected.length < 24) return false;
  const got = Buffer.from(
    String((args.__ow_headers || {})["x-admin-token"] || ""),
  );
  const want = Buffer.from(expected);
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function readBody(args) {
  if (args.key) return args;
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
  if (!authed(args)) {
    return {
      statusCode: 401,
      headers: { ...cors(args), "Content-Type": "application/json" },
      body: JSON.stringify({ error: "No autorizado" }),
    };
  }

  const { key } = readBody(args);
  if (!key || !KEY_RE.test(String(key))) {
    return {
      statusCode: 400,
      headers: { ...cors(args), "Content-Type": "application/json" },
      body: JSON.stringify({ error: "key inválida" }),
    };
  }
  const bucket = process.env.SPACES_BUCKET;
  const dest = key.replace(/^(pending|rejected|approved)\//, "approved/");

  await s3.send(
    new CopyObjectCommand({
      Bucket: bucket,
      CopySource: encodeURIComponent(`${bucket}/${key}`),
      Key: dest,
      ACL: "public-read",
      MetadataDirective: "COPY",
    }),
  );
  if (dest !== key) {
    await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  return {
    statusCode: 200,
    headers: { ...cors(args), "Content-Type": "application/json" },
    body: JSON.stringify({
      approved: dest,
      url: `${process.env.CDN_BASE}/${dest}`,
    }),
  };
};
