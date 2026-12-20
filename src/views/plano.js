// Tela "Plano": calcula o ritmo até a prova e aplica as metas diárias.
import { $, esc, today, addDays, diffDays, fmtDate } from '../utils.js';
import { prof, lang, li, save } from '../store.js';
import { SKILLS, SKN } from '../content/index.js';
import { weekPlan } from '../goals.js';
import { app } from '../app.js';

export function computePlan() {
  const p = prof(), st = p.set, lg = lang(), a = li(st.cur), b = Math.max(a, li(st.target));
  const before = a > 0 ? +lg.levels[a - 1].words : 0, goalW = +lg.levels[b].words;
  const known = Object.values(p.cards).filter((c) => c.i >= 1).length;
  const words = Math.max(0, goalW - before - known);
  const daysLeft = Math.max(1, diffDays(today(), st.exam || addDays(today(), 180)));
  const studyDays = Math.max(1, Math.floor(daysLeft * (+st.days) / 7));
  const learnDays = Math.max(1, Math.floor(studyDays * 0.85)); // 15% finais para simulados
  const perDay = Math.ceil(words / learnDays);
  const needMin = Math.round(perDay * 2.4 / 0.5);              // ~2,4 min por palavra (nova + revisões) ≈ metade da sessão
  const span = lg.levels.slice(a, b + 1);
  const tot = span.reduce((s, l, i) => s + (+l.words - (i === 0 ? before : +span[i - 1].words)), 0) || 1;
  const segs = []; let acc = 0;
  span.forEach((l, i) => {
    const w = +l.words - (i === 0 ? before : +span[i - 1].words);
    const d = Math.round(daysLeft * 0.85 * w / tot); acc += d;
    segs.push({ n: l.name, d, end: addDays(today(), acc) });
  });
  return { daysLeft, studyDays, words, perDay, needMin, segs, simDays: daysLeft - acc };
}

export function render() {
  const st = prof().set, lg = lang();
  const opts = (sel) => lg.levels.map((l) => `<option value="${esc(l.id)}"${l.id === sel ? ' selected' : ''}>${esc(l.name)} · ${esc(l.stage)}</option>`).join('');
  $('#pCur').innerHTML = opts(st.cur);
  $('#pTarget').innerHTML = opts(st.target);
  $('#pExam').value = st.exam || '';
  $('#pMin').value = st.min; $('#pMinV').textContent = st.min;
  $('#pDays').value = String(st.days);
  $('#pFocus').innerHTML = SKILLS.filter((s) => s.k !== 'misto').map((s) => `<button type="button" class="unit" data-focus="${s.k}" aria-pressed="${(st.focus || []).includes(s.k)}">${esc(s.n)}</button>`).join('');
  $('#planMsg').textContent = '';
  output();
}

function output() {
  const st = prof().set, P = computePlan(), short = P.needMin > st.min;
  $('#planKpis').innerHTML = [
    ['dias até a prova', P.daysLeft], ['dias de estudo', P.studyDays], ['palavras a aprender', P.words.toLocaleString('pt-BR')],
    ['palavras novas por dia', P.perDay], [short ? 'min/dia recomendados' : 'min/dia são suficientes', short ? P.needMin : st.min, short]
  ].map(([l, v, al]) => `<div class="kpi${al ? ' alert' : ''}"><b>${esc(v)}</b><span class="small">${esc(l)}</span></div>`).join('');

  $('#planTl').innerHTML = P.segs.map((s) => `<div style="flex:${Math.max(s.d, 1)}" title="${esc(s.n)}">${esc(s.n)}</div>`).join('')
    + (P.simDays > 0 ? `<div class="sim" style="flex:${P.simDays}">Simulados</div>` : '');
  $('#planTlNote').textContent = P.segs.map((s) => s.n + ' até ' + fmtDate(s.end)).join(' · ')
    + (short ? ` · Com ${st.min} min/dia o ritmo fica puxado: aumente o tempo, adie a prova ou reduza a meta.` : '');

  const base = { cards: 25, vocab: 8, gram: 14, leit: 14, escr: 12, aud: 15, pron: 12 };
  const names = { cards: 'Flashcards (SRS)', ...SKN };
  (st.focus || []).forEach((k) => (base[k] += 8));
  const sum = Object.values(base).reduce((a, b) => a + b, 0);
  $('#planSplit').innerHTML = Object.entries(base).map(([k, w]) => {
    const m = Math.max(1, Math.round(st.min * w / sum));
    return `<div class="hrow"><span>${esc(names[k])}</span><div class="bar"><i style="width:${Math.min(100, Math.round(w / sum * 250))}%"></i></div><b>${m} min</b></div>`;
  }).join('');

  $('#planPhases').innerHTML = `<p><b>1. Construção (até ${fmtDate(P.segs.at(-1).end)}):</b> ${P.perDay} palavras novas por dia, revisões diárias e um tópico de gramática por semana seguindo a trilha.</p>
    <p><b>2. Simulados (últimos ${Math.max(0, P.simDays)} dias):</b> sem palavras novas; uma prova simulada por semana, revisão dos erros e treino cronometrado de leitura e audição.</p>
    <p><b>Toda semana:</b> ${weekPlan().filter((d) => !d.rest).length} dias de estudo, o último com simulado misto. Marque os tópicos concluídos na Trilha.</p>`;
}

export function click(t, d) {
  if (d.focus) {
    const f = (prof().set.focus = prof().set.focus || []), i = f.indexOf(d.focus);
    i < 0 ? f.push(d.focus) : f.splice(i, 1);
    t.setAttribute('aria-pressed', i < 0);
    save(); output(); return true;
  }
  return false;
}

export function change(t) {
  const st = prof().set;
  if (t.id === 'pCur') { st.cur = t.value; if (li(st.target) < li(st.cur)) { st.target = st.cur; $('#pTarget').value = st.cur; } }
  else if (t.id === 'pTarget') { st.target = li(t.value) < li(st.cur) ? st.cur : t.value; t.value = st.target; }
  else if (t.id === 'pExam') st.exam = t.value;
  else if (t.id === 'pDays') st.days = +t.value;
  else return false;
  save(); output(); return true;
}

export function input(t) {
  if (t.id !== 'pMin') return false;
  prof().set.min = +t.value; $('#pMinV').textContent = t.value; save(); output(); return true;
}

export function submit(f) {
  if (f.id !== 'planForm') return false;
  const p = prof(), P = computePlan();
  p.set.newDay = Math.min(40, Math.max(3, P.perDay));
  p.set.exGoal = Math.max(1, Math.round(p.set.min / 25));
  save();
  $('#planMsg').textContent = `Metas aplicadas: ${p.set.min} min, ${p.set.newDay} palavras novas e ${p.set.exGoal} sessões de exercícios por dia.`;
  app.renderHeader();
  return true;
}
