// Runs before every Vercel build, so a new database needs no manual setup.
import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!url) {
  console.warn('No DATABASE_URL: skipping the leads table. Connect Neon in Vercel > Storage, then redeploy.')
} else {
  await neon(url).query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  console.log('leads table ready')
}
