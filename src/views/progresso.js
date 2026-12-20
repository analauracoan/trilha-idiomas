// Tela "Progresso": indicadores, minutos, constância, precisão e vocabulário.
import { $, esc, today, addDays, parseD, fmtDate } from '../utils.js';
import { prof, lang } from '../store.js';
import { SKILLS } from '../content/index.js';
import { goals, dayPct, metDay, streak } from '../goals.js';

export function render() {
  const p = prof(), lg = lang(), g = goals(), cards = Object.values(p.cards);
  const totMin = Object.values(p.log).reduce((a, l) => a + l.sec / 60, 0);
  const learned = cards.filter((c) => c.i >= 1).length, mature = cards.filter((c) => c.i >= 21).length;
  const sk = Object.entries(p.stats).filter(([k]) => k !== 'misto');
  const okA = sk.reduce((a, [, s]) => a + s.ok, 0), nA = sk.reduce((a, [, s]) => a + s.n, 0);
  const last7 = [...Array(7)].map((_, i) => addDays(today(), -i)).filter(metDay).length;

  $('#progTitle').textContent = `Seu progresso em ${lg.name}`;
  $('#progKpis').innerHTML = [
    [streak(), 'dias seguidos'], [last7 + '/7', 'metas batidas na semana'],
    [(totMin / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' h', 'de estudo no total'],
    [learned, 'palavras aprendidas'], [mature, 'palavras maduras (21+ dias)'],
    [nA ? Math.round(okA / nA * 100) + '%' : '–', 'acertos nos exercícios']
  ].map(([v, l]) => `<div class="kpi"><b>${esc(v)}</b><span class="small">${esc(l)}</span></div>`).join('');

  const days = [...Array(14)].map((_, i) => addDays(today(), i - 13));
  const mins = days.map((d) => Math.round((p.log[d]?.sec || 0) / 60)), mx = Math.max(g.min, ...mins, 1) * 1.1;
  $('#cols').innerHTML = days.map((d, i) => `<div class="${mins[i] < g.min ? 'miss' : ''}" style="height:${mins[i] / mx * 100}%" title="${mins[i]} min"><span>${parseD(d).getDate()}</span></div>`).join('')
    + `<i class="goal" style="bottom:${g.min / mx * 100}%"></i>`;

  const end = today(), td = parseD(end).getDay(), start = addDays(end, -(15 * 7 + td));
  $('#heat').innerHTML = [...Array(16 * 7)].map((_, i) => {
    const d = addDays(start, i);
    if (d > end) return '<i style="opacity:0"></i>';
    const v = dayPct(d);
    return `<i title="${esc(fmtDate(d))}: ${Math.round(v * 100)}%" style="${v > 0 ? `background:color-mix(in srgb,var(--jade) ${Math.round(20 + v * 80)}%,transparent)` : ''}"></i>`;
  }).join('');

  $('#skillBars').innerHTML = SKILLS.map((s) => {
    const t = p.stats[s.k], pc = t && t.n ? Math.round(t.ok / t.n * 100) : 0;
    return `<div class="hrow"><span>${esc(s.n)}</span><div class="bar"><i style="width:${pc}%;background:${pc && pc < 60 ? 'var(--red)' : 'var(--jade)'}"></i></div><b>${t && t.n ? pc + '%' : '–'}</b></div>`;
  }).join('') + '<p class="small mute">Vermelho = abaixo de 60%: priorize essa habilidade no plano.</p>';

  $('#lvlBars').innerHTML = lg.levels.map((l) => {
    const cs = lg.deck.filter((c) => c.l === l.id), k = cs.filter((c) => p.cards[c.id] && p.cards[c.id].i >= 1).length;
    const pc = cs.length ? Math.round(k / cs.length * 100) : 0;
    return `<div class="hrow"><span>${esc(l.name)}</span><div class="bar"><i style="width:${pc}%"></i></div><b>${k}/${cs.length}</b></div>`;
  }).join('');

  const seen = lg.deck.filter((c) => p.cards[c.id]).map((c) => p.cards[c.id]);
  const mat = seen.filter((c) => c.i >= 21).length, lrn = seen.length - mat, neu = Math.max(0, lg.deck.length - seen.length);
  const segs = [[mat, 'var(--jade)', 'Maduras'], [lrn, 'var(--gold)', 'Aprendendo'], [neu, 'var(--line)', 'Não vistas']];
  $('#cardStack').innerHTML = segs.map(([n, c]) => (n ? `<div style="flex:${n};background:${c}"></div>` : '')).join('');
  $('#cardLegend').innerHTML = segs.map(([n, c, l]) => `<span style="display:inline-flex;gap:6px;align-items:center;margin-right:14px"><i style="width:12px;height:12px;border-radius:3px;background:${c};display:inline-block"></i>${l}: ${n}</span>`).join('');
}
