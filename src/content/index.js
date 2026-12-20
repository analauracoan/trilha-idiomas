// Conteúdo embutido. Para incluir um idioma novo no código, crie um JSON
// no mesmo formato (veja TEMPLATE) e adicione-o em BUILTIN.
// Pela interface, também é possível importar pacotes em Ajustes.
import zh from './zh.json';
import en from './en.json';
import es from './es.json';
import ja from './ja.json';

export const BUILTIN = { zh, en, es, ja };

export const SKILLS = [
  { k: 'vocab', n: 'Vocabulário', h: '词', d: 'Palavra ↔ significado' },
  { k: 'gram', n: 'Gramática', h: '法', d: 'Estruturas da prova' },
  { k: 'leit', n: 'Leitura', h: '读', d: 'Textos com perguntas' },
  { k: 'escr', n: 'Escrita', h: '写', d: 'Montar frases e digitar' },
  { k: 'aud', n: 'Compreensão auditiva', h: '听', d: 'Ouvir e escolher' },
  { k: 'pron', n: 'Pronúncia', h: '说', d: 'Tons e fala' },
  { k: 'misto', n: 'Simulado misto', h: '考', d: 'Um pouco de tudo' }
];
export const SKN = Object.fromEntries(SKILLS.map((s) => [s.k, s.n]));
export const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// Modelo de pacote de idioma (baixado em Ajustes > Baixar modelo).
export const TEMPLATE = {
  id: 'fr', name: 'Francês', exam: 'DELF / DALF', speech: 'fr-FR', join: ' ', logo: 'Fr',
  note: 'Trilha pelos níveis do DELF/DALF.',
  levels: [
    { id: 'a1', name: 'A1', stage: 'Básico', words: 600, desc: 'Apresentações e frases simples.', units: ['Être et avoir', 'Présent'] },
    { id: 'a2', name: 'A2', stage: 'Básico', words: 1200, desc: 'Rotina e passado.', units: ['Passé composé'] }
  ],
  deck: [
    { l: 'a1', w: 'bonjour', r: 'bɔ̃.ʒuʁ', m: 'bom dia, olá', ex: 'Bonjour, je m’appelle Ana.', exm: 'Olá, eu me chamo Ana.' },
    { l: 'a2', w: 'déjà', r: 'de.ʒa', m: 'já' }
  ],
  grammar: [['a1', 'Je ___ étudiante.', ['suis', 'es', 'est'], 0, 'Être na 1ª pessoa: je suis.']],
  reading: [{ l: 'a1', t: 'Moi', x: 'Je m’appelle Ana. J’habite au Brésil.', tr: 'Eu me chamo Ana. Moro no Brasil.', qs: [['Où habite Ana ?', ['Au Brésil', 'En France', 'Au Canada'], 0]] }],
  writing: [['a1', 'Eu sou estudante.', ['Je', 'suis', 'étudiante']]],
  acts: { a1: ['Apresente-se em voz alta em francês'] }
};

// Valida e limpa um pacote vindo do usuário.
export function validatePack(o) {
  if (!o || typeof o.id !== 'string' || !/^[a-z0-9-]{2,20}$/.test(o.id)) throw new Error('O pacote precisa de um "id" com letras minúsculas (ex.: "fr").');
  if (!o.name || !Array.isArray(o.levels) || !o.levels.length || !Array.isArray(o.deck)) throw new Error('O pacote precisa de "name", "levels" e "deck".');
  o.levels = o.levels.map((l) => {
    if (!l.id || !l.name) throw new Error('Cada nível precisa de "id" e "name".');
    return { id: String(l.id), name: String(l.name), stage: String(l.stage || ''), words: +l.words || 0, desc: String(l.desc || ''), units: Array.isArray(l.units) ? l.units.map(String) : [] };
  });
  o.deck = o.deck.filter((c) => c && c.l && c.w).map((c) => ({ l: String(c.l), w: String(c.w), r: String(c.r || ''), m: String(c.m || ''), ...(c.ex ? { ex: String(c.ex) } : {}), ...(c.exm ? { exm: String(c.exm) } : {}) }));
  const base = BUILTIN[o.id];
  if (base && !o.levels.every((l) => base.levels.some((x) => x.id === l.id))) throw new Error('Para substituir ' + base.name + ', use os mesmos ids de nível.');
  return o;
}
