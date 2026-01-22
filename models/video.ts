import mongoose from 'mongoose';

const { Schema } = mongoose;

export type VideoDoc = {
  videoId?: string;
  originalName?: string;
  originalPath?: string;
  compressedPath?: string;
  status?: 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED' | string;
  originalBytes?: number;
  compressedBytes?: number;
  targetMb?: number;
  error?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
};

const VideoSchema = new Schema(
  {
    videoId: { type: String, unique: true, index: true },
    originalName: String,
    originalPath: String,
    compressedPath: String,
    status: { type: String, enum: ["UPLOADED", "PROCESSING", "READY", "FAILED"], default: "UPLOADED" },
    originalBytes: Number,
    compressedBytes: Number,
    targetMb: Number,
    error: String,
  },
  { timestamps: true }
);

const existing = (mongoose.models && ((mongoose.models as unknown) as Record<string, mongoose.Model<VideoDoc>>).Video) as mongoose.Model<VideoDoc> | undefined;
const Video = existing || mongoose.model<VideoDoc>('Video', VideoSchema);

export default Video;
