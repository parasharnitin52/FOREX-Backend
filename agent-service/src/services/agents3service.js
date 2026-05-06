// import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, ListBucketsCommand } from "@aws-sdk/client-s3";
// import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
// import dotenv from "dotenv";
// import { Buffer } from "buffer";
// dotenv.config();


// // export const s3 = new S3Client({ region: process.env.AWS_REGION }); // old 
// export const s3 = new S3Client({
//   endpoint: process.env.VULTR_ENDPOINT, // Vultr endpoint
//   region: "us-east-1", // required but ignored by Vultr
//   credentials: {
//     accessKeyId: process.env.VULTR_ACCESS_KEY,
//     secretAccessKey: process.env.VULTR_SECRET_KEY,
//   },
//   forcePathStyle: true, // 🔴 VERY IMPORTANT for Vultr
// });

// export const BUCKET = process.env.VULTR_BUCKET_NAME;  

// export const PREFIX_MAP = {
//   cancelled_cheque: "agents/business_profile/cancelled_cheque/",
//   passbook: "agents/business_profile/passbook/",
//   pan_certificate: "agents/kyc/pan_certificate/",
//   gst_certificate: "agents/kyc/gst_certificate/",
//   business_license: "agents/kyc/business_license/",
//   agreement: "agents/kyc/agreement/",
// };

// const allowedImageExt = ["jpg", "jpeg", "png"]; // ✅ only images now

// export async function generatePresignedUrl(documentType, agentId, fileName) {
//   const ext = fileName.split(".").pop().toLowerCase();
//   if (!allowedImageExt.includes(ext)) {
//     throw new Error("Only JPG, JPEG, and PNG are allowed");
//   }

//   const key = `${PREFIX_MAP[documentType]}${agentId}/${fileName}`;

//   const contentType = `image/${ext === "jpg" ? "jpeg" : ext}`;

//   const cmd = new PutObjectCommand({
//     Bucket: BUCKET,
//     Key: key,
//     ACL: "public-read",
//     ContentType: contentType,
//   });

//   const result = await s3.send(new ListBucketsCommand());
//   const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 3600 });
// const signedUrl = await getSignedDownloadUrl(key);

// // convert string → URL object
// const urlObj = new URL(signedUrl);

// const bucketPrefix = `/${process.env.VULTR_BUCKET_NAME}`;

// const pathWithoutBucket = urlObj.pathname.startsWith(bucketPrefix)
//   ? urlObj.pathname.replace(bucketPrefix, "")
//   : urlObj.pathname;

// const ac_path = `${pathWithoutBucket}${urlObj.search}`;
//   return { uploadUrl, s3Key: ac_path };

// }

// export async function getSignedDownloadUrl(s3Key, expiresIn = 3600) {
//   const cmd = new GetObjectCommand({ Bucket: BUCKET, Key: s3Key });
//   return getSignedUrl(s3, cmd, { expiresIn });
// }

// export async function ensureObjectExists(s3Key) {
//   try {
//     await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: s3Key }));
//     return true;
//   } catch (err) {
//     if (err.name === "NotFound" || err.$metadata?.httpStatusCode === 404) return false;
//     throw err;
//   }
// }

// export async function getS3FileBase64(s3Key) {
//   try {
//     const command = new GetObjectCommand({ Bucket: BUCKET, Key: s3Key });
//     const data = await s3.send(command);

//     const chunks = [];
//     for await (let chunk of data.Body) chunks.push(chunk);
//     return Buffer.concat(chunks).toString("base64");
//   } catch (err) {
//     console.error("Error fetching S3 file:", err.message);
//     throw new Error("Failed to fetch file from S3");
//   }
// }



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
  cancelled_cheque: "agents/business_profile/cancelled_cheque/",
  passbook: "agents/business_profile/passbook/",
  pan_certificate: "agents/kyc/pan_certificate/",
  gst_certificate: "agents/kyc/gst_certificate/",
  business_license: "agents/kyc/business_license/",
  agreement: "agents/kyc/agreement/",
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
