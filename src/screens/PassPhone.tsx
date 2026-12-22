import { useCallback, useEffect, useState } from 'react';
import { Icon } from '../components/Icon.tsx';
import { Confirm } from '../components/Modal.tsx';
import { PlayingCard } from '../components/PlayingCard.tsx';
import { Reveal } from '../components/Reveal.tsx';
import { Scoreboard } from '../components/Scoreboard.tsx';
import { SettingsForm } from '../components/SettingsForm.tsx';
import { Timer } from '../components/Timer.tsx';
import { TurnInfo } from '../components/TurnInfo.tsx';
import {
  addScores,
  cardFor,
  cleanName,
  dealRound,
  DEFAULT_SETTINGS,
  judge,
  MAX_PLAYERS,
  MIN_PLAYERS,
  NAME_MAX,
  randomToken,
  type Card,
  type Result,
  type Round,
  type Settings,
} from '../game/engine.ts';
import { useSettled, useWakeLock } from '../lib/hooks.ts';
import { load, save } from '../lib/storage.ts';

interface Player {
  id: string;
  name: string;
  score: number;
}

interface PassState {
  phase: 'setup' | 'cards' | 'discussion' | 'accuse' | 'reveal';
  players: Player[];
  settings: Settings;
  round: Round | null;
  turn: number;
  timerEndsAt: number | null;
  result: Result | null;
  used: string[];
}

function initialState(): PassState {
  const saved = load<PassState | null>('pass', null, 'session');
  if (saved) return saved;
  return {
    phase: 'setup',
    players: load<string[]>('passNames', []).map((name) => ({ id: randomToken(), name, score: 0 })),
    settings: { ...DEFAULT_SETTINGS, ...load<Partial<Settings>>('settings', {}) },
    round: null,
    turn: 0,
    timerEndsAt: null,
    result: null,
    used: [],
  };
}

export function PassPhone({ onExit }: { onExit: () => void }) {
  const [state, setState] = useState(initialState);
  const [leaving, setLeaving] = useState(false);
  const { phase, players, settings, round, turn, result } = state;
  const patch = useCallback(
    (next: Partial<PassState>) => setState((current) => ({ ...current, ...next })),
    [],
  );
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '';
  useWakeLock();

  useEffect(() => {
    save('pass', state, 'session');
  }, [state]);
  useEffect(() => {
    save('passNames', players.map((p) => p.name));
    save('settings', settings);
  }, [players, settings]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [phase, turn]);

  const deal = () => {
    const next = dealRound(
      players.map((p) => p.id),
      settings,
      state.used,
    );
    patch({ ...next, phase: 'cards', turn: 0, result: null, timerEndsAt: null });
  };

  const nextTurn = () => {
    if (turn + 1 < players.length) patch({ turn: turn + 1 });
    else {
      patch({
        phase: 'discussion',
        timerEndsAt: settings.timer ? Date.now() + settings.timer * 60_000 : null,
      });
    }
  };

  const accuse = (accused: string[]) => {
    if (!round) return;
    const verdict = judge(round, accused);
    patch({
      phase: 'reveal',
      result: verdict,
      players: verdict.outcome ? addScores(players, round, verdict.outcome) : players,
    });
  };

  const lastChance = (guessed: boolean) => {
    if (!round || !result || result.outcome) return;
    const outcome = guessed ? 'rubata' : 'giocatori';
    patch({ result: { ...result, outcome }, players: addScores(players, round, outcome) });
  };

  const current = players[turn];
  const card = round && current ? cardFor(round, current.id) : null;

  return (
    <main className="screen">
      <div className="strip">
        <span>Passa il telefono</span>
        <button
          type="button"
          className="btn btn-small"
          onClick={() => (phase === 'setup' ? onExit() : setLeaving(true))}
        >
          <Icon name="exit" size={20} /> {phase === 'setup' ? 'Home' : 'Esci'}
        </button>
      </div>

      {phase === 'setup' && (
        <Setup players={players} settings={settings} onPatch={patch} onStart={deal} />
      )}
      {phase === 'cards' && card && (
        <Handoff
          key={current.id}
          name={current.name}
          card={card}
          last={turn + 1 === players.length}
          onNext={nextTurn}
        />
      )}
      {phase === 'discussion' && round && (
        <>
          <h1 className="phase-title">Date gli indizi</h1>
          <TurnInfo starter={nameOf(round.starter)} direction={round.direction} />
          {state.timerEndsAt !== null && (
            <Timer endsAt={state.timerEndsAt} totalMs={settings.timer * 60_000} />
          )}
          <p className="lead">
            Un indizio a testa, una parola o una frase breve. Poi discutete: chi sta bluffando?
          </p>
          <div className="actions">
            <button
              type="button"
              className="btn btn-primary btn-wide"
              onClick={() => patch({ phase: 'accuse' })}
            >
              <Icon name="vote" /> Vai al voto
            </button>
          </div>
        </>
      )}
      {phase === 'accuse' && <Accuse players={players} onAccuse={accuse} />}
      {phase === 'reveal' && result && round && (
        <Reveal
          result={{ ...result, word: result.outcome ? round.word : null }}
          nameOf={nameOf}
          onLastChance={lastChance}
        >
          <Scoreboard players={players} />
          <div className="actions">
            <button type="button" className="btn btn-primary btn-wide" onClick={deal}>
              <Icon name="play" /> Nuova partita
            </button>
            <button
              type="button"
              className="btn btn-wide"
              onClick={() => patch({ phase: 'setup', round: null, result: null })}
            >
              <Icon name="settings" /> Giocatori e impostazioni
            </button>
          </div>
        </Reveal>
      )}

      {leaving && (
        <Confirm
          title="Interrompere la partita?"
          text="Torni alla lista dei giocatori. La classifica resta salvata."
          confirmLabel="Interrompi"
          onClose={() => setLeaving(false)}
          onConfirm={() => {
            setLeaving(false);
            patch({ phase: 'setup', round: null, result: null });
          }}
        />
      )}
    </main>
  );
}

interface SetupProps {
  players: Player[];
  settings: Settings;
  onPatch: (next: Partial<PassState>) => void;
  onStart: () => void;
}

function Setup({ players, settings, onPatch, onStart }: SetupProps) {
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState('');
  const missing = MIN_PLAYERS - players.length;

  const add = () => {
    const name = cleanName(draft);
    if (!name) return;
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      setProblem(`${name} c'è già: usa un nome diverso.`);
      return;
    }
    onPatch({ players: [...players, { id: randomToken(), name, score: 0 }] });
    setDraft('');
  };

  return (
    <>
      <section className="panel">
        <h2>
          Giocatori <span className="count">{players.length}/{MAX_PLAYERS}</span>
        </h2>
        <ul className="players">
          {players.map((player) => (
            <li key={player.id}>
              <span className="player-name">{player.name}</span>
              {player.score > 0 && <span className="tag">{player.score} pt</span>}
              <button
                type="button"
                className="icon-btn"
                aria-label={`Togli ${player.name}`}
                onClick={() => onPatch({ players: players.filter((p) => p.id !== player.id) })}
              >
                <Icon name="close" size={20} />
              </button>
            </li>
          ))}
        </ul>
        {players.length < MAX_PLAYERS && (
          <form
            className="join"
            onSubmit={(event) => {
              event.preventDefault();
              add();
            }}
          >
            <label className="field">
              Nuovo nome
              <input
                id="new-player"
                value={draft}
                maxLength={NAME_MAX}
                autoComplete="off"
                enterKeyHint="next"
                onChange={(event) => {
                  setDraft(event.target.value);
                  setProblem('');
                }}
              />
            </label>
            <button type="submit" className="btn">
              <Icon name="plus" /> Aggiungi
            </button>
          </form>
        )}
        {problem && (
          <p className="field-error" role="alert">
            {problem}
          </p>
        )}
      </section>
      <section className="panel">
        <SettingsForm
          value={settings}
          players={players.length}
          onChange={(next) => onPatch({ settings: next })}
        />
      </section>
      <div className="actions actions-sticky">
        <button
          type="button"
          className="btn btn-primary btn-wide"
          disabled={missing > 0}
          onClick={onStart}
        >
          {missing > 0 ? (
            `${missing === 1 ? 'Manca' : 'Mancano'} ${missing} ${missing === 1 ? 'giocatore' : 'giocatori'}`
          ) : (
            <>
              <Icon name="play" /> Inizia partita
            </>
          )}
        </button>
      </div>
    </>
  );
}

interface HandoffProps {
  name: string;
  card: Card;
  last: boolean;
  onNext: () => void;
}

function Handoff({ name, card, last, onNext }: HandoffProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="handoff">
      <h1 className="phase-title">
        {open ? (
          <>Solo per {name}</>
        ) : (
          <>
            Passa il telefono a <strong>{name}</strong>
          </>
        )}
      </h1>
      <PlayingCard card={card} open={open} />
      <div className="actions">
        {open ? (
          <HandoffButton key="hide" onClick={onNext}>
            <Icon name="hide" /> {last ? 'Nascondi e inizia' : 'Nascondi e passa al prossimo'}
          </HandoffButton>
        ) : (
          <HandoffButton key="show" onClick={() => setOpen(true)}>
            <Icon name="eye" /> Mostra la mia carta
          </HandoffButton>
        )}
      </div>
    </div>
  );
}

/** Attivo dopo un attimo: un doppio tocco non deve scoprire la carta di chi viene dopo. */
function HandoffButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  const settled = useSettled(700);
  return (
    <button
      type="button"
      className="btn btn-primary btn-wide"
      aria-disabled={!settled}
      onClick={() => settled && onClick()}
    >
      {children}
    </button>
  );
}

function Accuse({ players, onAccuse }: { players: Player[]; onAccuse: (ids: string[]) => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <>
      <h1 className="phase-title">Chi è il più votato?</h1>
      <p className="lead">Al tre, indicate tutti insieme chi vi sembra l'Infiltrato.</p>
      <div className="vote-list">
        {players.map((player) => (
          <button
            key={player.id}
            type="button"
            className="vote-btn"
            aria-pressed={chosen === player.id}
            onClick={() => setChosen(player.id)}
          >
            {player.name}
          </button>
        ))}
        <button
          type="button"
          className="vote-btn vote-none"
          aria-pressed={chosen === ''}
          onClick={() => setChosen('')}
        >
          Parità, nessun accordo
        </button>
      </div>
      <div className="actions actions-sticky">
        <button
          type="button"
          className="btn btn-primary btn-wide"
          disabled={chosen === null}
          onClick={() => onAccuse(chosen ? [chosen] : [])}
        >
          <Icon name="eye" /> Rivela
        </button>
      </div>
    </>
  );
}
