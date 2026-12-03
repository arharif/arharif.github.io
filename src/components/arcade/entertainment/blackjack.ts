import {
  blackjackTotal,
  cardName,
  deckOf,
  shuffle,
  type Card,
} from "./cardRules";
import { cardDisplay, cardSalon } from "./tableArt";
import { clamp, type Setup } from "./world";

type Hand = { cards: Card[]; stake: number; natural: boolean };
export const setupBlackjack: Setup = (world, game, level) => {
  const maxHands = 5 + level * 2;
  const wager = 10;
  let deck: Card[] = [],
    dealer: Card[] = [],
    hands: Hand[] = [];
  let phase: "play" | "dealer" | "result" = "play";
  let points = 100,
    rounds = 0,
    active = 0,
    choice = 0,
    clock = 0,
    message = "";
  cardSalon(world, "Royal Blackjack", {
    sky: "#142124",
    felt: "#17604b",
    accent: "#a6eec3",
    wood: "#453044",
  });
  const view = cardDisplay(world, "#a6eec3");
  const total = (cards: Card[]) => blackjackTotal(cards).value;
  const options = () => {
    const hand = hands[active];
    return [
      "Hit",
      "Stand",
      ...(hand.cards.length === 2 && points >= hand.stake ? ["Double"] : []),
      ...(hands.length === 1 &&
      points >= wager &&
      hand.cards.length === 2 &&
      Math.min(hand.cards[0].rank, 10) === Math.min(hand.cards[1].rank, 10)
        ? ["Split"]
        : []),
    ];
  };
  function sync() {
    view.layout([
      {
        cards: phase === "play" ? [dealer[0], null] : dealer,
        z: -1.55,
        scale: 0.9,
      },
      ...hands.map((hand, i) => ({
        cards: hand.cards,
        z: 1.63,
        scale: hands.length > 1 ? 0.72 : 1.02,
        shift: hands.length > 1 ? (i ? 2.45 : -2.45) : 0,
        selected: phase === "play" && i === active ? hand.cards.length - 1 : -1,
      })),
    ]);
  }
  function deal() {
    if (rounds >= maxHands || points < wager) {
      world.end({
        won: points > 100,
        score: Math.round(clamp(points * 0.72, 0, 100)),
        detail: `You finished with ${points} fictional points after ${rounds} deals.`,
      });
      return;
    }
    deck = shuffle(deckOf());
    dealer = [deck.pop()!, deck.pop()!];
    const cards = [deck.pop()!, deck.pop()!];
    hands = [{ cards, stake: wager, natural: total(cards) === 21 }];
    active = 0;
    choice = 0;
    points -= wager;
    phase = total(dealer) === 21 || hands[0].natural ? "dealer" : "play";
    clock = 0.62;
    message = phase === "play" ? "Choose a play." : "Checking for blackjack…";
    sync();
  }
  function stand() {
    if (active + 1 < hands.length) {
      active++;
      choice = 0;
      message = "Play your second hand.";
    } else {
      phase = "dealer";
      clock = 0.52;
      message = "Dealer’s turn.";
    }
  }
  function act(action: string) {
    const hand = hands[active];
    if (action === "Split") {
      points -= wager;
      const [second] = hand.cards.splice(1);
      const aces = hand.cards[0].rank === 1;
      hand.cards.push(deck.pop()!);
      hands.push({
        cards: [second, deck.pop()!],
        stake: wager,
        natural: false,
      });
      choice = 0;
      if (aces) {
        active = 1;
        stand();
      }
    } else if (action === "Hit" || action === "Double") {
      if (action === "Double") {
        points -= hand.stake;
        hand.stake *= 2;
      }
      hand.cards.push(deck.pop()!);
      choice = 0;
      if (total(hand.cards) >= 21 || action === "Double") stand();
    } else stand();
    world.sound("hit");
    sync();
  }
  function settle() {
    const dealerValue = total(dealer);
    const dealerNatural = dealerValue === 21 && dealer.length === 2;
    const results = hands.map((hand) => {
      const value = total(hand.cards);
      if (value > 21) return "Bust";
      if (dealerNatural) {
        if (hand.natural) {
          points += hand.stake;
          return "Push";
        }
        return "Dealer blackjack";
      }
      if (hand.natural) {
        points += hand.stake * 2.5;
        return "Blackjack · 3 to 2";
      }
      if (dealerValue > 21 || value > dealerValue) {
        points += hand.stake * 2;
        return "You win";
      }
      if (value === dealerValue) {
        points += hand.stake;
        return "Push";
      }
      return "Dealer wins";
    });
    rounds++;
    phase = "result";
    message =
      results.join(" · ") +
      ". Press Space for " +
      (rounds >= maxHands || points < wager
        ? "the series result."
        : "the next hand.");
    world.sound(
      results.some(
        (result) => result.startsWith("Blackjack") || result === "You win",
      )
        ? "collect"
        : "miss",
    );
    sync();
  }
  deal();
  return {
    update(dt, input) {
      view.update(dt);
      if (phase === "dealer") {
        clock -= dt;
        if (clock <= 0) {
          if (
            hands.some((hand) => !hand.natural && total(hand.cards) <= 21) &&
            total(dealer) < 17
          ) {
            dealer.push(deck.pop()!);
            clock = 0.48;
            world.sound("hit");
            sync();
          } else settle();
        }
      } else if (phase === "result") {
        if (input.pressed.has("action") || input.pressed.has("special")) deal();
      } else {
        const list = options();
        const direction =
          Number(input.pressed.has("right")) -
          Number(input.pressed.has("left"));
        choice = (choice + direction + list.length) % list.length;
        if (input.pressed.has("action")) act(list[choice]);
        else if (input.pressed.has("special")) act("Stand");
      }
    },
    frame() {
      const up = dealer.length && cardName(dealer[0]);
      return {
        instruction:
          phase === "play"
            ? options()
                .map((option, i) =>
                  i === choice ? "[" + option + "]" : option,
                )
                .join(" · ")
            : message,
        stats: [
          ["Fictional points", points],
          ["Deal", Math.min(maxHands, rounds + 1) + " / " + maxHands],
          ["Your total", total(hands[active].cards)],
          ["Dealer", phase === "play" ? up : total(dealer)],
          [
            "Decision",
            phase === "play"
              ? options()[choice]
              : phase === "dealer"
                ? "Dealer draws"
                : "Next hand",
          ],
        ],
        progress: rounds / maxHands,
      };
    },
  };
};
