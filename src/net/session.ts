import { load, remove, save } from '../lib/storage.ts';

const MAX_AGE_MS = 4 * 60 * 60 * 1000;

export interface Session {
  role: 'host' | 'guest';
  code: string;
  at: number;
}

export function saveSession(role: Session['role'], code: string): void {
  save('session', { role, code, at: Date.now() } satisfies Session);
}

export function clearSession(): void {
  remove('session');
  remove('host');
}

export function currentSession(): Session | null {
  const session = load<Session | null>('session', null);
  return session && Date.now() - session.at < MAX_AGE_MS ? session : null;
}
