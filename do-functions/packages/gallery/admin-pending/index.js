const crypto = require("crypto");
const {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// PROTECTED endpoint (x-admin-token header). Lists EVERY photo across the
// pending/, rejected/ and approved/ prefixes with short-lived presigned GET
// URLs so you can preview and act on any of them from the admin page. Each
// item carries a `state` derived from its prefix.

// Only the configured site origin(s) may call this from a browser. When none is
// configured no CORS header is sent at all (never a `*` wildcard).
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const cors = (args) => {
  const headers = {
    "Access-Control-Allow-Methods": "GET, OPTIONS",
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

  const bucket = process.env.SPACES_BUCKET;
  const PREFIXES = [
    { prefix: "pending/", state: "pending" },
    { prefix: "rejected/", state: "rejected" },
    { prefix: "approved/", state: "approved" },
  ];

  const lists = await Promise.all(
    PREFIXES.map(async ({ prefix, state }) => {
      const out = await s3.send(
        new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: prefix,
          MaxKeys: 1000,
        }),
      );
      return Promise.all(
        (out.Contents || [])
          .filter((o) => o.Size > 0)
          .map(async (o) => ({
            key: o.Key,
            state,
            at: o.LastModified,
            url: await getSignedUrl(
              s3,
              new GetObjectCommand({ Bucket: bucket, Key: o.Key }),
              { expiresIn: 600 },
            ),
          })),
      );
    }),
  );

  // pending first, then rejected, then approved; newest first within a group
  const order = { pending: 0, rejected: 1, approved: 2 };
  const items = lists
    .flat()
    .sort(
      (a, b) =>
        order[a.state] - order[b.state] || new Date(b.at) - new Date(a.at),
    );

  return {
    statusCode: 200,
    headers: {
      ...cors(args),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    // `items` is the new shape; `pending` kept for backward compatibility
    body: JSON.stringify({ items, pending: items }),
  };
};
