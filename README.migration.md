Migration notes — Kompressr (Next.js) with worker

What was implemented

- Next API routes:
  - GET /api/videos — list metadata
  - POST /api/videos/upload — multipart upload, stores file in uploads/original, creates Video doc, enqueues job to Redis/bullmq
  - GET /api/videos/:videoId/play — streams compressed file when READY
  - GET /api/videos/:videoId/download — downloads compressed file when READY
- Worker script in `scripts/worker.js` that consumes the `video-compress` queue and runs ffmpeg compression using `video-compression/server/utils/ffmpeg.js`.
- Video Mongoose model at `models/video.ts` (same schema as original server)

Environment variables

Create a `.env` file at project root with:

MONGO_URL=mongodb://127.0.0.1:27017/video_compress_demo
REDIS_URL=redis://127.0.0.1:6379
TARGET_MB=200
MAX_UPLOAD_GB=10
PORT=6000

Requirements

- Redis running and accessible at REDIS_URL
- MongoDB running and accessible at MONGO_URL
- ffmpeg and ffprobe installed and available on PATH

Scripts

- Install deps:
  npm install
- Run Next dev server:
  npm run dev
- Run worker (separate terminal):
  npm run dev:worker

Notes

- Worker intentionally runs separately because ffmpeg is CPU-bound and should not run inside Next serverless functions.
- Ensure uploads/ directory is writable. Uploaded files are stored in uploads/original and compressed outputs in uploads/compressed.
