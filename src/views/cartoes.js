// Tela "Flashcards": fila do dia (revisões vencidas + novas) com repetição espaçada.
import { $, esc, shuffle } from '../utils.js';
import { S, prof, lang, li, dayLog, save } from '../store.js';
import { nextState, ivLabel, dueIds, newLeft, newIds } from '../srs.js';
import { checkDone } from '../goals.js';
import { say } from '../speech.js';

let FC = null;
export const resetCards = () => { FC = null; };

function build() {
  const due = shuffle(dueIds()), nw = newIds(newLeft()), q = [];
  let i = 0, j = 0;
  // intercala: 2 revisões para cada palavra nova
  while (i < due.length || j < nw.length) {
    if (i < due.length) q.push(due[i++]);
    if (i < due.length) q.push(due[i++]);
    if (j < nw.length) q.push(nw[j++]);
  }
  FC = { q, i: 0, flip: false, again: {}, lang: S.lang };
}

const current = () => FC && lang().deck.find((x) => x.id === FC.q[FC.i]);

export function render() {
  if (!FC || FC.lang !== S.lang || (FC.i >= FC.q.length && (dueIds().length || (newLeft() && newIds(1).length)))) build();
  const lg = lang(), p = prof(), box = $('#fcBox');
  $('#fcMode').value = S.fcMode || 'w';
  $('#fcInfo').textContent = `${dueIds().length} para revisar · ${Math.min(newLeft(), newIds(999).length)} novas hoje · nível ${lg.levels[li(p.set.cur)].name} até ${lg.levels[li(p.set.target)].name}`;
  $('#fcProg').style.width = (FC.q.length ? FC.i / FC.q.length * 100 : 100) + '%';

  if (FC.i >= FC.q.length) {
    const more = newIds(1).length;
    box.innerHTML = `<div class="fc"><div class="han" style="font-size:72px">${lg.cjk ? '完' : '✓'}</div><h3>Tudo em dia por agora</h3>
      <p class="mute">${more ? 'Você atingiu a meta de palavras novas de hoje.' : 'Você já viu todas as palavras do app para os níveis do seu plano. Importe a lista completa em Ajustes ou avance a meta.'}</p>
      <div class="row">${more ? '<button id="fcExtra">Mais 5 palavras novas</button>' : ''}<button class="pri" data-go="#praticar">Ir para exercícios</button></div></div>`;
    return;
  }
  const c = current();
  if (!c) { FC.i++; return render(); }
  const st = p.cards[c.id], isNew = !st, front = (S.fcMode || 'w') === 'w';
  const W = `<div class="w ${lg.cjk ? 'han' : 'lat'}">${esc(c.w)}</div>`, M = `<div class="m">${esc(c.m)}</div>`;
  box.innerHTML = `<div class="fc">
    <span class="small mute">${isNew ? 'Nova' : 'Revisão'} · ${esc(lg.levels[li(c.l)].name)}</span>
    ${front ? W : M}
    ${FC.flip ? `${front ? '' : W}<div class="r">${esc(c.r)}</div>${front ? M : ''}
      ${c.ex ? `<div style="margin-top:8px"><span class="${lg.cjk ? 'han' : ''}" style="font-size:22px">${esc(c.ex)}</span><br><span class="mute small">${esc(c.exm || '')}</span></div>` : ''}` : ''}
    <div class="row" style="justify-content:center;margin-top:8px"><button id="fcSay">Ouvir</button>
      ${c.ex && FC.flip ? '<button id="fcSayEx">Ouvir exemplo</button>' : ''}
      ${FC.flip ? '' : '<button class="pri" id="fcFlip">Mostrar resposta</button>'}</div></div>
    ${FC.flip ? `<div class="grades">${[[0, 'Errei'], [3, 'Difícil'], [4, 'Bom'], [5, 'Fácil']].map(([q, n], k) =>
      `<button class="g${q}" data-grade="${q}"><span>${k + 1} · ${n}</span><small>${ivLabel(nextState(st, q))}</small></button>`).join('')}</div>` : ''}`;
}

function grade(q) {
  const p = prof(), id = FC.q[FC.i], isNew = !p.cards[id], L = dayLog();
  p.cards[id] = nextState(p.cards[id], q);
  if (isNew) L.neu++; else L.rev++;
  if (q < 3 && !FC.again[id]) { FC.again[id] = 1; FC.q.push(id); } // reaparece no fim da fila
  FC.i++; FC.flip = false;
  save(); render(); checkDone();
}

export function click(t, d) {
  if (d.grade) { grade(+d.grade); return true; }
  const acts = {
    fcFlip: () => { FC.flip = true; render(); },
    fcSay: () => { const c = current(); c && say(c.w); },
    fcSayEx: () => { const c = current(); c && c.ex && say(c.ex); },
    fcExtra: () => { prof().set.newDay = (prof().set.newDay | 0) + 5; save(); build(); render(); }
  };
  if (acts[t.id]) { acts[t.id](); return true; }
  return false;
}

export function change(t) {
  if (t.id !== 'fcMode') return false;
  S.fcMode = t.value; if (FC) FC.flip = false; save(); render(); return true;
}

export function key(e) {
  if (!FC || FC.i >= FC.q.length) return;
  if (e.code === 'Space' && !FC.flip) { e.preventDefault(); FC.flip = true; render(); }
  else if (FC.flip && ['1', '2', '3', '4'].includes(e.key)) grade([0, 3, 4, 5][+e.key - 1]);
}
