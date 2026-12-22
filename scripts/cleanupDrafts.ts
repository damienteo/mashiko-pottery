import 'dotenv/config'
import dotenv from 'dotenv'
import { deleteR2Prefix } from '../src/lib/r2/client'

dotenv.config({ path: '.env.local', override: true })

// TODO: Before deleting drafts, verify none are referenced by any active
// potter or product row in PostgreSQL.

async function cleanupDrafts() {
  const deleted = await deleteR2Prefix('drafts/')
  console.log(`Deleted ${deleted} draft R2 objects under drafts/`)
}

cleanupDrafts().catch((err) => {
  console.error(err)
  process.exit(1)
})
