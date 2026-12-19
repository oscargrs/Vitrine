/**
 * De onde vêm os apps da loja.
 *
 * A lista (catalogo.json) fica no repositório da Vitrine no GitHub: para pôr um app novo na
 * loja, basta adicionar uma entrada nela, sem lançar versão nova da Vitrine. A cópia que vem
 * dentro do app é usada até a primeira vez que a loja consegue baixar a lista, e quando está
 * sem internet.
 *
 * As versões e os APKs vêm das releases de cada app no GitHub (a última release publicada).
 */
import * as Device from 'expo-device';
import Storage from 'expo-sqlite/kv-store';

import embutido from '../../catalogo.json';
import { notasSimples, versaoDaTag } from '@/lib/formatos';

export const REPOSITORIO_VITRINE = 'oscargrs/Vitrine';
const URL_CATALOGO = `https://raw.githubusercontent.com/${REPOSITORIO_VITRINE}/main/catalogo.json`;
const API = 'https://api.github.com/repos';
const TEMPO_LIMITE_MS = 12000;

export type AppDoCatalogo = {
  id: string;
  nome: string;
  pacote: string;
  /** "dono/repositório" no GitHub */
  repositorio: string;
  /** Nome do APK nas releases, com {abi} no lugar do processador (arm64, armeabi-v7a, x86_64) */
  apk: string;
  subtitulo: string;
  categoria: string;
  androidMinimo?: number;
  /** Título curto do cartão de destaque */
  chamada?: string;
  /** Frase do cartão de destaque */
  frase?: string;
  descricao: string;
  /** Degradê do cartão de destaque, de cima para baixo */
  cores?: [string, string];
  icone: string;
  capturas: string[];
  /** A própria Vitrine: não aparece na vitrine, só em Atualizações */
  propria?: boolean;
};

export type Catalogo = { versao: number; apps: AppDoCatalogo[] };

export type Release = {
  versao: string;
  tag: string;
  data: string;
  notas: string;
  pagina: string;
  /** APK deste celular; null se a release não tiver um para o processador dele */
  apk: { url: string; tamanho: number; nome: string } | null;
};

/** Ícones que vêm dentro do app, para a vitrine abrir bonita mesmo sem internet */
const ICONES_LOCAIS: Record<string, number> = {
  pulso: require('@/assets/apps/pulso.png'),
  clipik: require('@/assets/apps/clipik.png'),
  vitrine: require('@/assets/apps/vitrine.png'),
};

export function fonteDoIcone(app: AppDoCatalogo): number | { uri: string } {
  return ICONES_LOCAIS[app.id] ?? { uri: app.icone };
}

/** Nome do processador como aparece nos APKs das releases */
export function abiDoCelular(): string {
  const abis = Device.supportedCpuArchitectures ?? [];
  if (abis[0] === 'x86_64') return 'x86_64';
  if (abis.includes('arm64-v8a')) return 'arm64';
  if (abis.includes('armeabi-v7a')) return 'armeabi-v7a';
  return 'arm64';
}

async function buscar(url: string, cabecalhos: Record<string, string> = {}) {
  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  try {
    const r = await fetch(url, { headers: cabecalhos, signal: controle.signal });
    if (r.status === 403 || r.status === 429) throw new Error('limite');
    if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(tempo);
  }
}

function valido(c: unknown): c is Catalogo {
  const x = c as Catalogo;
  return !!x && Array.isArray(x.apps) && x.apps.every((a) => a.id && a.pacote && a.repositorio);
}

/* ---------- Cache: a loja abre na hora com o que viu da última vez ---------- */

const CHAVE_CATALOGO = 'catalogo';
const CHAVE_RELEASES = 'releases';

export function catalogoGuardado(): Catalogo {
  try {
    const c = JSON.parse(Storage.getItemSync(CHAVE_CATALOGO) ?? 'null');
    if (valido(c)) return c;
  } catch {}
  return embutido as Catalogo;
}

export function releasesGuardadas(): Record<string, Release | null> {
  try {
    return JSON.parse(Storage.getItemSync(CHAVE_RELEASES) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function guardarReleases(r: Record<string, Release | null>) {
  void Storage.setItemAsync(CHAVE_RELEASES, JSON.stringify(r));
}

/** Baixa a lista mais nova de apps. Sem internet (ou sem a lista no GitHub), fica a guardada. */
export async function atualizarCatalogo(): Promise<Catalogo> {
  try {
    const c = await buscar(`${URL_CATALOGO}?t=${Date.now()}`);
    if (valido(c)) {
      void Storage.setItemAsync(CHAVE_CATALOGO, JSON.stringify(c));
      return c;
    }
  } catch {}
  return catalogoGuardado();
}

type ReleaseDoGitHub = {
  tag_name?: string;
  published_at?: string;
  body?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: { name: string; browser_download_url: string; size: number }[];
};

function converter(app: AppDoCatalogo, json: ReleaseDoGitHub): Release | null {
  const versao = versaoDaTag(json.tag_name ?? '');
  if (!versao) return null;
  const nome = app.apk.replace('{abi}', abiDoCelular()).toLowerCase();
  const arquivo = json.assets?.find((a) => a.name.toLowerCase() === nome);
  return {
    versao,
    tag: json.tag_name ?? '',
    data: json.published_at ?? '',
    notas: notasSimples(json.body ?? ''),
    pagina: json.html_url ?? `https://github.com/${app.repositorio}/releases`,
    apk: arquivo
      ? { url: arquivo.browser_download_url, tamanho: arquivo.size, nome: arquivo.name }
      : null,
  };
}

/** Última release publicada do app (null se ele ainda não tem nenhuma). */
export async function ultimaRelease(app: AppDoCatalogo): Promise<Release | null> {
  try {
    const json = (await buscar(`${API}/${app.repositorio}/releases/latest`, {
      Accept: 'application/vnd.github+json',
    })) as ReleaseDoGitHub;
    return converter(app, json);
  } catch (e) {
    if (e instanceof Error && e.message === 'GitHub respondeu 404') return null;
    throw e;
  }
}

/** Histórico de versões, da mais nova para a mais antiga (para a tela do app). */
export async function historico(app: AppDoCatalogo): Promise<Release[]> {
  const lista = (await buscar(`${API}/${app.repositorio}/releases?per_page=15`, {
    Accept: 'application/vnd.github+json',
  })) as ReleaseDoGitHub[];
  return lista
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => converter(app, r))
    .filter((r): r is Release => r !== null);
}
