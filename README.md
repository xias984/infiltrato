# L'Infiltrato

Gioco di parole e bluff per tutta la famiglia, da 3 a 12 giocatori. Tutti conoscono la parola
segreta, tranne l'Infiltrato.

- **Ognuno sul proprio telefono:** una persona crea la stanza, le altre entrano con QR, link o
  codice. I telefoni si collegano direttamente tra loro (WebRTC, tramite PeerJS), senza backend.
- **Passa il telefono:** un solo telefono per tutti, anche senza rete dopo la prima visita.

## Sviluppo

```sh
npm ci
npm run dev      # server di sviluppo
npm run build    # controllo dei tipi e build in dist/
npm run preview  # prova la build su http://localhost:4173/infiltrato/
```

## Pubblicazione

Ogni push su `main` pubblica il sito con GitHub Actions. Al primo uso, in
**Settings → Pages → Source** scegli **GitHub Actions**.

## Dove si trova cosa

- `src/game`: parole, regole e stato della stanza (funzioni pure).
- `src/net`: collegamento tra telefoni. Lo stato vero vive solo sul telefono di chi crea la stanza;
  `viewFor` in `src/game/room.ts` decide cosa può sapere ciascun giocatore.
- `src/screens`, `src/components`: interfaccia.
