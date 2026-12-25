// Saves one lead and returns an HTTP status. The table's check constraints do the validation.
export async function createLead(sql, body) {
  const { email, source, tier = null, website } = body ?? {}
  if (website) return 201 // honeypot: drop silently
  if (typeof email !== 'string' || typeof source !== 'string') return 400
  try {
    await sql`insert into leads (email, source, tier) values (${email.trim()}, ${source}, ${tier})`
    return 201
  } catch (err) {
    if (err.code === '23514') return 400 // check constraint failed
    throw err
  }
}
