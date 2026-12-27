import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { createHandler } from '../lib/handler.js'
import { buildPack, generatePack, looksLikeJob, strayNumbers, toTable, workOut } from '../lib/generate.js'
import { stripeClient } from '../lib/stripe.js'
import { toMarkdown } from '../src/markdown.js'

const task = {
  title: 'Data Analyst', minutes: '90', situation: 'Orders fell.', decision: 'Which region first?',
  optionType: 'Territory', measure: 'orders', costMeasure: 'Cost ($)', resultMeasure: 'Kept (%)',
  options: [['East', 1000, 800, 4], ['West', 500, 600, 5], ['North', 40, 40, 6], ['South', 70, 35, 7], ['Online', 90, 99, 8]].map(([name, q1, q3, n]) => ({ name, q1, q3, cost: n, result: n })),
}
const scoring = {
  rubric: [1, 2, 3].map((n) => ({ competency: `C${n}`, strong: 'SECRET-strong', weak: 'SECRET-weak' })),
  numberListenFor: 'East fell 20%', question: 'SECRET-q2', questionListenFor: 'x',
}
const pack = () => buildPack(task, toTable(task), scoring)
const JD = 'We need a data analyst to own reporting, build dashboards and explain results to our founders every month.'

async function setup(opts = {}) {
  const db = new PGlite()
  await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'))
  const sql = async (s, ...v) => (await db.sql(s, ...v)).rows
  const handle = createHandler({ sql, generate: async () => pack(), stripe: null, ...opts })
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
  const { db, client } = await setup({ generate: async () => { if (mode === 'fail') throw new Error('down'); return mode === 'ok' ? pack() : null } })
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

test('a slow local model writes in the background and the page polls', async () => {
  let release
  const { client } = await setup({ background: true, generate: () => new Promise((r) => { release = r }) })
  const a = client('1.1.1.1')
  const { id, r } = await make(a)
  assert.equal(r.status, 202)
  assert.equal((await a('POST', id, { action: 'generate' })).status, 202) // joins the running job
  while (!release) await new Promise((r) => setTimeout(r, 5))
  assert.equal((await a('GET', id)).writing, true)
  release(pack())
  let p
  do p = await a('GET', id); while (p.writing)
  assert.equal(p.content.title, 'Data Analyst')
  assert.equal(p.regenerationsLeft, 19)
})

// Stands in for a model server: each reply is an object, or a string to send as is.
function mockModel(t, replies) {
  const calls = []
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'http://m/v1/chat/completions')
    const reply = replies[calls.push(JSON.parse(init.body)) - 1]
    const text = typeof reply === 'string' ? reply : JSON.stringify(reply)
    const sse = text.match(/[\s\S]{1,7}/g).map((content) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`).join('') + 'data: [DONE]\n\n'
    return new Response(new ReadableStream({ start(c) { for (const part of sse.match(/[\s\S]{1,50}/g)) c.enqueue(new TextEncoder().encode(part)); c.close() } }))
  })
  return calls
}
const env = { AI_BASE_URL: 'http://m/v1', AI_MODEL: 'tiny' }

test('retries broken replies and scoring guides that invent figures', async (t) => {
  const invented = { ...scoring, rubric: scoring.rubric.map((r) => ({ ...r, strong: 'East lost 4,321 orders' })) }
  const calls = mockModel(t, ['{"title":', task, invented, scoring])
  const p = await generatePack(JD, env)
  assert.equal(calls.length, 4)
  assert.match(calls[2].messages[1].content, /East: Q1 orders to Q3 orders fell by 200 \(20%\)/)
  assert.equal(p.rubric[0].strong, 'SECRET-strong')
  assert.equal(p.rubric.length, 4)
  assert.equal(p.walkthrough.length, 3)
})

test('works out figures and spots invented ones', () => {
  const facts = workOut(toTable(task)).join('\n')
  assert.match(facts, /Q1 orders: total is 1700\./)
  assert.match(facts, /North: Q1 orders to Q3 orders did not change/)
  assert.doesNotMatch(workOut({ columns: ['Team', 'Refund rate'], rows: [['A', '4%'], ['B', '5%']] }).join(), /total/)
  assert.deepEqual(strayNumbers({ a: 'East had 1000 orders, then 812.' }, 'East 1,000'), ['812'])
  assert.deepEqual(toTable(task).columns, ['Territory', 'Q1 orders', 'Q3 orders', 'Cost ($)', 'Kept (%)'])
  assert.equal(toTable(task).title, 'Territories, Q1 and Q3')
  assert.throws(() => toTable({ ...task, options: task.options.map((o) => ({ ...o, result: 140 })) }), /over 100/)
})

test('tells job descriptions from other text', () => {
  assert.ok(looksLikeJob(JD))
  assert.ok(!looksLikeJob('My favorite chili recipe starts with two pounds of ground beef, a can of beans, an onion and plenty of cumin.'))
})

test('the candidate version leaves out the rubric and walkthrough', () => {
  const p = pack()
  assert.doesNotMatch(toMarkdown(p, { candidate: true }), /SECRET/)
  assert.match(toMarkdown(p), /SECRET-strong[\s\S]*SECRET-q2/)
})
