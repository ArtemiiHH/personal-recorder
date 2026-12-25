# How recording, zoom, cursor and export work

Paths under `VE/` mean `src/components/video-editor/`.

## Recording

1. The floating controls (`src/components/launch/LaunchWindow.tsx`) call `useScreenRecorder`
   (`src/hooks/useScreenRecorder.ts`).
2. On Windows, `startNativeRecorder.ts` asks the main process to run `wgc-capture.exe`
   (`electron/native/wgc-capture`), which uses Windows Graphics Capture and writes H.264 MP4 directly.
   Handlers are in `electron/ipc/recording/handlers/`; process control is in
   `electron/ipc/recording/windows.ts`.
3. If that fails, `startBrowserRecorder.ts` records through Chromium instead. A fixed screen region has
   no such fallback and reports an error.
4. On stop (`useRecorderStop.ts`), separate audio files are merged by `muxNativeWindowsVideoWithAudio`
   and the editor opens.

Each take in `%APPDATA%\Personal Recorder\recordings` has the video, `.cursor.json` (pointer path and
clicks), `.recordly-session.json` and a diagnostics file. The `.recordly*` names are upstream's file
format; keep them so projects stay compatible.

## Automatic zoom

1. `VE/hooks/useCursorTelemetry.ts` loads the recorded pointer data.
2. `VE/hooks/useAutoApplyZooms.ts` runs once on a new, unedited take. Zooms marked by hotkey while
   recording win over suggestions.
3. `VE/timeline/cursorInteractionCandidates.ts` finds clicks, drags and pauses;
   `VE/timeline/zoomSuggestionUtils.ts` groups them into zoom regions.
4. For each frame, `VE/videoPlayback/zoomRegionUtils.ts` works out zoom strength and
   `zoomTransform.ts` / `cursorFollowCamera.ts` position the camera. Preview and export share these.

| To change | Edit |
| --- | --- |
| How far a zoom goes (default level 3 = 1.8×) | `ZOOM_DEPTH_SCALES`, `DEFAULT_AUTO_ZOOM_DEPTH` in `VE/types.ts` |
| Zoom speed, easing and blur | `DEFAULT_ZOOM_IN_DURATION_MS`, `DEFAULT_ZOOM_OUT_DURATION_MS`, `DEFAULT_ZOOM_MOTION_BLUR` in `VE/types.ts` |
| Merging of nearby clicks (2500 ms) | `CLICK_CLUSTER_MERGE_GAP_MS` in `zoomSuggestionUtils.ts` |
| What counts as a pause | `MIN_DWELL_DURATION_MS`, `DWELL_MOVE_THRESHOLD` in `cursorInteractionCandidates.ts` |

## Cursor

The real pointer is left out of the native recording and redrawn, which is why it can be resized and
smoothed afterwards.

- Captured by `electron/ipc/cursor/telemetry.ts` (position), `interaction.ts` (clicks, via
  `uiohook-napi`) and `monitor.ts` (pointer shape, via `cursor-monitor.exe`).
- Smoothed by `VE/videoPlayback/smoothedCursorState.ts` and `cursorMotionSampler.ts`.
- Drawn by `cursorRenderer.ts` with sway (`cursorSway.ts`) and click effects (`cursorClickEffects.ts`).
- Presets are in `VE/cursorMotionPresets.ts`; cursor images load in `cursorAssetRegistry.ts`.

## Export

1. `VE/layout/EditorExportMenu.tsx` starts `VE/export/useExportRunner.ts`, which calls
   `runMp4Export.ts` or `runGifExport.ts`.
2. For MP4, `src/lib/exporter/backendPolicy.ts` ranks the routes and the exporter falls back down the
   list if one fails:
   - `native-static-layout`: composited by a native helper or FFmpeg. The order is NVIDIA CUDA, then
     Direct3D 11, then FFmpeg (`electron/ipc/export/nativeStaticLayoutRoutePlan.ts`).
   - `breeze-stream`: frames rendered with Pixi are streamed to FFmpeg.
   - `webcodecs`: frames are encoded in Chromium.
3. Frames are drawn by `src/lib/exporter/modernFrameRenderer.ts` and its `modernFrame*.ts` parts.
   GIFs use `gifExporter.ts`.

A visual change must be made in every route that can draw it. If a native route cannot, add a skip
reason in `modernNativeStaticEligibility.ts` so the app picks another route.

No route draws a watermark. Keep it that way when merging upstream (see UPSTREAM.md).
