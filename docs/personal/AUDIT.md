# Baseline audit (upstream 58d2c41f, Recordly 2.0.0)

## Result

The unmodified app was built and driven on Windows 11 (26300, i5-1235U, Iris Xe):
screen recording, automatic zoom (3 zooms from 3 scripted clicks), cursor
smoothing/motion blur and a 1080p30 H.264 MP4 export all worked.
It ran unpackaged (`electron .` on a production Vite build), with upstream's
prebuilt native helpers and the downloaded development FFmpeg.

Linux baseline: `tsc` clean. The full Vitest run had 15 failures, all in six
files that need the bundled FFmpeg; those six pass (51/51) after
`npm run install:ffmpeg`.

## Watermark

There is none. No exporter layer (`modernFrameScene.ts`, `legacyFrameBackend.ts`,
`legacyFrameComposite.ts`), FFmpeg filter graph or native helper argument draws
branding, git history contains no such code, and frames sampled from a real
export are clean. "watermark" in the source only means a byte high-water mark.

## Windows build dependencies

| Need | For |
| --- | --- |
| Node 22.22.2+ | everything |
| VS 2022 Build Tools: C++ v143, CMake, Windows SDK | `wgc-capture`, `cursor-monitor`, `recordly-gpu-export` |
| MSYS2 UCRT64 (gcc, nasm, pkgconf, make, diffutils, perl) | FFmpeg/FFprobe from pinned source |
| CUDA + NVIDIA Video Codec SDK (optional) | rebuilding the CUDA compositor; a prebuilt one is committed |

- The committed `wgc-capture.exe` is older than its source. It runs, but
  `build:windows-capture` and packaging reject it, so packaging needs the C++ tools.
- Packaging also rejects the downloaded FFmpeg and requires `npm run build:ffmpeg-source`.
- Windows Smart App Control blocks unsigned, unknown executables. When it is on
  it blocks the MSYS2 compiler (`cc1.exe`) and can block locally built programs.

## Licence

Source is AGPL-3.0. `TRADEMARKS.md` asks forks to use a distinct name and icon.
Keep `LICENSE.md`, `THIRD_PARTY_NOTICES.md`, `TRADEMARKS.md` and the generated
`licenses/` resources. Distributing the app to others requires offering its source.
