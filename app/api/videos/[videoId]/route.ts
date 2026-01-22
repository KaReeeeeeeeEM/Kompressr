import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '../../../../lib/mongoose';
import Video from '../../../../models/video';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ videoId: string }> }) {
  await dbConnect();
  const { videoId } = await params;
  const doc = await Video.findOne({ videoId }).lean();
  if (!doc) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json(doc);
}
