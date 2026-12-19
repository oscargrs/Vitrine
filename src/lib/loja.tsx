/**
 * Estado da loja: a lista de apps, a última versão de cada um no GitHub, o que está instalado
 * no celular e o que está sendo baixado ou instalado agora. As telas só leem daqui.
 */
import * as Arquivo from 'expo-file-system/legacy';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import Pacotes, { type Instalado } from '../../modules/vitrine-pacotes';
import {
  atualizarCatalogo,
  catalogoGuardado,
  guardarReleases,
  releasesGuardadas,
  ultimaRelease,
  type AppDoCatalogo,
  type Catalogo,
  type Release,
} from '@/lib/catalogo';
import { eMaisNova } from '@/lib/formatos';

/** O que a loja está fazendo com um app agora */
export type Acao =
  | { tipo: 'baixando'; progresso: number }
  | { tipo: 'instalando'; sessao?: number }
  | { tipo: 'confirmar'; sessao: number }
  | { tipo: 'erro'; mensagem: string };

/** Situação do app para o botão: o que um toque faz */
export type Situacao = 'carregando' | 'obter' | 'atualizar' | 'abrir' | 'indisponivel';

export type AppNaLoja = {
  app: AppDoCatalogo;
  release: Release | null | undefined;
  instalado: Instalado | null;
  situacao: Situacao;
  acao: Acao | null;
};

type Loja = {
  apps: AppNaLoja[];
  /** Apps com versão nova, a própria Vitrine primeiro */
  atualizacoes: AppNaLoja[];
  carregando: boolean;
  /** Aviso discreto quando não deu para falar com o GitHub */
  aviso: string | null;
  /** App esperando a pessoa permitir que a Vitrine instale apps */
  pedindoPermissao: AppNaLoja | null;
  recarregar: () => Promise<void>;
  obter: (id: string) => void;
  cancelar: (id: string) => void;
  abrir: (id: string) => void;
  desinstalar: (id: string) => void;
  fecharPermissao: () => void;
  permitir: () => void;
};

const Contexto = createContext<Loja | null>(null);

export function useLoja() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useLoja fora do LojaProvider');
  return c;
}

export function useApp(id: string) {
  return useLoja().apps.find((a) => a.app.id === id) ?? null;
}

function situacaoDe(release: Release | null | undefined, instalado: Instalado | null): Situacao {
  if (release === undefined) return instalado ? 'abrir' : 'carregando';
  if (!release?.apk) return instalado ? 'abrir' : 'indisponivel';
  if (!instalado) return 'obter';
  return eMaisNova(release.versao, instalado.versao) ? 'atualizar' : 'abrir';
}

function lerInstalados(c: Catalogo): Record<string, Instalado | null> {
  try {
    return Pacotes.versoes(c.apps.map((a) => a.pacote));
  } catch {
    return {};
  }
}

const PASTA_APKS = `${Arquivo.cacheDirectory}apks/`;

function mensagemDeErro(e: unknown) {
  const m = e instanceof Error ? e.message : '';
  if (/network|internet|abort|timeout/i.test(m)) return 'Sem conexão. Tente de novo.';
  if (m === 'limite') return 'O GitHub pediu uma pausa. Tente daqui a pouco.';
  return 'Não deu para instalar agora. Tente de novo.';
}

export function LojaProvider({ children }: { children: ReactNode }) {
  const [catalogo, setCatalogo] = useState<Catalogo>(catalogoGuardado);
  const [releases, setReleases] = useState<Record<string, Release | null | undefined>>(
    releasesGuardadas
  );
  const [instalados, setInstalados] = useState(() => lerInstalados(catalogoGuardado()));
  const [acoes, setAcoes] = useState<Record<string, Acao | undefined>>({});
  const [carregando, setCarregando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pedindoPermissao, setPedindoPermissao] = useState<string | null>(null);

  const downloads = useRef<Record<string, Arquivo.DownloadResumable | undefined>>({});
  // cópias do estado para os ouvintes de eventos do Android, que vivem fora do render
  const catalogoAtual = useRef(catalogo);
  const acoesAtuais = useRef(acoes);
  const releasesAtuais = useRef(releases);
  useLayoutEffect(() => {
    catalogoAtual.current = catalogo;
    acoesAtuais.current = acoes;
    releasesAtuais.current = releases;
  }, [catalogo, acoes, releases]);

  const definirAcao = useCallback((id: string, acao: Acao | undefined) => {
    setAcoes((a) => ({ ...a, [id]: acao }));
  }, []);

  const relerInstalados = useCallback(() => {
    setInstalados(lerInstalados(catalogoAtual.current));
  }, []);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      const c = await atualizarCatalogo();
      setCatalogo(c);
      setInstalados(lerInstalados(c));
      const resultado = await Promise.allSettled(c.apps.map((app) => ultimaRelease(app)));
      const novas: Record<string, Release | null> = {};
      let falhas = 0;
      let limite = false;
      c.apps.forEach((app, i) => {
        const r = resultado[i];
        if (r.status === 'fulfilled') novas[app.id] = r.value;
        else {
          falhas++;
          if (r.reason instanceof Error && r.reason.message === 'limite') limite = true;
          // mantém a última que viu, para não sumir o botão por falta de internet
          const antiga = releasesAtuais.current[app.id];
          if (antiga !== undefined) novas[app.id] = antiga;
        }
      });
      setReleases(novas);
      guardarReleases(novas);
      setAviso(
        falhas === 0
          ? null
          : limite
            ? 'O GitHub pediu uma pausa. As versões podem estar desatualizadas.'
            : 'Sem conexão. Mostrando o que a Vitrine viu da última vez.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  const instalarBaixado = useCallback(
    async (item: AppDoCatalogo, release: Release) => {
      const apk = release.apk!;
      const destino = `${PASTA_APKS}${item.id}-${release.versao}.apk`;
      // já baixado (a pessoa cancelou a confirmação): não baixa de novo
      const existente = await Arquivo.getInfoAsync(destino);
      if (!(existente.exists && existente.size === apk.tamanho)) {
        await Arquivo.makeDirectoryAsync(PASTA_APKS, { intermediates: true }).catch(() => {});
        definirAcao(item.id, { tipo: 'baixando', progresso: 0 });
        const tarefa = Arquivo.createDownloadResumable(apk.url, destino, {}, (p) => {
          const total = p.totalBytesExpectedToWrite > 0 ? p.totalBytesExpectedToWrite : apk.tamanho;
          if (total > 0 && downloads.current[item.id]) {
            definirAcao(item.id, {
              tipo: 'baixando',
              progresso: Math.min(1, p.totalBytesWritten / total),
            });
          }
        });
        downloads.current[item.id] = tarefa;
        const r = await tarefa.downloadAsync();
        const cancelado = !downloads.current[item.id];
        downloads.current[item.id] = undefined;
        if (cancelado || !r) {
          await Arquivo.deleteAsync(destino, { idempotent: true });
          return;
        }
        const baixado = await Arquivo.getInfoAsync(destino);
        if (r.status !== 200 || !baixado.exists || (apk.tamanho > 0 && baixado.size !== apk.tamanho)) {
          await Arquivo.deleteAsync(destino, { idempotent: true });
          throw new Error('O download veio incompleto. Tente de novo.');
        }
      }
      definirAcao(item.id, { tipo: 'instalando' });
      const sessao = await Pacotes.instalar(destino, item.pacote);
      // o resultado pode ter chegado antes desta linha (instalação rápida)
      setAcoes((a) => {
        const atual = a[item.id];
        return atual?.tipo === 'instalando' && atual.sessao === undefined
          ? { ...a, [item.id]: { tipo: 'instalando', sessao } }
          : a;
      });
    },
    [definirAcao]
  );

  const obter = useCallback(
    (id: string) => {
      const item = catalogoAtual.current.apps.find((a) => a.id === id);
      const release = releasesAtuais.current[id];
      if (!item || !release?.apk) return;
      const acao = acoesAtuais.current[id];
      if (acao && acao.tipo !== 'erro') return;
      if (!Pacotes.podeInstalar()) {
        setPedindoPermissao(id);
        return;
      }
      // marca já, para um segundo toque rápido não baixar duas vezes
      acoesAtuais.current = { ...acoesAtuais.current, [id]: { tipo: 'baixando', progresso: 0 } };
      definirAcao(id, { tipo: 'baixando', progresso: 0 });
      instalarBaixado(item, release).catch((e) => {
        downloads.current[id] = undefined;
        definirAcao(id, {
          tipo: 'erro',
          mensagem: e instanceof Error && e.message.startsWith('O download') ? e.message : mensagemDeErro(e),
        });
      });
    },
    [definirAcao, instalarBaixado]
  );

  const cancelar = useCallback(
    (id: string) => {
      const tarefa = downloads.current[id];
      downloads.current[id] = undefined;
      if (tarefa) void tarefa.cancelAsync().catch(() => {});
      definirAcao(id, undefined);
    },
    [definirAcao]
  );

  const abrir = useCallback((id: string) => {
    const item = catalogoAtual.current.apps.find((a) => a.id === id);
    if (item) Pacotes.abrir(item.pacote);
  }, []);

  const desinstalar = useCallback((id: string) => {
    const item = catalogoAtual.current.apps.find((a) => a.id === id);
    if (item) Pacotes.desinstalar(item.pacote);
  }, []);

  // Resultado das instalações e apps instalados ou removidos por fora
  useEffect(() => {
    const instalacao = Pacotes.addListener('onInstalacao', (e) => {
      const item = catalogoAtual.current.apps.find((a) => a.pacote === e.pacote);
      if (!item) return;
      if (e.estado === 'confirmar') {
        definirAcao(item.id, { tipo: 'confirmar', sessao: e.sessao });
      } else if (e.estado === 'sucesso') {
        definirAcao(item.id, undefined);
        relerInstalados();
        void Arquivo.deleteAsync(PASTA_APKS, { idempotent: true });
      } else if (e.estado === 'cancelado') {
        definirAcao(item.id, undefined);
      } else {
        const assinatura = /signature|conflict|INCOMPATIBLE|UPDATE_INCOMPATIBLE/i.test(
          e.mensagem ?? ''
        );
        definirAcao(item.id, {
          tipo: 'erro',
          mensagem: assinatura
            ? 'A versão instalada foi assinada com outra chave. Desinstale o app e instale de novo pela Vitrine.'
            : 'O Android não conseguiu instalar. Tente de novo.',
        });
      }
    });
    const mudou = Pacotes.addListener('onPacoteMudou', () => relerInstalados());
    return () => {
      instalacao.remove();
      mudou.remove();
    };
  }, [definirAcao, relerInstalados]);

  // Ao voltar para a Vitrine: confere o que mudou e se a pessoa cancelou a confirmação
  useEffect(() => {
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') return;
      relerInstalados();
      for (const [id, acao] of Object.entries(acoesAtuais.current)) {
        if ((acao?.tipo === 'confirmar' || acao?.tipo === 'instalando') && acao.sessao !== undefined) {
          const sessao = acao.sessao;
          // dá um instante para o resultado chegar antes de concluir que foi cancelado
          setTimeout(() => {
            const agora = acoesAtuais.current[id];
            if (
              agora &&
              'sessao' in agora &&
              agora.sessao === sessao &&
              !Pacotes.sessaoAtiva(sessao)
            ) {
              definirAcao(id, undefined);
            }
          }, 1500);
        }
      }
    });
    return () => assinatura.remove();
  }, [definirAcao, relerInstalados]);

  // Voltou das configurações do Android com a permissão dada: continua de onde parou
  useEffect(() => {
    if (!pedindoPermissao) return;
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' && Pacotes.podeInstalar()) {
        const id = pedindoPermissao;
        setPedindoPermissao(null);
        obter(id);
      }
    });
    return () => assinatura.remove();
  }, [pedindoPermissao, obter]);

  // procura versões novas ao abrir a loja
  useEffect(() => {
    const espera = setTimeout(() => void recarregar(), 0);
    return () => clearTimeout(espera);
  }, [recarregar]);

  const apps = useMemo<AppNaLoja[]>(
    () =>
      catalogo.apps.map((app) => {
        const release = releases[app.id];
        const instalado = instalados[app.pacote] ?? null;
        return {
          app,
          release,
          instalado,
          situacao: situacaoDe(release, instalado),
          acao: acoes[app.id] ?? null,
        };
      }),
    [catalogo, releases, instalados, acoes]
  );

  const valor = useMemo<Loja>(
    () => ({
      apps,
      atualizacoes: apps
        .filter((a) => a.situacao === 'atualizar' || (a.instalado && a.acao))
        .sort((a, b) => Number(!!b.app.propria) - Number(!!a.app.propria)),
      carregando,
      aviso,
      pedindoPermissao: apps.find((a) => a.app.id === pedindoPermissao) ?? null,
      recarregar,
      obter,
      cancelar,
      abrir,
      desinstalar,
      fecharPermissao: () => setPedindoPermissao(null),
      permitir: () => Pacotes.pedirPermissaoInstalar(),
    }),
    [apps, carregando, aviso, pedindoPermissao, recarregar, obter, cancelar, abrir, desinstalar]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
