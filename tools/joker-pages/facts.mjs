// From Balatro 1.0.1o: how each Joker is unlocked, whether Blueprint can copy it (all 30 can),
// and what its counter counts in the example.
const SOUL = 'Only from The Soul (Arcana and Spectral Packs)';
export const UNLOCK = {
  blueprint: 'Win a run', brainstorm: 'Discard a Royal Flush', triboulet: SOUL, canio: SOUL, yorick: SOUL,
  'hanging-chad': 'Beat a Boss Blind with a High Card hand', cavendish: 'In the pool once Gros Michel has gone extinct in this run',
  'steel-joker': 'In the pool while you own a Steel card', 'glass-joker': 'Have 5 Glass cards in your deck; in the pool while you own one',
  'lucky-cat': 'In the pool while you own a Lucky card', 'the-idol': 'Score 1,000,000 Chips in one hand',
  bloodstone: 'Have 30 Hearts in your deck', 'sock-and-buskin': 'Play 300 face cards in total',
  bootstraps: 'Own 2 Polychrome Jokers at once', 'wee-joker': 'Win a run in 18 rounds or fewer',
};
export const COUNTER = {
  Canio: 'Face cards destroyed', Yorick: 'Current XMult', Hologram: 'Cards added', Constellation: 'Planets used',
  Vampire: 'Enhancements eaten', 'Steel Joker': 'Steel cards in deck', 'Glass Joker': 'Glass cards broken',
  'Lucky Cat': 'Lucky triggers', Bull: 'Your money: $', Bootstraps: 'Your money: $', Campfire: 'Cards sold',
  'Wee Joker': 'Twos scored', Obelisk: 'Streak so far',
};
