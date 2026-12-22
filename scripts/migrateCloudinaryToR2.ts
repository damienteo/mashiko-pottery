/**
 * Resumable zero-transform migration script: Cloudinary -> Cloudflare R2.
 *
 * Reads all unique Cloudinary image URLs referenced by Product and Potter rows
 * in PostgreSQL, downloads each original once, runs sharp (with EXIF .rotate())
 * to pre-generate two static WebP sizes:
 *   - `<public_id>.webp`        (max width 1200px, quality 82 — detail/gallery)
 *   - `<public_id>__thumb.webp` (max width 400px,  quality 78 — cards/map pins)
 * and uploads both to Cloudflare R2 with immutable 1-year Cache-Control.
 *
 * Safe to re-run: pre-lists existing R2 keys and skips already-uploaded pairs.
 *
 * Usage:
 *   npx tsx scripts/migrateCloudinaryToR2.ts [--dry-run] [--limit N] [--concurrency N]
 */
import 'dotenv/config'
import dotenv from 'dotenv'
import sharp from 'sharp'
import { Pool } from 'pg'
import {
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { buildPgAdapterConfig } from '../src/lib/db/sslConfig'

dotenv.config({ path: '.env.local', override: true })

const CLOUDINARY_URL_RE =
  /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/

const FULL_WIDTH = 1200
const FULL_QUALITY = 82
const THUMB_WIDTH = 400
const THUMB_QUALITY = 78
const CACHE_CONTROL = 'public, max-age=31536000, immutable'

function parseArgs() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const limitIdx = args.indexOf('--limit')
  const limit = limitIdx !== -1 ? Number(args[limitIdx + 1]) : Infinity
  const concIdx = args.indexOf('--concurrency')
  const concurrency =
    concIdx !== -1 ? Math.max(1, Number(args[concIdx + 1])) : 12
  return { dryRun, limit, concurrency }
}

export function cloudinaryUrlToR2BaseKey(url: string): string | null {
  const match = CLOUDINARY_URL_RE.exec(url.trim())
  if (!match) return null
  return match[1]
}

function createR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  const bucket = process.env.R2_BUCKET_NAME
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      'Missing R2 env vars (R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)'
    )
  }
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  })
  return { client, bucket }
}

async function listExistingR2Keys(
  client: S3Client,
  bucket: string
): Promise<Set<string>> {
  const keys = new Set<string>()
  let continuationToken: string | undefined
  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
        MaxKeys: 1000,
      })
    )
    for (const obj of res.Contents ?? []) {
      if (obj.Key) keys.add(obj.Key)
    }
    continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined
  } while (continuationToken)
  return keys
}

async function fetchDbCloudinaryUrls(): Promise<string[]> {
  const cfg = buildPgAdapterConfig(
    process.env.DATABASE_URL,
    process.env.DATABASE_CA_CERT
  )
  const pool = new Pool(cfg)
  try {
    const res = await pool.query<{ u: string }>(`
      WITH all_urls AS (
        SELECT "mainImage" AS u FROM "Product" WHERE "mainImage" LIKE '%res.cloudinary.com%'
        UNION
        SELECT unnest(photos) AS u FROM "Product"
        UNION
        SELECT "imageUrl" AS u FROM "Potter" WHERE "imageUrl" LIKE '%res.cloudinary.com%'
        UNION
        SELECT unnest(photos) AS u FROM "Potter"
      )
      SELECT DISTINCT u FROM all_urls
      WHERE u LIKE '%res.cloudinary.com%'
      ORDER BY u
    `)
    return res.rows.map((r) => r.u)
  } finally {
    await pool.end()
  }
}

async function fetchWithRetry(url: string, attempts = 3): Promise<Buffer> {
  let lastErr: unknown
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`)
      }
      const arr = await res.arrayBuffer()
      return Buffer.from(arr)
    } catch (err) {
      lastErr = err
      if (i < attempts) {
        await new Promise((r) => setTimeout(r, 500 * i))
      }
    }
  }
  throw lastErr
}

async function putWebp(
  client: S3Client,
  bucket: string,
  key: string,
  body: Buffer
): Promise<void> {
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: 'image/webp',
      CacheControl: CACHE_CONTROL,
    })
  )
}

async function main() {
  const { dryRun, limit, concurrency } = parseArgs()
  const startedAt = Date.now()

  console.log('Fetching unique Cloudinary URLs from PostgreSQL...')
  const allUrls = await fetchDbCloudinaryUrls()
  const urls = Number.isFinite(limit) ? allUrls.slice(0, limit) : allUrls
  console.log(
    `Found ${allUrls.length} unique DB Cloudinary URLs (processing ${urls.length}, concurrency=${concurrency}, dryRun=${dryRun}).`
  )

  const { client, bucket } = createR2Client()
  console.log(`Listing existing keys in R2 bucket "${bucket}" for resume...`)
  const existingKeys = await listExistingR2Keys(client, bucket)
  console.log(`Existing R2 objects: ${existingKeys.size}`)

  const pending: { url: string; fullKey: string; thumbKey: string }[] = []
  let skipped = 0
  let invalid = 0

  for (const url of urls) {
    const baseKey = cloudinaryUrlToR2BaseKey(url)
    if (!baseKey) {
      invalid++
      console.warn(`Skipping unrecognized URL: ${url}`)
      continue
    }
    const fullKey = `${baseKey}.webp`
    const thumbKey = `${baseKey}__thumb.webp`
    if (existingKeys.has(fullKey) && existingKeys.has(thumbKey)) {
      skipped++
      continue
    }
    pending.push({ url, fullKey, thumbKey })
  }

  console.log(
    `To migrate: ${pending.length} | Already in R2 (skipped): ${skipped} | Invalid: ${invalid}`
  )
  if (dryRun || pending.length === 0) {
    console.log('Done (dry-run or nothing pending).')
    return
  }

  let idx = 0
  let uploaded = 0
  let uploadedBytes = 0
  const failures: { url: string; error: string }[] = []

  async function worker() {
    while (true) {
      const current = idx++
      if (current >= pending.length) break
      const item = pending[current]
      try {
        const raw = await fetchWithRetry(item.url)
        const base = sharp(raw).rotate()
        const [fullBuf, thumbBuf] = await Promise.all([
          base
            .clone()
            .resize({ width: FULL_WIDTH, withoutEnlargement: true })
            .webp({ quality: FULL_QUALITY })
            .toBuffer(),
          base
            .clone()
            .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
            .webp({ quality: THUMB_QUALITY })
            .toBuffer(),
        ])

        await Promise.all([
          existingKeys.has(item.fullKey)
            ? Promise.resolve()
            : putWebp(client, bucket, item.fullKey, fullBuf),
          existingKeys.has(item.thumbKey)
            ? Promise.resolve()
            : putWebp(client, bucket, item.thumbKey, thumbBuf),
        ])

        uploaded++
        uploadedBytes += fullBuf.length + thumbBuf.length
        if (uploaded % 100 === 0 || uploaded === pending.length) {
          const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1)
          const mb = (uploadedBytes / 1048576).toFixed(1)
          console.log(
            `[${elapsedSec}s] Uploaded ${uploaded}/${pending.length} pairs (${mb} MB), failures=${failures.length}`
          )
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        failures.push({ url: item.url, error: msg })
        console.error(`Failed ${item.url}: ${msg}`)
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()))

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1)
  const mb = (uploadedBytes / 1048576).toFixed(2)
  console.log('\n=== Migration Summary ===')
  console.log(`Elapsed:  ${elapsedSec}s`)
  console.log(`Skipped:  ${skipped}`)
  console.log(`Uploaded: ${uploaded} pairs (${uploaded * 2} files, ${mb} MB)`)
  console.log(`Failures: ${failures.length}`)
  if (failures.length > 0) {
    console.log('Failed URLs (re-run script to retry):')
    for (const f of failures.slice(0, 20)) {
      console.log(`  - ${f.url} :: ${f.error}`)
    }
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
