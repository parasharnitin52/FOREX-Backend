import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, ListBucketsCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import dotenv from "dotenv";

dotenv.config({ path: "../.env.user" });

// const s3 = new S3Client({ region: process.env.AWS_REGION }); //old
export const s3 = new S3Client({
  endpoint: process.env.VULTR_ENDPOINT, // Vultr endpoint
  region: "us-east-1", // required but ignored by Vultr
  credentials: {
    accessKeyId: process.env.VULTR_ACCESS_KEY,
    secretAccessKey: process.env.VULTR_SECRET_KEY,
  },
  forcePathStyle: true, // 🔴 VERY IMPORTANT for Vultr
});
// const BUCKET = process.env.S3_BUCKET_NAME;//old
export const BUCKET = process.env.VULTR_BUCKET_NAME; 

export async function generatePresignedUrl(userId) {

  
const prefix= "public/profile/";
const contentType = "image/jpeg"; 
const ext = contentType.split("/")[1] || "jpg";
const key = `${prefix}${userId}.${ext}`;

  const cmd = new PutObjectCommand({
    Bucket:      BUCKET,
    Key:         key,
    ACL: "public-read",
    ContentType: contentType,
  });
  const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 300 });

  const signedUrl = await getSignedDownloadUrl(key);
    
    // convert string → URL object
    const urlObj = new URL(signedUrl);
    
    const bucketPrefix = `/${process.env.VULTR_BUCKET_NAME}`;
    
    const pathWithoutBucket = urlObj.pathname.startsWith(bucketPrefix)
      ? urlObj.pathname.replace(bucketPrefix, "")
      : urlObj.pathname;
    
    const ac_path = `${pathWithoutBucket}${urlObj.search}`;
  
  return { uploadUrl, s3Key: ac_path };
}

export async function getSignedDownloadUrl(s3Key, expiresIn = 3600) {
  const cmd = new GetObjectCommand({ Bucket: BUCKET, Key: s3Key });
  return getSignedUrl(s3, cmd, { expiresIn });
}

export async function ensureObjectExists(s3Key) {

  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: s3Key }));
    return true;
  } catch (err) {
    if (err.name === "NotFound" || err.$metadata?.httpStatusCode === 404) {
      return false;
    }
    throw err;
  }
}