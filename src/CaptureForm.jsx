import { useId, useState } from 'react'

export const CTA = 'Get my first assessment pack free'
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: key } = import.meta.env

async function saveLead(lead) {
  if (!url || !key) throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_KEY are not set')
  const res = await fetch(`${url}/rest/v1/leads`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(lead),
  })
  if (!res.ok) throw new Error(`Lead not saved: ${res.status}`)
}

export default function CaptureForm({ source, tier = null }) {
  const id = useId()
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    if (state === 'sending') return
    const data = new FormData(e.currentTarget)
    if (data.get('website')) return setState('done') // honeypot: drop silently
    const email = data.get('email').trim()
    if (!EMAIL.test(email) || email.length > 254) return setError('Enter a valid email address.')
    setError('')
    setState('sending')
    try {
      await saveLead({ email, source, tier })
      setState('done')
    } catch (err) {
      console.error(err)
      setState('idle')
      setError("That didn't save. Please try again.")
    }
  }

  if (state === 'done')
    return (
      <p className="success" role="status">
        You're in. When TaskReady opens to founding users in the next few weeks, you'll get an email with a link to
        generate your first assessment pack free — before public launch. If you signed up from a pricing tier, we saved
        that too.
      </p>
    )

  return (
    <form className="capture" onSubmit={submit} noValidate>
      <div className="capture-row">
        <label className="sr-only" htmlFor={`${id}-email`}>Email</label>
        <input
          id={`${id}-email`} name="email" type="email" autoComplete="email" placeholder="you@company.com"
          aria-invalid={!!error} aria-describedby={`${id}-error ${id}-note`}
        />
        <button className="btn btn-primary" disabled={state === 'sending'}>{CTA}</button>
      </div>
      <div className="sr-only" aria-hidden="true">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <p className="form-error" id={`${id}-error`} role="alert">{error}</p>
      <p className="note" id={`${id}-note`}>No spam. One email when your free pack is ready, then launch updates only.</p>
    </form>
  )
}
