/** localStorage può essere vietato (navigazione privata, webview): il gioco deve funzionare lo stesso. */
export function load<T>(key: string, fallback: T, store: 'local' | 'session' = 'local'): T {
  try {
    const raw = area(store).getItem(`infiltrato.${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown, store: 'local' | 'session' = 'local'): void {
  try {
    area(store).setItem(`infiltrato.${key}`, JSON.stringify(value));
  } catch {
    // Nessun salvataggio disponibile: si prosegue in memoria.
  }
}

export function remove(key: string, store: 'local' | 'session' = 'local'): void {
  try {
    area(store).removeItem(`infiltrato.${key}`);
  } catch {
    // Come sopra.
  }
}

function area(store: 'local' | 'session'): Storage {
  return store === 'local' ? localStorage : sessionStorage;
}
