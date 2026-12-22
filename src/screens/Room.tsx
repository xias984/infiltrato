import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import QRCode from 'qrcode';
import { Icon } from '../components/Icon.tsx';
import { Confirm } from '../components/Modal.tsx';
import { HoldCard } from '../components/PlayingCard.tsx';
import { Reveal } from '../components/Reveal.tsx';
import { Scoreboard } from '../components/Scoreboard.tsx';
import { SettingsForm } from '../components/SettingsForm.tsx';
import { Timer } from '../components/Timer.tsx';
import { TurnInfo } from '../components/TurnInfo.tsx';
import { MAX_PLAYERS, MIN_PLAYERS, type Settings } from '../game/engine.ts';
import type { PlayerView, RoomView } from '../game/room.ts';
import { categoryName } from '../game/words.ts';
import { useWakeLock } from '../lib/hooks.ts';
import { play } from '../lib/sound.ts';
import { save } from '../lib/storage.ts';
import { roomLink, type RoomController, type RoomError } from '../net/protocol.ts';

const ERRORS: Record<RoomError, { title: string; text: string; retry: boolean; pass: boolean }> = {
  blocked: {
    title: 'I telefoni non riescono a collegarsi',
    text: 'Internet manca, oppure questa rete blocca il collegamento diretto tra telefoni. Prova a passare dal Wi-Fi ai dati mobili (o viceversa). Altrimenti giocate con un telefono solo.',
    retry: true,
    pass: true,
  },
  'not-found': {
    title: 'Stanza non trovata',
    text: 'Controlla il codice e che chi ha creato la stanza abbia ancora il gioco aperto sullo schermo.',
    retry: true,
    pass: false,
  },
  busy: {
    title: 'Stanza già aperta altrove',
    text: "Questa stanza sembra aperta in un'altra scheda. Chiudila e riprova.",
    retry: true,
    pass: false,
  },
  full: {
    title: 'La stanza è piena',
    text: `Ci sono già ${MAX_PLAYERS} giocatori.`,
    retry: true,
    pass: false,
  },
  kicked: {
    title: 'Sei fuori dalla stanza',
    text: 'Chi ha creato la stanza ti ha tolto dalla lista. Puoi rientrare con lo stesso codice.',
    retry: false,
    pass: false,
  },
  closed: {
    title: 'La stanza è stata chiusa',
    text: 'Chi ha creato la stanza è uscito. Potete crearne una nuova.',
    retry: false,
    pass: false,
  },
  replaced: {
    title: "Stai giocando in un'altra scheda",
    text: 'La partita continua lì: puoi chiudere questa.',
    retry: false,
    pass: false,
  },
};

interface RoomProps {
  room: RoomController;
  onExit: () => void;
  onPass: () => void;
}

export function Room({ room, onExit, onPass }: RoomProps) {
  const { status, error, view } = useSyncExternalStore(room.subscribe, room.getSnapshot);
  const [leaving, setLeaving] = useState(false);
  useWakeLock();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view?.phase, view?.roundNo]);

  const exit = () => {
    room.leave();
    onExit();
  };

  if (status === 'error' && error) {
    const { title, text, retry, pass } = ERRORS[error];
    return (
      <main className="screen">
        <section className="panel notice-panel" role="alert">
          <Icon name="offline" size={56} />
          <h1>{title}</h1>
          <p>{text}</p>
          {pass && (
            <button
              type="button"
              className="btn btn-primary btn-wide"
              onClick={() => {
                room.leave();
                onPass();
              }}
            >
              <Icon name="pass" /> Passa il telefono
            </button>
          )}
          {retry && (
            <button type="button" className="btn btn-wide" onClick={() => room.retry()}>
              <Icon name="clockwise" /> Riprova
            </button>
          )}
          <button type="button" className="btn btn-quiet btn-wide" onClick={exit}>
            Torna alla home
          </button>
        </section>
      </main>
    );
  }

  if (!view) {
    return (
      <main className="screen">
        <section className="panel notice-panel" role="status">
          <span className="waiting-mask">
            <Icon name="mask" size={72} />
          </span>
          <h1>
            {room.host
              ? 'Preparo la stanza…'
              : status === 'reconnecting'
                ? `Rientro nella stanza ${room.code}…`
                : `Entro nella stanza ${room.code}…`}
          </h1>
          {status === 'reconnecting' && (
            <p>Se non succede nulla, forse chi ha creato la stanza ha chiuso il gioco.</p>
          )}
          <button type="button" className="btn btn-wide" onClick={exit}>
            {status === 'reconnecting' ? 'Esci' : 'Annulla'}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="screen">
      <div className="strip">
        <span>
          Stanza <b className="strip-code">{view.code}</b>
        </span>
        <button type="button" className="btn btn-small" onClick={() => setLeaving(true)}>
          <Icon name="exit" size={20} /> Esci
        </button>
      </div>
      {status === 'reconnecting' && (
        <p className="banner" role="status">
          <Icon name="offline" />
          {room.host
            ? 'Collegamento interrotto: sto riaprendo la stanza. Chi è già dentro può continuare.'
            : 'Collegamento perso: sto rientrando…'}
        </p>
      )}
      <Phase room={room} view={view} online={status === 'online' || room.host !== null} />
      {leaving && (
        <Confirm
          title="Uscire dalla stanza?"
          text={
            room.host
              ? 'Hai creato tu la stanza: se esci, si chiude per tutti.'
              : 'Perderai i tuoi punti. Potrai rientrare con lo stesso codice.'
          }
          confirmLabel="Esci"
          onClose={() => setLeaving(false)}
          onConfirm={exit}
        />
      )}
    </main>
  );
}

interface PhaseProps {
  room: RoomController;
  view: RoomView;
  /** Senza collegamento le azioni andrebbero perse: i pulsanti aspettano. */
  online: boolean;
}

function Phase({ room, view, online }: PhaseProps) {
  const me = view.players.find((p) => p.id === view.you);
  if (view.phase === 'lobby') return <Lobby room={room} view={view} />;
  if (view.phase === 'reveal') return <RoomReveal key={view.roundNo} room={room} view={view} />;
  if (!me?.inRound) {
    return (
      <>
        <h1 className="phase-title">Partita in corso</h1>
        <p className="lead">Sei nella stanza: giochi dalla prossima partita.</p>
        <PlayerList room={room} view={view} show="connection" />
      </>
    );
  }
  if (view.phase === 'cards') {
    return <Cards key={view.roundNo} room={room} view={view} me={me} online={online} />;
  }
  if (view.phase === 'discussion') return <Discussion room={room} view={view} />;
  return <Vote key={view.roundNo} room={room} view={view} online={online} />;
}

function hostName(view: RoomView): string {
  return view.players.find((p) => p.isHost)?.name ?? '';
}

function Lobby({ room, view }: { room: RoomController; view: RoomView }) {
  const { players, settings } = view;
  const missing = MIN_PLAYERS - players.length;
  const known = useRef(players.length);

  useEffect(() => {
    if (players.length > known.current) play('join');
    known.current = players.length;
  }, [players.length]);

  return (
    <>
      {view.notice && <p className="banner">{view.notice}</p>}
      <Invite code={view.code} />
      <PlayerList room={room} view={view} show="connection" />
      {room.host && settings.category ? (
        <section className="panel">
          <SettingsForm
            value={{ ...settings, category: settings.category }}
            players={players.length}
            onChange={(next: Settings) => {
              save('settings', next);
              room.host?.updateSettings(next);
            }}
          />
        </section>
      ) : (
        <section className="panel">
          <h2>La partita</h2>
          <dl className="summary">
            <dt>Categoria</dt>
            <dd>{settings.category ? categoryName(settings.category) : 'Segreta'}</dd>
            <dt>Infiltrati</dt>
            <dd>{view.infiltratorCount}</dd>
            <dt>Indizio per l'Infiltrato</dt>
            <dd>{settings.hint ? 'Sì' : 'No'}</dd>
            <dt>Tempo</dt>
            <dd>{settings.timer ? `${settings.timer} minuti` : 'Senza limite'}</dd>
          </dl>
        </section>
      )}
      <div className="actions actions-sticky">
        {room.host ? (
          <button
            type="button"
            className="btn btn-primary btn-wide"
            disabled={missing > 0}
            onClick={() => room.host?.start()}
          >
            {missing > 0 ? (
              `${missing === 1 ? 'Manca' : 'Mancano'} ${missing} ${missing === 1 ? 'giocatore' : 'giocatori'}`
            ) : (
              <>
                <Icon name="play" /> Inizia partita
              </>
            )}
          </button>
        ) : (
          <p className="waiting" role="status">
            Aspettiamo che {hostName(view)} inizi la partita
          </p>
        )}
      </div>
    </>
  );
}

function Invite({ code }: { code: string }) {
  const link = roomLink(code);
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(link, {
      margin: 2,
      width: 440,
      color: { dark: '#1c1a17', light: '#fbf5e6' },
    }).then((url) => active && setQr(url));
    return () => {
      active = false;
    };
  }, [link]);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(null), 4000);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied('yes');
    } catch {
      setCopied('no');
    }
  };

  return (
    <section className="panel invite">
      <div className="invite-code">
        <h2>Codice stanza</h2>
        <p className="room-code" aria-label={`Codice ${[...code].join(' ')}`}>
          {code}
        </p>
        <button type="button" className="btn btn-wide" onClick={() => void copy()}>
          <Icon name={copied === 'yes' ? 'check' : 'copy'} />
          {copied === 'yes' ? 'Link copiato' : 'Copia link'}
        </button>
      </div>
      <figure>
        {qr && <img src={qr} alt={`QR code per entrare nella stanza ${code}`} width="220" height="220" />}
        <figcaption>Inquadralo per entrare</figcaption>
      </figure>
      {copied === 'no' && (
        <p className="invite-link" role="alert">
          Copia a mano questo link: <span>{link}</span>
        </p>
      )}
    </section>
  );
}

interface PlayerListProps {
  room: RoomController;
  view: RoomView;
  show: 'connection' | 'ready' | 'voted';
}

function PlayerList({ room, view, show }: PlayerListProps) {
  const [removing, setRemoving] = useState<PlayerView | null>(null);
  const players = show === 'connection' ? view.players : view.players.filter((p) => p.inRound);

  const status = (player: PlayerView) => {
    if (!player.connected) return 'Non collegato';
    if (show === 'ready') return player.ready ? 'Pronto' : 'Guarda la carta';
    if (show === 'voted') return player.voted ? 'Ha votato' : 'Sta pensando';
    return player.isHost ? 'Ha creato la stanza' : 'Collegato';
  };
  const done = (player: PlayerView) =>
    show === 'ready' ? player.ready : show === 'voted' ? player.voted : false;

  return (
    <section className="panel">
      <h2>
        Giocatori{' '}
        <span className="count">
          {show === 'connection' ? `${players.length}/${MAX_PLAYERS}` : null}
        </span>
      </h2>
      <ul className="players">
        {players.map((player) => (
          <li key={player.id} data-off={!player.connected}>
            <span className="dot" data-on={player.connected} aria-hidden="true" />
            <span className="player-name">
              {player.name}
              {player.id === view.you && ' (tu)'}
              <small>{status(player)}</small>
            </span>
            {done(player) && <Icon name="check" />}
            {show === 'connection' && player.score > 0 && (
              <span className="tag">{player.score} pt</span>
            )}
            {room.host &&
              !player.isHost &&
              (!player.connected || view.phase === 'lobby') && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Rimuovi ${player.name}`}
                  onClick={() => setRemoving(player)}
                >
                  <Icon name="close" size={20} />
                </button>
              )}
          </li>
        ))}
      </ul>
      {removing && (
        <Confirm
          title={`Rimuovere ${removing.name}?`}
          text={
            view.phase === 'lobby'
              ? 'Perderà i suoi punti. Potrà rientrare con il codice della stanza.'
              : "Gli altri continuano a giocare. Se era l'Infiltrato, la partita si annulla."
          }
          confirmLabel="Rimuovi"
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            room.host?.remove(removing.id);
            setRemoving(null);
          }}
        />
      )}
    </section>
  );
}

function Cards({ room, view, me, online }: PhaseProps & { me: PlayerView }) {
  const [seen, setSeen] = useState(false);
  const markSeen = useCallback(() => setSeen(true), []);
  const inRound = view.players.filter((p) => p.inRound);
  const ready = inRound.filter((p) => p.ready).length;

  return (
    <>
      <h1 className="phase-title">La tua carta</h1>
      {view.card && <HoldCard card={view.card} onSeen={markSeen} />}
      <div className="actions">
        {me.ready ? (
          <p className="waiting" role="status">
            Aspettiamo gli altri
          </p>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-wide"
            disabled={!seen || !online}
            onClick={() => room.ready()}
          >
            <Icon name="check" /> Ho visto la mia carta
          </button>
        )}
        <p className="counter">
          Pronti <b>{ready}</b> su {inRound.length}
        </p>
      </div>
      <PlayerList room={room} view={view} show="ready" />
      {room.host && ready < inRound.length && (
        <button type="button" className="btn btn-quiet btn-wide" onClick={() => room.host?.discuss()}>
          Inizia senza aspettare
        </button>
      )}
    </>
  );
}

function Discussion({ room, view }: { room: RoomController; view: RoomView }) {
  const [peek, setPeek] = useState(false);
  return (
    <>
      <h1 className="phase-title">Date gli indizi</h1>
      {view.starterId && view.direction && (
        <TurnInfo starter={view.names[view.starterId]} direction={view.direction} />
      )}
      {view.timer && <Timer endsAt={view.timer.endsAt} totalMs={view.timer.totalMs} />}
      <p className="lead">
        Un indizio a testa, una parola o una frase breve. Poi discutete: chi sta bluffando?
      </p>
      <div className="actions">
        {room.host ? (
          <button
            type="button"
            className="btn btn-primary btn-wide"
            onClick={() => room.host?.openVote()}
          >
            <Icon name="vote" /> Vai al voto
          </button>
        ) : (
          <p className="waiting">{hostName(view)} aprirà il voto</p>
        )}
        <button type="button" className="btn btn-wide" onClick={() => setPeek(!peek)}>
          <Icon name={peek ? 'hide' : 'eye'} /> {peek ? 'Metti via la carta' : 'Riguarda la mia carta'}
        </button>
      </div>
      {peek && view.card && <HoldCard card={view.card} />}
    </>
  );
}

function Vote({ room, view, online }: PhaseProps) {
  const [chosen, setChosen] = useState<string | null>(view.myVote);
  const [editing, setEditing] = useState(false);
  const inRound = view.players.filter((p) => p.inRound);
  const voted = inRound.filter((p) => p.voted).length;
  const locked = view.myVote !== null && !editing;
  const selected = locked ? view.myVote : chosen;

  return (
    <>
      <h1 className="phase-title">Chi è l'Infiltrato?</h1>
      <div className="vote-list">
        {inRound
          .filter((p) => p.id !== view.you)
          .map((player) => (
            <button
              key={player.id}
              type="button"
              className="vote-btn"
              aria-pressed={selected === player.id}
              disabled={locked}
              onClick={() => setChosen(player.id)}
            >
              {player.name}
            </button>
          ))}
      </div>
      <div className="actions">
        {locked ? (
          <button type="button" className="btn btn-wide" onClick={() => setEditing(true)}>
            Cambia voto
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-wide"
            disabled={!online || !inRound.some((p) => p.id === chosen)}
            onClick={() => {
              if (chosen) room.vote(chosen);
              setEditing(false);
            }}
          >
            <Icon name="vote" /> Conferma il voto
          </button>
        )}
        <p className="counter">
          Hanno votato <b>{voted}</b> su {inRound.length}
        </p>
      </div>
      <PlayerList room={room} view={view} show="voted" />
      {room.host && (
        <button
          type="button"
          className="btn btn-quiet btn-wide"
          onClick={() => room.host?.closeVote()}
        >
          Chiudi il voto adesso
        </button>
      )}
    </>
  );
}

function RoomReveal({ room, view }: { room: RoomController; view: RoomView }) {
  if (!view.result) return null;
  const host = room.host;
  const caughtMe = view.result.accused.includes(view.you);
  return (
    <Reveal
      result={view.result}
      nameOf={(id) => view.names[id] ?? ''}
      onLastChance={host ? (guessed) => host.lastChance(guessed) : undefined}
      waitingText={
        caughtMe
          ? 'Ti hanno scoperto! Di\' ad alta voce qual è la parola segreta: se indovini, vinci tu.'
          : "L'Infiltrato prova a indovinare la parola segreta. Non dategli indizi!"
      }
    >
      <Scoreboard players={view.players} you={view.you} />
      <div className="actions">
        {host ? (
          <>
            <button type="button" className="btn btn-primary btn-wide" onClick={() => host.start()}>
              <Icon name="play" /> Nuova partita
            </button>
            <button type="button" className="btn btn-wide" onClick={() => host.lobby()}>
              <Icon name="settings" /> Giocatori e impostazioni
            </button>
          </>
        ) : (
          <p className="waiting">{hostName(view)} può iniziare una nuova partita</p>
        )}
      </div>
    </Reveal>
  );
}
