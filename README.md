# TaskReady

Landing page that tests demand for TaskReady, a take-home assessment builder. React + Vite, signups stored in Supabase.

## Run

```sh
npm install
cp .env.example .env.production   # fill in both values
npm run dev -- --mode production
npm test                          # checks the lead table's security rules
```

## Database

Run `supabase/migrations/20261225000000_leads.sql` in the Supabase SQL editor. The public site can add a lead and nothing else. Read signups in the Supabase dashboard (Table Editor > leads).

## Deploy

`npx vercel --prod`. Commit `.env.production`: both values are public by design. For a custom domain, set `SITE_HOST` (e.g. `taskready.com`) in Vercel so social cards use it.
