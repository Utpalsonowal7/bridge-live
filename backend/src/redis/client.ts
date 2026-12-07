import { createClient } from 'redis';

export const redis = createClient({
  url: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379',
  socket: {
    connectTimeout: 5_000,
    reconnectStrategy: (retries) => Math.min(retries * 250, 2_000),
  },
});

redis.on('error', (error) => {
  console.error('Redis connection error:', error.message);
});
