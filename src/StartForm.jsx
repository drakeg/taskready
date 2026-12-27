import { useId, useState } from 'react'
import { api } from './api.js'

export const CTA = 'Get my first assessment pack free'

export default function StartForm() {
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    const jd = new FormData(e.currentTarget).get('jd').trim()
    if (jd.length < 80) return setError('Paste the full job description, at least a few sentences.')
    setError('')
    setBusy(true)
    try {
      const pack = await api('POST', null, { jd })
      location.assign(`/pack/${pack.id}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="start" onSubmit={submit} noValidate>
      <label className="sr-only" htmlFor={id}>Job description</label>
      <textarea id={id} name="jd" rows={6} maxLength={15000} placeholder="Paste a job description"
        aria-invalid={!!error} aria-describedby={`${id}-error ${id}-note`} />
      <button className="btn btn-primary" disabled={busy}>{CTA}</button>
      <p className="form-error" id={`${id}-error`} role="alert">{error}</p>
      <p className="note" id={`${id}-note`}>No signup, no card. Your job description goes to an AI model to write the pack.</p>
    </form>
  )
}
