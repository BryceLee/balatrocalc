// Port of the scoring in Balatro 1.0.1o (functions/state_events.lua, functions/misc_functions.lua
// and card.lua), kept close to the order of the game's own code. It is deliberately independent
// of balatro-sim.js: tests compare the calculator with it. Joker numbers are the calculator's ids.
//
// mode 0: every random effect succeeds, mode 1: only guaranteed effects happen.
// cards: calculator arrays [rank,suit,ed,enh,seal,extra,disabled,id]; suits 0H 1C 2D 3S
const H = [[160, 16, 50, 3], [140, 14, 40, 4], [120, 12, 35, 3], [100, 8, 40, 4], [60, 7, 30, 3], [40, 4, 25, 2], [35, 4, 15, 2], [30, 4, 30, 3], [30, 3, 20, 2], [20, 2, 20, 1], [10, 2, 15, 1], [5, 1, 10, 1]];
const nominal = (id) => id === 14 ? 11 : Math.min(id, 10);
export function referenceScore(o, mode) {
  const J = o.jokers.map((j) => ({ n: j[0], v: j[1], ed: j[2], deb: !!j[3], sell: j[4], add: 0 }));
  const has = (n2) => J.some((j) => !j.deb && j.n === n2);
  const mk = (c) => ({ id: c[0] + 2, suit: c[1], ed: c[2], enh: c[3], red: c[4] === 2, gold: c[4] === 1, perma: c[5] || 0, deb: !!c[6] });
  const play = o.cards.map(mk), held = o.cardsInHand.map(mk);
  let uid = 0;
  const gid = (c) => c.enh === 6 ? -(1e3 + uid++) : c.id;
  const smear = has(64), pare = has(36);
  const red = (s) => s === 0 || s === 2;
  const isSuit = (c, s, by, fl2) => {
    if (fl2) {
      if (c.enh === 6) return false;
      if (c.enh === 3 && !c.deb) return true;
    } else {
      if (c.deb && !by) return false;
      if (c.enh === 6) return false;
      if (c.enh === 3) return true;
    }
    if (smear && red(c.suit) === red(s)) return true;
    return c.suit === s;
  };
  const isFace = (c) => {
    if (c.deb) return false;
    const i = gid(c);
    return i === 11 || i === 12 || i === 13 || pare;
  };
  const prob = 1 << J.filter((j) => !j.deb && j.n === 65).length;
  const roll = (d) => mode === 0 ? true : prob / d >= 1;
  const ff = has(66) ? 4 : 5;
  const same = (n2) => {
    const vals = {};
    for (let i = play.length - 1; i >= 0; i--) {
      if (play[i].enh === 6) continue;
      const cur = [play[i]];
      play.forEach((c, j) => {
        if (j !== i && c.enh !== 6 && c.id === play[i].id) cur.push(c);
      });
      if (cur.length === n2) vals[play[i].id] = cur;
    }
    return Object.keys(vals).map(Number).sort((a, b) => b - a).map((k) => vals[k]);
  };
  const flush = () => {
    if (play.length > 5 || play.length < ff) return null;
    for (const s of [3, 0, 1, 2]) {
      const t = play.filter((c) => isSuit(c, s, false, true));
      if (t.length >= ff) return t;
    }
    return null;
  };
  const straight = () => {
    if (play.length > 5 || play.length < ff) return null;
    let t = [];
    const ids = {};
    for (const c of play) if (c.enh !== 6) (ids[c.id] = ids[c.id] || []).push(c);
    let len = 0, st2 = false, sk = false;
    const can = has(123);
    for (let j = 1; j <= 14; j++) {
      const k = j === 1 ? 14 : j;
      if (ids[k]) {
        len++;
        sk = false;
        t.push(...ids[k]);
      } else if (can && !sk && j !== 14) sk = true;
      else {
        len = 0;
        sk = false;
        if (!st2) t = [];
        if (st2) break;
      }
      if (len >= ff) st2 = true;
    }
    return st2 ? t : null;
  };
  const p5 = same(5), p4 = same(4), p3 = same(3), p2 = same(2), fl = flush(), st = straight();
  let type, sc;
  const FH = p3.length && p2.length ? [...p3[0], ...p2[0]] : null;
  const TP = p2.length === 2 || p3.length === 1 && p2.length === 1 ? [...p2[0], ...p2[1] || p3[0]] : null;
  if (p5.length && fl) {
    type = 0;
    sc = p5[0];
  } else if (FH && fl) {
    type = 1;
    sc = FH;
  } else if (p5.length) {
    type = 2;
    sc = p5[0];
  } else if (fl && st) {
    type = 3;
    sc = [.../* @__PURE__ */ new Set([...fl, ...st])];
  } else if (p4.length) {
    type = 4;
    sc = p4[0];
  } else if (FH) {
    type = 5;
    sc = FH;
  } else if (fl) {
    type = 6;
    sc = fl;
  } else if (st) {
    type = 7;
    sc = st;
  } else if (p3.length) {
    type = 8;
    sc = p3[0];
  } else if (TP) {
    type = 9;
    sc = TP;
  } else if (p2.length) {
    type = 10;
    sc = p2[0];
  } else {
    type = 11;
    let b = null;
    const nom = (c) => c.enh === 6 ? -1e6 : c.id;
    for (const c of play) if (!b || nom(c) > nom(b)) b = c;
    sc = b ? [b] : [];
  }
  const four = p4.length || p5.length, three = p3.length || four, pair = p2.length || three;
  const ph = { pair, two: !!TP, three, four, st: !!st, fl: !!fl };
  let scoring = has(106) ? play.slice() : play.filter((c) => sc.includes(c) || c.enh === 6);
  const hs = o.hands.map((h) => h.slice());
  hs[type][2]++;
  hs[type][3]++;
  let lvl = hs[type][0];
  const n = J.length;
  const resolve = (i) => {
    let d = 0;
    while (true) {
      const j = J[i];
      if (!j || j.deb) return null;
      if (j.n === 30) {
        if (i + 1 >= n) return null;
        i = i + 1;
      } else if (j.n === 77) {
        if (i === 0) return null;
        i = 0;
      } else return j;
      if (++d > n + 1) return null;
    }
  };
  let buf = 0;
  const R = J.map((_, i) => resolve(i));
  J.forEach((self, i) => {
    const e = R[i];
    if (!e) return;
    const bp = e !== self;
    switch (e.n) {
      case 154:
        if (!bp && (ph.two || FH)) e.v += 1;
        break;
      case 53:
        if (roll(4)) lvl++;
        break;
      case 119:
        if (!bp && play.length === 4) e.v += 1;
        break;
      case 103:
        if (!bp && ph.st) e.v += 1;
        break;
      case 130:
        if (!bp) {
          for (const c of scoring) if (isFace(c)) c.enh = 7;
        }
        break;
      case 122:
        if (!bp) {
          let k = 0;
          for (const c of scoring) if (c.enh && !c.deb) {
            k++;
            c.enh = 0;
          }
          e.v += k;
        }
        break;
      case 105:
        if (play.length === 1) held.push({ ...play[0] });
        break;
      case 61:
        if (!bp) {
          if (scoring.some(isFace)) e.v = 0;
          else e.v += 1;
        }
        break;
      case 129:
        if (!bp) {
          const p = hs[type][2];
          if (hs.some((h, k) => k !== type && h[2] >= p)) e.v += 1;
          else e.v = 0;
        }
        break;
      case 112:
        if (!bp) e.v += 1;
        break;
      case 114:
        if (11 - Math.abs(e.v) % 12 === type) buf += 4;
        break;
    }
  });
  let chips = H[type][0] + H[type][2] * (lvl - 1), mult = H[type][1] + H[type][3] * (lvl - 1);
  if (o.TheFlint) {
    mult = Math.max(Math.floor(mult * 0.5 + 0.5), 1);
    chips = Math.max(Math.floor(chips * 0.5 + 0.5), 0);
  }
  const ff1 = () => scoring.find(isFace);
  for (const c of scoring) {
    if (c.deb) continue;
    let reps = 1 + (c.red ? 1 : 0);
    for (const e of R) {
      if (!e) continue;
      if (e.n === 13 && isFace(c)) reps++;
      if (e.n === 69 && c === scoring[0]) reps += 2;
      if (e.n === 74 && e.v !== 0) reps++;
      if (e.n === 153) reps++;
      if (e.n === 25 && [2, 3, 4, 5].includes(gid(c))) reps++;
    }
    for (let r = 0; r < reps; r++) {
      let lucky = false;
      const ef = [];
      chips += (c.enh === 6 ? 50 : nominal(c.id) + (c.enh === 1 ? 30 : 0)) + c.perma;
      if (c.enh === 2) mult += 4;
      if (c.enh === 8 && roll(5)) {
        mult += 20;
        lucky = true;
      }
      if (c.enh === 4) mult *= 2;
      if (c.gold) buf += 3;
      if (c.enh === 8 && roll(15)) {
        buf += 20;
        lucky = true;
      }
      if (c.ed === 1) chips += 50;
      if (c.ed === 2) mult += 10;
      if (c.ed === 3) mult *= 1.5;
      for (let i = 0; i < n; i++) {
        const e = R[i];
        if (!e) continue;
        const bp = e !== J[i];
        const id = gid(c);
        switch (e.n) {
          case 110:
            c.perma += 5;
            break;
          case 145:
            if (lucky && !bp) e.v += 1;
            break;
          case 40:
            if (id === 2 && !bp) e.v += 1;
            break;
          case 132:
            if (c === ff1()) mult *= 2;
            break;
          case 76: {
            const v = Math.abs(e.v);
            if (id === Math.floor(v / 4) % 13 + 2 && isSuit(c, v % 4)) mult *= 2;
            break;
          }
          case 32:
            if (isFace(c)) chips += 30;
            break;
          case 156:
            if (isFace(c)) mult += 5;
            break;
          case 35:
            if (c.enh === 7) buf += 4;
            break;
          case 41:
            if (isFace(c) && roll(2)) buf += 2;
            break;
          case 79:
            if (isSuit(c, 2)) buf += 1;
            break;
          case 63:
            if (id === 14) {
              chips += 20;
              mult += 4;
            }
            break;
          case 158:
            if (id === 10 || id === 4) {
              chips += 10;
              mult += 4;
            }
            break;
          case 51:
            if ([2, 3, 5, 8, 14].includes(id)) mult += 8;
            break;
          case 38:
            if (id >= 0 && id <= 10 && id % 2 === 0) mult += 4;
            break;
          case 39:
            if (id >= 0 && id <= 10 && id % 2 === 1 || id === 14) chips += 31;
            break;
          case 16:
            if (isSuit(c, 2)) mult += 3;
            break;
          case 17:
            if (isSuit(c, 0)) mult += 3;
            break;
          case 18:
            if (isSuit(c, 3)) mult += 3;
            break;
          case 19:
            if (isSuit(c, 1)) mult += 3;
            break;
          case 82:
            if (isSuit(c, 1)) mult += 7;
            break;
          case 81:
            if (isSuit(c, 3)) chips += 50;
            break;
          case 80:
            if (isSuit(c, 0) && roll(2)) mult *= 1.5;
            break;
          case 157:
            if (isSuit(c, Math.abs(e.v) % 4)) mult *= 1.5;
            break;
          case 84:
            if (id === 12 || id === 13) mult *= 2;
            break;
        }
      }
    }
  }
  for (const c of held) {
    const eff = () => {
      let any = false;
      if (!c.deb && c.enh === 5) {
        mult *= 1.5;
        any = true;
      }
      for (const e of R) {
        if (!e) continue;
        const id = gid(c);
        if (e.n === 62 && id === 12) {
          any = true;
          if (!c.deb) mult += 13;
        }
        if (e.n === 126 && id === 13) {
          any = true;
          if (!c.deb) mult *= 1.5;
        }
        if (e.n === 136 && isFace(c) && roll(2)) {
          any = true;
          buf += 1;
        }
        if (e.n === 28) {
          let t = 15, rc = null;
          for (const h of held) if (t >= h.id && h.enh !== 6) {
            t = h.id;
            rc = h;
          }
          if (rc === c) {
            any = true;
            if (!c.deb) mult += 2 * nominal(t);
          }
        }
      }
      return any;
    };
    let reps = 0;
    if (eff()) {
      if (c.red && !c.deb) reps++;
      for (const e of R) if (e && e.n === 14) reps++;
    }
    while (reps-- > 0) eff();
  }
  const dollars = (v) => v + buf;
  for (let i = 0; i < n; i++) {
    const s = J[i];
    if (!s.deb) {
      if (s.ed === 1) chips += 50;
      if (s.ed === 2) mult += 10;
    }
    const e = R[i];
    if (e) {
      const v = e.v;
      const X = (x) => {
        if (x > 1) mult *= x;
      };
      switch (e.n) {
        case 0:
          mult += 4;
          break;
        case 2:
          if (ph.pair) mult += 8;
          break;
        case 3:
          if (ph.three) mult += 12;
          break;
        case 4:
          if (ph.two) mult += 10;
          break;
        case 5:
          if (ph.st) mult += 12;
          break;
        case 6:
          if (ph.fl) mult += 10;
          break;
        case 7:
          if (play.length <= 3) mult += 20;
          break;
        case 9:
          chips += 25 * v;
          break;
        case 12:
          if (v !== 0) mult *= 3;
          break;
        case 21:
          chips += 30 * v;
          break;
        case 22:
          if (v !== 0) mult += 15;
          break;
        case 24:
          if (v === 0) mult *= 4;
          break;
        case 26:
          if (mode === 0) mult += 23;
          break;
        case 27:
          X(1 + 0.2 * v);
          break;
        case 31:
          X(1 + 0.75 * v);
          break;
        case 33:
          mult += 3 * n;
          break;
        case 40:
          chips += 8 * v;
          break;
        case 42:
          mult += hs[type][2];
          break;
        case 44:
        case 60: {
          const S = [0, 0, 0, 0];
          if (e.n === 60) {
            for (const c of scoring) if (c.enh !== 3) {
              for (const q of [0, 2, 3, 1]) if (isSuit(c, q, true) && !S[q]) {
                S[q]++;
                break;
              }
            }
            for (const c of scoring) if (c.enh === 3) {
              for (const q of [0, 2, 3, 1]) if (isSuit(c, q) && !S[q]) {
                S[q]++;
                break;
              }
            }
            if (S.every((x) => x)) mult *= 3;
          } else {
            for (const c of scoring) if (c.enh !== 3) {
              for (const q of [0, 2, 3, 1]) if (isSuit(c, q)) S[q]++;
            }
            for (const c of scoring) if (c.enh === 3) {
              for (const q of [1, 2, 3, 0]) if (isSuit(c, q) && !S[q]) {
                S[q]++;
                break;
              }
            }
            if (S[1] && (S[0] || S[2] || S[3])) mult *= 2;
          }
          break;
        }
        case 45:
          if (ph.pair) mult *= 2;
          break;
        case 46:
          if (ph.three) mult *= 3;
          break;
        case 47:
          if (ph.four) mult *= 4;
          break;
        case 48:
          if (ph.st) mult *= 3;
          break;
        case 49:
          if (ph.fl) mult *= 2;
          break;
        case 52:
          X(1 + v);
          break;
        case 55:
          mult += v;
          break;
        case 57:
          mult += v;
          break;
        case 58:
          X(1 + 0.5 * v);
          break;
        case 59:
          mult += J.reduce((a, j) => a + (j === e ? 0 : j.sell), 0);
          break;
        case 61:
          mult += v;
          break;
        case 67:
          mult += 15;
          break;
        case 68:
          chips += 250;
          break;
        case 70:
          if (v >= 16) mult *= 3;
          break;
        case 75:
          X(1 + 0.25 * v);
          break;
        case 83:
          X(1 + v);
          break;
        case 85:
          X(v);
          break;
        case 89: {
          // the calculator takes a number of $5; a Bull next to it gives the exact amount
          const bull = J.find((x) => x.n === 147 && Math.floor(x.v / 5) === v);
          mult += 2 * Math.max(0, Math.floor(dollars(bull ? bull.v : 5 * v) / 5));
          break;
        }
        case 102:
          if (held.every((c) => isSuit(c, 1, false, true) || isSuit(c, 3, false, true))) mult *= 3;
          break;
        case 103:
          chips += 15 * v;
          break;
        case 104:
          chips += Math.max(0, 100 - 5 * v);
          break;
        case 107:
          chips += 104 + 2 * v;
          break;
        case 109:
          X(1 + v / 10);
          break;
        case 112:
          mult += v;
          break;
        case 115:
          mult *= 3;
          break;
        case 116:
          if (hs[type][3] > 1) mult *= 3;
          break;
        case 117:
          mult += 3 * v;
          break;
        case 118:
          X(1 + 0.5 * v);
          break;
        case 119:
          chips += 4 * v;
          break;
        case 122:
          X(1 + v / 10);
          break;
        case 124:
          X(1 + 0.25 * v);
          break;
        case 129:
          X(1 + 0.2 * v);
          break;
        case 135:
          mult += 4 * v;
          break;
        case 140:
          if (ph.pair) chips += 50;
          break;
        case 141:
          if (ph.three) chips += 100;
          break;
        case 142:
          if (ph.two) chips += 80;
          break;
        case 143:
          if (ph.st) chips += 100;
          break;
        case 144:
          if (ph.fl) chips += 80;
          break;
        case 145:
          X(1 + v / 4);
          break;
        case 147:
          chips += 2 * Math.max(0, dollars(v));
          break;
        case 150:
          mult += 2 * v;
          break;
        case 151:
          mult += Math.max(0, 20 - 4 * v);
          break;
        case 152:
          X(2 - v / 100);
          break;
        case 154:
          mult += 2 * v;
          break;
        case 155:
          X(1 + 0.25 * v);
          break;
        case 159:
          chips += 3 * v;
          break;
      }
    }
    for (const b of R) if (b && b.n === 146 && o.rarity[s.n] === 2) mult *= 1.5;
    if (!s.deb && s.ed === 3) mult *= 1.5;
  }
  if (o.Observatory) mult *= 1.5 ** hs[type][1];
  if (o.PlasmaDeck) {
    const t = Math.floor((chips + mult) / 2);
    chips = mult = t;
  }
  return { score: chips * mult, chips, mult, type };
}
;
