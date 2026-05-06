import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import dotenv from "dotenv";
dotenv.config();

// ✅ Vultr S3-compatible client
export const s3 = new S3Client({
  endpoint: process.env.VULTR_ENDPOINT || "https://del1.vultrobjects.com",
  region: "us-east-1",
  credentials: {
    accessKeyId: process.env.VULTR_ACCESS_KEY || "94EPAPLVWWDHW39S2FQO",
    secretAccessKey: process.env.VULTR_SECRET_KEY || "Afs5FXYWFgxVOtL8YtCNdfZfb40a8t93bAXgFmhW",
  },
  forcePathStyle: true,
});

export const BUCKET = process.env.VULTR_BUCKET_NAME || "ggs-forex-bucket";
export const VULTR_PUBLIC_BASE_URL = `https://${BUCKET}.del1.vultrobjects.com`;

// Document type prefixes
export const PREFIX_MAP = {
  passport_first: "bookings/passport_first/",
  passport_last: "bookings/passport_last/",
  ticket: "bookings/ticket/",
  pan: "bookings/pan/",
  visa: "bookings/visa/",
  currency_declaration: "bookings/currency_declaration/",
  cheque: "bookings/cheque/",
  passbook: "bookings/passbook/", 
};

// ---------------------------------------------------------------------------
// HELPER: extract the raw S3 key from either a full URL or a bare key string
// ---------------------------------------------------------------------------
function extractKey(s3KeyOrUrl) {
  if (s3KeyOrUrl.startsWith("http")) {
    const url = new URL(s3KeyOrUrl);
    if (url.hostname.startsWith(BUCKET)) {
      return url.pathname.substring(1);
    }
    return url.pathname.substring(1).replace(`${BUCKET}/`, "");
  }
  return s3KeyOrUrl;
}

// ---------------------------------------------------------------------------
// generatePresignedUrl  –  upload
// ---------------------------------------------------------------------------
export async function generatePresignedUrl(documentType, userId, fileName, contentType = "application/pdf") {
  try {
    if (!PREFIX_MAP[documentType]) {
      throw new Error(`Invalid document type: ${documentType}`);
    }

    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const key = `${PREFIX_MAP[documentType]}${userId}/${Date.now()}_${sanitizedFileName}`;

    const uploadCommand = new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(s3, uploadCommand, { expiresIn: 300 });

    console.log(`✅ Generated upload URL for ${documentType}: key=${key}`);

    return {
      uploadUrl,
      s3Key: key,
    };
  } catch (error) {
    console.error("❌ Error generating presigned URL:", error);
    throw new Error(`Failed to generate upload URL: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// getSignedDownloadUrl  –  single file download
// ---------------------------------------------------------------------------
export async function getSignedDownloadUrl(s3Key, expiresIn = 3600) {
  try {
    const key = extractKey(s3Key);

    const command = new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
    });

    const signedUrl = await getSignedUrl(s3, command, { expiresIn });

    console.log(`✅ Download URL generated for: ${key}  (expires in ${expiresIn}s)`);
    return signedUrl;
  } catch (error) {
    console.error("❌ Error generating download URL:", error);
    throw new Error(`Failed to generate download URL: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// getBulkDownloadUrls  –  batch download
// ---------------------------------------------------------------------------
export async function getBulkDownloadUrls(items, expiresIn = 3600) {
  const results = await Promise.allSettled(
    items.map(async (item) => {
      const downloadUrl = await getSignedDownloadUrl(item.s3Key, expiresIn);
      return { id: item.id, s3Key: item.s3Key, downloadUrl };
    })
  );

  return results.map((result, i) => {
    if (result.status === "fulfilled") return result.value;
    console.error(`❌ Failed for item ${items[i].id}:`, result.reason);
    return { id: items[i].id, s3Key: items[i].s3Key, downloadUrl: null, error: result.reason.message };
  });
}

// ---------------------------------------------------------------------------
// ensureObjectExists  –  utility
// ---------------------------------------------------------------------------
export async function ensureObjectExists(s3Key) {
  try {
    const key = extractKey(s3Key);
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    console.log(`✅ Object exists: ${key}`);
    return true;
  } catch (error) {
    if (error.name === "NotFound" || error.$metadata?.httpStatusCode === 404) {
      console.warn(`⚠️ Object not found: ${s3Key}`);
      return false;
    }
    console.error("❌ Error checking object existence:", error);
    throw error;
  }
}

// ---------------------------------------------------------------------------
// deleteObject  –  utility
// ---------------------------------------------------------------------------
export async function deleteObject(s3Key) {
  try {
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const key = extractKey(s3Key);
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
    console.log(`✅ Deleted object: ${key}`);
    return true;
  } catch (error) {
    console.error("❌ Error deleting object:", error);
    throw new Error(`Failed to delete object: ${error.message}`);
  }
}