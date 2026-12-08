export interface CallRoom {
  id: string;
  title: string;
  maxParticipants: number;
  participantCount?: number;
  createdAt?: string;
}

export interface JoinToken {
  serverUrl: string;
  roomId: string;
  participantIdentity: string;
  participantToken: string;
  expiresInSeconds: number;
}

export interface CallSession {
  roomId: string;
  title: string;
  maxParticipants: number;
  displayName: string;
  cameraEnabled: boolean;
  serverUrl: string;
  participantToken: string;
}
