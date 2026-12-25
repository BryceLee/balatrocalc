"use strict";

const handChips = [
  [160, 16, 50, 3],
  [140, 14, 40, 4],
  [120, 12, 35, 3],
  [100,  8, 40, 4],
  [ 60,  7, 30, 3],
  [ 40,  4, 25, 2],
  [ 35,  4, 15, 2],
  [ 30,  4, 30, 3],
  [ 30,  3, 20, 2],
  [ 20,  2, 20, 1],
  [ 10,  2, 15, 1],
  [  5,  1, 10, 1]
];

const jokerCosts = [
   2, 4, 3, 4, 4, 4, 4, 5, 7, 6,
   4, 4, 6, 6, 5, 1, 5, 5, 5, 5,
   6, 5, 5, 6, 5, 6, 4, 7, 5, 6,
  10, 6, 4, 4, 4, 5, 5, 6, 4, 4,
   8, 4, 5, 5, 6, 8, 8, 8, 8, 8,
   5, 8, 8, 5, 7, 6, 5, 6, 8, 4,
   6, 6, 5, 4, 7, 4, 7, 5, 7, 4,
   7, 8, 8, 8, 5, 6, 6,10, 6, 7,
   7, 7, 7,20,20,20,20,20, 6, 7,
   0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
   4, 6, 6, 5, 5, 8, 3, 5, 6, 6,
   5, 4, 4, 4, 4, 4, 6, 5, 7, 4,
   6, 6, 7, 7, 7, 8, 8, 7, 6, 8,
   7, 5, 5, 6, 6, 6, 6, 4, 5, 4,
   3, 4, 4, 4, 4, 6, 8, 6, 6, 6,
   5, 5, 6, 6, 6, 9, 4, 8, 4, 6
];

const _jokerRarity = [
  1, 1, 1, 1, 1, 1, 1, 1, 2, 2,
  1, 1, 2, 2, 2, 1, 1, 1, 1, 1,
  2, 1, 1, 2, 2, 2, 1, 2, 1, 1,
  3, 2, 1, 1, 1, 1, 2, 2, 1, 1,
  3, 1, 1, 2, 2, 3, 3, 3, 3, 3,
  1, 2, 2, 2, 2, 2, 2, 1, 3, 1,
  2, 1, 1, 1, 2, 2, 2, 1, 3, 1,
  3, 3, 2, 3, 2, 2, 2, 3, 2, 2,
  2, 2, 2, 4, 4, 4, 4, 4, 2, 2,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  1, 2, 2, 1, 1, 3, 1, 1, 2, 2,
  2, 1, 1, 1, 1, 1, 2, 1, 2, 1,
  2, 1, 2, 2, 2, 3, 3, 2, 2, 3,
  2, 2, 1, 2, 2, 2, 1, 1, 2, 1,
  1, 1, 1, 1, 1, 2, 3, 2, 2, 2,
  2, 1, 2, 2, 2, 3, 1, 3, 1, 2
];


const powersOfTen = [];
for(let i = 0; i < 632; i++) {
  powersOfTen.push(10 ** (i - 323));
}

// Lots of constants
const FLUSH_FIVE = 0;
const FLUSH_HOUSE = 1;
const FIVE_OF_A_KIND = 2;
const STRAIGHT_FLUSH = 3;
const FOUR_OF_A_KIND = 4;
const FULL_HOUSE = 5;
const FLUSH = 6;
const STRAIGHT = 7;
const THREE_OF_A_KIND = 8;
const TWO_PAIR = 9;
const PAIR = 10;
const HIGH_CARD = 11;

const _2 = 0;
const _3 = 1;
const _4 = 2;
const _5 = 3;
const _6 = 4;
const _7 = 5;
const _8 = 6;
const _9 = 7;
const _10 = 8;
const JACK = 9;
const QUEEN = 10;
const KING = 11;
const ACE = 12;

const HEARTS = 0;
const CLUBS = 1;
const DIAMONDS = 2;
const SPADES = 3;

const GOLD_SEAL = 1;
const RED_SEAL = 2;
const BLUE_SEAL = 3;
const PURPLE_SEAL = 4;

const FOIL = 1;
const HOLOGRAPHIC = 2;
const POLYCHROME = 3;
const NEGATIVE = 4;

const BOUNS = 1;
const MULT = 2;
const WILD = 3;
const GLASS = 4;
const STEEL = 5;
const STONE = 6;
const GOLD = 7;
const LUCKY = 8;

const RANK = 0;
const SUIT = 1;
const EDITION = 2;
const ENHANCEMENT = 3;
const SEAL = 4;
const EXTRA_CHIPS = 5;
const CARD_DISABLED = 6;
// const CARD_ID = 7;
const EXTRA_EXTRA_CHIPS = 8;
// enhancement a played card scores with, after Vampire / Midas Mask changed it
const SCORED_ENHANCEMENT = 9;

const JOKER = 0;
const VALUE = 1;
//const EDITION = 2;
const JOKER_DISABLED = 3;
const SELL_VALUE = 4;

const LEVEL = 0;
const PLANETS = 1;
const PLAYED = 2;
const PLAYED_THIS_ROUND = 3;

const cardValues = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10, 11];

function bigAdd(a, b) {
  if(b[1] > 308) {
    return b;
  }
  return [
    a / powersOfTen[b[1] + 323] + b[0],
    b[1]
  ];
}

function bigTimes(a, b) {
  const tempM = a * b[0];

  if(tempM > 1e13) {
    const tempE = Math.floor(Math.log10(Math.abs(tempM))) + 13;

    return [
      tempM / powersOfTen[tempE + 323],
      b[1] + tempE
    ];
  }
  else {
    return [
      tempM,
      b[1]
    ];
  }
}

function bigBigAdd(a, b) {
  if(b[1] > a[1]) {
    const diff = b[1] - a[1];
    if(diff >= 309) {
      return b;
    }
    return [
      a[0] / powersOfTen[diff + 323] + b[0],
      b[1]
    ];
  }
  else {
    const diff = a[1] - b[1];
    if(diff >= 309) {
      return a;
    }
    return [
      b[0] / powersOfTen[diff + 323] + a[0],
      a[1]
    ];
  }
}

function bigBigTimes(a, b) {
  return [
    a[0] * b[0],
    a[1] + b[1]
  ];
}

function normalizeBig(b) {
  const tempE = Math.floor(Math.log10(Math.abs(b[0])));

  return [
    b[0] / powersOfTen[tempE + 323],
    b[1] + tempE
  ];
}

/*
brute-force order of operations:

- compileJokers()
- all combinations of joker order
  - compileJokerOrder()
- all combinations of cards played
  - compileCards()
- all combinations of cards played order
  - simulate()
*/

class Hand {
  hands = [];
  jokersExtraValue = [];
  jokerRarities = [];

  randomMode = 0;
  chips = 0;
  mult = [1, 0]; // big-float

  chanceMultiplier = 1;

  FourFingers = false; // straights/flushes with 4 cards
  Shortcut = false; // straights can skip numbers
  Pareidolia = false; // all cards are faces
  SmearedJoker = false; // hearts = diamonds, clubs = spades
  Splash = false; // every card is counted in scoring

  BaseballCard = [];

  RaisedFist = false;

  compiledValues = [];

  handType = 11;
  involvedCards = [];

  hasPair = false;
  hasTwoPair = false;
  hasThreeOfAKind = false;
  hasFourOfAKind = false;
  hasStraight = false;
  hasFlush = false;

  compiledChips = 0;

  compiledInHandPlusMult = [0, 0];
  compiledInHandTimesMult = [1, 0];
  cardCast = [];
  actualJokers = [];

  actualCardsInHand = null;
  scoringCards = []; // involved cards and Stone cards
  vampireGains = [];
  busSawFace = [];
  spaceJokers = 0;
  parkingCards = [];
  dollars = 0; // earned while scoring, counted by Bull and Bootstraps

  constructor({
    cards = [],
    cardsInHand = [],
    jokers = [],
    hands = false,
    TheFlint = false,
    TheEye = false,
    PlasmaDeck = false,
    Observatory = false,
    breakdown = true
  } = {}) {
    this.cards = cards;
    this.cardsInHand = cardsInHand;
    this.jokers = jokers;
    if(hands) {
      this.hands = hands;
    }
    else {
      for(let i = 0; i < handChips.length; i++) {
        this.hands.push([
          1, // level
          0, // planets
          0, // played
          0, // played this round
        ]);
      }
    }
    this.TheFlint = TheFlint;
    this.TheEye = TheEye;
    this.PlasmaDeck = PlasmaDeck;
    this.Observatory = Observatory;
    this.bd = breakdown;
  }

  breakdownPlusChips(cards, chips, modifier = false) {
    this.breakdown.push({
      cards: cards,
      description: `${chipc}+${chips}${endc} ${uiText('Chips')}`,
      chips: this.chips,
      mult: this.mult,
      modifier
    });
  }

  breakdownPlusMult(cards, mult, modifier = false) {
    this.breakdown.push({
      cards: cards,
      description: `${multc}+${mult}${endc} ${uiText('Mult')}`,
      chips: this.chips,
      mult: this.mult,
      modifier
    });
  }

  breakdownTimesMult(cards, mult, modifier = false) {
    this.breakdown.push({
      cards: cards,
      description: `${prodc}${mult}${endc} ${uiText('Mult')}`,
      chips: this.chips,
      mult: this.mult,
      modifier
    });
  }

  // does an effect with a 1 in `odds` chance happen?
  rollChance(odds) {
    switch(this.randomMode) {
      case 0:
        return true;
      case 1:
        return this.chanceMultiplier >= odds;
      default:
        return Math.random() * odds < this.chanceMultiplier;
    }
  }

  // only for played cards that aren't debuffed
  isSuit(card, suit) {
    if(card[SCORED_ENHANCEMENT] === STONE) return false;
    if(card[SCORED_ENHANCEMENT] === WILD) return true;
    return this.SmearedJoker ? card[SUIT] % 2 === suit % 2 : card[SUIT] === suit;
  }

  isFace(card, enhancement) {
    if(card[CARD_DISABLED]) return false;
    return this.Pareidolia || (enhancement !== STONE && card[RANK] >= JACK && card[RANK] <= KING);
  }

  triggerJoker(joker, j) {
    if(joker[JOKER_DISABLED]) return;

    if(joker[EDITION] === FOIL) {
      this.chips += 50;
      if(this.bd) this.breakdownPlusChips([joker], 50, true);
    }
    else if(joker[EDITION] === HOLOGRAPHIC) {
      this.mult = bigAdd(10, this.mult);
      if(this.bd) this.breakdownPlusMult([joker], 10, true);
    }

    switch(joker[JOKER]) {
      case 0:
        // Joker
        this.mult = bigAdd(4, this.mult);
        if(this.bd) this.breakdownPlusMult([joker], 4);
        break;
      case 2:
        // Jolly Joker
        if(this.hasPair) {
          this.mult = bigAdd(8, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 8);
        }
        break;
      case 3:
        // Zany Joker
        if(this.hasThreeOfAKind) {
          this.mult = bigAdd(12, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 12);
        }
        break;
      case 4:
        // Mad Joker
        if(this.hasTwoPair) {
          this.mult = bigAdd(10, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 10);
        }
        break;
      case 5:
        // Crazy Joker
        if(this.hasStraight) {
          this.mult = bigAdd(12, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 12);
        }
        break;
      case 6:
        // Droll Joker
        if(this.hasFlush) {
          this.mult = bigAdd(10, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 10);
        }
        break;
      case 7:
        // Half Joker
        if(this.cards.length <= 3) {
          this.mult = bigAdd(20, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 20);
        }
        break;
      case 9:
        // Stone Joker
        this.chips += joker[VALUE] * 25;
        if(this.bd) this.breakdownPlusChips([joker], joker[VALUE] * 25);
        break;
      case 12:
        // Acrobat
        if(joker[VALUE] !== 0) {
          this.mult = bigTimes(3, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 3);
        }
        break;
      case 21:
        // Banner
        this.chips += joker[VALUE] * 30;
        if(this.bd) this.breakdownPlusChips([joker], joker[VALUE] * 30);
        break;
      case 22:
        // Mystic Summit
        if(joker[VALUE] !== 0) {
          this.mult = bigAdd(15, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 15);
        }
        break;
      case 24:
        // Loyalty Card
        if(joker[VALUE] === 0) {
          this.mult = bigTimes(4, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 4);
        }
        break;
      case 26:
        // Misprint
        switch(this.randomMode) {
          case 0:
            this.mult = bigAdd(23, this.mult);
            if(this.bd) this.breakdownPlusMult([joker], 23);
            break;
          case 1:
            if(this.bd) {
              this.breakdown.push({
                cards: [joker],
                description: `${multc}+0${endc} - ${multc}+23${endc}`,
                chips: this.chips,
                mult: this.mult
              });
            }
            break;
          case 2:
            this.mult = bigAdd(Math.floor(Math.random() * 24), this.mult);
            if(this.bd) this.breakdownPlusMult([joker], Math.floor(Math.random() * 24));
            break;
        }
        break;
      case 27:
        // Steel Joker
        this.mult = bigTimes(this.compiledValues[j], this.mult);
        if(this.bd) this.breakdownTimesMult([joker], this.compiledValues[j]);
        break;
      case 31:
        // Glass Joker
        this.mult = bigTimes(this.compiledValues[j], this.mult);
        if(this.bd) this.breakdownTimesMult([joker], this.compiledValues[j]);
        break;
      case 33:
        // Abstract Joker
          this.mult = bigAdd(this.jokers.length * 3, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], this.jokers.length * 3);
          break;
      case 40:
        // Wee Joker
        this.chips += joker[VALUE] * 8;
        if(this.bd) this.breakdownPlusChips([joker], joker[VALUE] * 8);
        break;
      case 42:
        // Supernova
        this.mult = bigAdd(this.hands[this.typeOfHand][PLAYED] + 1, this.mult);
        if(this.bd) this.breakdownPlusMult([joker], this.hands[this.typeOfHand][PLAYED] + 1);
        break;
      case 44:
        // Seeing Double
        if(this.compiledValues[j]) {
          this.mult = bigTimes(2, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 2);
        }
        break;
      case 45:
        // The Duo
        if(this.hasPair) {
          this.mult = bigTimes(2, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 2);
        }
        break;
      case 46:
        // The Trio
        if(this.hasThreeOfAKind) {
          this.mult = bigTimes(3, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 3);
        }
        break;
      case 47:
        // The Family
        if(this.hasFourOfAKind) {
          this.mult = bigTimes(4, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 4);
        }
        break;
      case 48:
        // The Order
        if(this.hasStraight) {
          this.mult = bigTimes(3, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 3);
        }
        break;
      case 49:
        // The Tribe
        if(this.hasFlush) {
          this.mult = bigTimes(2, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 2);
        }
        break;
      case 52:
        // Joker Stencil
        this.mult = bigTimes(1 + joker[VALUE], this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE]);
        break;
      case 55:
        // Ceremonial Dagger
        this.mult = bigAdd(joker[VALUE], this.mult);
        if(this.bd) this.breakdownPlusMult([joker], joker[VALUE]);
        break;
      case 57:
        // Fortune Teller
        this.mult = bigAdd(joker[VALUE], this.mult);
        if(this.bd) this.breakdownPlusMult([joker], joker[VALUE]);
        break;
      case 58:
        // Hit the Road
        this.mult = bigTimes(1 + joker[VALUE] * 0.5, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE] * 0.5);
        break;
      case 59:
        // Swashbuckler
        this.mult = bigAdd(this.compiledValues[j], this.mult);
        if(this.bd) this.breakdownPlusMult([joker], this.compiledValues[j]);
        break;
      case 60:
        // Flower Pot
        if(this.compiledValues[j]) {
          this.mult = bigTimes(3, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 3);
        }
        break;
      case 61:
        // Ride the Bus
        this.mult = bigAdd(this.compiledValues[j], this.mult);
        if(this.bd) this.breakdownPlusMult([joker], this.compiledValues[j]);
        break;
      case 67:
        // Gros Michel
        this.mult = bigAdd(15, this.mult);
        if(this.bd) this.breakdownPlusMult([joker], 15);
        break;
      case 68:
        // Stuntman
        this.chips += 250;
        if(this.bd) this.breakdownPlusChips([joker], 250);
        break;
      case 70:
        // Driver's License
        if(joker[VALUE] >= 16) {
          this.mult = bigTimes(3, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 3);
        }
        break;
      case 75:
        // Throwback
        this.mult = bigTimes(1 + joker[VALUE] * 0.25, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE] * 0.25);
        break;
      case 83:
        // Canio
        this.mult = bigTimes(1 + joker[VALUE], this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE]);
        break;
      case 85:
        // Yorick
        this.mult = bigTimes(Math.max(1, joker[VALUE]), this.mult);
        if(this.bd) this.breakdownTimesMult([joker], Math.max(1, joker[VALUE]));
        break;
      case 89:
        // Bootstraps
        this.mult = bigAdd(this.bootstrapsMult(joker[VALUE]), this.mult);
        if(this.bd) this.breakdownPlusMult([joker], this.bootstrapsMult(joker[VALUE]));
        break;
      case 102:
        // Blackboard
        if(this.compiledValues[j]) {
          this.mult = bigTimes(3, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 3);
        }
        break;
      case 103:
        // Runner
        if(this.hasStraight) {
          this.chips += 15 * (joker[VALUE] + 1);
          if(this.bd) this.breakdownPlusChips([joker], 15 * (joker[VALUE] + 1));
        }
        else {
          this.chips += 15 * joker[VALUE];
          if(this.bd) this.breakdownPlusChips([joker], 15 * joker[VALUE]);
        }
        break;
      case 104:
        // Ice Cream
        this.chips += Math.max(0, 100 - 5 * joker[VALUE]);
        if(this.bd) this.breakdownPlusChips([joker], Math.max(0, 100 - 5 * joker[VALUE]));
        break;
      case 107:
        //Blue joker
        this.chips += 104 + 2 * joker[VALUE];
        if(this.bd) this.breakdownPlusChips([joker], 104 + 2 * joker[VALUE]);
        break;
      case 119:
        // Square Joker
        if(this.cards.length === 4) {
          this.chips += 4 * (joker[VALUE] + 1);
          if(this.bd) this.breakdownPlusChips([joker], 4 * (joker[VALUE] + 1));
        }
        else {
          this.chips += 4 * joker[VALUE];
          if(this.bd) this.breakdownPlusChips([joker], 4 * joker[VALUE]);
        }
        break;
      case 109:
        // Constellation
        this.mult = bigTimes(1 + joker[VALUE] / 10, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE] / 10);
        break;
      case 112:
        // Green Joker
        this.mult = bigAdd(1 + joker[VALUE], this.mult);
        if(this.bd) this.breakdownPlusMult([joker], 1 + joker[VALUE]);
        break;
      case 115:
        // Cavendish
        this.mult = bigTimes(3, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 3);
        break;
      case 116:
        // Card Sharp
        if(this.hands[this.typeOfHand][PLAYED_THIS_ROUND]) {
          this.mult = bigTimes(3, this.mult);
          if(this.bd) this.breakdownTimesMult([joker], 3);
        }
        break;
      case 117:
        // Red Card
        this.mult = bigAdd(joker[VALUE] * 3, this.mult);
        if(this.bd) this.breakdownPlusMult([joker], joker[VALUE] * 3);
        break;
      case 118:
        // Madness
        this.mult = bigTimes(1 + joker[VALUE] * 0.5, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE] * 0.5);
        break;
      case 122:
        // Vampire
        this.mult = bigTimes(1 + this.compiledValues[j] / 10, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + this.compiledValues[j] / 10);
        break;
      case 124:
        // Hologram
        this.mult = bigTimes(1 + joker[VALUE] * 0.25, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE] * 0.25);
        break;
      case 129:
        // Obelisk
        this.mult = bigTimes(this.compiledValues[j], this.mult);
        if(this.bd) this.breakdownTimesMult([joker], this.compiledValues[j]);
        break;
      case 135:
        // Erosion
        this.mult = bigAdd(joker[VALUE] * 4, this.mult);
        if(this.bd) this.breakdownPlusMult([joker], joker[VALUE] * 4);
        break;
      case 140:
        // Sly Joker
        if(this.hasPair) {
          this.chips += 50;
          if(this.bd) this.breakdownPlusChips([joker], 50);
        }
        break;
      case 141:
        // Wily Joker
        if(this.hasThreeOfAKind) {
          this.chips += 100;
          if(this.bd) this.breakdownPlusChips([joker], 100);
        }
        break;
      case 142:
        // Clever Joker
        if(this.hasTwoPair) {
          this.chips += 80;
          if(this.bd) this.breakdownPlusChips([joker], 80);
        }
        break;
      case 143:
        // Devious Joker
        if(this.hasStraight) {
          this.chips += 100;
          if(this.bd) this.breakdownPlusChips([joker], 100);
        }
        break;
      case 144:
        // Crafty Joker
        if(this.hasFlush) {
          this.chips += 80;
          if(this.bd) this.breakdownPlusChips([joker], 80);
        }
        break;
      case 145:
        // Lucky Cat
        this.mult = bigTimes(1 + (joker[VALUE] + this.jokersExtraValue[j]) / 4, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + (joker[VALUE] + this.jokersExtraValue[j]) / 4);
        break;
      case 147:
        // Bull
        this.chips += 2 * Math.max(0, joker[VALUE] + this.dollars);
        if(this.bd) this.breakdownPlusChips([joker], 2 * Math.max(0, joker[VALUE] + this.dollars));
        break;
      case 150:
        // Flash Card
        this.mult = bigAdd(joker[VALUE] * 2, this.mult);
        if(this.bd) this.breakdownPlusMult([joker], joker[VALUE] * 2);
        break;
      case 151:
        // Popcorn
        this.mult = bigAdd(Math.max(0, 20 - joker[VALUE] * 4), this.mult);
        if(this.bd) this.breakdownPlusMult([joker], Math.max(0, 20 - joker[VALUE] * 4));
        break;
      case 152:
        // Ramen
        this.mult = bigTimes(Math.max(1, 2 - joker[VALUE] / 100), this.mult);
        if(this.bd) this.breakdownTimesMult([joker], Math.max(1, 2 - joker[VALUE] / 100));
        break;
      case 154:
        // Spare Trousers
        if(this.hasTwoPair) {
          this.compiledValues[j] = 1;
          this.mult = bigAdd(2 + joker[VALUE] * 2, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], 2 + joker[VALUE] * 2);
        }
        else {
          this.mult = bigAdd(joker[VALUE] * 2, this.mult);
          if(this.bd) this.breakdownPlusMult([joker], joker[VALUE] * 2);
        }
        break;
      case 155:
        // Campfire
        this.mult = bigTimes(1 + joker[VALUE] * 0.25, this.mult);
        if(this.bd) this.breakdownTimesMult([joker], 1 + joker[VALUE] * 0.25);
        break;
      case 159:
        // Castle
        this.chips += joker[VALUE] * 3;
        if(this.bd) this.breakdownPlusChips([joker], 3 * joker[VALUE] + this.jokersExtraValue[j]);
        break;
    }

    if(joker[EDITION] === POLYCHROME) {
      this.mult = bigTimes(1.5, this.mult);
      if(this.bd) this.breakdownTimesMult([joker], 1.5, true);
    }
  }

  triggerCard(card, retrigger = false) {
    if(card[CARD_DISABLED]) return;
    const enhancement = card[SCORED_ENHANCEMENT];
    const notStone = enhancement !== STONE;
    const cardChips = (notStone ? cardValues[card[RANK]] : 50) + card[EXTRA_CHIPS] + card[EXTRA_EXTRA_CHIPS];

    this.chips += cardChips;
    if(this.bd) this.breakdownPlusChips([card], cardChips);

    let luckyTriggers = 0;

    switch(enhancement) {
      case BOUNS:
        this.chips += 30;
        if(this.bd) this.breakdownPlusChips([card], 30, true);
        break;
      case MULT:
        this.mult = bigAdd(4, this.mult);
        if(this.bd) this.breakdownPlusMult([card], 4, true);
        break;
      case GLASS:
        this.mult = bigTimes(2, this.mult);
        if(this.bd) this.breakdownTimesMult([card], 2, true);
        break;
      case LUCKY:
        if(this.rollChance(5)) {
          this.mult = bigAdd(20, this.mult);
          if(this.bd) this.breakdownPlusMult([card], 20, true);
          luckyTriggers = 1;
        }
        else {
          this.breakdown.push({
            cards: [card],
            description: uiText('Lucky?'),
            chips: this.chips,
            mult: this.mult,
            modifier: true
          });
        }
        if(this.rollChance(15)) {
          this.dollars += 20;
          luckyTriggers = 1;
        }
        break;
    }

    if(card[SEAL] === GOLD_SEAL) {
      this.dollars += 3;
    }

    switch(card[EDITION]) {
      case FOIL:
        this.chips += 50;
        if(this.bd) this.breakdownPlusChips([card], 50, true);
        break;
      case HOLOGRAPHIC:
        this.mult = bigAdd(10, this.mult);
        if(this.bd) this.breakdownPlusMult([card], 10, true);
        break;
      case POLYCHROME:
        this.mult = bigTimes(1.5, this.mult);
        if(this.bd) this.breakdownTimesMult([card], 1.5, true);
        break;
    }

    const isFace = this.isFace(card, enhancement);

    if(notStone) {
      for(let j = 0; j < this.jokers.length; j++) {
        const joker = this.jokers[j];
        if(joker[JOKER_DISABLED]) continue;
        switch(joker[JOKER]) {
          case 16:
            // Greedy Joker
            if(this.isSuit(card, DIAMONDS)) {
              this.mult = bigAdd(3, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 3);
            }
            break;
          case 17:
            // Lusty Joker
            if(this.isSuit(card, HEARTS)) {
              this.mult = bigAdd(3, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 3);
            }
            break;
          case 18:
            // Wrathful Joker
            if(this.isSuit(card, SPADES)) {
              this.mult = bigAdd(3, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 3);
            }
            break;
          case 19:
            // Gluttonous Joker
            if(this.isSuit(card, CLUBS)) {
              this.mult = bigAdd(3, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 3);
            }
            break;
          case 32:
            // Scary Face
            if(isFace) {
              this.chips += 30;
              if(this.bd) this.breakdownPlusChips([card, joker], 30);
            }
            break;
          case 38:
            // Even Steven
            if(card[RANK] % 2 === 0 && card[RANK] <= _10) {
              this.mult = bigAdd(4, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 4);
            }
            break;
          case 39:
            // Odd Todd
            if((card[RANK] % 2 === 1 && card[RANK] <= _9) || card[RANK] === ACE) {
              this.chips += 31;
              if(this.bd) this.breakdownPlusChips([card, joker], 31);
            }
            break;
          case 40:
            // Wee Joker
            if(card[RANK] === _2) {
              this.chips += 8;
              if(this.bd) this.breakdownPlusChips([card, joker], 8);
            }
            break;
          case 51:
            // Fibonacci
            if(card[RANK] === ACE || card[RANK] === _8 || card[RANK] === _5 || card[RANK] === _3 || card[RANK] === _2) {
              this.mult = bigAdd(8, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 8);
            }
            break;
          case 63:
            // Scholar
            if(card[RANK] === ACE) {
              this.chips += 20;
              if(this.bd) this.breakdownPlusChips([card, joker], 20);
              this.mult = bigAdd(4, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 4);
            }
            break;
          case 76:
            // The Idol
            if(this.isSuit(card, Math.abs(joker[VALUE]) % 4) && card[RANK] === Math.floor(Math.abs(joker[VALUE]) / 4) % 13) {
              this.mult = bigTimes(2, this.mult);
              if(this.bd) this.breakdownTimesMult([card, joker], 2);
            }
            break;
          case 80:
            // Bloodstone
            if(this.isSuit(card, HEARTS)) {
              switch(this.randomMode) {
                case 0:
                  this.mult = bigTimes(1.5, this.mult);
                  if(this.bd) this.breakdownTimesMult([card, joker], 1.5);
                  break;
                case 1:
                  if(this.chanceMultiplier >= 2) {
                    this.mult = bigTimes(1.5, this.mult);
                    if(this.bd) this.breakdownTimesMult([card, joker], 1.5);
                  }
                  else if(this.bd) {
                    this.breakdown.push({
                      cards: [card, joker],
                      description: `${probc}${uiText('{a} in {b}', { a: 1 * this.chanceMultiplier, b: 2 })}${endc} ${prodc}1.5${endc}`,
                      chips: this.chips,
                      mult: this.mult
                    });
                  }
                  break;
                case 2:
                  if(Math.random() < 1/2 * this.chanceMultiplier) {
                    this.mult = bigTimes(1.5, this.mult);
                    if(this.bd) this.breakdownTimesMult([card, joker], 1.5);
                  }
                  break;
              }
            }
            break;
          case 81:
            // Arrowhead
            if(this.isSuit(card, SPADES)) {
              this.chips += 50;
              if(this.bd) this.breakdownPlusChips([card, joker], 50);
            }
            break;
          case 82:
            // Onyx Agate
            if(this.isSuit(card, CLUBS)) {
              this.mult = bigAdd(7, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 7);
            }
            break;
          case 84:
            // Triboulet
            if(card[RANK] === KING || card[RANK] === QUEEN) {
              this.mult = bigTimes(2, this.mult);
              if(this.bd) this.breakdownTimesMult([card, joker], 2);
            }
            break;
          case 110:
            // Hiker
            card[EXTRA_EXTRA_CHIPS] += 5;
            if(this.bd) {
              this.breakdown.push({
                cards: [card, joker],
                description: `${uiText('gain')} ${chipc}+5${endc} ${uiText('Chips')}`,
                chips: this.chips,
                mult: this.mult
              });
            }
            break;
          case 132:
            // Photograph
            if(isFace && (this.jokersExtraValue[j] === card || this.jokersExtraValue[j] === 0)) {
              this.jokersExtraValue[j] = card;
              this.mult = bigTimes(2, this.mult);
              if(this.bd) this.breakdownTimesMult([card, joker], 2);
            }
            break;
          case 145:
            // Lucky Cat
            this.jokersExtraValue[j] += luckyTriggers;
            break;
          case 35:
            // Golden Ticket
            if(enhancement === GOLD) {
              this.dollars += 4;
            }
            break;
          case 41:
            // Business Card
            if(isFace && this.rollChance(2)) {
              this.dollars += 2;
            }
            break;
          case 79:
            // Rough Gem
            if(this.isSuit(card, DIAMONDS)) {
              this.dollars += 1;
            }
            break;
          case 156:
            // Smiley Face
            if(isFace) {
              this.mult = bigAdd(5, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 5);
            }
            break;
          case 157:
            // Ancient Joker
            if(this.isSuit(card, Math.abs(joker[VALUE]) % 4)) {
              this.mult = bigTimes(1.5, this.mult);
              if(this.bd) this.breakdownTimesMult([card, joker], 1.5);
            }
            break;
          case 158:
            // Walkie Talkie
            if(card[RANK] === _4 || card[RANK] === _10) {
              this.chips += 10;
              if(this.bd) this.breakdownPlusChips([card, joker], 10);
              this.mult = bigAdd(4, this.mult);
              if(this.bd) this.breakdownPlusMult([card, joker], 4);
            }
            break;
        }
      }
    }
    else if(isFace) {
      for(let j = 0; j < this.jokers.length; j++) {
        const joker = this.jokers[j];
        if(joker[JOKER_DISABLED]) continue;
        switch(joker[JOKER]) {
          case 32:
            // Scary Face
            this.chips += 30;
            if(this.bd) this.breakdownPlusChips([card, joker], 30);
            break;
          case 41:
            // Business Card
            if(this.rollChance(2)) {
              this.dollars += 2;
            }
            break;
          case 110:
            // Hiker
            card[EXTRA_EXTRA_CHIPS] += 5;
            if(this.bd) {
              this.breakdown.push({
                cards: [card, joker],
                description: `${uiText('gain')} ${chipc}+5${endc} ${uiText('Chips')}`,
                chips: this.chips,
                mult: this.mult
              });
            }
            break;
          case 132:
            // Photograph
            if(this.jokersExtraValue[j] === card || this.jokersExtraValue[j] === 0) {
              this.jokersExtraValue[j] = card;
              this.mult = bigTimes(2, this.mult);
              if(this.bd) this.breakdownTimesMult([card, joker], 2);
            }
            break;
          case 156:
            // Smiley Face
            this.mult = bigAdd(5, this.mult);
            if(this.bd) this.breakdownPlusMult([card, joker], 5);
            break;
        }
      }
    }
    else {
      for(let j = 0; j < this.jokers.length; j++) {
        const joker = this.jokers[j];
        if(joker[JOKER_DISABLED]) continue;
        switch(joker[JOKER]) {
          case 110:
            // Hiker
            card[EXTRA_EXTRA_CHIPS] += 5;
            if(this.bd) {
              this.breakdown.push({
                cards: [card, joker],
                description: `${uiText('gain')} ${chipc}+5${endc} ${uiText('Chips')}`,
                chips: this.chips,
                mult: this.mult
              });
            }
            break;
        }
      }
    }

    // retriggers
    if(!retrigger) {
      if(card[SEAL] === RED_SEAL) {
        if(this.bd) {
          this.breakdown.push({
            cards: [card],
            description: uiText('Retrigger'),
            chips: this.chips,
            mult: this.mult,
            retrigger: true
          });
        }

        this.triggerCard(card, true);
      }

      for(let j = 0; j < this.jokers.length; j++) {
        const joker = this.jokers[j];
        if(joker[JOKER_DISABLED]) continue;
        switch(joker[JOKER]) {
          case 13:
            // Sock and Buskin
            if(isFace) {
              if(this.bd) {
                this.breakdown.push({
                  cards: [card, joker],
                  description: uiText('Retrigger'),
                  chips: this.chips,
                  mult: this.mult,
                  retrigger: true
                });
              }

              this.triggerCard(card, true);
            }
            break;
          case 25:
            // Hack
            if(notStone && card[RANK] <= _5) {
              if(this.bd) {
                this.breakdown.push({
                  cards: [card, joker],
                  description: uiText('Retrigger'),
                  chips: this.chips,
                  mult: this.mult,
                  retrigger: true
                });
              }

              this.triggerCard(card, true);
            }
            break;
          case 69:
            // Hanging Chad
            if(card === this.firstScoringCard) {
              if(this.bd) {
                this.breakdown.push({
                  cards: [card, joker],
                  description: uiText('Retrigger'),
                  chips: this.chips,
                  mult: this.mult,
                  retrigger: true
                });
                this.breakdown.push({
                  cards: [card, joker],
                  description: uiText('Retrigger'),
                  chips: this.chips,
                  mult: this.mult,
                  retrigger: true
                });
              }

              this.triggerCard(card, true);
              this.triggerCard(card, true);
            }
            break;
          case 74:
            // Dusk
            if(joker[VALUE] !== 0) {
              if(this.bd) {
                this.breakdown.push({
                  cards: [card, joker],
                  description: uiText('Retrigger'),
                  chips: this.chips,
                  mult: this.mult,
                  retrigger: true
                });
              }

              this.triggerCard(card, true);
            }
            break;
          case 153:
            // Seltzer
            if(this.bd) {
              this.breakdown.push({
                cards: [card, joker],
                description: uiText('Retrigger'),
                chips: this.chips,
                mult: this.mult,
                retrigger: true
              });
            }

            this.triggerCard(card, true);
            break;
        }
      }
    }
  }

  triggerCardInHand(card, retrigger = false) {
    if(card[CARD_DISABLED]) return;

    // apply steel cards
    if(card[ENHANCEMENT] === STEEL && !card[CARD_DISABLED]) {
      this.compiledInHandPlusMult = bigTimes(1.5, this.compiledInHandPlusMult);
      this.compiledInHandTimesMult = bigTimes(1.5, this.compiledInHandTimesMult);

      if(this.bd) {
        this.inHandBreakdown.push({
          cards: [card],
          description: `${prodc}1.5${endc} ${uiText('Mult')}`,
          chips: this.compiledInHandTimesMult,
          mult: this.compiledInHandPlusMult
        });
      }
    }

    for(let j = 0; j < this.jokers.length; j++) {
      const joker = this.jokers[j];
      if(joker[JOKER_DISABLED]) continue;
      switch (joker[JOKER]) {
        case 28:
          // Raised Fist
          if(card === this.compiledValues[j] && card[ENHANCEMENT] !== STONE) {
            this.compiledInHandPlusMult = bigAdd(2 * (card[RANK] === ACE ? 11 : Math.min(10, card[RANK] + 2)), this.compiledInHandPlusMult);

            if(this.bd) {
              this.inHandBreakdown.push({
                cards: [card, joker],
                description: `${multc}+${2 * (card[RANK] === ACE ? 11 : Math.min(10, card[RANK] + 2))}${endc} ${uiText('Mult')}`,
                chips: this.compiledInHandTimesMult,
                mult: this.compiledInHandPlusMult
              });
            }
          }
          break;
        case 62:
          // Shoot the Moon
          if(card[RANK] === QUEEN && card[ENHANCEMENT] !== STONE) {
            this.compiledInHandPlusMult = bigAdd(13, this.compiledInHandPlusMult);

            if(this.bd) {
              this.inHandBreakdown.push({
                cards: [card, joker],
                description: `${multc}+13${endc} ${uiText('Mult')}`,
                chips: this.compiledInHandTimesMult,
                mult: this.compiledInHandPlusMult
              });
            }
          }
          break;
        case 126:
          // Baron
          if(card[RANK] === KING && card[ENHANCEMENT] !== STONE) {
            this.compiledInHandPlusMult = bigTimes(1.5, this.compiledInHandPlusMult);
            this.compiledInHandTimesMult = bigTimes(1.5, this.compiledInHandTimesMult);

            if(this.bd) {
              this.inHandBreakdown.push({
                cards: [card, joker],
                description: `${prodc}1.5${endc} ${uiText('Mult')}`,
                chips: this.compiledInHandTimesMult,
                mult: this.compiledInHandPlusMult
              });
            }
          }
          break;
      }
    }

    // retriggers
    if(!retrigger) {
      if(card[SEAL] === RED_SEAL) {
        if(this.bd) {
          this.inHandBreakdown.push({
            cards: [card],
            description: uiText('Retrigger'),
            chips: this.compiledInHandTimesMult,
            mult: this.compiledInHandPlusMult,
            retrigger: true
          });
        }

        this.triggerCardInHand(card, true);
      }

      for(let j = 0; j < this.jokers.length; j++) {
        const joker = this.jokers[j];
        if(joker[JOKER_DISABLED]) continue;
        switch(joker[JOKER]) {
          case 14:
            if(this.bd) {
              this.inHandBreakdown.push({
                cards: [card, joker],
                description: uiText('Retrigger'),
                chips: this.compiledInHandTimesMult,
                mult: this.compiledInHandPlusMult,
                retrigger: true
              });
            }

            this.triggerCardInHand(card, true);
            break;
        }
      }
    }
  }

  // every card whose rank is part of the straight scores, including duplicates
  findStraight(cards) {
    const ranks = [];
    for(let c = 0; c < cards.length; c++) {
      (ranks[cards[c][RANK]] ||= []).push(cards[c]);
    }

    const needed = this.FourFingers ? 4 : 5;
    let straight = [];
    let length = 0;
    let found = false;
    let skipped = false;

    // the Ace is both below 2 and above King
    for(let i = 0; i < 14; i++) {
      const rank = ranks[i === 0 ? ACE : i - 1];
      if(rank) {
        length++;
        skipped = false;
        straight.push(...rank);
      }
      else if(this.Shortcut && !skipped && i !== 13) {
        skipped = true;
      }
      else {
        if(found) break;
        length = 0;
        skipped = false;
        straight = [];
      }
      if(length >= needed) found = true;
    }

    return found ? straight : false;
  }

  getTypeOfHand() {
    // ES2019 apparently mandates stable sort
    const sortedCards = this.cards.filter(a => a[ENHANCEMENT] !== STONE).sort((a, b) => b[RANK] - a[RANK]);

    let flush = [];

    let straight = false;

    if(sortedCards.length >= (this.FourFingers ? 4 : 5)) {
      straight = this.findStraight(sortedCards);

      let flushes = [
        [],[],[],[]
      ];

      for(let c = 0; c < this.cards.length; c++) {
        const card = this.cards[c];
        for(let i = 0; i < 4; i++) {
          if(card[ENHANCEMENT] !== STONE && ((card[ENHANCEMENT] === WILD && !card[CARD_DISABLED]) || (this.SmearedJoker ? card[SUIT] % 2 === i % 2 : card[SUIT] === i))) {
            flushes[i].push(card);
          }
        }
      }

      // the game takes the first suit that makes a flush, not the longest one
      flush = [SPADES, HEARTS, CLUBS, DIAMONDS].map(suit => flushes[suit]).find(cards => cards.length >= (this.FourFingers ? 4 : 5)) || [];
    }

    if(flush.length < (this.FourFingers ? 4 : 5)) flush = false;

    if(flush) {
      this.hasFlush = true;
    }

    if(straight) {
      this.hasStraight = true;
    }

    if(sortedCards.length >= 4 && (
      sortedCards[0][RANK] === sortedCards[3][RANK] ||
      (sortedCards.length >= 5 && sortedCards[1][RANK] === sortedCards[4][RANK])
    )) {
      this.hasPair = true;
      this.hasThreeOfAKind = true;
      this.hasFourOfAKind = true;
    }
    else if(sortedCards.length >= 3 && (
        (sortedCards[0][RANK] === sortedCards[1][RANK] && sortedCards[1][RANK] === sortedCards[2][RANK]) ||
        (sortedCards.length >= 4 && (
          (sortedCards[1][RANK] === sortedCards[2][RANK] && sortedCards[2][RANK] === sortedCards[3][RANK]) ||
          (sortedCards.length >= 5 && sortedCards[2][RANK] === sortedCards[3][RANK] && sortedCards[3][RANK] === sortedCards[4][RANK])
        )))) {
      this.hasPair = true;
      this.hasThreeOfAKind = true;
    }
    else if(sortedCards.length >= 2 &&
      (sortedCards[0][RANK] === sortedCards[1][RANK] ||
      (sortedCards.length >= 3 &&
        (sortedCards[1][RANK] === sortedCards[2][RANK] ||
        (sortedCards.length >= 4 &&
          (sortedCards[2][RANK] === sortedCards[3][RANK] ||
          (sortedCards.length >= 5 && sortedCards[3][RANK] === sortedCards[4][RANK])
        )))))) {
      this.hasPair = true;
    }

    if(sortedCards.length >= 4 && !this.hasFourOfAKind) {
      if(sortedCards[0][RANK] === sortedCards[1][RANK]) {
        if(sortedCards[2][RANK] === sortedCards[3][RANK]) {
          this.hasTwoPair = true;
        }
        if(sortedCards.length >= 5 && sortedCards[3][RANK] === sortedCards[4][RANK]) {
          this.hasTwoPair = true;
        }
      }
      if(sortedCards.length >= 5 && sortedCards[1][RANK] === sortedCards[2][RANK] && sortedCards[3][RANK] === sortedCards[4][RANK]) {
        this.hasTwoPair = true;
      }
    }

    // flush five
    if(flush && sortedCards.length === 5 && sortedCards[0][RANK] === sortedCards[4][RANK]) {
      return [FLUSH_FIVE, this.cards];
    }

    // flush house
    if(flush && sortedCards.length === 5 && sortedCards[0][RANK] === sortedCards[1][RANK] && sortedCards[3][RANK] === sortedCards[4][RANK] && (sortedCards[1][RANK] === sortedCards[2][RANK] || sortedCards[2][RANK] === sortedCards[3][RANK])) {
      return [FLUSH_HOUSE, this.cards];
    }

    // five of a kind
    if(sortedCards.length === 5 && sortedCards[0][RANK] === sortedCards[4][RANK]) {
      return [FIVE_OF_A_KIND, this.cards];
    }

    // straight flush
    if(straight && flush) {
      return [STRAIGHT_FLUSH, [...new Set([...straight, ...flush])]];
    }

    // four of a kind
    if(sortedCards.length >= 4) {
      if(sortedCards[0][RANK] === sortedCards[3][RANK]) {
        return [FOUR_OF_A_KIND, [
          sortedCards[0],
          sortedCards[1],
          sortedCards[2],
          sortedCards[3]
        ]];
      }
      if(sortedCards.length >= 5 && sortedCards[1][RANK] === sortedCards[4][RANK]) {
        return [FOUR_OF_A_KIND, [
          sortedCards[1],
          sortedCards[2],
          sortedCards[3],
          sortedCards[4]
        ]];
      }
    }

    // full house
    if(sortedCards.length === 5 && sortedCards[0][RANK] === sortedCards[1][RANK] && sortedCards[3][RANK] === sortedCards[4][RANK] && (sortedCards[1][RANK] === sortedCards[2][RANK] || sortedCards[2][RANK] === sortedCards[3][RANK])) {
      return [FULL_HOUSE, this.cards];
    }

    // flush
    if(flush) {
      return [FLUSH, flush];
    }

    // straight
    if(straight) {
      return [STRAIGHT, straight];
    }

    // three of a kind
    if(sortedCards.length >= 3) {
      if(sortedCards[0][RANK] === sortedCards[1][RANK] && sortedCards[1][RANK] === sortedCards[2][RANK]) {
        return [THREE_OF_A_KIND, [sortedCards[0], sortedCards[1], sortedCards[2]]];
      }
      if(sortedCards.length >= 4) {
        if(sortedCards[1][RANK] === sortedCards[2][RANK] && sortedCards[2][RANK] === sortedCards[3][RANK]) {
          return [THREE_OF_A_KIND, [sortedCards[1], sortedCards[2], sortedCards[3]]];
        }
        if(sortedCards.length >= 5 && sortedCards[2][RANK] === sortedCards[3][RANK] && sortedCards[3][RANK] === sortedCards[4][RANK]) {
          return [THREE_OF_A_KIND, [sortedCards[2], sortedCards[3], sortedCards[4]]];
        }
      }
    }

    // two pair
    if(sortedCards.length >= 4) {
      if(sortedCards[0][RANK] === sortedCards[1][RANK]) {
        if(sortedCards[2][RANK] === sortedCards[3][RANK]) {
          return [TWO_PAIR, [sortedCards[0], sortedCards[1], sortedCards[2], sortedCards[3]]];
        }
        if(sortedCards.length >= 5 && sortedCards[3][RANK] === sortedCards[4][RANK]) {
          return [TWO_PAIR, [sortedCards[0], sortedCards[1], sortedCards[3], sortedCards[4]]];
        }
      }
      if(sortedCards.length >= 5 && sortedCards[1][RANK] === sortedCards[2][RANK] && sortedCards[3][RANK] === sortedCards[4][RANK]) {
        return [TWO_PAIR, [sortedCards[1], sortedCards[2], sortedCards[3], sortedCards[4]]];
      }
    }

    // pair
    if(sortedCards.length >= 2) {
      if(sortedCards[0][RANK] === sortedCards[1][RANK]) {
        return [PAIR, [sortedCards[0], sortedCards[1]]];
      }
      if(sortedCards.length >= 3) {
        if(sortedCards[1][RANK] === sortedCards[2][RANK]) {
          return [PAIR, [sortedCards[1], sortedCards[2]]];
        }
        if(sortedCards.length >= 4) {
          if(sortedCards[2][RANK] === sortedCards[3][RANK]) {
            return [PAIR, [sortedCards[2], sortedCards[3]]];
          }
          if(sortedCards.length >= 5 && sortedCards[3][RANK] === sortedCards[4][RANK]) {
            return [PAIR, [sortedCards[3], sortedCards[4]]];
          }
        }
      }
    }

    // none
    if(sortedCards.length === 0) {
      return [HIGH_CARD, []];
    }

    // high-card
    return [HIGH_CARD, [sortedCards[0]]];
  }

  // knowledge of joker order and cards-played (not their order)
  compileCards() {
    this.hasPair = false;
    this.hasTwoPair = false;
    this.hasThreeOfAKind = false;
    this.hasFourOfAKind = false;
    this.hasStraight = false;
    this.hasFlush = false;

    this.compiledChips = 0;

    this.compiledInHandPlusMult = [0, 0];
    this.compiledInHandTimesMult = [1, 0];

    if(this.actualCardsInHand === null) {
      this.actualCardsInHand = this.cardsInHand.slice();
    }
    // a copy, because DNA adds a card
    this.cardsInHand = this.actualCardsInHand.slice();

    this.lowestCard = false;

    this.inHandBreakdown = [];

    // get hand type
    [this.typeOfHand, this.involvedCards] = this.getTypeOfHand();

    if(this.Splash) {
      this.involvedCards = this.cards;
    }

    this.compileBeforeScoring();

    // resolve jokers that require knowledge of hand
    for(let j = 0; j < this.jokers.length; j++) {
      const joker = this.jokers[j];
      if(joker[JOKER_DISABLED]) continue;

      const oldCompiledValue = this.compiledValues[j];
      this.compiledValues[j] = 0;

      switch(joker[JOKER]) {
        case 27:
          // Steel Joker
          this.compiledValues[j] = 1 + joker[VALUE] * 0.2;
          break;
        case 28:
          // Raised Fist
          // find lowest card
          let lowest = 100;
          let lowestCards = [];
          for(let c = 0; c < this.cardsInHand.length; c++) {
            const card = this.cardsInHand[c];
            if(card[ENHANCEMENT] !== STONE) {
              if(lowest > card[RANK]) {
                lowest = card[RANK];
                lowestCards = [card];
              }
              else if(lowest === card[RANK]) {
                lowestCards.push(card);
              }
            }
          }

          if(lowestCards.length > 0) {
            this.compiledValues[j] = lowestCards[lowestCards.length - 1];
          }
          break;
        case 31:
          // Glass Joker
          this.compiledValues[j] = 1 + joker[VALUE] * 0.75;
          break;
        case 44:
          // Seeing Double
          let club = false;
          let nonClub = false;
          let wildC = 0;
          for(let c = 0; c < this.scoringCards.length; c++) {
            const card = this.scoringCards[c];
            if(card[CARD_DISABLED] || card[SCORED_ENHANCEMENT] === STONE) continue;
            if(card[SCORED_ENHANCEMENT] === WILD) {
              wildC++;
              continue;
            }
            // with Smeared Joker a black card is both a Club and a Spade
            if(this.isSuit(card, CLUBS)) club = true;
            if(card[SUIT] !== CLUBS || this.SmearedJoker) nonClub = true;
          }
          for(let i = 0; i < wildC; i++) {
            if(!club) club = true;
            else nonClub = true;
          }

          if(club && nonClub) {
            this.compiledValues[j] = true;
          }
          break;
        case 60:
          // Flower Pot
          const suitCounts = [0, 0, 0, 0];
          let wild = 0;
          for(let c = 0; c < this.scoringCards.length; c++) {
            const card = this.scoringCards[c];
            if(card[SCORED_ENHANCEMENT] === STONE) continue;
            if(card[SCORED_ENHANCEMENT] === WILD) {
              if(!card[CARD_DISABLED]) wild++;
            }
            else {
              // debuffed cards do count here, the same as in the game
              suitCounts[card[SUIT]]++;
            }
          }
          let suitsFound = wild;
          if(this.SmearedJoker) {
            suitsFound += Math.min(2, suitCounts[HEARTS] + suitCounts[DIAMONDS]) + Math.min(2, suitCounts[CLUBS] + suitCounts[SPADES]);
          }
          else {
            suitsFound += suitCounts.filter(count => count > 0).length;
          }
          if(suitsFound >= 4) {
            this.compiledValues[j] = true;
          }
          break;
        case 61:
          // Ride the Bus
          if(!this.busSawFace[j]) {
            this.compiledValues[j] = joker[VALUE] + 1;
          }
          break;
        case 102:
          // Blackboard
          let allBlack = true;
          for(let c = 0; c < this.cardsInHand.length; c++) {
            if(this.cardsInHand[c][ENHANCEMENT] === STONE || ((this.cardsInHand[c][ENHANCEMENT] !== WILD || this.cardsInHand[c][CARD_DISABLED]) && (this.cardsInHand[c][SUIT] === HEARTS || this.cardsInHand[c][SUIT] === DIAMONDS))) {
              allBlack = false;
              break;
            }
          }
          if(allBlack) {
            this.compiledValues[j] = true;
          }
          break;
        case 122:
          // Vampire
          this.compiledValues[j] = joker[VALUE] + (this.vampireGains[j] || 0);
          break;
        case 129:
          // Obelisk
          let mostPlayed = 0;
          for(let h = 0; h < this.hands.length; h++) {
            if(this.hands[h][PLAYED] > mostPlayed) {
              mostPlayed = this.hands[h][PLAYED];
            }
          }
          if(this.hands[this.typeOfHand][PLAYED] === mostPlayed) {
            this.compiledValues[j] = 1;
          }
          else {
            this.compiledValues[j] = 1 + (joker[VALUE] + 1) / 5;
          }
          break;
        default:
          this.compiledValues[j] = oldCompiledValue;
      }
    }

    // Blueprint or Brainstorm compiled value
    for(let j = 0; j < this.actualJokers.length; j++) {
      const joker = this.actualJokers[j];
      if(joker[JOKER_DISABLED]) continue;

      switch(joker[JOKER]) {
        case 30:
        case 77:
          // Blueprint
          if(this.cardCast[j] !== undefined) {
            this.compiledValues[j] = this.compiledValues[this.cardCast[j]];
          }
          break;
      }
    }

    // trigger cards-in-hand
    for(let c = 0; c < this.cardsInHand.length; c++) {
      this.triggerCardInHand(this.cardsInHand[c]);
    }

    this.compileReservedParking();
  }

  // effects that happen, in joker order, before any card scores
  compileBeforeScoring() {
    this.vampireGains = [];
    this.busSawFace = [];
    this.spaceJokers = 0;

    for(let c = 0; c < this.cards.length; c++) {
      this.cards[c][SCORED_ENHANCEMENT] = this.cards[c][ENHANCEMENT];
    }
    this.scoringCards = this.cards.filter(card => card[ENHANCEMENT] === STONE || this.involvedCards.indexOf(card) >= 0);

    for(let j = 0; j < this.jokers.length; j++) {
      const joker = this.jokers[j];
      if(joker[JOKER_DISABLED]) continue;
      // Blueprint and Brainstorm can't copy Midas Mask or the growth of Vampire
      const isCopy = this.cardCast[j] !== undefined;

      switch(joker[JOKER]) {
        case 53:
          // Space Joker
          this.spaceJokers++;
          break;
        case 61:
          // Ride the Bus, checked here as Vampire can still reveal a face under a Stone Card
          this.busSawFace[j] = this.scoringCards.some(card => this.isFace(card, card[SCORED_ENHANCEMENT]));
          break;
        case 105:
          // DNA
          if(this.cards.length === 1) {
            const copy = this.cards[0].slice();
            copy[ENHANCEMENT] = copy[SCORED_ENHANCEMENT];
            this.cardsInHand.push(copy);
          }
          break;
        case 122:
          // Vampire
          if(isCopy) break;
          this.vampireGains[j] = 0;
          for(let c = 0; c < this.scoringCards.length; c++) {
            const card = this.scoringCards[c];
            if(card[SCORED_ENHANCEMENT] > 0 && !card[CARD_DISABLED]) {
              card[SCORED_ENHANCEMENT] = 0;
              this.vampireGains[j]++;
            }
          }
          break;
        case 130:
          // Midas Mask
          if(isCopy) break;
          for(let c = 0; c < this.scoringCards.length; c++) {
            const card = this.scoringCards[c];
            if(this.isFace(card, card[SCORED_ENHANCEMENT])) {
              card[SCORED_ENHANCEMENT] = GOLD;
            }
          }
          break;
      }
    }
  }

  // Its value is a number of $5, so the exact amount is only known next to a Bull
  bootstrapsMult(value) {
    const bull = this.actualJokers.find(joker => joker[JOKER] === 147 && Math.floor(joker[VALUE] / 5) === value);
    const dollars = bull ? bull[VALUE] : value * 5;
    return 2 * Math.max(0, Math.floor((dollars + this.dollars) / 5));
  }

  // Reserved Parking only matters for the score through Bull and Bootstraps
  compileReservedParking() {
    this.parkingCards = [];

    const has = id => this.jokers.some(joker => !joker[JOKER_DISABLED] && joker[JOKER] === id);
    if(!has(136) || !(has(147) || has(89))) return;

    const count = id => this.jokers.filter(joker => !joker[JOKER_DISABLED] && joker[JOKER] === id).length;
    for(let c = 0; c < this.cardsInHand.length; c++) {
      const card = this.cardsInHand[c];
      if(!this.isFace(card, card[ENHANCEMENT])) continue;
      const notStone = card[ENHANCEMENT] !== STONE;

      this.parkingCards.push({
        chances: count(136),
        retriggers: (card[SEAL] === RED_SEAL ? 1 : 0) + count(14),
        // cards held in hand are only retriggered if they did something
        hasOtherEffect: card[ENHANCEMENT] === STEEL ||
          (notStone && card[RANK] === KING && has(126)) ||
          (notStone && card[RANK] === QUEEN && has(62)) ||
          this.jokers.some((joker, j) => !joker[JOKER_DISABLED] && joker[JOKER] === 28 && this.compiledValues[j] === card)
      });
    }
  }

  // hand level, Space Joker, The Flint, and money earned outside of played cards
  startScoring() {
    let level = this.hands[this.typeOfHand][LEVEL];
    for(let i = 0; i < this.spaceJokers; i++) {
      if(this.rollChance(4)) level++;
    }

    this.chips = handChips[this.typeOfHand][0] + handChips[this.typeOfHand][2] * (level - 1);
    this.mult = [handChips[this.typeOfHand][1] + handChips[this.typeOfHand][3] * (level - 1), 0];

    if(this.bd) {
      this.breakdown.push({
        cards: this.involvedCards,
        description: uiText(hands[this.typeOfHand].name),
        chips: this.chips,
        mult: this.mult,
        newCard: true
      });
    }

    if(this.TheFlint) {
      this.chips = Math.max(0, Math.floor(this.chips / 2 + 0.5));
      this.mult = [Math.max(1, Math.floor(this.mult[0] / 2 + 0.5)), 0];

      if(this.bd) {
        this.breakdown.push({
          cards: this.involvedCards,
          description: uiText('The Flint'),
          chips: this.chips,
          mult: this.mult
        });
      }
    }

    this.dollars = 0;
    for(let j = 0; j < this.jokers.length; j++) {
      const joker = this.jokers[j];
      // To Do List
      if(!joker[JOKER_DISABLED] && joker[JOKER] === 114 && 11 - Math.abs(joker[VALUE]) % 12 === this.typeOfHand) {
        this.dollars += 4;
      }
    }

    for(let c = 0; c < this.parkingCards.length; c++) {
      const card = this.parkingCards[c];
      let earned = 0;
      for(let i = 0; i < card.chances; i++) {
        if(this.rollChance(2)) earned++;
      }
      if(card.hasOtherEffect || earned > 0) {
        for(let i = 0; i < card.chances * card.retriggers; i++) {
          if(this.rollChance(2)) earned++;
        }
      }
      this.dollars += earned;
    }
  }

  // index of the joker whose ability this one uses, or -1 if it copies nothing
  resolveCopy(j) {
    let at = j;
    for(let i = 0; i <= this.actualJokers.length; i++) {
      const joker = this.actualJokers[at];
      if(!joker || joker[JOKER_DISABLED]) return -1;

      if(joker[JOKER] === 30) {
        // Blueprint
        at++;
      }
      else if(joker[JOKER] === 77) {
        // Brainstorm
        if(at === 0) return -1;
        at = 0;
      }
      else {
        return at;
      }
    }
    return -1;
  }

  // knowledge of joker order, not cards-played
  compileJokerOrder() {
    this.jokerRarities = [];
    this.compiledValues = [];
    this.cardCast = [];
    this.BaseballCard = [];

    this.actualJokers = this.jokers.map(a => a.slice());

    // resolve jokers that are card but not joker order agnostic
    for(let j = 0; j < this.jokers.length; j++) {
      const joker = this.jokers[j];

      this.compiledValues.push(0);
      this.jokerRarities.push(_jokerRarity[this.actualJokers[j][JOKER]]);

      if(joker[JOKER_DISABLED]) continue;

      const at = this.resolveCopy(j);
      if(at < 0) continue;
      if(at !== j) {
        joker[JOKER] = this.actualJokers[at][JOKER];
        joker[VALUE] = this.actualJokers[at][VALUE];
        this.cardCast[j] = at;
      }

      switch(joker[JOKER]) {
        case 59:
          // resolve Swashbuckler
          for(let k = 0; k < this.jokers.length; k++) {
            if(k == j){
              continue;
            }
            this.compiledValues[j] += this.jokers[k][SELL_VALUE];
          }
          break;
        case 146:
          // Baseball Card
          this.BaseballCard.push(joker);
          break;
      }
    }
  }

  // knowledge of jokers, not joker order or cards-played
  compileJokers() {
    // set standard values; probability modifier (Oops! All 6s), vampire, etc.

    // set global variables' default values
    this.actualCardsInHand = null;
    this.actualCards = [];

    this.chanceMultiplier = 1;

    this.FourFingers = false;
    this.Shortcut = false;
    this.Pareidolia = false;
    this.SmearedJoker = false;

    this.RaisedFist = false;
    this.Splash = false;

    // resolve joker global effects that are card and joker order agnostic
    for(let j = 0; j < this.jokers.length; j++) {
      const joker = this.jokers[j];
      if(joker[JOKER_DISABLED]) continue;
      switch(joker[JOKER]) {
        case 28:
          this.RaisedFist = true;
          break;
        case 36:
          this.Pareidolia = true;
          break;
        case 64:
          this.SmearedJoker = true;
          break;
        case 65:
          this.chanceMultiplier *= 2;
          break;
        case 66:
          this.FourFingers = true;
          break;
        case 106:
          this.Splash = true;
          break;
        case 123:
          this.Shortcut = true;
          break;
      }
    }
  }

  compileAll() {
    this.compileJokers();
    this.compileJokerOrder();
    this.compileCards();
  }

  // simulate what wasn't compiled
  simulate() {
    this.jokersExtraValue = [];
    this.breakdown = [];

    if(this.TheEye && this.hands[this.typeOfHand][PLAYED_THIS_ROUND]) {
      return [...normalizeBig(bigTimes(0, 1)), 0, normalizeBig(1)];
    }

    for(let j = 0; j < this.jokers.length; j++) {
      this.jokersExtraValue.push(0);
    }

    this.startScoring();
    this.chips += this.compiledChips;
    this.firstScoringCard = this.cards.find(card => card[ENHANCEMENT] === STONE || this.involvedCards.indexOf(card) >= 0);

    // score cards
    for(let c = 0; c < this.cards.length; c++) {
      const card = this.cards[c];
      card[EXTRA_EXTRA_CHIPS] = 0;

      if(card[ENHANCEMENT] === STONE || this.involvedCards.indexOf(card) >= 0) {

        if(this.bd) {
          this.breakdown.push({
            cards: [card],
            description: card[ENHANCEMENT] === STONE ? uiText('Stone') : uiText('{rank} of {suit}', {
              rank: uiText(rankNames[card[RANK]]),
              suit: card[ENHANCEMENT] === WILD ? uiText('Wild') : suitText(card[SUIT])
            }),
            chips: this.chips,
            mult: this.mult,
            newCard: true
          });
        }

        this.triggerCard(card);
      }
    }

    // score cards-in-hand
    if(this.bd) {
      for(let l = 0; l < this.inHandBreakdown.length; l++) {
        this.inHandBreakdown[l].mult = bigBigAdd(bigBigTimes(this.inHandBreakdown[l].chips, this.mult), this.inHandBreakdown[l].mult);
        this.inHandBreakdown[l].chips = this.chips;
      }
      this.breakdown.push(...this.inHandBreakdown);
    }

    this.mult = bigBigTimes(this.compiledInHandTimesMult, this.mult);
    this.mult = bigBigAdd(this.compiledInHandPlusMult, this.mult);

    // score jokers
    for(let j = 0; j < this.jokers.length; j++) {
      this.triggerJoker(this.jokers[j], j);

      if(this.BaseballCard.length && this.jokerRarities[j] === 2) {
        for(let i = 0; i < this.BaseballCard.length; i++) {
          this.mult = bigTimes(1.5, this.mult);
          if(this.bd) this.breakdownTimesMult([this.jokers[j], this.BaseballCard[i]], 1.5);
        }
      }
    }

    // Observatory
    if(this.Observatory) {
      const ObservatoryScore = this.hands[this.typeOfHand][PLANETS];
      this.mult = bigTimes(1.5 ** ObservatoryScore, this.mult);
      if(this.bd) {
        this.breakdown.push({
          cards: [],
          description: `${uiText('Observatory')}: ${prodc}${1.5 ** ObservatoryScore}${endc} ${uiText('Mult')}`,
          chips: this.chips,
          mult: this.mult
        });
      }
    }

    if(this.PlasmaDeck) {
      this.mult = bigAdd(this.chips, this.mult);
      this.mult = bigTimes(0.5, this.mult);

      if(this.mult[1] === 0) {
        this.mult[0] = Math.floor(this.mult[0]);
      }

      if(this.bd) {
        this.breakdown.push({
          cards: [],
          description: uiText('Plasma Deck'),
          chips: normalizeBig(this.mult),//this.mult[0] * (10 ** this.mult[1]),
          mult: this.mult
        });
      }

      return [...normalizeBig(bigBigTimes(this.mult, this.mult)), this.mult[0] * (10 ** this.mult[1]), normalizeBig(this.mult)];
    }

    return [...normalizeBig(bigTimes(this.chips, this.mult)), this.chips, normalizeBig(this.mult)];
  }

  simulateBestHand() {
    this.randomMode = 0;
    return this.simulate();
  }

  simulateWorstHand() {
    this.randomMode = 1;
    return this.simulate();
  }

  simulateRandomHand() {
    this.randomMode = 2;
    return this.simulate();
  }
};
