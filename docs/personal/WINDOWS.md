# Building the Windows installer

The result is `release/personal/PersonalRecorder-Setup-<version>-x64.exe`. It installs per user,
needs no terminal, server or account, and keeps its data in `%APPDATA%\Personal Recorder`
(recordings and projects are in the `recordings` folder there). Uninstalling leaves that data alone.

## On GitHub (nothing to install)

`.github/workflows/personal-windows.yml` builds everything from source, installs the result, opens
the installed app and attaches the installer to the run. It uses no secrets and publishes nothing.

    git push origin personal-edition
    git tag personal-2.0.0-1 && git push origin personal-2.0.0-1

Then download `PersonalRecorder-windows-x64` from the run on the repository's Actions page.
If the repository is public, any signed-in GitHub user can download it too.

## On this PC

| Need | For |
| --- | --- |
| Node 22 | everything |
| Visual Studio 2022 Build Tools (C++ v143, CMake, Windows SDK) | `wgc-capture`, `cursor-monitor`, `recordly-gpu-export` |
| MSYS2 UCRT64 (make, diffutils, perl, gcc, nasm, pkgconf) | FFmpeg from pinned source; set `RECORDLY_MSYS2_ROOT` |

    npm ci --ignore-scripts
    node node_modules/electron/install.js
    npm run personal:dist

Run this in a Windows checkout, not inside WSL. Packaging stops on purpose if a native helper does
not match its source, or if FFmpeg was not built from the pinned source. Do not bypass that: it is
what keeps the shipped binaries and their licence notices in step.

## Smart App Control

The installer is unsigned. With Smart App Control on, Windows asks a cloud service about each unknown
program and may block it. On the PC this was set up on:

- a locally packaged `PersonalRecorder.exe` was allowed to run;
- the installer built on GitHub (tag `personal-2.0.0-1`) was blocked, and installed normally once
  Smart App Control was turned off;
- MSYS2's `cc1.exe` was blocked, so FFmpeg cannot be compiled there.

The verdict can differ for every new build. If one is blocked, the choices are to sign the installer
with a trusted certificate or to turn Smart App Control off, which Windows may not let you undo
without a reset.

## Checking a build

    node scripts/personal/e2e/tour.mjs <exe> <output folder>
    node scripts/personal/e2e/run.mjs <exe> <output folder>

Both use a throwaway profile and list every remote host the app contacts; the expected list is empty.
`tour` opens Home and each settings page. `run` covers the screen with a test pattern for about 17
seconds, records it, waits for automatic zooms and exports an MP4. Set `E2E_OFFLINE=1` to block remote
hosts as well.

The installed 2.0.0 build passed `run` with `E2E_OFFLINE=1`: recording, automatic zoom and a 1080p MP4
export, with no remote hosts. Microphone, system audio and webcam recording are not covered by it.
