import {
  infiltratorCount,
  MIN_PLAYERS_FOR_TWO,
  type Settings,
  type TimerMinutes,
} from '../game/engine.ts';
import { CATEGORIES, CATEGORY_IDS, categoryName, type CategoryChoice } from '../game/words.ts';
import { Icon } from './Icon.tsx';

const TIMERS: TimerMinutes[] = [0, 2, 3, 5];

interface SettingsFormProps {
  value: Settings;
  players: number;
  onChange: (settings: Settings) => void;
}

export function SettingsForm({ value, players, onChange }: SettingsFormProps) {
  const set = (patch: Partial<Settings>) => onChange({ ...value, ...patch });
  const count = infiltratorCount(value, players);
  const twoAllowed = players >= MIN_PLAYERS_FOR_TWO;
  const featured: CategoryChoice[] = ['miste', 'natale'];

  const category = (id: CategoryChoice, className: string) => (
    <button
      key={id}
      type="button"
      className={className}
      aria-pressed={value.category === id}
      onClick={() => set({ category: id })}
    >
      {id === 'natale' && <Icon name="tree" />}
      {categoryName(id)}
      {id === 'natale' && <small>{CATEGORIES.natale.words.length} parole delle feste</small>}
      {id === 'miste' && <small>Un po' di tutto</small>}
    </button>
  );

  return (
    <div className="settings">
      <fieldset>
        <legend>Categoria</legend>
        <div className="featured">
          {featured.map((id) => category(id, `tile${id === 'natale' ? ' tile-natale' : ''}`))}
        </div>
        <div className="chips">
          {CATEGORY_IDS.filter((id) => id !== 'natale').map((id) => category(id, 'chip'))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Infiltrati</legend>
        <div className="segmented">
          {([1, 2] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={count === n}
              disabled={n === 2 && !twoAllowed}
              onClick={() => set({ infiltrators: n })}
            >
              {n}
            </button>
          ))}
        </div>
        {!twoAllowed && (
          <p className="field-note">Due Infiltrati da {MIN_PLAYERS_FOR_TWO} giocatori in su.</p>
        )}
      </fieldset>

      <fieldset>
        <legend>Tempo per discutere</legend>
        <div className="segmented">
          {TIMERS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              aria-pressed={value.timer === minutes}
              onClick={() => set({ timer: minutes })}
            >
              {minutes === 0 ? 'Off' : `${minutes} min`}
            </button>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        className="switch"
        role="switch"
        aria-checked={value.hint}
        onClick={() => set({ hint: !value.hint })}
      >
        <span>
          Indizio per l'Infiltrato
          <small>{value.hint ? 'Vede il nome della categoria' : 'Non vede nulla: più difficile'}</small>
        </span>
        <i aria-hidden="true" />
      </button>
    </div>
  );
}
