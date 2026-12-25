import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

test('the public site can add leads and do nothing else', async () => {
  const db = new PGlite()
  // Mirror Supabase: API roles that hold broad default privileges.
  await db.exec(`create role anon; create role authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;`)
  const dir = new URL('../supabase/migrations/', import.meta.url)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await db.exec('set role anon')

  const add = (email, source = 'hero', tier = null) =>
    db.query('insert into leads (email, source, tier) values ($1,$2,$3)', [email, source, tier])
  await add('a@example.com')
  await add('b@example.com', 'pricing', 'Hiring Team')

  for (const bad of ['', 'nope', 'a@b', 'a b@c.com', 'x'.repeat(250) + '@a.com']) await assert.rejects(add(bad), /check/)
  await assert.rejects(add('a@b.com', 'elsewhere'), /check/)
  await assert.rejects(add('a@b.com', 'pricing', 'Free'), /check/)
  for (const sql of [
    'select * from leads', "update leads set email='x@y.zz'", 'delete from leads', 'truncate leads',
    "insert into leads (email, source, created_at) values ('a@b.com','hero','2000-01-01')",
  ]) await assert.rejects(db.query(sql), /permission denied/, sql)

  await db.exec('reset role')
  const { rows } = await db.query('select email, source, tier from leads order by id')
  assert.deepEqual(rows, [
    { email: 'a@example.com', source: 'hero', tier: null },
    { email: 'b@example.com', source: 'pricing', tier: 'Hiring Team' },
  ])
})
