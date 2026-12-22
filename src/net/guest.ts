import { Peer, type DataConnection } from 'peerjs';
import { randomToken } from '../game/engine.ts';
import { load, save } from '../lib/storage.ts';
import {
  HEARTBEAT_MS,
  peerIdFor,
  SILENCE_LIMIT_MS,
  webrtcSupported,
  type GuestMessage,
  type HostMessage,
  type RoomController,
  type RoomError,
  type RoomSnapshot,
} from './protocol.ts';
import { clearSession, saveSession } from './session.ts';

const ATTEMPT_TIMEOUT_MS = 15_000;
const RETRY_MS = 2000;
const WAKE_GRACE_MS = 3000;

function deviceToken(): string {
  const saved = load<string | null>('token', null);
  if (saved) return saved;
  const token = randomToken();
  save('token', token);
  return token;
}

export class GuestRoom implements RoomController {
  readonly host = null;
  readonly code: string;
  private readonly name: string;
  private readonly token = deviceToken();
  private snapshot: RoomSnapshot;
  private readonly listeners = new Set<() => void>();
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  /** Già stati dentro: da qui in poi ogni errore è temporaneo e si ritenta. */
  private admitted: boolean;
  private disposed = false;
  private lastPong = 0;
  private attemptTimer: ReturnType<typeof setTimeout> | undefined;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly heartbeat: ReturnType<typeof setInterval>;

  constructor(code: string, name: string, resuming = false) {
    this.code = code;
    this.name = name;
    this.admitted = resuming;
    this.snapshot = { status: resuming ? 'reconnecting' : 'connecting', error: null, view: null };
    this.heartbeat = setInterval(() => this.beat(), HEARTBEAT_MS);
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('online', this.onVisible);
    window.addEventListener('pagehide', this.onPageHide);
    this.connect();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  ready(): void {
    this.send({ t: 'ready' });
  }

  vote(target: string): void {
    this.send({ t: 'vote', target });
  }

  retry(): void {
    this.publish({ status: 'connecting', error: null });
    this.connect();
  }

  leave(): void {
    this.send({ t: 'leave' });
    this.stop();
    clearSession();
  }

  private connect(): void {
    if (!webrtcSupported()) {
      this.fail('blocked');
      return;
    }
    this.closePeer();
    const peer = new Peer(`infiltrato-g-${randomToken()}`, { debug: 0 });
    this.peer = peer;
    const current = () => !this.disposed && this.peer === peer;
    const failed = (error: RoomError) => current() && this.attemptFailed(error);

    this.attemptTimer = setTimeout(() => failed('blocked'), ATTEMPT_TIMEOUT_MS);
    peer.on('error', (error) => {
      // Il canale con l'host è diretto: se è già aperto, il server di incontro non serve più.
      if (this.conn?.open) return;
      failed(error.type === 'peer-unavailable' ? 'not-found' : 'blocked');
    });
    peer.on('open', () => {
      if (!current() || this.conn) return;
      const conn = peer.connect(peerIdFor(this.code), { reliable: true, serialization: 'json' });
      this.conn = conn;
      conn.on('open', () => {
        if (!current()) return;
        this.lastPong = Date.now();
        this.send({ t: 'hello', token: this.token, name: this.name });
      });
      conn.on('data', (raw) => current() && this.receive(raw as HostMessage));
      conn.on('close', () => failed('blocked'));
      conn.on('error', () => failed('blocked'));
    });
  }

  private attemptFailed(error: RoomError): void {
    if (!this.admitted) {
      this.fail(error);
      return;
    }
    this.closePeer();
    this.publish({ status: 'reconnecting' });
    this.retryTimer = setTimeout(() => this.connect(), RETRY_MS);
  }

  private receive(message: HostMessage): void {
    this.lastPong = Date.now();
    switch (message.t) {
      case 'view': {
        clearTimeout(this.attemptTimer);
        this.admitted = true;
        const { view, now } = message;
        const timer = view.timer && {
          ...view.timer,
          endsAt: view.timer.endsAt + (Date.now() - now),
        };
        saveSession('guest', this.code);
        this.publish({ status: 'online', error: null, view: { ...view, timer } });
        break;
      }
      case 'bye':
        this.stop();
        clearSession();
        this.publish({ status: 'error', error: message.reason });
        break;
      case 'pong':
        break;
    }
  }

  private beat(): void {
    if (!this.conn?.open) return;
    if (Date.now() - this.lastPong > SILENCE_LIMIT_MS) this.attemptFailed('blocked');
    else this.send({ t: 'ping' });
  }

  /** Al risveglio del telefono verifica subito il canale invece di aspettare il battito. */
  private readonly onVisible = () => {
    if (document.visibilityState !== 'visible' || this.disposed || !this.admitted) return;
    if (this.conn?.open) {
      this.lastPong = Date.now() - SILENCE_LIMIT_MS + WAKE_GRACE_MS;
      this.send({ t: 'ping' });
    } else {
      this.connect();
    }
  };

  private readonly onPageHide = (event: PageTransitionEvent) => {
    if (!event.persisted) this.closePeer();
  };

  private send(message: GuestMessage): void {
    if (this.conn?.open) this.conn.send(message);
  }

  private publish(patch: Partial<RoomSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }

  private fail(error: RoomError): void {
    this.closePeer();
    this.publish({ status: 'error', error });
  }

  private closePeer(): void {
    clearTimeout(this.attemptTimer);
    clearTimeout(this.retryTimer);
    const peer = this.peer;
    this.peer = null;
    this.conn = null;
    peer?.destroy();
  }

  private stop(): void {
    this.disposed = true;
    clearInterval(this.heartbeat);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('online', this.onVisible);
    window.removeEventListener('pagehide', this.onPageHide);
    setTimeout(() => this.closePeer(), 400); // Lascia partire il saluto.
  }
}
