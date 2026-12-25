# TaskReady

Landing page that tests demand for TaskReady, a take-home assessment builder. React + Vite on Vercel, signups stored in Neon Postgres.

## Deploy

1. Import this repo in Vercel and deploy.
2. In the Vercel project: Storage > Create Database > Neon, and connect it. This sets `DATABASE_URL`.
3. Redeploy. The build creates the `leads` table.

Read signups in the Neon console (Tables > leads). For a custom domain, set `SITE_HOST` (e.g. `taskready.com`) so social cards use it.

## Develop

```sh
npm install
npm test
npx vercel dev   # page plus /api/leads; run `npx vercel env pull` first
```

`api/leads.js` is the only endpoint. It can add a lead and has no way to read, update or delete one.
