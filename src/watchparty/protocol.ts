export interface PlaybackState {
  playing: boolean;
  position: number;
  updatedAt: number;
}

export interface QueueItem {
  ratingKey: string;
  title: string;
}

export interface RoomSnapshot {
  code: string;
  queue: QueueItem[];
  currentIndex: number;
  playback: PlaybackState;
  isHost: boolean;
  members: number;
}

export type ClientMessage =
  | { type: 'CREATE'; queue: QueueItem[] }
  | { type: 'JOIN'; code: string }
  | { type: 'PLAY'; position: number }
  | { type: 'PAUSE'; position: number }
  | { type: 'SEEK'; position: number }
  | { type: 'ADVANCE'; index: number }
  | { type: 'LEAVE' }
  | { type: 'PING' };

export type ServerMessage =
  | { type: 'ROOM'; room: RoomSnapshot }
  | { type: 'STATE'; playback: PlaybackState }
  | { type: 'EPISODE'; currentIndex: number; playback: PlaybackState }
  | { type: 'MEMBERS'; members: number }
  | { type: 'HOST_LEFT' }
  | { type: 'ERROR'; message: string }
  | { type: 'PONG' };
