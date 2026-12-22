import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Card } from '../game/engine.ts';
import { play } from '../lib/sound.ts';
import { Icon } from './Icon.tsx';

const HOLD_MS = 350;
const FLIP_MS = 420;

/**
 * Le due carte hanno stessa forma e stessi colori: chi sbircia da lontano non deve capire il ruolo.
 * Il contenuto esiste nella pagina solo mentre la carta è girata.
 */
function CardFace({ card }: { card: Card }) {
  const isInfiltrator = card.role === 'infiltrato';
  const main = isInfiltrator ? "L'Infiltrato" : card.word;
  const longest = Math.max(...main.split(' ').map((part) => part.length));
  const style = { '--fit': `${Math.min(20, 150 / longest)}cqw` } as CSSProperties;
  return (
    <>
      <span className="card-label">{isInfiltrator ? 'Tu sei' : 'La parola segreta'}</span>
      <span className="card-word" style={style}>
        {main}
      </span>
      <span className="card-note">
        {card.category ? (
          <>
            Categoria
            <b>{card.category}</b>
          </>
        ) : (
          <>
            Nessun indizio
            <b>Ascolta e bluffa</b>
          </>
        )}
      </span>
    </>
  );
}

export function PlayingCard({ card, open }: { card: Card; open: boolean }) {
  const [mounted, setMounted] = useState(open);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open !== wasOpen.current) play('flip');
    wasOpen.current = open;
    if (open) {
      setMounted(true);
      return;
    }
    const id = setTimeout(() => setMounted(false), FLIP_MS);
    return () => clearTimeout(id);
  }, [open]);

  return (
    <div className="card" data-open={open}>
      <div className="card-inner">
        <div className="card-back">
          <Icon name="mask" size={96} />
        </div>
        <div className="card-front" aria-hidden={!open}>
          {(open || mounted) && <CardFace card={card} />}
        </div>
      </div>
    </div>
  );
}

/**
 * Tieni premuto: si vede finché tieni il dito. Tocco breve: si apre e resta aperta fino al tocco
 * successivo. Si decide tutto su pointerdown/up, senza `click`, così il rilascio non la riapre.
 */
export function HoldCard({ card, onSeen }: { card: Card; onSeen?: () => void }) {
  const [open, setOpen] = useState(false);
  const press = useRef<{ at: number; wasOpen: boolean } | null>(null);

  useEffect(() => {
    if (open) onSeen?.();
  }, [open, onSeen]);

  useEffect(() => {
    const cover = () => {
      press.current = null;
      setOpen(false);
    };
    document.addEventListener('visibilitychange', cover);
    window.addEventListener('blur', cover);
    return () => {
      document.removeEventListener('visibilitychange', cover);
      window.removeEventListener('blur', cover);
    };
  }, []);

  return (
    <div
      className="card-touch"
      role="button"
      tabIndex={0}
      aria-pressed={open}
      aria-label={open ? 'Carta scoperta: tocca per coprirla' : 'Carta coperta: tieni premuto per svelare'}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        press.current = { at: performance.now(), wasOpen: open };
        setOpen(true);
      }}
      onPointerUp={() => {
        if (!press.current) return;
        const { at, wasOpen } = press.current;
        press.current = null;
        if (wasOpen || performance.now() - at > HOLD_MS) setOpen(false);
      }}
      onPointerCancel={() => {
        press.current = null;
        setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) setOpen(!open);
      }}
    >
      <PlayingCard card={card} open={open} />
      <p className="card-hint">{open ? 'Rilascia o tocca per coprire' : 'Tieni premuto per svelare'}</p>
    </div>
  );
}
