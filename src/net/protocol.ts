import type { Settings } from '../game/engine.ts';
import type { RoomView } from '../game/room.ts';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 4;
export const HEARTBEAT_MS = 3000;
export const SILENCE_LIMIT_MS = 10_000;

export type GuestMessage =
  | { t: 'hello'; token: string; name: string }
  | { t: 'ready' }
  | { t: 'vote'; target: string }
  | { t: 'ping' }
  | { t: 'leave' };

/** `now` è l'orologio dell'host: ogni telefono riallinea il timer al proprio. */
export type HostMessage =
  | { t: 'view'; view: RoomView; now: number }
  | { t: 'pong' }
  | { t: 'bye'; reason: 'full' | 'kicked' | 'closed' | 'replaced' };

export type RoomError =
  | 'not-found'
  | 'blocked'
  | 'busy'
  | 'full'
  | 'kicked'
  | 'closed'
  | 'replaced';

export interface RoomSnapshot {
  status: 'connecting' | 'online' | 'reconnecting' | 'error';
  error: RoomError | null;
  view: RoomView | null;
}

export interface HostActions {
  updateSettings(settings: Settings): void;
  start(): void;
  discuss(): void;
  openVote(): void;
  closeVote(): void;
  lastChance(guessed: boolean): void;
  lobby(): void;
  remove(playerId: string): void;
}

/** Interfaccia comune a chi crea la stanza e a chi entra: la UI non distingue i due casi. */
export interface RoomController {
  readonly code: string;
  readonly host: HostActions | null;
  subscribe(listener: () => void): () => void;
  getSnapshot(): RoomSnapshot;
  ready(): void;
  vote(target: string): void;
  retry(): void;
  leave(): void;
}

export function peerIdFor(code: string): string {
  return `infiltrato-${code}`;
}

export function randomCode(pick: (items: readonly string[]) => string): string {
  return Array.from({ length: CODE_LENGTH }, () => pick([...CODE_ALPHABET])).join('');
}

export function cleanCode(raw: string): string {
  return [...raw.toUpperCase()]
    .filter((char) => CODE_ALPHABET.includes(char))
    .slice(0, CODE_LENGTH)
    .join('');
}

export function roomLink(code: string): string {
  return `${location.origin}${import.meta.env.BASE_URL}?room=${code}`;
}

export function webrtcSupported(): boolean {
  return typeof RTCPeerConnection !== 'undefined' && typeof WebSocket !== 'undefined';
}
