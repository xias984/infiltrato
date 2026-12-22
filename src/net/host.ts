import { Peer, type DataConnection } from 'peerjs';
import { MAX_PLAYERS, pick, type Settings } from '../game/engine.ts';
import * as room from '../game/room.ts';
import { load, save } from '../lib/storage.ts';
import {
  HEARTBEAT_MS,
  peerIdFor,
  randomCode,
  SILENCE_LIMIT_MS,
  webrtcSupported,
  type GuestMessage,
  type HostActions,
  type HostMessage,
  type RoomController,
  type RoomError,
  type RoomSnapshot,
} from './protocol.ts';
import { clearSession, saveSession } from './session.ts';

const OPEN_TIMEOUT_MS = 15_000;
const RETRY_MS = 3000;
const MAX_BUSY_RETRIES = 12;

interface Link {
  conn: DataConnection;
  lastSeen: number;
}

export class HostRoom implements RoomController {
  readonly host: HostActions;
  private state: room.RoomState;
  private snapshot: RoomSnapshot;
  private readonly listeners = new Set<() => void>();
  private readonly links = new Map<string, Link>();
  private peer: Peer | null = null;
  /** Diventa true quando il codice è nostro: da lì in poi non può più cambiare. */
  private claimed: boolean;
  private disposed = false;
  private busyRetries = 0;
  private openTimer: ReturnType<typeof setTimeout> | undefined;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly heartbeat: ReturnType<typeof setInterval>;
  private lastBeat = Date.now();

  static create(name: string, settings: Settings): HostRoom {
    return new HostRoom(room.createRoom(randomCode(pick), name, settings), false);
  }

  /** Riapre la stanza dopo un ricaricamento della pagina sul telefono dell'host. */
  static restore(code: string): HostRoom | null {
    const saved = load<room.RoomState | null>('host', null);
    if (!saved || saved.code !== code) return null;
    const players = saved.players.map((p) => ({ ...p, connected: p.id === saved.hostId }));
    return new HostRoom({ ...saved, players }, true);
  }

  private constructor(state: room.RoomState, restored: boolean) {
    this.state = state;
    this.claimed = restored;
    this.snapshot = {
      status: restored ? 'reconnecting' : 'connecting',
      error: null,
      view: restored ? room.viewFor(state, state.hostId) : null,
    };
    this.host = {
      updateSettings: (settings) => {
        if (this.state.phase === 'lobby') this.commit({ ...this.state, settings });
      },
      start: () => this.commit(room.startRound(this.state)),
      discuss: () => this.commit(room.startDiscussion(this.state, Date.now())),
      openVote: () => this.commit(room.startVote(this.state)),
      closeVote: () => this.commit(room.closeVote(this.state)),
      lastChance: (guessed) => this.commit(room.decideLastChance(this.state, guessed)),
      lobby: () => this.commit(room.backToLobby(this.state)),
      remove: (id) => this.remove(id),
    };
    this.heartbeat = setInterval(() => this.checkSilence(), HEARTBEAT_MS);
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('pagehide', this.onPageHide);
    this.openPeer();
  }

  get code(): string {
    return this.state.code;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  ready(): void {
    this.commit(room.markReady(this.state, this.state.hostId, Date.now()));
  }

  vote(target: string): void {
    this.commit(room.castVote(this.state, this.state.hostId, target, Date.now()));
  }

  retry(): void {
    this.busyRetries = 0;
    this.publish({ status: 'connecting', error: null });
    this.openPeer();
  }

  leave(): void {
    for (const { conn } of this.links.values()) this.send(conn, { t: 'bye', reason: 'closed' });
    this.dispose();
    clearSession();
  }

  // --- Collegamento al server di incontro -------------------------------------------------

  private openPeer(): void {
    if (!webrtcSupported()) {
      this.fail('blocked');
      return;
    }
    this.closePeer();
    const peer = new Peer(peerIdFor(this.state.code), { debug: 0 });
    this.peer = peer;
    const current = () => !this.disposed && this.peer === peer;

    if (!this.claimed) {
      this.openTimer = setTimeout(() => current() && this.fail('blocked'), OPEN_TIMEOUT_MS);
    }
    peer.on('open', () => {
      if (!current()) return;
      clearTimeout(this.openTimer);
      this.claimed = true;
      this.busyRetries = 0;
      this.publish({ status: 'online', error: null });
      this.commit(this.state);
    });
    peer.on('connection', (conn) => current() && this.accept(conn));
    peer.on('disconnected', () => current() && this.scheduleReconnect());
    peer.on('error', (error) => {
      if (!current()) return;
      switch (error.type) {
        case 'unavailable-id':
          this.onCodeTaken();
          break;
        case 'browser-incompatible':
          this.fail('blocked');
          break;
        case 'peer-unavailable':
        case 'webrtc':
          break; // Riguarda un singolo ospite, che ritenterà da solo.
        default:
          if (this.claimed) this.scheduleReconnect();
          else this.fail('blocked');
      }
    });
  }

  private onCodeTaken(): void {
    if (!this.claimed) {
      this.state = { ...this.state, code: randomCode(pick) };
      this.openPeer();
      return;
    }
    // Dopo un ricaricamento il server può tenere occupato il codice per qualche secondo.
    if (++this.busyRetries > MAX_BUSY_RETRIES) this.fail('busy');
    else this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    this.publish({ status: 'reconnecting' });
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.reconnect(), RETRY_MS);
  }

  private reconnect(): void {
    if (this.disposed) return;
    if (!this.peer || this.peer.destroyed) this.openPeer();
    else if (this.peer.disconnected) this.peer.reconnect(); // I telefoni già collegati restano tali.
  }

  private readonly onVisible = () => {
    if (document.visibilityState !== 'visible' || this.snapshot.status === 'error') return;
    if (this.claimed && (!this.peer || this.peer.destroyed || this.peer.disconnected)) {
      clearTimeout(this.retryTimer);
      this.reconnect();
    }
  };

  private readonly onPageHide = (event: PageTransitionEvent) => {
    if (!event.persisted) this.closePeer();
  };

  // --- Ospiti -----------------------------------------------------------------------------

  private accept(conn: DataConnection): void {
    let playerId: string | null = null;
    const isCurrent = () => playerId !== null && this.links.get(playerId)?.conn === conn;

    conn.on('data', (raw) => {
      const message = parseGuestMessage(raw);
      if (!message || this.disposed) return;
      if (message.t === 'hello') {
        playerId ??= this.join(conn, message.token, message.name);
        return;
      }
      if (!playerId || !isCurrent()) return;
      this.links.get(playerId)!.lastSeen = Date.now();
      switch (message.t) {
        case 'ping':
          this.send(conn, { t: 'pong' });
          break;
        case 'ready':
          this.commit(room.markReady(this.state, playerId, Date.now()));
          break;
        case 'vote':
          this.commit(room.castVote(this.state, playerId, message.target, Date.now()));
          break;
        case 'leave':
          this.links.delete(playerId);
          this.commit(room.removePlayer(this.state, playerId, Date.now()));
          break;
      }
    });
    const lost = () => {
      if (playerId && isCurrent() && !this.disposed) this.markLost(playerId);
    };
    conn.on('close', lost);
    conn.on('error', lost);
  }

  private join(conn: DataConnection, token: string, name: string): string | null {
    const known = this.state.players.find((p) => p.token === token);
    let id: string;
    if (known) {
      id = known.id;
      const previous = this.links.get(id);
      if (previous) this.dismiss(previous.conn, 'replaced');
      this.state = room.setConnected(this.state, id, true);
    } else {
      if (this.state.players.length >= MAX_PLAYERS) {
        this.dismiss(conn, 'full');
        return null;
      }
      const added = room.addPlayer(this.state, token, name);
      id = added.id;
      this.state = added.state;
    }
    this.links.set(id, { conn, lastSeen: Date.now() });
    this.commit(this.state);
    return id;
  }

  private remove(id: string): void {
    const link = this.links.get(id);
    this.links.delete(id);
    if (link) this.dismiss(link.conn, 'kicked');
    this.commit(room.removePlayer(this.state, id, Date.now()));
  }

  private markLost(id: string): void {
    this.links.delete(id);
    this.commit(room.setConnected(this.state, id, false));
  }

  private checkSilence(): void {
    const now = Date.now();
    // Se a dormire è stato questo telefono, il silenzio degli altri non conta.
    const slept = now - this.lastBeat > HEARTBEAT_MS * 2;
    this.lastBeat = now;
    for (const [id, link] of this.links) {
      if (slept) link.lastSeen = now;
      else if (now - link.lastSeen > SILENCE_LIMIT_MS) {
        this.markLost(id);
        link.conn.close();
      }
    }
  }

  // --- Stato ------------------------------------------------------------------------------

  private commit(state: room.RoomState): void {
    this.state = state;
    if (!this.claimed || this.disposed) return;
    save('host', state);
    saveSession('host', state.code);
    const now = Date.now();
    for (const [id, { conn }] of this.links) {
      this.send(conn, { t: 'view', view: room.viewFor(state, id), now });
    }
    this.publish({ view: room.viewFor(state, state.hostId) });
  }

  private publish(patch: Partial<RoomSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }

  private fail(error: RoomError): void {
    this.closePeer();
    this.publish({ status: 'error', error });
  }

  private send(conn: DataConnection, message: HostMessage): void {
    if (conn.open) conn.send(message);
  }

  private dismiss(conn: DataConnection, reason: 'full' | 'kicked' | 'replaced'): void {
    this.send(conn, { t: 'bye', reason });
    setTimeout(() => conn.close(), 400);
  }

  private closePeer(): void {
    clearTimeout(this.openTimer);
    clearTimeout(this.retryTimer);
    const peer = this.peer;
    this.peer = null;
    peer?.destroy();
  }

  private dispose(): void {
    this.disposed = true;
    clearInterval(this.heartbeat);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('pagehide', this.onPageHide);
    setTimeout(() => this.closePeer(), 400); // Lascia partire il saluto.
  }
}

function parseGuestMessage(raw: unknown): GuestMessage | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const message = raw as Record<string, unknown>;
  switch (message.t) {
    case 'hello':
      return typeof message.token === 'string' && message.token && typeof message.name === 'string'
        ? { t: 'hello', token: message.token, name: message.name }
        : null;
    case 'vote':
      return typeof message.target === 'string' ? { t: 'vote', target: message.target } : null;
    case 'ready':
    case 'ping':
    case 'leave':
      return { t: message.t };
    default:
      return null;
  }
}
