# For Mum 💐

An app for sending flowers to the people who matter.

A single-file web recreation of the bouquet-building concept: pick flowers stem by stem and watch the bouquet grow in the vase, swap vases, see the price update live, wrap it in kraft paper with a ribbon, write a note, and get the "Arrived" moment with her reply.

## Run it

Open `index.html` in any browser. No build step, no dependencies — all artwork is hand-drawn inline SVG.

## How it works

- **Pick** — tap a flower in the bottom tray (peony, dahlia, delphinium, daisy, tulip, rose, ranunculus, anemone, billy buttons, eucalyptus) and it pops into the vase; the bouquet fans out as it grows. 🎲 adds a surprise handful.
- **Vase** — tap the vase (or 🏺) to cycle cobalt → terracotta → cream → sage.
- **Price** — the black "Wrap $…" pill appears from the second stem and updates per flower.
- **Wrap** — the bouquet is wrapped in kraft paper with a red ribbon; write her a note.
- **Arrived** — delivery confirmation with her reply bubble, then send more.

## Notes

Inspired by a concept demo by [@heysatya_](https://x.com/heysatya_/status/2135724730506518775). This is an independent recreation: all code and flower/vase artwork were written from scratch for this project, no assets were copied from the original.

## Server

`server/` is a zero-dependency Node (>= 22) API with built-in SQLite:
manageable catalog (flowers, vases, wraps, ribbons) with seed data, accounts,
bouquets saved under your name, share links, and recipient claim + reply.

```bash
DEV_AUTH=1 ADMIN_TOKEN=change-me node server/index.mjs
# http://localhost:3000  (API under /api, see docs/ARCHITECTURE.md)
```

Login is pluggable: email code today, WeChat mini-program login
(`wx.login`) once `WECHAT_MINI_APPID` / `WECHAT_MINI_SECRET` are set.
Website WeChat QR login needs an enterprise entity, so it is deferred.
Design notes and roadmap: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Live demo (static): https://bg2010yang-ai.github.io/flowers-diy/
