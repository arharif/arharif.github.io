import { bestPokerHand, deckOf, shuffle, type Card } from "./cardRules";
import { cardDisplay, cardSalon } from "./tableArt";
import { clamp, type Setup } from "./world";

const names = ["Preflop", "Flop", "Turn", "River"];
const opponent = (seat: number) => 1 - seat;
export const setupPoker: Setup = (world, game, level) => {
  const deals = 5 + 2 * level;
  const stacks = [120, 120];
  const blind = 6;
  let shoe: Card[] = [],
    board: Card[] = [],
    hands: Card[][] = [];
  let button = 0,
    turn = 0,
    street = 0,
    moves = 0,
    choice = 0,
    raises = 0,
    pot = 0,
    dealsPlayed = 0;
  let committed = [0, 0],
    clock = 0,
    result = false,
    runout = false,
    reveal = false,
    message = "";
  cardSalon(world, "Poker Royale", {
    sky: "#2b152f",
    felt: "#443064",
    accent: "#e8b0ff",
    wood: "#4c243f",
  });
  const cards = cardDisplay(world, "#e8b0ff");
  function sync() {
    cards.layout([
      { cards: reveal ? hands[1] : [null, null], z: -2.56, scale: 0.84 },
      { cards: board, z: -0.33, scale: 1.08 },
      {
        cards: hands[0],
        z: 2.1,
        scale: 1.18,
        selected: turn === 0 && !result ? 1 : -1,
      },
    ]);
  }
  function put(seat: number, amount: number) {
    stacks[seat] -= amount;
    committed[seat] += amount;
    pot += amount;
  }
  const outstanding = (seat: number) =>
    Math.max(0, committed[opponent(seat)] - committed[seat]);
  const raiseBy = (seat: number) =>
    Math.max(
      0,
      Math.min(
        street >= 2 ? blind * 2 : blind,
        stacks[seat] - outstanding(seat),
        stacks[opponent(seat)],
      ),
    );
  function options(seat: number) {
    const call = outstanding(seat);
    return [
      call ? "Call " + call : "Check",
      ...(raises < 2 && raiseBy(seat) && stacks[seat] > call
        ? ["Raise " + raiseBy(seat)]
        : []),
      "Fold",
    ];
  }
  function start() {
    if (dealsPlayed >= deals || stacks.some((stack) => stack < blind)) {
      world.end({
        won: stacks[0] > stacks[1],
        score: Math.round(clamp(stacks[0] / 2, 0, 100)),
        detail: `Match over · ${stacks[0]} to ${stacks[1]} fictional points.`,
      });
      return;
    }
    button = dealsPlayed % 2;
    shoe = shuffle(deckOf());
    hands = [shoe.splice(0, 2), shoe.splice(0, 2)];
    board = [];
    committed = [0, 0];
    street = moves = raises = pot = choice = 0;
    clock = 0.6;
    result = runout = reveal = false;
    put(button, blind / 2);
    put(opponent(button), blind);
    turn = button;
    message = "Blinds are posted.";
    sync();
  }
  function settle(winner: number | null) {
    result = true;
    if (winner === null) {
      const share = Math.floor(pot / 2);
      stacks[0] += share;
      stacks[1] += share;
      stacks[opponent(button)] += pot % 2;
    } else stacks[winner] += pot;
    pot = 0;
    dealsPlayed++;
    message +=
      " Press Space for " +
      (dealsPlayed >= deals || stacks.some((stack) => stack < blind)
        ? "the match result."
        : "the next deal.");
    world.sound(winner === 0 ? "collect" : winner === 1 ? "miss" : "hit");
    sync();
  }
  function nextStreet() {
    if (street === 3) {
      reveal = true;
      const first = bestPokerHand([...board, ...hands[0]]);
      const second = bestPokerHand([...board, ...hands[1]]);
      const winner =
        first.value === second.value
          ? null
          : first.value > second.value
            ? 0
            : 1;
      message = `Your ${first.label.toLowerCase()} · rival’s ${second.label.toLowerCase()}. ${winner === null ? "Split pot." : winner === 0 ? "You win the pot." : "Rival wins the pot."}`;
      settle(winner);
      return;
    }
    street++;
    shoe.shift();
    board.push(...shoe.splice(0, street === 1 ? 3 : 1));
    committed = [0, 0];
    moves = raises = choice = 0;
    turn = opponent(button);
    clock = 0.62;
    message = names[street] + ".";
    sync();
  }
  function act(seat: number, action: string) {
    if (action === "Fold") {
      message = seat
        ? "Rival folded. You win the pot."
        : "You folded. Rival wins the pot.";
      settle(opponent(seat));
      return;
    }
    const call = outstanding(seat);
    if (action.startsWith("Raise")) {
      put(seat, call + raiseBy(seat));
      raises++;
    } else put(seat, call);
    world.sound("hit");
    moves++;
    turn = opponent(seat);
    choice = 0;
    clock = 0.65;
    message =
      (seat ? "Rival" : "You") +
      (action.startsWith("Raise")
        ? " raised."
        : call
          ? " called."
          : " checked.");
    if (committed[0] === committed[1]) {
      runout = stacks.some((stack) => stack === 0);
      if (moves >= 2 || runout) nextStreet();
    }
    sync();
  }
  function advice() {
    const own = hands[1];
    const unknown = deckOf().filter(
      (card) =>
        ![...own, ...board].some(
          (known) => card.rank === known.rank && card.suit === known.suit,
        ),
    );
    const samples = 24 + level * 14;
    let wins = 0;
    for (let i = 0; i < samples; i++) {
      const hidden = shuffle(unknown);
      const river = board.concat(hidden.slice(2, 7 - board.length));
      const ai = bestPokerHand([...own, ...river]).value;
      const other = bestPokerHand([...hidden.slice(0, 2), ...river]).value;
      wins += ai === other ? 0.5 : Number(ai > other);
    }
    const equity = wins / samples;
    const call = outstanding(1);
    const choices = options(1);
    if (
      choices.length === 3 &&
      (equity > 0.61 + level * 0.02 ||
        (level > 0 && !call && Math.random() < 0.08))
    )
      return choices[1];
    if (call && equity < call / (pot + call) + 0.08) return "Fold";
    return choices[0];
  }
  start();
  return {
    update(dt, input) {
      cards.update(dt);
      if (result) {
        if (input.pressed.has("action") || input.pressed.has("special"))
          start();
      } else if (runout) {
        clock -= dt;
        if (clock <= 0) nextStreet();
      } else if (turn) {
        clock -= dt;
        if (clock <= 0) act(1, advice());
      } else {
        const choices = options(0);
        const delta =
          Number(input.pressed.has("right")) -
          Number(input.pressed.has("left"));
        choice = (choice + delta + choices.length) % choices.length;
        if (input.pressed.has("action")) act(0, choices[choice]);
        else if (input.pressed.has("special"))
          act(0, outstanding(0) ? "Fold" : "Check");
      }
    },
    frame: () => ({
      instruction:
        result || turn || runout
          ? message
          : message +
            " " +
            options(0)
              .map((option, i) => (choice === i ? "[" + option + "]" : option))
              .join(" · "),
      stats: [
        ["Fictional points", stacks[0]],
        ["Rival", stacks[1]],
        ["Pot", pot],
        ["Street", names[street]],
        [
          "Decision",
          result ? "Next deal" : turn || runout ? "Rival" : options(0)[choice],
        ],
      ],
      progress: dealsPlayed / deals,
    }),
  };
};
