# Kompressr

A modern video compression platform built with Next.js. Upload large videos and let our background worker compress them down to your target size cap, then stream or download the optimized result.

## Features

- **Easy Upload**: Drag and drop or select video files up to 10GB.
- **Background Compression**: CPU-intensive ffmpeg processing runs in a separate worker process to keep the web interface responsive.
- **Real-time Progress**: Monitor upload and compression status in real-time.
- **Stream & Download**: Preview compressed videos inline and download the optimized MP4.
- **Storage Efficient**: Original videos are automatically deleted after compression to minimize storage usage.

## Tech Stack

- **Frontend**: Next.js 15 with React and Tailwind CSS
- **Backend**: Next.js API routes
- **Database**: MongoDB with Mongoose
- **Queue**: Redis with BullMQ for job queuing
- **Compression**: ffmpeg for video processing
- **Deployment**: Ready for Vercel or any Node.js hosting

## Prerequisites

- Node.js 18+
- MongoDB (local or cloud)
- Redis (local or cloud)
- ffmpeg and ffprobe installed on your system

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd kompressr
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env.local` file in the project root:
   ```env
   MONGO_URL=mongodb://127.0.0.1:27017/kompressr
   REDIS_URL=redis://127.0.0.1:6379
   TARGET_MB=200
   MAX_UPLOAD_GB=10
   ```

4. Ensure MongoDB and Redis are running.

## Usage

1. Start the Next.js development server:
   ```bash
   npm run dev
   ```

2. In a separate terminal, start the worker:
   ```bash
   npm run dev:worker
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

4. Upload a video file and watch it compress!

## API Endpoints

- `GET /api/videos` - List all video metadata
- `POST /api/videos/upload` - Upload a video file
- `GET /api/videos/:videoId` - Get video status
- `GET /api/videos/:videoId/play` - Stream compressed video
- `GET /api/videos/:videoId/download` - Download compressed video

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGO_URL` | MongoDB connection string | Required |
| `REDIS_URL` | Redis connection string | Required |
| `TARGET_MB` | Target compressed size in MB | 200 |
| `MAX_UPLOAD_GB` | Maximum upload size in GB | 10 |

## Scripts

- `npm run dev` - Start Next.js development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run dev:worker` - Start the compression worker
- `npm run lint` - Run ESLint

## Architecture

- **Web Interface**: Handles uploads, displays progress, and serves compressed videos.
- **API Routes**: Manage video metadata and file operations.
- **Worker Process**: Runs ffmpeg compression jobs from the queue.
- **Storage**: Temporary storage for uploads; originals deleted post-compression.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT
