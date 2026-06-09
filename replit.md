# Lancalling

HD voice calls over local Wi-Fi — zero internet, zero servers, zero tracking.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API + socket.io signaling server (port 8080)
- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile/web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo (React Native) with Expo Router
- API: Express 5 + Socket.io (WebRTC signaling + device discovery)
- DB: PostgreSQL + Drizzle ORM (not yet used — future feature storage)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobile/` — Expo mobile app
  - `app/(tabs)/index.tsx` — main device list / setup screen
  - `app/call.tsx` — active/outgoing call screen (fullscreen modal)
  - `contexts/SocketContext.tsx` — socket.io client, device registry, call signaling
  - `contexts/CallContext.tsx` — call state machine (idle → calling → active)
  - `components/DeviceCard.tsx` — device list item with animated online dot
  - `components/IncomingCallModal.tsx` — incoming call bottom sheet
  - `constants/colors.ts` — design tokens (light + dark)
- `artifacts/api-server/src/` — Express API server
  - `src/lib/socketServer.ts` — socket.io server: device registration, call signaling
  - `src/index.ts` — HTTP server + socket.io attachment

## Architecture decisions

- **No database for MVP**: all device state is in-memory on the signaling server (Map). Devices auto-register on connect and are removed on disconnect. No persistence needed for LAN calling.
- **Socket.io path**: mounted at `/api/socket.io` so it routes through the shared reverse proxy alongside the REST API.
- **Call signaling only — no media**: the MVP routes call control (offer/accept/reject/end) through socket.io. Actual audio requires WebRTC native modules (react-native-webrtc) available via Expo Dev Client.
- **Device name stored in AsyncStorage**: first-launch setup; no accounts/login.
- **Dark-first design**: communication app with a deep navy + teal palette.

## Product

Users open Lancalling on two devices on the same Wi-Fi network. Both devices appear in each other's device list automatically. Tap the phone icon → incoming call notification → accept → in-call screen with mute/speaker/end controls. No internet, no accounts, no tracking.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Socket.io server is in-memory only — device list resets if the API server restarts.
- Audio calling requires a native Expo Dev Client build (react-native-webrtc is a native module). The web preview shows full UI but no audio transport.
- The `app/(tabs)/_layout.tsx` is a bare `<Slot/>` — no tab bar — so the home screen renders at `/` without tabs.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
