# TaskReady

Paste a job description, get a take-home assessment designed to be done with AI: task and data, time limit, AI-use policy, anchored rubric and a 15-minute walkthrough script. Edit it in the browser, then copy or print the candidate version and the interviewer version separately.

It runs on your own computer with a local model. No accounts, no API keys, no cost per pack.

## Run

```sh
git clone https://github.com/drakeg/taskready
cd taskready
docker compose up -d
```

Open http://localhost:8100. The first start downloads the model (3.3 GB) and Ollama. Packs are saved in a Docker volume and survive restarts. `docker compose down` stops everything.

On an M2 MacBook Air with 16 GB, a pack takes about 90 seconds. Docker needs roughly 6 GB of memory.

## Options

Set these in a `.env` file next to `compose.yaml`:

| Name | Effect |
| --- | --- |
| `AI_MODEL` | Another [Ollama model](https://ollama.com/library), e.g. `qwen3.5:9b`. Bigger is better and slower. Default `qwen3.5:4b`. |
| `AI_BASE_URL` | Any server that speaks the OpenAI chat API, e.g. `http://host.docker.internal:11434/v1` for Ollama installed on the Mac itself. That uses the GPU, which Docker can't. |
| `PORT` | Default 8100. |

## How packs are written

Small models lose track of their own facts, so `lib/generate.js` splits the work. The model writes the scenario and figures, and the app builds the table and works out totals and changes. The model then writes the rubric from that finished data, and the app retries if it uses figures that aren't there. The four questions every task asks are fixed text. Still check a pack before a candidate sees it.

## Develop

```sh
npm install
npm test
npm run build && npm start   # expects Ollama on localhost:11434
```

## Hosting it

The repo also deploys to Vercel with a Neon database (`DATABASE_URL`). Without a model it shows the instructions above. Set `AI_BASE_URL`, `AI_MODEL` and `AI_API_KEY` to turn on the generator there, and `STRIPE_SECRET_KEY` to charge $49 per role after the first pack. Redeploy after changing any of them.
