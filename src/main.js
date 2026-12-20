// Ponto de entrada: navegação, cabeçalho, eventos globais e inicialização.
import { $, esc, today } from './utils.js';
import { S, save, lang, prof, dayLog, languageIds, languageName, onSave } from './store.js';
import { streak, checkDone } from './goals.js';
import { initVoices } from './speech.js';
import { initSync, onSync, sync, finishEmailLink } from './sync.js';
import { checkReminders } from './reminders.js';
import { app } from './app.js';
import * as hoje from './views/hoje.js';
import * as trilha from './views/trilha.js';
import * as plano from './views/plano.js';
import * as cartoes from './views/cartoes.js';
import * as praticar from './views/praticar.js';
import * as progresso from './views/progresso.js';
import * as ajustes from './views/ajustes.js';

const VIEWS = { hoje, trilha, plano, cartoes, praticar, progresso, ajustes };

function go() {
  const h = location.hash.slice(1);
  app.route = VIEWS[h] ? h : 'hoje';
  praticar.clearFinished();
  Object.keys(VIEWS).forEach((v) => $('#v-' + v).classList.toggle('on', v === app.route));
  document.querySelectorAll('#tabs a').forEach((a) =>
    a.getAttribute('href') === '#' + app.route ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  render();
}

function render() {
  renderHeader();
  VIEWS[app.route].render();
}

function renderHeader() {
  const lg = lang();
  $('#langSel').innerHTML = languageIds().map((k) => `<option value="${esc(k)}"${k === S.lang ? ' selected' : ''}>${esc(languageName(k))}</option>`).join('');
  $('#sub').textContent = lg.name + ' · ' + lg.exam;
  $('#logo').textContent = lg.logo || lg.name.slice(0, 2);
  $('#logo').style.fontSize = (lg.logo || '').length > 1 ? '24px' : '36px';
  const s = streak();
  $('#streakChip').textContent = s + (s === 1 ? ' dia seguido' : ' dias seguidos');
  $('#syncChip').textContent = { local: 'Só neste aparelho', offline: 'Entrar para salvar na nuvem', saving: 'Sincronizando…', synced: 'Salvo na nuvem', error: 'Sem conexão' }[sync.status];
  document.title = 'Trilha de idiomas · ' + lg.name;
}

app.render = render;
app.renderHeader = renderHeader;
// Chamado quando o idioma, o estado ou o escopo de cartões mudam por inteiro.
app.onLanguageChange = (keepView) => { cartoes.resetCards(); praticar.resetExercises(); prof(); keepView ? renderHeader() : render(); };

// ---------- eventos (delegados para a tela atual) ----------
addEventListener('hashchange', go);
$('#langSel').addEventListener('change', (e) => { S.lang = e.target.value; save(); app.onLanguageChange(); });

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (d.go) {
    location.hash = d.go;
    if (d.skill) setTimeout(() => praticar.start(d.skill), 0);
    return;
  }
  if (d.act !== undefined) { hoje.toggleAct(d.act); render(); return; }
  if (t.id === 'toastBtn') { $('#toast').classList.remove('on'); location.hash = '#hoje'; return; }
  VIEWS[app.route].click?.(t, d);
});
document.addEventListener('change', (e) => VIEWS[app.route].change?.(e.target));
document.addEventListener('input', (e) => VIEWS[app.route].input?.(e.target));
document.addEventListener('submit', (e) => { e.preventDefault(); VIEWS[app.route].submit?.(e.target); });
document.addEventListener('keydown', (e) => {
  if (app.route === 'cartoes' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) cartoes.key(e);
});

// ---------- tempo de estudo ativo ----------
// Conta 5 s a cada 5 s enquanto a pessoa interage com Flashcards ou Praticar.
let lastAct = Date.now();
['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => (lastAct = Date.now()), true));
setInterval(() => {
  if (document.visibilityState === 'visible' && Date.now() - lastAct < 60000 && (app.route === 'cartoes' || app.route === 'praticar')) {
    const L = dayLog(); L.sec += 5; save();
    if (L.sec % 300 === 0) checkDone();
  }
}, 5000);
setInterval(checkReminders, 20000);

// ---------- sincronização e PWA ----------
let lastDay = today();
onSync(() => { renderHeader(); if (app.route === 'ajustes') ajustes.renderAccount(); });
onSave(() => { if (today() !== lastDay) { lastDay = today(); render(); } });
// Quando dados chegam da nuvem, o estado é substituído: redesenha tudo.
onSync((s) => { if (s.pulled) { s.pulled = false; app.onLanguageChange(true); render(); } });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

initVoices(() => app.route === 'ajustes' && ajustes.render());
prof();
go();
initSync();
// Conclui o login se a página foi aberta pelo link do e-mail.
finishEmailLink().then((r) => {
  if (r === 'ok') { location.hash = '#ajustes'; }
  if (r === 'need-email') { location.hash = '#ajustes'; ajustes.askEmailToFinish(); }
}).catch((e) => { location.hash = '#ajustes'; ajustes.showLoginError(e); });
