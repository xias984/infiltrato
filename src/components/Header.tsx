import { useState } from 'react';
import { isMuted, play, setMuted, unlockAudio } from '../lib/sound.ts';
import { load, save } from '../lib/storage.ts';
import { HowTo } from './HowTo.tsx';
import { Icon } from './Icon.tsx';

export type Theme = 'natale' | 'classico';

const BAR_COLOR: Record<Theme, string> = { natale: '#0c2a20', classico: '#0e1730' };

export function initialTheme(): Theme {
  return load<Theme>('theme', 'natale') === 'classico' ? 'classico' : 'natale';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme]);
}

interface HeaderProps {
  theme: Theme;
  onTheme: (theme: Theme) => void;
}

export function Header({ theme, onTheme }: HeaderProps) {
  const [muted, setMutedState] = useState(isMuted);
  const [help, setHelp] = useState(false);
  const next: Theme = theme === 'natale' ? 'classico' : 'natale';

  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
    if (muted) {
      unlockAudio();
      play('join');
    }
  };

  return (
    <header className="topbar">
      <span className="brand">L'Infiltrato</span>
      <button
        type="button"
        className="theme-btn"
        aria-label={`Tema ${theme === 'natale' ? 'Natale' : 'Classico'}. Passa al tema ${next === 'natale' ? 'Natale' : 'Classico'}`}
        onClick={() => {
          save('theme', next);
          onTheme(next);
        }}
      >
        <Icon name={theme === 'natale' ? 'tree' : 'moon'} size={22} />
        {theme === 'natale' ? 'Natale' : 'Classico'}
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={muted ? 'Attiva i suoni' : 'Disattiva i suoni'}
        aria-pressed={muted}
        onClick={toggleMute}
      >
        <Icon name={muted ? 'mute' : 'sound'} />
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label="Come si gioca"
        onClick={() => setHelp(true)}
      >
        <Icon name="help" />
      </button>
      {help && <HowTo onClose={() => setHelp(false)} />}
    </header>
  );
}
