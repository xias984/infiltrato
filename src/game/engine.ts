import { CATEGORIES, CATEGORY_IDS, type CategoryChoice, type CategoryId } from './words.ts';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MIN_PLAYERS_FOR_TWO = 6;
export const NAME_MAX = 16;

export type TimerMinutes = 0 | 2 | 3 | 5;

export interface Settings {
  infiltrators: 1 | 2;
  category: CategoryChoice;
  hint: boolean;
  timer: TimerMinutes;
}

export const DEFAULT_SETTINGS: Settings = {
  infiltrators: 1,
  category: 'miste',
  hint: true,
  timer: 3,
};

export type Direction = 'orario' | 'antiorario';

export interface Round {
  word: string;
  category: CategoryId;
  hint: boolean;
  participants: string[];
  infiltrators: string[];
  starter: string;
  direction: Direction;
}

/** Quello che un giocatore può vedere della propria carta. */
export type Card =
  | { role: 'giocatore'; word: string; category: string }
  | { role: 'infiltrato'; category: string | null };

/** giocatori: scoperto; infiltrato: l'ha fatta franca; rubata: scoperto ma ha indovinato. */
export type Outcome = 'giocatori' | 'infiltrato' | 'rubata';

export interface TallyRow {
  id: string;
  voters: string[];
}

export interface Result {
  accused: string[];
  tally: TallyRow[];
  infiltrators: string[];
  caught: boolean;
  /** null finché l'Infiltrato scoperto deve ancora giocarsi l'ultima chance. */
  outcome: Outcome | null;
}

export function randomInt(max: number): number {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % max;
}

export function randomToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

export function pick<T>(items: readonly T[]): T {
  return items[randomInt(items.length)];
}

function sample<T>(items: readonly T[], count: number): T[] {
  const pool = [...items];
  return Array.from({ length: count }, () => pool.splice(randomInt(pool.length), 1)[0]);
}

export function infiltratorCount(settings: Settings, players: number): 1 | 2 {
  return settings.infiltrators === 2 && players >= MIN_PLAYERS_FOR_TWO ? 2 : 1;
}

/** Estrae una parola mai usata nella sessione; se la categoria è esaurita, la rimescola. */
export function drawWord(choice: CategoryChoice, used: readonly string[]) {
  const ids = choice === 'miste' ? CATEGORY_IDS : [choice];
  const all = ids.flatMap((category) =>
    CATEGORIES[category].words.map((word) => ({ word, category })),
  );
  const seen = new Set(used);
  const fresh = all.filter((entry) => !seen.has(entry.word));
  const drawn = pick(fresh.length > 0 ? fresh : all);
  const allWords = new Set(all.map((entry) => entry.word));
  const kept = fresh.length > 0 ? used : used.filter((word) => !allWords.has(word));
  return { ...drawn, used: [...kept, drawn.word] };
}

export function dealRound(
  participants: string[],
  settings: Settings,
  usedWords: readonly string[],
): { round: Round; used: string[] } {
  const { word, category, used } = drawWord(settings.category, usedWords);
  return {
    used,
    round: {
      word,
      category,
      hint: settings.hint,
      participants,
      infiltrators: sample(participants, infiltratorCount(settings, participants.length)),
      starter: pick(participants),
      direction: pick(['orario', 'antiorario'] as const),
    },
  };
}

export function cardFor(round: Round, playerId: string): Card | null {
  if (!round.participants.includes(playerId)) return null;
  const category = CATEGORIES[round.category].name;
  return round.infiltrators.includes(playerId)
    ? { role: 'infiltrato', category: round.hint ? category : null }
    : { role: 'giocatore', word: round.word, category };
}

/** In caso di parità l'Infiltrato è scoperto solo se tutti i più votati sono Infiltrati. */
export function judge(round: Round, accused: string[], tally: TallyRow[] = []): Result {
  const caught = accused.length > 0 && accused.every((id) => round.infiltrators.includes(id));
  return {
    accused,
    tally,
    infiltrators: round.infiltrators,
    caught,
    outcome: caught ? null : 'infiltrato',
  };
}

export function countVotes(votes: Record<string, string>): { accused: string[]; tally: TallyRow[] } {
  const byTarget = new Map<string, string[]>();
  for (const [voter, target] of Object.entries(votes)) {
    byTarget.set(target, [...(byTarget.get(target) ?? []), voter]);
  }
  const tally = [...byTarget]
    .map(([id, voters]) => ({ id, voters }))
    .sort((a, b) => b.voters.length - a.voters.length);
  const top = tally[0]?.voters.length ?? 0;
  return { tally, accused: tally.filter((row) => row.voters.length === top).map((row) => row.id) };
}

export const POINTS = { giocatori: 1, infiltrato: 2 } as const;

export function addScores<P extends { id: string; score: number }>(
  players: P[],
  round: Round,
  outcome: Outcome,
): P[] {
  return players.map((player) => {
    if (!round.participants.includes(player.id)) return player;
    const isInfiltrator = round.infiltrators.includes(player.id);
    if (outcome === 'giocatori') {
      return isInfiltrator ? player : { ...player, score: player.score + POINTS.giocatori };
    }
    return isInfiltrator ? { ...player, score: player.score + POINTS.infiltrato } : player;
  });
}

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
}

export function uniqueName(raw: string, taken: string[]): string {
  const base = cleanName(raw) || 'Giocatore';
  const lower = new Set(taken.map((name) => name.toLowerCase()));
  let name = base;
  for (let n = 2; lower.has(name.toLowerCase()); n++) name = `${base} ${n}`;
  return name;
}
