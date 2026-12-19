import { useEffect, useRef, useState } from 'react';
import { makeMaze } from '../maze';

function newMaze() {
  const maze = makeMaze(1);
  return { ...maze, player: maze.start, collected: false, steps: 0 };
}

// Independent, untimed practice game. No XP or changes to the selected 3D round.
export function QuietMaze({ restart }: { restart: () => void }) {
  const region = useRef<HTMLElement>(null);
  useEffect(() => region.current?.focus(), []);
  const [board, setBoard] = useState(newMaze);
  const { size, grid, player, collected, crystal, exit, steps } = board;
  const won = collected && player === exit;
  const moves = { Up: -size, Left: -1, Down: size, Right: 1 };
  const cellName = (i: number) => 'row ' + (1 + Math.floor(i / size)) + ', column ' + (1 + i % size);
  function move(delta: number) {
    setBoard(old => {
      const next = old.player + delta;
      if (old.grid[next] !== 0 || (old.collected && old.player === old.exit)) return old;
      return { ...old, player: next, steps: old.steps + 1, collected: old.collected || next === old.crystal };
    });
  }
  return <section ref={region} tabIndex={-1} className="quiet-maze" aria-label="2D maze" onKeyDown={e => {
    for (const [name, delta] of Object.entries(moves)) if (e.key === 'Arrow' + name) {
      e.preventDefault();
      move(delta);
    }
  }}>
    <h3>Signal Maze · 2D practice</h3>
    <p role="status">{won ? 'Exit reached in ' + steps + ' steps.' : collected ? 'Signal collected. Reach the exit ▣.' : 'Use the arrows to move ● to the signal ◆, then the exit ▣.'}
      <span className="sr-only"> You are at {cellName(player)}. Target at {cellName(collected ? exit : crystal)}. Open directions {Object.entries(moves).filter(([,d])=>!grid[player+d]).map(([n])=>n).join(', ')}.</span>
    </p>
    <div className="signal-grid" aria-hidden="true">{grid.map((wall,i)=><span key={i} data-wall={wall}>{i===player?'●':i===exit?'▣':i===crystal&&!collected?'◆':''}</span>)}</div>
    <div>{Object.entries(moves).map(([name,d])=><button type="button" key={name} aria-disabled={won || !!grid[player+d]} onClick={()=>move(d)}>{name}</button>)}</div>
    <button onClick={()=>setBoard(newMaze())}>New maze</button> <button onClick={restart}>Retry 3D</button>
  </section>;
}
