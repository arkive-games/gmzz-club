# GMZZ Club

Independent Lord of the Mysteries club management: accounts, multiple characters,
approved club membership, role-based administration, activity registration and
five-squad / six-member team planning.

**Runtime: one Go API application + PostgreSQL.** The production executable contains
only the API; the WeChat mini-program is the supported client. No Redis or additional
service is required.

## Quick start

Requires Docker Compose, or Go 1.26+, Node 22.12+ and PostgreSQL 17+.

```powershell
Copy-Item .env.example .env
# Set POSTGRES_PASSWORD, WECHAT_APPID and WECHAT_APP_SECRET in .env.
docker compose up --build -d
```

The API listens on http://localhost:19080. Register an account through the mini-program
or an API client, then promote that exact account:

```powershell
docker compose exec app club promote your-username
```

As a platform administrator, open Clubs and tap + to create a club. Choose a game
region and club name; the initial owner defaults to your own account. Search a
nickname or username to replace it with another registered user. Exactly one owner
is selected at creation, and the creator joins only when selected. Other users apply
from the club list; the club owner/administrator reviews applications in Members.
Users can bind their own characters from the character list.

Compose reads `.env` automatically. The Go program reads process environment
variables; it does not implicitly load `.env`.

## Local development (PowerShell)

```powershell
docker compose up -d db
$env:DATABASE_URL = 'postgres://club:change-me@localhost:55432/club?sslmode=disable'
npm ci
go run .
```

For the optional browser client, run `npm run build` and `npm run dev` in another
terminal; Vite proxies `/api` to the Go server on port 19080. For a production binary:

```powershell
npm run build
go build -trimpath -o club.exe .
./club.exe
```

Set `COOKIE_SECURE=true` when serving behind an HTTPS reverse proxy. `PORT` defaults
to 19080. The compose application binds to localhost; put it behind your existing
reverse proxy when deploying. Use a URL-safe database password in the compose URL,
or provide a properly encoded `DATABASE_URL` if configuring the binary directly.

## Checks

```powershell
npm run build
go vet ./...
go test ./...
# Integration tests create and drop an isolated schema, never existing tables:
$env:TEST_DATABASE_URL = $env:DATABASE_URL
go test ./server -count=1 -v
```

Browser verification uses `npx playwright test` with a running app and PostgreSQL;
see `web/e2e/` for the complete workflow. Tests create identifiable test accounts
and a test club. They do not require or modify existing user accounts.

To create a populated local preview (18 characters, two activities, saved lineups):

```powershell
node scripts/seed-demo.mjs
```

This requires `DATABASE_URL` for the same local database as the running application.
It prints separate platform administrator, owner and member credentials. The script
only accepts a localhost application URL and uses a new fixture namespace each run.

## Layout and data

- `server/`: HTTP routes, authorization, transactional domain rules and schema.
- `server/catalog.json`: small offline game catalog; served by `/api/catalog`.
- `web/src/`: optional React browser client and shared loadout editors.
- `miniapp/`: WeChat mini-program client built with Taro 4 + React + TypeScript + NutUI React Taro.
- `docs/design.md`: accepted behavior, permission rules and persistence decisions.
- `scripts/sync-catalog.mjs`: regenerates the catalog from a local `data-gmzz` checkout.

```powershell
npm run catalog:sync -- E:/arkive-games/data-gmzz
py -3 scripts/sync-miniapp-icons.py E:/arkive-games/resource-gmzz E:/arkive-games/resource-gmzz-fate
```

The icon sync requires Pillow and searches the resource folders in order. The
Fate checkout supplies Roselle's portrait if it is absent from the base checkout.
Bundled PNG thumbnails keep inventory grids independent of remote image requests.

Character avatars use the original colored game textures from
`C7/Content/Arts/UI_2/Resource/Character_2/NotAtlas/Profession/` and
`SimplifyCareers/UI_Character_Icon_HeadArbiter` under the same `NotAtlas` root.
The PNGs in `miniapp/src/assets/pathways/` are resized without recoloring and
mapped by profession ID in `CharacterAvatar.tsx`.

Catalog provenance: Arkive GMZZ `equipment/equipment.json`, `score/talents.json`,
`relics/relics.json`, `secretpartners/secretpartners.json`, `fellows/fellows.json`.
The extracted game data is CC BY-NC 4.0, credited to Arkive / Yihao Liu (tc-imba).
It is included for noncommercial use. No existing Arkive source files are copied.

## WeChat mini-program

```powershell
cd miniapp
npm install
$env:TARO_APP_API_BASE = 'https://club.example.com'
npm run dev:weapp
```

Open `miniapp/` in WeChat DevTools. Before building for release, set `TARO_APP_API_BASE` to `https://gmzz-club-api.tc-imba.com`, then run `npm run build:weapp`. The mini-program keeps the club visual language, uses native Taro components, and implements team movement with touch events. See [`docs/miniapp.md`](docs/miniapp.md) for API host, HTTPS and session notes.

