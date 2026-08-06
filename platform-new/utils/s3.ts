import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const MAX_S3_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;

const s3Client = new S3Client({
  region: process.env.AWS_REGION as string,
});
const bucket = process.env.AWS_S3_BUCKET as string;
const uploadUrlExpires = Number(process.env.AWS_S3_UPLOAD_URL_EXPIRES);
const downloadUrlExpires = Number(process.env.AWS_S3_DOWNLOAD_URL_EXPIRES);
const publicBaseUrl = process.env.AWS_S3_PUBLIC_BASE_URL;

// Upload Presigned URL
export const createUploadPresignedUrl = async (
  key: string,
  contentType?: string,
  fileSize?: number,
) => {
  if (fileSize != null) {
    if (!Number.isInteger(fileSize) || fileSize < 0) {
      throw new Error('Upload file size must be a valid non-negative integer');
    }

    if (fileSize > MAX_S3_UPLOAD_SIZE_BYTES) {
      throw new Error('Upload file size cannot exceed 10 MB');
    }
  }

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType || undefined,
  });

  return getSignedUrl(s3Client, command, {
    expiresIn: uploadUrlExpires,
  });
};

export const uploadS3Object = async (
  key: string,
  body: Buffer | Uint8Array | string,
  contentType?: string
) => {
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType || undefined,
  });

  await s3Client.send(command);
};

const normalizeResponseContentType = (contentType?: string) => {
  if (!contentType || typeof contentType !== 'string') {
    return undefined;
  }

  const normalized = contentType.split(';')[0]?.trim();
  return normalized || undefined;
};

// Download Presigned URL
export const createDownloadPresignedUrl = async (key: string, contentType?: string, disposition?: string) => {
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ResponseContentType: normalizeResponseContentType(contentType),
    ResponseContentDisposition: disposition || undefined,
  });

  return getSignedUrl(s3Client, command, {
    expiresIn: downloadUrlExpires,
  });
};

export const createPublicUrl = (key: string) => {
  const trimmedKey = String(key || '').replace(/^\/+/, '');
  if (!trimmedKey) {
    return '';
  }

  if (publicBaseUrl) {
    return `${publicBaseUrl.replace(/\/+$/, '')}/${trimmedKey}`;
  }

  if (bucket && process.env.AWS_REGION) {
    return `https://${bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${trimmedKey}`;
  }

  return '';
};

export const deleteS3Object = async (key: string) => {
  const command = new DeleteObjectCommand({
    Bucket: bucket,
    Key: key,
  });

  await s3Client.send(command);
};
