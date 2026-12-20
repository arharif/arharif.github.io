import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import * as T from "three";
import { clamp, smooth, v, type Direction, type Setup, type World } from "./world";

const files = "abcdefgh";
const weights: Record<PieceSymbol, number> = { p: 100, n: 315, b: 335, r: 510, q: 950, k: 0 };
const actualMoves = (chess: Chess) =>
  chess.moves({ verbose: true }).filter((move) => !move.promotion || move.promotion === "q");
const priority = (move: Move) =>
  Number(Boolean(move.captured)) * 10_000 +
  (move.captured ? weights[move.captured] - weights[move.piece] * 0.12 : 0) +
  Number(Boolean(move.promotion)) * 900 +
  Number(move.san.includes("+")) * 35;
function orderedMoves(chess: Chess) {
  return actualMoves(chess).sort((a, b) => priority(b) - priority(a));
}
function evaluate(chess: Chess) {
  let score = 0;
  for (const [rank, row] of chess.board().entries())
    for (const [file, piece] of row.entries())
      if (piece) {
        const middle = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
        const advanced = piece.color === "b" ? rank : 7 - rank;
        const mobility =
          piece.type === "p"
            ? middle * 7 + advanced * 5
            : piece.type === "n" || piece.type === "b"
              ? middle * 10
              : piece.type === "k"
                ? -middle * 6
                : middle * 2;
        score += (piece.color === "b" ? 1 : -1) * (weights[piece.type] + mobility);
      }
  return score;
}
function search(chess: Chess, depth: number, min: number, max: number, deadline: number): number {
  if (chess.isCheckmate()) return chess.turn() === "w" ? 100000 + depth : -100000 - depth;
  if (chess.isDraw()) return 0;
  if (depth <= 0 || performance.now() > deadline) return evaluate(chess);
  const maximizing = chess.turn() === "b";
  let value = maximizing ? -Infinity : Infinity;
  for (const move of orderedMoves(chess)) {
    chess.move(move);
    const score = search(chess, depth - 1, min, max, deadline);
    chess.undo();
    if (maximizing) {
      value = Math.max(value, score);
      min = Math.max(min, value);
    } else {
      value = Math.min(value, score);
      max = Math.min(max, value);
    }
    if (min >= max || performance.now() > deadline) break;
  }
  return value;
}
export function chooseReply(chess: Chess, level: number) {
  const depth = [1, 2, 3][level] ?? 2;
  const deadline = performance.now() + [32, 63, 112][level];
  const all = orderedMoves(chess);
  let best = all[0],
    value = -Infinity;
  for (const move of all) {
    chess.move(move);
    const score = search(chess, depth - 1, value, Infinity, deadline) + priority(move) * 0.0005;
    chess.undo();
    if (score > value) {
      best = move;
      value = score;
    }
    if (performance.now() > deadline) break;
  }
  return best;
}

function pieceModel(world: World, type: PieceSymbol, allied: boolean) {
  const root = world.group(),
    body = world.group(0, 0, 0, root);
  const color = allied ? "#f2debe" : "#495f86",
    trim = allied ? "#b78c72" : "#80accb";
  world.cylinder(0, 0.088, 0, 0.63, 0.175, color, 0, body);
  world.cylinder(0, 0.22, 0, 0.51, 0.15, trim, 0, body);
  const height = { p: 0.62, n: 0.94, b: 1.12, r: 0.82, q: 1.31, k: 1.39 }[type];
  const stem = world.mesh("chess stem", () => new T.CylinderGeometry(0.48, 1, 1, 18), color, 0, body);
  stem.scale.set(0.42, height, 0.42);
  stem.position.y = 0.18 + height * 0.5;
  world.cylinder(0, height + 0.17, 0, type === "r" ? 0.41 : 0.27, 0.108, trim, 0, body);
  if (type === "p") world.ball(0, 0.96, 0, 0.215, color, 0, body);
  if (type === "b") {
    world.gem(0, 1.49, 0, 0.29, color, body);
    world.box(0.073, 1.5, 0.21, 0.061, 0.3, 0.014, trim, 0, body).rotation.z = 0.45;
  }
  if (type === "r") {
    world.cylinder(0, 1.12, 0, 0.43, 0.21, color, 0, body);
    for (let i = 0; i < 4; i++)
      world.box(
        Math.cos((i * Math.PI) / 2) * 0.29,
        1.29,
        Math.sin((i * Math.PI) / 2) * 0.29,
        0.205,
        0.18,
        0.205,
        color,
        0,
        body,
      );
  }
  if (type === "n") {
    world.box(0, 0.94, 0, 0.41, 0.68, 0.39, color, 0, body).rotation.x = -0.39;
    world.box(0, 1.28, -0.15, 0.41, 0.43, 0.6, color, 0, body).rotation.x = 0.28;
    for (const x of [-0.14, 0.14]) world.gem(x, 1.53, -0.01, 0.152, color, body);
    world.box(0.208, 1.33, -0.24, 0.024, 0.058, 0.065, trim, 0, body);
  }
  if (type === "q" || type === "k") {
    world.ball(0, height + 0.35, 0, 0.29, color, 0, body);
    if (type === "k") {
      world.box(0, 1.99, 0, 0.11, 0.48, 0.115, trim, 0, body);
      world.box(0, 2.05, 0, 0.36, 0.112, 0.115, trim, 0, body);
    } else {
      for (let i = 0; i < 6; i++)
        world.gem(
          Math.sin((i * Math.PI) / 3) * 0.24,
          1.76,
          Math.cos((i * Math.PI) / 3) * 0.24,
          0.105,
          trim,
          body,
        );
      world.ball(0, 1.95, 0, 0.122, trim, 0.06, body);
    }
  }
  if (!allied) body.rotation.y = Math.PI;
  return root;
}
const cell = 1.42;
const squareName = (file: number, rank: number) => (files[file] + (rank + 1)) as Square;
const coord = (square: Square) => [files.indexOf(square[0]), Number(square[1]) - 1];
const squarePoint = (square: Square) => {
  const [file, rank] = coord(square);
  return v((file - 3.5) * cell, 0, (3.5 - rank) * cell);
};
const readable = (square: Square) => square;
const types: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};
export const setupChess: Setup = (world, game, level) => {
  world.light(["#4a4157", "#383c55", "#3d3354"][level], "#574756", "#f5d7b5", 0.026, 2.8);
  world.box(0, -0.64, 0, 26, 1, 22, "#554659");
  world.box(0, -0.25, 0, 12.77, 0.52, 12.77, "#75586b");
  world.box(0, -0.032, 0, 12.26, 0.19, 12.26, "#b39184");
  for (const x of [-5.98, 5.98]) world.box(x, 0.068, 0, 0.07, 0.04, 12.1, "#f6d0a1", 0.24);
  for (const z of [-5.98, 5.98]) world.box(0, 0.068, z, 12.1, 0.04, 0.07, "#f6d0a1", 0.24);
  const tiles = new Map<Square, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>();
  for (let rank = 0; rank < 8; rank++)
    for (let file = 0; file < 8; file++) {
      const square = squareName(file, rank);
      const p = squarePoint(square);
      tiles.set(square, world.box(p.x, 0.093, p.z, cell - 0.014, 0.088, cell - 0.014, "#e7c5a4"));
    }
  const chess = new Chess();
  const actors = new Map<Square, { type: PieceSymbol; color: "w" | "b"; node: T.Group }>();
  const cursorMark = world.ring(0, 0.157, 0, 0.61, "#91fcdb").rotateX(Math.PI / 2);
  let cursor = squareName(4, 1),
    selected: Square | undefined,
    moves: Move[] = [];
  let thinking = 0,
    elapsed = 0,
    turns = 0,
    previous = "",
    text = "Choose a white piece, then choose a legal square.";
  function reconcile(move?: Move) {
    const kept = move ? actors.get(move.from) : undefined;
    if (move && kept && !move.promotion) {
      actors.delete(move.from);
      const captured = actors.get(move.to);
      if (captured) captured.node.removeFromParent();
      actors.set(move.to, kept);
    }
    const occupied = new Set<Square>();
    for (const row of chess.board())
      for (const piece of row) {
        if (!piece) continue;
        occupied.add(piece.square);
        const actor = actors.get(piece.square);
        if (actor?.type === piece.type && actor.color === piece.color) continue;
        actor?.node.removeFromParent();
        const node = pieceModel(world, piece.type, piece.color === "w");
        node.position.copy(squarePoint(piece.square)).y = 0.15;
        actors.set(piece.square, { type: piece.type, color: piece.color, node });
      }
    for (const [square, actor] of actors)
      if (!occupied.has(square)) {
        actor.node.removeFromParent();
        actors.delete(square);
      }
  }
  function finish() {
    if (!chess.isGameOver()) return false;
    const mate = chess.isCheckmate();
    const won = mate && chess.turn() === "b";
    world.end({
      won,
      score: won ? 100 : mate ? Math.min(68, 26 + turns) : 72,
      detail: won
        ? "Checkmate. White wins."
        : mate
          ? "Checkmate. Black wins."
          : chess.isStalemate()
            ? "Draw by stalemate."
            : chess.isThreefoldRepetition()
              ? "Draw by repetition."
              : chess.isInsufficientMaterial()
                ? "Draw by insufficient mating material."
                : "The position is drawn.",
    });
    return true;
  }
  function play(move: Move) {
    const update = chess.move(move);
    previous = update.san;
    turns++;
    reconcile(update);
    selected = undefined;
    moves = [];
    world.sound(update.captured ? "collect" : "hit");
    if (!finish() && !world.local && chess.turn() === "b") {
      thinking = 0.54;
      text = "Opponent thinking…";
    } else if (!chess.isGameOver()) {
      text = chess.isCheck() ? "Your king is in check." : "Your move.";
    }
  }
  function select(square: Square) {
    if (!world.local && chess.turn() !== "w") return;
    const playMove = moves.find((move) => move.to === square);
    if (playMove) {
      play(playMove);
      return;
    }
    const piece = chess.get(square);
    selected = piece?.color === chess.turn() ? square : undefined;
    moves = selected
      ? chess
          .moves({ square: selected, verbose: true })
          .filter((move) => !move.promotion || move.promotion === "q")
      : [];
    text =
      selected && piece
        ? `${types[piece.type]} on ${readable(square)} · ${moves.length} legal ${moves.length === 1 ? "move" : "moves"}`
        : chess.turn()==="w"?"Choose a white piece.":"Choose a black piece.";
  }
  const step: Record<Direction, [number, number]> = {
    up: [0, 1],
    down: [0, -1],
    left: [-1, 0],
    right: [1, 0],
  };
  reconcile();
  world.view(v(0.045, 15.3, 12.2), v(0, 0.32, 0));
  return {
    update(dt, input) {
      elapsed += dt;
      for (const dir of ["up", "down", "left", "right"] as const)
        if (input.pressed.has(dir)) {
          const [x, y] = coord(cursor),
            [dx, dy] = step[dir];
          cursor = squareName(clamp(x + dx, 0, 7), clamp(y + dy, 0, 7));
        }
      if (input.clicked) {
        const aim = world.aim(input, 0.15);
        if (aim) {
          const file = Math.round(aim.x / cell + 3.5),
            rank = Math.round(3.5 - aim.z / cell);
          if (file >= 0 && file < 8 && rank >= 0 && rank < 8) {
            cursor = squareName(file, rank);
            select(cursor);
          }
        }
      }
      if (input.pressed.has("action")) select(cursor);
      if (input.pressed.has("special")) {
        selected = undefined;
        moves = [];
        if (world.local||chess.turn() === "w") text = "Selection cleared.";
      }
      if (thinking > 0) {
        thinking -= dt;
        if (thinking <= 0) {
          const reply = chooseReply(chess, level);
          if (reply) play(reply);
        }
      }
      const c = squarePoint(cursor);
      cursorMark.position.set(c.x, 0.156, c.z);
      cursorMark.rotation.z = elapsed * 0.28;
      for (const [square, tile] of tiles) {
        const [file, rank] = coord(square);
        const chosen = square === selected;
        const legal = moves.some((move) => move.to === square);
        tile.material = world.material(
          chosen ? "#6ab9b0" : legal ? "#8ea973" : (rank + file) % 2 ? "#dfbd9c" : "#655571",
          chosen ? 0.42 : legal ? 0.28 : 0,
        );
      }
      for (const [square, actor] of actors)
        actor.node.position.lerp(squarePoint(square).add(v(0, 0.15, 0)), smooth(dt, 10));
    },
    frame: () => ({
      instruction: text,
      stats: [
        ["Turn", chess.turn() === "w" ? "White" : "Black"],
        ["Cursor", cursor],
        ["Last move", previous || "—"],
        ["Moves", turns],
      ],
      progress: 0,
    }),
  };
};
