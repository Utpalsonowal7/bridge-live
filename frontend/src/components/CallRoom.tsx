import { useRef, useState } from 'react';
import {
  LiveKitRoom,
  useRoomContext,
  VideoConference,
} from '@livekit/components-react';
import type { CallSession } from '../types';

interface CallRoomProps {
  session: CallSession;
  onLeave: () => void;
}

export function CallRoom({ session, onLeave }: CallRoomProps) {
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const hasConnected = useRef(false);
  const hasLeft = useRef(false);

  async function copyInviteLink() {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('room', session.roomId);

    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('Clipboard access is unavailable. Copy the room link from your browser address bar.');
    }
  }

  function leaveCall() {
    if (hasLeft.current) return;
    hasLeft.current = true;
    onLeave();
  }

  return (
    <LiveKitRoom
      className="call-room-root"
      serverUrl={session.serverUrl}
      token={session.participantToken}
      connect
      audio
      video={session.cameraEnabled}
      onConnected={() => {
        hasConnected.current = true;
        setConnected(true);
      }}
      onDisconnected={() => {
        setConnected(false);
        if (hasConnected.current) leaveCall();
        else setError('The call connection ended before joining. Check your setup and try again.');
      }}
      onError={(callError) => setError(callError.message)}
    >
      <div className="call-experience">
        <CallHeader
          session={session}
          connected={connected}
          copied={copied}
          onCopy={copyInviteLink}
          onLeave={leaveCall}
        />
        {error && (
          <div className="call-error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}
        <main className="conference-host" data-lk-theme="default">
          <VideoConference />
        </main>
      </div>
    </LiveKitRoom>
  );
}

interface CallHeaderProps {
  session: CallSession;
  connected: boolean;
  copied: boolean;
  onCopy: () => void;
  onLeave: () => void;
}

function CallHeader({ session, connected, copied, onCopy, onLeave }: CallHeaderProps) {
  const room = useRoomContext();

  function leaveRoom() {
    void room.disconnect();
    onLeave();
  }

  return (
    <header className="call-header">
      <div className="call-brand-area">
        <a className="call-brand" href="/" aria-label="Bridge home">
          <span className="mini-bridge-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M4 19h4c1-5 3.6-7.5 8-7.5s7 2.5 8 7.5h4M6 23h20M12 21v2m8-2v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span>Bridge</span>
        </a>
        <span className="header-divider" />
        <div className="room-heading">
          <span className="room-heading-label">IN THE ROOM</span>
          <strong>{session.title}</strong>
        </div>
      </div>

      <div className="call-header-actions">
        <span className={`connection-pill${connected ? ' is-connected' : ''}`}>
          <span className="connection-dot" />
          {connected ? 'Connected' : 'Connecting'}
        </span>
        <button className="share-button" type="button" onClick={onCopy}>
          <ShareIcon />
          <span>{copied ? 'Copied' : 'Invite'}</span>
        </button>
        <button className="leave-button" type="button" onClick={leaveRoom}>
          Leave
        </button>
      </div>
    </header>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 12.5V3.75m0 0L6.9 6.8M10 3.75l3.1 3.05M4.5 10v5.25c0 .7.55 1.25 1.25 1.25h8.5c.7 0 1.25-.55 1.25-1.25V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
