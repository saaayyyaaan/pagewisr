import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import sharp from "sharp";

/**
 * Cloudflare R2, over the S3 API.
 *
 * Screenshots are the reason this exists: a full-page capture is several
 * megabytes of base64 and a Mongo document caps at 16MB, so the images live
 * here and the database keeps only their keys.
 *
 * The bucket stays private. Images are served back through /api/shot, so
 * there is no public bucket to secure and no signed-URL expiry to manage.
 */

const endpoint = process.env.R2_ENDPOINT;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const R2_BUCKET = process.env.R2_BUCKET || "pagewisr";

/** R2 is optional: without it, scans are still stored, just without pictures. */
export const r2Configured = Boolean(endpoint && accessKeyId && secretAccessKey);

let client: S3Client | null = null;

function s3(): S3Client {
  if (!r2Configured) throw new Error("R2 is not configured.");
  client ??= new S3Client({
    /* R2 ignores the region but the SDK insists on one. */
    region: "auto",
    endpoint,
    credentials: { accessKeyId: accessKeyId!, secretAccessKey: secretAccessKey! },
  });
  return client;
}

/** Splits a data URL into its media type and raw bytes. */
function decodeDataUrl(dataUrl: string) {
  const match = /^data:([^;,]+);base64,([\s\S]*)$/.exec(dataUrl);
  if (!match) return null;
  return {
    contentType: match[1],
    body: Buffer.from(match[2], "base64"),
  };
}

/**
 * Stores one screenshot as WebP and returns its key.
 *
 * The browser can only emit PNG or JPEG, so the conversion happens here.
 * These are full-page captures — often 10,000px tall — and WebP typically
 * lands 25-35% smaller than the equivalent JPEG at the same quality, which is
 * the difference between a cheap bucket and an expensive one.
 *
 * A failed upload never fails the scan: losing a picture is a far smaller
 * loss than losing the whole report.
 */
export async function putScreenshot(
  dataUrl: string | null | undefined,
  key: string,
): Promise<string | null> {
  if (!dataUrl || !r2Configured) return null;
  const decoded = decodeDataUrl(dataUrl);
  if (!decoded) return null;

  try {
    const webp = await sharp(decoded.body)
      /* A very tall capture can exceed libvips' default pixel ceiling. */
      .webp({ quality: 78, effort: 4 })
      .toBuffer();

    await s3().send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: key,
        Body: webp,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    return key;
  } catch (error) {
    console.error("[r2] upload failed", key, error);
    return null;
  }
}

/** Reads an object back for the /api/shot proxy. */
export async function getObject(key: string) {
  const res = await s3().send(
    new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }),
  );
  return {
    body: res.Body as ReadableStream | null,
    contentType: res.ContentType ?? "image/jpeg",
    contentLength: res.ContentLength,
  };
}

export async function deleteObject(key: string) {
  if (!r2Configured) return;
  try {
    await s3().send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
  } catch (error) {
    console.error("[r2] delete failed", key, error);
  }
}

/** Where a stored screenshot is served from. */
export const shotUrl = (key: string | null | undefined) =>
  key ? `/api/shot/${key}` : null;
