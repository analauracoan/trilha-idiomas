// Voz (síntese de fala) e reconhecimento de fala do navegador.
import { S, lang } from './store.js';
import { toast } from './ui.js';

let voices = [];
const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch { voices = []; } };
export function initVoices(onChange) {
  try { loadVoices(); speechSynthesis.onvoiceschanged = () => { loadVoices(); onChange && onChange(); }; } catch { /* sem suporte */ }
}
export const voiceFor = (code) =>
  voices.find((v) => v.lang.replace('_', '-').toLowerCase() === code.toLowerCase()) ||
  voices.find((v) => v.lang.toLowerCase().startsWith(code.slice(0, 2)));

export function say(text) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang().speech || 'zh-CN';
    const v = voiceFor(u.lang);
    if (v) u.voice = v;
    u.rate = S.rate || 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch { toast('A voz não está disponível neste navegador.'); }
}

// Reconhecimento de fala (Chrome, Edge e Safari). Reconhece no idioma estudado.
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = !!Rec;

export function listen({ onPartial, onFinal, onEnd, onError }) {
  if (!Rec) return null;
  const r = new Rec();
  r.lang = lang().speech || 'zh-CN';
  r.interimResults = true;
  r.maxAlternatives = 3;
  r.onresult = (e) => {
    const res = e.results[e.results.length - 1];
    const alts = [...res].map((a) => a.transcript);
    res.isFinal ? onFinal(alts) : onPartial(alts[0]);
  };
  r.onerror = (e) => onError && onError(e.error);
  r.onend = () => onEnd && onEnd();
  try { r.start(); } catch (e) { onError && onError('start'); return null; }
  return r;
}
