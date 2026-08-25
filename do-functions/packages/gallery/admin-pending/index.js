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

const cors = () => ({
  "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-token",
});

const s3 = new S3Client({
  region: process.env.SPACES_REGION || "us-east-1",
  endpoint: process.env.SPACES_ENDPOINT,
  forcePathStyle: false,
  credentials: {
    accessKeyId: process.env.SPACES_KEY,
    secretAccessKey: process.env.SPACES_SECRET,
  },
});

// A throw out of `main` is returned by the platform as a bare 500 WITHOUT the
// CORS headers, so the browser only ever sees an opaque network error. Every
// response - including failures - goes through here instead.
const json = (status, obj, extraHeaders = {}) => ({
  statusCode: status,
  headers: { ...cors(), "Content-Type": "application/json", ...extraHeaders },
  body: JSON.stringify(obj),
});

const REQUIRED_ENV = [
  "SPACES_BUCKET",
  "SPACES_ENDPOINT",
  "SPACES_KEY",
  "SPACES_SECRET",
];

function authed(args) {
  const h = args.__ow_headers || {};
  return (
    process.env.ADMIN_TOKEN && h["x-admin-token"] === process.env.ADMIN_TOKEN
  );
}

exports.main = async (args) => {
  try {
    if ((args.__ow_method || "").toLowerCase() === "options") {
      return { statusCode: 204, headers: cors(), body: "" };
    }
    if (!authed(args)) {
      return json(401, { error: "No autorizado" });
    }

    const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
    if (missing.length) {
      console.error("admin-pending misconfigured, missing env:", missing);
      return json(500, { error: "Configuración del servidor incompleta" });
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

    // `items` is the new shape; `pending` kept for backward compatibility
    return json(
      200,
      { items, pending: items },
      { "Cache-Control": "no-store" },
    );
  } catch (err) {
    console.error("admin-pending failed", err);
    return json(500, { error: "No se pudo listar las fotos" });
  }
};
