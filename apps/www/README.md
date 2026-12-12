# Prompt Hub web app

A TanStack Start and React 19 app with file-based routing, server-rendered pages, Tailwind CSS 4 and shared [UI components](../../packages/ui). Vite builds the client and Nitro server.

## Run locally

Use Node.js 22.12.0 or later and pnpm 10.27.0. From the repository root, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm --filter www dev
```

Open [localhost:3000](http://localhost:3000). Development uses [sample prompts](./src/lib/prompts/mock.ts) when both Notion variables are absent. For real data, copy [.env.example](./.env.example) to `apps/www/.env`, configure `NOTION_TOKEN` and `NOTION_DATABASE_ID`, and restart. See the [Notion setup guide](../../docs/notion-setup.md).

Both values are server-only. Set the public origin in `VITE_SITE_URL` before building. `VITE_GA_ID` is optional. Missing production credentials, partial configuration and service failures show an unavailable state. An empty connected database has its own empty state.

## How the wall works

- [Server functions](./src/server/prompts.ts) read from the configured database. The [Notion adapter](./src/lib/prompts/notion.ts) shares concurrent list requests and checks visibility on detail pages.
- [Search](./src/lib/prompts/search.ts) indexes the entire available collection. The [wall](./src/components/prompts/prompt-wall.tsx) renders 24 cards at a time. The URL retains filters and expanded counts. Shared prompts use a clean `/p/<id>` link.
- Cards support native audio controls and manual video playback. The [detail gallery](./src/components/prompts/prompt-gallery.tsx) also supports mixed media, image zoom and keyboard navigation.
- Theme selection follows the system until the user overrides it. When storage is unavailable, changes apply to the current page session.

## Checks

Run `pnpm lint`, `pnpm check-types`, `pnpm test` and `pnpm build` from the root. Tests use mocked service responses and browser APIs. The default Node server runs from `apps/www/.output/server/index.mjs`. Deployment details are in the [root README](../../README.md).
