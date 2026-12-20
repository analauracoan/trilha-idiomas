// Tela "Ajustes": conta/sincronização, lembretes, áudio, pacotes de idiomas e backup.
import { $, esc, today } from '../utils.js';
import { S, prof, lang, save, replaceState } from '../store.js';
import { TEMPLATE, validatePack } from '../content/index.js';
import { voiceFor } from '../speech.js';
import { toast, download, readFile } from '../ui.js';
import { sync, configured, signIn, signInGoogle, signOut, reconcile, finishEmailLink } from '../sync.js';
import { askPermission, downloadIcs } from '../reminders.js';
import { app } from '../app.js';

let finishing = false; // link do e-mail aberto em outro aparelho: falta confirmar o e-mail

const ERRORS = {
  'auth/invalid-email': 'e-mail inválido.',
  'auth/invalid-action-code': 'o link expirou ou já foi usado. Peça um novo.',
  'auth/expired-action-code': 'o link expirou. Peça um novo.',
  'auth/unauthorized-domain': 'este endereço não está nos domínios autorizados do Firebase (veja o README).',
  'auth/operation-not-allowed': 'o método de login não foi ativado no Firebase (veja o README).',
  'auth/too-many-requests': 'muitas tentativas. Espere alguns minutos.',
  'permission-denied': 'o banco recusou a gravação. Confira as regras do Firestore (veja o README).'
};
const errText = (e) => ERRORS[e && e.code] || (e && (e.code || e.message)) || 'erro desconhecido';

export function showLoginError(e) {
  const m = $('#loginMsg'); if (!m) return;
  m.className = 'small err'; m.textContent = 'Não foi possível entrar: ' + errText(e);
}
export function askEmailToFinish() {
  finishing = true;
  if (app.route === 'ajustes') render();
  const m = $('#loginMsg');
  m.className = 'small'; m.textContent = 'Você abriu o link em outro aparelho. Digite o mesmo e-mail para concluir o login.';
  $('#loginSubmit').textContent = 'Concluir login';
}

export const syncLabel = () => ({
  local: 'Salvo neste navegador. A sincronização na nuvem não foi configurada neste site (veja o README).',
  offline: 'Salvo neste navegador. Entre com seu e-mail para guardar o progresso na nuvem e usar em vários aparelhos.',
  saving: 'Sincronizando…',
  synced: 'Sincronizado na nuvem: o progresso aparece em qualquer aparelho em que você entrar.',
  error: 'Salvo neste navegador; a sincronização falhou (' + (ERRORS[sync.lastError] || sync.lastError) + '). Tentaremos de novo.'
}[sync.status]);

export function renderAccount() {
  if (!$('#syncMsg')) return;
  $('#syncMsg').textContent = syncLabel();
  $('#loginForm').hidden = !configured || !!sync.user;
  $('#loggedBox').hidden = !sync.user;
  if (sync.user) $('#userEmail').textContent = sync.user.email || '';
}

export function render() {
  const p = prof();
  renderAccount();
  $('#remList').innerHTML = S.rem.map((r, i) => `<div class="rem">
    <input type="time" id="rem${i}" value="${esc(r.t)}" data-remt="${i}" aria-label="Horário do lembrete ${i + 1}">
    <label class="row small"><input type="checkbox" id="remon${i}" data-remon="${i}" ${r.on ? 'checked' : ''} style="width:22px;min-height:22px"> ativo</label>
    <button data-remdel="${i}" aria-label="Remover lembrete">Remover</button></div>`).join('') || '<p class="small mute">Nenhum lembrete.</p>';
  $('#rate').value = S.rate; $('#rateV').textContent = (+S.rate).toFixed(2).replace('.', ',') + '×';
  $('#newCap').value = p.set.newDay; $('#exGoal').value = p.set.exGoal;
  const v = voiceFor(lang().speech || '');
  $('#voiceMsg').textContent = v ? 'Voz em uso: ' + v.name : 'Nenhuma voz para ' + lang().name + ' foi encontrada neste aparelho; instale uma voz do idioma nas configurações do sistema para os exercícios de áudio.';
  try {
    $('#notifMsg').textContent = 'Notificações do navegador: ' + ({ granted: 'permitidas', denied: 'bloqueadas', default: 'ainda não permitidas' }[Notification.permission] || 'indisponíveis');
  } catch { $('#notifMsg').textContent = 'Este navegador não oferece notificações; os avisos aparecem dentro do app.'; }
}

function importPackText(txt) {
  try {
    const o = validatePack(JSON.parse(txt));
    S.custom[o.id] = o; S.lang = o.id; save();
    $('#packIn').value = '';
    $('#packMsg').textContent = 'Pacote "' + o.name + '" importado com ' + lang().deck.length + ' palavras.';
    app.onLanguageChange();
  } catch (err) { $('#packMsg').textContent = 'Não foi possível importar: ' + (err.message || 'JSON inválido.'); }
}

function restore(txt) {
  try {
    const o = JSON.parse(txt);
    if (!o || !o.p) throw new Error();
    replaceState(o); save();
    $('#bkMsg').textContent = 'Backup restaurado.';
    app.onLanguageChange();
  } catch { $('#bkMsg').textContent = 'Arquivo inválido: use um backup gerado por este app.'; }
}

export function click(t, d) {
  if (d.remdel !== undefined) { S.rem.splice(+d.remdel, 1); save(); render(); return true; }
  const acts = {
    remAdd: () => { S.rem.push({ t: '08:00', on: true }); save(); render(); },
    notifBtn: () => askPermission().then(render).catch((e) => toast(e.message)),
    icsBtn: downloadIcs,
    packAdd: () => importPackText($('#packIn').value),
    packTpl: () => download('modelo-pacote-idioma.json', JSON.stringify(TEMPLATE, null, 2)),
    bkDown: () => download('trilha-idiomas-backup-' + today() + '.json', JSON.stringify(S)),
    syncNow: () => reconcile(),
    googleBtn: () => signInGoogle().catch(showLoginError),
    logoutBtn: () => signOut().then(() => toast('Você saiu. O progresso continua salvo neste aparelho.')),
    resetBtn: () => {
      if (t.dataset.arm) {
        delete S.p[S.lang]; save(); app.onLanguageChange();
        $('#bkMsg').textContent = 'Progresso de ' + lang().name + ' zerado.';
      } else {
        t.dataset.arm = 1; t.textContent = 'Toque de novo para confirmar';
        setTimeout(() => { if (t.isConnected) { delete t.dataset.arm; t.textContent = 'Zerar progresso deste idioma'; } }, 5000);
      }
    }
  };
  if (acts[t.id]) { acts[t.id](); return true; }
  return false;
}

export function change(t) {
  const st = prof().set;
  if (t.dataset.remt !== undefined) S.rem[+t.dataset.remt].t = t.value;
  else if (t.dataset.remon !== undefined) S.rem[+t.dataset.remon].on = t.checked;
  else if (t.id === 'newCap') { st.newDay = Math.max(0, Math.min(100, +t.value | 0)); app.onLanguageChange(true); }
  else if (t.id === 'exGoal') st.exGoal = Math.max(0, Math.min(10, +t.value | 0));
  else if (t.id === 'packFile') { readFile(t).then(importPackText).catch((e) => ($('#packMsg').textContent = e.message)); t.value = ''; return true; }
  else if (t.id === 'bkFile') { readFile(t).then(restore).catch((e) => ($('#bkMsg').textContent = e.message)); t.value = ''; return true; }
  else return false;
  save(); return true;
}

export function input(t) {
  if (t.id !== 'rate') return false;
  S.rate = +t.value; $('#rateV').textContent = (+t.value).toFixed(2).replace('.', ',') + '×'; save(); return true;
}

export function submit(f) {
  if (f.id !== 'loginForm') return false;
  const email = $('#loginEmail').value.trim(), msg = $('#loginMsg');
  msg.className = 'small';
  if (finishing) {
    msg.textContent = 'Entrando…';
    finishEmailLink(email).then(() => { finishing = false; msg.textContent = ''; $('#loginSubmit').textContent = 'Receber link de acesso'; }).catch(showLoginError);
    return true;
  }
  msg.textContent = 'Enviando…';
  signIn(email)
    .then(() => { msg.textContent = 'Pronto! Abra o link que enviamos para ' + email + '. Confira também a caixa de spam.'; })
    .catch((e) => { msg.className = 'small err'; msg.textContent = 'Não foi possível enviar: ' + errText(e); });
  return true;
}
