import '@/global.css';

/**
 * Cores da Vitrine, da mesma família do Pulso: fundo cinza levemente azulado, superfícies
 * brancas por cima (como nos apps da Apple) e o azul do Pulso para ações. A marca da loja
 * é o degradê do azul ao violeta, o mesmo brilho da tela Hoje do Pulso.
 */
export const Colors = {
  light: {
    text: '#0E1726',
    background: '#F2F4F8',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E7EBF2',
    textSecondary: '#5A6476',
    border: '#E2E7EF',
    primary: '#1570DC',
    onPrimary: '#FFFFFF',
    /** Fundo das pílulas "Obter" / "Abrir" */
    pilula: '#E9EEF6',
    marcaTopo: '#2386F0',
    marcaBase: '#7A5CF5',
    sucesso: '#16803C',
    perigo: '#D42A2A',
    esqueleto: '#E4E9F1',
  },
  dark: {
    text: '#EEF2F8',
    background: '#0A0D12',
    backgroundElement: '#161A22',
    backgroundSelected: '#252B36',
    textSecondary: '#9CA6B5',
    border: '#262C37',
    primary: '#5AA9FF',
    onPrimary: '#06121F',
    pilula: '#252B36',
    marcaTopo: '#1E78DC',
    marcaBase: '#6A4BE0',
    sucesso: '#4ADE80',
    perigo: '#F87171',
    esqueleto: '#1D222B',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Fonte arredondada e encorpada do Pulso, só para títulos e números grandes */
export const FonteTitulo = 'Nunito_800ExtraBold';
export const FonteTituloMedia = 'Nunito_700Bold';

export const Fonts = { mono: 'monospace' } as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = { pequeno: 12, medio: 16, grande: 20, cartao: 24 } as const;

export const MaxContentWidth = 800;

/** Cantos do ícone de app: 22,5% do lado, como os ícones da Apple */
export const cantoDoIcone = (lado: number) => Math.round(lado * 0.225);
