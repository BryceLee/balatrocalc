// Hand-written content for /jokers/<slug>/, second half. See content-a.mjs for the format.
export default [
  {
    slug: 'lucky-cat', name: 'Lucky Cat',
    title: 'Lucky Cat in Balatro: How Often Lucky Cards Really Trigger',
    meta: 'Lucky Cat gains X0.25 Mult per successful Lucky trigger. Work out the real rate with and without retriggers, and test it live.',
    h1: 'Lucky Cat: about one step for every four Lucky cards',
    answer: 'Each time a Lucky card succeeds, Lucky Cat gains X0.25 Mult for good. One Lucky card succeeds about 25% of the time it scores: 1 in 5 for the +20 Mult, 1 in 15 for the $20.',
    question: 'How wide is the gap between a lucky and an unlucky hand?',
    intro: 'Two Lucky queens with a Lucky Cat that has already grown four steps (X2). The range shows nothing hitting versus everything hitting.',
    setup: { play: 'QH/lucky QS/lucky', jokers: [['Lucky Cat', 4]] },
    stepper: { joker: 'Lucky Cat', max: 60 },
    cases: [
      { label: 'Two Lucky queens', note: 'The low end is what you can rely on. Never plan to clear a blind with the high end.' },
      { label: 'Fresh from the shop', jokers: [['Lucky Cat', 0]], note: 'X1 at worst. It is not a scoring Joker on the day you buy it.' },
      { label: 'Twelve steps later', jokers: [['Lucky Cat', 12]], note: 'X4 even when both cards miss.' },
    ],
    sections: [
      ['The rate you should expect', [
        'The two rolls are separate, and hitting both still counts as one trigger. The chance of at least one is 1 − (4/5 × 14/15), or 25.3%. Two Lucky cards per hand give you a step about every two hands. With Oops! All 6s it rises to 48%.',
        'Retriggers roll again. A Lucky card in front of Hanging Chad rolls three times and gives 0.76 steps per hand on average.',
      ]],
      ['Getting started', [
        'Lucky Cat is only offered once a Lucky card is in your deck. The Magician makes two. Since cards that hit also pay $20 now and then, this build pays for its own rerolls.',
      ]],
      ['Placement', [
        'The step is added while cards score, before Lucky Cat applies its Mult, so a hit helps the same hand. Keep the Joker to the right of your +Mult.',
      ]],
    ],
    related: [['hanging-chad', 'three rolls on the first card'], ['vampire', 'eats Lucky cards, so do not combine them'], ['glass-joker', 'a similar gamble with worse downside and better cards']],
  },
  {
    slug: 'the-idol', name: 'The Idol', deck: true,
    title: 'The Idol in Balatro: X2 per Copy of One Exact Card',
    meta: 'The Idol gives X2 Mult for each played copy of a specific rank and suit that changes every round. See how to make it reliable.',
    h1: 'The Idol: build a deck where any answer is right',
    answer: 'Each played card that matches both the shown rank and the shown suit gives X2 Mult when it scores. The target is redrawn every round from the cards in your deck.',
    question: 'What does matching the card exactly change?',
    intro: 'This round’s target is the king of hearts. All examples play kings.',
    setup: { play: 'KH KH KH', jokers: [['The Idol', 'KH']] },
    cases: [
      { label: 'One of three matches', play: 'KH KS KD', note: 'A normal deck: one X2.' },
      { label: 'All three match', note: 'After copying the card: X8 with the same poker hand.' },
      { label: 'Flush Five of the target', play: 'KH KH KH KH KH', note: 'X32 on the best base hand in the game.' },
      { label: 'A Wild king of spades', play: 'KH KS/wild KD', note: 'Wild counts as hearts, so it matches too.' },
    ],
    sections: [
      ['You choose the target by choosing the deck', [
        'The game picks a random card from your full deck, Stone cards excluded. If 20 of your 40 cards are the king of hearts, the target is the king of hearts half the time. That is the reason to stack copies: they score better and they make the Joker point at them.',
      ]],
      ['Tools that get you there', [
        'Death turns one card into another, Cryptid adds two copies, DNA adds one per round, and The Hanged Man removes what does not fit. Ouija makes your whole hand one rank but costs a hand size. Sigil does the same for suit.',
      ]],
      ['Before the deck is ready', [
        'In a 52-card deck you will hold the target in a minority of hands. Treat The Idol as an X2 that sometimes works and do not build a plan on it until at least a quarter of your deck is one card.',
      ]],
    ],
    related: [['triboulet', 'the same X2 without the exact card'], ['bloodstone', 'one condition instead of two'], ['blueprint', 'a second X2 on every match']],
  },
  {
    slug: 'bloodstone', name: 'Bloodstone',
    title: 'Bloodstone in Balatro: Average XMult, Odds and Oops! All 6s',
    meta: 'Bloodstone has a 1 in 2 chance of X1.5 per scoring Heart. See worst, best and average results, and what Oops! All 6s changes.',
    h1: 'Bloodstone: five coin flips per flush',
    answer: 'Each scoring Heart has a 1 in 2 chance to give X1.5 Mult. On average one Heart is worth X1.25, so a five-card flush averages about X3.05.',
    question: 'How far apart are the best and worst flush?',
    intro: 'A flush of hearts at level 1. The range runs from no Heart hitting to all five.',
    setup: { play: 'AH JH 9H 6H 3H', jokers: ['Bloodstone'] },
    cases: [
      { label: 'Bloodstone alone', note: 'The top is 7.6 times the bottom. Both extremes happen about once in 32 hands.' },
      { label: 'With Oops! All 6s', jokers: ['Bloodstone', 'Oops! All 6s'], note: '1 in 2 becomes 2 in 2. Every Heart hits, and low and high are the same number.' },
      { label: 'Two Hearts in a pair', play: 'AH AH', note: 'The same Joker with two flips.' },
    ],
    sections: [
      ['Plan with three hits, not five', [
        'With five Hearts you get at least two hits 81% of the time and at least three 50% of the time. If the blind needs four hits, that is a 19% hand. Play or discard accordingly.',
      ]],
      ['Why Oops! All 6s fits so well', [
        'It turns an average of X3.05 into a certain X7.59 and removes the variance. Few cheap Jokers do as much for one specific partner. It also doubles Lucky cards, and the chance that Glass cards break.',
      ]],
      ['Wild cards and Smeared Joker', [
        'Wild cards count as Hearts, and Smeared Joker lets Diamonds count too. Bloodstone unlocks once 30 cards in your deck are Hearts. The Head debuffs all Hearts and stops the build for one round.',
      ]],
    ],
    related: [['lucky-cat', 'also likes Oops! All 6s'], ['the-idol', 'certain X2 on a stricter condition'], ['photograph', 'a guaranteed X2 for face cards']],
  },
  {
    slug: 'fibonacci', name: 'Fibonacci',
    title: 'Fibonacci in Balatro: +8 Mult per Ace, 2, 3, 5 or 8',
    meta: 'Fibonacci adds 8 Mult for each scoring Ace, 2, 3, 5 or 8. See which hands use it fully and how Hack adds to it.',
    h1: 'Fibonacci: the five ranks that are suddenly good',
    answer: 'Every scoring ace, 2, 3, 5 or 8 adds 8 Mult. A pair of any of them is +16, and a full house of them is +40.',
    question: 'What do low cards do that high cards do not?',
    intro: 'Fibonacci is the only Joker. The hand type stays a full house.',
    setup: { play: '5H 5S 5D 2H 2S', jokers: ['Fibonacci'] },
    cases: [
      { label: 'Fives full of twos', note: 'All five cards count: +40 Mult.' },
      { label: 'Kings full of queens', play: 'KH KS KD QH QS', note: 'Better Chips, no Mult at all.' },
      { label: 'Add Hack', jokers: ['Fibonacci', 'Hack'], note: 'Every 2 and 5 scores twice: +80 Mult.' },
      { label: 'Aces full of eights', play: 'AH AS AD 8H 8S', note: 'The best Chips you can get while all five still count.' },
    ],
    sections: [
      ['Straights are the trap', [
        'The five ranks never form a straight together: the longest run is ace, 2, 3, and then 4 is missing. A 2-3-4-5-6 has three of them. Flushes, full houses and two pairs are the natural homes.',
      ]],
      ['When +40 is a lot, and when it is not', [
        'In Antes 1 to 4 this is one of the strongest Uncommon Jokers. Later, +40 is added once while other decks multiply. Keep it as the Mult base: it acts while cards score, so every XMult Joker in the main pass multiplies its bonus, wherever Fibonacci sits.',
      ]],
      ['Aces do double work', [
        'An ace gives 11 Chips and counts for Fibonacci and Scholar. Aces and eights give you the same Mult as twos and fives with more Chips, but Hack only retriggers 2, 3, 4 and 5. Choose one half of the list before you start removing cards.',
      ]],
    ],
    related: [['hack', 'repeats three of the five ranks'], ['wee-joker', 'another reason to play twos'], ['sock-and-buskin', 'the opposite plan with face cards']],
  },
  {
    slug: 'hack', name: 'Hack',
    title: 'Hack in Balatro: When Retriggering 2, 3, 4 and 5 Pays Off',
    meta: 'Hack retriggers every played 2, 3, 4 and 5. See why it is weak on plain cards and strong with per-card effects.',
    h1: 'Hack: a multiplier for whatever is on the card',
    answer: 'Each played 2, 3, 4 or 5 that scores is triggered one more time. On plain cards that is worth 2 to 5 Chips each. On cards that do something, it doubles the something.',
    question: 'What does Hack need to become worth a slot?',
    intro: 'Three fives, Hack, and one change at a time.',
    setup: { play: '5H 5S 5D', jokers: ['Hack'] },
    cases: [
      { label: 'Plain fives', note: '15 extra Chips. You would not pay $6 for this.' },
      { label: 'Glass fives', play: '5H/glass 5S/glass 5D/glass', note: 'Each card gives X4 instead of X2, X64 in total.' },
      { label: 'Glass fives without Hack', play: '5H/glass 5S/glass 5D/glass', jokers: [], note: 'X8. Hack was worth another X8.' },
      { label: 'Plain fives with Fibonacci', jokers: ['Hack', 'Fibonacci'], note: '+48 Mult instead of +24.' },
    ],
    sections: [
      ['Enhance low cards on purpose', [
        'Players put Glass and Polychrome on kings and aces out of habit. With Hack the right targets are twos to fives. You also draw a deck with less competition for them, because low cards are what other Jokers ignore.',
      ]],
      ['Good and bad partners', [
        'Fibonacci (2, 3, 5), Wee Joker (2), Even Steven and Odd Todd all fire again on the repeat. Hanging Chad and Red Seals add further repeats. Baron, Photograph and Sock and Buskin want the other end of the deck.',
      ]],
      ['The cost of low cards', [
        'Fives give 5 Chips where kings give 10. Expect to be short of Chips, not Mult: hand levels, Foil and Bonus cards help more here than another Mult Joker.',
      ]],
    ],
    related: [['wee-joker', 'grows twice per scoring two'], ['fibonacci', 'doubles on 2, 3 and 5'], ['hanging-chad', 'repeats by position instead of rank']],
  },
  {
    slug: 'sock-and-buskin', name: 'Sock and Buskin',
    title: 'Sock and Buskin in Balatro: Face Card Retriggers With Photograph',
    meta: 'Sock and Buskin retriggers every played face card. Compare it with Photograph, Smiley Face and Scary Face in a live example.',
    h1: 'Sock and Buskin: face cards score twice',
    answer: 'Every scoring jack, queen and king triggers one additional time. The Joker adds no score itself; it repeats what your other cards and Jokers give per face card.',
    question: 'Which partner gains most from the second trigger?',
    intro: 'Three jacks. Sock and Buskin is always there; the partner changes.',
    setup: { play: 'JH JS JD' },
    cases: [
      { label: 'Alone', jokers: ['Sock and Buskin'], note: '30 extra Chips.' },
      { label: 'With Smiley Face', jokers: ['Sock and Buskin', 'Smiley Face'], note: '+5 Mult six times instead of three.' },
      { label: 'With Photograph', jokers: ['Sock and Buskin', 'Photograph'], note: 'Only the first jack counts, but it counts twice: X4.' },
      { label: 'With both', jokers: ['Sock and Buskin', 'Smiley Face', 'Photograph'], note: 'Smiley Face to the left of Photograph, so its Mult is doubled.' },
    ],
    sections: [
      ['Order inside a single card', [
        'When one card triggers several Jokers, they fire from left to right. Smiley Face before Photograph adds 5 and then doubles; the other way round, the doubling misses that 5. This is one of the few cases where the order of per-card Jokers matters.',
      ]],
      ['Pareidolia removes the limit', [
        'With Pareidolia all cards are face cards, so Sock and Buskin retriggers everything you play, including twos and Glass tens. That pair costs two slots and turns any deck into a face-card deck.',
      ]],
      ['Unlock', [
        'You need to play 300 face cards in total across your runs. A few runs with face-heavy flushes are enough; there is no trick to it.',
      ]],
    ],
    related: [['triboulet', 'the best possible partner'], ['photograph', 'cheap and available early'], ['mime', 'the same idea for held cards']],
  },
  {
    slug: 'bull', name: 'Bull',
    title: 'Bull in Balatro: How Many Chips Is Your Money Worth?',
    meta: 'Bull gives +2 Chips per dollar you hold. Compare it at $10, $50 and $100, and see when spending is still right.',
    h1: 'Bull: your bank balance as Chips',
    answer: 'You get 2 Chips for every dollar you have when the hand is scored. At $25 that is +50, at $100 it is +200, and there is no cap.',
    question: 'What does spending $20 cost you in score?',
    intro: 'Two kings and The Duo (X2 for a Pair). The counter is your money.',
    setup: { play: 'KH KS', jokers: [['Bull', 50], 'The Duo'] },
    stepper: { joker: 'Bull', max: 400, step: 5 },
    cases: [
      { label: 'With $10', jokers: [['Bull', 10], 'The Duo'], note: '+20 Chips. The base hand still does most of the work.' },
      { label: 'With $30', jokers: [['Bull', 30], 'The Duo'], note: 'After spending $20 of your $50.' },
      { label: 'With $50', note: 'Before spending it. The $20 was worth {d3-2} points here.' },
      { label: 'With $100', jokers: [['Bull', 100], 'The Duo'], note: '+200 Chips.' },
    ],
    sections: [
      ['Chips need Mult behind them', [
        'Bull only adds Chips, so its value is Mult times two per dollar. With 4 Mult a dollar is worth 8 points. With 400 Mult it is worth 800. That is why Bull looks poor in Ante 2 and carries runs in Ante 8. Buy it as the Chips half of a build that already has XMult.',
      ]],
      ['Spend before or after the blind?', [
        'Bull reads your money when you play, not at the end of the round. Selling a Joker or a consumable during the blind raises it at once. Money earned while cards score, from Gold Seals or Business Card, is also counted in the same hand.',
      ]],
      ['The conflict with interest', [
        'Interest stops growing at $25 without vouchers. Above that, extra money used to be dead weight; with Bull it is not. To the Moon and Bull together reward the same behaviour: stop buying things you do not need.',
      ]],
    ],
    related: [['bootstraps', 'the same money as Mult'], ['campfire', 'wants you to sell things instead of saving'], ['supernova', 'Mult that needs no money']],
  },
  {
    slug: 'bootstraps', name: 'Bootstraps',
    title: 'Bootstraps in Balatro: +2 Mult per $5 and the Rounding Trap',
    meta: 'Bootstraps gives +2 Mult for every full $5 you have. See the rounding, how it pairs with Bull, and test your own bankroll.',
    h1: 'Bootstraps: only full five-dollar steps count',
    answer: 'You get 2 Mult for each complete $5. At $24 that is +8, at $25 it is +10. The four dollars in between do nothing.',
    question: 'Bull or Bootstraps for the same $50?',
    intro: 'Two kings and $50. Bull turns it into 100 Chips, Bootstraps into 20 Mult. In the counter one step is $5.',
    setup: { play: 'KH KS', jokers: [['Bootstraps', 10]] },
    stepper: { joker: 'Bootstraps', max: 80, unit: '× $5' },
    cases: [
      { label: 'Bootstraps', note: '30 Chips × 22 Mult.' },
      { label: 'Bull', jokers: [['Bull', 50]], note: '130 Chips × 2 Mult. Early on, Mult is what a small hand lacks.' },
      { label: 'Both', jokers: [['Bootstraps', 10], ['Bull', 50]], note: 'They multiply each other. This is much more than the two added together.' },
    ],
    sections: [
      ['Check the last digit', [
        'Before you play the deciding hand, look at your money. At $49, selling a $1 consumable is worth +2 Mult. In the shop, a $4 purchase from $29 costs nothing, and the same purchase from $28 costs a step.',
      ]],
      ['Place it left', [
        'Unlike Bull, Bootstraps depends on order, because it adds Mult. Put it to the left of every XMult Joker. At $100 it is +40 Mult, the same as Fibonacci with a perfect hand, and it has no card condition.',
      ]],
      ['Unlock', [
        'You need two Polychrome Jokers at the same time. Hex gives one but destroys the others, so the usual path is the Wheel of Fortune Tarot or a Polychrome Joker from the shop.',
      ]],
    ],
    related: [['bull', 'the Chips half of the pair'], ['baseball-card', 'Bull and Bootstraps are both Uncommon'], ['cavendish', 'X3 to put on its right']],
  },
  {
    slug: 'supernova', name: 'Supernova',
    title: 'Supernova in Balatro: Mult From Repeating One Poker Hand',
    meta: 'Supernova adds the number of times you played this hand to Mult. See what 5, 15 and 30 plays are worth in real scores.',
    h1: 'Supernova: loyalty to one hand, paid in Mult',
    answer: 'Supernova adds Mult equal to how many times you have played this poker hand during the run, and the hand you are playing now is included.',
    question: 'What is a hand you have played for ten rounds worth?',
    intro: 'A pair of eights. The only difference is how many Pairs you have played before.',
    setup: { play: '8H 8S', jokers: ['Supernova'], hands: { Pair: { played: 14 } } },
    cases: [
      { label: 'First Pair of the run', hands: {}, note: '+1 Mult: the current hand counts.' },
      { label: 'Fifteenth Pair', note: '+15 Mult, as much as Gros Michel and without the risk.' },
      { label: 'Thirtieth Pair', hands: { Pair: { played: 29 } }, note: '+30 Mult.' },
      { label: 'Switching to Two Pair', play: '8H 8S 4H 4S', note: 'You have played no Two Pair yet, so you start over at +1.' },
    ],
    sections: [
      ['It remembers what you did before buying it', [
        'The count belongs to the run, not to the Joker. If you have been playing Pairs since Ante 1 and Supernova appears in Ante 4, it arrives with everything already counted. Open Run Info to see the number before you buy.',
      ]],
      ['Which hands suit it', [
        'Hands you can play every time: High Card, Pair and Two Pair. A Flush deck plays perhaps two flushes a round. A Pair deck can play four, and also use weak hands to raise the count when the blind is already safe.',
      ]],
      ['Bosses to respect', [
        'The Eye allows each hand type once and The Mouth allows only one type per round. The Eye is the dangerous one, as it forces you onto hands that Supernova has not counted.',
      ]],
    ],
    related: [['card-sharp', 'also pays for repeating a hand'], ['obelisk', 'pays for the exact opposite'], ['constellation', 'Planets for the same hand add up as well']],
  },
  {
    slug: 'joker-stencil', name: 'Joker Stencil',
    title: 'Joker Stencil in Balatro: Do Empty Slots Beat Real Jokers?',
    meta: 'Joker Stencil gives X1 Mult per empty Joker slot and counts itself. Compare X5 alone with full rows in a live example.',
    h1: 'Joker Stencil: X5 alone, and every purchase lowers it',
    answer: 'You get X1 for each empty Joker slot, and Stencil’s own slot counts as empty. With five slots it is X5 alone, X4 with one other Joker and X1 in a full row.',
    question: 'Is another Joker worth giving up X1?',
    intro: 'A pair of nines and five Joker slots. Each example fills one more slot.',
    setup: { play: '9H 9S' },
    cases: [
      { label: 'Stencil alone', jokers: [['Joker Stencil', 4]], note: 'X5 on 2 Mult.' },
      { label: 'Plus Jolly Joker', jokers: ['Jolly Joker', ['Joker Stencil', 3]], note: 'Down to X4, but on 10 Mult. Four times better.' },
      { label: 'Plus Gros Michel', jokers: ['Jolly Joker', 'Gros Michel', ['Joker Stencil', 2]], note: 'X3 on 25 Mult. Still going up.' },
      { label: 'Plus Greedy Joker', jokers: ['Jolly Joker', 'Gros Michel', 'Greedy Joker', ['Joker Stencil', 1]], note: 'No Diamonds here, so the third Joker adds nothing and costs you X1.' },
    ],
    sections: [
      ['A quick test before each purchase', [
        'Going from X4 to X3 loses 25%. Going from X3 to X2 loses 33%, and from X2 to X1 50%. The new Joker must raise the rest of the hand by more than 33%, 50% and 100% respectively. The first partner is nearly always worth it, the third rarely.',
      ]],
      ['Negative Jokers are free', [
        'A Negative Joker brings its own slot, so it does not lower Stencil at all. A Negative Stencil is X6 with five otherwise empty slots. Two Stencils each count both of them: alone in five slots, each is X5.',
      ]],
      ['Know when to sell it', [
        'Stencil is excellent when you find it in Antes 1 to 3 with an empty row. Once you have three good partners, it is X2, and Cavendish at X3 or any grown scaling Joker is a better use of the slot.',
      ]],
    ],
    related: [['cavendish', 'X3 without conditions'], ['card-sharp', 'X3 from the second hand on'], ['blueprint', 'usually worth the X1 it costs']],
  },
  {
    slug: 'card-sharp', name: 'Card Sharp',
    title: 'Card Sharp in Balatro: X3 on the Second Hand, and How to Plan It',
    meta: 'Card Sharp gives X3 Mult if you already played this poker hand this round. Compare first and second hands with real totals.',
    h1: 'Card Sharp: your first hand is the down payment',
    answer: 'X3 Mult if you have already played the same poker hand in this round. The first hand of each type gets nothing, and the memory clears when the round ends.',
    question: 'How much do two hands give together?',
    intro: 'A pair of tens with Jolly Joker and Card Sharp, played at different moments of one round.',
    setup: { play: 'TH TS', jokers: ['Jolly Joker', 'Card Sharp'] },
    cases: [
      { label: 'First Pair of the round', note: 'Card Sharp is idle.' },
      { label: 'Second Pair of the round', hands: { Pair: { round: 1 } }, note: 'X3. Two hands together give four times the first one.' },
      { label: 'Second hand, but Two Pair', play: 'TH TS 4H 4S', hands: { Pair: { round: 1 } }, note: 'A better hand, but a different type. No X3.' },
    ],
    sections: [
      ['Make the first hand cheap', [
        'The first hand does not have to be good, only the right type. If your real hand is a Pair, open with a pair of twos plus three cards you want to get rid of. You set up Card Sharp and draw five new cards at the same time.',
      ]],
      ['Simple hands are easier', [
        'You need the same type twice in one round, so Pair, Two Pair and High Card work without luck. Full House or Straight decks often cannot repeat within four hands. Playing a full house does not count as having played a Pair.',
      ]],
      ['Bosses that switch it off', [
        'The Needle gives you one hand, so Card Sharp cannot fire. The Eye forbids repeating a type, with the same result. Both are common enough that you need another source of XMult.',
      ]],
    ],
    related: [['supernova', 'rewards the same repetition over the whole run'], ['cavendish', 'X3 on every hand for less money'], ['joker-stencil', 'strong with the same short Joker row']],
  },
  {
    slug: 'baseball-card', name: 'Baseball Card',
    title: 'Baseball Card in Balatro: Counting Uncommon Jokers and Order',
    meta: 'Baseball Card gives X1.5 Mult per Uncommon Joker. See why the Uncommons should sit on the right, with playable scores.',
    h1: 'Baseball Card: X1.5 for every green tag in your row',
    answer: 'Each Uncommon Joker you own gives X1.5 Mult. Four of them are X5.06. Baseball Card is Rare itself, so it does not count.',
    question: 'Where should the Uncommon Jokers sit?',
    intro: 'Fives, with Fibonacci and Hack as the two Uncommons and Jolly Joker as a Common.',
    setup: { play: '5H 5S' },
    cases: [
      { label: 'Jolly Joker on the left', jokers: ['Jolly Joker', 'Baseball Card', 'Fibonacci', 'Hack'], note: 'Jolly adds its 8 Mult first; both X1.5 then multiply it.' },
      { label: 'Jolly Joker on the right', jokers: ['Baseball Card', 'Fibonacci', 'Hack', 'Jolly Joker'], note: 'The multipliers have already fired when the +8 arrives.' },
      { label: 'Without Baseball Card', jokers: ['Jolly Joker', 'Fibonacci', 'Hack'], note: 'What two Uncommons give by themselves.' },
    ],
    sections: [
      ['The Uncommons’ position counts, not Baseball Card’s', [
        'The X1.5 fires when each Uncommon Joker has its turn, not when Baseball Card does. You can put Baseball Card anywhere. Keep Common +Mult Jokers left of the first Uncommon.',
      ]],
      ['Weak Uncommons become good', [
        'Any Uncommon is at least an X1.5 Joker now. Utility cards you would like to own anyway, such as Four Fingers, Cartomancer, Burglar or Rocket, bring their effect and a multiplier. Check rarity in the shop before you compare cards by their text.',
      ]],
      ['When it is worth $8', [
        'With two Uncommons it gives X2.25, below Cavendish. With three it is X3.38. Buy it when you own three, or two and a clear plan for the rest. Blueprint next to it adds another X1.5 per Uncommon.',
      ]],
    ],
    related: [['blueprint', 'doubles the number of multipliers'], ['mime', 'an Uncommon that already wants a slot'], ['bull', 'an Uncommon source of Chips']],
  },
  {
    slug: 'campfire', name: 'Campfire',
    title: 'Campfire in Balatro: How Many Sales Until It Beats X3?',
    meta: 'Campfire gains X0.25 Mult per card sold and resets after each Boss Blind. Plan your sales around the reset with a live example.',
    h1: 'Campfire: spend it before the Boss Blind ends',
    answer: 'Each card you sell gives X0.25 Mult, whether it is a Joker or a consumable. After you beat the Boss Blind, Campfire goes back to X1.',
    question: 'What does each group of sales buy?',
    intro: 'A pair of jacks with Jolly Joker. The counter is cards sold in this ante.',
    setup: { play: 'JH JS', jokers: ['Jolly Joker', ['Campfire', 4]] },
    stepper: { joker: 'Campfire', max: 40 },
    cases: [
      { label: 'Right after a Boss Blind', jokers: ['Jolly Joker', ['Campfire', 0]], note: 'X1. The Small Blind is your weakest moment.' },
      { label: 'Four sales', note: 'X2.' },
      { label: 'Eight sales', jokers: ['Jolly Joker', ['Campfire', 8]], note: 'X3, level with Cavendish, but only until the boss falls.' },
      { label: 'Twelve sales', jokers: ['Jolly Joker', ['Campfire', 12]], note: 'X4.' },
    ],
    sections: [
      ['Save your fuel for the boss', [
        'Sales can happen in the middle of a blind. Fill your consumable slots in the shop, enter the Boss Blind, look at the cards you drew, and sell only as many as you need. If you hold spare cards when the boss dies, they carry over; the multiplier does not.',
      ]],
      ['Where the cards come from', [
        'Riff-raff creates two Common Jokers when a blind starts, which is X0.5 per blind for one slot. Cartomancer makes a Tarot each blind, 8 Ball and Vagabond make more. Any Tarot or Planet you would skip is worth buying at $3 for X0.25 plus the sale price.',
      ]],
      ['The final boss', [
        'In Ante 8 there is nothing left to save. Sell every Joker that adds less than its X0.25, including economy Jokers, during the last hand. Verdant Leaf even requires you to sell a Joker, and Campfire is paid for it.',
      ]],
    ],
    related: [['yorick', 'slower, but never resets'], ['hologram', 'the same X0.25 step, kept forever'], ['cavendish', 'the number to beat']],
  },
  {
    slug: 'wee-joker', name: 'Wee Joker',
    title: 'Wee Joker in Balatro: +8 Chips per Two, and Faster With Hack',
    meta: 'Wee Joker gains 8 Chips each time a 2 scores. See the growth with pairs, Hack and Hanging Chad in a playable example.',
    h1: 'Wee Joker: permanent Chips from the worst card in the deck',
    answer: 'Every time a 2 scores, Wee Joker gains 8 Chips for good and gives you its full total in the same hand. Retriggers count each time.',
    question: 'How fast does it grow with retriggers?',
    intro: 'A pair of twos with a Wee Joker that has seen ten twos so far (+80 Chips).',
    setup: { play: '2H 2S', jokers: [['Wee Joker', 10]] },
    stepper: { joker: 'Wee Joker', max: 200 },
    cases: [
      { label: 'Two twos', note: '+16 this hand, so 96 from the Joker.' },
      { label: 'With Hack', jokers: [['Wee Joker', 10], 'Hack'], note: 'Each two scores twice: +32 per hand.' },
      { label: 'With Hack and Hanging Chad', jokers: [['Wee Joker', 10], 'Hack', 'Hanging Chad'], note: 'Six triggers: +48 per hand.' },
      { label: 'After 60 twos, no retriggers', jokers: [['Wee Joker', 60]], note: '+496 Chips on a hand that starts with 10.' },
    ],
    sections: [
      ['Keep feeding it when the blind is won', [
        'If the round is safe, use the remaining hands on twos before the one that finishes the blind. Four hands with a pair of twos are +64 Chips, more than most Common Chips Jokers give in total.',
      ]],
      ['Chips alone do not win', [
        'The example stays small because there are only 2 Mult. Wee Joker needs a Mult partner more than any other scaling Joker. Fibonacci counts twos and is the most natural one.',
      ]],
      ['Unlock', [
        'You have to win a run in 18 rounds or fewer. Ante 8 takes 24 rounds, so you need at least six skipped blinds. Skipping the early Small Blinds costs you least.',
      ]],
    ],
    related: [['hack', 'doubles the growth'], ['fibonacci', 'gives the Mult for the same twos'], ['hanging-chad', 'two more triggers on the first two']],
  },
  {
    slug: 'obelisk', name: 'Obelisk',
    title: 'Obelisk in Balatro: The Reset Rule and How to Keep the Streak',
    meta: 'Obelisk gains X0.2 per hand that is not your most played one, then resets to X1. See the exact rule and the value of a streak.',
    h1: 'Obelisk: ties are safe, going ahead is not',
    answer: 'Obelisk gains X0.2 for every hand you play that is not your most played poker hand. If the hand you play becomes the sole most played, it resets to X1.',
    question: 'What is a long streak worth?',
    intro: 'A two pair of nines and fours. The counter is your streak before this hand; the example counts the hand you are playing.',
    setup: { play: '9H 9S 4H 4S', jokers: [['Obelisk', 5]], hands: { Pair: { played: 20 }, 'Two Pair': { played: 8 } } },
    stepper: { joker: 'Obelisk', max: 60 },
    cases: [
      { label: 'Streak of five', note: 'The sixth hand makes it X2.2.' },
      { label: 'Streak of fifteen', jokers: [['Obelisk', 15]], note: 'X4.2 after this hand.' },
      { label: 'You play a Pair instead', play: '9H 9S', note: 'Pair is your most played hand. The streak is gone.' },
    ],
    sections: [
      ['The exact rule', [
        'After your hand is added to the count, the game checks whether any other hand has been played at least as often. If yes, Obelisk grows. A tie is therefore safe; one more play of the same hand would be the reset.',
      ]],
      ['Buy it late, not early', [
        'In Ante 1 every hand is close to being the most played. In Ante 5, with 20 Pairs on the record, you can play Two Pair twenty times before it becomes a problem. Obelisk is one of the few scaling Jokers that is easier to use the later you find it.',
      ]],
      ['Two hands that share cards', [
        'Choose a pair of hand types you can both score with, such as Pair and Two Pair or Straight and Flush. Upgrade the less played one with Planets and use it for scoring. The common one is only your alibi, and you no longer play it.',
      ]],
    ],
    related: [['supernova', 'wants one hand played as often as possible'], ['card-sharp', 'needs the same hand twice in one round'], ['constellation', 'uses the Planets for both hand types']],
  },
];
