import { useState, type FormEvent } from 'react';
import { BridgeMark } from './components/BridgeMark';
import { CallRoom } from './components/CallRoom';
import { getApi, postApi } from './lib/api';
import type { CallRoom as CallRoomData, CallSession, JoinToken } from './types';

type LobbyMode = 'create' | 'join';
type CallType = 'video' | 'voice';

interface CreateRoomResult {
  room: CallRoomData;
  participantLimit: number;
}

interface RoomDetailsResult {
  room: CallRoomData;
}

const initialRoomId = new URLSearchParams(window.location.search).get('room') ?? '';

export default function App() {
  const [mode, setMode] = useState<LobbyMode>(initialRoomId ? 'join' : 'create');
  const [displayName, setDisplayName] = useState('');
  const [roomTitle, setRoomTitle] = useState('A quick catch-up');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [callType, setCallType] = useState<CallType>('video');
  const [roomId, setRoomId] = useState(initialRoomId);
  const [session, setSession] = useState<CallSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function startCall(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const cleanName = displayName.trim();
    if (!cleanName || cleanName.length > 40) {
      setError('Enter a name between 1 and 40 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'create') {
        const title = roomTitle.trim() || 'A quick catch-up';
        const created = await postApi<CreateRoomResult>('/rooms', {
          title,
          maxParticipants,
        });
        setRoomId(created.room.id);
        try {
          await connectToRoom(created.room, cleanName);
        } catch (joinError) {
          setMode('join');
          const detail = joinError instanceof Error ? joinError.message : 'Please try joining again.';
          throw new Error(`Room created, but joining failed. Room ID: ${created.room.id}. ${detail}`);
        }
        return;
      }

      const id = extractRoomId(roomId);
      if (!id) {
        setError('Paste a room ID or invite link to join.');
        return;
      }

      const details = await getApi<RoomDetailsResult>(`/rooms/${encodeURIComponent(id)}`);
      await connectToRoom(details.room, cleanName);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not join the room. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function connectToRoom(room: CallRoomData, name: string) {
    const token = await postApi<JoinToken>(
      `/rooms/${encodeURIComponent(room.id)}/token`,
      { displayName: name },
    );

    const nextUrl = new URL(window.location.href);
    nextUrl.search = '';
    nextUrl.searchParams.set('room', room.id);
    window.history.replaceState({}, '', nextUrl);

    setSession({
      roomId: room.id,
      title: room.title,
      maxParticipants: room.maxParticipants,
      displayName: name,
      cameraEnabled: callType === 'video',
      serverUrl: token.serverUrl,
      participantToken: token.participantToken,
    });
  }

  function leaveCall() {
    setSession(null);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete('room');
    window.history.replaceState({}, '', nextUrl);
    setRoomId('');
  }

  if (session) {
    return <CallRoom session={session} onLeave={leaveCall} />;
  }

  return (
    <div className="lobby-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="lobby-header">
        <a href="/" className="home-link" aria-label="Bridge home">
          <BridgeMark />
        </a>
        <div className="header-right">
          <span className="early-access"><span /> EARLY ACCESS</span>
          <span className="header-note">Clearer calls start here</span>
        </div>
      </header>

      <main className="lobby-main">
        <section className="hero-copy" aria-labelledby="hero-title">
          <div className="eyebrow"><span className="eyebrow-line" /> BETTER CONVERSATIONS, TOGETHER</div>
          <h1 id="hero-title">Make room for <span>everyone.</span></h1>
          <p className="hero-description">
            A simple place to meet, hear each other, and keep the conversation moving.
          </p>

          <div className="hero-details">
            <div className="detail-item">
              <span className="detail-icon people-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20m12-11a3 3 0 1 1 0 6m4 5v-1.5a3.5 3.5 0 0 0-2.5-3.35M10 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span><strong>2–10 people</strong><small>Room for your whole group</small></span>
            </div>
            <div className="detail-item">
              <span className="detail-icon signal-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d="M3.5 9.5a12.2 12.2 0 0 1 17 0M6.75 12.75a7.6 7.6 0 0 1 10.5 0M10 16a3 3 0 0 1 4 0m-2 3.5h.01" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span><strong>LiveKit powered</strong><small>Built for real-time calls</small></span>
            </div>
          </div>

          <div className="hero-footnote">
            <span className="footnote-dot" /> A good conversation is one click away
          </div>
        </section>

        <section className="room-card" aria-label="Start or join a call">
          <div className="card-heading">
            <div className="card-kicker">YOUR NEXT CONVERSATION</div>
            <h2>Where to?</h2>
            <p>Start a fresh room or join one already in progress.</p>
          </div>

          <div className="mode-switch" role="tablist" aria-label="Call action">
            <button
              className={mode === 'create' ? 'mode-tab active' : 'mode-tab'}
              type="button"
              role="tab"
              aria-selected={mode === 'create'}
              onClick={() => { setMode('create'); setError(''); }}
            >
              New call
            </button>
            <button
              className={mode === 'join' ? 'mode-tab active' : 'mode-tab'}
              type="button"
              role="tab"
              aria-selected={mode === 'join'}
              onClick={() => { setMode('join'); setError(''); }}
            >
              Join a call
            </button>
          </div>

          <form className="room-form" onSubmit={startCall}>
            <label className="field-label" htmlFor="display-name">Your name</label>
            <input
              id="display-name"
              className="text-input"
              autoComplete="name"
              maxLength={40}
              placeholder="How should people call you?"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />

            {mode === 'create' ? (
              <>
                <label className="field-label field-label-spaced" htmlFor="room-title">Give this room a name <span>OPTIONAL</span></label>
                <input
                  id="room-title"
                  className="text-input"
                  maxLength={100}
                  placeholder="A quick catch-up"
                  value={roomTitle}
                  onChange={(event) => setRoomTitle(event.target.value)}
                />
                <label className="field-label field-label-spaced" htmlFor="participant-limit">Room size</label>
                <div className="select-wrap">
                  <select
                    id="participant-limit"
                    className="text-input select-input"
                    value={maxParticipants}
                    onChange={(event) => setMaxParticipants(Number(event.target.value))}
                  >
                    {Array.from({ length: 9 }, (_, index) => index + 2).map((limit) => (
                      <option key={limit} value={limit}>{limit} people maximum</option>
                    ))}
                  </select>
                  <ChevronIcon />
                </div>
              </>
            ) : (
              <>
                <label className="field-label field-label-spaced" htmlFor="room-code">Room ID or invite link</label>
                <input
                  id="room-code"
                  className="text-input room-code-input"
                  autoComplete="off"
                  placeholder="Paste the room ID or link"
                  value={roomId}
                  onChange={(event) => setRoomId(event.target.value)}
                />
                <p className="field-hint">Ask the host to share their invite link.</p>
              </>
            )}

            <div className="call-type-field">
              <div className="call-type-heading">
                <span className="field-label">Start with</span>
                <span className="field-hint">You can change your camera in the call</span>
              </div>
              <div className="call-type-switch" role="group" aria-label="Choose voice or video call">
                <button
                  className={callType === 'video' ? 'call-type-option active' : 'call-type-option'}
                  type="button"
                  aria-pressed={callType === 'video'}
                  onClick={() => setCallType('video')}
                >
                  <CameraIcon /> Video
                </button>
                <button
                  className={callType === 'voice' ? 'call-type-option active' : 'call-type-option'}
                  type="button"
                  aria-pressed={callType === 'voice'}
                  onClick={() => setCallType('voice')}
                >
                  <MicIcon /> Voice
                </button>
              </div>
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? <span className="spinner" aria-hidden="true" /> : <ArrowIcon />}
              <span>{busy ? (mode === 'create' ? 'Preparing your room…' : 'Joining your room…') : (mode === 'create' ? 'Start a new call' : 'Join the conversation')}</span>
            </button>
          </form>

          <div className="card-security">
            <LockIcon />
            <span>Your room uses a private, time-limited connection token.</span>
          </div>
        </section>
      </main>

      <footer className="lobby-footer">
        <span>BRIDGE <span className="footer-separator">/</span> SAME ROOM, SAME WAVELENGTH</span>
        <span>Made for the moments that matter.</span>
      </footer>
    </div>
  );
}

function extractRoomId(input: string): string {
  const value = input.trim();
  if (!value) return '';

  if (value.startsWith('?')) {
    return new URLSearchParams(value.slice(1)).get('room')?.trim() ?? '';
  }

  try {
    const url = new URL(value);
    const room = url.searchParams.get('room');
    if (room) return room.trim();
    return url.pathname.split('/').filter(Boolean).at(-1)?.trim() ?? '';
  } catch {
    return value;
  }
}

function ChevronIcon() {
  return <svg className="select-chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function CameraIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="2.5" y="5" width="10.5" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" /><path d="m13 8.1 4-2.2v8.2l-4-2.2V8.1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>;
}

function MicIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3" stroke="currentColor" strokeWidth="1.5" /><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5m-3 0h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.75 10h12.5m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function LockIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4.5" y="8.5" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.4" /><path d="M7 8.5V6.75a3 3 0 0 1 6 0V8.5m-3 3v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>;
}
