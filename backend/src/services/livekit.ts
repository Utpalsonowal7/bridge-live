import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';

export const liveKitServerUrl = process.env.LIVEKIT_URL?.trim();
const liveKitApiKey = process.env.LIVEKIT_API_KEY?.trim();
const liveKitApiSecret = process.env.LIVEKIT_API_SECRET?.trim();

if (!liveKitServerUrl || !liveKitApiKey || !liveKitApiSecret) {
  throw new Error('LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET are required');
}
if (!/^wss?:\/\//i.test(liveKitServerUrl)) {
  throw new Error('LIVEKIT_URL must start with ws:// or wss://');
}

const liveKitHttpUrl = liveKitServerUrl
  .replace(/^wss:\/\//i, 'https://')
  .replace(/^ws:\/\//i, 'http://');

export const roomService = new RoomServiceClient(
  liveKitHttpUrl,
  liveKitApiKey,
  liveKitApiSecret,
);

export async function ensureMediaRoom(name: string, maxParticipants: number): Promise<void> {
  const currentRooms = await roomService.listRooms([name]);
  if (currentRooms.length > 0) return;

  try {
    await roomService.createRoom({
      name,
      maxParticipants,
      emptyTimeout: 600,
      departureTimeout: 30,
    });
  } catch (error) {
    // A concurrent request may have created it after listRooms returned.
    const roomsAfterCreate = await roomService.listRooms([name]);
    if (roomsAfterCreate.length === 0) throw error;
  }
}

export async function createJoinToken(
  roomName: string,
  participantIdentity: string,
  displayName: string,
): Promise<string> {
  const token = new AccessToken(liveKitApiKey, liveKitApiSecret, {
    identity: participantIdentity,
    ttl: 600,
  });
  token.name = displayName;
  token.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });
  return token.toJwt();
}
