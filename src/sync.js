// Sincronização na nuvem com Firebase (Authentication + Firestore).
// Sem as variáveis VITE_FIREBASE_* o app fica só no navegador.
// Cada pessoa tem um documento users/{uid} com o progresso inteiro (JSON) e um carimbo de tempo.
// Estratégia: "última gravação vence", comparando S.upd (ms).
// O Firebase é carregado sob demanda (import dinâmico) para a abertura do app ficar leve.
import { S, replaceState, onSave, trimLogs } from './store.js';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID
};
export const configured = !!(config.apiKey && config.authDomain && config.projectId);

let auth = null, db = null, A = null, F = null, loading = null;
function load() {
  if (!configured) return Promise.resolve(false);
  return loading || (loading = Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]).then(([app, a, f]) => {
    const fb = app.initializeApp(config);
    A = a; F = f;
    auth = a.getAuth(fb); auth.languageCode = 'pt-BR';
    db = f.getFirestore(fb);
    return true;
  }));
}

export const sync = { user: null, status: configured ? 'offline' : 'local', lastError: '', pulled: false };
const subs = new Set();
export const onSync = (fn) => subs.add(fn);
const emit = () => subs.forEach((fn) => fn(sync));

let pushT = null, ready = false;
const EMAIL_KEY = 'trilha-email-login';
const userDoc = () => F.doc(db, 'users', sync.user.uid);
const fail = (e) => { sync.status = 'error'; sync.lastError = e.code || e.message || String(e); emit(); };

export async function push() {
  if (!db || !sync.user || !ready) return;
  try {
    sync.status = 'saving'; emit();
    trimLogs();
    await F.setDoc(userDoc(), { state: JSON.stringify(S), updatedAt: S.upd || Date.now() });
    sync.status = 'synced'; sync.lastError = ''; emit();
  } catch (e) { fail(e); }
}

// Traz da nuvem se lá estiver mais novo; senão envia o que está no aparelho.
export async function reconcile() {
  if (!db || !sync.user) return;
  try {
    sync.status = 'saving'; emit();
    const snap = await F.getDoc(userDoc());
    ready = true;
    const remote = snap.exists() ? snap.data() : null;
    if (remote && (remote.updatedAt || 0) > (S.upd || 0)) {
      replaceState(JSON.parse(remote.state));
      sync.status = 'synced'; sync.pulled = true; emit();
    } else {
      await push();
    }
  } catch (e) { fail(e); }
}

// Login por link enviado ao e-mail (sem senha).
export async function signIn(email) {
  await load();
  await A.sendSignInLinkToEmail(auth, email, { url: location.origin + location.pathname, handleCodeInApp: true });
  try { localStorage.setItem(EMAIL_KEY, email); } catch { /* sem armazenamento */ }
}

// Login com a conta Google (janela; se o navegador bloquear, redireciona).
export async function signInGoogle() {
  await load();
  const provider = new A.GoogleAuthProvider();
  try { await A.signInWithPopup(auth, provider); }
  catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) await A.signInWithRedirect(auth, provider);
    else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') throw e;
  }
}

export async function signOut() {
  await push();
  ready = false;
  await A.signOut(auth);
}

// Conclui o login quando a pessoa abre o link do e-mail.
// Devolve 'need-email' se o link foi aberto em outro aparelho (aí o e-mail precisa ser digitado de novo).
export async function finishEmailLink(typedEmail) {
  if (!configured || !/[?&]oobCode=/.test(location.search)) return 'none';
  await load();
  if (!A.isSignInWithEmailLink(auth, location.href)) return 'none';
  let email = typedEmail;
  try { email = email || localStorage.getItem(EMAIL_KEY); } catch { /* sem armazenamento */ }
  if (!email) return 'need-email';
  await A.signInWithEmailLink(auth, email, location.href);
  try { localStorage.removeItem(EMAIL_KEY); } catch { /* sem armazenamento */ }
  history.replaceState(null, '', location.pathname + '#ajustes');
  return 'ok';
}

export function initSync() {
  // Toda gravação local agenda um envio (com atraso para juntar alterações).
  onSave(() => { if (!sync.user || !ready) return; clearTimeout(pushT); pushT = setTimeout(push, 1500); });
  if (!configured) { emit(); return; }
  load().then(() => A.onAuthStateChanged(auth, (u) => {
    const changed = (u && u.uid) !== (sync.user && sync.user.uid);
    sync.user = u;
    if (!u) { ready = false; sync.status = 'offline'; emit(); return; }
    if (changed) reconcile();
  })).catch(fail);
  // Ao voltar para a aba, busca alterações feitas em outro aparelho.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sync.user) reconcile(); });
  addEventListener('online', () => sync.user && reconcile());
}
