import { createHash, randomUUID } from 'node:crypto'
import { packSchema } from './content.js'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const LIMITS = { perIpPerDay: Number(process.env.IP_DAILY_LIMIT) || 5, perPack: 20, sitePerDay: Number(process.env.DAILY_LIMIT) || 300 }

const json = (status, body, headers) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
const fail = (status, error) => json(status, { error })

// sql: tagged template returning rows. generate: (jd) => pack | null. stripe: client or null.
// background: answer at once and let the browser poll. Needs a long-running server, and suits slow local models.
export function createHandler({ sql, generate, stripe, salt = '', background = false }) {
  const jobs = new Map() // pack id => 'writing' | error message
  // An edit needs the owner's cookie. Reading needs only the link, whose id is unguessable.
  const view = (p, owner) => ({
    id: p.id, content: p.content, mine: p.owner === owner,
    locked: p.needs_payment && !p.paid,
    ...(jobs.get(p.id) === 'writing' ? { writing: true } : p.owner === owner && jobs.has(p.id) && { error: jobs.get(p.id) }),
    ...(p.owner === owner && { regenerationsLeft: Math.max(0, LIMITS.perPack - p.generations) }),
  })

  async function settle(pack) {
    if (!pack.needs_payment || pack.paid) return true
    if (!stripe || !pack.stripe_session || !(await stripe.isPaid(pack.stripe_session, pack.id))) return false
    await sql`update packs set paid = true where id = ${pack.id}`
    return (pack.paid = true)
  }

  async function create(request, owner, body, headers) {
    const jd = typeof body.jd === 'string' ? body.jd.trim() : ''
    if (jd.length < 80) return fail(400, 'Paste the full job description, at least a few sentences.')
    if (jd.length > 15000) return fail(400, 'That is too long. Trim it to 15,000 characters.')
    const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim()
    const ipHash = createHash('sha256').update(salt + ip).digest('hex')
    const [used] = await sql`select
      (select count(*)::int from packs where ip_hash = ${ipHash} and not paid and created_at > now() - interval '1 day') as ip,
      (select count(*)::int from packs where owner = ${owner} and content is not null) as mine`
    if (used.ip >= LIMITS.perIpPerDay) return fail(429, "You've reached today's limit. Try again tomorrow.")
    const needsPayment = !!stripe && used.mine > 0
    const [pack] = await sql`insert into packs (owner, ip_hash, jd, needs_payment)
      values (${owner}, ${ipHash}, ${jd}, ${needsPayment}) returning id`
    return json(201, { id: pack.id }, headers)
  }

  async function generateInto(pack) {
    if (!(await settle(pack))) return fail(402, 'This pack needs to be unlocked first.')
    const [site] = await sql`select coalesce(sum(generations), 0)::int as n from packs where created_at > now() - interval '1 day'`
    if (site.n >= LIMITS.sitePerDay) return fail(429, "TaskReady has hit today's limit. Try again tomorrow.")
    // Count first, so parallel requests can't slip past the limit.
    const [slot] = await sql`update packs set generations = generations + 1
      where id = ${pack.id} and generations < ${LIMITS.perPack} returning id`
    if (!slot) return fail(429, 'This pack has reached its regeneration limit. You can still edit it.')
    let content
    try {
      content = await generate(pack.jd)
    } catch (err) {
      console.error('Generation failed:', err)
      await sql`update packs set generations = generations - 1 where id = ${pack.id}`
      return fail(502, "The pack didn't generate. Please try again.")
    }
    if (!content) return fail(422, "That doesn't look like a job description. Start again with the full posting.")
    const [saved] = await sql`update packs set content = ${JSON.stringify(content)}::text::jsonb where id = ${pack.id} returning *`
    return json(200, view(saved, pack.owner))
  }

  return async function handle(request) {
    try {
      const url = new URL(request.url)
      const id = url.searchParams.get('id')
      const cookie = /(?:^|;\s*)tr_owner=([^;]+)/.exec(request.headers.get('cookie') || '')?.[1]
      const known = UUID.test(cookie || '') ? cookie : null
      const { method } = request
      const body = method === 'POST' || method === 'PATCH' ? await request.json().catch(() => null) : {}
      if (!body || typeof body !== 'object') return fail(400, 'Bad request.')

      if (!id) {
        if (method === 'GET') {
          const packs = known ? await sql`select id, content->>'title' as title, created_at from packs
            where owner = ${known} and content is not null order by created_at desc limit 50` : []
          return json(200, { packs })
        }
        if (method === 'POST') {
          const owner = known || randomUUID()
          const secure = url.protocol === 'https:' ? '; Secure' : ''
          return create(request, owner, body, { 'Set-Cookie': `tr_owner=${owner}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax${secure}` })
        }
        return fail(405, 'Not allowed.')
      }

      const [pack] = UUID.test(id) ? await sql`select * from packs where id = ${id}` : []
      if (!pack) return fail(404, "This pack doesn't exist.")
      if (method === 'GET') {
        if (pack.owner === known) await settle(pack)
        return json(200, view(pack, known))
      }
      if (pack.owner !== known) return fail(403, 'Only the person who made this pack can change it.')

      if (method === 'POST' && body.action === 'generate') {
        if (!background) return generateInto(pack)
        if (jobs.get(pack.id) !== 'writing') {
          jobs.set(pack.id, 'writing')
          generateInto(pack).then(async (res) => (res.ok ? jobs.delete(pack.id) : jobs.set(pack.id, (await res.json()).error)))
            .catch((err) => { console.error(err); jobs.set(pack.id, "The pack didn't generate. Please try again.") })
        }
        return json(202, { writing: true })
      }
      if (method === 'POST' && body.action === 'checkout') {
        if (await settle(pack)) return json(200, { paid: true })
        if (!stripe) return fail(503, 'Payments are not available right now.')
        const session = await stripe.checkout(pack.id, url.origin)
        await sql`update packs set stripe_session = ${session.id} where id = ${pack.id}`
        return json(200, { url: session.url })
      }
      if (method === 'PATCH') {
        const parsed = packSchema.safeParse(body.content)
        if (!parsed.success || !pack.content) return fail(400, "That edit couldn't be saved.")
        await sql`update packs set content = ${JSON.stringify(parsed.data)}::text::jsonb where id = ${pack.id}`
        return json(200, { ok: true })
      }
      if (method === 'DELETE') {
        await sql`delete from packs where id = ${pack.id}`
        return json(200, { ok: true })
      }
      return fail(405, 'Not allowed.')
    } catch (err) {
      console.error(err)
      return fail(500, 'Something went wrong. Please try again.')
    }
  }
}
