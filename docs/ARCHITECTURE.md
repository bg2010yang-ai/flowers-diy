# flowers-diy architecture

Goal: pick flowers stem by stem, wrap them, save the bouquet under your
account, send it to someone, and let her open it and see the flowers.

## Form factor decision (personal subject, no company)

WeChat login options researched 2026-12-24:

| Route | Personal subject? | Notes |
| --- | --- | --- |
| Website QR login (open platform website app) | No | Needs mainland enterprise seal on the registration form, 300 CNY developer certification, ICP filing matching the developer entity |
| Mini program `wx.login()` | Yes | Silent code -> openid; personal categories are narrow (tools / life services / social notes), no WeChat Pay, mini program filing required, personal certification 30 CNY |
| Official-account web OAuth | No | Personal accounts only get subscription accounts without web OAuth |

Decision: build the server first with pluggable login. Email-code login works
today; the WeChat mini-program login endpoint is implemented and only needs
`WECHAT_MINI_APPID` / `WECHAT_MINI_SECRET` once a personal mini program is
registered. The recipient does not need to log in to *see* the flowers: the
share link is public, login is only for claiming the bouquet into her
"received" list and replying. If an enterprise entity exists later, website
QR login can be added and accounts merged via unionid (already stored).

## Server

Zero-dependency Node >= 22 (`node:http` + built-in `node:sqlite`), so it runs
anywhere with `node server/index.mjs`. Swap SQLite for Postgres when traffic
or multi-instance deployment requires it; the schema is plain SQL.

### Data model

- `users` — email and/or WeChat openid/unionid, nickname, avatar.
- `catalog_items` — everything manageable: `kind` in flower / vase / wrap /
  ribbon, slug, names (en/zh), price in cents, `art` key the clients map to
  SVG artwork, sort order, active flag. Seeded from `server/seed.mjs`
  (10 flowers, 4 vases, 4 wraps, 3 ribbons).
- `bouquets` — owner, recipient, note, `snapshot` JSON freezing stems, vase,
  wrap, ribbon with names/prices/art at creation time (later catalog edits
  never change a sent bouquet), total, status saved -> sent -> received,
  unguessable `share_token`, recipient reply.
- `login_codes` — short-lived email codes.

### API

- `GET /api/catalog` — grouped active catalog.
- `POST /api/auth/email-code`, `POST /api/auth/email` — email code login
  (`DEV_AUTH=1` echoes the code for local dev; wire an email provider for prod).
- `POST /api/auth/wechat-mini` — `{code}` from `wx.login()`.
- `POST /api/bouquets` (auth) — create from catalog slugs; server prices it.
- `POST /api/bouquets/:id/send` (auth) — returns `share_path`.
- `GET /api/shared/:token` — public bouquet view with sender.
- `POST /api/shared/:token/claim` (auth) — recipient claims + optional reply.
- `GET /api/bouquets/mine`, `GET /api/bouquets/received` (auth).
- `POST|PATCH|DELETE /api/admin/catalog[/:id]` — catalog management,
  `x-admin-token` header must equal `ADMIN_TOKEN`.

Auth tokens are HMAC-signed, 30-day expiry (`JWT_SECRET` env).

## Roadmap

1. ✅ Static bouquet builder (index.html).
2. ✅ Server: catalog + seed, accounts, save/send/receive/reply, admin API.
3. Web client wired to the API: catalog from server, login, my bouquets,
   `/receive/:token` page rendering the shared bouquet.
4. Register personal mini program (filing + category), mini-program client
   reusing the same API and art keys, share card to friends.
5. Production deploy: domain + HTTPS, email provider, Postgres if needed,
   object storage for future photo-real flower assets.
6. Later, with an enterprise entity: WeChat Pay, website QR login, real
   flower delivery operations.
