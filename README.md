# TaskReady

Paste a job description, get a take-home assessment designed to be done with AI: task and data, time limit, AI-use policy, anchored rubric and a 15-minute walkthrough script. Edit it in the browser, then copy or print the candidate version and the interviewer version separately.

React + Vite, one Vercel function, Neon Postgres, and Claude through Vercel AI Gateway. No accounts: a pack belongs to the browser that made it.

## Deploy

1. Import this repo in Vercel and deploy.
2. In the project: Storage > Create Database > Neon, and connect it.
3. Redeploy. The build creates the table, and AI Gateway signs in with the project's own identity, so there is no AI key to set.

Optional environment variables:

| Name | Effect |
| --- | --- |
| `STRIPE_SECRET_KEY` | First pack free, then $49 per role. Without it, everything is free. Redeploy after setting it. |
| `AI_MODEL` | Any AI Gateway model with structured output. Default `anthropic/claude-haiku-5.5`. |
| `DAILY_LIMIT` | Most packs written per day across the site. Default 300. |
| `SITE_HOST` | Custom domain for social cards, e.g. `example.com`. |

## Develop

```sh
npm install
npm test
npx vercel env pull && npx vercel dev
```
