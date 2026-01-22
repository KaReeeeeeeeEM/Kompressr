import 'dotenv/config';
import path from 'path';
import fs from 'fs';
import mongoose from 'mongoose';
import IORedis from 'ioredis';
import { Worker } from 'bullmq';

import Video from '../models/video';
import { compressToMaxMb } from '../lib/ffmpeg';

const MONGO_URL = process.env.MONGO_URL ?? process.env.MONGODB_URI;
const REDIS_URL = process.env.REDIS_URL;
const TARGET_MB = Number(process.env.TARGET_MB || 200);

if (!MONGO_URL || !REDIS_URL) {
  console.error('Please set MONGO_URL (or MONGODB_URI) and REDIS_URL in env');
  process.exit(1);
}

await mongoose.connect(MONGO_URL);
const connection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });

const baseDir = process.cwd();
const compressedDir = path.join(baseDir, 'uploads/compressed');
fs.mkdirSync(compressedDir, { recursive: true });

new Worker(
  'video-compress',
  async (job) => {
    const { videoId } = job.data as { videoId: string };

    const doc = await Video.findOne({ videoId });
    if (!doc) throw new Error('Video doc not found');

    await Video.updateOne({ videoId }, { status: 'PROCESSING', error: null });

    const outputPath = path.join(compressedDir, `${videoId}.mp4`);

    try {
      if (!doc.originalPath) {
        throw new Error('Original path not found');
      }

      const result = await compressToMaxMb({
        inputPath: doc.originalPath,
        outputPath,
        maxMb: doc.targetMb || TARGET_MB,
      });

      await Video.updateOne(
        { videoId },
        {
          status: 'READY',
          compressedPath: outputPath,
          compressedBytes: result.compressedBytes,
          error: result.warning || null,
        }
      );

      // Delete the original file to save storage
      try {
        fs.unlinkSync(doc.originalPath);
      } catch (err) {
        console.warn('Failed to delete original file:', err);
      }

      return result;
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Unknown error';
      await Video.updateOne({ videoId }, { status: 'FAILED', error: errorMessage });
      throw e;
    }
  },
  { connection, concurrency: 1 }
);

console.log('Worker running (concurrency=1).');
