// Funções utilitárias usadas em todo o app.
export const $ = (s) => document.querySelector(s);

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const pad = (n) => String(n).padStart(2, '0');

// Datas sempre no fuso local (nunca toISOString, que usa UTC).
export const dstr = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const today = () => dstr(new Date());
export const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
export const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
export const fmtDate = (s) => parseD(s).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

export const shuffle = (a) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const pick = (a, n) => shuffle(a).slice(0, n);

// Normaliza respostas digitadas/faladas: ignora espaços, pontuação e maiúsculas.
export const norm = (s) =>
  String(s).toLowerCase().normalize('NFC').replace(/[\s.,!?;:，。！？；：、'"“”‘’()（）-]/g, '');
