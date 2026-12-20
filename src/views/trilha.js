// Tela "Trilha": níveis do exame, tópicos e progresso por nível.
import { $, esc } from '../utils.js';
import { prof, lang, li, save } from '../store.js';
import { toast } from '../ui.js';

export function render() {
  const p = prof(), lg = lang(), ci = li(p.set.cur), ti = li(p.set.target);
  $('#trExam').textContent = lg.exam;
  $('#trNote').textContent = lg.note || '';
  $('#path').innerHTML = lg.levels.map((l, i) => {
    const cards = lg.deck.filter((c) => c.l === l.id);
    const known = cards.filter((c) => p.cards[c.id] && p.cards[c.id].i >= 1).length;
    const ud = l.units.filter((u) => p.units[l.id + '|' + u]).length;
    const parts = [cards.length ? known / cards.length : null, l.units.length ? ud / l.units.length : null].filter((x) => x !== null);
    const pc = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length * 100) : 0;
    const cls = i === ci ? ' cur' : pc >= 100 ? ' done' : '';
    return `<div class="lvl${cls}"><div class="badge">${esc(l.name)}</div><div>
      <div class="row" style="justify-content:space-between"><div>
        <h3 style="margin:0">${esc(l.name)} <span class="mute small">· ${esc(l.stage)}${i === ti ? ' · sua meta' : ''}</span></h3>
        <span class="small mute">≈ ${Number(l.words).toLocaleString('pt-BR')} palavras acumuladas</span></div>
        ${i === ci ? '<span class="chip" style="background:var(--red);color:#fff">Você está aqui</span>' : `<button data-setcur="${esc(l.id)}">Estudar este nível</button>`}</div>
      <p style="margin:8px 0">${esc(l.desc)}</p>
      <div class="units">${l.units.map((u) => `<button class="unit" data-unit="${esc(l.id + '|' + u)}" aria-pressed="${!!p.units[l.id + '|' + u]}">${esc(u)}</button>`).join('')}</div>
      <div class="row small mute"><span>${ud}/${l.units.length} tópicos</span><span>·</span><span>${known}/${cards.length} palavras do app</span><span>·</span><span>${pc}%</span></div>
      <div class="bar" style="margin-top:6px"><i style="width:${pc}%"></i></div></div></div>`;
  }).join('');
}

export function click(t, d) {
  const p = prof();
  if (d.unit) { p.units[d.unit] = !p.units[d.unit]; save(); render(); return true; }
  if (d.setcur) {
    p.set.cur = d.setcur;
    if (li(p.set.target) < li(d.setcur)) p.set.target = d.setcur;
    save(); render(); toast('Nível atual atualizado.');
    return true;
  }
  return false;
}
