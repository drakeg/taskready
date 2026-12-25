import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { createLead } from '../lib/leads.js'
import * as api from '../api/leads.js'

test('leads are validated and stored', async () => {
  const db = new PGlite()
  const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
  await db.exec(schema)
  await db.exec(schema) // runs on every deploy, so it must be repeatable
  const add = (body) => createLead(db.sql.bind(db), body)

  assert.equal(await add({ email: ' a@example.com ', source: 'hero' }), 201)
  assert.equal(await add({ email: 'b@example.com', source: 'pricing', tier: 'Hiring Team' }), 201)
  assert.equal(await add({ email: 'bot@example.com', source: 'hero', website: 'x' }), 201)

  for (const email of ['', 'nope', 'a@b', 'a b@c.com', 'x'.repeat(250) + '@a.com', null, {}, 5])
    assert.equal(await add({ email, source: 'hero' }), 400, String(email))
  assert.equal(await add({ email: 'a@b.com', source: 'elsewhere' }), 400)
  assert.equal(await add({ email: 'a@b.com', source: 'pricing', tier: 'Free' }), 400)
  assert.equal(await add(null), 400)
  assert.equal(await add({ email: "x');drop@table.leads", source: 'hero' }), 201)

  const { rows } = await db.query('select email, source, tier from leads order by id')
  assert.deepEqual(rows, [
    { email: 'a@example.com', source: 'hero', tier: null },
    { email: 'b@example.com', source: 'pricing', tier: 'Hiring Team' },
    { email: "x');drop@table.leads", source: 'hero', tier: null },
  ])
})

test('the public endpoint only accepts POST', () => {
  assert.deepEqual(Object.keys(api), ['POST'])
})
