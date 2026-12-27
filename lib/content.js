import { z } from 'zod'

const text = z.string().max(8000)

// What we store. Also validates edits coming from the browser.
export const packSchema = z.object({
  title: z.string().max(200),
  minutes: z.number().int().min(15).max(480),
  task: text,
  materials: z.array(z.object({
    title: z.string().max(200),
    columns: z.array(z.string().max(300)).max(8),
    rows: z.array(z.array(z.string().max(300)).max(8)).max(30),
  })).max(3),
  policy: text,
  rubric: z.array(z.object({ competency: z.string().max(300), strong: text, weak: text })).max(10),
  walkthrough: z.array(z.object({ question: text, listenFor: text })).max(10),
})

export const POLICY = "Use any AI tools you like. Keep your prompts — we'll ask about them in the walkthrough. You're being scored on judgment, not typing."
