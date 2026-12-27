import { neon } from '@neondatabase/serverless'
import { createHandler } from '../lib/handler.js'
import { generatePack } from '../lib/generate.js'
import { stripeClient } from '../lib/stripe.js'

const database = process.env.DATABASE_URL || process.env.POSTGRES_URL
const handle = database
  ? createHandler({ sql: neon(database), generate: generatePack, stripe: stripeClient(process.env.STRIPE_SECRET_KEY), salt: database })
  : async () => Response.json({ error: 'The database is not connected yet.' }, { status: 503 })

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE }
