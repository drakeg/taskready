const table = (m) => [
  `**${m.title}**`, '',
  `| ${m.columns.join(' | ')} |`, `|${m.columns.map(() => ' --- |').join('')}`,
  ...m.rows.map((r) => `| ${r.map((c) => c.replaceAll('|', '\\|')).join(' | ')} |`), '',
]

// The candidate version never includes the rubric or the walkthrough.
export function toMarkdown(p, { candidate = false } = {}) {
  const out = [
    `# ${p.title}: work sample`, '',
    `## The task (${p.minutes} minutes, AI encouraged)`, '', p.task, '',
    ...p.materials.flatMap(table),
    '## AI-use policy', '', p.policy, '',
  ]
  if (!candidate) out.push(
    '## Rubric anchors', '',
    ...p.rubric.flatMap((r) => [`### ${r.competency}`, '', `**Strong:** ${r.strong}`, '', `**Weak:** ${r.weak}`, '']),
    '## Walkthrough script (15 min, ask every candidate the same questions)', '',
    ...p.walkthrough.flatMap((w, i) => [`${i + 1}. ${w.question}`, `   *Listen for:* ${w.listenFor}`]), '',
  )
  return out.join('\n')
}
