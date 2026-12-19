import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BotaoObter } from '@/components/botao-obter';
import { ThemedText } from '@/components/themed-text';
import { IconeApp } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fonteDoIcone } from '@/lib/catalogo';
import type { AppNaLoja } from '@/lib/loja';

/** Linha de app: ícone, nome, uma linha sobre ele e a pílula. Tocar abre a página do app. */
export function LinhaApp({ item, detalhe }: { item: AppNaLoja; detalhe?: string }) {
  const tema = useTheme();
  const { app, acao } = item;
  const erro = acao?.tipo === 'erro' ? acao.mensagem : null;
  const aguardando = acao?.tipo === 'confirmar' ? 'Confirme a instalação na janela do Android' : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${app.nome}, ${app.subtitulo}`}
      onPress={() => router.push({ pathname: '/app/[id]', params: { id: app.id } })}
      style={({ pressed }) => [estilos.linha, pressed && { backgroundColor: tema.backgroundSelected }]}>
      <IconeApp fonte={fonteDoIcone(app)} lado={60} />
      <View style={estilos.texto}>
        <ThemedText style={estilos.nome} numberOfLines={1}>
          {app.nome}
        </ThemedText>
        <ThemedText
          type="small"
          themeColor={erro ? 'perigo' : 'textSecondary'}
          numberOfLines={2}>
          {erro ?? aguardando ?? detalhe ?? app.subtitulo}
        </ThemedText>
      </View>
      <BotaoObter item={item} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
  },
  texto: { flex: 1, gap: 2 },
  nome: { fontSize: 17, lineHeight: 22, fontWeight: 600 },
});
