import { useEffect, useState } from 'react';
import { applyTheme, Header, initialTheme } from './components/Header.tsx';
import { Snow } from './components/Snow.tsx';
import { DEFAULT_SETTINGS, type Settings } from './game/engine.ts';
import { load } from './lib/storage.ts';
import { GuestRoom } from './net/guest.ts';
import { HostRoom } from './net/host.ts';
import type { RoomController } from './net/protocol.ts';
import { Home } from './screens/Home.tsx';
import { PassPhone } from './screens/PassPhone.tsx';
import { Room } from './screens/Room.tsx';

interface AppProps {
  invitedTo: string;
  /** Stanza ripresa dopo un ricaricamento della pagina. */
  resumed: RoomController | null;
}

export function App({ invitedTo, resumed }: AppProps) {
  const [theme, setTheme] = useState(initialTheme);
  const [room, setRoom] = useState(resumed);
  const [passing, setPassing] = useState(false);
  const [invite, setInvite] = useState(invitedTo);

  useEffect(() => applyTheme(theme), [theme]);

  const openPass = () => {
    setRoom(null);
    setPassing(true);
  };

  return (
    <>
      {theme === 'natale' && <Snow />}
      <Header theme={theme} onTheme={setTheme} />
      {room ? (
        <Room
          room={room}
          onPass={openPass}
          onExit={() => {
            setRoom(null);
            setInvite('');
            history.replaceState(null, '', import.meta.env.BASE_URL);
          }}
        />
      ) : passing ? (
        <PassPhone onExit={() => setPassing(false)} />
      ) : (
        <Home
          invitedTo={invite}
          onPass={openPass}
          onCreate={(name) =>
            setRoom(
              HostRoom.create(name, {
                ...DEFAULT_SETTINGS,
                ...load<Partial<Settings>>('settings', {}),
              }),
            )
          }
          onJoin={(code, name) => setRoom(new GuestRoom(code, name))}
        />
      )}
    </>
  );
}
