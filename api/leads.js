import { neon } from '@neondatabase/serverless'
import { createLead } from '../lib/leads.js'

// The only endpoint. It can add a lead; nothing here reads, updates or deletes one.
export async function POST(request) {
  try {
    const body = await request.json().catch(() => null)
    const sql = neon(process.env.DATABASE_URL || process.env.POSTGRES_URL)
    return new Response(null, { status: await createLead(sql, body) })
  } catch (err) {
    console.error(err)
    return new Response(null, { status: 500 })
  }
}
