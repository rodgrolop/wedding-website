const { S3Client, ListObjectsV2Command } = require("@aws-sdk/client-s3");

// Public endpoint. Lists the APPROVED photos (served publicly via the CDN) so
// the gallery can poll it. Pending photos are never returned here.

const cors = () => ({
  "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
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
  "CDN_BASE",
];

exports.main = async (args) => {
  try {
    if ((args.__ow_method || "").toLowerCase() === "options") {
      return { statusCode: 204, headers: cors(), body: "" };
    }

    const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
    if (missing.length) {
      // Without CDN_BASE every url would be "undefined/...": fail loudly rather
      // than serving a list of broken images.
      console.error("photos misconfigured, missing env:", missing);
      return json(500, { error: "Configuración del servidor incompleta" });
    }

    const base = process.env.CDN_BASE;
    const out = await s3.send(
      new ListObjectsV2Command({
        Bucket: process.env.SPACES_BUCKET,
        Prefix: "approved/",
        MaxKeys: 1000,
      }),
    );
    const photos = (out.Contents || [])
      .filter((o) => o.Size > 0)
      .map((o) => ({
        key: o.Key,
        url: `${base}/${o.Key}`,
        at: o.LastModified,
      }))
      .sort((a, b) => new Date(b.at) - new Date(a.at));

    return json(200, { photos }, { "Cache-Control": "no-store" });
  } catch (err) {
    console.error("photos failed", err);
    return json(500, { error: "No se pudo listar las fotos" });
  }
};
