# venora-web

The web app for Venora, a booking and management app for sports venues in the Philippines: the guest booking pages, Venora Business for owners and staff, and Venora Admin for the platform team.

## Requirements

- Node.js 20.9 or later and pnpm
- The Venora API ([venora-api](https://github.com/princeprog/venora-api)) running on http://localhost:8080

## Run

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. Requests to `/api/*` go to the API; set `VENORA_API_URL` to use another address.

## Check

```sh
pnpm typecheck
pnpm lint
pnpm build
pnpm test:e2e
```

`pnpm test:e2e` needs `venora-api` checked out next to this folder and a PostgreSQL database named `venora-db-e2e`. Playwright starts the API with its `e2e` profile on port 8081, which empties and migrates that database, and a production build of this app on port 3100.
