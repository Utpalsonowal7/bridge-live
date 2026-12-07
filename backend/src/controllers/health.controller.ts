import { sql } from 'drizzle-orm';
import type { RequestHandler } from 'express';
import { db } from '../db/client.js';
import { redis } from '../redis/client.js';
import { sendApiResponse } from '../utils/api-response.js';

export const getLiveness: RequestHandler = (_request, response) => {
  sendApiResponse(response, 200, { status: 'ok' }, 'API is alive');
};

export const getReadiness: RequestHandler = async (_request, response) => {
  const dependencies = await Promise.allSettled([db.execute(sql`select 1`), redis.ping()]);
  const postgres = dependencies[0].status === 'fulfilled' ? 'ok' : 'unavailable';
  const redisStatus = dependencies[1].status === 'fulfilled' ? 'ok' : 'unavailable';
  const ready = postgres === 'ok' && redisStatus === 'ok';

  sendApiResponse(
    response,
    ready ? 200 : 503,
    {
      status: ready ? 'ok' : 'degraded',
      dependencies: { postgres, redis: redisStatus },
    },
    ready ? 'Dependencies are ready' : 'One or more dependencies are unavailable',
  );
};
