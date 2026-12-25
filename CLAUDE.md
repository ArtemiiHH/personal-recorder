# Personal Recorder

A personal, fully local Windows edition of [Recordly](https://github.com/webadderallorg/Recordly)
(Electron, React, Pixi.js, TypeScript; AGPL-3.0). Work happens on `personal-edition`.

## Rules

- Keep upstream files unmodified where possible, so updates merge cleanly. Prefer an entry in
  `scripts/personal/edition.ts` or a file under a `personal` folder.
- No accounts, telemetry, cloud services or automatic updates. The app must work offline. Network
  access is only for something the user explicitly starts, such as downloading a caption model.
- Never draw a watermark or branding on exports.
- Keep `LICENSE.md`, `THIRD_PARTY_NOTICES.md`, `TRADEMARKS.md`, the packaged `licenses` folder and
  the credit in Settings > About. Do not use Recordly's name or logo as this app's branding.
- Do not bypass the native helper and FFmpeg provenance checks in packaging.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run personal:dev` | Run from source with hot reload |
| `npm run personal:build` | Type-check and build |
| `npm run personal:dist` | Build native helpers and the installer (Windows only) |
| `npm run typecheck`, `npm run lint`, `npm test` | Checks |
| `npx vitest --run src/personal` | Quick check that the overrides still fit |

Plain `npm run dev` and `npm run build` still produce upstream's Recordly.
After `npm ci --ignore-scripts`, run `npm run install:ffmpeg` or six test files fail.
`npm run i18n:check` already fails upstream. `npm test` can be split with `--shard=1/3`.

## How the edition works

`RECORDLY_EDITION=personal` turns on the Vite plugin in `scripts/personal/edition.ts`. It swaps whole
modules for stand-ins and applies exact text patches. The build fails if a target moves or a patch
stops matching.

| Path | Contents |
| --- | --- |
| `src/personal/identity.json` | App name, ID and executable name |
| `scripts/personal/edition.ts` | Every module swap and patch |
| `src/personal/stubs/`, `electron/personal/` | Stand-ins |
| `src/personal/contracts.ts` | Type check that stand-ins fit what they replace |
| `electron-builder.personal.cjs` | Installer settings, on top of `electron-builder.json5` |
| `build/personal/icon.svg` | App icon source; regenerate with `scripts/personal/icons.mjs` |
| `scripts/personal/e2e/` | Checks that drive the real Windows app |
| `.github/workflows/personal-windows.yml` | Builds the installer on GitHub |

Upstream files with personal lines: `vite.config.ts`, `package.json`, `tsconfig.node.json`,
`scripts/smoke-packaged-binaries.mjs`.

Changing `appId` or `productName` after installing makes Windows treat it as a different app;
`productName` also moves the data folder.

## Architecture

| Area | Where |
| --- | --- |
| Main process, windows, tray | `electron/main.ts`, `electron/windows.ts` |
| Renderer to main bridge | `electron/preload.ts`, types in `electron/electron-env.d.ts` |
| IPC handlers | `electron/ipc/handlers.ts`, `electron/ipc/register/` |
| Recording | `src/hooks/use*Recorder*.ts`, `electron/ipc/recording/` |
| Recording controls | `src/components/launch/` |
| Editor, timeline, preview | `src/components/video-editor/` |
| Export | `src/lib/exporter/`, `electron/ipc/export/` |
| Native Windows helpers (C++) | `electron/native/` |
| Storage locations | `electron/appPaths.ts` |
| Text | `src/i18n/locales/` |

## Making changes

- **New feature:** put it in its own file under `src/personal/` and hook it in with one patch.
- **Different default** (zoom, cursor, export): PIPELINES.md lists the constants. Patch the value in
  `edition.ts` instead of editing upstream's file.
- **Remove something:** swap its component for `stubs/nothing.tsx` and add it to `contracts.ts`.
- **Bug fix in upstream code:** edit the file directly in a small commit of its own, and consider
  offering it upstream.
- Visual changes must look the same in preview and in every export route.

## More

- [docs/personal/PIPELINES.md](docs/personal/PIPELINES.md): recording, zoom, cursor and export
- [docs/personal/WINDOWS.md](docs/personal/WINDOWS.md): building and checking the installer
- [docs/personal/UPSTREAM.md](docs/personal/UPSTREAM.md): pulling upstream updates
- [docs/personal/AUDIT.md](docs/personal/AUDIT.md): what upstream did before any change
