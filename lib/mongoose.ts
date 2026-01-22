/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI ?? process.env.MONGO_URL;

if (!MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI or MONGO_URL environment variable inside .env.local');
}

type Cached = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
   
  var _mongooseCache: Cached | undefined;
}

const globalAny: any = global;

if (!globalAny._mongooseCache) {
  globalAny._mongooseCache = { conn: null, promise: null } as Cached;
}

const cache: Cached = globalAny._mongooseCache;

async function dbConnect() {
  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(MONGODB_URI as string).then((mongooseInstance) => {
      return mongooseInstance;
    });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

export default dbConnect;
