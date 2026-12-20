// Tela "Hoje": anel da meta diária, tarefas e semana.
import { $, esc, today, addDays, parseD } from '../utils.js';
import { prof, lang, li, dayLog, save } from '../store.js';
import { dueIds, newLeft, newIds } from '../srs.js';
import { goals, dayPct, weekPlan, checkDone } from '../goals.js';
import { SKN } from '../content/index.js';
import { toast } from '../ui.js';

export function actsFor(id) {
  const a = lang().acts[id];
  if (a && a.length) return a;
  const all = Object.values(lang().acts).flat();
  return all.length ? all : ['Fale em voz alta por 2 minutos sobre o seu dia', 'Escreva 5 frases com palavras novas', 'Ouça 10 minutos de áudio no idioma'];
}

export function render() {
  const p = prof(), lg = lang(), L = dayLog(), g = goals(), due = dueIds().length;
  if (L.dueStart === undefined) { L.dueStart = due; save(); }
  const pct = dayPct();
  $('#ringArc').setAttribute('stroke-dasharray', (pct * 327).toFixed(1) + ' 327');
  $('#ringArc').style.opacity = pct > 0 ? 1 : 0;
  $('#ringPct').textContent = Math.round(pct * 100) + '%';
  $('#ringMin').textContent = Math.round(L.sec / 60) + ' de ' + g.min + ' min';
  $('#mRev').textContent = L.rev; $('#mNew').textContent = L.neu; $('#mEx').textContent = L.ex;
  $('#todayDate').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const hr = new Date().getHours();
  $('#hello').textContent = (hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite') + (lg.id === 'zh' ? ' · 加油' : '');

  const wp = weekPlan()[new Date().getDay()];
  const lvl = lg.levels[li(p.set.cur)];
  $('#todayFocus').textContent = wp.rest
    ? 'Hoje é dia de descanso no seu plano. Se quiser, faça só as revisões.'
    : 'Foco de hoje: ' + wp.sk.map((k) => SKN[k]).join(' + ') + ' · nível ' + lvl.name + '.';

  const acts = actsFor(lvl.id), act = acts[parseD(today()).getDate() % acts.length];
  const nl = Math.min(newLeft(), newIds(999).length), hasNew = newIds(1).length > 0;
  const nextUnit = lvl.units.find((u) => !p.units[lvl.id + '|' + u]);
  const T = [
    { done: L.dueStart > 0 ? L.rev >= L.dueStart : due === 0, t: due ? `Revisar ${due} cartões` : 'Revisões em dia', s: 'Repetição espaçada', btn: due ? ['Revisar', '#cartoes'] : null, pri: true },
    { done: L.neu >= g.neu || (!nl && L.neu > 0), t: nl ? `Aprender ${nl} palavras novas` : hasNew ? 'Palavras novas de hoje concluídas' : 'Sem palavras novas no nível', s: hasNew ? 'Meta: ' + g.neu + ' por dia' : 'Importe a lista completa em Ajustes', btn: nl ? ['Estudar', '#cartoes'] : null, pri: true },
    { done: L.ex >= g.ex, t: `Exercícios: ${L.ex} de ${g.ex} sessões`, s: wp.rest ? 'Opcional hoje' : 'Sugestão: ' + wp.sk.map((k) => SKN[k]).join(', '), btn: ['Praticar', '#praticar'], skill: wp.rest ? null : wp.sk[0] },
    { done: L.acts.length > 0, t: act, s: 'Atividade prática', act: true },
    { done: L.sec / 60 >= g.min, t: `Estudar ${g.min} minutos`, s: Math.round(L.sec / 60) + ' min registrados hoje' }
  ];
  if (nextUnit) T.push({ done: false, t: 'Próximo tópico da trilha: ' + nextUnit, s: lvl.name, btn: ['Ver trilha', '#trilha'] });

  $('#taskList').innerHTML = T.map((x) => `<div class="task${x.done ? ' done' : ''}">
    <span class="ck" aria-hidden="true">${x.done ? '✓' : ''}</span>
    <div class="tx"><b>${esc(x.t)}</b><span class="small mute">${esc(x.s)}</span></div>
    ${x.act ? `<button data-act="${esc(act)}" aria-pressed="${x.done}">${x.done ? 'Feito' : 'Marcar feito'}</button>`
      : x.btn ? `<button data-go="${x.btn[1]}"${x.skill ? ` data-skill="${x.skill}"` : ''}${x.pri ? ' class="pri"' : ''}>${x.btn[0]}</button>` : ''}
  </div>`).join('');

  const wk = weekPlan(), td = new Date().getDay(), start = addDays(today(), -((td + 6) % 7));
  $('#weekStrip').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((wd, i) => {
    const d = addDays(start, i), w = wk[wd], pc = Math.round(dayPct(d) * 100);
    return `<div class="${wd === td ? 'now' : ''}"><b>${w.n} ${parseD(d).getDate()}</b>${w.rest ? '<span class="mute">Descanso</span>' : w.sk.map((k) => esc(SKN[k])).join('<br>')}<div class="bar" style="margin-top:6px"><i style="width:${pc}%"></i></div></div>`;
  }).join('');
}

// Marca/desmarca atividade prática (usado aqui e em Praticar).
export function toggleAct(a) {
  const L = dayLog(), i = L.acts.indexOf(a);
  i < 0 ? L.acts.push(a) : L.acts.splice(i, 1);
  save(); checkDone();
}

export function click(t, d) {
  if (t.id === 'extAdd') {
    const m = +$('#extMin').value;
    if (m > 0 && m <= 600) { dayLog().sec += m * 60; $('#extMin').value = ''; save(); render(); checkDone(); toast(m + ' min registrados.'); }
    return true;
  }
  return false;
}
