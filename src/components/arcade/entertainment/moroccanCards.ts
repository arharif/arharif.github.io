import {
  allowedHezCard,
  cardName,
  deckOf,
  rondaBonus,
  rondaRun,
  shuffle,
  spanishRanks,
  spanishSuits,
  type Card,
} from "./cardRules";
import { cardDisplay, cardSalon } from "./tableArt";
import { clamp, type Input, type Setup } from "./world";

const rival = (player: number) => 1 - player;
const soloName = (player: number) => (player ? "Rival" : "You");
const choose = (selected: number, count: number, input: Input) => {
  const step =
    Number(input.pressed.has("right")) - Number(input.pressed.has("left"));
  return count ? (selected + step + count) % count : 0;
};
const palette = {
  sky: "#251327",
  felt: "#155953",
  accent: "#edb967",
  wood: "#4a293e",
};

export const setupMoroccanCards: Setup = (world, game, level) => {
  const who = (i: number) => (world.local ? "P" + (i + 1) : soloName(i));
  let viewer = world.local ? -1 : 0;
  const discardMode = level === 3;
  cardSalon(
    world,
    discardMode ? "Hez Jouj" : "Moroccan Carta · Ronda",
    palette,
  );
  const display = cardDisplay(world, palette.accent, true);
  let deck: Card[] = [],
    table: Card[] = [],
    discards: Card[] = [];
  let hands: Card[][] = [[], []],
    captures = [0, 0];
  const scores = [0, 0];
  let dealer = 1,
    first = 0,
    turn = first,
    round = 0,
    selected = 0,
    lastDropped: Card | undefined,
    lastCapture = -1;
  let spent: Card[][] = [[], []],
    bonuses: ReturnType<typeof rondaBonus>[] = [];
  let pendingBonus = false;
  let wait = 0,
    over = false,
    message = "",
    rules = false;
  let suit = 0,
    penalty = 0,
    skipping = false,
    choosingSuit = false;
  const target = level === 0 ? 25 : 41;

  function sync() {
    if (world.local && viewer !== turn) {
      viewer = -1;
      selected = 0;
      rules = false;
      display.layout([]);
      return;
    }
    selected = clamp(selected, 0, Math.max(0, hands[viewer].length - 1));
    const offset = Math.floor(selected / 8) * 8;
    const center = discardMode
      ? discards.slice(-1)
      : table.slice().sort((a, b) => a.rank - b.rank);
    display.layout([
      {
        cards: Array.from(
          { length: Math.min(8, hands[1 - viewer].length) },
          () => null,
        ),
        z: -2.65,
        scale: 0.75,
      },
      {
        cards: center.slice(0, 8),
        z: -0.7,
        scale: center.length > 6 ? 0.73 : 0.99,
      },
      { cards: center.slice(8), z: 0.43, scale: 0.69 },
      {
        cards: hands[viewer].slice(offset, offset + 8),
        z: 2.38,
        selected: selected - offset,
        scale: hands[viewer].length > 5 ? 0.84 : 1.13,
      },
    ]);
  }
  function finish(player: number, explanation: string) {
    over = true;
    const score = discardMode
      ? player === 0
        ? 100
        : Math.max(10, 62 - hands[0].length * 5)
      : Math.round(clamp(scores[0] / target, 0, 1) * 100);
    world.end({ won: player === 0, score, detail: explanation });
  }
  function wonRonda() {
    const player = scores.findIndex((points) => points >= target);
    if (player < 0) return false;
    finish(player, `Ronda finished ${scores[0]}–${scores[1]}.`);
    return true;
  }
  function scoreBonuses() {
    const [a, b] = bonuses;
    if (!a.points && !b.points) return;
    const contest = a.points > 0 && b.points > 0;
    if (
      contest &&
      (spent[0].filter((card) => card.rank === a.rank).length < 2 ||
        spent[1].filter((card) => card.rank === b.rank).length < 2)
    )
      return;
    const delta = a.points - b.points || a.rank - b.rank;
    if (!delta) {
      scores[0] += a.points;
      scores[1] += b.points;
    } else scores[delta > 0 ? 0 : 1] += a.points + b.points;
    pendingBonus = false;
  }
  function dealRonda(starting: boolean) {
    hands[first] = deck.splice(0, 3);
    hands[dealer] = deck.splice(0, 3);
    if (starting) {
      table = [];
      const rejected: Card[] = [];
      while (table.length < 4) {
        const card = deck.shift()!;
        const ranks = [...table, card]
          .map((item) => spanishRanks.indexOf(item.rank))
          .sort((a, b) => a - b);
        if (
          new Set(ranks).size < ranks.length ||
          (ranks.length === 4 && ranks[3] - ranks[0] === 3)
        )
          rejected.push(card);
        else table.push(card);
      }
      deck = shuffle([...deck, ...rejected]);
    }
    spent = [[], []];
    bonuses = hands.map(rondaBonus);
    pendingBonus = bonuses.some((bonus) => bonus.points);
    scoreBonuses();
    turn = first;
    lastDropped = undefined;
    selected = 0;
    const declarations = bonuses.flatMap((bonus, player) =>
      bonus.points
        ? [
            who(player) +
              (bonus.points === 5 ? " called Tringa" : " called Ronda"),
          ]
        : [],
    );
    message =
      declarations.join(" · ") ||
      (deck.length ? "New deal" : "Final deal of this deck");
    if (!wonRonda()) sync();
  }
  function newRonda() {
    if (round++) dealer = rival(dealer);
    first = rival(dealer);
    lastCapture = -1;
    captures = [0, 0];
    deck = shuffle(deckOf(true));
    dealRonda(true);
  }
  function playRonda(player: number, index: number) {
    const card = hands[player][index];
    if (!card) return;
    hands[player].splice(index, 1);
    spent[player].push(card);
    const run = rondaRun(table, card.rank);
    const final = !deck.length && hands.every((hand) => !hand.length);
    const immediately = run.includes(lastDropped!);
    const caida = immediately && lastDropped?.rank === card.rank;
    const sweep = run.length > 0 && run.length === table.length;
    if (run.length) {
      captures[player] += run.length + 1;
      if (caida) scores[player]++;
      if (sweep && !final) scores[player]++;
      table = table.filter((other) => !run.includes(other));
      lastCapture = player;
      lastDropped = undefined;
      message = `${who(player)} captured ${run.length + 1}${caida ? " · Caída" : ""}${sweep && !final ? " · Missa" : ""}.`;
      world.sound("collect");
    } else {
      table.push(card);
      lastDropped = card;
      message = who(player) + " played " + cardName(card, true) + ".";
      world.sound("hit");
    }
    if (wonRonda()) return;
    if (pendingBonus) scoreBonuses();
    if (wonRonda()) return;
    if (hands.every((hand) => !hand.length)) {
      if (deck.length) dealRonda(false);
      else {
        captures[lastCapture < 0 ? dealer : lastCapture] += table.length;
        captures.forEach((count, seat) => {
          scores[seat] += Math.max(0, count - 20);
        });
        if (!wonRonda()) newRonda();
      }
    } else turn = rival(player);
    if (!over) sync();
  }
  function rondaChoice() {
    return (
      hands[1]
        .map((card, index) => {
          const run = rondaRun(table, card.rank);
          const known = new Set(
            table
              .concat(hands[1], spent.flat())
              .filter((x) => x.rank === card.rank),
          ).size;
          const bonus =
            level > 0
              ? (lastDropped?.rank === card.rank ? 4 : 0) +
                (run.length === table.length && run.length ? 3 : 0)
              : 0;
          return {
            index,
            weight:
              run.length * 3 +
              bonus +
              (level === 2 ? known * 0.36 : Math.random() * 0.6),
          };
        })
        .sort((a, b) => b.weight - a.weight)[0]?.index ?? 0
    );
  }

  function hezOptions(player: number) {
    return hands[player]
      .map((card, i) =>
        allowedHezCard(
          card,
          discards[discards.length - 1],
          suit,
          penalty,
          skipping,
        )
          ? i
          : -1,
      )
      .filter((i) => i >= 0);
  }
  function drawOne() {
    if (!deck.length && discards.length > 1)
      deck = shuffle(discards.splice(0, discards.length - 1));
    return deck.shift();
  }
  function drawHez(player: number) {
    if (hezOptions(player).length) {
      message = "Play a matching card or a legal response.";
      return;
    }
    if (penalty || skipping) {
      const count = penalty;
      for (let i = 0; i < count; i++) {
        const card = drawOne();
        if (card) hands[player].push(card);
      }
      skipping = false;
      penalty = 0;
      turn = rival(player);
      message = count
        ? who(player) + " drew " + count + " and passed."
        : who(player) + " skipped a turn.";
    } else {
      const card = drawOne();
      if (card) {
        hands[player].push(card);
        message = who(player) + " drew a card.";
      } else {
        turn = rival(player);
        message = "The stock is empty. Turn passed.";
      }
    }
    sync();
  }
  function playHez(player: number, index: number) {
    if (!hezOptions(player).includes(index)) {
      message = "Match the current suit or rank, or draw with Shift.";
      return;
    }
    const [card] = hands[player].splice(index, 1);
    discards.push(card);
    suit = card.suit;
    if (card.rank === 2) penalty += 2;
    skipping = card.rank === 1;
    world.sound("hit");
    if (!hands[player].length) {
      sync();
      finish(player, who(player) + " emptied the hand in Hez Jouj.");
      return;
    }
    if (card.rank === 7) {
      if (world.local || player === 0) {
        choosingSuit = true;
        message = "Choose a suit with A/D, then press Space.";
        sync();
        return;
      }
      suit = [0, 1, 2, 3].sort(
        (a, b) =>
          hands[1].filter((c) => c.suit === b).length -
          hands[1].filter((c) => c.suit === a).length,
      )[0];
    }
    turn = rival(player);
    message =
      who(player) +
      " played " +
      cardName(card, true) +
      (card.rank === 7 ? " · " + spanishSuits[suit] : "") +
      ".";
    sync();
  }
  function startHez() {
    deck = shuffle(deckOf(true));
    hands = [deck.splice(0, 4), deck.splice(0, 4)];
    discards = [deck.shift()!];
    suit = discards[0].suit;
    message = "Match " + cardName(discards[0], true) + " by rank or suit.";
    sync();
  }
  if (discardMode) startHez();
  else newRonda();

  return {
    update(dt, input) {
      display.update(dt);
      if (over) return;
      if (viewer < 0) {
        if (input.pressed.has("action")) {
          viewer = turn;
          sync();
        }
        return;
      }
      if (!world.local && turn === 1) {
        wait += dt;
        if (wait < 0.55) return;
        wait = 0;
        if (discardMode) {
          const options = hezOptions(1).sort(
            (a, b) =>
              (hands[1][b].rank < 3 ? 1 : 0) - (hands[1][a].rank < 3 ? 1 : 0),
          );
          if (options.length) playHez(1, options[0]);
          else drawHez(1);
        } else playRonda(1, rondaChoice());
        return;
      }
      if (choosingSuit) {
        suit = choose(suit, 4, input);
        if (input.pressed.has("action")) {
          choosingSuit = false;
          turn = rival(turn);
          sync();
          message = "Your suit is " + spanishSuits[suit] + ".";
        }
        return;
      }
      const before = selected;
      selected = choose(selected, hands[viewer].length, input);
      if (input.clicked) {
        const point = world.aim(input, 1.35);
        const offset = Math.floor(selected / 8) * 8;
        const count = Math.min(8, hands[viewer].length - offset);
        const size = hands[viewer].length > 5 ? 0.84 : 1.13;
        if (point && count && point.z > 1.5 && Math.abs(point.x) < 4.9)
          selected =
            offset +
            clamp(
              Math.round(
                point.x / Math.min(1.22 * size, 8 / count) + (count - 1) / 2,
              ),
              0,
              count - 1,
            );
      }
      if (selected !== before) sync();
      if (input.pressed.has("special")) {
        if (discardMode) drawHez(viewer);
        else rules = !rules;
      }
      if (
        viewer >= 0 &&
        input.pressed.has("action") &&
        !input.pressed.has("special")
      ) {
        rules = false;
        if (discardMode) playHez(viewer, selected);
        else playRonda(viewer, selected);
      }
    },
    frame: () =>
      viewer < 0
        ? {
            instruction:
              "Pass the device to " +
              who(turn) +
              ". Press Space or Play card to reveal your hand.",
            stats: [
              ["Private hand", who(turn)],
              ["Score", scores.join(" – ")],
            ],
            progress: 0,
          }
        : {
            instruction: rules
              ? "Ronda · match ranks, take the run, clear for Missa and match the last discard for Caída. Over 20 captured cards score at the end."
              : choosingSuit
                ? "Choose a suit, then confirm."
                : message +
                  (world.local
                    ? " " + who(turn) + " to play."
                    : turn
                      ? " Rival’s turn."
                      : " Your turn."),
            stats: [
              [
                "Selected",
                choosingSuit
                  ? spanishSuits[suit]
                  : hands[viewer][selected]
                    ? cardName(hands[viewer][selected], true)
                    : "—",
              ],
              [
                discardMode ? "Cards left" : "Points",
                discardMode
                  ? hands[viewer].length
                  : `${scores[viewer]} / ${target}`,
              ],
              [
                who(1 - viewer),
                discardMode
                  ? hands[1 - viewer].length + " cards"
                  : scores[1 - viewer] + " points",
              ],
              [
                discardMode ? "Current suit" : "Captured",
                discardMode ? spanishSuits[suit] : captures[viewer],
              ],
            ],
            progress: discardMode
              ? clamp(1 - hands[viewer].length / 8, 0, 1)
              : scores[viewer] / target,
          },
  };
};
