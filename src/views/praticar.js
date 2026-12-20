// Tela "Praticar": escolha de habilidade, sessão de exercícios e atividades práticas.
import { $, esc, norm } from '../utils.js';
import { prof, lang, dayLog, save } from '../store.js';
import { SKILLS, SKN } from '../content/index.js';
import { weekPlan, checkDone } from '../goals.js';
import { build } from '../exercises.js';
import { say, listen, canListen } from '../speech.js';
import { toast } from '../ui.js';
import { actsFor } from './hoje.js';

let EX = null, EXLVL = null, rec = null;
export const resetExercises = () => { EX = null; EXLVL = null; stopRec(); };
export const clearFinished = () => { if (EX && EX.i >= EX.qs.length) EX = null; };
export const active = () => !!EX;

export function render() {
  const p = prof(), lg = lang();
  $('#exLvl').innerHTML = lg.levels.map((l) => `<option value="${esc(l.id)}"${l.id === (EXLVL || p.set.cur) ? ' selected' : ''}>${esc(l.name)}</option>`).join('');
  const wp = weekPlan()[new Date().getDay()];
  $('#exHint').textContent = wp.rest ? 'Dia de descanso no plano, mas um treino leve sempre ajuda.' : 'Sugestão do plano para hoje: ' + wp.sk.map((k) => SKN[k]).join(' e ') + '.';
  $('#skillGrid').innerHTML = SKILLS.map((s) => {
    const t = p.stats[s.k];
    return `<button class="skill" data-start="${s.k}"><span class="han">${s.h}</span><span><b>${esc(s.n)}</b><br><span class="small mute">${esc(s.d)}${t && t.n ? ' · ' + Math.round(t.ok / t.n * 100) + '% acertos' : ''}</span></span></button>`;
  }).join('');
  const L = dayLog(), lvl = $('#exLvl').value;
  $('#actList').innerHTML = actsFor(lvl).map((a) => {
    const d = L.acts.includes(a);
    return `<div class="task${d ? ' done' : ''}"><span class="ck" aria-hidden="true">${d ? '✓' : ''}</span><div class="tx"><b>${esc(a)}</b></div><button data-act="${esc(a)}" aria-pressed="${d}">${d ? 'Feito' : 'Marcar feito'}</button></div>`;
  }).join('');
  $('#exHome').hidden = !!EX; $('#exRun').hidden = !EX;
  if (EX) renderEx();
}

export function start(skill) {
  const lvl = EXLVL || $('#exLvl').value || prof().set.cur, qs = build(skill, lvl);
  if (!qs.length) { toast('Ainda não há conteúdo desse tipo para este idioma. Importe um pacote em Ajustes.'); return; }
  EX = { skill, lvl, qs, i: 0, ok: 0, ans: null };
  $('#exHome').hidden = true; $('#exRun').hidden = false;
  renderEx(); window.scrollTo({ top: 0 });
}

function renderEx() {
  const lg = lang(), box = $('#exRun');
  if (EX.i >= EX.qs.length) {
    const pc = Math.round(EX.ok / EX.qs.length * 100);
    box.innerHTML = `<div class="qbox" style="text-align:center"><div class="han" style="font-size:64px;color:var(--redt)">${pc >= 80 ? '棒' : '练'}</div>
      <h2>${EX.ok} de ${EX.qs.length} certas</h2><p class="mute">${pc >= 80 ? 'Ótimo resultado. Avance para outro tipo de exercício.' : 'Repita esta sessão: errar agora fixa melhor depois.'}</p>
      <div class="row" style="justify-content:center"><button id="exAgain">Nova sessão</button><button class="pri" id="exBack">Voltar</button></div></div>`;
    return;
  }
  const q = EX.qs[EX.i], answered = EX.ans !== null, cjk = lg.cjk ? ' han' : '';
  let body = '';
  if (q.passage) body += `<div class="passage"><b class="small mute" style="display:block">${esc(q.passage.t)}</b><span class="${cjk}">${esc(q.passage.x)}</span>
    <details class="small" style="margin-top:8px"><summary>Ver tradução</summary>${esc(q.passage.tr)}</details><button id="exSayP" style="margin-top:8px">Ouvir texto</button></div>`;

  if (q.k === 'mc') {
    body += `<div class="qp">${esc(q.p)}</div>
      ${q.big ? `<div class="qbig${q.cjk ? cjk : ''}" style="${q.small ? 'font-size:clamp(28px,6vw,44px)' : ''}">${esc(q.big)}</div>` : ''}
      ${q.auto || q.sayBtn ? `<div class="row" style="justify-content:center;margin-bottom:12px"><button id="exSay">${q.auto ? 'Ouvir de novo' : 'Ouvir'}</button></div>` : ''}
      <div class="opts">${q.o.map((o, i) => {
        let c = ''; if (answered) { if (o === q.a) c = 'right'; else if (o === EX.ans) c = 'wrong'; }
        return `<button class="${c}${q.cjkOpts ? cjk : ''}" data-opt="${i}" ${answered ? 'disabled' : ''}>${esc(o)}</button>`;
      }).join('')}</div>`;
  } else if (q.k === 'ord') {
    body += `<div class="qp">${esc(q.p)}</div>
      <div class="tok">${q.picked.map((t, i) => `<button class="${cjk}" data-unpick="${i}" ${answered ? 'disabled' : ''}>${esc(q.toks[t])}</button>`).join('') || '<span class="mute small" style="padding:10px">Toque nas palavras na ordem certa</span>'}</div>
      <div class="tok">${q.toks.map((t, i) => (q.picked.includes(i) ? '' : `<button class="${cjk}" data-pick="${i}" ${answered ? 'disabled' : ''}>${esc(t)}</button>`)).join('')}</div>
      ${answered ? '' : `<button class="pri" id="ordCheck" ${q.picked.length === q.toks.length ? '' : 'disabled'}>Verificar</button>`}`;
  } else if (q.k === 'type') {
    body += `<div class="qp">${esc(q.p)}</div><p class="mute small">${esc(q.s || '')}</p>
      <form id="typeForm" class="row"><input id="typeIn" autocomplete="off" class="${cjk}" style="flex:1;font-size:22px" ${answered ? 'disabled' : ''} value="${answered ? esc(EX.ans) : ''}"><button class="pri" ${answered ? 'disabled' : ''}>Verificar</button></form>
      ${answered ? '' : '<button id="typeSkip" style="margin-top:8px">Não sei</button>'}`;
  } else if (q.k === 'spk') {
    body += `<div class="qp">Fale em voz alta</div><div class="qbig${cjk}">${esc(q.target)}</div>
      <p style="text-align:center"><span style="color:var(--redt);font-weight:600;font-size:20px">${esc(q.r)}</span><br><span class="mute">${esc(q.m)}</span></p>
      <div class="row" style="justify-content:center"><button id="exSayT">Ouvir modelo</button>${canListen && !answered ? `<button class="pri" id="micBtn">${rec ? 'Ouvindo… toque para parar' : 'Gravar minha fala'}</button>` : ''}</div>
      <p class="small mute" style="text-align:center" id="micOut">${q.heard ? 'Reconhecido: ' + esc(q.heard) : canListen ? 'O reconhecimento de fala é uma ajuda; confie também no seu ouvido.' : 'Ouça o modelo, repita 3 vezes e avalie a sua pronúncia.'}</p>
      ${answered ? '' : '<div class="row" style="justify-content:center"><button class="ok" data-self="1">Pronunciei bem</button><button data-self="0">Preciso treinar</button></div>'}`;
  }
  if (answered) body += `<div class="fb ${q._ok ? 'y' : 'n'}">${q._ok ? 'Correto!' : 'Ainda não.'} ${esc(q.x || '')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="pri" id="exNext">Continuar</button></div>`;

  box.innerHTML = `<div class="row" style="justify-content:space-between"><button id="exQuit">Sair</button><span class="mute small">${esc(SKN[q.skill] || '')} · ${EX.i + 1}/${EX.qs.length}</span></div>
    <div class="bar" style="margin-top:10px"><i style="width:${EX.i / EX.qs.length * 100}%"></i></div><div class="qbox">${body}</div>`;
  if (!answered && q.auto && !q._said) { q._said = 1; setTimeout(() => say(q.auto), 250); }
}

function answer(ok, given) {
  const q = EX.qs[EX.i];
  q._ok = ok; EX.ans = given ?? ''; if (ok) EX.ok++;
  const st = prof().stats;
  for (const k of EX.skill === 'misto' ? [q.skill, 'misto'] : [q.skill]) { st[k] = st[k] || { ok: 0, n: 0 }; st[k].n++; if (ok) st[k].ok++; }
  stopRec(); save(); renderEx();
}

function next() {
  EX.i++; EX.ans = null;
  if (EX.i >= EX.qs.length) { dayLog().ex++; save(); checkDone(); }
  renderEx();
}

function stopRec() { if (rec) { try { rec.stop(); } catch { /* já parado */ } rec = null; } }

function mic() {
  const q = EX && EX.qs[EX.i];
  if (!q || q.k !== 'spk') return;
  if (rec) { stopRec(); renderEx(); return; }
  q.heard = '';
  rec = listen({
    onPartial: (t) => { const o = $('#micOut'); if (o) o.textContent = 'Ouvindo: ' + t; },
    onFinal: (alts) => {
      q.heard = alts[0];
      const hit = alts.some((a) => norm(a).includes(norm(q.target)));
      q.x = hit ? 'Reconhecido como “' + alts[0] + '”.' : 'Reconhecido: “' + alts[0] + '”. Compare com o modelo e tente de novo, ou avalie você mesma.';
      if (hit && EX.ans === null) answer(true, alts[0]); else { stopRec(); renderEx(); }
    },
    onEnd: () => { rec = null; if (EX && EX.ans === null) renderEx(); },
    onError: (e) => { rec = null; const o = $('#micOut'); if (o) o.textContent = e === 'not-allowed' ? 'Microfone não autorizado; use a autoavaliação.' : 'Não foi possível ouvir agora (' + e + ').'; }
  });
  renderEx();
}

export function click(t, d) {
  if (d.start) { EXLVL = $('#exLvl').value; start(d.start); return true; }
  if (!EX) return false;
  const q = EX.qs[EX.i];
  if (d.opt !== undefined) { const o = q.o[+d.opt]; answer(o === q.a, o); return true; }
  if (d.pick !== undefined) { q.picked.push(+d.pick); renderEx(); return true; }
  if (d.unpick !== undefined) { q.picked.splice(+d.unpick, 1); renderEx(); return true; }
  if (d.self !== undefined) { answer(d.self === '1', ''); return true; }
  const acts = {
    exQuit: () => { stopRec(); EX = null; render(); },
    exBack: () => { EX = null; render(); },
    exAgain: () => { const s = EX.skill; EX = null; start(s); },
    exNext: next,
    exSay: () => say(q.auto || q.sayBtn),
    exSayP: () => say(q.passage.x),
    exSayT: () => say(q.target),
    ordCheck: () => { const g = q.picked.map((i) => q.toks[i]).join(q.join); q.x = 'Resposta: ' + q.ans; answer(norm(g) === norm(q.ans), g); },
    typeSkip: () => answer(false, ''),
    micBtn: mic
  };
  if (acts[t.id]) { acts[t.id](); return true; }
  return false;
}

export function change(t) {
  if (t.id !== 'exLvl') return false;
  EXLVL = t.value; render(); return true;
}

export function submit(f) {
  if (f.id !== 'typeForm' || !EX) return false;
  const q = EX.qs[EX.i], v = $('#typeIn').value;
  answer(q.ans.some((a) => norm(a) === norm(v)), v);
  return true;
}
