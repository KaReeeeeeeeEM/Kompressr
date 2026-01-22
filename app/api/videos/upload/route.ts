/* eslint-disable @typescript-eslint/no-explicit-any */
export const runtime = 'nodejs';

import dbConnect from '../../../../lib/mongoose';
import Video from '../../../../models/video';
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { nanoid } from 'nanoid';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';

export async function POST(req: Request) {
  await dbConnect();
  const baseDir = process.cwd();
  const originalDir = path.join(baseDir, 'uploads/original');
  fs.mkdirSync(originalDir, { recursive: true });

  try {
    const formData = await req.formData();
    const file = (formData.get('video') || formData.get('file')) as File | null;
    if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });

    const id = nanoid();
    const originalName = (file as any).name || `upload_${id}`;
    const ext = path.extname(originalName) || '.mp4';
    const filename = `${id}${ext}`;
    const dest = path.join(originalDir, filename);

    // write file buffer to disk
    const arrayBuffer = await file.arrayBuffer();
    await fs.promises.writeFile(dest, Buffer.from(arrayBuffer));

    const doc = new Video({
      videoId: id,
      originalName,
      originalPath: dest,
      status: 'PROCESSING',
      originalBytes: Number((file as any).size) || 0,
      targetMb: Number(process.env.TARGET_MB || 200),
    });
    const saved = await doc.save();

    // enqueue job
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
      const connection = new IORedis(redisUrl);
      const queue = new Queue('video-compress', { connection: connection as any } as any);
      await queue.add('compress', { videoId: id });
      await connection.quit();
    } else {
      console.warn('REDIS_URL not set; worker will not be enqueued');
    }

    return NextResponse.json({ videoId: saved.videoId, status: saved.status }, { status: 202 });
  } catch (err: any) {
    console.error('Upload error', err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
