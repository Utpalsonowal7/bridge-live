import { Router } from 'express';
import { createRoom, getRoom, issueRoomToken } from '../controllers/rooms.controller.js';
import { rateLimit } from '../redis/rate-limit.js';

export const roomRouter = Router();

roomRouter.post(
  '/rooms',
  rateLimit({ bucket: 'create-room', limit: 5, windowSeconds: 60 }),
  createRoom,
);

roomRouter.get(
  '/rooms/:roomId',
  rateLimit({ bucket: 'read-room', limit: 60, windowSeconds: 60 }),
  getRoom,
);

roomRouter.post(
  '/rooms/:roomId/token',
  rateLimit({ bucket: 'join-room', limit: 20, windowSeconds: 60 }),
  issueRoomToken,
);
