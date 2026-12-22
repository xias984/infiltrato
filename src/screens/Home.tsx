import { useState } from 'react';
import { HowTo } from '../components/HowTo.tsx';
import { Icon } from '../components/Icon.tsx';
import { cleanName, NAME_MAX } from '../game/engine.ts';
import { load, save } from '../lib/storage.ts';
import { cleanCode, CODE_LENGTH } from '../net/protocol.ts';

interface HomeProps {
  invitedTo: string;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
  onPass: () => void;
}

export function Home({ invitedTo, onCreate, onJoin, onPass }: HomeProps) {
  const [name, setName] = useState(() => load('name', ''));
  const [code, setCode] = useState(invitedTo);
  const [problem, setProblem] = useState<'name' | 'code' | null>(null);
  const [help, setHelp] = useState(false);

  const withName = (go: (name: string) => void) => {
    const clean = cleanName(name);
    if (!clean) {
      setProblem('name');
      document.getElementById('player-name')?.focus();
      return;
    }
    save('name', clean);
    go(clean);
  };

  const join = () => {
    if (code.length !== CODE_LENGTH) {
      setProblem('code');
      document.getElementById('room-code')?.focus();
      return;
    }
    withName((clean) => onJoin(code, clean));
  };

  const createButton = (
    <button
      type="button"
      className={`btn btn-wide${invitedTo ? '' : ' btn-primary'}`}
      onClick={() => withName(onCreate)}
    >
      <Icon name="plus" /> Crea stanza
    </button>
  );

  return (
    <main className="screen home">
      <section className="hero">
        <div className="fan" aria-hidden="true">
          <i />
          <i>
            <Icon name="mask" size={44} />
          </i>
          <i />
        </div>
        <h1>L'Infiltrato</h1>
        <p>Tutti conoscono la parola segreta. Tranne uno.</p>
      </section>

      <section className="panel">
        <h2>
          <Icon name="phones" /> Ognuno sul proprio telefono
        </h2>
        <label className="field">
          Il tuo nome
          <input
            id="player-name"
            value={name}
            maxLength={NAME_MAX}
            autoComplete="given-name"
            enterKeyHint="done"
            aria-invalid={problem === 'name'}
            onChange={(event) => {
              setName(event.target.value);
              setProblem(null);
            }}
          />
        </label>
        {problem === 'name' && (
          <p className="field-error" role="alert">
            Scrivi il tuo nome per giocare.
          </p>
        )}
        {!invitedTo && (
          <>
            {createButton}
            <p className="or">oppure entra con un codice</p>
          </>
        )}
        <form
          className="join"
          onSubmit={(event) => {
            event.preventDefault();
            join();
          }}
        >
          <label className="field">
            Codice stanza
            <input
              id="room-code"
              className="code-input"
              value={code}
              placeholder="ABCD"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={problem === 'code'}
              onChange={(event) => {
                setCode(cleanCode(event.target.value));
                setProblem(null);
              }}
            />
          </label>
          <button type="submit" className={`btn${invitedTo ? ' btn-primary' : ''}`}>
            <Icon name="enter" /> Entra
          </button>
        </form>
        {problem === 'code' && (
          <p className="field-error" role="alert">
            Il codice ha {CODE_LENGTH} caratteri, senza 0, O, 1 e I.
          </p>
        )}
        {invitedTo && (
          <>
            <p className="or">oppure</p>
            {createButton}
          </>
        )}
      </section>

      <section className="panel">
        <h2>
          <Icon name="pass" /> Passa il telefono
        </h2>
        <p>Un solo telefono per tutti, anche senza internet.</p>
        <button type="button" className="btn btn-wide" onClick={onPass}>
          <Icon name="play" /> Gioca con un telefono
        </button>
      </section>

      <button type="button" className="btn btn-quiet btn-wide" onClick={() => setHelp(true)}>
        <Icon name="help" /> Come si gioca
      </button>
      {help && <HowTo onClose={() => setHelp(false)} />}
    </main>
  );
}
