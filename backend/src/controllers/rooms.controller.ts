import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Request, RequestHandler } from 'express';
import { db } from '../db/client.js';
import { callRooms } from '../db/schema.js';
import {
  createJoinToken,
  ensureMediaRoom,
  liveKitServerUrl,
  roomService,
} from '../services/livekit.js';
import { ApiError } from '../utils/api-error.js';
import { sendApiResponse } from '../utils/api-response.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return uuidPattern.test(value);
}

function getBody(request: Request): Record<string, unknown> | undefined {
  const body: unknown = request.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return undefined;
  return body as Record<string, unknown>;
}

export const createRoom: RequestHandler = async (request, response) => {
  const body = request.body === undefined ? {} : getBody(request);
  if (!body) throw new ApiError(400, 'Expected a JSON object', { code: 'invalid_request' });

  const requestedTitle = body.title;
  if (requestedTitle !== undefined && typeof requestedTitle !== 'string') {
    throw new ApiError(400, 'title must be a string', { code: 'invalid_title' });
  }
  const title = (requestedTitle as string | undefined)?.trim() || 'Quick call';
  if (title.length > 100) {
    throw new ApiError(400, 'title must be at most 100 characters', { code: 'invalid_title' });
  }

  const requestedLimit = body.maxParticipants;
  if (
    requestedLimit !== undefined &&
    (!Number.isInteger(requestedLimit) || Number(requestedLimit) < 2 || Number(requestedLimit) > 10)
  ) {
    throw new ApiError(400, 'maxParticipants must be between 2 and 10', {
      code: 'invalid_participant_limit',
    });
  }
  const maxParticipants = Number(requestedLimit ?? 10);

  const id = randomUUID();
  const livekitRoomName = `call-${id}`;
  try {
    await roomService.createRoom({
      name: livekitRoomName,
      maxParticipants,
      emptyTimeout: 600,
      departureTimeout: 30,
    });
  } catch (error) {
    throw new ApiError(503, 'Could not create the call room', {
      code: 'media_service_unavailable',
      cause: error,
    });
  }

  try {
    const [room] = await db
      .insert(callRooms)
      .values({ id, livekitRoomName, title, maxParticipants })
      .returning();
    if (!room) throw new Error('Drizzle did not return the created room');
    sendApiResponse(response, 201, { room, participantLimit: maxParticipants }, 'Room created');
  } catch (error) {
    try {
      await roomService.deleteRoom(livekitRoomName);
    } catch (cleanupError) {
      console.error(`LiveKit cleanup failed for room ${id}:`, cleanupError);
    }
    throw error;
  }
};

export const getRoom: RequestHandler = async (request, response) => {
  const roomId = request.params.roomId;
  if (!isUuid(roomId)) {
    throw new ApiError(400, 'roomId must be a UUID', { code: 'invalid_room_id' });
  }

  const [room] = await db.select().from(callRooms).where(eq(callRooms.id, roomId)).limit(1);
  if (!room) throw new ApiError(404, 'Call room not found', { code: 'room_not_found' });

  let participantCount = 0;
  try {
    const mediaRooms = await roomService.listRooms([room.livekitRoomName]);
    if (mediaRooms.length > 0) {
      const participants = await roomService.listParticipants(room.livekitRoomName);
      participantCount = participants.length;
    }
  } catch (error) {
    throw new ApiError(503, 'Could not read call room participants', {
      code: 'media_service_unavailable',
      cause: error,
    });
  }

  sendApiResponse(
    response,
    200,
    {
      room: {
        id: room.id,
        title: room.title,
        maxParticipants: room.maxParticipants,
        participantCount,
        createdAt: room.createdAt,
      },
    },
    'Room details',
  );
};

export const issueRoomToken: RequestHandler = async (request, response) => {
  const roomId = request.params.roomId;
  if (!isUuid(roomId)) {
    throw new ApiError(400, 'roomId must be a UUID', { code: 'invalid_room_id' });
  }

  const [room] = await db.select().from(callRooms).where(eq(callRooms.id, roomId)).limit(1);
  if (!room) throw new ApiError(404, 'Call room not found', { code: 'room_not_found' });

  const displayNameValue = getBody(request)?.displayName;
  if (typeof displayNameValue !== 'string') {
    throw new ApiError(400, 'displayName is required', { code: 'invalid_display_name' });
  }
  const displayName = displayNameValue.trim();
  if (!displayName || displayName.length > 40) {
    throw new ApiError(400, 'displayName must be 1 to 40 characters', {
      code: 'invalid_display_name',
    });
  }

  let participantCount: number;
  try {
    await ensureMediaRoom(room.livekitRoomName, room.maxParticipants);
    const participants = await roomService.listParticipants(room.livekitRoomName);
    participantCount = participants.length;
  } catch (error) {
    throw new ApiError(503, 'Could not check call room capacity', {
      code: 'media_service_unavailable',
      cause: error,
    });
  }

  if (participantCount >= room.maxParticipants) {
    throw new ApiError(409, 'Call room is full', { code: 'room_full' });
  }

  const participantIdentity = randomUUID();
  let participantToken: string;
  try {
    participantToken = await createJoinToken(
      room.livekitRoomName,
      participantIdentity,
      displayName,
    );
  } catch (error) {
    throw new ApiError(503, 'Could not create a participant token', {
      code: 'media_service_unavailable',
      cause: error,
    });
  }

  sendApiResponse(
    response,
    200,
    {
      serverUrl: liveKitServerUrl,
      roomId: room.id,
      participantIdentity,
      participantToken,
      expiresInSeconds: 600,
    },
    'Participant token issued',
  );
};
