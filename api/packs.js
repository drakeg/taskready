import { neon } from '@neondatabase/serverless'
import { createHandler } from '../lib/handler.js'
import { generatePack } from '../lib/generate.js'
import { stripeClient } from '../lib/stripe.js'

const database = process.env.DATABASE_URL || process.env.POSTGRES_URL
const model = process.env.AI_BASE_URL && process.env.AI_MODEL
const handle = database && model
  ? createHandler({ sql: neon(database), generate: generatePack, stripe: stripeClient(process.env.STRIPE_SECRET_KEY), salt: database })
  : async () => Response.json({ error: 'This site has no model connected. Run TaskReady on your own computer instead.' }, { status: 503 })

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE }
