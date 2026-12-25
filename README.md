# infergate-ui

Web UI for infergate chat: React, TypeScript, Vite and Tailwind.

The UI only talks to the BFF ([infergate-chat](https://github.com/shubhamtyagihkt/infergate-chat)):

- Chat models go through `/v1/agent/chat`, where they can make pictures and check the weather.
- Image models picked directly use `/v1/images/generations`, with size, seed and follow-ups.
- Chats are saved through `/api/chats`. Incognito chats stay in the page's memory.
- Location is asked for only when "Use my location" is turned on. It is rounded to about
  a kilometre, sent with requests and never saved. Browsers allow it on HTTPS or localhost only.

## Develop

Needs Node 20.19 or newer and the BFF on `http://localhost:3000`.

```sh
npm ci
npm run dev      # http://localhost:5173, proxies /v1 and /api to the BFF
```

Set `BFF_URL` to use another address.

## Check

```sh
npm run lint && npm run typecheck && npm test && npm run build
```

Browser tests run every user flow on a desktop (Chromium) and an iPhone (WebKit)
viewport against a mock BFF in `e2e/`:

```sh
npx playwright install chromium webkit   # once
npm run e2e
```
