import { mineCount, newGame, play, side, type Game } from './minefield';
import './minesweeper.css';

interface Props {
  game?: Game;
  onChange: (game: Game) => void;
}

export default function Minesweeper({ game = newGame(), onChange }: Props) {
  const { cells, status } = game;
  const finished = status === 'won' || status === 'lost';
  const remaining = mineCount - cells.filter(cell => cell.flagged).length;

  return (
    <div className="sweeper">
      <div className="mine-panel">
        <div className="mine-controls">
          <span role="status">{status === 'won' ? 'Field cleared!' :
            status === 'lost' ? 'Mine hit!' : `⚑  ${remaining} remaining`}</span>
          <button onClick={() => onChange(newGame())}>New game</button>
        </div>
        <div className="mine-grid" style={{ gridTemplateColumns: `repeat(${side}, 1fr)` }}>
          {cells.map((cell, i) => {
            const mine = finished && cell.mine;
            const wrong = finished && cell.flagged && !cell.mine;
            const flag = !wrong && (cell.flagged || (mine && status === 'won'));
            const label = wrong ? 'Incorrect flag' : flag ? 'Flagged' : mine ? 'Mine' :
              cell.open ? `${cell.adjacent} adjacent mines` : 'Covered';
            return (
              <button key={i} disabled={finished}
                aria-label={`Row ${Math.floor(i / side) + 1}, column ${i % side + 1}, ${label}`}
                className={wrong || (mine && cell.open) ? 'hit' : flag ? 'flag' :
                  cell.open || mine ? 'open' : ''}
                data-count={cell.open ? cell.adjacent : undefined}
                onClick={event => onChange(play(game, i, event.shiftKey ? 'flag' : 'reveal'))}
                onContextMenu={event => {
                  event.preventDefault();
                  onChange(play(game, i, 'flag'));
                }}>
                {wrong ? '×' : flag ? '⚑' : mine ? '✹' : cell.open && (cell.adjacent || '')}
              </button>
            );
          })}
        </div>
        <div className="mine-help">Click to reveal · Right-click or Shift-click to flag</div>
      </div>
    </div>
  );
}
