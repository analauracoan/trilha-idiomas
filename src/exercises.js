// Gerador de exercícios por habilidade e nível, a partir do conteúdo do idioma.
import { pick, shuffle } from './utils.js';
import { lang, li } from './store.js';

// Tons do pinyin: gera alternativas trocando os acentos de cada sílaba.
const TM = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' };
const MARK = {};
for (const [b, s] of Object.entries(TM)) [...s].forEach((c, i) => (MARK[c] = [b, i]));
const toneVariant = (py) => [...py].map((ch) => (MARK[ch] ? TM[MARK[ch][0]][Math.floor(Math.random() * 4)] : ch)).join('');
function toneOpts(py) {
  const s = new Set([py]); let t = 0;
  while (s.size < 4 && t++ < 60) s.add(toneVariant(py));
  return shuffle([...s]);
}
const hasTone = (py) => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(py);

// Itens do nível; se forem poucos, inclui níveis anteriores.
function poolLvl(arr, lvl, getL) {
  const i = li(lvl);
  let r = arr.filter((x) => getL(x) === lvl);
  if (r.length < 4) r = arr.filter((x) => li(getL(x)) <= i);
  if (r.length < 4) r = arr;
  return r;
}

function fromWords(cs, all, skill, mode) {
  return cs.map((c) => {
    const others = pick(all.filter((x) => x.id !== c.id && x.m !== c.m), 3);
    const x = `${c.w} · ${c.r} = ${c.m}`;
    if (mode === 'wm') return { k: 'mc', skill, big: c.w, cjk: true, p: 'O que significa?', o: shuffle([c.m, ...others.map((o) => o.m)]), a: c.m, x, sayBtn: c.w };
    if (mode === 'mw') return { k: 'mc', skill, p: 'Como se diz “' + c.m + '”?', o: shuffle([c.w, ...others.map((o) => o.w)]), a: c.w, cjkOpts: true, x, sayBtn: c.w };
    if (mode === 'aw') return { k: 'mc', skill, p: 'Ouça e escolha a palavra', o: shuffle([c.w, ...others.map((o) => o.w)]), a: c.w, cjkOpts: true, auto: c.w, x };
    return { k: 'mc', skill, p: 'Ouça e escolha o significado', o: shuffle([c.m, ...others.map((o) => o.m)]), a: c.m, auto: c.w, x };
  });
}

export function build(skill, lvl) {
  const lg = lang(), deck = lg.deck, J = lg.join;
  const words = poolLvl(deck, lvl, (c) => c.l);
  const wr = poolLvl(lg.writing, lvl, (w) => w[0]);
  const sent = (w) => w[2].join(J);

  switch (skill) {
    case 'vocab': {
      const cs = pick(words, 8);
      return [...fromWords(cs.slice(0, 4), deck, skill, 'wm'), ...fromWords(cs.slice(4), deck, skill, 'mw')];
    }
    case 'gram': {
      const g = poolLvl(lg.grammar, lvl, (x) => x[0]);
      return pick(g, 8).map(([, q, o, a, x]) => ({ k: 'mc', skill, big: q, cjk: true, small: true, p: 'Complete a frase', o: shuffle(o), a: o[a], x, cjkOpts: true }));
    }
    case 'leit': {
      if (!lg.reading.length) return [];
      const rs = lg.reading.filter((r) => r.l === lvl);
      const r = rs.length ? rs[Math.floor(Math.random() * rs.length)]
        : lg.reading.reduce((b, x) => (Math.abs(li(x.l) - li(lvl)) < Math.abs(li(b.l) - li(lvl)) ? x : b));
      return r.qs.map(([q, o, a]) => ({ k: 'mc', skill, passage: r, p: q, o: shuffle(o), a: o[a], cjkOpts: true, x: 'Resposta: ' + o[a] }));
    }
    case 'escr': {
      const o = pick(wr, 4).map((w) => ({ k: 'ord', skill, p: 'Monte a frase: “' + w[1] + '”', toks: shuffle(w[2]), ans: sent(w), join: J, picked: [] }));
      const t = pick(words, 3).map((c) => ({ k: 'type', skill, p: 'Escreva “' + c.m + '”', s: lg.cjk ? 'Leitura: ' + c.r + ' (use o teclado do idioma)' : '', ans: [c.w], x: c.w + ' · ' + c.r }));
      return shuffle([...o, ...t]);
    }
    case 'aud': {
      const cs = pick(words, 5);
      const ss = pick(wr, 3).map((w) => {
        const others = pick(lg.writing.filter((x) => x !== w), 3);
        return { k: 'mc', skill, p: 'Ouça a frase e escolha a tradução', o: shuffle([w[1], ...others.map((x) => x[1])]), a: w[1], auto: sent(w), x: sent(w) };
      });
      return shuffle([...fromWords(cs.slice(0, 3), deck, skill, lg.cjk ? 'aw' : 'am'), ...fromWords(cs.slice(3), deck, skill, 'am'), ...ss]);
    }
    case 'pron': {
      const cs = pick(words, 8);
      const speak = (c) => ({ k: 'spk', skill, target: c.w, r: c.r, m: c.m });
      if (lg.tone) {
        const tw = cs.filter((c) => hasTone(c.r));
        return [
          ...tw.slice(0, 5).map((c) => ({ k: 'mc', skill, p: 'Ouça e escolha o pinyin com os tons certos', big: c.w, cjk: true, o: toneOpts(c.r), a: c.r, auto: c.w, x: `${c.w} · ${c.r} (${c.m})` })),
          ...cs.slice(5).map(speak)
        ];
      }
      return [...cs.slice(0, 6).map(speak), ...fromWords(cs.slice(6), deck, skill, 'aw')];
    }
    case 'misto':
      return ['vocab', 'gram', 'escr', 'aud', 'pron'].flatMap((k) => build(k, lvl).slice(0, 2)).concat(build('leit', lvl).slice(0, 1));
    default:
      return [];
  }
}
