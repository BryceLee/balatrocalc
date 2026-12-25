// Hand-written content for /jokers/<slug>/. Numbers in {braces} are filled in from the scoring
// engine when the pages are built: {s1} score of example 1, {c1} Chips, {m1} Mult,
// {d2-1} difference between two scores, {r2/1} ratio, {b1} best and {w1} worst for random effects.
export default [
  {
    slug: 'blueprint', name: 'Blueprint',
    title: 'Blueprint in Balatro: What to Copy and Where to Put It',
    meta: 'Blueprint copies the Joker to its right. See when copying +Mult beats copying XMult, which Jokers it cannot copy, and test the order in a live example.',
    h1: 'Blueprint: copy the right Joker, not the rarest one',
    answer: 'Blueprint does whatever the Joker immediately to its right does, at the moment that Joker would do it. It has no effect of its own, so its value is entirely its neighbour and its position.',
    question: 'Should Blueprint copy the +Mult or the XMult?',
    intro: 'Two tens, a level 1 Pair, Jolly Joker (+8 Mult for a Pair) and The Duo (X2 Mult for a Pair). Blueprint can double up either one.',
    setup: { play: 'TH TS' },
    cases: [
      { label: 'Copy The Duo', jokers: ['Jolly Joker', 'Blueprint', 'The Duo'], note: 'Mult goes 2 → 10 → 20 → 40.' },
      { label: 'Copy Jolly Joker', jokers: ['Blueprint', 'Jolly Joker', 'The Duo'], note: 'Mult goes 2 → 10 → 18 → 36. Only {d1-2} points behind.' },
      { label: 'Blueprint on the far right', jokers: ['Jolly Joker', 'The Duo', 'Blueprint'], note: 'Nothing is to its right, so it does nothing.' },
    ],
    sections: [
      ['The break-even rule', [
        'A second X2 adds as much Mult as you already have. A second +8 adds 8, and then gets doubled by everything after it. In the example you hold 10 Mult when the copy fires, so X2 wins, but only just. With a level 5 Pair and one more +Mult Joker the gap becomes huge; in Ante 1 with nothing else, copying the flat bonus is often better.',
      ]],
      ['What it cannot copy', [
        'Blueprint copies effects that happen, not rules that apply. Passive Jokers such as Four Fingers, Smeared Joker, Splash, Pareidolia and Juggler are rejected, and so are end-of-round payouts such as Golden Joker and Rocket. The game prints “compatible” or “incompatible” on the card, so check that label before you pay $10.',
        'It also never grows a scaling Joker. Next to Hologram it applies Hologram’s current XMult a second time, but adding a card to your deck still raises Hologram once.',
      ]],
      ['Move it during the run', [
        'You can drag Jokers between hands and in the shop. If an early hand is not going to win the blind anyway, put Blueprint beside a money Joker that pays while cards score, such as Business Card or Rough Gem, then move it back beside your scorer for the hand that matters.',
      ]],
    ],
    related: [['brainstorm', 'copies the leftmost Joker and can chain with Blueprint'], ['baron', 'one of the strongest held-card targets'], ['hologram', 'a scaling target that Blueprint reads but does not grow']],
  },
  {
    slug: 'brainstorm', name: 'Brainstorm',
    title: 'Brainstorm in Balatro: Leftmost Copy and the Blueprint Chain',
    meta: 'Brainstorm copies your leftmost Joker. Learn how it chains with Blueprint, the two layouts that waste it, and try the order yourself.',
    h1: 'Brainstorm: your leftmost slot is now worth double',
    answer: 'Brainstorm copies the Joker in the first position, wherever Brainstorm itself sits. That frees you to place it late in the row, which Blueprint cannot do.',
    question: 'Can Blueprint and Brainstorm both copy Baron?',
    intro: 'You play a lone ace and hold two kings. Baron gives X1.5 Mult per held king. Each extra copy of Baron multiplies again for both kings.',
    setup: { play: 'AH', held: 'KH KS' },
    cases: [
      { label: 'Baron, Blueprint, Brainstorm', jokers: ['Baron', 'Blueprint', 'Brainstorm'], note: 'Blueprint copies Brainstorm, which is copying Baron. That is three Barons, X1.5 six times.' },
      { label: 'Blueprint, Baron, Brainstorm', jokers: ['Blueprint', 'Baron', 'Brainstorm'], note: 'Brainstorm copies Blueprint, which is copying Baron. Same score, different path.' },
      { label: 'Brainstorm first', jokers: ['Brainstorm', 'Baron', 'Blueprint'], note: 'Brainstorm is now the leftmost card and has nothing to copy. Blueprint has nothing to its right. Only the real Baron works.' },
    ],
    sections: [
      ['Two dead layouts to avoid', [
        'Brainstorm in slot one copies itself, which means nothing. Brainstorm in slot two next to a Blueprint in slot one is worse: Blueprint copies Brainstorm, Brainstorm copies Blueprint, and the loop gives you no effect at all.',
      ]],
      ['The cost of owning the first slot', [
        'Scoring runs left to right, so your leftmost Joker fires first. If that Joker is an XMult card, it multiplies before your +Mult Jokers have added anything. Held-card Jokers (Baron, Shoot the Moon) and per-card Jokers (Photograph, Triboulet) do not care, because they act before the main Joker pass. They make the best Brainstorm targets.',
      ]],
      ['Getting it', [
        'Brainstorm is a $10 Rare and has to be unlocked by discarding a Royal Flush. Any deck will do; the hand only has to be discarded, not played.',
      ]],
    ],
    related: [['blueprint', 'the neighbour-copying version'], ['photograph', 'a cheap Common that is happy in the first slot'], ['triboulet', 'acts per card, so being leftmost costs nothing']],
  },
  {
    slug: 'baron', name: 'Baron',
    title: 'Baron in Balatro: Held Kings, Steel and Mime Explained',
    meta: 'Baron gives X1.5 Mult for each King held in hand. Compare plain, Steel and retriggered kings with a playable example and real scores.',
    h1: 'Baron: the kings you do not play',
    answer: 'Each king still in your hand when you play gives X1.5 Mult. Three held kings are X3.38, five are X7.59. Kings you play or discard give Baron nothing.',
    question: 'How much do Steel and Mime add to three held kings?',
    intro: 'You play a pair of aces and keep three kings. The played hand never changes; only the kings and the second Joker do.',
    setup: { play: 'AH AS', held: 'KH KS KD', jokers: ['Baron'] },
    cases: [
      { label: 'Three plain kings', note: 'X1.5 three times.' },
      { label: 'Three Steel kings', held: 'KH/steel KS/steel KD/steel', note: 'Steel is its own X1.5, so each king is now worth X2.25.' },
      { label: 'Steel kings with Mime', held: 'KH/steel KS/steel KD/steel', jokers: ['Baron', 'Mime'], note: 'Mime repeats every held effect, Baron’s and Steel’s. Each king reaches X5.06.' },
      { label: 'One king played instead', play: 'AH AS KH', held: 'KS KD', note: 'The king in the played hand does not score in a Pair and no longer counts for Baron.' },
    ],
    sections: [
      ['Why hand size is part of the card', [
        'Baron multiplies once per king, so a sixth held king is worth as much as a whole X1.5 Joker. Juggler and Troubadour, normally filler, become damage. The usual end point is to play High Card or a Pair with as few cards as possible and keep everything else.',
      ]],
      ['Position barely matters', [
        'Held cards are resolved after played cards and before the main left-to-right Joker pass. Baron therefore multiplies your base Mult and whatever the played cards added, wherever it sits. Flat Mult from Jokers is added later and is not multiplied by Baron. If you run Baron, prefer Mult that comes from cards or hand levels.',
      ]],
      ['What kills a Baron deck', [
        'The Plant debuffs every face card, which switches off both Baron and the Steel on those kings. Keep a reroll or another plan for that boss. The Serpent and The Hook change what stays in hand and are survivable.',
      ]],
    ],
    related: [['mime', 'doubles every held king'], ['steel-joker', 'pays you again for the same Steel cards'], ['brainstorm', 'a second Baron for the price of a slot']],
  },
  {
    slug: 'mime', name: 'Mime',
    title: 'Mime in Balatro: Which Held Cards It Retriggers',
    meta: 'Mime retriggers held-in-hand abilities. See why it is worth nothing alone, how it combines with Steel and Baron, and test it live.',
    h1: 'Mime: nothing alone, enormous with the right hand',
    answer: 'Mime repeats every ability that fires from a card held in your hand. If nothing in your hand does anything, neither does Mime.',
    question: 'What does Mime add at each stage of a Steel deck?',
    intro: 'A pair of fives is played while two Steel kings stay in hand.',
    setup: { play: '5H 5S', held: 'KH/steel KS/steel' },
    cases: [
      { label: 'No Jokers', jokers: [], note: 'Two Steel cards, X1.5 each.' },
      { label: 'Mime', jokers: ['Mime'], note: 'Each Steel card fires twice. For $5 you gained X2.25.' },
      { label: 'Baron without Mime', jokers: ['Baron'], note: 'Exactly the same score as Mime here: both add X1.5 per king.' },
      { label: 'Baron and Mime', jokers: ['Baron', 'Mime'], note: 'Now Mime repeats four effects instead of two. Together they are worth far more than twice either one.' },
    ],
    sections: [
      ['It is not only for Mult', [
        'Gold cards held at the end of the round pay $3 each, and Mime makes each pay twice. Blue Seals are the odd one out in practice: the retrigger needs a free consumable slot for the second Planet card. Reserved Parking and Raised Fist are repeated as well.',
      ]],
      ['Mime or a Red Seal?', [
        'A Red Seal on a held card also adds one repeat, but only for that card. They stack by adding repeats, not by doubling: a Red Seal Steel king with Mime fires three times, not four. Once you have several held cards, Mime is the cheaper way to get there.',
      ]],
      ['When to buy it early', [
        'Take it when you already hold two or more Steel or Gold cards, or when Baron is in your row. Buying it first and hoping leaves you with a dead slot through the antes where slots matter most.',
      ]],
    ],
    related: [['baron', 'the classic partner'], ['steel-joker', 'rewards the same enhancement from the deck'], ['sock-and-buskin', 'the equivalent for played face cards']],
  },
  {
    slug: 'triboulet', name: 'Triboulet',
    title: 'Triboulet in Balatro: X2 per King and Queen, With Real Scores',
    meta: 'Triboulet gives X2 Mult for every scoring King and Queen. Compare a pair, a full house and retriggers in a playable example.',
    h1: 'Triboulet: every scoring royal doubles your Mult',
    answer: 'Each king or queen that scores gives X2 Mult. Five of them are X32 before any other Joker is counted.',
    question: 'How much is a third, fourth and fifth face card worth?',
    intro: 'The only Joker is Triboulet. What changes is how many royals actually score.',
    setup: { play: 'QH QS QD KH KS', jokers: ['Triboulet'] },
    cases: [
      { label: 'Pair of kings', play: 'KH KS', note: 'X4 on the level 1 Pair.' },
      { label: 'Queens full of kings', note: 'Five doublings: X32 on a much better base hand.' },
      { label: 'Pair of kings plus three queens kept', play: 'KH KS', held: 'QH QS QD', note: 'Held queens give nothing. Triboulet only looks at scoring cards.' },
      { label: 'Add Sock and Buskin', jokers: ['Triboulet', 'Sock and Buskin'], note: 'Ten doublings instead of five.' },
    ],
    sections: [
      ['Play five that score', [
        'With most Jokers a Pair and a Full House are different routes. With Triboulet the number of scoring royals decides everything, because each one doubles the whole hand. Full House, Flush and Two Pair with a Splash all work; a Pair with three junk cards throws away most of the Joker.',
      ]],
      ['Card order still matters', [
        'Cards score left to right. A +Mult card or a Holographic king should be played on the left so that every later royal doubles its bonus. Glass royals can go anywhere, since multiplication does not care about order.',
      ]],
      ['How you get one', [
        'Triboulet is Legendary, so it never shows up in the shop. It comes from The Soul, a rare card found in Arcana and Spectral Packs. If you want it on purpose, look for a seed with an early Soul.',
      ]],
    ],
    related: [['sock-and-buskin', 'retriggers every royal'], ['photograph', 'another X2 on the first face card'], ['canio', 'the Legendary that wants face cards destroyed instead']],
  },
  {
    slug: 'canio', name: 'Canio',
    title: 'Canio in Balatro: Growing XMult by Destroying Face Cards',
    meta: 'Canio gains X1 Mult for each face card destroyed. See what destroys cards, what does not count, and where to place it.',
    h1: 'Canio: every destroyed face card is a permanent X1',
    answer: 'Canio starts at X1, which is nothing, and gains X1 each time a face card is destroyed. Your deck starts with twelve face cards, so X13 is available without adding a single card.',
    question: 'How fast does Canio overtake a normal XMult Joker?',
    intro: 'A pair of nines with Jolly Joker for a base. Use the counter to change how many face cards you have destroyed.',
    setup: { play: '9H 9S', jokers: ['Jolly Joker', ['Canio', 2]] },
    stepper: { joker: 'Canio', max: 20 },
    cases: [
      { label: 'Just bought', jokers: ['Jolly Joker', ['Canio', 0]], note: 'X1. It is a dead slot until something is destroyed.' },
      { label: 'Two destroyed', note: 'X3, already level with Cavendish.' },
      { label: 'Six destroyed', jokers: ['Jolly Joker', ['Canio', 6]], note: 'X7 from half of your starting face cards.' },
      { label: 'Six destroyed, wrong side', jokers: [['Canio', 6], 'Jolly Joker'], note: 'The same Canio on the left multiplies only the base 2 Mult.' },
    ],
    sections: [
      ['What counts as destroyed', [
        'The Hanged Man, Immolate, Familiar and Grim, a face card discarded alone to Trading Card, and a Glass face card that shatters all count. Selling is not possible for playing cards, and discarding is not destroying.',
        'With Pareidolia every card is a face card, so anything you destroy feeds Canio.',
      ]],
      ['Spend, do not hoard', [
        'Every royal you keep is X1 you have not collected. The common mistake is holding face cards because they score well. Once Canio is in your row, removing them also thins the deck toward the ranks you actually play.',
      ]],
      ['Why you may see it as “Caino”', [
        'The game’s files call the card Caino, and older text and mods use that spelling. It is the same Legendary Joker, found through The Soul.',
      ]],
    ],
    related: [['glass-joker', 'grows from the same shattered Glass faces'], ['triboulet', 'wants the face cards alive'], ['yorick', 'a Legendary that grows from discards instead']],
  },
  {
    slug: 'yorick', name: 'Yorick',
    title: 'Yorick in Balatro: How Fast 23 Discards Really Goes',
    meta: 'Yorick gains X1 Mult every 23 cards discarded. Work out how many rounds each step takes and test its XMult in a live example.',
    h1: 'Yorick: X1 for every 23 cards you throw away',
    answer: 'Yorick counts individual cards, not discard actions. A full discard moves the counter by five, so each X1 step takes a little under five full discards.',
    question: 'What does each step of Yorick buy you?',
    intro: 'A flush with no other Jokers. The counter is Yorick’s current XMult.',
    setup: { play: 'AH JH 9H 6H 3H', jokers: [['Yorick', 2]] },
    stepper: { joker: 'Yorick', min: 1, max: 20 },
    cases: [
      { label: 'Before the first 23', jokers: [['Yorick', 1]], note: 'X1: no effect yet.' },
      { label: 'After 23 cards', note: 'X2. The first step doubles your score.' },
      { label: 'After 46 cards', jokers: [['Yorick', 3]], note: 'X3. The second step adds only half again.' },
      { label: 'After 115 cards', jokers: [['Yorick', 6]], note: 'X6 after five steps.' },
    ],
    sections: [
      ['A schedule you can plan', [
        'With three discards of five cards you throw 15 cards a round, so the first step arrives in the second round and X6 takes eight rounds. Merry Andy (+3 discards) or Drunkard (+1) shortens that directly. The counter carries over between rounds; nothing is lost if you stop at 22.',
      ]],
      ['Discard five every time', [
        'A discard of two cards costs the same discard as a discard of five. If you are only looking for one card, throw four useless ones with it. The exception is Delayed Gratification, which pays for unused discards and works directly against Yorick.',
      ]],
      ['Bosses that slow it down', [
        'The Water removes all your discards, so that round adds nothing. The Hook discards two random cards for you after each hand, and those do count.',
      ]],
    ],
    related: [['canio', 'a Legendary that grows in single steps of X1'], ['campfire', 'fast XMult that resets instead of lasting'], ['constellation', 'slow growth without spending discards']],
  },
  {
    slug: 'photograph', name: 'Photograph',
    title: 'Photograph in Balatro: First Face Card, Hanging Chad and Order',
    meta: 'Photograph gives X2 Mult on the first scoring face card. See how card order and Hanging Chad change the score in a playable example.',
    h1: 'Photograph: one X2, and card order decides its size',
    answer: 'The first face card that scores gives X2 Mult. Only that card counts, but every retrigger of it counts again.',
    question: 'Which king should go on the left?',
    intro: 'Two kings, one of them a Mult card worth +4. Photograph is the only Joker at first.',
    setup: { play: 'KH/mult KS', jokers: ['Photograph'] },
    cases: [
      { label: 'Mult king first', note: 'The card adds 4, then Photograph doubles: (2 + 4) × 2.' },
      { label: 'Plain king first', play: 'KS KH/mult', note: 'Photograph fires on the plain king and doubles only the base: 2 × 2 + 4.' },
      { label: 'Mult king first, with Hanging Chad', jokers: ['Photograph', 'Hanging Chad'], note: 'The first card scores three times, so you add 4 and double, three times in a row.' },
    ],
    sections: [
      ['Two Commons that beat most Rares', [
        'Photograph costs $5 and Hanging Chad $4. Together they give X8 on a face card in front, which is more than any single shop Joker offers when you buy it. This pair can carry a run into the middle antes on its own.',
      ]],
      ['“First” means first scoring', [
        'Photograph looks at the scoring cards, not at everything you played. In a pair of tens with a king thrown in, the king does not score and Photograph does nothing. Splash makes every played card score and fixes that.',
      ]],
      ['Position in the Joker row', [
        'Photograph acts while the card scores, before the main Joker pass, so moving it along the row changes nothing. That makes it a comfortable leftmost Joker for Brainstorm.',
      ]],
    ],
    related: [['hanging-chad', 'turns X2 into X8'], ['sock-and-buskin', 'one more trigger on every face card'], ['triboulet', 'doubles on every king and queen']],
  },
  {
    slug: 'hanging-chad', name: 'Hanging Chad',
    title: 'Hanging Chad in Balatro: Put the Right Card First',
    meta: 'Hanging Chad retriggers the first scoring card two extra times. Compare a plain, Glass and misplaced first card in a live example.',
    h1: 'Hanging Chad: your first card scores three times',
    answer: 'The first scoring card is triggered two additional times. Everything on that card repeats: Chips, enhancement, edition and any Joker that reacts to it.',
    question: 'What is the best card to put on the left?',
    intro: 'A pair of kings, one of them Glass (X2 Mult). Hanging Chad is the only Joker.',
    setup: { play: 'KH/glass KS', jokers: ['Hanging Chad'] },
    cases: [
      { label: 'Glass king first', note: 'X2 three times is X8.' },
      { label: 'Glass king second', play: 'KS KH/glass', note: 'Chad repeats 10 Chips on the plain king. The Glass card fires once.' },
      { label: 'A junk three in front', play: '3D KH/glass KS', note: 'The three does not score in a Pair, so the Glass king is still the first scoring card.' },
    ],
    sections: [
      ['Retriggers do not raise the risk', [
        'A Glass card has a 1 in 4 chance to break after scoring. That is one roll per hand, not one per trigger, so Chad gives you X8 for the same risk as X2.',
      ]],
      ['Good first cards, in order', [
        'A Glass or Polychrome card, then a face card with Photograph, then a Lucky card (each trigger rolls again). A plain ace gives only 22 extra Chips, which is why Chad looks weak until you own one special card.',
        'A Red Seal adds one repeat to the same card. With Chad the first card then scores four times in total.',
      ]],
      ['Watch for debuffs', [
        'If your first scoring card is debuffed by the boss, Chad is spent on it. Move a working card to the left before you play.',
      ]],
    ],
    related: [['photograph', 'the best $9 pair in the game'], ['lucky-cat', 'more rolls on a Lucky first card'], ['hack', 'retriggers a range of ranks instead of a position']],
  },
  {
    slug: 'cavendish', name: 'Cavendish',
    title: 'Cavendish in Balatro: X3 Mult, Unlock Condition and Placement',
    meta: 'Cavendish gives X3 Mult for $4 after Gros Michel goes extinct. See its real breaking odds and why it belongs on the right.',
    h1: 'Cavendish: the cheapest X3 in the game',
    answer: 'A flat X3 Mult with no condition, for $4. The price is that it only enters the shop pool after your Gros Michel has destroyed itself.',
    question: 'How much does Cavendish lose on the left?',
    intro: 'A pair of nines with Jolly Joker. The two cards never change, only their order.',
    setup: { play: '9H 9S' },
    cases: [
      { label: 'Jolly Joker, Cavendish', jokers: ['Jolly Joker', 'Cavendish'], note: '(2 + 8) × 3.' },
      { label: 'Cavendish, Jolly Joker', jokers: ['Cavendish', 'Jolly Joker'], note: '2 × 3 + 8. You keep less than half.' },
      { label: 'Gros Michel, Jolly Joker', jokers: ['Gros Michel', 'Jolly Joker'], note: 'The banana you start with: +15 Mult, almost as good at this stage.' },
    ],
    sections: [
      ['Will it break?', [
        'At the end of each round there is a 1 in 1,000 chance. Over the 21 rounds that are left after Ante 1, that is about a 2% chance of ever losing it. Gros Michel’s 1 in 6 means it lasts six rounds on average, and there is nothing to do but wait. Oops! All 6s doubles both chances.',
      ]],
      ['You cannot force it', [
        'Selling Gros Michel does not count. It has to go extinct by itself. That makes an early Gros Michel a good buy twice: it carries Antes 1 and 2, and its death opens the pool for Cavendish.',
      ]],
      ['When X3 stops being enough', [
        'Cavendish never grows. By Ante 7 a Hologram or Canio that you fed for a few antes is ahead of it. It remains a perfect target for Blueprint, because two Cavendish effects are X9.',
      ]],
    ],
    related: [['blueprint', 'X3 becomes X9'], ['campfire', 'can pass X3 within one ante'], ['joker-stencil', 'a flat multiplier paid for in empty slots']],
  },
  {
    slug: 'hologram', name: 'Hologram',
    title: 'Hologram in Balatro: XMult per Card Added to Your Deck',
    meta: 'Hologram gains X0.25 Mult for each playing card added. Find the reliable sources, the cost of a bigger deck, and test each step.',
    h1: 'Hologram: every added card is X0.25 for the rest of the run',
    answer: 'Hologram counts playing cards added to your deck while you own it. Four cards make X2, eight make X3. It never loses what it gained.',
    question: 'How many cards until Hologram beats a flat X3?',
    intro: 'A pair of jacks with Jolly Joker. Move the counter to see each added card.',
    setup: { play: 'JH JS', jokers: ['Jolly Joker', ['Hologram', 4]] },
    stepper: { joker: 'Hologram', max: 60 },
    cases: [
      { label: 'No cards added', jokers: ['Jolly Joker', ['Hologram', 0]], note: 'X1. Buy it before the Standard Pack, not after.' },
      { label: 'Four cards', note: 'X2.' },
      { label: 'Eight cards', jokers: ['Jolly Joker', ['Hologram', 8]], note: 'X3, level with Cavendish.' },
      { label: 'Twenty cards', jokers: ['Jolly Joker', ['Hologram', 20]], note: 'X6. One card a round gets you here by the end of Ante 8.' },
    ],
    sections: [
      ['Where the cards come from', [
        'Standard Packs give one or two cards for $4 to $8. Certificate and Marble Joker add one every round for free, and DNA adds a copy whenever your first hand is a single card. Cryptid adds two at once. Cards that were already in your deck, such as those changed by Death or Strength, do not count.',
      ]],
      ['The hidden cost', [
        'Each card makes your deck less consistent. Twenty random cards on top of 52 hurt every draw. Choose cards of your suit or rank from Standard Packs, and copy good cards with Cryptid or DNA, and the growth is free.',
      ]],
      ['It counts from purchase', [
        'Cards added before you owned Hologram are not counted. If you see it in the shop next to a Standard Pack, buy the Joker first and open the pack second.',
      ]],
    ],
    related: [['constellation', 'the same idea with Planet cards'], ['cavendish', 'X3 now instead of later'], ['blueprint', 'applies the grown multiplier twice']],
  },
  {
    slug: 'constellation', name: 'Constellation',
    title: 'Constellation in Balatro: Do Off-Hand Planets Still Help?',
    meta: 'Constellation gains X0.1 Mult for every Planet card used. Compare Planets for your main hand and other hands with real scores.',
    h1: 'Constellation: no Planet card is wasted any more',
    answer: 'Every Planet card you use adds X0.1 Mult, whichever hand it upgrades. Planets for hands you never play turn from trash into a small permanent bonus.',
    question: 'What are three Planets worth with Constellation?',
    intro: 'You play a flush of hearts. Compare using three Jupiters (Flush) with three Planets for other hands.',
    setup: { play: 'AH JH 9H 6H 3H', jokers: [['Constellation', 3]] },
    stepper: { joker: 'Constellation', max: 60 },
    cases: [
      { label: 'Before any Planet', jokers: [['Constellation', 0]], note: 'A level 1 Flush and an idle Joker.' },
      { label: 'Three off-hand Planets', note: 'Flush is still level 1. You gain exactly X1.3.' },
      { label: 'Three Jupiters', hands: { Flush: { level: 4 } }, note: 'Flush level 4 and X1.3. The levels do most of the work.' },
    ],
    sections: [
      ['Levels first, Constellation second', [
        'The example shows the order of importance. Three Jupiters multiply the score by {r3/1}; three random Planets by {r2/1}. Keep taking your own Planet when you have a choice. Constellation decides what to do with the others: use them instead of selling them, as long as X0.1 is worth more to you than the sale price.',
      ]],
      ['Sources that keep it moving', [
        'Celestial Packs, Blue Seals, the Planet Merchant voucher and Astronomer, which makes Planet cards and Celestial Packs free. With Telescope, each Celestial Pack always contains your most played hand, so nothing in the pack is dead.',
      ]],
      ['Conflicts to notice', [
        'With the Observatory voucher, Planets for your hand are worth X1.5 each while they stay in your consumable slots. Hold those and use up the rest.',
      ]],
    ],
    related: [['supernova', 'also rewards one hand all run long'], ['hologram', 'faster growth from added cards'], ['yorick', 'larger steps, longer waits']],
  },
  {
    slug: 'vampire', name: 'Vampire',
    title: 'Vampire in Balatro: What You Lose When It Eats Enhancements',
    meta: 'Vampire gains X0.1 per scoring enhanced card and removes the enhancement first. See which cards to feed it, with real scores.',
    h1: 'Vampire: it eats before the cards score',
    answer: 'Vampire takes the enhancement off every scoring enhanced card and gains X0.1 Mult for each. It does this before scoring, so the enhancement does not help the hand it is eaten in.',
    question: 'Which enhancements are worth feeding to Vampire?',
    intro: 'A pair of queens with a Vampire that has already eaten ten cards (X2).',
    setup: { play: 'QH QS', jokers: [['Vampire', 10]] },
    stepper: { joker: 'Vampire', max: 80 },
    cases: [
      { label: 'Two plain queens', note: 'Nothing to eat. X2 as it stands.' },
      { label: 'Two Bonus queens', play: 'QH/bonus QS/bonus', note: 'Up to X2.2. The 60 bonus Chips never arrive.' },
      { label: 'The same Bonus queens without Vampire', play: 'QH/bonus QS/bonus', jokers: [], note: 'What you gave up: 60 Chips on a small hand.' },
      { label: 'Two Glass queens without Vampire', play: 'QH/glass QS/glass', jokers: [], note: 'Glass gives X4 here. Feeding these for X0.2 is a bad trade.' },
    ],
    sections: [
      ['Make food every round', [
        'Vampire needs a supply. Midas Mask turns every scoring face card into Gold, and with Midas to the left of Vampire those cards are eaten in the same hand: up to X0.5 per hand, forever. Tarot cards that enhance two or three cards are the other main source.',
      ]],
      ['What it does not touch', [
        'Editions and seals stay on the card. Only the enhancement goes. Debuffed cards are ignored. Cards that do not score are safe, so you can hold Steel cards in the same deck.',
      ]],
      ['A Stone card becomes a normal card', [
        'Stone cards always score, so they are always eaten. Afterwards the card is back to its original rank and suit, but the poker hand was already decided while it was still Stone.',
      ]],
    ],
    related: [['steel-joker', 'wants enhancements kept, the opposite plan'], ['lucky-cat', 'needs the Lucky cards Vampire would eat'], ['hologram', 'growth without giving anything up']],
  },
  {
    slug: 'steel-joker', name: 'Steel Joker',
    title: 'Steel Joker in Balatro: Counting Steel Cards in the Full Deck',
    meta: 'Steel Joker gives X0.2 Mult per Steel card in your full deck. See how it combines with held Steel cards in a playable example.',
    h1: 'Steel Joker: it counts the deck, not your hand',
    answer: 'You get X0.2 Mult for each Steel card you own, drawn or not. Five Steel cards make X2, ten make X3.',
    question: 'Is a held Steel card worth more than the Joker’s bonus?',
    intro: 'You own four Steel cards. The pair of eights is always the same; what changes is how many Steel cards you drew.',
    setup: { play: '8H 8S', jokers: [['Steel Joker', 4]] },
    stepper: { joker: 'Steel Joker', max: 52 },
    cases: [
      { label: 'No Steel card drawn', note: 'X1.8 from the deck count alone.' },
      { label: 'Two Steel cards held', held: 'KD/steel KC/steel', note: 'The held cards give X1.5 each on top of the X1.8.' },
      { label: 'Two held, without Steel Joker', held: 'KD/steel KC/steel', jokers: [], note: 'The cards on their own: X2.25.' },
    ],
    sections: [
      ['One Steel card pays twice', [
        'Turning a card into Steel adds X0.2 to this Joker for every hand, and X1.5 in each hand where you hold it. In a small deck you hold it often, so removing cards helps this Joker even though it makes the count no larger.',
      ]],
      ['You will not see it at the start', [
        'Steel Joker is only offered while at least one Steel card is in your deck. The Chariot Tarot makes one. If you want this Joker, make a Steel card before you spend money on rerolls.',
      ]],
      ['The number updates at once', [
        'Destroying a Steel card, or losing the enhancement to Vampire, lowers the Joker immediately. Unlike Hologram or Constellation, nothing here is banked.',
      ]],
    ],
    related: [['baron', 'use kings as your Steel cards'], ['mime', 'held Steel fires twice'], ['vampire', 'removes the cards this Joker counts']],
  },
  {
    slug: 'glass-joker', name: 'Glass Joker',
    title: 'Glass Joker in Balatro: Turning Broken Glass Into XMult',
    meta: 'Glass Joker gains X0.75 Mult for each Glass card destroyed. See the break odds and whether to risk your Glass cards.',
    h1: 'Glass Joker: insurance that pays when a card breaks',
    answer: 'Each destroyed Glass card gives this Joker X0.75 Mult for good. A Glass card has a 1 in 4 chance to break each time it scores.',
    question: 'You broke a Glass card. Did you lose anything?',
    intro: 'Two kings, starting as two Glass kings with a fresh Glass Joker.',
    setup: { play: 'KH/glass KS/glass', jokers: [['Glass Joker', 0]] },
    stepper: { joker: 'Glass Joker', max: 30 },
    cases: [
      { label: 'Both kings intact', note: 'Glass gives X4. The Joker is idle at X1.' },
      { label: 'One broken, one plain king drawn', play: 'KH/glass KS', jokers: [['Glass Joker', 1]], note: 'X2 from the card, X1.75 from the Joker. Slightly less than before.' },
      { label: 'Three broken, no Glass drawn', play: 'KH KS', jokers: [['Glass Joker', 3]], note: 'X3.25 in every hand, even without a Glass card in sight.' },
      { label: 'Three broken, two Glass drawn', jokers: [['Glass Joker', 3]], note: 'Both at once.' },
    ],
    sections: [
      ['One break is a loan, two are a profit', [
        'The first break costs you X2 in hands where you would have drawn that card and gives X1.75 everywhere. After the second break the Joker is ahead almost regardless of what you draw.',
      ]],
      ['The expected rate', [
        'With two Glass cards scoring in every hand you break one card about every two hands. Oops! All 6s raises the chance to 1 in 2. The Hanged Man used on Glass cards also counts, and turns two cards into X1.5 at a moment you choose.',
      ]],
      ['Unlock and supply', [
        'You unlock it by having five Glass cards in one deck, and it only appears while you own at least one. Justice makes them one at a time; DNA and Cryptid copy the ones you have.',
      ]],
    ],
    related: [['canio', 'gains too if the broken card is a face card'], ['hanging-chad', 'three Glass triggers for one break roll'], ['steel-joker', 'counts cards you keep instead of lose']],
  },
];
