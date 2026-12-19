/** "1.10.0" é mais nova que "1.9.2": compara número a número. */
export function eMaisNova(remota: string, local: string): boolean {
  const partes = (v: string) => {
    const n = (v.match(/\d+/g) ?? []).slice(0, 3).map(Number);
    while (n.length < 3) n.push(0);
    return n;
  };
  const r = partes(remota);
  const l = partes(local);
  for (let i = 0; i < 3; i++) if (r[i] !== l[i]) return r[i] > l[i];
  return false;
}

/** Tira o "v" da tag: "v1.3.0" → "1.3.0" */
export function versaoDaTag(tag: string) {
  return tag.trim().replace(/^v/i, '');
}

/**
 * Notas da release (Markdown) em texto simples, sem tabelas nem links. Para a seção
 * "Novidades", que mostra só o que mudou.
 */
export function notasSimples(md: string): string {
  const saida: string[] = [];
  let pularSecao = false;
  for (const bruta of md.replace(/\r/g, '').split('\n')) {
    let linha = bruta.trim();
    // A seção "Qual arquivo baixar" é para quem baixa pelo GitHub; na loja não faz sentido
    if (/^#+\s/.test(linha)) {
      pularSecao = /baixar|download|instala/i.test(linha) && !/novidade/i.test(linha);
      // "Novidades" já é o título da seção na loja
      if (pularSecao || /^#+\s*[^\p{L}]*(novidades|o que mudou|what'?s new)\s*$/iu.test(linha)) continue;
    }
    if (pularSecao) continue;
    if (linha.startsWith('|') || (linha !== '' && /^[-|: ]+$/.test(linha))) continue;
    linha = linha
      .replace(/^#+\s*/, '')
      .replace(/^>\s*/, '')
      .replace(/^[-*]\s+/, '• ')
      .replace(/\*\*|__|`/g, '')
      .replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,:;!?]|$)/g, '$1$2')
      .replace(/!\[[^\]]*]\([^)]+\)/g, '')
      .replace(/\[([^\]]+)]\([^)]+\)/g, '$1')
      // emojis decorativos no começo de títulos ("✨ Novidades")
      .replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '');
    if (linha !== '' || (saida.at(-1) ?? '') !== '') saida.push(linha);
  }
  return saida.join('\n').trim();
}

/** 41020611 → "39,1 MB" */
export function tamanho(bytes: number) {
  if (!bytes) return '—';
  const mb = bytes / (1024 * 1024);
  return `${mb.toLocaleString('pt-BR', { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB`;
}

const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

/** Data curta: "16 de nov." (ou "16 de nov. de 2025" em outro ano) */
export function dataCurta(iso: string | number) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const ano = d.getFullYear() === new Date().getFullYear() ? '' : ` de ${d.getFullYear()}`;
  return `${d.getDate()} de ${MESES[d.getMonth()]}${ano}`;
}

/** "há 3 dias", "hoje", "ontem" — para a data da versão */
export function haQuanto(iso: string | number) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const inicio = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dias = Math.round((inicio(new Date()) - inicio(d)) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 7) return `há ${dias} dias`;
  if (dias < 14) return 'há 1 semana';
  if (dias < 31) return `há ${Math.floor(dias / 7)} semanas`;
  return dataCurta(iso);
}

const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "quinta-feira, 18 de dezembro" */
export function dataDeHoje() {
  const d = new Date();
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES_LONGOS[d.getMonth()]}`;
}
