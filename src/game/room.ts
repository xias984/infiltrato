/** Stato autorevole di una stanza (vive solo sul telefono di chi l'ha creata) e transizioni pure. */
import {
  addScores,
  cardFor,
  countVotes,
  dealRound,
  DEFAULT_SETTINGS,
  infiltratorCount,
  judge,
  MIN_PLAYERS,
  randomToken,
  uniqueName,
  type Card,
  type Direction,
  type Result,
  type Round,
  type Settings,
} from './engine.ts';
import type { CategoryChoice } from './words.ts';

export type Phase = 'lobby' | 'cards' | 'discussion' | 'vote' | 'reveal';

interface RoomPlayer {
  id: string;
  /** Segreto del dispositivo: serve a rientrare, non viene mai mostrato agli altri. */
  token: string;
  name: string;
  score: number;
  connected: boolean;
}

export interface RoomState {
  code: string;
  hostId: string;
  players: RoomPlayer[];
  /** Nomi di chiunque sia passato dalla stanza: la rivelazione resta leggibile se qualcuno esce. */
  names: Record<string, string>;
  settings: Settings;
  phase: Phase;
  roundNo: number;
  round: Round | null;
  ready: string[];
  votes: Record<string, string>;
  timerEndsAt: number | null;
  result: Result | null;
  used: string[];
  notice: string | null;
}

export interface PlayerView {
  id: string;
  name: string;
  score: number;
  connected: boolean;
  isHost: boolean;
  inRound: boolean;
  ready: boolean;
  voted: boolean;
}

/** L'unica cosa che viaggia verso un telefono: contiene solo ciò che quel giocatore può sapere. */
export interface RoomView {
  code: string;
  you: string;
  phase: Phase;
  roundNo: number;
  players: PlayerView[];
  names: Record<string, string>;
  settings: Omit<Settings, 'category'> & { category: CategoryChoice | null };
  infiltratorCount: number;
  card: Card | null;
  starterId: string | null;
  direction: Direction | null;
  timer: { endsAt: number; totalMs: number } | null;
  myVote: string | null;
  result: (Result & { word: string | null }) | null;
  notice: string | null;
}

export function createRoom(code: string, hostName: string, settings = DEFAULT_SETTINGS): RoomState {
  const hostId = randomToken().slice(0, 8);
  const name = uniqueName(hostName, []);
  return {
    code,
    hostId,
    players: [{ id: hostId, token: '', name, score: 0, connected: true }],
    names: { [hostId]: name },
    settings,
    phase: 'lobby',
    roundNo: 0,
    round: null,
    ready: [],
    votes: {},
    timerEndsAt: null,
    result: null,
    used: [],
    notice: null,
  };
}

export function viewFor(state: RoomState, playerId: string): RoomView {
  const { round, result, settings } = state;
  const isHost = playerId === state.hostId;
  const count = round ? round.infiltrators.length : infiltratorCount(settings, state.players.length);
  return {
    code: state.code,
    you: playerId,
    phase: state.phase,
    roundNo: state.roundNo,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      connected: p.connected,
      isHost: p.id === state.hostId,
      inRound: round?.participants.includes(p.id) ?? false,
      ready: state.ready.includes(p.id),
      voted: p.id in state.votes,
    })),
    names: state.names,
    // Senza indizio, la categoria scelta sarebbe un aiuto per l'Infiltrato: resta sull'host.
    settings: { ...settings, category: settings.hint || isHost ? settings.category : null },
    infiltratorCount: count,
    card: round ? cardFor(round, playerId) : null,
    starterId: round?.starter ?? null,
    direction: round?.direction ?? null,
    timer:
      state.phase === 'discussion' && state.timerEndsAt !== null
        ? { endsAt: state.timerEndsAt, totalMs: settings.timer * 60_000 }
        : null,
    myVote: state.votes[playerId] ?? null,
    // La parola resta segreta finché l'Infiltrato scoperto non ha giocato l'ultima chance.
    result: result && { ...result, word: result.outcome && round ? round.word : null },
    notice: state.notice,
  };
}

const CLEAR_ROUND = {
  round: null,
  ready: [],
  votes: {},
  timerEndsAt: null,
  result: null,
} satisfies Partial<RoomState>;

export function backToLobby(state: RoomState, notice: string | null = null): RoomState {
  return { ...state, ...CLEAR_ROUND, phase: 'lobby', notice };
}

export function startRound(state: RoomState): RoomState {
  const settled = state.phase === 'lobby' || (state.phase === 'reveal' && state.result?.outcome);
  if (!settled || state.players.length < MIN_PLAYERS) return state;
  const { round, used } = dealRound(
    state.players.map((p) => p.id),
    state.settings,
    state.used,
  );
  return {
    ...state,
    ...CLEAR_ROUND,
    round,
    used,
    phase: 'cards',
    roundNo: state.roundNo + 1,
    notice: null,
  };
}

export function startDiscussion(state: RoomState, now: number): RoomState {
  if (state.phase !== 'cards') return state;
  const { timer } = state.settings;
  return { ...state, phase: 'discussion', timerEndsAt: timer ? now + timer * 60_000 : null };
}

export function startVote(state: RoomState): RoomState {
  return state.phase === 'discussion' ? { ...state, phase: 'vote', votes: {} } : state;
}

export function closeVote(state: RoomState): RoomState {
  if (state.phase !== 'vote' || !state.round) return state;
  const { accused, tally } = countVotes(state.votes);
  const result = judge(state.round, accused, tally);
  return {
    ...state,
    phase: 'reveal',
    result,
    players: result.outcome
      ? addScores(state.players, state.round, result.outcome)
      : state.players,
  };
}

export function decideLastChance(state: RoomState, guessed: boolean): RoomState {
  if (state.phase !== 'reveal' || !state.round || !state.result || state.result.outcome) {
    return state;
  }
  const outcome = guessed ? 'rubata' : 'giocatori';
  return {
    ...state,
    result: { ...state.result, outcome },
    players: addScores(state.players, state.round, outcome),
  };
}

/** Avanza da solo quando tutti hanno visto la carta o hanno votato. */
function advance(state: RoomState, now: number): RoomState {
  const everyone = state.round?.participants;
  if (!everyone) return state;
  if (state.phase === 'cards' && everyone.every((id) => state.ready.includes(id))) {
    return startDiscussion(state, now);
  }
  if (state.phase === 'vote' && everyone.every((id) => id in state.votes)) return closeVote(state);
  return state;
}

export function markReady(state: RoomState, id: string, now: number): RoomState {
  if (state.phase !== 'cards' || !state.round?.participants.includes(id)) return state;
  if (state.ready.includes(id)) return state;
  return advance({ ...state, ready: [...state.ready, id] }, now);
}

export function castVote(state: RoomState, voter: string, target: string, now: number): RoomState {
  const inRound = state.round?.participants ?? [];
  const valid = voter !== target && inRound.includes(voter) && inRound.includes(target);
  if (state.phase !== 'vote' || !valid) return state;
  return advance({ ...state, votes: { ...state.votes, [voter]: target } }, now);
}

export function setConnected(state: RoomState, id: string, connected: boolean): RoomState {
  return {
    ...state,
    players: state.players.map((p) => (p.id === id ? { ...p, connected } : p)),
  };
}

export function addPlayer(state: RoomState, token: string, rawName: string) {
  const id = randomToken().slice(0, 8);
  const name = uniqueName(
    rawName,
    state.players.map((p) => p.name),
  );
  const player: RoomPlayer = { id, token, name, score: 0, connected: true };
  return {
    id,
    state: {
      ...state,
      players: [...state.players, player],
      names: { ...state.names, [id]: name },
    },
  };
}

export function removePlayer(state: RoomState, id: string, now: number): RoomState {
  const gone = state.players.find((p) => p.id === id);
  if (!gone || id === state.hostId) return state;
  const next = { ...state, players: state.players.filter((p) => p.id !== id) };
  const { round } = state;
  if (!round || state.phase === 'reveal' || !round.participants.includes(id)) return next;

  const participants = round.participants.filter((p) => p !== id);
  const infiltrators = round.infiltrators.filter((p) => p !== id);
  if (infiltrators.length === 0 || participants.length < MIN_PLAYERS) {
    return backToLobby(next, `Partita annullata: ${gone.name} ha lasciato la stanza.`);
  }
  const votes = Object.fromEntries(
    Object.entries(state.votes).filter(([voter, target]) => voter !== id && target !== id),
  );
  const starter = round.starter === id ? participants[0] : round.starter;
  return advance(
    { ...next, votes, round: { ...round, participants, infiltrators, starter } },
    now,
  );
}
