# Deployment

## Worktrees

This repo keeps worktrees under the gitignored `.worktrees/`:

```sh
git worktree add .worktrees/<name> -b <name>
cd .worktrees/<name>
npm ci
```

Remove when done: `git worktree remove .worktrees/<name>`.

## Containers

`Dockerfile` builds the Next.js standalone server as `node:24-alpine`, non-root.

```sh
docker build -t baseline .
docker run --rm -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=... \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
  -e SUPABASE_SERVICE_ROLE_KEY=... baseline
```

`docker build --target test .` runs `npm test` inside the image.

`compose.yaml` runs `api` plus a Postgres `db` with `supabase/schema.sql`
applied. Plain Postgres has no `auth` schema, so `docker/init/00-auth-stub.sql`
creates `auth.users` first; sign-in still needs Supabase Auth:

```sh
npx supabase start   # db + auth + rest on :54321
docker compose --env-file .env.local up --build
```

## CI (`/.github/workflows/ci.yml`)

| job | runs |
|---|---|
| `unit` | `npm test` |
| `integration` | local Supabase stack, applies `schema.sql`, runs `npm test` in the image, boots the container against the stack, curls `/` |
| `image` | builds and pushes to `ghcr.io/<repo>` on main/tags |
| `deploy-vercel` | `vercel build --prod` + `vercel deploy --prebuilt --prod` on main or manual dispatch; optional `domain` input aliases the deployment |

Secrets/vars to configure:

- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (secrets)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (repo vars; baked into the image)

Manual deploy with a domain: Actions → CI → Run workflow → `domain` = `example.com`.
