export type Card = { rank: number; suit: number };
export const spanishRanks = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
export const spanishSuits = ["Clubs", "Cups", "Swords", "Coins"];
export const frenchSuits = ["♠", "♥", "♣", "♦"];

export const frenchRank = (rank: number) =>
  ({ 1: "A", 11: "J", 12: "Q", 13: "K" })[rank] ?? String(rank);
export const cardName = (card: Card, spanish = false) =>
  spanish
    ? card.rank + " " + spanishSuits[card.suit]
    : frenchRank(card.rank) + frenchSuits[card.suit];

export function shuffle<T>(values: T[], sample = Math.random) {
  const mix = [...values];
  for (let i = mix.length - 1; i > 0; i--) {
    const j = Math.floor(sample() * (i + 1));
    [mix[i], mix[j]] = [mix[j], mix[i]];
  }
  return mix;
}

export const deckOf = (spanish = false) =>
  [0, 1, 2, 3].flatMap((suit) =>
    (spanish ? spanishRanks : Array.from({ length: 13 }, (_, i) => i + 1)).map(
      (rank) => ({ rank, suit }),
    ),
  );

export function blackjackTotal(cards: Card[]) {
  let value = cards.reduce((sum, card) => sum + Math.min(card.rank, 10), 0);
  const soft = value <= 11 && cards.some((card) => card.rank === 1);
  if (soft) value += 10;
  return { value, soft };
}

export function rondaRun(table: Card[], rank: number) {
  const first = spanishRanks.indexOf(rank);
  const matched: Card[] = [];
  if (first < 0) return matched;
  for (const next of spanishRanks.slice(first)) {
    const card = table.find((item) => item.rank === next);
    if (!card) break;
    matched.push(card);
  }
  return matched;
}

export function rondaBonus(cards: Card[]) {
  const rank =
    cards.find(
      (card) => cards.filter((other) => other.rank === card.rank).length > 1,
    )?.rank ?? 0;
  return {
    rank,
    points: rank ? (cards.every((card) => card.rank === rank) ? 5 : 1) : 0,
  };
}

export function allowedHezCard(
  card: Card,
  top: Card,
  suit: number,
  penalty: number,
  skip: boolean,
) {
  if (penalty) return card.rank === 2;
  if (skip) return card.rank === 1;
  return card.rank === top.rank || card.suit === suit;
}

const handNames = [
  "High card",
  "Pair",
  "Two pair",
  "Three of a kind",
  "Straight",
  "Flush",
  "Full house",
  "Four of a kind",
  "Straight flush",
];
const rankValue = (card: Card) => (card.rank === 1 ? 14 : card.rank);
export function fiveCardRank(cards: Card[]) {
  const ranks = cards.map(rankValue).sort((a, b) => b - a);
  const stack = [...new Set(ranks)].sort(
    (a, b) =>
      ranks.filter((x) => x === b).length -
        ranks.filter((x) => x === a).length || b - a,
  );
  const counts = stack.map(
    (rank) => ranks.filter((value) => value === rank).length,
  );
  const flush = cards.every((card) => card.suit === cards[0].suit);
  const unique = [...new Set(ranks)];
  const straight =
    unique.length === 5
      ? unique[0] - unique[4] === 4
        ? unique[0]
        : unique.join() === "14,5,4,3,2"
          ? 5
          : 0
      : 0;
  const group =
    straight && flush
      ? 8
      : counts[0] === 4
        ? 7
        : counts[0] === 3 && counts[1] === 2
          ? 6
          : flush
            ? 5
            : straight
              ? 4
              : counts[0] === 3
                ? 3
                : counts[0] === 2 && counts[1] === 2
                  ? 2
                  : counts[0] === 2
                    ? 1
                    : 0;
  const ordered =
    group === 4 || group === 8
      ? [straight]
      : group === 0 || group === 5
        ? ranks
        : stack;
  const value = Array.from({ length: 5 }, (_, i) => ordered[i] ?? 0).reduce(
    (score, rank) => score * 15 + rank,
    group,
  );
  return { value, label: handNames[group] };
}

export function bestPokerHand(cards: Card[]) {
  let best = { value: 0, label: "Preflop" };
  for (let a = 0; a < cards.length - 4; a++)
    for (let b = a + 1; b < cards.length - 3; b++)
      for (let c = b + 1; c < cards.length - 2; c++)
        for (let d = c + 1; d < cards.length - 1; d++)
          for (let e = d + 1; e < cards.length; e++) {
            const hand = fiveCardRank([
              cards[a],
              cards[b],
              cards[c],
              cards[d],
              cards[e],
            ]);
            if (hand.value > best.value) best = hand;
          }
  return best;
}
