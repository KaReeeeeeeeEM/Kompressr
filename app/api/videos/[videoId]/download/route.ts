export const runtime = 'nodejs';

import dbConnect from '../../../../../lib/mongoose';
import Video from '../../../../../models/video';
import path from 'path';
import fs from 'fs';
import { NextRequest, NextResponse } from 'next/server';

type VideoDoc = {
  status?: 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED' | string;
  compressedPath?: string;
  originalName?: string;
  videoId?: string;
};

export async function GET(_request: NextRequest, { params }: { params: Promise<{ videoId: string }> }) {
  await dbConnect();
  const { videoId } = await params;
  const doc = (await Video.findOne({ videoId }).lean()) as VideoDoc | null;
  if (!doc || doc.status !== 'READY') return NextResponse.json({ error: 'Not ready' }, { status: 404 });

  const filePath = path.resolve(doc.compressedPath || '');
  if (!fs.existsSync(filePath)) return NextResponse.json({ error: 'File not found' }, { status: 404 });

  const filename = doc.originalName ? `${path.parse(doc.originalName).name}.compressed.mp4` : `${doc.videoId}.mp4`;
  const file = await fs.promises.readFile(filePath);
  return new NextResponse(file, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(file.length)
    }
  });
}
