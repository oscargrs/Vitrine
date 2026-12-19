import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BotaoObter } from '@/components/botao-obter';
import { ThemedText } from '@/components/themed-text';
import { IconeApp } from '@/components/ui';
import { FonteTitulo, Radius, Spacing } from '@/constants/theme';
import { fonteDoIcone } from '@/lib/catalogo';
import type { AppNaLoja } from '@/lib/loja';

/**
 * Cartão grande do topo da vitrine, como as histórias da aba Hoje da App Store: o degradê do
 * app, o ícone grande com um halo de luz, a chamada e, embaixo, o app com a pílula.
 */
export function CartaoDestaque({ item, largura }: { item: AppNaLoja; largura: number }) {
  const { app } = item;
  const [topo, base] = app.cores ?? ['#2386F0', '#0A5EC4'];
  const etiqueta =
    item.situacao === 'atualizar' ? 'VERSÃO NOVA' : item.instalado ? 'NO SEU CELULAR' : 'CONHEÇA';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${app.nome}: ${app.chamada ?? app.subtitulo}`}
      onPress={() => router.push({ pathname: '/app/[id]', params: { id: app.id } })}
      style={({ pressed }) => [
        estilos.cartao,
        {
          width: largura,
          backgroundColor: base,
          experimental_backgroundImage: `linear-gradient(160deg, ${topo}, ${base})`,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}>
      {/* círculos de luz suave, os mesmos dos painéis do Pulso */}
      <View pointerEvents="none" style={estilos.luz} />
      <View pointerEvents="none" style={estilos.luzMenor} />

      <View style={{ gap: Spacing.one }}>
        <ThemedText style={estilos.etiqueta}>{etiqueta}</ThemedText>
        <ThemedText style={estilos.chamada}>{app.chamada ?? app.nome}</ThemedText>
        {app.frase ? <ThemedText style={estilos.frase}>{app.frase}</ThemedText> : null}
      </View>

      <View style={estilos.arte} pointerEvents="none">
        <View style={estilos.halo} />
        <IconeApp fonte={fonteDoIcone(app)} lado={112} style={estilos.iconeArte} />
      </View>

      <View style={estilos.rodape}>
        <IconeApp fonte={fonteDoIcone(app)} lado={44} />
        <View style={{ flex: 1 }}>
          <ThemedText style={estilos.nome} numberOfLines={1}>
            {app.nome}
          </ThemedText>
          <ThemedText style={estilos.sub} numberOfLines={1}>
            {app.subtitulo}
          </ThemedText>
        </View>
        <BotaoObter item={item} estilo="sobreCor" />
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    borderRadius: Radius.cartao,
    padding: Spacing.four,
    gap: Spacing.three,
    overflow: 'hidden',
    minHeight: 420,
    justifyContent: 'space-between',
    boxShadow: '0 10px 28px rgba(14, 23, 38, 0.16)',
  },
  luz: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    top: -130,
    right: -90,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  luzMenor: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    bottom: -80,
    left: -50,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  etiqueta: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    lineHeight: 17,
    fontWeight: 700,
    letterSpacing: 0.6,
  },
  chamada: { color: '#FFFFFF', fontFamily: FonteTitulo, fontSize: 30, lineHeight: 36, letterSpacing: -0.3 },
  frase: { color: 'rgba(255,255,255,0.86)', fontSize: 16, lineHeight: 22 },
  arte: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 150 },
  halo: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.14)',
    boxShadow: '0 0 60px rgba(255,255,255,0.35)',
  },
  iconeArte: { boxShadow: '0 14px 30px rgba(0,0,0,0.25)' },
  rodape: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three - 4,
    marginHorizontal: -Spacing.two,
    marginBottom: -Spacing.two,
    borderRadius: Radius.grande,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  nome: { color: '#FFFFFF', fontSize: 17, lineHeight: 22, fontWeight: 700 },
  sub: { color: 'rgba(255,255,255,0.82)', fontSize: 14, lineHeight: 19 },
});
