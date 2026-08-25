const {
  S3Client,
  CopyObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

// PROTECTED endpoint (x-admin-token header). Approves a photo from any state
// (pending/ or rejected/) by copying it to `approved/` with a public-read ACL
// (so the CDN serves it), then deleting the original. If the object is already
// under approved/ it just re-asserts the public ACL (no-op move).

const cors = () => ({
  "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
const json = (status, obj) => ({
  statusCode: status,
  headers: { ...cors(), "Content-Type": "application/json" },
  body: JSON.stringify(obj),
});

const REQUIRED_ENV = [
  "SPACES_BUCKET",
  "SPACES_ENDPOINT",
  "SPACES_KEY",
  "SPACES_SECRET",
  "CDN_BASE",
];

function authed(args) {
  const h = args.__ow_headers || {};
  return (
    process.env.ADMIN_TOKEN && h["x-admin-token"] === process.env.ADMIN_TOKEN
  );
}

function readBody(args) {
  if (args.key) return args;
  if (args.__ow_body) {
    try {
      return JSON.parse(Buffer.from(args.__ow_body, "base64").toString("utf8"));
    } catch {
      try {
        return JSON.parse(args.__ow_body);
      } catch (err) {
        console.warn("admin-approve: unparsable request body", err);
        return {};
      }
    }
  }
  return {};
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
      console.error("admin-approve misconfigured, missing env:", missing);
      return json(500, { error: "Configuración del servidor incompleta" });
    }

    const { key } = readBody(args);
    if (!key || !/^(pending|rejected|approved)\//.test(String(key))) {
      return json(400, { error: "key inválida" });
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
      // The copy already succeeded: if the cleanup delete fails the photo IS
      // approved, so report success and leave the stale original to be retried.
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch (err) {
        console.error(`admin-approve: could not delete source ${key}`, err);
      }
    }

    return json(200, {
      approved: dest,
      url: `${process.env.CDN_BASE}/${dest}`,
    });
  } catch (err) {
    console.error("admin-approve failed", err);
    return json(500, { error: "No se pudo aprobar la foto" });
  }
};
