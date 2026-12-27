import { useEffect, useState } from 'react'
import { Ban, CalendarX2, Clock, FilePen, Files, FileSearch, Handshake, ListChecks, MessagesSquare, Plus, SlidersHorizontal } from 'lucide-react'
import StartForm, { CTA } from './StartForm.jsx'
import { api } from './api.js'
import HeroVisual from './HeroVisual.jsx'

const icon = { size: 24, strokeWidth: 1.5, 'aria-hidden': true }

const problems = [
  [Files, "The fifth submission this week is clean, correct, and identical to the other four. You can't tell what the candidate did and what the model did."],
  [Ban, "Banning AI doesn't work. Candidates use it anyway, and you have no way to prove it — detection is a dead end."],
  [CalendarX2, "Writing a new assessment from scratch eats a Sunday, and you're not sure it's any better than the old one."],
  [MessagesSquare, 'Three interviewers score the same candidate three different ways, and the debrief turns into an argument about what "good" even meant.'],
]
const steps = [
  ['Paste the job description.', "TaskReady maps the role's real competencies to a work-sample task designed to be completed with AI — not in spite of it."],
  ['Send the packet.', "The candidate gets the task, a time limit, and a clear AI-use policy: use any tools you like, keep your prompts, you're scored on judgment."],
  ['Run the walkthrough.', 'A 15-minute script with the same three questions for every candidate, plus rubric anchors that tell your whole panel what "great" and "copied without thinking" look like.'],
]
const benefits = [
  [FileSearch, 'Signal you can trust again', "Score judgment and trade-offs, the things a model can't fake in a live walkthrough."],
  [ListChecks, 'No more debrief arguments', 'Every interviewer scores against the same written anchors, so the panel compares notes instead of mental models.'],
  [Clock, '20 minutes, not a Sunday', 'A role-calibrated task and rubric in minutes, instead of a blank page and a lost weekend.'],
  [SlidersHorizontal, 'Calibrated to the role', 'A growth brief for a marketer, a data model for an analyst, a spec for a PM. Not one generic test.'],
  [Handshake, 'Candidates respect it', 'A realistic task, an honest AI policy, and a hard time limit beats a gotcha test every time.'],
  [FilePen, 'Edit everything', "The generated pack is a starting point you control. Change the task, tighten the rubric, send when it's yours."],
]
// Set at build time: true when STRIPE_SECRET_KEY exists, so the page never quotes a price it can't charge.
const PAID = __PAID__
const included = ['One complete assessment pack: task, AI-use policy, rubric, walkthrough script', 'Edit every section in your browser', 'Export as PDF or Markdown', 'A read-only link for your interview panel']
const faqs = [
  ['Do I need an account?', "No. Paste a job description and your pack is ready in about a minute. Your packs are saved to this browser, and each one has its own link. Export a pack if you want to edit it on another device."],
  ["Can't I just prompt ChatGPT for this?", "ChatGPT will write you a task. It won't give you calibrated rubric anchors, a consistent walkthrough script, or anything your panel can score against next quarter. The rubric is the product — it's the part a saved prompt always skips, and the part you'd otherwise re-argue in every debrief."],
  ['How do I know an AI-generated assessment is valid?', "Every pack maps the competencies in your job description to observable evidence — things a candidate must show, not claim. It's built on the pattern practitioners have converged on: permit AI, score judgment, require an explanation round. And you review and edit every pack before a candidate sees it."],
  ['What roles does it work for?', "Engineering, product, design, marketing, data, and ops — any role where a candidate can produce real work and explain their decisions. If the walkthrough questions wouldn't make sense for your role, don't buy the pack."],
  ["Isn't letting candidates use AI just giving up?", "It's how they'll work on the job. Pretending otherwise tests rule-following, not ability. TaskReady tests what matters now: can they direct the tools, catch the mistakes, and defend the trade-offs?"],
  ...(PAID ? [['Why pay $49 when free generators exist?', '$49 is less than one hour of recruiter time, and a mis-hire costs months. Free tools generate a task and stop. The anchored rubric and walkthrough script — the parts that restore signal and end debrief arguments — are exactly what they leave out.']] : []),
]

function Example() {
  return (
    <div className="example">
      <p className="example-intro">Here's an example pack, from job description to walkthrough.</p>
      <div className="panels">
        <figure>
          <figcaption>You paste this</figcaption>
          <div className="card">
            <p>Growth Marketing Manager — B2B SaaS, 40 people. Own paid acquisition and lifecycle email. Run experiments across channels. Report CAC and payback to founders monthly. 3+ years in-house growth experience…</p>
          </div>
        </figure>
        <figure>
          <figcaption>You get this</figcaption>
          <div className="card document">
            <h3>THE TASK (90 minutes, AI encouraged)</h3>
            <p>You've joined a 40-person B2B SaaS spending $85K/month on paid. CAC rose from $410 to $640 over two quarters (channel-level data table provided). In one page: diagnose the two most likely causes, pick the two experiments you'd run first, and name one thing you'd kill this month.</p>
            <h3>AI-USE POLICY</h3>
            <p>Use any AI tools you like. Keep your prompts — we'll ask about them in the walkthrough. You're being scored on judgment, not typing.</p>
            <h3>RUBRIC ANCHORS (excerpt)</h3>
            <p><strong>Strong:</strong> Ties each experiment to a specific number in the table. Names the trade-off they're accepting. Rejected at least one AI suggestion and can say why.</p>
            <p><strong>Weak:</strong> Generic playbook ("improve landing pages, test new channels"). Restates the data without a diagnosis. Can't explain why these two experiments and not others.</p>
            <h3>WALKTHROUGH SCRIPT (15 min — ask every candidate the same 3)</h3>
            <ol>
              <li>Which number in the table changed your plan the most?</li>
              <li>What did the AI suggest that you threw out, and why?</li>
              <li>What would you need to see in 30 days to kill your first experiment?</li>
            </ol>
          </div>
        </figure>
      </div>
      <p className="center"><a className="btn btn-primary" href="#top">{CTA}</a></p>
    </div>
  )
}

export default function App() {
  const [packs, setPacks] = useState([])
  useEffect(() => { api('GET').then((r) => setPacks(r.packs)).catch(() => {}) }, [])
  return (
    <>
      <header>
        <nav className="wrap" aria-label="Main">
          <a className="wordmark" href="#top"><img src="/logo.svg" alt="" width="24" height="24" />TaskReady</a>
          <div className="nav-links">
            <a href="#how-it-works">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </div>
          <a className="btn btn-primary" href="#top">{CTA}</a>
        </nav>
      </header>

      <main id="top">
        <section>
          <div className="wrap hero">
            <div className="hero-copy">
              <h1>Let candidates use AI. Score how they think.</h1>
              <p className="lede">Paste a job description. Get an AI-permitted work sample, anchored rubric, and 15-minute walkthrough script — calibrated to the role.</p>
              <StartForm />
              {packs.length > 0 && <p className="my-packs">Your packs: {packs.map((p) => <a key={p.id} href={`/pack/${p.id}`}>{p.title}</a>)}</p>}
              <p className="credibility"><strong>38.5%</strong> of 19,368 interviews on Fabric's platform were flagged for AI-assisted cheating.</p>
            </div>
            <HeroVisual />
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>Every take-home now reads the same</h2>
            <ul className="problems">
              {problems.map(([Icon, text]) => <li key={text}><Icon {...icon} /><p>{text}</p></li>)}
            </ul>
          </div>
        </section>

        <section id="how-it-works">
          <div className="wrap">
            <h2>From job description to candidate packet in minutes</h2>
            <ol className="steps">
              {steps.map(([title, text], i) => (
                <li className="card" key={title}><span className="step-label">Step {i + 1}</span><h3>{title}</h3><p>{text}</p></li>
              ))}
            </ol>
            <Example />
          </div>
        </section>

        <section className="band">
          <div className="wrap">
            <h2>Built for hiring in the AI era</h2>
            <ul className="benefits">
              {benefits.map(([Icon, title, text]) => <li key={title}><Icon {...icon} /><h3>{title}</h3><p>{text}</p></li>)}
            </ul>
          </div>
        </section>

        <section id="pricing">
          <div className="wrap">
            <h2>{PAID ? 'Pay per role. No platform required.' : 'Free right now. No platform required.'}</h2>
            <article className="card tier recommended">
              <div className="tier-head"><h3>Single Role</h3>{PAID && <span className="badge">First pack free</span>}</div>
              <p className="price"><span>{PAID ? '$49' : '$0'}</span> {PAID ? 'one-time, per role' : 'per role'}</p>
              <ul>{included.map((item) => <li key={item}>{item}</li>)}</ul>
              <a className="btn btn-primary" href="#top">{CTA}</a>
            </article>
          </div>
        </section>

        <section id="faq" className="band">
          <div className="wrap faq">
            <h2>FAQ</h2>
            {faqs.map(([q, a]) => (
              <details key={q}><summary><h3>{q}</h3><Plus {...icon} /></summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        <section>
          <div className="wrap">
            <div className="card final">
              <h2>Stop grading AI slop. Start scoring judgment — with a task and rubric your whole panel agrees on.</h2>
              <p>Your first assessment pack is free. No card, no signup.</p>
              <a className="btn btn-primary" href="#top">{CTA}</a>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
