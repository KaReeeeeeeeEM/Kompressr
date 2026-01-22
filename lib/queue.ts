import { Queue } from 'bullmq';
import IORedis from 'ioredis';

type QueueCache = {
  connection: IORedis | null;
  queue: Queue | null;
};

declare global {
  var _videoQueueCache: QueueCache | undefined;
}

const globalAny = global as typeof globalThis & { _videoQueueCache?: QueueCache };

if (!globalAny._videoQueueCache) {
  globalAny._videoQueueCache = { connection: null, queue: null };
}

const cache = globalAny._videoQueueCache;

export function getVideoQueue() {
  if (cache.queue) return cache.queue;
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error('REDIS_URL is not configured');
  }

  cache.connection = new IORedis(redisUrl);
  cache.queue = new Queue('video-compress', { connection: cache.connection });
  return cache.queue;
}
