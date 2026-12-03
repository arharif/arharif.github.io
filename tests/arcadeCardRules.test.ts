import assert from "node:assert/strict";
import test from "node:test";
import { allowedHezCard, bestPokerHand, blackjackTotal, deckOf, fiveCardRank, rondaBonus, rondaRun } from "../src/components/arcade/entertainment/cardRules.ts";

const cards = (ranks: number[], suit = 0) => ranks.map(rank => ({ rank, suit }));

test("Ronda uses the 40-card order, captures a matching ascending run and scores declarations", () => {
  assert.equal(deckOf(true).length, 40);
  assert.deepEqual(rondaRun(cards([12,6,7,10]),6).map(card => card.rank),[6,7,10]);
  assert.deepEqual(rondaRun(cards([7,10,11,12]),6),[]);
  assert.deepEqual(rondaBonus(cards([4,4,5])),{rank:4,points:1});
  assert.deepEqual(rondaBonus(cards([7,7,7])),{rank:7,points:5});
  assert.deepEqual(rondaBonus(cards([1,10,12])),{rank:0,points:0});
});

test("Hez Jouj stacking, skipping and suit matches are distinct", () => {
  const top = {rank:2,suit:2};
  assert.equal(allowedHezCard({rank:2,suit:1},top,2,4,false),true);
  assert.equal(allowedHezCard({rank:7,suit:2},top,2,4,false),false);
  assert.equal(allowedHezCard({rank:1,suit:0},top,2,0,true),true);
  assert.equal(allowedHezCard({rank:2,suit:0},top,2,0,true),false);
  assert.equal(allowedHezCard({rank:7,suit:1},top,1,0,false),true);
});

test("blackjack adjusts multiple aces, and Hold’em ranks the best five cards", () => {
  assert.deepEqual(blackjackTotal(cards([1,1,9])),{value:21,soft:true});
  assert.deepEqual(blackjackTotal(cards([1,1,9,11])),{value:21,soft:false});
  assert.equal(fiveCardRank(cards([1,2,3,4,5])).label,"Straight flush");
  const fullHouse = bestPokerHand([...cards([4,11,7]),...cards([4,11],1),...cards([4,11],2)]);
  assert.equal(fullHouse.label,"Full house");
  const royal = bestPokerHand([...cards([1,10,11,12,13]),...cards([1,13],2)]);
  assert.ok(royal.value > fullHouse.value);
  assert.ok(fiveCardRank(cards([1,13,11,4,2])).value > fiveCardRank(cards([1,13,11,3,2])).value);
});
