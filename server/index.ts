import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import type {
  ClientMessage,
  ServerMessage,
  PlaybackState,
  QueueItem,
  RoomSnapshot,
} from '../src/watchparty/protocol';

interface Room {
  code: string;
  hostId: string;
  queue: QueueItem[];
  currentIndex: number;
  playback: PlaybackState;
  members: Map<string, WebSocket>;
}

const rooms = new Map<string, Room>();
const wsToRoom = new Map<WebSocket, { code: string; clientId: string }>();

const PORT = Number(process.env.PORT) || 8080;
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 10; attempt++) {
    const bytes = randomBytes(ROOM_CODE_LENGTH);
    let code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  throw new Error('Could not generate unique room code');
}

function generateClientId(): string {
  return randomBytes(8).toString('hex');
}

function send(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

function broadcast(room: Room, msg: ServerMessage): void {
  for (const ws of room.members.values()) send(ws, msg);
}

function snapshotFor(room: Room, clientId: string): RoomSnapshot {
  return {
    code: room.code,
    queue: room.queue,
    currentIndex: room.currentIndex,
    playback: room.playback,
    isHost: clientId === room.hostId,
    members: room.members.size,
  };
}

function leave(ws: WebSocket): void {
  const ref = wsToRoom.get(ws);
  if (!ref) return;
  wsToRoom.delete(ws);
  const room = rooms.get(ref.code);
  if (!room) return;
  room.members.delete(ref.clientId);

  const hostLeft = ref.clientId === room.hostId;
  if (hostLeft || room.members.size === 0) {
    for (const memberWs of room.members.values()) {
      send(memberWs, { type: 'HOST_LEFT' });
      wsToRoom.delete(memberWs);
    }
    rooms.delete(room.code);
  } else {
    broadcast(room, { type: 'MEMBERS', members: room.members.size });
  }
}

const httpServer = createServer((req, res) => {
  if (req.method === 'GET' && (req.url === '/' || req.url === '/healthz')) {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('plexy watch party ok');
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server: httpServer });

httpServer.listen(PORT, () => {
  console.log(`[watch-party] listening on :${PORT}`);
});

wss.on('connection', (ws) => {
  const clientId = generateClientId();

  ws.on('message', (raw) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      send(ws, { type: 'ERROR', message: 'Invalid JSON' });
      return;
    }

    switch (msg.type) {
      case 'CREATE': {
        if (wsToRoom.has(ws)) {
          send(ws, { type: 'ERROR', message: 'Already in a room' });
          return;
        }
        if (!Array.isArray(msg.queue) || msg.queue.length === 0) {
          send(ws, { type: 'ERROR', message: 'Queue must be non-empty' });
          return;
        }
        const code = generateRoomCode();
        const room: Room = {
          code,
          hostId: clientId,
          queue: msg.queue,
          currentIndex: 0,
          playback: { playing: false, position: 0, updatedAt: Date.now() },
          members: new Map([[clientId, ws]]),
        };
        rooms.set(code, room);
        wsToRoom.set(ws, { code, clientId });
        send(ws, { type: 'ROOM', room: snapshotFor(room, clientId) });
        return;
      }

      case 'JOIN': {
        if (wsToRoom.has(ws)) {
          send(ws, { type: 'ERROR', message: 'Already in a room' });
          return;
        }
        const code = msg.code.toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          send(ws, { type: 'ERROR', message: 'Room not found' });
          return;
        }
        room.members.set(clientId, ws);
        wsToRoom.set(ws, { code: room.code, clientId });
        send(ws, { type: 'ROOM', room: snapshotFor(room, clientId) });
        broadcast(room, { type: 'MEMBERS', members: room.members.size });
        return;
      }

      case 'PLAY':
      case 'PAUSE':
      case 'SEEK': {
        const ref = wsToRoom.get(ws);
        if (!ref) return;
        const room = rooms.get(ref.code);
        if (!room || room.hostId !== clientId) return;
        room.playback = {
          playing: msg.type !== 'PAUSE',
          position: msg.position,
          updatedAt: Date.now(),
        };
        broadcast(room, { type: 'STATE', playback: room.playback });
        return;
      }

      case 'ADVANCE': {
        const ref = wsToRoom.get(ws);
        if (!ref) return;
        const room = rooms.get(ref.code);
        if (!room || room.hostId !== clientId) return;
        if (msg.index < 0 || msg.index >= room.queue.length) return;
        room.currentIndex = msg.index;
        room.playback = { playing: true, position: 0, updatedAt: Date.now() };
        broadcast(room, {
          type: 'EPISODE',
          currentIndex: room.currentIndex,
          playback: room.playback,
        });
        return;
      }

      case 'LEAVE':
        leave(ws);
        return;

      case 'PING':
        send(ws, { type: 'PONG' });
        return;
    }
  });

  ws.on('close', () => leave(ws));
});
