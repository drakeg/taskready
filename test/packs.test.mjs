import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { createHandler } from '../lib/handler.js'
import { toPack } from '../lib/generate.js'
import { stripeClient } from '../lib/stripe.js'
import { toMarkdown } from '../src/markdown.js'

export const sample = {
  isJobDescription: true, title: 'Data Analyst', minutes: 90, task: 'Diagnose the drop.',
  materials: [{ title: 'Orders', columns: ['Region', 'Orders'], rows: [['East', '10'], ['West']] }],
  rubric: [1, 2, 3].map((n) => ({ competency: `C${n}`, strong: 'SECRET-strong', weak: 'SECRET-weak' })),
  walkthrough: [1, 2, 3].map((n) => ({ question: `SECRET-q${n}`, listenFor: 'x' })),
}
const JD = 'We need a data analyst to own reporting, build dashboards and explain results to our founders every month.'

async function setup(opts = {}) {
  const db = new PGlite()
  await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  const sql = async (s, ...v) => (await db.sql(s, ...v)).rows
  const handle = createHandler({ sql, generate: async () => toPack(sample), stripe: null, ...opts })
  const client = (ip) => {
    let cookie = ''
    return async (method, id, body) => {
      const res = await handle(new Request(`https://t.test/api/packs${id ? `?id=${id}` : ''}`, {
        method, headers: { cookie, 'x-forwarded-for': ip }, body: body && JSON.stringify(body),
      }))
      cookie = res.headers.get('set-cookie')?.split(';')[0] || cookie
      return { status: res.status, ...(await res.json()) }
    }
  }
  return { db, client }
}
const make = async (c) => { const { id } = await c('POST', null, { jd: JD }); return { id, r: await c('POST', id, { action: 'generate' }) } }

test('create, edit, list and delete, with edits limited to the owner', async () => {
  const { client } = await setup()
  const a = client('1.1.1.1'), b = client('2.2.2.2')
  assert.equal((await a('POST', null, { jd: 'too short' })).status, 400)
  const { id, r } = await make(a)
  assert.equal(r.status, 200)
  assert.deepEqual(r.content.materials[0].rows[1], ['West', ''])

  const seen = await b('GET', id)
  assert.equal(seen.mine, false); assert.equal(seen.regenerationsLeft, undefined); assert.ok(seen.content)
  for (const [m, body] of [['PATCH', { content: r.content }], ['DELETE'], ['POST', { action: 'generate' }]]) assert.equal((await b(m, id, body)).status, 403)

  assert.equal((await a('PATCH', id, { content: { ...r.content, title: 'Edited' } })).status, 200)
  assert.equal((await a('PATCH', id, { content: { title: 'x' } })).status, 400)
  assert.equal((await a('GET', id)).content.title, 'Edited')
  assert.equal((await a('GET')).packs[0].title, 'Edited')
  assert.equal((await b('GET')).packs.length, 0)
  assert.equal((await a('DELETE', id)).status, 200)
  assert.equal((await a('GET', id)).status, 404)
  assert.equal((await a('GET', 'nonsense')).status, 404)
})

test('limits, failures and input that is not a job', async () => {
  let mode = 'ok'
  const { db, client } = await setup({ generate: async () => { if (mode === 'fail') throw new Error('down'); return mode === 'ok' ? toPack(sample) : toPack({ ...sample, isJobDescription: false }) } })
  const a = client('1.1.1.1')
  const { id } = await make(a)
  mode = 'fail'
  assert.equal((await a('POST', id, { action: 'generate' })).status, 502)
  assert.equal((await a('GET', id)).regenerationsLeft, 19) // a failure isn't charged
  assert.ok((await a('GET', id)).content) // and keeps the old version
  mode = 'other'
  assert.equal((await a('POST', id, { action: 'generate' })).status, 422)
  mode = 'ok'
  await db.exec('update packs set generations = 20')
  assert.equal((await a('POST', id, { action: 'generate' })).status, 429)
  for (let i = 0; i < 4; i++) assert.equal((await a('POST', null, { jd: JD })).status, 201)
  assert.equal((await a('POST', null, { jd: JD })).status, 429)
})

test('with Stripe on, the first pack is free and the second needs payment', async () => {
  const sessions = {}
  const stripe = stripeClient('sk_test', async (url, { method, body }) => {
    if (method === 'POST') { const id = `cs_${Object.keys(sessions).length}`; sessions[id] = { id, url: 'https://pay', payment_status: 'unpaid', client_reference_id: body.get('client_reference_id') }; assert.equal(body.get('line_items[0][price_data][unit_amount]'), '4900'); return Response.json(sessions[id]) }
    return Response.json(sessions[url.split('/').pop()])
  })
  const a = (await setup({ stripe })).client('1.1.1.1')
  assert.equal((await make(a)).r.status, 200)
  const { id, r } = await make(a)
  assert.equal(r.status, 402)
  assert.equal((await a('POST', id, { action: 'checkout' })).url, 'https://pay')
  assert.equal((await a('POST', id, { action: 'generate' })).status, 402)
  sessions.cs_0.payment_status = 'paid'
  assert.equal((await a('GET', id)).locked, false)
  assert.equal((await a('POST', id, { action: 'generate' })).status, 200)
})

test('the candidate version leaves out the rubric and walkthrough', () => {
  const pack = toPack(sample)
  assert.doesNotMatch(toMarkdown(pack, { candidate: true }), /SECRET/)
  assert.match(toMarkdown(pack), /SECRET-strong[\s\S]*SECRET-q3/)
})
