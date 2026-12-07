import type { RequestHandler } from 'express';
import { ApiError } from '../utils/api-error.js';
import { redis } from './client.js';

const incrementWindowScript = `
  local count = redis.call('INCR', KEYS[1])
  if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
  end
  return { count, redis.call('TTL', KEYS[1]) }
`;

interface RateLimitOptions {
  bucket: string;
  limit: number;
  windowSeconds: number;
}

export function rateLimit(options: RateLimitOptions): RequestHandler {
  return async (request, response, next) => {
    try {
      const result = (await redis.eval(incrementWindowScript, {
        keys: [`rate:${options.bucket}:${request.ip}`],
        arguments: [String(options.windowSeconds)],
      })) as number[];

      const count = Number(result[0]);
      const ttl = Math.max(Number(result[1]), 1);
      if (count > options.limit) {
        response.set('Retry-After', String(ttl));
        return next(new ApiError(429, 'Too many requests', {
          code: 'rate_limit_exceeded',
          details: { retryAfterSeconds: ttl },
        }));
      }
      next();
    } catch (error) {
      next(new ApiError(503, 'The rate limiter is unavailable', {
        code: 'rate_limiter_unavailable',
        cause: error,
      }));
    }
  };
}
