// Estado do app: carregado do navegador (localStorage) e, se houver login,
// sincronizado com o Firebase (veja sync.js).
import { BUILTIN } from './content/index.js';
import { today } from './utils.js';

const KEY = 'trilha-idiomas-v1';
export const blank = () => ({ v: 1, lang: 'zh', p: {}, custom: {}, rem: [{ t: '19:00', on: true }], rate: 0.85, fired: {}, upd: 0 });

export let S;
try { S = { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { S = blank(); }

const listeners = new Set();
export const onSave = (fn) => listeners.add(fn);

// Substitui o estado inteiro (backup restaurado ou dados vindos da nuvem).
export function replaceState(next, { silent = false } = {}) {
  S = { ...blank(), ...next };
  persistLocal();
  if (!silent) listeners.forEach((fn) => fn(S));
}

function persistLocal() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* armazenamento cheio ou bloqueado */ }
}

export function save() {
  S.upd = Date.now();
  persistLocal();
  listeners.forEach((fn) => fn(S));
}

// Mantém no máximo ~400 dias de histórico por idioma.
export function trimLogs() {
  for (const p of Object.values(S.p)) {
    const ks = Object.keys(p.log).sort();
    ks.slice(0, Math.max(0, ks.length - 400)).forEach((k) => delete p.log[k]);
  }
}

// ---------- idioma ativo ----------
const PREP = {};
export function lang(id = S.lang) {
  const lg = S.custom[id] || BUILTIN[id] || BUILTIN.zh;
  if (PREP[lg.id] && PREP[lg.id].src === lg) return PREP[lg.id].v;
  const deck = (lg.deck || []).map((c) => ({ ...c, id: lg.id + ':' + c.l + ':' + c.w }));
  const v = { ...lg, deck, grammar: lg.grammar || [], reading: lg.reading || [], writing: lg.writing || [], acts: lg.acts || {}, join: lg.join ?? ' ' };
  PREP[lg.id] = { src: lg, v };
  return v;
}
export const languageIds = () => [...Object.keys(BUILTIN), ...Object.keys(S.custom).filter((k) => !BUILTIN[k])];
export const languageName = (k) => (S.custom[k] || BUILTIN[k]).name;

// Perfil (progresso) do idioma ativo.
export function prof() {
  if (!S.p[S.lang]) {
    const lg = lang(), n = lg.levels.length, d = new Date();
    d.setMonth(d.getMonth() + 6);
    const exam = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    S.p[S.lang] = {
      set: { cur: lg.levels[0].id, target: lg.levels[Math.min(2, n - 1)].id, exam, min: 45, days: 6, focus: [], newDay: 10, exGoal: 2 },
      cards: {}, units: {}, log: {}, stats: {}
    };
  }
  return S.p[S.lang];
}

export const li = (id) => Math.max(0, lang().levels.findIndex((l) => l.id === id));

export function dayLog(d = today()) {
  const p = prof();
  return p.log[d] || (p.log[d] = { sec: 0, rev: 0, neu: 0, ex: 0, acts: [] });
}
