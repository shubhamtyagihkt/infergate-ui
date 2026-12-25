# infergate-ui

Web UI for infergate chat: React, TypeScript, Vite and Tailwind.

The UI only talks to the BFF ([infergate-chat](https://github.com/shubhamtyagihkt/infergate-chat)).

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
