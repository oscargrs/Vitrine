import { requireNativeModule, type EventSubscription } from 'expo';

/** Versão de um app instalado no celular */
export type Instalado = {
  versao: string;
  codigo: number;
  instaladoEm: number;
  atualizadoEm: number;
  /** Se foi a Vitrine que instalou (aí as atualizações não pedem confirmação no Android 12+) */
  pelaVitrine: boolean;
};

export type EventoInstalacao = {
  pacote: string;
  sessao: number;
  estado: 'confirmar' | 'sucesso' | 'cancelado' | 'erro';
  codigo: number;
  mensagem: string | null;
};

type Eventos = {
  onInstalacao: (e: EventoInstalacao) => void;
  onPacoteMudou: (e: { pacote: string; acao: string }) => void;
};

type ModuloPacotes = {
  versoes(pacotes: string[]): Record<string, Instalado | null>;
  podeInstalar(): boolean;
  pedirPermissaoInstalar(): void;
  abrir(pacote: string): boolean;
  desinstalar(pacote: string): void;
  sessaoAtiva(sessao: number): boolean;
  instalar(caminho: string, pacote: string): Promise<number>;
  addListener<E extends keyof Eventos>(evento: E, ouvinte: Eventos[E]): EventSubscription;
};

export default requireNativeModule<ModuloPacotes>('VitrinePacotes');
