// Repetição espaçada (variação do algoritmo SM-2).
// Notas: 0 = errei, 3 = difícil, 4 = bom, 5 = fácil.
import { addDays, today } from './utils.js';
import { prof, lang, li, dayLog } from './store.js';

export function nextState(c, q) {
  c = { e: 2.5, i: 0, r: 0, lapses: 0, ...c };
  if (q < 3) {
    c.r = 0; c.i = 0; c.lapses++; c.due = today();
  } else {
    c.r++;
    c.i = c.r === 1 ? (q === 5 ? 3 : 1)
      : c.r === 2 ? (q === 3 ? 3 : 6)
      : Math.max(c.i + 1, Math.round(c.i * c.e * (q === 3 ? 0.8 : q === 5 ? 1.3 : 1)));
    c.e = Math.max(1.3, c.e + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    c.due = addDays(today(), c.i);
  }
  return c;
}

export const ivLabel = (c) =>
  c.i === 0 ? 'hoje' : c.i === 1 ? '1 dia' : c.i < 31 ? c.i + ' dias' : c.i < 365 ? Math.round(c.i / 30) + ' meses' : (c.i / 365).toFixed(1).replace('.', ',') + ' anos';

// Cartões dentro do plano: do nível atual até a meta.
export function scopeDeck() {
  const p = prof(), a = li(p.set.cur), b = li(p.set.target);
  return lang().deck.filter((c) => { const i = li(c.l); return i >= a && i <= Math.max(a, b); });
}
export function dueIds() {
  const p = prof(), t = today();
  return lang().deck.filter((c) => p.cards[c.id] && p.cards[c.id].due <= t).map((c) => c.id);
}
export const newLeft = () => Math.max(0, (prof().set.newDay | 0) - dayLog().neu);
export function newIds(n) {
  const p = prof();
  return scopeDeck().filter((c) => !p.cards[c.id]).slice(0, n).map((c) => c.id);
}
