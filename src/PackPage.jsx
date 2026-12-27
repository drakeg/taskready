import { useEffect, useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { api } from './api.js'
import { toMarkdown } from './markdown.js'

const id = location.pathname.split('/')[2]
const LOCAL = !__HOSTED__
const icon = { size: 20, strokeWidth: 1.5, 'aria-hidden': true }

function Area({ label, value, onChange }) {
  return <textarea className="edit" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} rows={Math.max(2, Math.ceil(value.length / 75) + value.split('\n').length - 1)} />
}
const Paragraphs = ({ text }) => text.split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)

function Document({ pack, editing, set }) {
  const field = (key, label) => editing ? <Area label={label} value={pack[key]} onChange={(v) => set({ ...pack, [key]: v })} /> : <Paragraphs text={pack[key]} />
  const list = (key) => ({
    change: (i, patch) => set({ ...pack, [key]: pack[key].map((x, n) => (n === i ? { ...x, ...patch } : x)) }),
    remove: (i) => set({ ...pack, [key]: pack[key].filter((_, n) => n !== i) }),
    add: (item) => set({ ...pack, [key]: [...pack[key], item] }),
  })
  const rubric = list('rubric'), walk = list('walkthrough'), mats = list('materials')
  const cell = (m, r, c, v) => mats.change(m, { rows: pack.materials[m].rows.map((row, n) => (n === r ? row.map((x, k) => (k === c ? v : x)) : row)) })
  const Remove = ({ label, onClick }) => <button type="button" className="icon-btn" aria-label={label} onClick={onClick}><X {...icon} /></button>

  return (
    <article className="card document pack">
      <div className="for-candidate">
        {editing
          ? <><input className="edit" aria-label="Role" maxLength={200} value={pack.title} onChange={(e) => set({ ...pack, title: e.target.value })} />
              <label className="minutes">Time limit in minutes <input className="edit" type="number" min={15} max={480} value={pack.minutes || ''} onChange={(e) => set({ ...pack, minutes: Math.round(+e.target.value) })} /></label></>
          : <h1>{pack.title}</h1>}
        <h2>THE TASK ({pack.minutes} minutes, AI encouraged)</h2>
        {field('task', 'Task')}
        {pack.materials.map((m, i) => (
          <div className="table-wrap" key={i}>
            <table>
              <caption>{m.title}{editing && <Remove label={`Remove table ${m.title}`} onClick={() => mats.remove(i)} />}</caption>
              <thead><tr>{m.columns.map((c, k) => <th key={k} scope="col">{c}</th>)}</tr></thead>
              <tbody>{m.rows.map((row, r) => <tr key={r}>{row.map((v, c) => <td key={c}>{editing
                ? <input className="edit" maxLength={300} aria-label={`${m.columns[c]}, row ${r + 1}`} value={v} onChange={(e) => cell(i, r, c, e.target.value)} /> : v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ))}
        <h2>AI-USE POLICY</h2>
        {field('policy', 'AI-use policy')}
      </div>
      <div className="for-interviewer">
        <p className="divider">Interviewers only. Don't send this part to the candidate.</p>
        <h2>RUBRIC ANCHORS</h2>
        {pack.rubric.map((r, i) => (
          <div className="anchor" key={i}>
            {editing ? <>
              <div className="edit-row"><input className="edit" maxLength={300} aria-label={`Competency ${i + 1}`} value={r.competency} onChange={(e) => rubric.change(i, { competency: e.target.value })} /><Remove label={`Remove competency ${i + 1}`} onClick={() => rubric.remove(i)} /></div>
              <strong>Strong</strong><Area label={`Strong ${i + 1}`} value={r.strong} onChange={(strong) => rubric.change(i, { strong })} />
              <strong>Weak</strong><Area label={`Weak ${i + 1}`} value={r.weak} onChange={(weak) => rubric.change(i, { weak })} />
            </> : <><h3>{r.competency}</h3><p><strong>Strong:</strong> {r.strong}</p><p><strong>Weak:</strong> {r.weak}</p></>}
          </div>
        ))}
        {editing && pack.rubric.length < 10 && <button type="button" className="add" onClick={() => rubric.add({ competency: '', strong: '', weak: '' })}><Plus {...icon} />Add a competency</button>}
        <h2>WALKTHROUGH SCRIPT (15 min — ask every candidate the same {pack.walkthrough.length})</h2>
        <ol>
          {pack.walkthrough.map((w, i) => (
            <li key={i}>{editing ? <>
              <div className="edit-row"><Area label={`Question ${i + 1}`} value={w.question} onChange={(question) => walk.change(i, { question })} /><Remove label={`Remove question ${i + 1}`} onClick={() => walk.remove(i)} /></div>
              <strong>Listen for</strong><Area label={`Listen for ${i + 1}`} value={w.listenFor} onChange={(listenFor) => walk.change(i, { listenFor })} />
            </> : <><p>{w.question}</p><p className="listen">Listen for: {w.listenFor}</p></>}</li>
          ))}
        </ol>
        {editing && pack.walkthrough.length < 10 && <button type="button" className="add" onClick={() => walk.add({ question: '', listenFor: '' })}><Plus {...icon} />Add a question</button>}
      </div>
    </article>
  )
}

export default function PackPage() {
  const [data, setData] = useState(null)
  const [state, setState] = useState('loading') // loading | writing | ready | locked | error
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(false)
  const started = useRef(false)
  const timer = useRef(null)
  const unsaved = useRef(null)

  async function generate() {
    setState('writing'); setError(''); setEditing(false)
    try {
      let p = await api('POST', id, { action: 'generate' })
      while (p.writing) { await new Promise((r) => setTimeout(r, 2000)); p = await api('GET', id) }
      setData(p)
      if (p.error || !p.content) throw Object.assign(new Error(p.error || "The pack didn't generate. Please try again."), { status: p.locked ? 402 : 0 })
      setState('ready')
    }
    catch (err) { setError(err.message); setState(err.status === 402 ? 'locked' : 'error') }
  }
  useEffect(() => {
    if (started.current) return
    started.current = true
    api('GET', id).then((p) => {
      setData(p)
      if (p.writing && p.mine) generate()
      else if (p.content) setState('ready')
      else if (!p.mine) { setError("This pack isn't ready yet."); setState('error') }
      else if (p.locked) setState('locked')
      else generate()
    }).catch((err) => { setError(err.message); setState('error') })
    const warn = (e) => { if (unsaved.current) e.preventDefault() }
    addEventListener('beforeunload', warn)
  }, [])
  useEffect(() => { document.title = data?.content ? `${data.content.title} pack · TaskReady` : 'Your pack · TaskReady' }, [data])

  async function save() {
    clearTimeout(timer.current)
    const content = unsaved.current
    if (!content) return true
    try {
      await api('PATCH', id, { content })
      if (unsaved.current === content) { unsaved.current = null; setStatus('Saved') }
      return true
    } catch (err) { setStatus(`Not saved. ${err.message}`); return false }
  }
  function change(content) {
    setData((d) => ({ ...d, content }))
    unsaved.current = content
    setStatus('Saving…')
    clearTimeout(timer.current)
    timer.current = setTimeout(save, 700)
  }
  async function copy(candidate) {
    try { await navigator.clipboard.writeText(toMarkdown(data.content, { candidate })); setStatus(candidate ? 'Candidate version copied' : 'Full pack copied') }
    catch { setStatus("Your browser blocked copying. Use print instead.") }
  }
  function print(candidate) {
    document.body.classList.toggle('print-candidate', candidate)
    window.print()
  }
  async function unlock() {
    setError('')
    try { const r = await api('POST', id, { action: 'checkout' }); r.url ? location.assign(r.url) : generate() } catch (err) { setError(err.message) }
  }
  async function remove() {
    if (!confirm('Delete this pack? This cannot be undone.')) return
    try { await api('DELETE', id); unsaved.current = null; location.assign('/') } catch (err) { setStatus(err.message) }
  }

  const mine = data?.mine
  return (
    <>
      <header><nav className="wrap" aria-label="Main">
        <a className="wordmark" href="/"><img src="/logo.svg" alt="" width="24" height="24" />TaskReady</a>
        <a className="btn btn-secondary" href="/#top">New pack</a>
      </nav></header>
      <main className="wrap pack-page">
        {(state === 'loading' || state === 'writing') && (
          <div className="card message" role="status">
            <h2>{state === 'loading' ? 'Opening your pack' : 'Writing your pack'}</h2>
            {state === 'writing' && <p>Mapping the role to a task, a rubric and three walkthrough questions. {LOCAL ? 'A model on your own computer can take a few minutes. You can close this page and come back to it.' : 'This usually takes under a minute, so keep this page open.'}</p>}
            <div className="progress" aria-hidden="true"><i /><i /><i /></div>
          </div>
        )}
        {state === 'locked' && (
          <div className="card message">
            <h2>Unlock this role for $49</h2>
            <p>Your first pack was free. One payment covers this role's full pack, with no subscription.</p>
            <button className="btn btn-primary" onClick={unlock}>Unlock this pack</button>
            <p className="form-error" role="alert">{error}</p>
          </div>
        )}
        {state === 'error' && (
          <div className="card message">
            <h2>That didn't work</h2><p role="alert">{error}</p>
            <div className="actions">
              {mine && <button className="btn btn-primary" onClick={() => (data.content ? setState('ready') : generate())}>{data.content ? 'Back to my pack' : 'Try again'}</button>}
              <a className="btn btn-secondary" href="/">Start again</a>
            </div>
          </div>
        )}
        {state === 'ready' && <>
          <div className="toolbar">
            <div className="actions">
              <button className="btn btn-primary" onClick={() => copy(true)}>Copy for candidate</button>
              <button className="btn btn-secondary" onClick={() => copy(false)}>Copy full pack</button>
              {mine && <button className="btn btn-secondary" aria-pressed={editing} onClick={async () => { if (!editing || (await save())) setEditing(!editing) }}>{editing ? 'Done editing' : 'Edit'}</button>}
            </div>
            <div className="links">
              <button onClick={() => print(true)}>Candidate PDF</button>
              <button onClick={() => print(false)}>Full PDF</button>
              {mine && <button disabled={!data.regenerationsLeft} onClick={() => confirm('Write a new version? It replaces this one, including your edits.') && (unsaved.current = null, clearTimeout(timer.current), generate())}>Regenerate</button>}
              {mine && <button onClick={remove}>Delete</button>}
              <span role="status">{status}</span>
            </div>
          </div>
          <Document pack={data.content} editing={editing} set={change} />
          <p className="note pack-note">{mine
            ? 'Check the rubric’s figures against the table before you use this. Small models sometimes match a number to the wrong row. This page’s link shows the full pack, rubric included, so share it with your panel and send candidates the candidate version. Editing only works in this browser.'
            : 'You can read, copy and print this pack. Only the person who made it can edit it.'}</p>
        </>}
      </main>
    </>
  )
}
