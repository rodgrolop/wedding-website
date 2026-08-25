const {
  S3Client,
  GetObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// Public endpoint. Called by the guest's browser right AFTER it finishes the
// presigned PUT (with the returned `key`). It runs AI moderation (Sightengine)
// on the pending object and decides:
//   - explicit/gore/weapon/offensive >= MOD_HIGH        -> auto-REJECT (-> rejected/, private)
//   - all scores < MOD_LOW and suggestive < MOD_SUGG    -> auto-APPROVE (-> approved/, public)
//   - anything in between                                -> left in pending/ for MANUAL review
// Rejected items are MOVED (not deleted) so a false positive can be recovered.

const cors = () => ({
  "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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

function readBody(args) {
  if (args.key) return args;
  if (args.__ow_body) {
    try {
      return JSON.parse(Buffer.from(args.__ow_body, "base64").toString("utf8"));
    } catch {
      try {
        return JSON.parse(args.__ow_body);
      } catch (err) {
        console.warn("moderate: unparsable request body", err);
        return {};
      }
    }
  }
  return {};
}

// Largest numeric value inside a Sightengine "classes" object.
function maxClasses(obj) {
  if (!obj || typeof obj !== "object") return 0;
  const nums = Object.values(obj).filter((n) => typeof n === "number");
  return nums.length ? Math.max(...nums) : 0;
}

// A throw out of `main` is returned by the platform as a bare 500 WITHOUT the
// CORS headers, so the browser only ever sees an opaque network error. Every
// response - including failures - goes through here instead.
function json(status, obj) {
  return {
    statusCode: status,
    headers: { ...cors(), "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  };
}

const REQUIRED_ENV = [
  "SPACES_BUCKET",
  "SPACES_ENDPOINT",
  "SPACES_KEY",
  "SPACES_SECRET",
  "CDN_BASE",
  "SIGHTENGINE_USER",
  "SIGHTENGINE_SECRET",
];

async function moveTo(bucket, key, destPrefix, publicRead) {
  const dest = key.replace(/^pending\//, destPrefix);
  await s3.send(
    new CopyObjectCommand({
      Bucket: bucket,
      CopySource: encodeURIComponent(`${bucket}/${key}`),
      Key: dest,
      ACL: publicRead ? "public-read" : "private",
      MetadataDirective: "COPY",
    }),
  );
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  return dest;
}

async function handle(args) {
  if ((args.__ow_method || "").toLowerCase() === "options") {
    return { statusCode: 204, headers: cors(), body: "" };
  }

  const { key } = readBody(args);
  if (!key || !String(key).startsWith("pending/")) {
    return json(400, { error: "key inválida" });
  }
  const bucket = process.env.SPACES_BUCKET;

  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
  if (missing.length) {
    console.error("moderate misconfigured, missing env:", missing);
    return json(200, { decision: "manual", reason: "moderation_unconfigured" });
  }

  // temporary public URL so Sightengine can fetch the private pending object
  let imageUrl;
  try {
    imageUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({ Bucket: bucket, Key: key }),
      { expiresIn: 300 },
    );
  } catch (err) {
    // The photo is uploaded; it just can't be checked -> manual queue.
    console.error(`moderate: could not presign ${key}`, err);
    return json(200, { decision: "manual", reason: "presign_error" });
  }

  const HIGH = parseFloat(process.env.MOD_HIGH || "0.8");
  const LOW = parseFloat(process.env.MOD_LOW || "0.4");
  const SUGG = parseFloat(process.env.MOD_SUGG || "0.8");

  // --- call Sightengine ---
  let data;
  try {
    const params = new URLSearchParams({
      url: imageUrl,
      models: "nudity-2.1,weapon,gore-2.0,offensive-2.0",
      api_user: process.env.SIGHTENGINE_USER,
      api_secret: process.env.SIGHTENGINE_SECRET,
    });
    const res = await fetch(
      `https://api.sightengine.com/1.0/check.json?${params.toString()}`,
    );
    if (!res.ok) {
      throw new Error(`Sightengine responded ${res.status}`);
    }
    data = await res.json();
  } catch (err) {
    // moderation service unreachable: fail safe -> leave for manual review
    console.error(`moderate: moderation call failed for ${key}`, err);
    return json(200, { decision: "manual", reason: "moderation_error" });
  }

  if (data.status !== "success") {
    // The provider payload can carry account/quota details, so it is logged
    // server-side instead of being echoed to the guest's browser.
    console.error(`moderate: moderation rejected the request for ${key}`, data);
    return json(200, { decision: "manual", reason: "moderation_failed" });
  }

  // --- extract scores (defensive across model versions) ---
  const nud = data.nudity || {};
  const explicit = Math.max(
    nud.sexual_activity || 0,
    nud.sexual_display || 0,
    nud.erotica || 0,
  );
  const suggestive = Math.max(nud.very_suggestive || 0, nud.suggestive || 0);
  const gore =
    (data.gore && (data.gore.prob ?? maxClasses(data.gore.classes))) || 0;
  const weapon =
    typeof data.weapon === "number"
      ? data.weapon
      : data.weapon
        ? maxClasses(data.weapon.classes)
        : 0;
  const offensive =
    (data.offensive &&
      (data.offensive.prob ?? maxClasses(data.offensive.classes))) ||
    0;

  const scores = { explicit, suggestive, gore, weapon, offensive };
  const worst = Math.max(explicit, gore, weapon, offensive);

  // --- 3-way decision ---
  // A failed move means the object is still in pending/, so the honest answer is
  // "manual" (the admin queue) rather than a decision that was never applied.
  if (worst >= HIGH) {
    try {
      const dest = await moveTo(bucket, key, "rejected/", false);
      return json(200, { decision: "rejected", key: dest, scores });
    } catch (err) {
      console.error(`moderate: could not move ${key} to rejected/`, err);
      return json(200, { decision: "manual", reason: "move_error", scores });
    }
  }
  if (worst < LOW && suggestive < SUGG) {
    try {
      const dest = await moveTo(bucket, key, "approved/", true);
      return json(200, {
        decision: "approved",
        key: dest,
        url: `${process.env.CDN_BASE}/${dest}`,
        scores,
      });
    } catch (err) {
      console.error(`moderate: could not move ${key} to approved/`, err);
      return json(200, { decision: "manual", reason: "move_error", scores });
    }
  }
  // gray zone -> stays in pending/ for the human queue
  return json(200, { decision: "manual", scores });
}

exports.main = async (args) => {
  try {
    return await handle(args);
  } catch (err) {
    // Anything unexpected still leaves the object in pending/, so answer
    // "manual" (with CORS headers) instead of an opaque platform 500.
    console.error("moderate failed", err);
    return json(200, { decision: "manual", reason: "internal_error" });
  }
};
