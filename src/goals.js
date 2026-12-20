// Metas diárias, sequência de dias e o modelo semanal do plano.
import { prof, dayLog, save } from './store.js';
import { today, addDays } from './utils.js';
import { WEEKDAYS } from './content/index.js';
import { toast } from './ui.js';

export function goals() {
  const st = prof().set;
  return { min: st.min | 0, neu: st.newDay | 0, ex: st.exGoal | 0 };
}

// Percentual da meta de um dia: média de minutos, revisões, novas, exercícios e atividade prática.
export function dayPct(d = today()) {
  const g = goals(), L = prof().log[d];
  if (!L) return 0;
  const parts = [Math.min(1, L.sec / 60 / Math.max(1, g.min))];
  if (L.dueStart > 0) parts.push(Math.min(1, L.rev / L.dueStart));
  if (g.neu) parts.push(Math.min(1, L.neu / g.neu));
  if (g.ex) parts.push(Math.min(1, L.ex / g.ex));
  parts.push(L.acts && L.acts.length ? 1 : 0);
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

export const metDay = (d) => { const L = prof().log[d]; return !!L && (L.done || L.sec / 60 >= goals().min); };

export function streak() {
  let n = 0, d = today();
  if (!metDay(d)) d = addDays(d, -1);
  while (metDay(d)) { n++; d = addDays(d, -1); }
  return n;
}

// Rotação semanal de habilidades; o último dia de estudo é simulado misto.
export function weekPlan() {
  const st = prof().set, days = +st.days || 6;
  const rot = [['vocab', 'leit'], ['gram', 'escr'], ['aud', 'pron'], ['vocab', 'gram'], ['leit', 'aud'], ['escr', 'pron'], ['misto']];
  const f = st.focus || [];
  return WEEKDAYS.map((n, i) => {
    const idx = (i + 6) % 7; // segunda = 0
    if (idx >= days) return { n, rest: true };
    let sk = rot[idx % rot.length].slice();
    if (idx === days - 1 && days >= 4) sk = ['misto'];
    if (f.length && sk[0] !== 'misto') sk[1] = f[idx % f.length];
    return { n, sk: [...new Set(sk)] };
  });
}

export function checkDone() {
  const L = dayLog();
  if (!L.done && dayPct() >= 0.999) { L.done = true; save(); toast('Meta do dia concluída! 加油!'); }
}
