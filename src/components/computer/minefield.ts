export const side = 9;
export const mineCount = 10;

interface Cell {
  mine: boolean;
  adjacent: number;
  flagged: boolean;
  open: boolean;
}

export interface Game {
  cells: Cell[];
  status: 'ready' | 'playing' | 'won' | 'lost';
}

export function newGame(): Game {
  return {
    status: 'ready',
    cells: Array.from({ length: side * side }, () => ({
      mine: false, adjacent: 0, flagged: false, open: false,
    })),
  };
}

function neighbors(index: number) {
  const row = Math.floor(index / side);
  const col = index % side;
  const indices = [];
  for (let y = Math.max(0, row - 1); y <= Math.min(side - 1, row + 1); y++) {
    for (let x = Math.max(0, col - 1); x <= Math.min(side - 1, col + 1); x++) {
      const next = y * side + x;
      if (next !== index) indices.push(next);
    }
  }
  return indices;
}

function plantMines(cells: Cell[], first: number) {
  const safe = new Set([first, ...neighbors(first)]);
  const candidates = cells.map((_, i) => i).filter(i => !safe.has(i));
  for (let n = 0; n < mineCount; n++) {
    const [mine] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
    cells[mine].mine = true;
    for (const i of neighbors(mine)) cells[i].adjacent++;
  }
}

export function play(game: Game, index: number, action: 'reveal' | 'flag'): Game {
  if (game.status === 'won' || game.status === 'lost' || game.cells[index].open) return game;
  const cells = game.cells.map(cell => ({ ...cell }));
  const target = cells[index];
  if (action === 'flag') {
    target.flagged = !target.flagged;
    return { ...game, cells };
  }
  if (target.flagged) return game;
  if (game.status === 'ready') plantMines(cells, index);
  if (target.mine) {
    target.open = true;
    return { cells, status: 'lost' };
  }

  const pending = [index];
  while (pending.length) {
    const i = pending.pop()!;
    const cell = cells[i];
    if (cell.open || cell.flagged) continue;
    cell.open = true;
    if (!cell.adjacent) pending.push(...neighbors(i));
  }
  const won = cells.every(cell => cell.mine || cell.open);
  return { cells, status: won ? 'won' : 'playing' };
}
