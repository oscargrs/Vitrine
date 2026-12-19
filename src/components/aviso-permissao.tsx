import Animated, { Easing, SlideInDown } from 'react-native-reanimated';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Botao, IconeApp } from '@/components/ui';
import { FonteTitulo, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fonteDoIcone } from '@/lib/catalogo';
import { useLoja } from '@/lib/loja';

/**
 * Na primeira instalação, o Android exige que a pessoa permita a Vitrine instalar apps.
 * Esta folha explica o porquê antes de abrir a tela do sistema; ao voltar com a permissão,
 * a instalação continua sozinha.
 */
export function AvisoPermissao() {
  const tema = useTheme();
  const margens = useSafeAreaInsets();
  const { pedindoPermissao, fecharPermissao, permitir } = useLoja();
  if (!pedindoPermissao) return null;
  const { app } = pedindoPermissao;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={fecharPermissao} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={estilos.fundo} onPress={fecharPermissao} accessibilityLabel="Fechar" />
      <Animated.View
        entering={SlideInDown.duration(380).easing(Easing.out(Easing.cubic))}
        style={[
          estilos.folha,
          { backgroundColor: tema.backgroundElement, paddingBottom: margens.bottom + Spacing.four },
        ]}>
        <View style={[estilos.alca, { backgroundColor: tema.border }]} />
        <IconeApp fonte={fonteDoIcone(app)} lado={72} style={{ alignSelf: 'center' }} />
        <View style={{ gap: Spacing.two }}>
          <ThemedText style={estilos.titulo}>Permita que a Vitrine instale apps</ThemedText>
          <ThemedText themeColor="textSecondary" style={estilos.texto}>
            Como a Vitrine não é a Play Store, o Android pede essa permissão uma única vez. Na próxima
            tela, ligue Permitir desta fonte e volte: o {app.nome} começa a instalar sozinho.
          </ThemedText>
        </View>
        <View style={{ gap: Spacing.two }}>
          <Botao rotulo="Abrir a permissão" onPress={permitir} />
          <Botao rotulo="Agora não" variante="texto" onPress={fecharPermissao} />
        </View>
      </Animated.View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,10,20,0.45)' },
  folha: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: Radius.cartao + 4,
    borderTopRightRadius: Radius.cartao + 4,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: Spacing.four,
  },
  alca: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: Spacing.two },
  titulo: { fontFamily: FonteTitulo, fontSize: 24, lineHeight: 30, textAlign: 'center' },
  texto: { textAlign: 'center', lineHeight: 23 },
});
