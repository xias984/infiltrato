import type { Direction } from '../game/engine.ts';
import { Icon } from './Icon.tsx';

export function TurnInfo({ starter, direction }: { starter: string; direction: Direction }) {
  return (
    <div className="turn-info">
      <p className="turn-starter">
        Comincia <strong>{starter}</strong>
      </p>
      <p className="turn-direction">
        <Icon name={direction === 'orario' ? 'clockwise' : 'counter'} />
        Poi si gira in senso {direction}
      </p>
    </div>
  );
}
