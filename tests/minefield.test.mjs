import assert from 'node:assert/strict';
import test from 'node:test';
import { mineCount, newGame, play, side } from '../src/components/computer/minefield.ts';

test('every first move opens a clearing with accurate clues, including at the edges', () => {
  for (let first = 0; first < side ** 2; first++) {
    const { cells } = play(newGame(), first, 'reveal');
    assert.ok(cells[first].open);
    assert.equal(cells[first].adjacent, 0);
    const mines = cells.flatMap((cell, i) => cell.mine ? [i] : []);
    assert.equal(mines.length, mineCount);
    cells.forEach((cell, i) => {
      assert.ok(!cell.mine || !cell.open);
      if (cell.mine) return;
      const nearby = mines.filter(j => Math.abs(i % side - j % side) <= 1 &&
        Math.abs(Math.floor(i / side) - Math.floor(j / side)) <= 1);
      assert.equal(cell.adjacent, nearby.length);
    });
  }
});

test('flags block direct reveals and flood fill until removed', () => {
  const flagged = play(newGame(), 1, 'flag');
  assert.equal(play(flagged, 1, 'reveal'), flagged);
  const started = play(flagged, 0, 'reveal');
  assert.equal(started.cells[1].open, false);
  assert.equal(started.cells[side].open, true);
  assert.equal(play(started, 0, 'flag'), started);
  const cleared = play(play(started, 1, 'flag'), 1, 'reveal');
  assert.equal(cleared.cells[1].open, true);
  assert.equal(flagged.status, 'ready');
});

test('hitting a mine loses and opening every safe cell wins without flags', () => {
  const game = play(play(newGame(), 1, 'flag'), 0, 'reveal');
  const mine = game.cells.findIndex(cell => cell.mine);
  const lost = play(game, mine, 'reveal');
  assert.equal(lost.status, 'lost');
  assert.equal(lost.cells[mine].open, true);
  assert.equal(play(lost, 1, 'flag'), lost);

  let won = play(game, 1, 'flag');
  game.cells.forEach((cell, i) => {
    if (!cell.mine) won = play(won, i, 'reveal');
  });
  assert.equal(won.status, 'won');
  assert.equal(play(won, mine, 'reveal'), won);
});
