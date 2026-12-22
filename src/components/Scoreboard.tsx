interface Entry {
  id: string;
  name: string;
  score: number;
}

export function Scoreboard({ players, you }: { players: Entry[]; you?: string }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return (
    <section className="panel">
      <h2>Classifica</h2>
      <ol className="scores">
        {sorted.map((player) => (
          <li key={player.id} data-you={player.id === you}>
            <span className="score-rank">
              {1 + sorted.filter((other) => other.score > player.score).length}
            </span>
            <span className="score-name">{player.name}</span>
            <span className="score-points">
              {player.score} {player.score === 1 ? 'punto' : 'punti'}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
