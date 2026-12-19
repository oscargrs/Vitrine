/**
 * A pílula da loja: Obter, Atualizar ou Abrir. Enquanto baixa, vira um anel que enche com o
 * progresso (tocar nele cancela); enquanto o Android instala, um anel girando.
 */
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Esqueleto } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useLoja, type AppNaLoja } from '@/lib/loja';

const ALTURA = 32;

type Estilo = 'normal' | 'grande' | 'sobreCor';

function Anel({ progresso, cor, trilho, lado }: { progresso: number; cor: string; trilho: string; lado: number }) {
  const r = lado / 2 - 2;
  const volta = 2 * Math.PI * r;
  return (
    <Svg width={lado} height={lado}>
      <Circle cx={lado / 2} cy={lado / 2} r={r} stroke={trilho} strokeWidth={2.5} fill="none" />
      <Circle
        cx={lado / 2}
        cy={lado / 2}
        r={r}
        stroke={cor}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${volta} ${volta}`}
        strokeDashoffset={volta * (1 - Math.max(0.02, progresso))}
        transform={`rotate(-90 ${lado / 2} ${lado / 2})`}
      />
      {/* quadradinho de "parar", como na App Store */}
      <Rect x={lado / 2 - 4} y={lado / 2 - 4} width={8} height={8} rx={1.5} fill={cor} />
    </Svg>
  );
}

function Girando({ cor, trilho, lado }: { cor: string; trilho: string; lado: number }) {
  const giro = useSharedValue(0);
  useEffect(() => {
    giro.set(withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(giro);
  }, [giro]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value}deg` }] }));
  const r = lado / 2 - 2;
  const volta = 2 * Math.PI * r;
  return (
    <Animated.View style={estilo}>
      <Svg width={lado} height={lado}>
        <Circle cx={lado / 2} cy={lado / 2} r={r} stroke={trilho} strokeWidth={2.5} fill="none" />
        <Circle
          cx={lado / 2}
          cy={lado / 2}
          r={r}
          stroke={cor}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${volta * 0.28} ${volta}`}
        />
      </Svg>
    </Animated.View>
  );
}

export function BotaoObter({ item, estilo = 'normal' }: { item: AppNaLoja; estilo?: Estilo }) {
  const tema = useTheme();
  const { obter, cancelar, abrir } = useLoja();
  const { situacao, acao, app } = item;

  const sobreCor = estilo === 'sobreCor';
  const grande = estilo === 'grande';
  const cor = sobreCor ? '#FFFFFF' : tema.primary;
  const trilho = sobreCor ? 'rgba(255,255,255,0.3)' : tema.pilula;
  const lado = grande ? 36 : ALTURA;

  // no fim do download o arquivo ainda é conferido: mostra o anel girando, não o cheio parado
  if (acao?.tipo === 'baixando' && acao.progresso < 0.999) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Baixando ${app.nome}, ${Math.round(acao.progresso * 100)}%. Toque para cancelar.`}
        onPress={() => cancelar(app.id)}
        hitSlop={10}
        style={[estilos.circulo, grande && estilos.circuloGrande]}>
        <Anel progresso={acao.progresso} cor={cor} trilho={trilho} lado={lado} />
      </Pressable>
    );
  }
  if (acao?.tipo === 'baixando' || acao?.tipo === 'instalando' || acao?.tipo === 'confirmar') {
    return (
      <View
        accessibilityLabel={acao.tipo === 'confirmar' ? 'Esperando sua confirmação' : 'Instalando'}
        style={[estilos.circulo, grande && estilos.circuloGrande]}>
        <Girando cor={cor} trilho={trilho} lado={lado} />
      </View>
    );
  }
  if (situacao === 'carregando') {
    return <Esqueleto largura={grande ? 120 : 76} altura={grande ? 40 : ALTURA} />;
  }
  if (situacao === 'indisponivel') {
    return (
      <ThemedText type="smallBold" style={{ color: sobreCor ? 'rgba(255,255,255,0.8)' : tema.textSecondary }}>
        Em breve
      </ThemedText>
    );
  }
  // A própria Vitrine em dia: não há o que abrir
  if (app.propria && situacao === 'abrir') return null;

  const rotulo =
    acao?.tipo === 'erro'
      ? 'Tentar de novo'
      : situacao === 'obter'
        ? 'Obter'
        : situacao === 'atualizar'
          ? 'Atualizar'
          : 'Abrir';
  // Obter e Atualizar em destaque (azul cheio na tela do app); Abrir sempre discreto
  const cheio = grande && situacao !== 'abrir';
  const fundo = sobreCor
    ? '#FFFFFF'
    : cheio
      ? tema.primary
      : tema.pilula;
  const corTexto = sobreCor ? (app.cores?.[1] ?? tema.primary) : cheio ? tema.onPrimary : tema.primary;

  return (
    <Animated.View entering={FadeIn.duration(180)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${rotulo} ${app.nome}`}
        onPress={() => (situacao === 'abrir' ? abrir(app.id) : obter(app.id))}
        hitSlop={8}
        style={({ pressed }) => [
          estilos.pilula,
          grande && estilos.pilulaGrande,
          { backgroundColor: fundo, opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
        ]}>
        <ThemedText style={[estilos.texto, grande && estilos.textoGrande, { color: corTexto }]}>
          {rotulo}
        </ThemedText>
      </Pressable>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  pilula: {
    height: ALTURA,
    minWidth: 78,
    paddingHorizontal: 16,
    borderRadius: ALTURA / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilulaGrande: { height: 40, minWidth: 120, borderRadius: 20, paddingHorizontal: 22 },
  texto: { fontSize: 15, lineHeight: 20, fontWeight: 700, letterSpacing: 0.1 },
  textoGrande: { fontSize: 16, lineHeight: 21 },
  circulo: { width: 78, height: ALTURA, alignItems: 'center', justifyContent: 'center' },
  circuloGrande: { width: 120, height: 40 },
});
