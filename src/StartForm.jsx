import { useId, useState } from 'react'
import { api } from './api.js'

// Hosted without a model: the page explains how to run TaskReady instead of offering a form that can't work.
const NO_MODEL = __HOSTED__ && !__MODEL__
const RUN = 'git clone https://github.com/drakeg/taskready\ncd taskready\ndocker compose up'

function RunIt() {
  const [copied, setCopied] = useState(false)
  return (
    <div className="start">
      <p>TaskReady is free and runs on your own computer. With Docker installed:</p>
      <pre className="card run"><code>{RUN}</code></pre>
      <button className="btn btn-primary" onClick={() => navigator.clipboard.writeText(RUN).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy the commands'}</button>
      <p className="note">Then open localhost:8100. The first start downloads a few gigabytes, including the model. Your job descriptions stay on your computer.</p>
    </div>
  )
}

export const CTA = 'Get my first assessment pack free'

export default function StartForm() {
  return NO_MODEL ? <RunIt /> : <Form />
}

function Form() {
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
      <p className="note" id={`${id}-note`}>No signup, no card. {__HOSTED__ ? 'Your job description goes to an AI model to write the pack.' : 'Your job description stays on this computer.'}</p>
    </form>
  )
}
