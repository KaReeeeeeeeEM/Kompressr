import dbConnect from '../../../lib/mongoose';
import Video from '../../../models/video';

import { NextResponse } from 'next/server';

export async function GET() {
  await dbConnect();
  try {
    const videos = await Video.find({}).lean();
    return NextResponse.json(videos);
  } catch (err) {
    console.log("Error fetching videos:", err);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  await dbConnect();
  try {
    const body = await request.json();
    const video = await Video.create(body);
    return NextResponse.json(video, { status: 201 });
  } catch (err) {
    console.log("Error creating video:", err);
    return NextResponse.json({ error: 'Failed to create video' }, { status: 500 });
  }
}
