import { Modal } from './Modal.tsx';

export function HowTo({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="Come si gioca"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary btn-wide" onClick={onClose}>
          Ho capito
        </button>
      }
    >
      <div className="howto">
        <h3>Lo scopo</h3>
        <p>
          Tutti ricevono la stessa parola segreta, tranne <strong>L'Infiltrato</strong>.
        </p>
        <ul>
          <li>
            <strong>I Giocatori</strong> devono scoprire chi è l'Infiltrato.
          </li>
          <li>
            <strong>L'Infiltrato</strong> deve bluffare e non farsi scoprire.
          </li>
        </ul>

        <h3>Un turno in 4 passi</h3>
        <ol className="steps">
          <li>
            <strong>Guarda la tua carta</strong> senza farla vedere a nessuno.
          </li>
          <li>
            <strong>Dai un indizio</strong>, a turno: una parola o una frase breve. Se è troppo
            ovvio aiuti l'Infiltrato, se è troppo strano sembri tu l'Infiltrato.
          </li>
          <li>
            <strong>Discutete e votate</strong> chi vi sembra l'Infiltrato.
          </li>
          <li>
            <strong>Rivelazione.</strong> Se l'Infiltrato è stato scoperto ha un'
            <strong>Ultima chance</strong>: se indovina la parola segreta, ruba la vittoria.
          </li>
        </ol>

        <h3>Un esempio</h3>
        <div className="example">
          <p>
            La parola segreta è <strong>Panettone</strong>.
          </p>
          <p>
            <b>Nonna:</b> «Uvetta».
          </p>
          <p>
            <b>Luca:</b> «Si taglia a fette».
          </p>
          <p>
            <b>L'Infiltrato</b>, che vede solo la categoria «Speciale Natale», resta sul vago: «A
            casa mia non manca mai».
          </p>
        </div>

        <h3>Due modi di giocare</h3>
        <p>
          <strong>Ognuno sul proprio telefono:</strong> uno crea la stanza, gli altri inquadrano il
          QR o scrivono il codice. Carte e voti arrivano su ogni telefono. Serve internet.
        </p>
        <p>
          <strong>Passa il telefono:</strong> ne basta uno solo. Ognuno guarda la sua carta e passa
          il telefono al prossimo; poi si vota a voce.
        </p>

        <h3>Indizio per l'Infiltrato</h3>
        <p>
          Se è acceso, l'Infiltrato vede il nome della categoria. Se è spento non vede nulla: è più
          difficile, adatto a chi ha già giocato.
        </p>

        <h3>I punti</h3>
        <ul>
          <li>Infiltrato scoperto: 1 punto a ogni Giocatore.</li>
          <li>Infiltrato non scoperto, o che indovina la parola: 2 punti a lui.</li>
          <li>In caso di parità nel voto, l'Infiltrato si salva.</li>
          <li>Con 2 Infiltrati basta scoprirne uno. Nessuno dei due sa chi è l'altro.</li>
        </ul>
      </div>
    </Modal>
  );
}
