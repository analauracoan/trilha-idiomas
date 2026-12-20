// Avisos na tela, cópia e download de arquivos.
import { $ } from './utils.js';

let toastT;
export function toast(text, withButton = false) {
  $('#toastTx').textContent = text;
  $('#toastBtn').hidden = !withButton;
  $('#toast').classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => $('#toast').classList.remove('on'), withButton ? 20000 : 3500);
}

export function download(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function readFile(input) {
  return new Promise((resolve, reject) => {
    const f = input.files && input.files[0];
    if (!f) return reject(new Error('Nenhum arquivo escolhido.'));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    r.readAsText(f);
  });
}
