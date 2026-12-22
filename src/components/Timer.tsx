import { useEffect, useRef, useState } from 'react';
import { play } from '../lib/sound.ts';

export function Timer({ endsAt, totalMs }: { endsAt: number; totalMs: number }) {
  const [now, setNow] = useState(Date.now);
  const left = Math.max(0, endsAt - now);
  const running = useRef(left > 0);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (left > 0 || !running.current) return;
    running.current = false;
    play('timer');
  }, [left]);

  const seconds = Math.ceil(left / 1000);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return (
    <div className="timer" data-low={seconds <= 20} role="timer">
      <span className="timer-clock">{clock}</span>
      <span className="timer-track">
        <span style={{ transform: `scaleX(${Math.min(1, left / totalMs)})` }} />
      </span>
      {left === 0 && <strong className="timer-over">Tempo scaduto: è ora di votare!</strong>}
    </div>
  );
}
