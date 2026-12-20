// Lembretes: aviso dentro do app, notificação do navegador e arquivo .ics para a agenda.
import { S, save, lang } from './store.js';
import { pad, today } from './utils.js';
import { dayPct } from './goals.js';
import { toast, download } from './ui.js';

async function notify(body) {
  try {
    if (Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) reg.showNotification('Trilha de idiomas', { body, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'lembrete' });
    else new Notification('Trilha de idiomas', { body });
  } catch { /* sem suporte */ }
}

export function checkReminders() {
  const n = new Date(), hm = pad(n.getHours()) + ':' + pad(n.getMinutes()), d = today();
  S.rem.forEach((r) => {
    if (r.on && r.t === hm && !S.fired[d + r.t]) {
      S.fired[d + r.t] = 1;
      // limpa registros antigos de lembretes disparados
      Object.keys(S.fired).filter((k) => k.slice(0, 10) < d).forEach((k) => delete S.fired[k]);
      save();
      const msg = 'Hora de estudar ' + lang().name + '! Sua meta de hoje está em ' + Math.round(dayPct() * 100) + '%.';
      toast(msg, true);
      notify(msg);
    }
  });
}

export async function askPermission() {
  if (!('Notification' in window)) throw new Error('Este navegador não oferece notificações.');
  return Notification.requestPermission();
}

// Gera eventos diários recorrentes, um por horário ativo, com alarme na hora.
export function downloadIcs() {
  const on = S.rem.filter((r) => r.on);
  if (!on.length) { toast('Ative pelo menos um horário.'); return; }
  const d = new Date(), ymd = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ev = on.map((r, i) => {
    const hm = r.t.replace(':', '') + '00';
    return [
      'BEGIN:VEVENT', `UID:trilha-${ymd}-${i}-${hm}@trilha-idiomas`, `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T${hm}`, 'DURATION:PT30M', 'RRULE:FREQ=DAILY',
      `SUMMARY:Estudar ${lang().name}`, 'DESCRIPTION:Abra a Trilha de idiomas e cumpra a meta do dia.',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora de estudar', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'
    ].join('\r\n');
  });
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Trilha de idiomas//PT-BR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  download('lembretes-estudo.ics', ics, 'text/calendar');
}
