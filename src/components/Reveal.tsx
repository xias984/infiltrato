import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Outcome, Result } from '../game/engine.ts';
import { play } from '../lib/sound.ts';
import { Icon } from './Icon.tsx';

/** 0 attesa, 1 il più votato, 2 chi era l'Infiltrato, 3 parola segreta e classifica. */
const STAGE_MS = [1800, 2400, 2400];
const LAST_STAGE = 3;

const OUTCOMES: Record<Outcome, { title: string; text: string }> = {
  giocatori: { title: 'Vincono i Giocatori!', text: 'Infiltrato scoperto: 1 punto a testa.' },
  infiltrato: {
    title: "Vince L'Infiltrato!",
    text: "Nessuno l'ha scoperto: 2 punti per il bluff.",
  },
  rubata: {
    title: 'Vittoria rubata!',
    text: "L'Infiltrato ha indovinato la parola: 2 punti.",
  },
};

interface RevealProps {
  result: Result & { word: string | null };
  nameOf: (id: string) => string;
  /** Presente solo su chi può decidere l'ultima chance. */
  onLastChance?: (guessed: boolean) => void;
  waitingText?: string;
  /** Classifica e pulsanti, mostrati a suspense finita. */
  children: ReactNode;
}

export function Reveal({ result, nameOf, onLastChance, waitingText, children }: RevealProps) {
  // Chi rientra a cose fatte (ultima chance già decisa) non rivede la suspense.
  const [stage, setStage] = useState(result.caught && result.outcome ? LAST_STAGE : 0);
  const { accused, infiltrators, caught, outcome, word, tally } = result;
  const done = stage >= LAST_STAGE;
  const pending = done && !outcome;
  const chance = useRef<HTMLElement>(null);
  const names = (ids: string[]) => ids.map(nameOf).join(' e ');

  useEffect(() => {
    if (stage > 0) play('reveal');
    if (stage >= LAST_STAGE) return;
    const id = setTimeout(() => setStage(stage + 1), STAGE_MS[stage]);
    return () => clearTimeout(id);
  }, [stage]);

  useEffect(() => {
    if (pending) chance.current?.scrollIntoView({ block: 'end' });
  }, [pending]);

  return (
    <div className="reveal" aria-live="polite">
      {stage === 0 && (
        <div className="suspense">
          <Icon name="mask" size={104} />
          <p>Il gruppo ha deciso…</p>
        </div>
      )}

      {stage >= 1 && (
        <section className="reveal-block">
          <h2>{accused.length > 1 ? 'Parità tra' : 'Il più votato'}</h2>
          <p className="reveal-name">{accused.length > 0 ? names(accused) : 'Nessuno'}</p>
        </section>
      )}

      {stage >= 2 && (
        <section className="reveal-block reveal-role">
          <h2>{infiltrators.length > 1 ? 'Gli Infiltrati erano' : "L'Infiltrato era"}</h2>
          <p className="reveal-name">
            <Icon name="mask" size={40} /> {names(infiltrators)}
          </p>
          <p>
            {infiltrators.length > 1
              ? caught
                ? 'Ne avete scoperto uno!'
                : "L'hanno fatta franca!"
              : caught
                ? 'Scoperto!'
                : "L'ha fatta franca!"}
          </p>
        </section>
      )}

      {pending && (
        <section ref={chance} className="panel last-chance">
          <h2>Ultima chance</h2>
          {onLastChance ? (
            <>
              <p>
                <strong>{names(accused)}</strong> dice ad alta voce una sola parola. Gli altri
                confermano se è giusta.
              </p>
              <p className="question">Ha indovinato la parola segreta?</p>
              <div className="btn-pair">
                <button type="button" className="btn" onClick={() => onLastChance(false)}>
                  <Icon name="close" /> No
                </button>
                <button type="button" className="btn btn-primary" onClick={() => onLastChance(true)}>
                  <Icon name="check" /> Sì
                </button>
              </div>
            </>
          ) : (
            <p>{waitingText}</p>
          )}
        </section>
      )}

      {done && outcome && (
        <>
          <section className="reveal-block reveal-word">
            <h2>La parola segreta</h2>
            <p>{word}</p>
          </section>
          <section className="outcome">
            <Icon name={outcome === 'giocatori' ? 'trophy' : 'mask'} size={44} />
            <div>
              <h2>{OUTCOMES[outcome].title}</h2>
              <p>{OUTCOMES[outcome].text}</p>
            </div>
          </section>
          {tally.length > 0 && (
            <section className="panel">
              <h2>I voti</h2>
              <ul className="tally">
                {tally.map((row) => (
                  <li key={row.id}>
                    <b>{row.voters.length}</b>
                    <span>
                      <strong>{nameOf(row.id)}</strong>
                      <small>da {row.voters.map(nameOf).join(', ')}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {children}
        </>
      )}
    </div>
  );
}
