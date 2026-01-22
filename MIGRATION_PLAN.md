# Migration Plan: MERN Video Compressor → Kompressr (Next.js)

## Goal
Rebuild the existing MERN video compressor (located at `../video-compression`) inside the `Kompressr` Next.js app while preserving the same user workflows: upload a video, process it in the background, and stream/download the compressed result.

## Source Architecture Recap (`video-compression`)
- **Client**: Vite + React SPA (`client/`) responsible for uploads, progress, polling `/api/videos/:id`, and playback/downloading.
- **API server**: Express + Multer + Mongoose + BullMQ (`server/`). Routes:
  - `POST /api/videos/upload` – saves file, creates `Video` doc, enqueues `video-compress` job.
  - `GET /api/videos/:videoId` – returns metadata & status.
  - `GET /api/videos/:videoId/play` – streams compressed MP4.
  - `GET /api/videos/:videoId/download` – forces download.
- **Worker**: `server/worker.js` uses BullMQ + ffmpeg helper (`server/utils/ffmpeg.js`) to compress original uploads and update Mongo.
- **Shared model**: `server/models/Video.js` (Mongoose schema).

## Target Architecture (`Kompressr`)
- **Next.js App Router** hosts the UI (`app/page.tsx`) and API routes under `app/api/videos/**`.
- **Persistence**: Same MongoDB schema using `models/video.ts` and `lib/mongoose.ts` for cached connections.
- **Uploads**: Saved under `uploads/original` relative to repo root; compressed files under `uploads/compressed`.
- **Background processing**: Dedicated worker script (`scripts/worker.js`) running BullMQ + ffmpeg, sharing code with API routes.

## Migration Steps
1. **Environment prep**
   - Ensure Redis, MongoDB, ffmpeg, and ffprobe are installed and accessible.
   - Align env vars in `.env` (root): `MONGO_URL`, `REDIS_URL`, `TARGET_MB`, `MAX_UPLOAD_GB`, `PORT`. Make `lib/mongoose.ts` fall back to `MONGO_URL` so both worker and API use the same variable.

2. **Shared code**
   - Copy/port `server/models/Video.js` → `models/video.ts` (already present) and ensure worker/API both import the same compiled JS (consider generating `.js` or using `ts-node/tsx`).
   - Bring over `server/utils/ffmpeg.js` into `lib/ffmpeg.ts` (or similar) to avoid cross-repo imports. Export helpers used by both worker and any diagnostics.

3. **API routes**
   - Implement the following in `app/api/videos`:
     - `GET /api/videos` (already lists docs) – keep as reference endpoint.
     - `GET /api/videos/[videoId]` – mirror Express handler returning metadata.
     - `POST /api/videos/upload` – replace Express+Multer logic with a Next-compatible multipart parser (e.g., Formidable by piping `req.body` into it). Ensure it writes to `uploads/original`, creates a `Video` doc, enqueues the BullMQ job, and returns 202 with ids/status.
     - `GET /api/videos/[videoId]/play` & `/download` – stream or sendBuffer with appropriate headers (present but ensure streaming works).

4. **Worker**
   - Update `scripts/worker.js` so it imports the local model/util files (not from `../video-compression/...`).
   - Ensure TypeScript can run: either transpile `models/video.ts` & ffmpeg helper to JS or run worker with `tsx`.
   - Mirror the logic from MERN worker: fetch doc, set `PROCESSING`, run ffmpeg compression, update `compressedPath/Bytes`, handle errors, optional cleanup.

5. **Frontend UI**
   - Recreate `client/src/App.jsx` experience inside `app/page.tsx` (or split components). Key pieces:
     - File picker + target cap display.
     - Upload button that posts to `/api/videos/upload` with progress (use Fetch/XHR). Show upload % while in-flight.
     - Poll `/api/videos/{id}` until status is READY/FAILED.
     - Display original/compressed sizes, errors, video element for playback via `/api/videos/{id}/play`, and download link.
     - Tailwind/utility classes can be ported for styling.

6. **Testing & validation**
   - Run `pnpm dev` (Next) and `pnpm dev:worker` (worker) in separate terminals.
   - Upload sample videos, ensure Mongo documents update, Redis jobs complete, and UI reflects statuses.
   - Verify large-file limits, error handling, and fallback compression path.

## Notes & Pitfalls
- App Router Request objects differ from Express; we have to manually convert the `ReadableStream` into a Node stream for Formidable/Busboy.
- Keep uploads directory writable and ensure Next dev server has filesystem access (no serverless restrictions locally).
- Avoid importing server-only modules in React components; isolate worker/API code to server contexts.
- Consider wrapping queue access in a helper to avoid creating/closing Redis connections on every request (use shared connection or job scheduler service).
