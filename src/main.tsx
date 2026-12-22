import { createRoot } from 'react-dom/client';
import '@fontsource/yeseva-one/latin-400.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-800.css';
import './styles.css';
import { App } from './App.tsx';
import { applyTheme, initialTheme } from './components/Header.tsx';
import { unlockAudio } from './lib/sound.ts';
import { load } from './lib/storage.ts';
import { GuestRoom } from './net/guest.ts';
import { HostRoom } from './net/host.ts';
import { cleanCode, CODE_LENGTH, type RoomController } from './net/protocol.ts';
import { currentSession } from './net/session.ts';

applyTheme(initialTheme());

for (const event of ['pointerdown', 'keydown'] as const) {
  window.addEventListener(event, unlockAudio, { passive: true });
}

const requested = cleanCode(new URLSearchParams(location.search).get('room') ?? '');
const invitedTo = requested.length === CODE_LENGTH ? requested : '';

/** Rientra da soli se la pagina è stata ricaricata; un invito a un'altra stanza ha la precedenza. */
function resume(): RoomController | null {
  const session = currentSession();
  if (!session || (invitedTo && invitedTo !== session.code)) return null;
  if (session.role === 'host') return HostRoom.restore(session.code);
  return new GuestRoom(session.code, load('name', ''), true);
}

createRoot(document.getElementById('root')!).render(
  <App invitedTo={invitedTo} resumed={resume()} />,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
