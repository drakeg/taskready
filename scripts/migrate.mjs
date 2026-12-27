// Runs before every Vercel build, so a new database needs no manual setup.
import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!url) {
  console.warn('No DATABASE_URL: skipping tables. Connect Neon in Vercel > Storage, then redeploy.')
} else {
  const sql = neon(url)
  const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
  for (const statement of schema.split(/;\s*$/m)) if (statement.trim()) await sql.query(statement)
  console.log('Database ready')
}
