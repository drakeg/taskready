const PRICE = 4900

// Stripe is optional. Without STRIPE_SECRET_KEY every pack is free.
export function stripeClient(key, fetcher = fetch) {
  if (!key) return null
  const call = async (path, form) => {
    const res = await fetcher(`https://api.stripe.com/v1/checkout/sessions${path}`, {
      method: form ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${key}` },
      body: form && new URLSearchParams(form),
    })
    if (!res.ok) throw new Error(`Stripe ${res.status}: ${await res.text()}`)
    return res.json()
  }
  return {
    checkout: (packId, origin) => call('', {
      mode: 'payment',
      client_reference_id: packId,
      success_url: `${origin}/pack/${packId}`,
      cancel_url: `${origin}/pack/${packId}`,
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][unit_amount]': String(PRICE),
      'line_items[0][price_data][product_data][name]': 'TaskReady assessment pack (one role)',
    }),
    isPaid: async (sessionId, packId) => {
      const s = await call(`/${encodeURIComponent(sessionId)}`)
      return s.payment_status === 'paid' && s.client_reference_id === packId
    },
  }
}
