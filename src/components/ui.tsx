/**
 * Componentes básicos da Vitrine, no mesmo desenho do Pulso: superfícies brancas sobre um
 * fundo cinza-azulado, título grande arredondado (Nunito) e um brilho colorido no topo.
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, type ReactNode } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  cancelAnimation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import {
  FonteTitulo,
  MaxContentWidth,
  Radius,
  Spacing,
  cantoDoIcone,
  type ThemeColor,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function rgba(hex: string, alfa: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alfa})`;
}

/** Botão só com ícone, com área de toque de 48px */
export function BotaoIcone({
  icone,
  rotulo,
  onPress,
  cor,
}: {
  icone: SymbolViewProps['name'];
  rotulo: string;
  onPress: () => void;
  cor?: string;
}) {
  const tema = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      hitSlop={4}
      style={({ pressed }) => [
        estilos.botaoIcone,
        pressed && { backgroundColor: tema.backgroundSelected },
      ]}>
      <SymbolView name={icone} size={26} tintColor={cor ?? tema.text} />
    </Pressable>
  );
}

/**
 * Tela com rolagem, título grande e o brilho da marca no topo (azul que vai para o violeta
 * conforme se rola, como no Pulso). `cores` troca o brilho (a tela de um app usa as dele).
 */
export function Tela({
  titulo,
  sobretitulo,
  children,
  acao,
  voltar,
  cores,
  aoAtualizar,
  atualizando,
  cabecalho,
}: {
  titulo?: string;
  /** Linha pequena em maiúsculas acima do título (ex.: a data) */
  sobretitulo?: string;
  children: ReactNode;
  acao?: ReactNode;
  voltar?: boolean;
  cores?: [string, string];
  aoAtualizar?: () => void;
  atualizando?: boolean;
  /** Substitui o título (a tela do app tem o próprio cabeçalho) */
  cabecalho?: ReactNode;
}) {
  const tema = useTheme();
  const [a, b] = cores ?? [tema.marcaTopo, tema.marcaBase];
  const posicao = useSharedValue(0);
  const aoRolar = useAnimatedScrollHandler((e) => {
    posicao.value = e.contentOffset.y;
  });
  const primeira = useAnimatedStyle(() => ({
    opacity: interpolate(posicao.value, [0, 600], [1, 0.25], Extrapolation.CLAMP),
  }));
  const segunda = useAnimatedStyle(() => ({
    opacity: interpolate(posicao.value, [0, 600], [0.15, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={[estilos.fundo, { backgroundColor: tema.background }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          estilos.brilho,
          { experimental_backgroundImage: `linear-gradient(180deg, ${rgba(a, 0.2)} 0%, ${rgba(a, 0)} 60%)` },
          primeira,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          estilos.brilho,
          { experimental_backgroundImage: `linear-gradient(180deg, ${rgba(b, 0.2)} 0%, ${rgba(b, 0)} 70%)` },
          segunda,
        ]}
      />
      <SafeAreaView edges={['top']} style={estilos.fundo}>
        <Animated.ScrollView
          onScroll={aoRolar}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={estilos.conteudo}
          refreshControl={
            aoAtualizar ? (
              <RefreshControl
                refreshing={!!atualizando}
                onRefresh={aoAtualizar}
                colors={[tema.primary]}
                progressBackgroundColor={tema.backgroundElement}
              />
            ) : undefined
          }>
          {voltar || titulo || acao ? (
            <View style={estilos.cabecalhoLinha}>
              {voltar ? (
                <BotaoIcone
                  icone={{ ios: 'chevron.left', android: 'arrow_back' }}
                  rotulo="Voltar"
                  onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                />
              ) : null}
              <View style={{ flex: 1, gap: Spacing.half }}>
                {sobretitulo ? (
                  <ThemedText style={[estilos.sobretitulo, { color: tema.textSecondary }]}>
                    {sobretitulo.toUpperCase()}
                  </ThemedText>
                ) : null}
                {titulo ? <ThemedText style={estilos.titulo}>{titulo}</ThemedText> : null}
              </View>
              {acao}
            </View>
          ) : null}
          {cabecalho}
          <Animated.View entering={FadeIn.duration(280)} style={estilos.pilha}>
            {children}
          </Animated.View>
        </Animated.ScrollView>
      </SafeAreaView>
    </View>
  );
}

/** Título de seção, com ação opcional à direita (ex.: "Atualizar tudo") */
export function Secao({ titulo, acao, children }: { titulo: string; acao?: ReactNode; children?: ReactNode }) {
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={estilos.secaoCabecalho}>
        <ThemedText style={[estilos.secaoTitulo, { flex: 1 }]}>{titulo}</ThemedText>
        {acao}
      </View>
      {children}
    </View>
  );
}

export function Cartao({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const tema = useTheme();
  return (
    <View style={[estilos.cartao, { backgroundColor: tema.backgroundElement }, style]}>
      {children}
    </View>
  );
}

/** Lista agrupada (superfície branca com linhas separadas por fio fino) */
export function Grupo({ children, recuo = 0 }: { children: ReactNode; recuo?: number }) {
  const tema = useTheme();
  const itens = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={[estilos.grupo, { backgroundColor: tema.backgroundElement }]}>
      {itens.map((item, i) => (
        <View key={i}>
          {i > 0 ? (
            <View
              style={[estilos.divisor, { backgroundColor: tema.border, marginLeft: Spacing.three + recuo }]}
            />
          ) : null}
          {item}
        </View>
      ))}
    </View>
  );
}

/** Linha de informação: rótulo à esquerda e valor à direita */
export function LinhaInfo({
  rotulo,
  valor,
  onPress,
  icone,
}: {
  rotulo: string;
  valor?: string;
  onPress?: () => void;
  icone?: SymbolViewProps['name'];
}) {
  const tema = useTheme();
  const conteudo = (
    <>
      <ThemedText themeColor={onPress ? 'primary' : 'textSecondary'} style={{ flex: 1 }}>
        {rotulo}
      </ThemedText>
      {valor ? (
        <ThemedText numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>
          {valor}
        </ThemedText>
      ) : null}
      {icone ? <SymbolView name={icone} size={20} tintColor={tema.primary} /> : null}
    </>
  );
  if (!onPress) return <View style={estilos.linhaInfo}>{conteudo}</View>;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [estilos.linhaInfo, pressed && { backgroundColor: tema.backgroundSelected }]}>
      {conteudo}
    </Pressable>
  );
}

type VarianteBotao = 'primario' | 'secundario' | 'texto';

export function Botao({
  rotulo,
  onPress,
  variante = 'primario',
  desabilitado,
  style,
}: {
  rotulo: string;
  onPress: () => void;
  variante?: VarianteBotao;
  desabilitado?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const tema = useTheme();
  const fundo =
    variante === 'primario' ? tema.primary : variante === 'secundario' ? tema.backgroundSelected : 'transparent';
  const corTexto = variante === 'primario' ? tema.onPrimary : variante === 'texto' ? tema.primary : tema.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      disabled={desabilitado}
      style={({ pressed }) => [
        estilos.botao,
        { backgroundColor: fundo, opacity: desabilitado ? 0.4 : pressed ? 0.75 : 1 },
        style,
      ]}>
      <ThemedText style={[estilos.botaoTexto, { color: corTexto }]}>{rotulo}</ThemedText>
    </Pressable>
  );
}

/** Ícone de app com os cantos dos ícones da Apple e um fio fino na borda */
export function IconeApp({
  fonte,
  lado,
  style,
}: {
  fonte: number | { uri: string };
  lado: number;
  style?: StyleProp<ViewStyle>;
}) {
  const tema = useTheme();
  const canto = cantoDoIcone(lado);
  return (
    <View
      style={[
        { width: lado, height: lado, borderRadius: canto, backgroundColor: tema.esqueleto },
        estilos.iconeSombra,
        style,
      ]}>
      <Image
        source={fonte}
        style={{ width: lado, height: lado, borderRadius: canto }}
        contentFit="cover"
        transition={150}
        cachePolicy="memory-disk"
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: canto, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.08)' }]}
      />
    </View>
  );
}

/** Bloco cinza no lugar de um texto que ainda está carregando */
export function Esqueleto({ largura, altura = 14, style }: { largura: number | `${number}%`; altura?: number; style?: StyleProp<ViewStyle> }) {
  const tema = useTheme();
  const brilho = useSharedValue(0.55);
  useEffect(() => {
    brilho.set(withRepeat(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(brilho);
  }, [brilho]);
  const anim = useAnimatedStyle(() => ({ opacity: brilho.value }));
  return (
    <Animated.View
      style={[{ width: largura, height: altura, borderRadius: altura / 2, backgroundColor: tema.esqueleto }, anim, style]}
    />
  );
}

/** Ícone redondo e colorido para avisos e linhas de lista */
export function Selo({ icone, cor = 'primary' }: { icone: SymbolViewProps['name']; cor?: ThemeColor }) {
  const tema = useTheme();
  return (
    <View style={[estilos.selo, { backgroundColor: tema[cor] }]}>
      <SymbolView name={icone} size={18} tintColor="#FFFFFF" />
    </View>
  );
}

export function Vazio({ texto }: { texto: string }) {
  return (
    <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
      {texto}
    </ThemedText>
  );
}

const estilos = StyleSheet.create({
  fundo: { flex: 1 },
  brilho: { ...StyleSheet.absoluteFill, bottom: '35%' },
  pilha: { gap: Spacing.four },
  conteudo: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  cabecalhoLinha: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  sobretitulo: { fontSize: 13, lineHeight: 17, fontWeight: 600, letterSpacing: 0.4 },
  titulo: { fontFamily: FonteTitulo, fontSize: 34, lineHeight: 41, letterSpacing: -0.3 },
  botaoIcone: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secaoCabecalho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  secaoTitulo: { fontFamily: FonteTitulo, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  cartao: { borderRadius: Radius.grande, padding: Spacing.three, gap: Spacing.three },
  grupo: { borderRadius: Radius.grande, overflow: 'hidden' },
  divisor: { height: StyleSheet.hairlineWidth },
  linhaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  botao: {
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pequeno,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoTexto: { fontSize: 16, lineHeight: 21, fontWeight: 600 },
  iconeSombra: {
    boxShadow: '0 2px 8px rgba(14, 23, 38, 0.10)',
  },
  selo: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
