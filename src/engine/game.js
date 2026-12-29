/**
 * game.js — one level attempt. Pure reducer: step(state, action) → { state, events }.
 * No DOM, no Date, no Math.random.
 */

import { makeRng } from './rng.js';
import {
  makeBoard,
  clearGroup,
  shearAt,
  collapse,
  reshuffle,
  hasMove,
  bestGroup,
  countBlockers,
  cloneBoard,
} from './board.js';
import { starsFor, endlessLevel } from './levels.js';

export function startLevel(level, rngState) {
  const rng = rngState ? makeRng.from(rngState) : makeRng(level.seed);
  const board = makeBoard(rng, {
    kinds: level.kinds,
    layout: level.layout,
    weeds: level.weeds,
    stones: level.stones,
    frost: level.frost,
  });
  const goals = level.goals.map((g) => ({ ...g, have: 0 }));
  // Clear-all goals start from what was planted.
  const planted = countBlockers(board);
  for (const g of goals) {
    if (g.type === 'weed') g.need = g.count;
    if (g.type === 'stone') g.need = g.count;
    if (g.type === 'frost') g.need = g.count;
    if (g.type === 'collect') g.need = g.count;
    if (g.type === 'score') g.need = g.target;
  }
  void planted;
  return {
    levelId: level.id,
    mode: level.id === 'daily' ? 'daily' : level.id === 'endless' ? 'endless' : 'campaign',
    seed: level.seed,
    kinds: level.kinds,
    star2: level.star2,
    star3: level.star3,
    board,
    rng: rng.state(),
    moves: level.moves,
    movesStart: level.moves,
    score: 0,
    goals,
    phase: 'play',
    shearsArmed: false,
    wave: 0,
    clears: 0,
  };
}

function goalsMet(state) {
  if (state.mode === 'endless') return false;
  return state.goals.every((g) => {
    if (g.type === 'score') return state.score >= g.target;
    if (g.type === 'collect') return (g.have || 0) >= g.count;
    if (g.type === 'weed' || g.type === 'stone' || g.type === 'frost') return (g.have || 0) >= g.count;
    return true;
  });
}

function addGoalProgress(goals, result) {
  return goals.map((g) => {
    const next = { ...g };
    if (g.type === 'collect') next.have = (g.have || 0) + (result.collected[g.kind] || 0);
    if (g.type === 'weed') next.have = (g.have || 0) + (result.weeds || 0);
    if (g.type === 'stone') next.have = (g.have || 0) + (result.stones || 0);
    if (g.type === 'frost') next.have = (g.have || 0) + (result.frost || 0);
    return next;
  });
}

function settle(state, board, rng, events) {
  let nextBoard = board;
  if (!hasMove(nextBoard)) {
    nextBoard = reshuffle(nextBoard, rng, state.kinds);
    events.push({ type: 'reshuffle' });
  }
  return nextBoard;
}

function finishCheck(state, events) {
  if (state.mode !== 'endless' && goalsMet(state)) {
    state.phase = 'won';
    const stars = starsFor(
      { star2: state.star2, star3: state.star3 },
      true,
      state.moves,
    );
    state.stars = stars;
    events.push({ type: 'won', stars, score: state.score, movesLeft: state.moves });
    return;
  }
  if (state.moves <= 0) {
    if (state.mode === 'endless') {
      state.phase = 'won';
      events.push({ type: 'endlessOver', score: state.score, wave: state.wave });
    } else {
      state.phase = 'lost';
      events.push({ type: 'lost', score: state.score });
    }
  }
}

export function step(state, action) {
  if (!state || state.phase !== 'play') return { state, events: [] };
  const events = [];
  const rng = makeRng.from(state.rng);
  let next = {
    ...state,
    board: cloneBoard(state.board),
    goals: state.goals.map((g) => ({ ...g })),
  };

  if (action.type === 'armShears') {
    next.shearsArmed = !next.shearsArmed;
    return { state: next, events: [{ type: 'armShears', on: next.shearsArmed }] };
  }

  if (action.type === 'can') {
    next.moves += 3;
    events.push({ type: 'can', moves: next.moves });
    next.rng = rng.state();
    return { state: next, events };
  }

  if (action.type === 'shuffle') {
    next.board = reshuffle(next.board, rng, next.kinds);
    next.rng = rng.state();
    events.push({ type: 'reshuffle' });
    return { state: next, events };
  }

  if (action.type === 'tap') {
    const index = action.index;
    if (next.shearsArmed) {
      const cut = shearAt(next.board, index);
      next.shearsArmed = false;
      if (!cut) {
        events.push({ type: 'invalid', index });
        return { state: next, events };
      }
      next.board = cut.board;
      next.score += cut.points;
      next.goals = addGoalProgress(next.goals, cut);
      const fallen = collapse(next.board, rng, next.kinds);
      next.board = settle(next, fallen.board, rng, events);
      next.rng = rng.state();
      events.push({ type: 'shear', index, ...cut, board: undefined });
      events.push({ type: 'fall', moves: fallen.moves, spawned: fallen.spawned });
      finishCheck(next, events);
      return { state: next, events };
    }

    const cleared = clearGroup(next.board, index);
    if (!cleared) {
      events.push({ type: 'invalid', index });
      return { state: next, events };
    }
    next.board = cleared.board;
    next.score += cleared.points;
    next.moves -= 1;
    next.clears += 1;
    next.goals = addGoalProgress(next.goals, cleared);
    const fallen = collapse(next.board, rng, next.kinds);
    next.board = settle(next, fallen.board, rng, events);
    events.push({
      type: 'clear',
      index,
      group: cleared.group,
      kind: cleared.kind,
      k: cleared.k,
      points: cleared.points,
      bloom: cleared.bloom,
      weeds: cleared.weeds,
      stones: cleared.stones,
      frost: cleared.frost,
    });
    events.push({ type: 'fall', moves: fallen.moves, spawned: fallen.spawned });

    if (next.mode === 'endless' && next.clears > 0 && next.clears % 6 === 0) {
      next.wave += 1;
      next.moves += 4;
      plantWeeds(next, rng, Math.min(4, 1 + Math.floor(next.wave / 2)));
      events.push({ type: 'wave', wave: next.wave, moves: next.moves });
    }

    next.rng = rng.state();
    finishCheck(next, events);
    return { state: next, events };
  }

  return { state: next, events };
}

function plantWeeds(state, rng, count) {
  const open = [];
  for (let i = 0; i < state.board.cells.length; i++) {
    const c = state.board.cells[i];
    if (c.f != null && !c.weed && !c.stone) open.push(i);
  }
  const picks = rng.shuffle(open).slice(0, count);
  for (const i of picks) {
    state.board.cells[i] = { f: null, weed: 1, stone: 0, frost: 0 };
  }
}

export function hintIndex(state) {
  const g = bestGroup(state.board);
  return g ? g[0] : null;
}

export function goalLabel(goal) {
  if (goal.type === 'score') return `Score ${goal.target}`;
  if (goal.type === 'collect') return `Collect ${goal.count}`;
  if (goal.type === 'weed') return `Clear ${goal.count} weeds`;
  if (goal.type === 'stone') return `Break ${goal.count} stones`;
  if (goal.type === 'frost') return `Thaw ${goal.count} frost`;
  if (goal.type === 'endless') return 'Keep the beds blooming';
  return '';
}

export { endlessLevel };
