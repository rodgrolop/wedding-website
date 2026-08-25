const { S3Client, DeleteObjectCommand } = require("@aws-sdk/client-s3");

// PROTECTED endpoint (x-admin-token header). Removes a photo from any state
// (pending/, rejected/ or approved/) by deleting it permanently. Used both to
// reject pending photos and to retire an already-approved one from the gallery.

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
        console.warn("admin-reject: unparsable request body", err);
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
      console.error("admin-reject misconfigured, missing env:", missing);
      return json(500, { error: "Configuración del servidor incompleta" });
    }

    const { key } = readBody(args);
    if (!key || !/^(pending|rejected|approved)\//.test(String(key))) {
      return json(400, { error: "key inválida" });
    }
    await s3.send(
      new DeleteObjectCommand({ Bucket: process.env.SPACES_BUCKET, Key: key }),
    );

    return json(200, { rejected: key });
  } catch (err) {
    console.error("admin-reject failed", err);
    return json(500, { error: "No se pudo eliminar la foto" });
  }
};
