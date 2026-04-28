import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  ClientMessage,
  PlaybackState,
  QueueItem,
  RoomSnapshot,
  ServerMessage,
} from './protocol';

const SERVER_URL =
  (import.meta.env.VITE_WATCH_PARTY_URL as string | undefined) ??
  'ws://localhost:8080';

export type WatchPartyEvent =
  | { type: 'state'; playback: PlaybackState }
  | { type: 'episode'; currentIndex: number; playback: PlaybackState };

type Status = 'disconnected' | 'connecting' | 'connected';

interface WatchPartyContextValue {
  room: RoomSnapshot | null;
  status: Status;
  error: string | null;
  createParty: (queue: QueueItem[]) => void;
  joinParty: (code: string) => void;
  leaveParty: () => void;
  sendPlay: (position: number) => void;
  sendPause: (position: number) => void;
  sendSeek: (position: number) => void;
  sendAdvance: (index: number) => void;
  subscribe: (handler: (e: WatchPartyEvent) => void) => () => void;
}

const Ctx = createContext<WatchPartyContextValue | null>(null);

export function useWatchParty(): WatchPartyContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useWatchParty must be used inside WatchPartyProvider');
  return ctx;
}

export function WatchPartyProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [status, setStatus] = useState<Status>('disconnected');
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const subscribersRef = useRef<Set<(e: WatchPartyEvent) => void>>(new Set());
  const roomRef = useRef<RoomSnapshot | null>(null);
  roomRef.current = room;

  const ensureConnection = useCallback((): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
      const existing = wsRef.current;
      if (existing && existing.readyState === WebSocket.OPEN) {
        resolve(existing);
        return;
      }
      if (existing && existing.readyState === WebSocket.CONNECTING) {
        existing.addEventListener('open', () => resolve(existing), { once: true });
        existing.addEventListener('error', () => reject(new Error('connect failed')), { once: true });
        return;
      }

      setStatus('connecting');
      setError(null);
      const ws = new WebSocket(SERVER_URL);
      wsRef.current = ws;

      ws.addEventListener('open', () => {
        setStatus('connected');
        resolve(ws);
      });

      ws.addEventListener('error', () => {
        setError('Could not reach watch party server');
        setStatus('disconnected');
        reject(new Error('connect failed'));
      });

      ws.addEventListener('close', () => {
        wsRef.current = null;
        setStatus('disconnected');
        setRoom(null);
      });

      ws.addEventListener('message', (ev) => {
        let msg: ServerMessage;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        handleServerMessage(msg);
      });
    });
  }, []);

  function handleServerMessage(msg: ServerMessage) {
    switch (msg.type) {
      case 'ROOM': {
        setRoom(msg.room);
        setError(null);
        const target = msg.room.queue[msg.room.currentIndex];
        if (target) navigate(`/play/${target.ratingKey}`);
        return;
      }
      case 'STATE': {
        setRoom((r) => (r ? { ...r, playback: msg.playback } : r));
        for (const fn of subscribersRef.current) fn({ type: 'state', playback: msg.playback });
        return;
      }
      case 'EPISODE': {
        setRoom((r) =>
          r ? { ...r, currentIndex: msg.currentIndex, playback: msg.playback } : r
        );
        const current = roomRef.current;
        const next = current?.queue[msg.currentIndex];
        if (next) navigate(`/play/${next.ratingKey}`);
        for (const fn of subscribersRef.current) {
          fn({ type: 'episode', currentIndex: msg.currentIndex, playback: msg.playback });
        }
        return;
      }
      case 'MEMBERS': {
        setRoom((r) => (r ? { ...r, members: msg.members } : r));
        return;
      }
      case 'HOST_LEFT': {
        setError('Host left the party');
        setRoom(null);
        return;
      }
      case 'ERROR': {
        setError(msg.message);
        return;
      }
      case 'PONG':
        return;
    }
  }

  const sendRaw = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const createParty = useCallback(
    async (queue: QueueItem[]) => {
      try {
        const ws = await ensureConnection();
        ws.send(JSON.stringify({ type: 'CREATE', queue } satisfies ClientMessage));
      } catch {
        setError('Could not reach watch party server');
      }
    },
    [ensureConnection]
  );

  const joinParty = useCallback(
    async (code: string) => {
      const trimmed = code.trim().toUpperCase();
      if (!trimmed) return;
      try {
        const ws = await ensureConnection();
        ws.send(JSON.stringify({ type: 'JOIN', code: trimmed } satisfies ClientMessage));
      } catch {
        setError('Could not reach watch party server');
      }
    },
    [ensureConnection]
  );

  const leaveParty = useCallback(() => {
    sendRaw({ type: 'LEAVE' });
    setRoom(null);
    wsRef.current?.close();
  }, [sendRaw]);

  const sendPlay = useCallback((position: number) => sendRaw({ type: 'PLAY', position }), [sendRaw]);
  const sendPause = useCallback((position: number) => sendRaw({ type: 'PAUSE', position }), [sendRaw]);
  const sendSeek = useCallback((position: number) => sendRaw({ type: 'SEEK', position }), [sendRaw]);
  const sendAdvance = useCallback((index: number) => sendRaw({ type: 'ADVANCE', index }), [sendRaw]);

  const subscribe = useCallback((handler: (e: WatchPartyEvent) => void) => {
    subscribersRef.current.add(handler);
    return () => {
      subscribersRef.current.delete(handler);
    };
  }, []);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, []);

  const value = useMemo<WatchPartyContextValue>(
    () => ({
      room,
      status,
      error,
      createParty,
      joinParty,
      leaveParty,
      sendPlay,
      sendPause,
      sendSeek,
      sendAdvance,
      subscribe,
    }),
    [room, status, error, createParty, joinParty, leaveParty, sendPlay, sendPause, sendSeek, sendAdvance, subscribe]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function estimatePosition(playback: PlaybackState): number {
  if (!playback.playing) return playback.position;
  const elapsed = (Date.now() - playback.updatedAt) / 1000;
  return playback.position + Math.max(0, elapsed);
}
