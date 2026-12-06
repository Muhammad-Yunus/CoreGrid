import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import crypto from 'crypto';

let s3ClientInstance: S3Client | null = null;
let bucketEnsured = false;

function cleanEnv(val: string | undefined): string {
  const trimmed = (val ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function isRustFsConfigured(): boolean {
  return Boolean(
    cleanEnv(process.env.RUSTFS_ENDPOINT) &&
      cleanEnv(process.env.RUSTFS_BUCKET) &&
      cleanEnv(process.env.RUSTFS_ACCESS_KEY) &&
      cleanEnv(process.env.RUSTFS_SECRET_KEY)
  );
}

export function getRustFsBucket(): string {
  return cleanEnv(process.env.RUSTFS_BUCKET) || 'coregrid';
}

function getS3Client(): S3Client {
  if (!isRustFsConfigured()) {
    throw new Error('RustFS object storage environment variables are not configured.');
  }
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      endpoint: cleanEnv(process.env.RUSTFS_ENDPOINT),
      region: cleanEnv(process.env.RUSTFS_REGION) || 'us-east-1',
      forcePathStyle: true,
      credentials: {
        accessKeyId: cleanEnv(process.env.RUSTFS_ACCESS_KEY),
        secretAccessKey: cleanEnv(process.env.RUSTFS_SECRET_KEY),
      },
    });
  }
  return s3ClientInstance;
}

function sanitizeSegment(raw: string, fallback = 'item'): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.slice(0, 80) || fallback;
}

export function isValidObjectKey(objectKey: string): boolean {
  if (!objectKey || objectKey.length > 512) return false;
  if (objectKey.includes('..') || objectKey.includes('\\') || objectKey.includes('\0')) return false;
  if (objectKey.includes('//')) return false;
  return /^workspaces\/[a-zA-Z0-9._/-]+$/.test(objectKey);
}

async function ensureBucketExists(): Promise<void> {
  if (bucketEnsured) return;
  const client = getS3Client();
  const bucket = getRustFsBucket();
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    bucketEnsured = true;
  } catch (err: unknown) {
    const status = (err as { $metadata?: { httpStatusCode?: number }; name?: string })?.$metadata?.httpStatusCode;
    const name = (err as { name?: string })?.name;
    if (status === 404 || name === 'NotFound' || name === 'NoSuchBucket') {
      await client.send(new CreateBucketCommand({ Bucket: bucket }));
      bucketEnsured = true;
    } else {
      throw new Error(`Unable to access RustFS bucket "${bucket}"`, { cause: err });
    }
  }
}

export async function uploadBinaryToRustFs(params: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  workspaceId: string;
  collectionId: string;
  fieldName: string;
}) {
  try {
    await ensureBucketExists();
    const client = getS3Client();
    const bucket = getRustFsBucket();

    const safeWs = sanitizeSegment(params.workspaceId, 'workspace');
    const safeCol = sanitizeSegment(params.collectionId, 'collection');
    const safeField = sanitizeSegment(params.fieldName, 'binary');
    const safeFile = sanitizeSegment(params.fileName, 'file.bin');
    const uniquePart = `${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
    const objectKey = `workspaces/${safeWs}/${safeCol}/${safeField}/${uniquePart}_${safeFile}`;

    const putRes = await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: params.buffer,
        ContentType: params.mimeType || 'application/octet-stream',
        Metadata: {
          workspace: safeWs,
          collection: safeCol,
          field: safeField,
        },
      })
    );

    return {
      objectKey,
      bucket,
      fileName: params.fileName,
      mimeType: params.mimeType || 'application/octet-stream',
      sizeBytes: params.buffer.length,
      etag: putRes.ETag?.replace(/"/g, '') ?? null,
      uploadedAt: new Date().toISOString(),
    };
  } catch (err) {
    throw new Error('Failed to upload binary object to RustFS', { cause: err });
  }
}

export async function downloadBinaryFromRustFs(objectKey: string) {
  if (!isValidObjectKey(objectKey)) {
    throw new Error('Invalid binary object key.');
  }
  try {
    const client = getS3Client();
    const bucket = getRustFsBucket();
    const res = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: objectKey,
      })
    );
    return res;
  } catch (err) {
    throw new Error(`Failed to fetch binary object "${objectKey}" from RustFS`, { cause: err });
  }
}

export async function deleteBinaryFromRustFs(objectKey: string) {
  if (!isValidObjectKey(objectKey)) {
    throw new Error('Invalid binary object key.');
  }
  try {
    const client = getS3Client();
    const bucket = getRustFsBucket();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: objectKey,
      })
    );
  } catch (err) {
    throw new Error(`Failed to delete binary object "${objectKey}" from RustFS`, { cause: err });
  }
}
