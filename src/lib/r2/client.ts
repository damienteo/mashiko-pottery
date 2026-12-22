import sharp from 'sharp'
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'

export const R2_FULL_WIDTH = 1200
export const R2_FULL_QUALITY = 82
export const R2_THUMB_WIDTH = 400
export const R2_THUMB_QUALITY = 78
export const R2_CACHE_CONTROL = 'public, max-age=31536000, immutable'

let cachedClient: S3Client | null = null

export function getR2Bucket(): string {
  const bucket = process.env.R2_BUCKET_NAME?.trim()
  if (!bucket) {
    throw new Error('R2_BUCKET_NAME is not configured')
  }
  return bucket
}

export function getR2PublicBaseUrl(): string {
  const base = (
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
    'https://pottery-media.damienteo.com'
  )
    .trim()
    .replace(/\/+$/, '')
  return base
}

export function getR2Client(): S3Client {
  if (cachedClient) return cachedClient
  const accountId = process.env.R2_ACCOUNT_ID?.trim()
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim()

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Missing R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)'
    )
  }

  cachedClient = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  })
  return cachedClient
}

/**
 * Generates static full (max 1200px) and thumbnail (max 400px) WebP variants
 * with EXIF auto-orientation and uploads both to Cloudflare R2.
 */
export async function uploadImageVariantsToR2(
  input: Buffer,
  baseKey: string
): Promise<{ url: string; thumbUrl: string; key: string }> {
  const normalizedBase = baseKey
    .replace(/^\/+/, '')
    .replace(/\.(jpg|jpeg|png|webp|heic|heif)$/i, '')
  const fullKey = `${normalizedBase}.webp`
  const thumbKey = `${normalizedBase}__thumb.webp`

  const pipeline = sharp(input).rotate()
  const [fullBuf, thumbBuf] = await Promise.all([
    pipeline
      .clone()
      .resize({ width: R2_FULL_WIDTH, withoutEnlargement: true })
      .webp({ quality: R2_FULL_QUALITY })
      .toBuffer(),
    pipeline
      .clone()
      .resize({ width: R2_THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: R2_THUMB_QUALITY })
      .toBuffer(),
  ])

  const client = getR2Client()
  const bucket = getR2Bucket()

  await Promise.all([
    client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: fullKey,
        Body: fullBuf,
        ContentType: 'image/webp',
        CacheControl: R2_CACHE_CONTROL,
      })
    ),
    client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: thumbKey,
        Body: thumbBuf,
        ContentType: 'image/webp',
        CacheControl: R2_CACHE_CONTROL,
      })
    ),
  ])

  const baseUrl = getR2PublicBaseUrl()
  return {
    url: `${baseUrl}/${fullKey}`,
    thumbUrl: `${baseUrl}/${thumbKey}`,
    key: normalizedBase,
  }
}

/**
 * Moves a draft R2 image pair (`<from>.webp` + `<from>__thumb.webp`) to a
 * finalized key (`<to>.webp` + `<to>__thumb.webp`) and deletes the old draft
 * objects. Returns the new public full-size URL.
 */
export async function moveR2ImagePair(
  fromBaseKey: string,
  toBaseKey: string
): Promise<string> {
  const client = getR2Client()
  const bucket = getR2Bucket()
  const pairs: [string, string][] = [
    [`${fromBaseKey}.webp`, `${toBaseKey}.webp`],
    [`${fromBaseKey}__thumb.webp`, `${toBaseKey}__thumb.webp`],
  ]

  for (const [srcKey, dstKey] of pairs) {
    await client.send(
      new CopyObjectCommand({
        Bucket: bucket,
        CopySource: `${bucket}/${srcKey}`,
        Key: dstKey,
        ContentType: 'image/webp',
        CacheControl: R2_CACHE_CONTROL,
        MetadataDirective: 'REPLACE',
      })
    )
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: srcKey,
      })
    )
  }

  return `${getR2PublicBaseUrl()}/${toBaseKey}.webp`
}

/**
 * Deletes all objects under a prefix (e.g. `drafts/`) from R2.
 */
export async function deleteR2Prefix(prefix: string): Promise<number> {
  const client = getR2Client()
  const bucket = getR2Bucket()
  let deleted = 0
  let continuationToken: string | undefined

  do {
    const listed = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
        MaxKeys: 1000,
      })
    )
    const keys = (listed.Contents ?? [])
      .map((item) => item.Key)
      .filter((k): k is string => Boolean(k))
    if (keys.length > 0) {
      await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: keys.map((Key) => ({ Key })) },
        })
      )
      deleted += keys.length
    }
    continuationToken = listed.IsTruncated
      ? listed.NextContinuationToken
      : undefined
  } while (continuationToken)

  return deleted
}
