/**
 * Safe, reversible database URL cutover: Cloudinary -> Cloudflare R2.
 *
 * Before modifying any row:
 *   1. Saves a complete backup of every affected (table, id, column, old_url)
 *      to `scripts/.r2-db-rollback.json` (gitignored) so `--rollback` can
 *      restore 100% of original Cloudinary URLs in one command.
 *   2. Verifies a sample of target R2 URLs return HTTP 200 (image/webp)
 *      before running the SQL transaction.
 *
 * Usage:
 *   npx tsx scripts/updateDbUrlsToR2.ts --dry-run
 *   npx tsx scripts/updateDbUrlsToR2.ts --apply
 *   npx tsx scripts/updateDbUrlsToR2.ts --rollback
 */
import 'dotenv/config'
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { Pool } from 'pg'
import { buildPgAdapterConfig } from '../src/lib/db/sslConfig'

dotenv.config({ path: '.env.local', override: true })

const BACKUP_FILE = path.join(process.cwd(), 'scripts', '.r2-db-rollback.json')
const R2_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL || 'https://pottery-media.damienteo.com'
)
  .trim()
  .replace(/\/+$/, '')

const CLOUDINARY_RE =
  /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/

function toR2Url(url: string): string {
  const match = CLOUDINARY_RE.exec(url)
  if (!match) return url
  return `${R2_BASE}/${match[1]}.webp`
}

interface BackupSnapshot {
  createdAt: string
  r2Base: string
  products: { id: number; mainImage: string | null; photos: string[] }[]
  potters: { id: number; imageUrl: string | null; photos: string[] }[]
}

async function verifySampleR2Urls(urls: string[]): Promise<void> {
  const sample = urls.slice(0, 10)
  for (const url of sample) {
    const res = await fetch(url, { method: 'HEAD' })
    if (!res.ok) {
      throw new Error(`Verification failed: ${url} returned HTTP ${res.status}`)
    }
    const ct = res.headers.get('content-type') || ''
    if (!ct.includes('image/webp')) {
      throw new Error(`Unexpected Content-Type for ${url}: ${ct}`)
    }
  }
  console.log(
    `Verified ${sample.length} sample R2 URLs return HTTP 200 (image/webp).`
  )
}

async function main() {
  const args = process.argv.slice(2)
  const apply = args.includes('--apply')
  const rollback = args.includes('--rollback')
  const dryRun = !apply && !rollback

  const pool = new Pool(
    buildPgAdapterConfig(process.env.DATABASE_URL, process.env.DATABASE_CA_CERT)
  )

  try {
    if (rollback) {
      if (!fs.existsSync(BACKUP_FILE)) {
        throw new Error(`Rollback backup not found at ${BACKUP_FILE}`)
      }
      const backup = JSON.parse(
        fs.readFileSync(BACKUP_FILE, 'utf8')
      ) as BackupSnapshot
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        for (const p of backup.products) {
          await client.query(
            'UPDATE "Product" SET "mainImage" = $1, photos = $2 WHERE id = $3',
            [p.mainImage, p.photos, p.id]
          )
        }
        for (const p of backup.potters) {
          await client.query(
            'UPDATE "Potter" SET "imageUrl" = $1, photos = $2 WHERE id = $3',
            [p.imageUrl, p.photos, p.id]
          )
        }
        await client.query('COMMIT')
        console.log(
          `Rolled back ${backup.products.length} products and ${backup.potters.length} potters to original Cloudinary URLs.`
        )
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      } finally {
        client.release()
      }
      return
    }

    const [prodRes, potterRes] = await Promise.all([
      pool.query<{ id: number; mainImage: string | null; photos: string[] }>(
        'SELECT id, "mainImage", photos FROM "Product" ORDER BY id'
      ),
      pool.query<{ id: number; imageUrl: string | null; photos: string[] }>(
        'SELECT id, "imageUrl", photos FROM "Potter" ORDER BY id'
      ),
    ])

    const prodUpdates = prodRes.rows
      .map((row) => {
        const nextMain = row.mainImage ? toR2Url(row.mainImage) : null
        const nextPhotos = (row.photos ?? []).map(toR2Url)
        const changed =
          nextMain !== row.mainImage ||
          nextPhotos.some((u, i) => u !== row.photos[i])
        return changed ? { row, nextMain, nextPhotos } : null
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))

    const potterUpdates = potterRes.rows
      .map((row) => {
        const nextImg = row.imageUrl ? toR2Url(row.imageUrl) : null
        const nextPhotos = (row.photos ?? []).map(toR2Url)
        const changed =
          nextImg !== row.imageUrl ||
          nextPhotos.some((u, i) => u !== row.photos[i])
        return changed ? { row, nextImg, nextPhotos } : null
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))

    console.log(
      `Products to update: ${prodUpdates.length} | Potters to update: ${potterUpdates.length}`
    )
    if (prodUpdates[0]) {
      console.log(
        `Sample product: ${prodUpdates[0].row.mainImage} -> ${prodUpdates[0].nextMain}`
      )
    }
    if (potterUpdates[0]) {
      console.log(
        `Sample potter:  ${potterUpdates[0].row.imageUrl} -> ${potterUpdates[0].nextImg}`
      )
    }

    if (dryRun) {
      console.log(
        'Dry run complete (no DB changes made). Pass --apply to execute.'
      )
      return
    }

    const sampleUrls = [
      ...prodUpdates
        .slice(0, 7)
        .map((u) => u.nextMain)
        .filter((x): x is string => Boolean(x)),
      ...potterUpdates
        .slice(0, 3)
        .map((u) => u.nextImg)
        .filter((x): x is string => Boolean(x)),
    ]
    await verifySampleR2Urls(sampleUrls)

    const backup: BackupSnapshot = {
      createdAt: new Date().toISOString(),
      r2Base: R2_BASE,
      products: prodUpdates.map((u) => u.row),
      potters: potterUpdates.map((u) => u.row),
    }
    fs.writeFileSync(BACKUP_FILE, JSON.stringify(backup, null, 2))
    console.log(`Saved rollback snapshot to ${BACKUP_FILE}`)

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      for (const u of prodUpdates) {
        await client.query(
          'UPDATE "Product" SET "mainImage" = $1, photos = $2 WHERE id = $3',
          [u.nextMain, u.nextPhotos, u.row.id]
        )
      }
      for (const u of potterUpdates) {
        await client.query(
          'UPDATE "Potter" SET "imageUrl" = $1, photos = $2 WHERE id = $3',
          [u.nextImg, u.nextPhotos, u.row.id]
        )
      }
      await client.query('COMMIT')
      console.log(
        `Successfully updated ${prodUpdates.length} products and ${potterUpdates.length} potters to ${R2_BASE}.`
      )
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } finally {
    await pool.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
